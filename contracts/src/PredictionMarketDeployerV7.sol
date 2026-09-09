// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

import {PredictionMarketV7} from "./PredictionMarketV7.sol";

/// @notice Isolates V7 market creation bytecode so the factory remains EIP-170 deployable.
contract PredictionMarketDeployerV7 {
    address public immutable owner;
    address public factory;

    error Unauthorized();
    error AlreadyConfigured();

    constructor(address initialOwner) {
        owner = initialOwner;
    }

    function setFactory(address value) external {
        if (msg.sender != owner) revert Unauthorized();
        if (factory != address(0) || value == address(0)) revert AlreadyConfigured();
        factory = value;
    }

    function deploy(
        string calldata question,
        string calldata description,
        string[] calldata outcomes,
        uint64 closeTime,
        uint64 resolutionTime,
        address arbitrator,
        address creator,
        address token,
        uint8 decimals,
        uint256 liquidity,
        address registry,
        bytes32 topicId
    ) external payable returns (address) {
        if (msg.sender != factory) revert Unauthorized();
        return address(
            new PredictionMarketV7{value: msg.value}(
                question,
                description,
                outcomes,
                closeTime,
                resolutionTime,
                arbitrator,
                creator,
                token,
                decimals,
                liquidity,
                registry,
                topicId
            )
        );
    }
}
