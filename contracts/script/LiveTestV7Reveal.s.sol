// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

import {PredictionMarketV7} from "../src/PredictionMarketV7.sol";

interface VmV7Reveal {
    function envUint(string calldata name) external returns (uint256);
    function envAddress(string calldata name) external returns (address);
    function startBroadcast(uint256 privateKey) external;
    function stopBroadcast() external;
}

/// @notice Reveals the two V7 live-test choices without persisting their secret salts.
contract LiveTestV7Reveal {
    VmV7Reveal private constant vm = VmV7Reveal(address(uint160(uint256(keccak256("hevm cheat code")))));
    error WrongChain(uint256 chainId);

    function run() external {
        if (block.chainid != 11155111) revert WrongChain(block.chainid);
        PredictionMarketV7 nativeMarket = PredictionMarketV7(payable(vm.envAddress("V7_NATIVE_MARKET")));
        PredictionMarketV7 tokenMarket = PredictionMarketV7(payable(vm.envAddress("V7_TOKEN_MARKET")));
        uint256 oneKey = vm.envUint("PARTICIPANT_ONE_PRIVATE_KEY");
        uint256 twoKey = vm.envUint("PARTICIPANT_TWO_PRIVATE_KEY");
        vm.startBroadcast(oneKey);
        nativeMarket.revealVote(0, _salt(oneKey, address(nativeMarket)));
        tokenMarket.revealVote(0, _salt(oneKey, address(tokenMarket)));
        vm.stopBroadcast();
        vm.startBroadcast(twoKey);
        nativeMarket.revealVote(0, _salt(twoKey, address(nativeMarket)));
        tokenMarket.revealVote(0, _salt(twoKey, address(tokenMarket)));
        vm.stopBroadcast();
    }

    function _salt(uint256 key, address market) private pure returns (bytes32) {
        return keccak256(abi.encode(key, market, "kronosight-v7-live"));
    }
}
