// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;
import "./PredictionMarket.sol";
contract PredictionMarketFactory { address[] public markets; event MarketCreated(address indexed market,address indexed creator,address indexed arbitrator,string question); function createMarket(string calldata q,string calldata d,string[] calldata outcomes,uint64 close,uint64 resolution,address arbitrator) external payable returns(address market){PredictionMarket instance=new PredictionMarket{value:msg.value}(q,d,outcomes,close,resolution,arbitrator,msg.sender);market=address(instance);markets.push(market);emit MarketCreated(market,msg.sender,arbitrator,q);} function marketCount()external view returns(uint256){return markets.length;} }
