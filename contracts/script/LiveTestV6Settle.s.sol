// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

import {PredictionMarketV6} from "../src/PredictionMarketV6.sol";

interface VmV6Settle {
    function envUint(string calldata name) external returns (uint256);
    function addr(uint256 privateKey) external returns (address);
    function startBroadcast(uint256 privateKey) external;
    function stopBroadcast() external;
}

/// @notice Finalizes, cancels, and pulls every remaining V6 live-test liability.
contract LiveTestV6Settle {
    VmV6Settle private constant vm = VmV6Settle(address(uint160(uint256(keccak256("hevm cheat code")))));
    PredictionMarketV6 private constant NATIVE = PredictionMarketV6(payable(0xaa37F0A1dB8E1f17F07e8744be4b6EB4BDC71CFb));
    PredictionMarketV6 private constant TOKEN = PredictionMarketV6(payable(0x02f84327379216e540872592c86dE69Cb51eb757));
    PredictionMarketV6 private constant CANCELLATION = PredictionMarketV6(payable(0x6D0d4D6a6F2decC119d83c8e57ee14C3F5a028f5));
    error WrongChain(uint256 chainId);

    function run() external {
        if (block.chainid != 11155111) revert WrongChain(block.chainid);
        uint256 deployerKey = vm.envUint("DEPLOYER_PRIVATE_KEY");
        uint256 creatorKey = vm.envUint("CREATOR_PRIVATE_KEY");
        uint256 oneKey = vm.envUint("PARTICIPANT_ONE_PRIVATE_KEY");
        uint256 twoKey = vm.envUint("PARTICIPANT_TWO_PRIVATE_KEY");
        address one = vm.addr(oneKey);
        address two = vm.addr(twoKey);
        vm.startBroadcast(deployerKey);
        NATIVE.finalizeVoteResult();
        CANCELLATION.cancel();
        NATIVE.finalizeReputation(one);
        NATIVE.finalizeReputation(two);
        TOKEN.finalizeReputation(one);
        TOKEN.finalizeReputation(two);
        vm.stopBroadcast();
        vm.startBroadcast(oneKey);
        NATIVE.claim();
        CANCELLATION.claim();
        vm.stopBroadcast();
        vm.startBroadcast(twoKey);
        NATIVE.claim();
        TOKEN.claim();
        CANCELLATION.claim();
        vm.stopBroadcast();
        vm.startBroadcast(creatorKey);
        NATIVE.claimCreatorRemainder();
        TOKEN.claimCreatorRemainder();
        CANCELLATION.claimCreatorRemainder();
        vm.stopBroadcast();
    }
}
