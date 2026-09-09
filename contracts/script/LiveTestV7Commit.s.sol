// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

import {PredictionMarketV7} from "../src/PredictionMarketV7.sol";

interface VmV7Commit {
    function envUint(string calldata name) external returns (uint256);
    function envAddress(string calldata name) external returns (address);
    function addr(uint256 privateKey) external returns (address);
    function startBroadcast(uint256 privateKey) external;
    function stopBroadcast() external;
}

/// @notice Commits the two qualified voters' choices for the V7 resolution markets.
contract LiveTestV7Commit {
    VmV7Commit private constant vm = VmV7Commit(address(uint160(uint256(keccak256("hevm cheat code")))));
    error WrongChain(uint256 chainId);

    function run() external {
        if (block.chainid != 11155111) revert WrongChain(block.chainid);
        PredictionMarketV7 nativeMarket = PredictionMarketV7(payable(vm.envAddress("V7_NATIVE_MARKET")));
        PredictionMarketV7 tokenMarket = PredictionMarketV7(payable(vm.envAddress("V7_TOKEN_MARKET")));
        uint256 oneKey = vm.envUint("PARTICIPANT_ONE_PRIVATE_KEY");
        uint256 twoKey = vm.envUint("PARTICIPANT_TWO_PRIVATE_KEY");
        address one = vm.addr(oneKey);
        address two = vm.addr(twoKey);
        bytes32 nativeOne = _salt(oneKey, address(nativeMarket));
        bytes32 tokenOne = _salt(oneKey, address(tokenMarket));
        bytes32 nativeTwo = _salt(twoKey, address(nativeMarket));
        bytes32 tokenTwo = _salt(twoKey, address(tokenMarket));
        vm.startBroadcast(oneKey);
        nativeMarket.commitVote(nativeMarket.voteCommitment(one, 0, nativeOne));
        tokenMarket.commitVote(tokenMarket.voteCommitment(one, 0, tokenOne));
        vm.stopBroadcast();
        vm.startBroadcast(twoKey);
        nativeMarket.commitVote(nativeMarket.voteCommitment(two, 0, nativeTwo));
        tokenMarket.commitVote(tokenMarket.voteCommitment(two, 0, tokenTwo));
        vm.stopBroadcast();
    }

    function _salt(uint256 key, address market) private pure returns (bytes32) {
        return keccak256(abi.encode(key, market, "kronosight-v7-live"));
    }
}
