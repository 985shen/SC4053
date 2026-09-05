// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

import {PredictionMarketV2} from "./PredictionMarketV2.sol";

/// @title Factory for independently versioned Kronosight V2 markets
contract PredictionMarketFactoryV2 {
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
        PredictionMarketV2 instance = new PredictionMarketV2{value: msg.value}(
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
