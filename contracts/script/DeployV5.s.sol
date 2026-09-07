// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

import {KronosightTestSGD} from "../src/KronosightTestSGD.sol";
import {PredictionMarketDeployerV5} from "../src/PredictionMarketDeployerV5.sol";
import {PredictionMarketFactoryV5} from "../src/PredictionMarketFactoryV5.sol";
import {TopicReputationRegistryV5} from "../src/TopicReputationRegistryV5.sol";

interface VmV5Deploy {
    function envUint(string calldata name) external returns (uint256);
    function envAddress(string calldata name) external returns (address);
    function addr(uint256 privateKey) external returns (address);
    function startBroadcast(uint256 privateKey) external;
    function stopBroadcast() external;
}

/// @notice Deploys the independent V5 registry, factory, and controlled test collateral.
contract DeployV5 {
    VmV5Deploy private constant vm = VmV5Deploy(address(uint160(uint256(keccak256("hevm cheat code")))));

    function run()
        external
        returns (
            TopicReputationRegistryV5 registry,
            KronosightTestSGD token,
            PredictionMarketDeployerV5 marketDeployer,
            PredictionMarketFactoryV5 factory
        )
    {
        uint256 privateKey = vm.envUint("DEPLOYER_PRIVATE_KEY");
        address legacyRegistry = vm.envAddress("V4_REPUTATION_REGISTRY");
        address deployer = vm.addr(privateKey);
        vm.startBroadcast(privateKey);
        registry = new TopicReputationRegistryV5(deployer, legacyRegistry);
        registry.configureTopic(keccak256("politics"), "Politics", true);
        registry.configureTopic(keccak256("sports"), "Sports", true);
        registry.configureTopic(keccak256("economics"), "Economics", true);
        registry.configureTopic(keccak256("technology"), "Technology", true);
        token = new KronosightTestSGD(deployer);
        marketDeployer = new PredictionMarketDeployerV5(deployer);
        factory = new PredictionMarketFactoryV5(deployer, address(registry), address(marketDeployer));
        marketDeployer.setFactory(address(factory));
        registry.setFactory(address(factory));
        factory.setTokenSupported(address(token), true);
        vm.stopBroadcast();
    }
}
