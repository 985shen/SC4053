// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

import {KronosightTestSGD} from "../src/KronosightTestSGD.sol";
import {PredictionMarketFactoryV4} from "../src/PredictionMarketFactoryV4.sol";
import {TopicReputationRegistryV4} from "../src/TopicReputationRegistryV4.sol";

interface VmV4Deploy {
    function envUint(string calldata name) external returns (uint256);
    function addr(uint256 privateKey) external returns (address);
    function startBroadcast(uint256 privateKey) external;
    function stopBroadcast() external;
}

/// @notice Deploys the independent V4 registry, factory, and controlled test collateral.
contract DeployV4 {
    VmV4Deploy private constant vm = VmV4Deploy(address(uint160(uint256(keccak256("hevm cheat code")))));

    function run() external returns (TopicReputationRegistryV4 registry, KronosightTestSGD token, PredictionMarketFactoryV4 factory) {
        uint256 privateKey = vm.envUint("DEPLOYER_PRIVATE_KEY");
        address deployer = vm.addr(privateKey);
        vm.startBroadcast(privateKey);
        registry = new TopicReputationRegistryV4(deployer);
        registry.configureTopic(keccak256("politics"), "Politics", true);
        registry.configureTopic(keccak256("sports"), "Sports", true);
        registry.configureTopic(keccak256("economics"), "Economics", true);
        registry.configureTopic(keccak256("technology"), "Technology", true);
        token = new KronosightTestSGD(deployer);
        factory = new PredictionMarketFactoryV4(deployer, address(registry));
        registry.setFactory(address(factory));
        factory.setTokenSupported(address(token), true);
        vm.stopBroadcast();
    }
}
