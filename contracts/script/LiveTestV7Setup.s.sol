// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

import {KronosightTestSGD} from "../src/KronosightTestSGD.sol";
import {PredictionMarketFactoryV7} from "../src/PredictionMarketFactoryV7.sol";
import {PredictionMarketV7} from "../src/PredictionMarketV7.sol";

interface ITopicScoreV7 {
    function effectiveScore(address account, bytes32 topicId) external view returns (uint256);
}

interface VmV7LiveSetup {
    function envUint(string calldata name) external returns (uint256);
    function envAddress(string calldata name) external returns (address);
    function addr(uint256 privateKey) external returns (address);
    function startBroadcast(uint256 privateKey) external;
    function stopBroadcast() external;
}

/// @notice Creates and funds the three Sepolia-only markets used for V7 live validation.
/// @dev One-shot script for the documented deployment; do not rerun after it succeeds.
contract LiveTestV7Setup {
    VmV7LiveSetup private constant vm = VmV7LiveSetup(address(uint160(uint256(keccak256("hevm cheat code")))));

    uint256 private constant NATIVE_LIQUIDITY = 0.0001 ether;
    uint256 private constant NATIVE_PURCHASE = 0.00005 ether;
    uint256 private constant TOKEN_LIQUIDITY = 100e6;
    uint256 private constant TOKEN_PURCHASE_ONE = 10e6;
    uint256 private constant TOKEN_PURCHASE_TWO = 20e6;
    bytes32 private constant TECHNOLOGY_TOPIC = keccak256("technology");

    error WrongChain(uint256 chainId);
    error TokenTransferFailed();
    error AlreadyInitialized(uint256 marketCount);
    error PlannedQuorumNotMet(uint256 revealedWeight, uint256 requiredWeight);

    function run()
        external
        returns (PredictionMarketV7 nativeVote, PredictionMarketV7 tokenDispute, PredictionMarketV7 cancellation)
    {
        if (block.chainid != 11155111) revert WrongChain(block.chainid);
        PredictionMarketFactoryV7 factory = PredictionMarketFactoryV7(vm.envAddress("V7_FACTORY_ADDRESS"));
        KronosightTestSGD token = KronosightTestSGD(vm.envAddress("V7_TOKEN_ADDRESS"));
        uint256 existingMarkets = factory.marketCount();
        if (existingMarkets != 0) revert AlreadyInitialized(existingMarkets);

        uint256 deployerKey = vm.envUint("DEPLOYER_PRIVATE_KEY");
        uint256 creatorKey = vm.envUint("CREATOR_PRIVATE_KEY");
        uint256 arbitratorKey = vm.envUint("ARBITRATOR_PRIVATE_KEY");
        uint256 voterOneKey = vm.envUint("PARTICIPANT_ONE_PRIVATE_KEY");
        uint256 voterTwoKey = vm.envUint("PARTICIPANT_TWO_PRIVATE_KEY");
        address creator = vm.addr(creatorKey);
        address arbitrator = vm.addr(arbitratorKey);
        address voterOne = vm.addr(voterOneKey);
        address voterTwo = vm.addr(voterTwoKey);
        _assertPlannedTokenQuorum(
            ITopicScoreV7(address(factory.reputationRegistry())), voterOne, voterTwo
        );

        uint64 closeTime = uint64(block.timestamp + 30 minutes);
        uint64 resolutionTime = uint64(block.timestamp + 40 minutes);
        string[] memory outcomes = new string[](2);
        outcomes[0] = "Yes";
        outcomes[1] = "No";

        vm.startBroadcast(deployerKey);
        if (!token.transfer(creator, TOKEN_LIQUIDITY)) revert TokenTransferFailed();
        if (!token.transfer(voterOne, TOKEN_PURCHASE_ONE)) revert TokenTransferFailed();
        if (!token.transfer(voterTwo, TOKEN_PURCHASE_TWO)) revert TokenTransferFailed();
        vm.stopBroadcast();

        vm.startBroadcast(creatorKey);
        nativeVote = PredictionMarketV7(
            payable(factory.createNativeMarket{value: NATIVE_LIQUIDITY}(
                    "Will the V7 native live vote finalize without a dispute?",
                    "Sepolia-only V7 undisputed commit-reveal lifecycle check.",
                    outcomes,
                    closeTime,
                    resolutionTime,
                    arbitrator,
                    TECHNOLOGY_TOPIC
                ))
        );
        token.approve(address(factory), TOKEN_LIQUIDITY);
        tokenDispute = PredictionMarketV7(
            payable(factory.createTokenMarket(
                    "Will the V7 token live vote exercise the dispute path?",
                    "Sepolia-only V7 kSGD disputed commit-reveal lifecycle check.",
                    outcomes,
                    closeTime,
                    resolutionTime,
                    arbitrator,
                    TECHNOLOGY_TOPIC,
                    address(token),
                    TOKEN_LIQUIDITY
                ))
        );
        cancellation = PredictionMarketV7(
            payable(factory.createNativeMarket{value: NATIVE_LIQUIDITY}(
                    "Will the V7 stalled-vote market reach quorum?",
                    "Sepolia-only V7 permissionless cancellation lifecycle check.",
                    outcomes,
                    closeTime,
                    resolutionTime,
                    arbitrator,
                    TECHNOLOGY_TOPIC
                ))
        );
        vm.stopBroadcast();

        vm.startBroadcast(voterOneKey);
        nativeVote.buy{value: NATIVE_PURCHASE}(0, 0);
        token.approve(address(tokenDispute), TOKEN_PURCHASE_ONE);
        tokenDispute.buyToken(0, TOKEN_PURCHASE_ONE, 0);
        cancellation.buy{value: NATIVE_PURCHASE}(0, 0);
        uint256 orderShares = nativeVote.shares(voterOne, 0) / 2;
        uint256 orderId = nativeVote.createSellOrder(0, orderShares, 5e17, closeTime);
        vm.stopBroadcast();

        vm.startBroadcast(voterTwoKey);
        nativeVote.buy{value: NATIVE_PURCHASE}(1, 0);
        token.approve(address(tokenDispute), TOKEN_PURCHASE_TWO);
        tokenDispute.buyToken(1, TOKEN_PURCHASE_TWO, 0);
        cancellation.buy{value: NATIVE_PURCHASE}(1, 0);
        uint256 payment = nativeVote.quoteOrderFill(orderId, orderShares);
        nativeVote.fillSellOrder{value: payment}(orderId, orderShares, payment, closeTime);
        vm.stopBroadcast();

        vm.startBroadcast(voterOneKey);
        nativeVote.claimProceeds();
        vm.stopBroadcast();
    }

    function _assertPlannedTokenQuorum(ITopicScoreV7 registry, address voterOne, address voterTwo)
        private
        view
    {
        uint256 weightOne = TOKEN_PURCHASE_ONE * registry.effectiveScore(voterOne, TECHNOLOGY_TOPIC) / 1e18;
        uint256 weightTwo = TOKEN_PURCHASE_TWO * registry.effectiveScore(voterTwo, TECHNOLOGY_TOPIC) / 1e18;
        uint256 totalWeight = weightOne + weightTwo;
        uint256 cap = totalWeight * 2_000 / 10_000;
        uint256 revealedWeight = (weightOne > cap ? cap : weightOne) + (weightTwo > cap ? cap : weightTwo);
        uint256 requiredWeight = totalWeight * 3_000 / 10_000;
        if (revealedWeight < requiredWeight) revert PlannedQuorumNotMet(revealedWeight, requiredWeight);
    }

}
