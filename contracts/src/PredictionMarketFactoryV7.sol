// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

import {IERC20V7} from "./PredictionMarketV7.sol";
import {PredictionMarketDeployerV7} from "./PredictionMarketDeployerV7.sol";

interface ITopicRegistryFactoryV7 {
    function registerMarket(address market, bytes32 topicId) external;
    function topics(bytes32 topicId) external view returns (bool enabled, string memory label);
}

interface IERC20MetadataV7 is IERC20V7 {
    function decimals() external view returns (uint8);
}

/// @title Unified factory for independently versioned Kronosight V7 markets
contract PredictionMarketFactoryV7 {
    struct TokenConfig {
        bool supported;
        uint8 decimals;
    }

    address public owner;
    address public pendingOwner;
    ITopicRegistryFactoryV7 public immutable reputationRegistry;
    PredictionMarketDeployerV7 public immutable marketDeployer;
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
    error InvalidMarketTopic();

    event OwnershipTransferStarted(address indexed owner, address indexed pendingOwner);
    event OwnershipTransferred(address indexed previousOwner, address indexed newOwner);
    event TokenSupportChanged(address indexed token, bool supported, uint8 decimals);
    event MarketCreated(
        address indexed market,
        address indexed creator,
        address indexed arbitrator,
        address collateralToken,
        bytes32 topicId,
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

    constructor(address initialOwner, address registry, address deployer) {
        if (initialOwner == address(0) || registry == address(0) || deployer == address(0)) revert InvalidOwner();
        reputationRegistry = ITopicRegistryFactoryV7(registry);
        marketDeployer = PredictionMarketDeployerV7(deployer);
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
        try IERC20MetadataV7(token).decimals() returns (uint8 value) {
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
        address arbitrator,
        bytes32 topicId
    ) external payable nonReentrant returns (address market) {
        if (msg.value == 0) revert InvalidLiquidity();
        (bool enabled,) = reputationRegistry.topics(topicId);
        if (!enabled) revert InvalidMarketTopic();
        market = marketDeployer.deploy{value: msg.value}(
            question,
            description,
            outcomes,
            closeTime,
            resolutionTime,
            arbitrator,
            msg.sender,
            address(0),
            18,
            msg.value,
            address(reputationRegistry),
            topicId
        );
        _recordMarket(market, arbitrator, address(0), topicId, 18, msg.value, question);
        reputationRegistry.registerMarket(market, topicId);
    }

    function createTokenMarket(
        string calldata question,
        string calldata description,
        string[] calldata outcomes,
        uint64 closeTime,
        uint64 resolutionTime,
        address arbitrator,
        bytes32 topicId,
        address token,
        uint256 initialLiquidity
    ) external nonReentrant returns (address market) {
        TokenConfig memory config = tokenConfigs[token];
        (bool enabled,) = reputationRegistry.topics(topicId);
        if (!enabled) revert InvalidMarketTopic();
        if (!config.supported) revert UnsupportedToken();
        if (initialLiquidity == 0) revert InvalidLiquidity();

        uint256 factoryBefore = IERC20V7(token).balanceOf(address(this));
        _callToken(token, abi.encodeCall(IERC20V7.transferFrom, (msg.sender, address(this), initialLiquidity)));
        uint256 factoryFunded = IERC20V7(token).balanceOf(address(this));
        if (factoryFunded < factoryBefore || factoryFunded - factoryBefore != initialLiquidity) {
            revert UnexpectedBalanceChange();
        }

        market = marketDeployer.deploy(
            question,
            description,
            outcomes,
            closeTime,
            resolutionTime,
            arbitrator,
            msg.sender,
            token,
            config.decimals,
            initialLiquidity,
            address(reputationRegistry),
            topicId
        );
        uint256 marketBefore = IERC20V7(token).balanceOf(market);
        _callToken(token, abi.encodeCall(IERC20V7.transfer, (market, initialLiquidity)));
        uint256 factoryAfter = IERC20V7(token).balanceOf(address(this));
        uint256 marketAfter = IERC20V7(token).balanceOf(market);
        if (
            factoryFunded < factoryAfter || factoryFunded - factoryAfter != initialLiquidity
                || marketAfter < marketBefore || marketAfter - marketBefore != initialLiquidity
        ) revert UnexpectedBalanceChange();
        _recordMarket(market, arbitrator, token, topicId, config.decimals, initialLiquidity, question);
        reputationRegistry.registerMarket(market, topicId);
    }

    function marketCount() external view returns (uint256) {
        return markets.length;
    }

    function allMarkets() external view returns (address[] memory) {
        return markets;
    }

    function supportedTokenCount() external view returns (uint256) {
        return _knownTokens.length;
    }

    function supportedTokenAt(uint256 index) external view returns (address) {
        return _knownTokens[index];
    }

    function allKnownTokens() external view returns (address[] memory) {
        return _knownTokens;
    }

    function _recordMarket(
        address market,
        address arbitrator,
        address token,
        bytes32 topicId,
        uint8 decimals,
        uint256 liquidity,
        string calldata question
    ) private {
        markets.push(market);
        emit MarketCreated(market, msg.sender, arbitrator, token, topicId, decimals, liquidity, question);
    }

    function _callToken(address token, bytes memory data) private {
        (bool ok, bytes memory returned) = token.call(data);
        if (!ok || (returned.length != 0 && (returned.length != 32 || !abi.decode(returned, (bool))))) {
            revert TokenTransferFailed();
        }
    }
}
