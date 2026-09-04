// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

import {PredictionMarket} from "../src/PredictionMarket.sol";
import {PredictionMarketFactory} from "../src/PredictionMarketFactory.sol";

interface Vm {
    function deal(address account, uint256 balance) external;
    function expectRevert(bytes4 selector) external;
    function prank(address sender) external;
    function warp(uint256 timestamp) external;
}

contract ReentrantClaimant {
    PredictionMarket private immutable market;
    bool public reentrySucceeded;

    constructor(PredictionMarket target) {
        market = target;
    }

    function buy() external payable {
        market.buy{value: msg.value}(0, 0);
    }

    function claim() external {
        market.claim();
    }

    receive() external payable {
        (reentrySucceeded,) = address(market).call(abi.encodeCall(PredictionMarket.claim, ()));
    }
}

contract RejectingClaimant {
    PredictionMarket private immutable market;

    constructor(PredictionMarket target) {
        market = target;
    }

    function buy() external payable {
        market.buy{value: msg.value}(0, 0);
    }

    function claim() external {
        market.claim();
    }

    receive() external payable {
        revert("reject ETH");
    }
}

contract PredictionMarketTest {
    Vm private constant vm = Vm(address(uint160(uint256(keccak256("hevm cheat code")))));
    address private constant CREATOR = address(0xCAFE);
    address private constant ARBITRATOR = address(0xA11CE);
    address private constant TRADER = address(0xB0B);
    address private constant SECOND_TRADER = address(0xBEEF);

    PredictionMarket private market;
    uint64 private closeTime;
    uint64 private resolutionTime;

    function setUp() public {
        closeTime = uint64(block.timestamp + 1 days);
        resolutionTime = uint64(block.timestamp + 2 days);
        vm.deal(CREATOR, 10 ether);
        vm.prank(CREATOR);
        market = new PredictionMarket{value: 1 ether}(
            "Will the test pass?",
            "Resolves Yes when the automated suite passes.",
            _outcomes(),
            closeTime,
            resolutionTime,
            ARBITRATOR,
            CREATOR
        );
    }

    function testInitialisesBalancedPool() public view {
        require(market.GRACE_PERIOD() == 1 hours, "grace period");
        require(market.outcomeCount() == 2, "outcome count");
        require(market.poolBalances(0) == 1 ether, "yes balance");
        require(market.poolBalances(1) == 1 ether, "no balance");
        require(address(market).balance == 1 ether, "collateral");
    }

    function testBuyMovesPriceAndIssuesSolventShares() public {
        vm.deal(TRADER, 1 ether);
        uint256 quoted = market.quote(0, 1 ether);
        require(quoted == 1.5 ether, "unexpected quote");

        vm.prank(TRADER);
        market.buy{value: 1 ether}(0, quoted);

        require(market.shares(TRADER, 0) == quoted, "shares not issued");
        require(market.totalVolume() == 1 ether, "volume not tracked");
        require(market.totalBets() == 1, "bet count not tracked");
        require(market.issuedShares(0) <= address(market).balance, "insolvent");
        require(market.quote(0, 1 ether) < quoted, "price did not increase");
        uint256[] memory probabilities = market.probabilities();
        require(probabilities[0] > probabilities[1], "probability did not increase");
        require(probabilities[0] + probabilities[1] == 1e18, "probability total");
    }

    function testSlippageProtection() public {
        vm.deal(TRADER, 1 ether);
        vm.prank(TRADER);
        vm.expectRevert(PredictionMarket.Slippage.selector);
        market.buy{value: 1 ether}(0, 2 ether);
    }

    function testRejectsZeroValueAndInvalidOutcomePurchases() public {
        vm.prank(TRADER);
        vm.expectRevert(PredictionMarket.Slippage.selector);
        market.buy(0, 0);

        vm.deal(TRADER, 1 ether);
        vm.prank(TRADER);
        vm.expectRevert(PredictionMarket.InvalidOutcome.selector);
        market.buy{value: 1 ether}(2, 0);
    }

    function testTradingStopsAtCloseTime() public {
        vm.deal(TRADER, 1 ether);
        vm.warp(closeTime);
        vm.prank(TRADER);
        vm.expectRevert(PredictionMarket.TradingClosed.selector);
        market.buy{value: 1 ether}(0, 0);
    }

    function testResolutionCannotOccurEarly() public {
        vm.prank(ARBITRATOR);
        vm.expectRevert(PredictionMarket.TooEarly.selector);
        market.resolve(0);
    }

    function testCancellationCannotOccurBeforeGracePeriod() public {
        vm.warp(uint256(resolutionTime) + market.GRACE_PERIOD() - 1);
        vm.expectRevert(PredictionMarket.TooEarly.selector);
        market.cancel();
    }

    function testMultipleTradersAndSequentialPurchasesRemainSolvent() public {
        vm.deal(TRADER, 3 ether);
        vm.deal(SECOND_TRADER, 2 ether);

        vm.prank(TRADER);
        market.buy{value: 1 ether}(0, 0);
        vm.prank(SECOND_TRADER);
        market.buy{value: 2 ether}(1, 0);
        vm.prank(TRADER);
        market.buy{value: 1 ether}(0, 0);

        require(market.shares(TRADER, 0) > 0, "first trader shares");
        require(market.shares(SECOND_TRADER, 1) > 0, "second trader shares");
        require(market.totalVolume() == 4 ether, "sequential volume");
        require(market.totalBets() == 3, "sequential bet count");
        require(market.issuedShares(0) <= address(market).balance, "outcome zero insolvent");
        require(market.issuedShares(1) <= address(market).balance, "outcome one insolvent");
    }

    function testOnlyArbitratorCanResolve() public {
        vm.warp(resolutionTime);
        vm.expectRevert(PredictionMarket.NotArbitrator.selector);
        market.resolve(0);

        vm.prank(ARBITRATOR);
        market.resolve(0);
        require(uint256(market.status()) == uint256(PredictionMarket.Status.Resolved));
    }

    function testSettlementStateCannotTransitionTwice() public {
        vm.warp(resolutionTime);
        vm.prank(ARBITRATOR);
        market.resolve(0);

        vm.prank(ARBITRATOR);
        vm.expectRevert(PredictionMarket.InvalidOutcome.selector);
        market.resolve(1);

        vm.warp(uint256(resolutionTime) + market.GRACE_PERIOD());
        vm.expectRevert(PredictionMarket.TooEarly.selector);
        market.cancel();
    }

    function testWinnerAndCreatorCanClaimInEitherOrder() public {
        vm.deal(TRADER, 1 ether);
        vm.prank(TRADER);
        uint256 bought = market.buy{value: 1 ether}(0, 0);
        vm.warp(resolutionTime);
        vm.prank(ARBITRATOR);
        market.resolve(0);

        vm.prank(CREATOR);
        market.claimCreatorRemainder();
        vm.prank(TRADER);
        market.claim();

        require(TRADER.balance == bought, "winner payout");
        require(address(market).balance == 0, "stranded collateral");
    }

    function testCancellationRefundsTraderAndCreator() public {
        vm.deal(TRADER, 1 ether);
        vm.prank(TRADER);
        market.buy{value: 1 ether}(1, 0);
        vm.warp(uint256(resolutionTime) + market.GRACE_PERIOD());
        market.cancel();

        vm.prank(TRADER);
        market.claim();
        vm.prank(CREATOR);
        market.claimCreatorRemainder();

        require(TRADER.balance == 1 ether, "trader refund");
        require(address(market).balance == 0, "stranded cancellation funds");
    }

    function testClaimsCannotBeRepeated() public {
        vm.deal(TRADER, 1 ether);
        vm.prank(TRADER);
        market.buy{value: 1 ether}(0, 0);
        vm.warp(resolutionTime);
        vm.prank(ARBITRATOR);
        market.resolve(0);

        vm.prank(TRADER);
        market.claim();
        vm.prank(TRADER);
        vm.expectRevert(PredictionMarket.NothingToClaim.selector);
        market.claim();

        vm.prank(CREATOR);
        market.claimCreatorRemainder();
        vm.prank(CREATOR);
        vm.expectRevert(PredictionMarket.NothingToClaim.selector);
        market.claimCreatorRemainder();
    }

    function testUnavailableAndUnauthorizedClaimsRevert() public {
        vm.expectRevert(PredictionMarket.NothingToClaim.selector);
        market.claim();

        vm.expectRevert(PredictionMarket.NothingToClaim.selector);
        market.claimCreatorRemainder();

        vm.warp(resolutionTime);
        vm.prank(ARBITRATOR);
        market.resolve(0);

        vm.prank(TRADER);
        vm.expectRevert(PredictionMarket.NothingToClaim.selector);
        market.claim();

        vm.prank(TRADER);
        vm.expectRevert(PredictionMarket.NothingToClaim.selector);
        market.claimCreatorRemainder();
    }

    function testRejectsEmptyAndDuplicateOutcomes() public {
        string[] memory invalid = new string[](2);
        invalid[0] = "Yes";
        invalid[1] = "Yes";
        vm.prank(CREATOR);
        vm.expectRevert(PredictionMarket.InvalidMarket.selector);
        new PredictionMarket{value: 1 ether}(
            "Question?", "Resolution criteria", invalid, closeTime, resolutionTime, ARBITRATOR, CREATOR
        );

        invalid[1] = "";
        vm.prank(CREATOR);
        vm.expectRevert(PredictionMarket.InvalidMarket.selector);
        new PredictionMarket{value: 1 ether}(
            "Question?", "Resolution criteria", invalid, closeTime, resolutionTime, ARBITRATOR, CREATOR
        );
    }

    function testSupportsMaximumEightOutcomes() public {
        string[] memory outcomes = new string[](8);
        outcomes[0] = "One";
        outcomes[1] = "Two";
        outcomes[2] = "Three";
        outcomes[3] = "Four";
        outcomes[4] = "Five";
        outcomes[5] = "Six";
        outcomes[6] = "Seven";
        outcomes[7] = "Eight";
        vm.prank(CREATOR);
        PredictionMarket eightOutcomeMarket = new PredictionMarket{value: 1 ether}(
            "Which outcome?", "Resolves to exactly one named outcome.", outcomes,
            closeTime, resolutionTime, ARBITRATOR, CREATOR
        );
        require(eightOutcomeMarket.outcomeCount() == 8, "maximum outcomes");
        uint256[] memory probabilities = eightOutcomeMarket.probabilities();
        uint256 total;
        for (uint256 i; i < probabilities.length; ++i) total += probabilities[i];
        require(total == 1e18, "eight-outcome probability total");
    }

    function testThreeOutcomeProbabilitiesNormaliseExactly() public {
        string[] memory outcomes = new string[](3);
        outcomes[0] = "One";
        outcomes[1] = "Two";
        outcomes[2] = "Three";
        vm.prank(CREATOR);
        PredictionMarket threeOutcomeMarket = new PredictionMarket{value: 1 ether}(
            "Which outcome?", "Resolves to exactly one named outcome.", outcomes,
            closeTime, resolutionTime, ARBITRATOR, CREATOR
        );

        uint256[] memory probabilities = threeOutcomeMarket.probabilities();
        require(
            probabilities[0] + probabilities[1] + probabilities[2] == 1e18,
            "three-outcome probability total"
        );
    }

    function testRejectsCreatorAsArbitrator() public {
        vm.prank(CREATOR);
        vm.expectRevert(PredictionMarket.InvalidMarket.selector);
        new PredictionMarket{value: 1 ether}(
            "Question?", "Resolution criteria", _outcomes(),
            closeTime, resolutionTime, CREATOR, CREATOR
        );
    }

    function testFuzzQuoteIsCollateralised(uint96 rawInvestment) public view {
        uint256 investment = uint256(rawInvestment) % 100_000 ether + 1;
        uint256 quoted = market.quote(0, investment);
        require(quoted >= investment, "quote below investment");
        require(quoted <= market.totalCollateral() + investment, "quote exceeds collateral");
    }

    function testLargeQuoteUsesFullPrecisionMath() public {
        uint256 liquidity = uint256(1) << 192;
        vm.deal(CREATOR, liquidity);
        vm.prank(CREATOR);
        PredictionMarket largeMarket = new PredictionMarket{value: liquidity}(
            "Will large arithmetic work?",
            "Resolves Yes when a full-precision quote succeeds.",
            _outcomes(),
            closeTime,
            resolutionTime,
            ARBITRATOR,
            CREATOR
        );

        uint256 quoted = largeMarket.quote(0, liquidity);
        require(quoted == liquidity + liquidity / 2, "large quote");
        require(quoted <= largeMarket.totalCollateral() + liquidity, "large quote insolvent");
    }

    function testClaimRejectsReentrancyWithoutBlockingPayout() public {
        ReentrantClaimant claimant = new ReentrantClaimant(market);
        vm.deal(address(this), 1 ether);
        claimant.buy{value: 1 ether}();
        uint256 payout = market.shares(address(claimant), 0);
        vm.warp(resolutionTime);
        vm.prank(ARBITRATOR);
        market.resolve(0);

        claimant.claim();

        require(!claimant.reentrySucceeded(), "reentry succeeded");
        require(address(claimant).balance == payout, "payout blocked");
        require(market.shares(address(claimant), 0) == 0, "shares not cleared");
    }

    function testRejectedTransferRestoresClaimState() public {
        RejectingClaimant claimant = new RejectingClaimant(market);
        vm.deal(address(this), 1 ether);
        claimant.buy{value: 1 ether}();
        uint256 payout = market.shares(address(claimant), 0);
        vm.warp(resolutionTime);
        vm.prank(ARBITRATOR);
        market.resolve(0);

        vm.expectRevert(PredictionMarket.TransferFailed.selector);
        claimant.claim();

        require(market.shares(address(claimant), 0) == payout, "claim state not restored");
    }

    function _outcomes() private pure returns (string[] memory result) {
        result = new string[](2);
        result[0] = "Yes";
        result[1] = "No";
    }
}

contract PredictionMarketFactoryTest {
    function testFactoryTracksCreatorAndMarket() public {
        PredictionMarketFactory factory = new PredictionMarketFactory();
        string[] memory outcomes = new string[](2);
        outcomes[0] = "Yes";
        outcomes[1] = "No";
        address created = factory.createMarket{value: 1 ether}(
            "Will this deploy?",
            "Resolves Yes after successful deployment.",
            outcomes,
            uint64(block.timestamp + 1 days),
            uint64(block.timestamp + 2 days),
            address(0xA11CE)
        );

        require(factory.marketCount() == 1, "factory count");
        require(PredictionMarket(created).creator() == address(this), "creator");
    }
}
