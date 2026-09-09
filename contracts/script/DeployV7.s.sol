// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

import {KronosightTestSGD} from "../src/KronosightTestSGD.sol";
import {PredictionMarketDeployerV7} from "../src/PredictionMarketDeployerV7.sol";
import {PredictionMarketFactoryV7} from "../src/PredictionMarketFactoryV7.sol";
import {TopicReputationRegistryV7} from "../src/TopicReputationRegistryV7.sol";

interface IV5ReputationView {
    function reputationOf(address account, bytes32 topicId)
        external
        view
        returns (uint256 score, uint256 evidence, uint256 forecasts, uint256 updatedAt);
    function eligibleForVoting(address account, bytes32 topicId) external view returns (bool);

}

interface VmV7Deploy {
    function envUint(string calldata name) external returns (uint256);
    function envAddress(string calldata name) external returns (address);
    function addr(uint256 privateKey) external returns (address);
    function startBroadcast(uint256 privateKey) external;
    function stopBroadcast() external;
}

/// @notice Deploys the independent V7 registry, factory, and controlled test collateral.
contract DeployV7 {
    VmV7Deploy private constant vm = VmV7Deploy(address(uint160(uint256(keccak256("hevm cheat code")))));

    error WrongChain(uint256 chainId);
    error CredentialMismatch(address account);

    function run()
        external
        returns (
            TopicReputationRegistryV7 registry,
            KronosightTestSGD token,
            PredictionMarketDeployerV7 marketDeployer,
            PredictionMarketFactoryV7 factory
        )
    {
        if (block.chainid != 11155111) revert WrongChain(block.chainid);

        uint256 privateKey = vm.envUint("DEPLOYER_PRIVATE_KEY");
        address legacyRegistry = vm.envAddress("V5_REPUTATION_REGISTRY");
        address deployer = vm.addr(privateKey);
        vm.startBroadcast(privateKey);
        registry = new TopicReputationRegistryV7(deployer, legacyRegistry);
        registry.configureTopic(keccak256("politics"), "Politics", true);
        registry.configureTopic(keccak256("sports"), "Sports", true);
        registry.configureTopic(keccak256("economics"), "Economics", true);
        registry.configureTopic(keccak256("technology"), "Technology", true);
        token = new KronosightTestSGD(deployer);
        marketDeployer = new PredictionMarketDeployerV7(deployer);
        factory = new PredictionMarketFactoryV7(deployer, address(registry), address(marketDeployer));
        marketDeployer.setFactory(address(factory));
        registry.setFactory(address(factory));
        factory.setTokenSupported(address(token), true);
        vm.stopBroadcast();

        address voterOne = vm.addr(vm.envUint("PARTICIPANT_ONE_PRIVATE_KEY"));
        address voterTwo = vm.addr(vm.envUint("PARTICIPANT_TWO_PRIVATE_KEY"));
        _assertCredentials(registry, IV5ReputationView(legacyRegistry), voterOne);
        _assertCredentials(registry, IV5ReputationView(legacyRegistry), voterTwo);
    }

    function _assertCredentials(
        TopicReputationRegistryV7 registry,
        IV5ReputationView legacy,
        address account
    ) private view {
        bytes32 topic = keccak256("technology");
        (uint256 legacyScore, uint256 legacyEvidence, uint256 legacyForecasts, uint256 legacyUpdatedAt) =
            legacy.reputationOf(account, topic);
        (uint256 score, uint256 evidence, uint256 forecasts, uint256 updatedAt) =
            registry.reputationOf(account, topic);
        if (
            keccak256(abi.encode(score, evidence, forecasts, updatedAt))
                != keccak256(abi.encode(legacyScore, legacyEvidence, legacyForecasts, legacyUpdatedAt))
                || !legacy.eligibleForVoting(account, topic) || !registry.eligibleForVoting(account, topic)
        ) revert CredentialMismatch(account);
    }

}
