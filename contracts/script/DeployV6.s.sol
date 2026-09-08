// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

import {KronosightTestSGD} from "../src/KronosightTestSGD.sol";
import {PredictionMarketDeployerV6} from "../src/PredictionMarketDeployerV6.sol";
import {PredictionMarketFactoryV6} from "../src/PredictionMarketFactoryV6.sol";
import {TopicReputationRegistryV6} from "../src/TopicReputationRegistryV6.sol";

interface VmV6Deploy {
    function envUint(string calldata name) external returns (uint256);
    function envAddress(string calldata name) external returns (address);
    function addr(uint256 privateKey) external returns (address);
    function startBroadcast(uint256 privateKey) external;
    function stopBroadcast() external;
}

/// @notice Deploys the independent V6 registry, factory, and controlled test collateral.
contract DeployV6 {
    VmV6Deploy private constant vm = VmV6Deploy(address(uint160(uint256(keccak256("hevm cheat code")))));

    error WrongChain(uint256 chainId);

    function run()
        external
        returns (
            TopicReputationRegistryV6 registry,
            KronosightTestSGD token,
            PredictionMarketDeployerV6 marketDeployer,
            PredictionMarketFactoryV6 factory
        )
    {
        if (block.chainid != 11155111) revert WrongChain(block.chainid);

        uint256 privateKey = vm.envUint("DEPLOYER_PRIVATE_KEY");
        address legacyRegistry = vm.envAddress("V5_REPUTATION_REGISTRY");
        address deployer = vm.addr(privateKey);
        vm.startBroadcast(privateKey);
        registry = new TopicReputationRegistryV6(deployer, legacyRegistry);
        registry.configureTopic(keccak256("politics"), "Politics", true);
        registry.configureTopic(keccak256("sports"), "Sports", true);
        registry.configureTopic(keccak256("economics"), "Economics", true);
        registry.configureTopic(keccak256("technology"), "Technology", true);
        token = new KronosightTestSGD(deployer);
        marketDeployer = new PredictionMarketDeployerV6(deployer);
        factory = new PredictionMarketFactoryV6(deployer, address(registry), address(marketDeployer));
        marketDeployer.setFactory(address(factory));
        registry.setFactory(address(factory));
        factory.setTokenSupported(address(token), true);
        vm.stopBroadcast();
    }
}
