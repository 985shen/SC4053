// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

import {PredictionMarketV7} from "../src/PredictionMarketV7.sol";

interface VmV7Tally {
    function envUint(string calldata name) external returns (uint256);
    function envAddress(string calldata name) external returns (address);
    function startBroadcast(uint256 privateKey) external;
    function stopBroadcast() external;
}

/// @notice Tallies both V7 votes and exercises the token-market dispute fallback.
contract LiveTestV7TallyDispute {
    VmV7Tally private constant vm = VmV7Tally(address(uint160(uint256(keccak256("hevm cheat code")))));
    error WrongChain(uint256 chainId);

    function run() external {
        if (block.chainid != 11155111) revert WrongChain(block.chainid);
        PredictionMarketV7 nativeMarket = PredictionMarketV7(payable(vm.envAddress("V7_NATIVE_MARKET")));
        PredictionMarketV7 tokenMarket = PredictionMarketV7(payable(vm.envAddress("V7_TOKEN_MARKET")));
        uint256 deployerKey = vm.envUint("DEPLOYER_PRIVATE_KEY");
        uint256 voterKey = vm.envUint("PARTICIPANT_ONE_PRIVATE_KEY");
        uint256 arbitratorKey = vm.envUint("ARBITRATOR_PRIVATE_KEY");
        vm.startBroadcast(deployerKey);
        nativeMarket.tallyVotes();
        tokenMarket.tallyVotes();
        vm.stopBroadcast();
        vm.startBroadcast(voterKey);
        tokenMarket.disputeVoteResult();
        vm.stopBroadcast();
        vm.startBroadcast(arbitratorKey);
        tokenMarket.resolveDispute(1);
        vm.stopBroadcast();
    }
}
