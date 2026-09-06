// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

import {KronosightTestSGD} from "../src/KronosightTestSGD.sol";
import {PredictionMarketV4} from "../src/PredictionMarketV4.sol";
import {PredictionMarketFactoryV4} from "../src/PredictionMarketFactoryV4.sol";
import {TopicReputationRegistryV4} from "../src/TopicReputationRegistryV4.sol";

interface VmV4Local {
    function deal(address account, uint256 balance) external;
    function expectRevert(bytes4 selector) external;
    function prank(address sender) external;
    function warp(uint256 timestamp) external;
}

contract FeeTokenV4 {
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

contract RejectingProceedsSellerV4 {
    PredictionMarketV4 private immutable market;

    constructor(PredictionMarketV4 target) { market = target; }

    function buyAndList(uint64 expiry) external payable returns (uint256 orderId) {
        uint256 bought = market.buy{value: msg.value}(0, 0);
        orderId = market.createSellOrder(0, bought, 5e17, expiry);
    }

    function claimProceeds() external { market.claimProceeds(); }

    receive() external payable { revert("reject ETH"); }
}

contract TopicReputationRegistryV4LocalTest {
    VmV4Local private constant vm = VmV4Local(address(uint160(uint256(keccak256("hevm cheat code")))));
    bytes32 private constant TECHNOLOGY = keccak256("technology");
    bytes32 private constant POLITICS = keccak256("politics");
    address private constant FORECASTER = address(0xB0B);

    TopicReputationRegistryV4 private registry;

    function setUp() public {
        registry = new TopicReputationRegistryV4(address(this));
        registry.configureTopic(TECHNOLOGY, "Technology", true);
        registry.configureTopic(POLITICS, "Politics", true);
    }

    function testNeutralScoreAndTopicIsolation() public {
        require(registry.effectiveScore(FORECASTER, TECHNOLOGY) == 0.5e18, "neutral score");
        _registerSelf(TECHNOLOGY);
        registry.recordObservation(FORECASTER, 1e18, 10e18);

        require(registry.effectiveScore(FORECASTER, TECHNOLOGY) == 1e18, "technology score");
        require(registry.effectiveScore(FORECASTER, POLITICS) == 0.5e18, "politics leaked");
    }

    function testEvidenceWeightedAverageAndPerMarketCap() public {
        _registerSelf(TECHNOLOGY);
        registry.recordObservation(FORECASTER, 1e18, 2_000e18);
        (uint128 score, uint128 evidence, uint64 forecasts, uint64 updatedAt) =
            registry.reputations(FORECASTER, TECHNOLOGY);
        require(score == 1e18, "first score");
        require(evidence == 1_000e18, "evidence cap");
        require(forecasts == 1 && updatedAt != 0, "metadata");

        address secondMarket = address(0xF0CA57);
        registry.registerMarket(secondMarket, TECHNOLOGY);
        vm.prank(secondMarket);
        registry.recordObservation(FORECASTER, 0, 500e18);
        (score, evidence, forecasts, updatedAt) = registry.reputations(FORECASTER, TECHNOLOGY);
        require(score == 666_666_666_666_666_666, "weighted score");
        require(evidence == 1_500e18, "combined evidence");
        require(forecasts == 2 && updatedAt != 0, "combined metadata");

        TopicReputationRegistryV4 second = new TopicReputationRegistryV4(address(this));
        second.configureTopic(TECHNOLOGY, "Technology", true);
        second.setFactory(address(this));
        second.registerMarket(address(this), TECHNOLOGY);
        second.recordObservation(FORECASTER, 0, 1e18);
        require(second.effectiveScore(FORECASTER, TECHNOLOGY) == 0.1e18, "minimum score");
    }

    function testEstablishedAfterFiveResolvedForecasts() public {
        address established = address(0xE57);
        for (uint256 i; i < 5; ++i) {
            address registeredMarket = address(uint160(0x1000 + i));
            registry.setFactory(address(this));
            registry.registerMarket(registeredMarket, TECHNOLOGY);
            vm.prank(registeredMarket);
            registry.recordObservation(established, 1e18, 1e18);
            if (i < 4) require(!registry.isEstablished(established, TECHNOLOGY), "established too early");
        }
        require(registry.isEstablished(established, TECHNOLOGY), "not established");

        vm.prank(address(0x1000));
        vm.expectRevert(TopicReputationRegistryV4.AlreadyRecorded.selector);
        registry.recordObservation(established, 1e18, 1e18);
    }

    function testRejectsUnauthorizedAndInvalidObservations() public {
        vm.expectRevert(TopicReputationRegistryV4.NotMarket.selector);
        registry.recordObservation(FORECASTER, 1e18, 1e18);

        _registerSelf(TECHNOLOGY);
        vm.expectRevert(TopicReputationRegistryV4.InvalidInput.selector);
        registry.recordObservation(FORECASTER, 1e18 + 1, 1e18);
        vm.expectRevert(TopicReputationRegistryV4.InvalidInput.selector);
        registry.recordObservation(FORECASTER, 1e18, 0);
    }

    function testTopicAdministrationAndTwoStepOwnership() public {
        registry.configureTopic(TECHNOLOGY, "Technology", false);
        (bool enabled,) = registry.topics(TECHNOLOGY);
        require(!enabled, "topic enabled");

        address next = address(0xA11CE);
        registry.transferOwnership(next);
        vm.prank(next);
        registry.acceptOwnership();
        require(registry.owner() == next && registry.pendingOwner() == address(0), "ownership");

        vm.expectRevert(TopicReputationRegistryV4.NotOwner.selector);
        registry.configureTopic(POLITICS, "Politics", false);
    }

    function _registerSelf(bytes32 topic) private {
        registry.setFactory(address(this));
        registry.registerMarket(address(this), topic);
    }
}

contract PredictionMarketV4LocalLifecycleTest {
    VmV4Local private constant vm = VmV4Local(address(uint160(uint256(keccak256("hevm cheat code")))));
    bytes32 private constant TOPIC = keccak256("technology");
    address private constant CREATOR = address(0xCAFE);
    address private constant ARBITRATOR = address(0xA11CE);
    address private constant SELLER = address(0xB0B);
    address private constant BUYER = address(0xBEEF);
    address private constant OTHER = address(0xD00D);

    TopicReputationRegistryV4 private registry;
    PredictionMarketFactoryV4 private factory;
    PredictionMarketV4 private market;
    uint64 private closeTime;
    uint64 private resolutionTime;

    function setUp() public {
        registry = new TopicReputationRegistryV4(address(this));
        registry.configureTopic(TOPIC, "Technology", true);
        factory = new PredictionMarketFactoryV4(address(this), address(registry));
        registry.setFactory(address(factory));
        closeTime = uint64(block.timestamp + 1 days);
        resolutionTime = uint64(block.timestamp + 2 days);
        vm.deal(CREATOR, 10 ether);
        vm.prank(CREATOR);
        market = PredictionMarketV4(payable(factory.createNativeMarket{value: 1 ether}(
            "Will V4 work?", "Resolves Yes when local tests pass.", _outcomes(), closeTime,
            resolutionTime, ARBITRATOR, TOPIC
        )));
        vm.deal(SELLER, 3 ether);
        vm.deal(BUYER, 3 ether);
        vm.deal(OTHER, 3 ether);
        vm.prank(SELLER);
        market.buy{value: 1 ether}(0, 0);
    }

    function testFactoryRegistersVersionAndTopic() public view {
        require(market.VERSION() == 4, "version");
        require(address(market.reputationRegistry()) == address(registry), "registry");
        require(market.topicId() == TOPIC && registry.marketTopics(address(market)) == TOPIC, "topic");
    }

    function testSignalFreezesAtCloseAndFinancialPriceRemainsSeparate() public {
        uint256[] memory marketPrices = market.probabilities();
        uint256[] memory signal = market.reputationWeightedProbabilities();
        require(marketPrices[0] != signal[0], "signals unexpectedly equal");
        uint256 frozen = market.aggregateWeightedContribution(0);

        vm.warp(closeTime);
        vm.prank(BUYER);
        vm.expectRevert(PredictionMarketV4.TradingClosed.selector);
        market.buy{value: 1 ether}(0, 0);
        require(market.aggregateWeightedContribution(0) == frozen, "signal changed");

        vm.warp(resolutionTime);
        vm.prank(ARBITRATOR);
        market.resolve(0);
        market.finalizeReputation(SELLER);
        require(market.aggregateWeightedContribution(0) == frozen, "resolution changed signal");
        uint256[] memory finalizedSignal = market.reputationWeightedProbabilities();
        require(finalizedSignal[0] == signal[0] && finalizedSignal[1] == signal[1], "finalization changed signal");
    }

    function testInheritedOrderValidationAndPostCloseRecovery() public {
        uint256 originalShares = market.shares(SELLER, 0);
        vm.prank(SELLER);
        vm.expectRevert(PredictionMarketV4.InvalidPrice.selector);
        market.createSellOrder(0, 1, 0, closeTime);

        vm.prank(SELLER);
        uint256 orderId = market.createSellOrder(0, 1, 1e18, closeTime);
        vm.prank(SELLER);
        vm.expectRevert(PredictionMarketV4.SelfFill.selector);
        market.fillSellOrder{value: 1}(orderId, 1, 1, closeTime);

        vm.warp(closeTime);
        vm.prank(BUYER);
        vm.expectRevert(PredictionMarketV4.TradingClosed.selector);
        market.fillSellOrder{value: 1}(orderId, 1, 1, closeTime);
        vm.prank(SELLER);
        market.recoverSellOrder(orderId);
        require(market.escrowedShares(SELLER, 0) == 0, "escrow not recovered");
        require(market.shares(SELLER, 0) == originalShares, "shares not returned");
        require(market.totalOrderRecoveries() == 1, "recovery count");
    }

    function testInheritedFailedProceedsTransferRestoresPullBalance() public {
        RejectingProceedsSellerV4 rejecting = new RejectingProceedsSellerV4(market);
        vm.deal(address(this), 1 ether);
        uint256 orderId = rejecting.buyAndList{value: 1 ether}(closeTime);
        uint256 sold = market.escrowedShares(address(rejecting), 0);
        _fillNative(orderId, sold, BUYER);
        uint256 proceeds = market.claimableProceeds(address(rejecting));

        vm.expectRevert(PredictionMarketV4.TransferFailed.selector);
        rejecting.claimProceeds();
        require(market.claimableProceeds(address(rejecting)) == proceeds, "proceeds not restored");
        require(market.totalPendingProceeds() == proceeds, "pending proceeds changed");
    }

    function testPartialAndFullExitConserveInfluenceAndShares() public {
        uint256 originalShares = market.shares(SELLER, 0);
        uint256 originalBasis = market.signalBasis(SELLER, 0);
        uint256 originalContribution = market.weightedContribution(SELLER, 0);
        vm.prank(SELLER);
        uint256 orderId = market.createSellOrder(0, originalShares, 5e17, closeTime);

        uint256 partialFill = originalShares / 3;
        _fillNative(orderId, partialFill, BUYER);
        _fillNative(orderId, originalShares - partialFill, OTHER);

        require(market.signalBasis(SELLER, 0) == 0, "seller basis dust");
        require(market.weightedContribution(SELLER, 0) == 0, "seller influence dust");
        require(market.signalBasis(BUYER, 0) + market.signalBasis(OTHER, 0) == originalBasis, "basis");
        uint256 splitContribution =
            market.weightedContribution(BUYER, 0) + market.weightedContribution(OTHER, 0);
        require(splitContribution <= originalContribution, "contribution increased");
        require(originalContribution - splitContribution <= 1, "rounding drift");
        require(market.shares(BUYER, 0) + market.shares(OTHER, 0) == originalShares, "shares");
        require(market.aggregateSignalBasis(0) == originalBasis, "aggregate basis");
        require(market.aggregateWeightedContribution(0) == splitContribution, "aggregate contribution");
    }

    function testFuzzPartialFillConservesSignal(uint96 rawFill) public {
        _establishPerfectBuyerScore();
        uint256 originalShares = market.shares(SELLER, 0);
        uint256 minimumFill = originalShares / 100 + 1;
        uint256 fill = uint256(rawFill) % (originalShares - minimumFill + 1) + minimumFill;
        vm.prank(SELLER);
        uint256 orderId = market.createSellOrder(0, originalShares, 5e17, closeTime);
        _fillNative(orderId, fill, BUYER);

        require(market.signalBasis(SELLER, 0) + market.signalBasis(BUYER, 0) == 1 ether, "basis");
        uint256 expectedWeight = market.weightedContribution(SELLER, 0) + market.signalBasis(BUYER, 0);
        require(
            market.weightedContribution(BUYER, 0) == market.signalBasis(BUYER, 0),
            "buyer score not applied"
        );
        require(market.aggregateWeightedContribution(0) == expectedWeight, "aggregate weight");
        require(expectedWeight > 0.5 ether, "weight did not increase");
        require(
            market.shares(BUYER, 0) + market.escrowedShares(SELLER, 0) == originalShares,
            "share conservation"
        );
    }

    function testLocalNativeResolutionSettlesFinancialAndReputationLiabilities() public {
        uint256 sellerShares = market.shares(SELLER, 0);
        vm.prank(SELLER);
        uint256 orderId = market.createSellOrder(0, sellerShares / 2, 5e17, closeTime);
        _fillNative(orderId, sellerShares / 2, BUYER);
        vm.prank(SELLER);
        market.claimProceeds();

        uint256 escrowedWinningShares = market.shares(SELLER, 0);
        vm.prank(SELLER);
        uint256 outstandingOrder =
            market.createSellOrder(0, escrowedWinningShares, 6e17, closeTime);

        vm.warp(uint256(resolutionTime) - 1);
        vm.prank(ARBITRATOR);
        vm.expectRevert(PredictionMarketV4.TooEarly.selector);
        market.resolve(0);
        vm.warp(resolutionTime);
        vm.prank(OTHER);
        vm.expectRevert(PredictionMarketV4.NotArbitrator.selector);
        market.resolve(0);
        vm.prank(ARBITRATOR);
        market.resolve(0);
        market.finalizeReputation(SELLER);
        market.finalizeReputation(BUYER);

        uint256 sellerWinningShares = market.shares(SELLER, 0) + market.escrowedShares(SELLER, 0);
        uint256 buyerWinningShares = market.shares(BUYER, 0);
        uint256 sellerBalanceBefore = SELLER.balance;
        vm.prank(SELLER);
        market.claim();
        require(SELLER.balance == sellerBalanceBefore + sellerWinningShares, "seller payout");
        vm.prank(SELLER);
        market.recoverSellOrder(outstandingOrder);
        require(market.shares(SELLER, 0) == 0, "consumed shares restored");
        require(market.escrowedShares(SELLER, 0) == 0, "consumed escrow restored");

        uint256 buyerBalanceBefore = BUYER.balance;
        vm.prank(BUYER);
        market.claim();
        require(BUYER.balance == buyerBalanceBefore + buyerWinningShares, "buyer payout");
        vm.prank(CREATOR);
        market.claimCreatorRemainder();

        require(address(market).balance == 0, "native balance");
        require(market.totalPendingProceeds() == 0, "pending proceeds");
        require(registry.effectiveScore(SELLER, TOPIC) == 1e18, "seller reputation");
        require(registry.effectiveScore(BUYER, TOPIC) == 1e18, "buyer reputation");
    }

    function testCancellationCannotFinalizeReputationAndSettlesAllLiabilities() public {
        uint256 sellerShares = market.shares(SELLER, 0);
        vm.prank(SELLER);
        uint256 orderId = market.createSellOrder(0, sellerShares, 5e17, closeTime);
        _fillNative(orderId, sellerShares, BUYER);
        vm.prank(SELLER);
        market.claimProceeds();

        vm.warp(uint256(resolutionTime) + market.GRACE_PERIOD() - 1);
        vm.expectRevert(PredictionMarketV4.TooEarly.selector);
        market.cancel();
        vm.warp(uint256(resolutionTime) + market.GRACE_PERIOD());
        market.cancel();
        vm.expectRevert(PredictionMarketV4.TooEarly.selector);
        market.finalizeReputation(BUYER);
        vm.prank(BUYER);
        market.claim();
        vm.prank(CREATOR);
        market.claimCreatorRemainder();

        require(address(market).balance == 0, "cancel balance");
        require(registry.effectiveScore(BUYER, TOPIC) == 0.5e18, "reputation changed");
    }

    function _fillNative(uint256 orderId, uint256 sharesToBuy, address buyer) private {
        uint256 payment = market.quoteOrderFill(orderId, sharesToBuy);
        vm.prank(buyer);
        market.fillSellOrder{value: payment}(orderId, sharesToBuy, payment, closeTime);
    }

    function _establishPerfectBuyerScore() private {
        vm.deal(address(this), 1 ether);
        PredictionMarketV4 scoringMarket = PredictionMarketV4(payable(factory.createNativeMarket{value: 0.1 ether}(
            "Did the local score seed resolve?", "Short-lived local scoring fixture.", _outcomes(),
            uint64(block.timestamp + 1), uint64(block.timestamp + 2), ARBITRATOR, TOPIC
        )));
        vm.prank(BUYER);
        scoringMarket.buy{value: 0.1 ether}(0, 0);
        vm.warp(block.timestamp + 2);
        vm.prank(ARBITRATOR);
        scoringMarket.resolve(0);
        scoringMarket.finalizeReputation(BUYER);
        require(registry.effectiveScore(BUYER, TOPIC) == 1e18, "buyer score seed");
    }

    function _outcomes() private pure returns (string[] memory result) {
        result = new string[](2);
        result[0] = "Yes";
        result[1] = "No";
    }
}

contract PredictionMarketFactoryV4LocalTest {
    VmV4Local private constant vm = VmV4Local(address(uint160(uint256(keccak256("hevm cheat code")))));
    bytes32 private constant TOPIC = keccak256("economics");
    address private constant ARBITRATOR = address(0xA11CE);
    address private constant BUYER = address(0xBEEF);
    address private constant SECOND_BUYER = address(0xD00D);

    TopicReputationRegistryV4 private registry;
    PredictionMarketFactoryV4 private factory;

    function setUp() public {
        registry = new TopicReputationRegistryV4(address(this));
        registry.configureTopic(TOPIC, "Economics", true);
        factory = new PredictionMarketFactoryV4(address(this), address(registry));
        registry.setFactory(address(factory));
    }

    function testRejectsDisabledTopicAndFeeOnTransferToken() public {
        bytes32 disabled = keccak256("disabled");
        registry.configureTopic(disabled, "Disabled", false);
        vm.expectRevert(PredictionMarketFactoryV4.InvalidMarketTopic.selector);
        factory.createNativeMarket{value: 1 ether}(
            "Question?", "Description", _outcomes(), uint64(block.timestamp + 1 days),
            uint64(block.timestamp + 2 days), ARBITRATOR, disabled
        );

        FeeTokenV4 feeToken = new FeeTokenV4();
        factory.setTokenSupported(address(feeToken), true);
        feeToken.approve(address(factory), 1_000e6);
        vm.expectRevert(PredictionMarketFactoryV4.UnexpectedBalanceChange.selector);
        factory.createTokenMarket(
            "Question?", "Description", _outcomes(), uint64(block.timestamp + 1 days),
            uint64(block.timestamp + 2 days), ARBITRATOR, TOPIC, address(feeToken), 1_000e6
        );
    }

    function testLocalTokenCancellationSettlesAllLiabilities() public {
        KronosightTestSGD token = new KronosightTestSGD(address(this));
        factory.setTokenSupported(address(token), true);
        token.approve(address(factory), 1_000e6);
        PredictionMarketV4 tokenMarket = PredictionMarketV4(factory.createTokenMarket(
            "Will token V4 work?", "Local token cancellation lifecycle", _outcomes(),
            uint64(block.timestamp + 1 days), uint64(block.timestamp + 2 days), ARBITRATOR,
            TOPIC, address(token), 1_000e6
        ));
        require(tokenMarket.collateralDecimals() == 6, "decimals");
        require(registry.marketTopics(address(tokenMarket)) == TOPIC, "registration");

        require(token.transfer(BUYER, 100e6), "buyer funding");
        vm.prank(BUYER);
        token.approve(address(tokenMarket), 100e6);
        vm.prank(BUYER);
        tokenMarket.buyToken(0, 100e6, 0);
        require(tokenMarket.signalBasis(BUYER, 0) == 100e6, "token signal basis");

        vm.warp(uint256(tokenMarket.resolutionTime()) + tokenMarket.GRACE_PERIOD());
        tokenMarket.cancel();
        vm.expectRevert(PredictionMarketV4.TooEarly.selector);
        tokenMarket.finalizeReputation(BUYER);
        vm.prank(BUYER);
        tokenMarket.claim();
        tokenMarket.claimCreatorRemainder();

        require(token.balanceOf(address(tokenMarket)) == 0, "token balance");
        require(tokenMarket.totalPendingProceeds() == 0, "token proceeds");
    }

    function testInheritedTokenResolutionSettlesAllLiabilitiesAndReputation() public {
        KronosightTestSGD token = new KronosightTestSGD(address(this));
        factory.setTokenSupported(address(token), true);
        token.approve(address(factory), 1_000e6);
        PredictionMarketV4 tokenMarket = PredictionMarketV4(factory.createTokenMarket(
            "Will token V4 resolve?", "Local token resolution lifecycle", _outcomes(),
            uint64(block.timestamp + 1 days), uint64(block.timestamp + 2 days), ARBITRATOR,
            TOPIC, address(token), 1_000e6
        ));

        require(token.transfer(BUYER, 100e6), "buyer funding");
        vm.prank(BUYER);
        token.approve(address(tokenMarket), 100e6);
        vm.prank(BUYER);
        uint256 bought = tokenMarket.buyToken(0, 100e6, 0);

        uint64 tokenCloseTime = tokenMarket.closeTime();
        vm.prank(BUYER);
        uint256 orderId = tokenMarket.createSellOrder(0, bought / 2, 5e17, tokenCloseTime);
        uint256 fillShares = bought / 4;
        uint256 payment = tokenMarket.quoteOrderFill(orderId, fillShares);
        require(token.transfer(SECOND_BUYER, payment), "secondary buyer funding");
        vm.prank(SECOND_BUYER);
        token.approve(address(tokenMarket), payment);
        vm.prank(SECOND_BUYER);
        tokenMarket.fillSellOrderToken(orderId, fillShares, payment, tokenCloseTime);
        require(tokenMarket.shares(SECOND_BUYER, 0) == fillShares, "secondary shares");
        uint256 sellerBeforeProceeds = token.balanceOf(BUYER);
        vm.prank(BUYER);
        tokenMarket.claimProceeds();
        require(token.balanceOf(BUYER) == sellerBeforeProceeds + payment, "token seller proceeds");

        vm.warp(tokenMarket.resolutionTime());
        vm.prank(ARBITRATOR);
        tokenMarket.resolve(0);
        tokenMarket.finalizeReputation(BUYER);
        tokenMarket.finalizeReputation(SECOND_BUYER);
        vm.prank(BUYER);
        tokenMarket.claim();
        vm.prank(SECOND_BUYER);
        tokenMarket.claim();
        tokenMarket.claimCreatorRemainder();

        require(token.balanceOf(address(tokenMarket)) == 0, "token balance");
        require(tokenMarket.totalPendingProceeds() == 0, "token proceeds");
        require(registry.effectiveScore(BUYER, TOPIC) == 1e18, "token reputation");
    }

    function _outcomes() private pure returns (string[] memory result) {
        result = new string[](2);
        result[0] = "Yes";
        result[1] = "No";
    }
}
