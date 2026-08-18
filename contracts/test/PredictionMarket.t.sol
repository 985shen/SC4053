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

contract PredictionMarketTest {
    Vm private constant vm = Vm(address(uint160(uint256(keccak256("hevm cheat code")))));
    address private constant CREATOR = address(0xCAFE);
    address private constant ARBITRATOR = address(0xA11CE);
    address private constant TRADER = address(0xB0B);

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

    function testOnlyArbitratorCanResolve() public {
        vm.warp(resolutionTime);
        vm.expectRevert(PredictionMarket.NotArbitrator.selector);
        market.resolve(0);

        vm.prank(ARBITRATOR);
        market.resolve(0);
        require(uint256(market.status()) == uint256(PredictionMarket.Status.Resolved));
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

    function testFuzzQuoteIsCollateralised(uint96 rawInvestment) public view {
        uint256 investment = uint256(rawInvestment) % 100_000 ether + 1;
        uint256 quoted = market.quote(0, investment);
        require(quoted >= investment, "quote below investment");
        require(quoted <= market.totalCollateral() + investment, "quote exceeds collateral");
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
            address(this)
        );

        require(factory.marketCount() == 1, "factory count");
        require(PredictionMarket(created).creator() == address(this), "creator");
    }
}
