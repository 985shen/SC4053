// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

import {PredictionMarketFactoryV2} from "../src/PredictionMarketFactoryV2.sol";

interface VmV2 {
    function envUint(string calldata name) external returns (uint256 value);
    function startBroadcast(uint256 privateKey) external;
    function stopBroadcast() external;
}

/// @notice Deploys the independently versioned Kronosight V2 factory.
contract DeployV2 {
    VmV2 private constant vm = VmV2(address(uint160(uint256(keccak256("hevm cheat code")))));

    function run() external returns (PredictionMarketFactoryV2 factory) {
        uint256 deployerKey = vm.envUint("DEPLOYER_PRIVATE_KEY");
        vm.startBroadcast(deployerKey);
        factory = new PredictionMarketFactoryV2();
        vm.stopBroadcast();
    }
}
