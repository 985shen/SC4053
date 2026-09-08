// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

import {PredictionMarketV6} from "../src/PredictionMarketV6.sol";

interface VmV6Tally {
    function envUint(string calldata name) external returns (uint256);
    function startBroadcast(uint256 privateKey) external;
    function stopBroadcast() external;
}

/// @notice Tallies both V6 votes and exercises the token-market dispute fallback.
contract LiveTestV6TallyDispute {
    VmV6Tally private constant vm = VmV6Tally(address(uint160(uint256(keccak256("hevm cheat code")))));
    PredictionMarketV6 private constant NATIVE = PredictionMarketV6(payable(0xaa37F0A1dB8E1f17F07e8744be4b6EB4BDC71CFb));
    PredictionMarketV6 private constant TOKEN = PredictionMarketV6(payable(0x02f84327379216e540872592c86dE69Cb51eb757));
    error WrongChain(uint256 chainId);

    function run() external {
        if (block.chainid != 11155111) revert WrongChain(block.chainid);
        uint256 deployerKey = vm.envUint("DEPLOYER_PRIVATE_KEY");
        uint256 voterKey = vm.envUint("PARTICIPANT_ONE_PRIVATE_KEY");
        uint256 arbitratorKey = vm.envUint("ARBITRATOR_PRIVATE_KEY");
        vm.startBroadcast(deployerKey);
        NATIVE.tallyVotes();
        TOKEN.tallyVotes();
        vm.stopBroadcast();
        vm.startBroadcast(voterKey);
        TOKEN.disputeVoteResult();
        vm.stopBroadcast();
        vm.startBroadcast(arbitratorKey);
        TOKEN.resolveDispute(1);
        vm.stopBroadcast();
    }
}
