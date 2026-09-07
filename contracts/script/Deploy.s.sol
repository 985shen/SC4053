// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

import {PredictionMarketFactory} from "../src/PredictionMarketFactory.sol";

interface Vm {
    function envUint(string calldata name) external returns (uint256 value);
    function startBroadcast(uint256 privateKey) external;
    function stopBroadcast() external;
}

/// @notice Deploys Kronosight with the private key supplied through the environment.
/// @dev Foundry redacts the key; the script never logs or persists it.
contract Deploy {
    Vm private constant vm = Vm(address(uint160(uint256(keccak256("hevm cheat code")))));

    function run() external returns (PredictionMarketFactory factory) {
        uint256 deployerKey = vm.envUint("DEPLOYER_PRIVATE_KEY");
        vm.startBroadcast(deployerKey);
        factory = new PredictionMarketFactory();
        vm.stopBroadcast();
    }
}
