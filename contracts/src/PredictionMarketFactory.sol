// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

import {PredictionMarket} from "./PredictionMarket.sol";

/// @title Factory for Kronosight V1.2 markets with a one-hour cancellation grace period
contract PredictionMarketFactory {
    address[] public markets;

    event MarketCreated(
        address indexed market,
        address indexed creator,
        address indexed arbitrator,
        string question
    );

    function createMarket(
        string calldata question,
        string calldata description,
        string[] calldata outcomes,
        uint64 closeTime,
        uint64 resolutionTime,
        address arbitrator
    ) external payable returns (address market) {
        PredictionMarket instance = new PredictionMarket{value: msg.value}(
            question,
            description,
            outcomes,
            closeTime,
            resolutionTime,
            arbitrator,
            msg.sender
        );
        market = address(instance);
        markets.push(market);
        emit MarketCreated(market, msg.sender, arbitrator, question);
    }

    function marketCount() external view returns (uint256) {
        return markets.length;
    }

    function allMarkets() external view returns (address[] memory) {
        return markets;
    }
}
