// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

import {KronosightTestSGD} from "../src/KronosightTestSGD.sol";
import {PredictionMarketFactoryV3} from "../src/PredictionMarketFactoryV3.sol";

interface VmV3 {
    function envUint(string calldata name) external returns (uint256);
    function addr(uint256 privateKey) external returns (address);
    function startBroadcast(uint256 privateKey) external;
    function stopBroadcast() external;
}

/// @notice Deploys kSGD and the independently versioned Kronosight V3 factory.
contract DeployV3 {
    VmV3 private constant vm = VmV3(address(uint160(uint256(keccak256("hevm cheat code")))));

    function run() external returns (KronosightTestSGD token, PredictionMarketFactoryV3 factory) {
        uint256 privateKey = vm.envUint("DEPLOYER_PRIVATE_KEY");
        address deployer = vm.addr(privateKey);
        vm.startBroadcast(privateKey);
        token = new KronosightTestSGD(deployer);
        factory = new PredictionMarketFactoryV3(deployer);
        factory.setTokenSupported(address(token), true);
        vm.stopBroadcast();
    }
}
