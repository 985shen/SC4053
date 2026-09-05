// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

import {PredictionMarketV3, IERC20V3} from "./PredictionMarketV3.sol";

interface IERC20MetadataV3 is IERC20V3 {
    function decimals() external view returns (uint8);
}

/// @title Unified factory for independently versioned Kronosight V3 markets
contract PredictionMarketFactoryV3 {
    struct TokenConfig {
        bool supported;
        uint8 decimals;
    }

    address public owner;
    address public pendingOwner;
    address[] public markets;
    address[] private _knownTokens;
    mapping(address token => TokenConfig config) public tokenConfigs;
    mapping(address token => bool known) private _knownToken;
    bool private _entered;

    error NotOwner();
    error NotPendingOwner();
    error InvalidOwner();
    error InvalidToken();
    error UnsupportedToken();
    error InvalidLiquidity();
    error TokenTransferFailed();
    error UnexpectedBalanceChange();
    error Reentrant();

    event OwnershipTransferStarted(address indexed owner, address indexed pendingOwner);
    event OwnershipTransferred(address indexed previousOwner, address indexed newOwner);
    event TokenSupportChanged(address indexed token, bool supported, uint8 decimals);
    event MarketCreated(
        address indexed market,
        address indexed creator,
        address indexed arbitrator,
        address collateralToken,
        uint8 collateralDecimals,
        uint256 initialLiquidity,
        string question
    );

    modifier onlyOwner() {
        if (msg.sender != owner) revert NotOwner();
        _;
    }

    modifier nonReentrant() {
        if (_entered) revert Reentrant();
        _entered = true;
        _;
        _entered = false;
    }

    constructor(address initialOwner) {
        if (initialOwner == address(0)) revert InvalidOwner();
        owner = initialOwner;
        emit OwnershipTransferred(address(0), initialOwner);
    }

    function transferOwnership(address proposedOwner) external onlyOwner {
        if (proposedOwner == address(0)) revert InvalidOwner();
        pendingOwner = proposedOwner;
        emit OwnershipTransferStarted(owner, proposedOwner);
    }

    function acceptOwnership() external {
        if (msg.sender != pendingOwner) revert NotPendingOwner();
        address previousOwner = owner;
        owner = msg.sender;
        pendingOwner = address(0);
        emit OwnershipTransferred(previousOwner, msg.sender);
    }

    function setTokenSupported(address token, bool supported) external onlyOwner {
        if (token == address(0)) revert InvalidToken();
        if (!supported) {
            if (!_knownToken[token]) revert InvalidToken();
            TokenConfig storage config = tokenConfigs[token];
            config.supported = false;
            emit TokenSupportChanged(token, false, config.decimals);
            return;
        }
        if (token.code.length == 0) revert InvalidToken();
        uint8 tokenDecimals;
        try IERC20MetadataV3(token).decimals() returns (uint8 value) {
            tokenDecimals = value;
        } catch {
            revert InvalidToken();
        }
        if (tokenDecimals > 18) revert InvalidToken();
        tokenConfigs[token] = TokenConfig({supported: true, decimals: tokenDecimals});
        if (!_knownToken[token]) {
            _knownToken[token] = true;
            _knownTokens.push(token);
        }
        emit TokenSupportChanged(token, true, tokenDecimals);
    }

    function createNativeMarket(
        string calldata question,
        string calldata description,
        string[] calldata outcomes,
        uint64 closeTime,
        uint64 resolutionTime,
        address arbitrator
    ) external payable nonReentrant returns (address market) {
        if (msg.value == 0) revert InvalidLiquidity();
        PredictionMarketV3 instance = new PredictionMarketV3{value: msg.value}(
            question, description, outcomes, closeTime, resolutionTime, arbitrator, msg.sender,
            address(0), 18, msg.value
        );
        market = address(instance);
        _recordMarket(market, arbitrator, address(0), 18, msg.value, question);
    }

    function createTokenMarket(
        string calldata question,
        string calldata description,
        string[] calldata outcomes,
        uint64 closeTime,
        uint64 resolutionTime,
        address arbitrator,
        address token,
        uint256 initialLiquidity
    ) external nonReentrant returns (address market) {
        TokenConfig memory config = tokenConfigs[token];
        if (!config.supported) revert UnsupportedToken();
        if (initialLiquidity == 0) revert InvalidLiquidity();

        uint256 factoryBefore = IERC20V3(token).balanceOf(address(this));
        _callToken(token, abi.encodeCall(IERC20V3.transferFrom, (msg.sender, address(this), initialLiquidity)));
        uint256 factoryFunded = IERC20V3(token).balanceOf(address(this));
        if (factoryFunded < factoryBefore || factoryFunded - factoryBefore != initialLiquidity) {
            revert UnexpectedBalanceChange();
        }

        PredictionMarketV3 instance = new PredictionMarketV3(
            question, description, outcomes, closeTime, resolutionTime, arbitrator, msg.sender,
            token, config.decimals, initialLiquidity
        );
        market = address(instance);
        uint256 marketBefore = IERC20V3(token).balanceOf(market);
        _callToken(token, abi.encodeCall(IERC20V3.transfer, (market, initialLiquidity)));
        uint256 factoryAfter = IERC20V3(token).balanceOf(address(this));
        uint256 marketAfter = IERC20V3(token).balanceOf(market);
        if (
            factoryFunded < factoryAfter || factoryFunded - factoryAfter != initialLiquidity
                || marketAfter < marketBefore || marketAfter - marketBefore != initialLiquidity
        ) revert UnexpectedBalanceChange();
        _recordMarket(market, arbitrator, token, config.decimals, initialLiquidity, question);
    }

    function marketCount() external view returns (uint256) { return markets.length; }
    function allMarkets() external view returns (address[] memory) { return markets; }
    function supportedTokenCount() external view returns (uint256) { return _knownTokens.length; }
    function supportedTokenAt(uint256 index) external view returns (address) { return _knownTokens[index]; }
    function allKnownTokens() external view returns (address[] memory) { return _knownTokens; }

    function _recordMarket(
        address market,
        address arbitrator,
        address token,
        uint8 decimals,
        uint256 liquidity,
        string calldata question
    ) private {
        markets.push(market);
        emit MarketCreated(market, msg.sender, arbitrator, token, decimals, liquidity, question);
    }

    function _callToken(address token, bytes memory data) private {
        (bool ok, bytes memory returned) = token.call(data);
        if (!ok || (returned.length != 0 && (returned.length != 32 || !abi.decode(returned, (bool))))) {
            revert TokenTransferFailed();
        }
    }
}
