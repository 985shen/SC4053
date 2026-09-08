// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

import {PredictionMarketV6} from "../src/PredictionMarketV6.sol";

interface VmV6Commit {
    function envUint(string calldata name) external returns (uint256);
    function addr(uint256 privateKey) external returns (address);
    function startBroadcast(uint256 privateKey) external;
    function stopBroadcast() external;
}

/// @notice Commits the two qualified voters' choices for the V6 resolution markets.
contract LiveTestV6Commit {
    VmV6Commit private constant vm = VmV6Commit(address(uint160(uint256(keccak256("hevm cheat code")))));
    PredictionMarketV6 private constant NATIVE = PredictionMarketV6(payable(0xaa37F0A1dB8E1f17F07e8744be4b6EB4BDC71CFb));
    PredictionMarketV6 private constant TOKEN = PredictionMarketV6(payable(0x02f84327379216e540872592c86dE69Cb51eb757));
    error WrongChain(uint256 chainId);

    function run() external {
        if (block.chainid != 11155111) revert WrongChain(block.chainid);
        uint256 oneKey = vm.envUint("PARTICIPANT_ONE_PRIVATE_KEY");
        uint256 twoKey = vm.envUint("PARTICIPANT_TWO_PRIVATE_KEY");
        address one = vm.addr(oneKey);
        address two = vm.addr(twoKey);
        bytes32 nativeOne = _salt(oneKey, address(NATIVE));
        bytes32 tokenOne = _salt(oneKey, address(TOKEN));
        bytes32 nativeTwo = _salt(twoKey, address(NATIVE));
        bytes32 tokenTwo = _salt(twoKey, address(TOKEN));
        vm.startBroadcast(oneKey);
        NATIVE.commitVote(NATIVE.voteCommitment(one, 0, nativeOne));
        TOKEN.commitVote(TOKEN.voteCommitment(one, 0, tokenOne));
        vm.stopBroadcast();
        vm.startBroadcast(twoKey);
        NATIVE.commitVote(NATIVE.voteCommitment(two, 0, nativeTwo));
        TOKEN.commitVote(TOKEN.voteCommitment(two, 0, tokenTwo));
        vm.stopBroadcast();
    }

    function _salt(uint256 key, address market) private pure returns (bytes32) {
        return keccak256(abi.encode(key, market, "kronosight-v6-live"));
    }
}
