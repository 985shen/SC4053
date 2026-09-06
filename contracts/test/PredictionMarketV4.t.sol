// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

import {PredictionMarketV4} from "../src/PredictionMarketV4.sol";
import {PredictionMarketFactoryV4} from "../src/PredictionMarketFactoryV4.sol";
import {TopicReputationRegistryV4} from "../src/TopicReputationRegistryV4.sol";

interface VmV4 { function deal(address, uint256) external; function prank(address) external; function warp(uint256) external; }

contract PredictionMarketV4Test {
    VmV4 private constant vm = VmV4(address(uint160(uint256(keccak256("hevm cheat code")))));
    address private constant BUYER = address(0xB0B);
    address private constant SECOND = address(0xCAFE);
    address private constant ARBITRATOR = address(0xA11CE);
    bytes32 private constant TOPIC = keccak256("technology");
    TopicReputationRegistryV4 private registry;
    PredictionMarketFactoryV4 private factory;
    PredictionMarketV4 private market;

    function setUp() public {
        registry = new TopicReputationRegistryV4(address(this));
        registry.configureTopic(TOPIC, "Technology", true);
        factory = new PredictionMarketFactoryV4(address(this), address(registry));
        registry.setFactory(address(factory));
        string[] memory outcomes = new string[](2); outcomes[0] = "Yes"; outcomes[1] = "No";
        market = PredictionMarketV4(payable(factory.createNativeMarket{value: 1 ether}(
            "Will it happen?", "Objective resolution", outcomes, uint64(block.timestamp + 1 days),
            uint64(block.timestamp + 2 days), ARBITRATOR, TOPIC
        )));
        vm.deal(BUYER, 2 ether); vm.deal(SECOND, 2 ether);
    }

    function testPrimaryAndSecondaryInfluenceUsesBuyerSnapshot() public {
        vm.prank(BUYER); uint256 bought = market.buy{value: 1 ether}(0, 1);
        require(market.signalBasis(BUYER, 0) == 1 ether, "buyer basis");
        require(market.weightedContribution(BUYER, 0) == 0.5 ether, "neutral weight");
        vm.prank(BUYER); uint256 order = market.createSellOrder(0, bought, 5e17, uint64(block.timestamp + 1 days));
        uint256 payment = market.quoteOrderFill(order, bought);
        vm.prank(SECOND); market.fillSellOrder{value: payment}(order, bought, payment, uint64(block.timestamp + 1 hours));
        require(market.signalBasis(BUYER, 0) == 0 && market.weightedContribution(BUYER, 0) == 0, "seller influence");
        require(market.signalBasis(SECOND, 0) == 1 ether, "transferred basis");
        require(market.aggregateWeightedContribution(0) == 0.5 ether, "aggregate weight");
    }

    function testPartialResaleWithZeroSignalBasisTransfersNoInfluence() public {
        vm.prank(BUYER); uint256 bought = market.buy{value: 1 ether}(0, 1);
        require(bought > 2, "purchase supports dust transfer");
        vm.prank(BUYER); uint256 firstOrder = market.createSellOrder(0, 2, 5e17, uint64(block.timestamp + 1 days));

        uint256 dustPayment = market.quoteOrderFill(firstOrder, 1);
        vm.prank(SECOND); market.fillSellOrder{value: dustPayment}(firstOrder, 1, dustPayment, uint64(block.timestamp + 1 hours));
        vm.prank(SECOND); market.fillSellOrder{value: dustPayment}(firstOrder, 1, dustPayment, uint64(block.timestamp + 1 hours));
        require(market.shares(SECOND, 0) == 2, "dust shares");
        require(market.signalBasis(SECOND, 0) == 0, "rounded signal basis");

        vm.prank(SECOND); uint256 resaleOrder = market.createSellOrder(0, 2, 5e17, uint64(block.timestamp + 1 days));
        vm.prank(BUYER); market.fillSellOrder{value: dustPayment}(resaleOrder, 1, dustPayment, uint64(block.timestamp + 1 hours));

        require(market.signalBasis(SECOND, 0) == 0, "seller signal unchanged");
        require(market.weightedContribution(SECOND, 0) == 0, "seller contribution unchanged");
        require(market.signalBasis(BUYER, 0) == 1 ether, "buyer signal unchanged");
        require(market.escrowedShares(SECOND, 0) == 1, "partial resale completed");
    }

    function testFinalizationUpdatesOnlyTopicReputationOnce() public {
        vm.prank(BUYER); market.buy{value: 1 ether}(0, 1);
        vm.warp(block.timestamp + 2 days); vm.prank(ARBITRATOR); market.resolve(0);
        market.finalizeReputation(BUYER);
        (uint128 score,, uint64 forecasts,) = registry.reputations(BUYER, TOPIC);
        require(score == 1e18 && forecasts == 1, "reputation update");
        (bool ok,) = address(market).call(abi.encodeCall(market.finalizeReputation, (BUYER)));
        require(!ok, "duplicate finalization");
    }

    function testWeightedProbabilitiesAlwaysNormalize() public {
        uint256[] memory beforeBuy = market.reputationWeightedProbabilities();
        require(beforeBuy[0] + beforeBuy[1] == 1e18, "empty normalization");
        vm.prank(BUYER); market.buy{value: 1 ether}(0, 1);
        vm.prank(SECOND); market.buy{value: 1 ether}(1, 1);
        uint256[] memory afterBuy = market.reputationWeightedProbabilities();
        require(afterBuy[0] + afterBuy[1] == 1e18, "weighted normalization");
    }

    receive() external payable {}
}
