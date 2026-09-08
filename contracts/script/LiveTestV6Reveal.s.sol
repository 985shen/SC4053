// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

import {PredictionMarketV6} from "../src/PredictionMarketV6.sol";

interface VmV6Reveal {
    function envUint(string calldata name) external returns (uint256);
    function startBroadcast(uint256 privateKey) external;
    function stopBroadcast() external;
}

/// @notice Reveals the two V6 live-test choices without persisting their secret salts.
contract LiveTestV6Reveal {
    VmV6Reveal private constant vm = VmV6Reveal(address(uint160(uint256(keccak256("hevm cheat code")))));
    PredictionMarketV6 private constant NATIVE = PredictionMarketV6(payable(0xaa37F0A1dB8E1f17F07e8744be4b6EB4BDC71CFb));
    PredictionMarketV6 private constant TOKEN = PredictionMarketV6(payable(0x02f84327379216e540872592c86dE69Cb51eb757));
    error WrongChain(uint256 chainId);

    function run() external {
        if (block.chainid != 11155111) revert WrongChain(block.chainid);
        uint256 oneKey = vm.envUint("PARTICIPANT_ONE_PRIVATE_KEY");
        uint256 twoKey = vm.envUint("PARTICIPANT_TWO_PRIVATE_KEY");
        vm.startBroadcast(oneKey);
        NATIVE.revealVote(0, _salt(oneKey, address(NATIVE)));
        TOKEN.revealVote(0, _salt(oneKey, address(TOKEN)));
        vm.stopBroadcast();
        vm.startBroadcast(twoKey);
        NATIVE.revealVote(0, _salt(twoKey, address(NATIVE)));
        TOKEN.revealVote(0, _salt(twoKey, address(TOKEN)));
        vm.stopBroadcast();
    }

    function _salt(uint256 key, address market) private pure returns (bytes32) {
        return keccak256(abi.encode(key, market, "kronosight-v6-live"));
    }
}
