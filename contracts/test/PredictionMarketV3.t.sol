// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

import {PredictionMarketV3} from "../src/PredictionMarketV3.sol";
import {PredictionMarketFactoryV3} from "../src/PredictionMarketFactoryV3.sol";
import {KronosightTestSGD} from "../src/KronosightTestSGD.sol";

interface VmV2Test {
    function deal(address account, uint256 balance) external;
    function expectRevert(bytes4 selector) external;
    function prank(address sender) external;
    function warp(uint256 timestamp) external;
}

contract FeeToken {
    uint8 public constant decimals = 6;
    mapping(address => uint256) public balanceOf;
    mapping(address => mapping(address => uint256)) public allowance;
    constructor() { balanceOf[msg.sender] = 1_000_000e6; }
    function approve(address spender, uint256 amount) external returns (bool) {
        allowance[msg.sender][spender] = amount;
        return true;
    }
    function transfer(address recipient, uint256 amount) external returns (bool) {
        balanceOf[msg.sender] -= amount;
        balanceOf[recipient] += amount - 1;
        return true;
    }
    function transferFrom(address sender, address recipient, uint256 amount) external returns (bool) {
        allowance[sender][msg.sender] -= amount;
        balanceOf[sender] -= amount;
        balanceOf[recipient] += amount - 1;
        return true;
    }
}

contract MutableMetadataToken {
    bool public failMetadata;

    function setFailMetadata(bool fail) external {
        failMetadata = fail;
    }

    function decimals() external view returns (uint8) {
        require(!failMetadata, "metadata unavailable");
        return 6;
    }
}

contract RejectingProceedsSeller {
    PredictionMarketV3 private immutable market;

    constructor(PredictionMarketV3 target) {
        market = target;
    }

    function buyAndList(uint64 expiry) external payable returns (uint256 orderId) {
        uint256 bought = market.buy{value: msg.value}(0, 0);
        orderId = market.createSellOrder(0, bought, 5e17, expiry);
    }

    function claimProceeds() external {
        market.claimProceeds();
    }

    receive() external payable {
        revert("reject ETH");
    }
}

contract PredictionMarketV3Test {
    VmV2Test private constant vm = VmV2Test(address(uint160(uint256(keccak256("hevm cheat code")))));
    address private constant CREATOR = address(0xCAFE);
    address private constant ARBITRATOR = address(0xA11CE);
    address private constant SELLER = address(0xB0B);
    address private constant BUYER = address(0xBEEF);
    address private constant OTHER = address(0xD00D);

    PredictionMarketV3 private market;
    uint64 private closeTime;
    uint64 private resolutionTime;

    function setUp() public {
        closeTime = uint64(block.timestamp + 1 days);
        resolutionTime = uint64(block.timestamp + 2 days);
        vm.deal(CREATOR, 10 ether);
        vm.prank(CREATOR);
        market = new PredictionMarketV3{value: 1 ether}(
            "Will V2 work?",
            "Resolves Yes when the V2 suite passes.",
            _outcomes(),
            closeTime,
            resolutionTime,
            ARBITRATOR,
            CREATOR,
            address(0),
            18,
            1 ether
        );
        vm.deal(SELLER, 2 ether);
        vm.prank(SELLER);
        market.buy{value: 1 ether}(0, 0);
        vm.deal(BUYER, 2 ether);
        vm.deal(OTHER, 2 ether);
    }

    function testV3TracksPrimaryCostBasis() public view {
        require(market.VERSION() == 3, "version");
        require(market.costBasis(SELLER, 0) == 1 ether, "outcome basis");
        require(market.cancellationBasis(SELLER) == 1 ether, "cancellation basis");
    }

    function testCreatesAndCancelsSellOrder() public {
        uint256 originalShares = market.shares(SELLER, 0);
        uint256 listed = originalShares / 2;
        vm.prank(SELLER);
        uint256 orderId = market.createSellOrder(0, listed, 5e17, closeTime);

        require(market.shares(SELLER, 0) == originalShares - listed, "available shares");
        require(market.escrowedShares(SELLER, 0) == listed, "escrow");
        (address seller,,,, uint256 priceWad) = market.sellOrders(orderId);
        require(seller == SELLER && priceWad == 5e17, "order state");

        vm.prank(SELLER);
        market.cancelSellOrder(orderId);
        require(market.shares(SELLER, 0) == originalShares, "shares returned");
        require(market.escrowedShares(SELLER, 0) == 0, "escrow cleared");
        require(market.totalOrderCancellations() == 1, "cancellation count");
        require(market.totalOrderRecoveries() == 0, "recovery count");
    }

    function testPartialFillsTransferSharesBasisAndProceeds() public {
        uint256 originalShares = market.shares(SELLER, 0);
        vm.prank(SELLER);
        uint256 orderId = market.createSellOrder(0, originalShares, 5e17, closeTime);
        uint256 fill = originalShares / 3;
        uint256 payment = market.quoteOrderFill(orderId, fill);
        uint256 expectedBasis = 1 ether * fill / originalShares;

        vm.prank(BUYER);
        market.fillSellOrder{value: payment}(orderId, fill, payment, closeTime);

        require(market.shares(BUYER, 0) == fill, "buyer shares");
        require(market.costBasis(BUYER, 0) == expectedBasis, "buyer basis");
        require(market.cancellationBasis(BUYER) == expectedBasis, "buyer cancellation basis");
        require(market.claimableProceeds(SELLER) == payment, "seller proceeds");
        require(market.totalPendingProceeds() == payment, "pending proceeds");
        require(market.totalSecondaryTrades() == 1, "trade count");
        require(market.issuedShares(0) == originalShares, "issued shares changed");
    }

    function testFullExitTransfersAllRoundingDust() public {
        uint256 originalShares = market.shares(SELLER, 0);
        vm.prank(SELLER);
        uint256 orderId = market.createSellOrder(0, originalShares, 333333333333333333, closeTime);
        uint256 firstFill = originalShares - 1;
        uint256 firstPayment = market.quoteOrderFill(orderId, firstFill);
        vm.prank(BUYER);
        market.fillSellOrder{value: firstPayment}(orderId, firstFill, firstPayment, closeTime);

        uint256 lastPayment = market.quoteOrderFill(orderId, 1);
        vm.prank(OTHER);
        market.fillSellOrder{value: lastPayment}(orderId, 1, lastPayment, closeTime);

        require(market.costBasis(SELLER, 0) == 0, "basis dust stranded");
        require(market.cancellationBasis(SELLER) == 0, "aggregate basis dust");
        require(
            market.cancellationBasis(BUYER) + market.cancellationBasis(OTHER) == 1 ether,
            "basis not conserved"
        );
    }

    function testFillRoundingAndPaymentProtection() public {
        vm.prank(SELLER);
        uint256 orderId = market.createSellOrder(0, 3, 5e17, closeTime);
        require(market.quoteOrderFill(orderId, 3) == 2, "quote must round up");

        vm.prank(BUYER);
        vm.expectRevert(PredictionMarketV3.PaymentMismatch.selector);
        market.fillSellOrder{value: 1}(orderId, 3, 2, closeTime);

        vm.prank(BUYER);
        vm.expectRevert(PredictionMarketV3.PaymentMismatch.selector);
        market.fillSellOrder{value: 2}(orderId, 3, 1, closeTime);
    }

    function testRejectsInvalidOrdersAndSelfFill() public {
        vm.prank(SELLER);
        vm.expectRevert(PredictionMarketV3.InvalidPrice.selector);
        market.createSellOrder(0, 1, 0, closeTime);

        vm.prank(SELLER);
        vm.expectRevert(PredictionMarketV3.InvalidExpiry.selector);
        market.createSellOrder(0, 1, 1e18, closeTime + 1);

        vm.prank(SELLER);
        uint256 orderId = market.createSellOrder(0, 1, 1e18, closeTime);
        vm.prank(SELLER);
        vm.expectRevert(PredictionMarketV3.SelfFill.selector);
        market.fillSellOrder{value: 1}(orderId, 1, 1, closeTime);
    }

    function testTradingStopsAndEscrowRemainsRecoverableAtClose() public {
        uint256 originalShares = market.shares(SELLER, 0);
        vm.prank(SELLER);
        uint256 orderId = market.createSellOrder(0, originalShares, 5e17, closeTime);
        vm.warp(closeTime);

        vm.prank(BUYER);
        vm.expectRevert(PredictionMarketV3.TradingClosed.selector);
        market.fillSellOrder{value: 1}(orderId, 1, 1, closeTime);
        vm.prank(SELLER);
        vm.expectRevert(PredictionMarketV3.TradingClosed.selector);
        market.cancelSellOrder(orderId);

        vm.prank(SELLER);
        market.recoverSellOrder(orderId);
        require(market.shares(SELLER, 0) == originalShares, "expired shares not recovered");
        require(market.totalOrderRecoveries() == 1, "recovery count");
    }

    function testCancellationRefundFollowsCurrentHolder() public {
        uint256 originalShares = market.shares(SELLER, 0);
        vm.prank(SELLER);
        uint256 orderId = market.createSellOrder(0, originalShares, 5e17, closeTime);
        uint256 payment = market.quoteOrderFill(orderId, originalShares);
        vm.prank(BUYER);
        market.fillSellOrder{value: payment}(orderId, originalShares, payment, closeTime);

        vm.warp(uint256(resolutionTime) + market.GRACE_PERIOD());
        market.cancel();
        uint256 beforeClaim = BUYER.balance;
        vm.prank(BUYER);
        market.claim();

        require(BUYER.balance - beforeClaim == 1 ether, "buyer refund");
        vm.prank(SELLER);
        vm.expectRevert(PredictionMarketV3.NothingToClaim.selector);
        market.claim();
    }

    function testWinningEscrowCanBeClaimedWithoutRecovery() public {
        uint256 winningShares = market.shares(SELLER, 0);
        vm.prank(SELLER);
        uint256 orderId = market.createSellOrder(0, winningShares, 5e17, closeTime);
        vm.warp(resolutionTime);
        vm.prank(ARBITRATOR);
        market.resolve(0);

        uint256 beforeClaim = SELLER.balance;
        vm.prank(SELLER);
        market.claim();
        require(SELLER.balance - beforeClaim == winningShares, "escrowed winner payout");

        vm.prank(SELLER);
        market.recoverSellOrder(orderId);
        require(market.shares(SELLER, 0) == 0, "winning shares recreated");
    }

    function testSellerProceedsRemainSeparateFromCreatorRemainder() public {
        uint256 sold = market.shares(SELLER, 0);
        vm.prank(SELLER);
        uint256 orderId = market.createSellOrder(0, sold, 5e17, closeTime);
        uint256 payment = market.quoteOrderFill(orderId, sold);
        vm.prank(BUYER);
        market.fillSellOrder{value: payment}(orderId, sold, payment, closeTime);

        vm.warp(resolutionTime);
        vm.prank(ARBITRATOR);
        market.resolve(0);
        vm.prank(CREATOR);
        market.claimCreatorRemainder();
        require(address(market).balance >= payment, "creator consumed proceeds");

        uint256 beforeClaim = SELLER.balance;
        vm.prank(SELLER);
        market.claimProceeds();
        require(SELLER.balance - beforeClaim == payment, "proceeds payout");
    }

    function testRejectedProceedsTransferRestoresClaim() public {
        RejectingProceedsSeller rejecting = new RejectingProceedsSeller(market);
        vm.deal(address(this), 1 ether);
        uint256 orderId = rejecting.buyAndList{value: 1 ether}(closeTime);
        uint256 sold = market.escrowedShares(address(rejecting), 0);
        uint256 payment = market.quoteOrderFill(orderId, sold);
        vm.prank(BUYER);
        market.fillSellOrder{value: payment}(orderId, sold, payment, closeTime);

        vm.expectRevert(PredictionMarketV3.TransferFailed.selector);
        rejecting.claimProceeds();
        require(market.claimableProceeds(address(rejecting)) == payment, "proceeds not restored");
    }

    function testFuzzPartialFillConservesBasis(uint96 rawFill) public {
        uint256 originalShares = market.shares(SELLER, 0);
        uint256 fill = uint256(rawFill) % originalShares + 1;
        vm.prank(SELLER);
        uint256 orderId = market.createSellOrder(0, originalShares, 5e17, closeTime);
        uint256 payment = market.quoteOrderFill(orderId, fill);
        vm.prank(BUYER);
        market.fillSellOrder{value: payment}(orderId, fill, payment, closeTime);

        require(
            market.cancellationBasis(SELLER) + market.cancellationBasis(BUYER) == 1 ether,
            "basis conservation"
        );
        require(
            market.shares(BUYER, 0) + market.escrowedShares(SELLER, 0) == originalShares,
            "share conservation"
        );
    }

    function testLocalResolutionLifecycleSettlesAllLiabilities() public {
        uint256 sellerShares = market.shares(SELLER, 0);
        uint256 listed = sellerShares / 2;
        vm.prank(SELLER);
        uint256 filledOrder = market.createSellOrder(0, listed, 5e17, closeTime);
        uint256 payment = market.quoteOrderFill(filledOrder, listed);
        vm.prank(BUYER);
        market.fillSellOrder{value: payment}(filledOrder, listed, payment, closeTime);

        uint256 remainingShares = market.shares(SELLER, 0);
        vm.prank(SELLER);
        uint256 recoveredOrder = market.createSellOrder(0, remainingShares, 6e17, closeTime);
        vm.warp(closeTime);
        vm.prank(SELLER);
        market.recoverSellOrder(recoveredOrder);
        vm.prank(SELLER);
        market.claimProceeds();

        vm.warp(resolutionTime);
        vm.prank(ARBITRATOR);
        market.resolve(0);
        vm.prank(BUYER);
        market.claim();
        vm.prank(SELLER);
        market.claim();
        vm.prank(CREATOR);
        market.claimCreatorRemainder();

        require(address(market).balance == 0, "resolution balance");
        require(market.totalPendingProceeds() == 0, "resolution proceeds");
    }

    function testLocalCancellationLifecycleSettlesAllLiabilities() public {
        uint256 listed = market.shares(SELLER, 0) / 2;
        vm.prank(SELLER);
        uint256 orderId = market.createSellOrder(0, listed, 5e17, closeTime);
        uint256 payment = market.quoteOrderFill(orderId, listed);
        vm.prank(BUYER);
        market.fillSellOrder{value: payment}(orderId, listed, payment, closeTime);
        vm.prank(SELLER);
        market.claimProceeds();

        vm.prank(OTHER);
        market.buy{value: 0.2 ether}(1, 0);
        vm.warp(uint256(resolutionTime) + market.GRACE_PERIOD());
        market.cancel();

        vm.prank(SELLER);
        market.claim();
        vm.prank(BUYER);
        market.claim();
        vm.prank(OTHER);
        market.claim();
        vm.prank(CREATOR);
        market.claimCreatorRemainder();

        require(address(market).balance == 0, "cancellation balance");
        require(market.totalPendingProceeds() == 0, "cancellation proceeds");
    }

    function _outcomes() private pure returns (string[] memory result) {
        result = new string[](2);
        result[0] = "Yes";
        result[1] = "No";
    }
}

contract PredictionMarketFactoryV3Test {
    VmV2Test private constant vm = VmV2Test(address(uint160(uint256(keccak256("hevm cheat code")))));

    function testFactoryCreatesVersionThreeMarket() public {
        PredictionMarketFactoryV3 factory = new PredictionMarketFactoryV3(address(this));
        string[] memory outcomes = new string[](2);
        outcomes[0] = "Yes";
        outcomes[1] = "No";
        address created = factory.createNativeMarket{value: 1 ether}(
            "Will V3 deploy?",
            "Resolves Yes after a successful V3 deployment.",
            outcomes,
            uint64(block.timestamp + 1 days),
            uint64(block.timestamp + 2 days),
            address(0xA11CE)
        );

        require(factory.marketCount() == 1, "factory count");
        require(PredictionMarketV3(created).VERSION() == 3, "version");
        require(PredictionMarketV3(created).creator() == address(this), "creator");
    }

    function testCreatesAndSettlesTokenMarket() public {
        PredictionMarketFactoryV3 factory = new PredictionMarketFactoryV3(address(this));
        KronosightTestSGD token = new KronosightTestSGD(address(this));
        require(keccak256(bytes(token.name())) == keccak256("Kronosight Test SGD"), "name");
        require(keccak256(bytes(token.symbol())) == keccak256("kSGD"), "symbol");
        require(token.decimals() == 6 && token.totalSupply() == 1_000_000e6, "supply");
        factory.setTokenSupported(address(token), true);
        token.approve(address(factory), 1_000e6);

        string[] memory outcomes = new string[](2);
        outcomes[0] = "Yes";
        outcomes[1] = "No";
        address created = factory.createTokenMarket(
            "Will token collateral work?",
            "Resolves Yes when the token lifecycle passes.",
            outcomes,
            uint64(block.timestamp + 1 days),
            uint64(block.timestamp + 2 days),
            address(0xA11CE),
            address(token),
            1_000e6
        );
        PredictionMarketV3 tokenMarket = PredictionMarketV3(created);
        require(tokenMarket.collateralToken() == address(token), "token");
        require(tokenMarket.collateralDecimals() == 6, "decimals");
        require(token.balanceOf(created) == 1_000e6, "funded");
        require(token.balanceOf(address(factory)) == 0, "factory empty");

        address buyer = address(0xBEEF);
        require(token.transfer(buyer, 100e6), "transfer");
        vm.prank(buyer);
        token.approve(created, 100e6);
        vm.prank(buyer);
        uint256 bought = tokenMarket.buyToken(0, 100e6, 0);
        require(bought > 0 && token.balanceOf(created) == 1_100e6, "purchase");

        uint64 tokenCloseTime = tokenMarket.closeTime();
        vm.prank(buyer);
        uint256 orderId = tokenMarket.createSellOrder(0, bought / 2, 5e17, tokenCloseTime);
        uint256 fillShares = bought / 4;
        uint256 payment = tokenMarket.quoteOrderFill(orderId, fillShares);
        address secondBuyer = address(0xD00D);
        require(token.transfer(secondBuyer, payment), "second transfer");
        vm.prank(secondBuyer);
        token.approve(created, payment);
        vm.prank(secondBuyer);
        tokenMarket.fillSellOrderToken(orderId, fillShares, payment, uint64(block.timestamp + 5 minutes));
        require(tokenMarket.shares(secondBuyer, 0) == fillShares, "secondary shares");
        uint256 sellerBeforeProceeds = token.balanceOf(buyer);
        vm.prank(buyer);
        tokenMarket.claimProceeds();
        require(token.balanceOf(buyer) == sellerBeforeProceeds + payment, "seller paid");

        vm.warp(block.timestamp + 2 days);
        vm.prank(address(0xA11CE));
        tokenMarket.resolve(0);
        uint256 beforeClaim = token.balanceOf(buyer);
        vm.prank(buyer);
        tokenMarket.claim();
        require(token.balanceOf(buyer) > beforeClaim, "winner paid");
        vm.prank(secondBuyer);
        tokenMarket.claim();
        tokenMarket.claimCreatorRemainder();
        require(token.balanceOf(created) == 0, "settled");
    }

    function testOwnershipAndDisablingTokenOnlyAffectNewMarkets() public {
        PredictionMarketFactoryV3 factory = new PredictionMarketFactoryV3(address(this));
        KronosightTestSGD token = new KronosightTestSGD(address(this));
        factory.setTokenSupported(address(token), true);
        factory.setTokenSupported(address(token), false);
        (bool supported, uint8 decimals) = factory.tokenConfigs(address(token));
        require(!supported && decimals == 6, "disabled");
        require(factory.supportedTokenCount() == 1, "enumerated once");

        address nextOwner = address(0xB0B);
        factory.transferOwnership(nextOwner);
        vm.prank(nextOwner);
        factory.acceptOwnership();
        require(factory.owner() == nextOwner && factory.pendingOwner() == address(0), "owner");
    }

    function testCanDisableTokenWhenMetadataBecomesUnavailable() public {
        PredictionMarketFactoryV3 factory = new PredictionMarketFactoryV3(address(this));
        MutableMetadataToken token = new MutableMetadataToken();
        factory.setTokenSupported(address(token), true);
        token.setFailMetadata(true);

        factory.setTokenSupported(address(token), false);

        (bool supported, uint8 decimals) = factory.tokenConfigs(address(token));
        require(!supported && decimals == 6, "disabled with stored decimals");
    }

    function testRejectsFeeOnTransferCollateral() public {
        PredictionMarketFactoryV3 factory = new PredictionMarketFactoryV3(address(this));
        FeeToken token = new FeeToken();
        factory.setTokenSupported(address(token), true);
        token.approve(address(factory), 1_000e6);
        string[] memory outcomes = new string[](2);
        outcomes[0] = "Yes";
        outcomes[1] = "No";
        vm.expectRevert(PredictionMarketFactoryV3.UnexpectedBalanceChange.selector);
        factory.createTokenMarket(
            "Will this revert?",
            "Fee-on-transfer collateral must be rejected.",
            outcomes,
            uint64(block.timestamp + 1 days),
            uint64(block.timestamp + 2 days),
            address(0xA11CE),
            address(token),
            1_000e6
        );
    }
}
