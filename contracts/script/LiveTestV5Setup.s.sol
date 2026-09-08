// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

import {KronosightTestSGD} from "../src/KronosightTestSGD.sol";
import {PredictionMarketFactoryV5} from "../src/PredictionMarketFactoryV5.sol";
import {PredictionMarketV5} from "../src/PredictionMarketV5.sol";

interface VmV5LiveSetup {
    function envUint(string calldata name) external returns (uint256);
    function addr(uint256 privateKey) external returns (address);
    function startBroadcast(uint256 privateKey) external;
    function stopBroadcast() external;
}

/// @notice Creates and funds the three Sepolia-only markets used for V5 live validation.
/// @dev One-shot script for the documented deployment; do not rerun after it succeeds.
contract LiveTestV5Setup {
    VmV5LiveSetup private constant vm = VmV5LiveSetup(address(uint160(uint256(keccak256("hevm cheat code")))));

    PredictionMarketFactoryV5 private constant FACTORY =
        PredictionMarketFactoryV5(0x3Fa9dBe06aCF6027F7A159c327869bd012dB8204);
    KronosightTestSGD private constant TOKEN = KronosightTestSGD(0x78939d6f256f3AaB8Bee252139cc16c29fA30dd8);

    uint256 private constant NATIVE_LIQUIDITY = 0.0001 ether;
    uint256 private constant NATIVE_PURCHASE = 0.00005 ether;
    uint256 private constant TOKEN_LIQUIDITY = 100e6;
    uint256 private constant TOKEN_PURCHASE = 10e6;
    bytes32 private constant TECHNOLOGY_TOPIC = keccak256("technology");

    error WrongChain(uint256 chainId);
    error TokenTransferFailed();

    function run()
        external
        returns (PredictionMarketV5 nativeVote, PredictionMarketV5 tokenDispute, PredictionMarketV5 cancellation)
    {
        if (block.chainid != 11155111) revert WrongChain(block.chainid);

        uint256 deployerKey = vm.envUint("DEPLOYER_PRIVATE_KEY");
        uint256 creatorKey = vm.envUint("CREATOR_PRIVATE_KEY");
        uint256 arbitratorKey = vm.envUint("ARBITRATOR_PRIVATE_KEY");
        uint256 voterOneKey = vm.envUint("PARTICIPANT_ONE_PRIVATE_KEY");
        uint256 voterTwoKey = vm.envUint("PARTICIPANT_TWO_PRIVATE_KEY");
        address creator = vm.addr(creatorKey);
        address arbitrator = vm.addr(arbitratorKey);
        address voterOne = vm.addr(voterOneKey);
        address voterTwo = vm.addr(voterTwoKey);

        uint64 closeTime = uint64(block.timestamp + 1 hours);
        uint64 resolutionTime = uint64(block.timestamp + 75 minutes);
        string[] memory outcomes = new string[](2);
        outcomes[0] = "Yes";
        outcomes[1] = "No";

        vm.startBroadcast(deployerKey);
        if (!TOKEN.transfer(creator, TOKEN_LIQUIDITY)) revert TokenTransferFailed();
        if (!TOKEN.transfer(voterOne, TOKEN_PURCHASE)) revert TokenTransferFailed();
        if (!TOKEN.transfer(voterTwo, TOKEN_PURCHASE)) revert TokenTransferFailed();
        vm.stopBroadcast();

        vm.startBroadcast(creatorKey);
        nativeVote = PredictionMarketV5(
            payable(FACTORY.createNativeMarket{value: NATIVE_LIQUIDITY}(
                    "Will the V5 native live vote finalize without a dispute?",
                    "Sepolia-only V5 undisputed commit-reveal lifecycle check.",
                    outcomes,
                    closeTime,
                    resolutionTime,
                    arbitrator,
                    TECHNOLOGY_TOPIC
                ))
        );
        TOKEN.approve(address(FACTORY), TOKEN_LIQUIDITY);
        tokenDispute = PredictionMarketV5(
            payable(FACTORY.createTokenMarket(
                    "Will the V5 token live vote exercise the dispute path?",
                    "Sepolia-only V5 kSGD disputed commit-reveal lifecycle check.",
                    outcomes,
                    closeTime,
                    resolutionTime,
                    arbitrator,
                    TECHNOLOGY_TOPIC,
                    address(TOKEN),
                    TOKEN_LIQUIDITY
                ))
        );
        cancellation = PredictionMarketV5(
            payable(FACTORY.createNativeMarket{value: NATIVE_LIQUIDITY}(
                    "Will the V5 stalled-vote market reach quorum?",
                    "Sepolia-only V5 permissionless cancellation lifecycle check.",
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
        TOKEN.approve(address(tokenDispute), TOKEN_PURCHASE);
        tokenDispute.buyToken(0, TOKEN_PURCHASE, 0);
        cancellation.buy{value: NATIVE_PURCHASE}(0, 0);
        uint256 orderShares = nativeVote.shares(voterOne, 0) / 2;
        uint256 orderId = nativeVote.createSellOrder(0, orderShares, 5e17, closeTime);
        vm.stopBroadcast();

        vm.startBroadcast(voterTwoKey);
        nativeVote.buy{value: NATIVE_PURCHASE}(1, 0);
        TOKEN.approve(address(tokenDispute), TOKEN_PURCHASE);
        tokenDispute.buyToken(1, TOKEN_PURCHASE, 0);
        cancellation.buy{value: NATIVE_PURCHASE}(1, 0);
        uint256 payment = nativeVote.quoteOrderFill(orderId, orderShares);
        nativeVote.fillSellOrder{value: payment}(orderId, orderShares, payment, closeTime);
        vm.stopBroadcast();

        vm.startBroadcast(voterOneKey);
        nativeVote.claimProceeds();
        vm.stopBroadcast();
    }
}
