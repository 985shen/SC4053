// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

import {PredictionMarketV7} from "../src/PredictionMarketV7.sol";

interface VmV7Settle {
    function envUint(string calldata name) external returns (uint256);
    function envAddress(string calldata name) external returns (address);
    function addr(uint256 privateKey) external returns (address);
    function startBroadcast(uint256 privateKey) external;
    function stopBroadcast() external;
}

/// @notice Finalizes, cancels, and pulls every remaining V7 live-test liability.
contract LiveTestV7Settle {
    VmV7Settle private constant vm = VmV7Settle(address(uint160(uint256(keccak256("hevm cheat code")))));
    error WrongChain(uint256 chainId);

    function run() external {
        if (block.chainid != 11155111) revert WrongChain(block.chainid);
        PredictionMarketV7 nativeMarket = PredictionMarketV7(payable(vm.envAddress("V7_NATIVE_MARKET")));
        PredictionMarketV7 tokenMarket = PredictionMarketV7(payable(vm.envAddress("V7_TOKEN_MARKET")));
        PredictionMarketV7 cancellationMarket = PredictionMarketV7(payable(vm.envAddress("V7_CANCELLATION_MARKET")));
        uint256 deployerKey = vm.envUint("DEPLOYER_PRIVATE_KEY");
        uint256 creatorKey = vm.envUint("CREATOR_PRIVATE_KEY");
        uint256 oneKey = vm.envUint("PARTICIPANT_ONE_PRIVATE_KEY");
        uint256 twoKey = vm.envUint("PARTICIPANT_TWO_PRIVATE_KEY");
        address one = vm.addr(oneKey);
        address two = vm.addr(twoKey);
        vm.startBroadcast(deployerKey);
        nativeMarket.finalizeVoteResult();
        cancellationMarket.cancel();
        nativeMarket.finalizeReputation(one);
        nativeMarket.finalizeReputation(two);
        tokenMarket.finalizeReputation(one);
        tokenMarket.finalizeReputation(two);
        vm.stopBroadcast();
        vm.startBroadcast(oneKey);
        nativeMarket.claim();
        cancellationMarket.claim();
        vm.stopBroadcast();
        vm.startBroadcast(twoKey);
        nativeMarket.claim();
        tokenMarket.claim();
        cancellationMarket.claim();
        vm.stopBroadcast();
        vm.startBroadcast(creatorKey);
        nativeMarket.claimCreatorRemainder();
        tokenMarket.claimCreatorRemainder();
        cancellationMarket.claimCreatorRemainder();
        vm.stopBroadcast();
    }
}
