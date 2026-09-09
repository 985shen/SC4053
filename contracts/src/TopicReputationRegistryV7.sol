// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

/// @title Topic-limited, economically weighted forecasting reputation for Kronosight V7
contract TopicReputationRegistryV7 {
    uint256 public constant SCORE_SCALE = 1e18;
    uint256 public constant INITIAL_SCORE = 5e17;
    uint256 public constant MIN_SCORE = 1e17;
    uint256 public constant MAX_EVIDENCE_PER_MARKET = 1_000e18;
    uint256 public constant ESTABLISHED_FORECASTS = 5;
    uint256 public constant MIN_VOTING_EVIDENCE = 5e18;

    struct Reputation {
        uint128 score;
        uint128 evidence;
        uint64 resolvedForecasts;
        uint64 lastUpdatedAt;
    }

    struct Topic {
        bool enabled;
        string label;
    }

    address public owner;
    address public pendingOwner;
    address public factory;
    address public immutable legacyRegistry;
    mapping(bytes32 => Topic) public topics;
    mapping(address => mapping(bytes32 => Reputation)) public reputations;
    mapping(address => bytes32) public marketTopics;
    mapping(address market => mapping(address account => bool recorded)) public observationRecorded;

    error NotOwner();
    error NotFactory();
    error NotMarket();
    error InvalidInput();
    error AlreadyRecorded();
    event TopicConfigured(bytes32 indexed topicId, string label, bool enabled);
    event FactorySet(address indexed factory);
    event MarketRegistered(address indexed market, bytes32 indexed topicId);
    event ReputationUpdated(
        address indexed account,
        bytes32 indexed topicId,
        address indexed market,
        uint256 oldScore,
        uint256 newScore,
        uint256 creditedEvidence,
        uint256 totalEvidence,
        uint256 resolvedForecasts
    );

    constructor(address initialOwner, address legacy) {
        if (initialOwner == address(0)) revert InvalidInput();
        if (legacy != address(0)) {
            if (legacy.code.length == 0) revert InvalidInput();
            (bool ok, bytes memory result) = legacy.staticcall(
                abi.encodeCall(ILegacyTopicReputationV5.effectiveScore, (address(this), bytes32(uint256(1))))
            );
            if (!ok || result.length != 32 || abi.decode(result, (uint256)) > SCORE_SCALE) {
                revert InvalidInput();
            }
            (ok, result) = legacy.staticcall(
                abi.encodeCall(ILegacyTopicReputationV5.reputationOf, (address(this), bytes32(uint256(1))))
            );
            if (!ok || result.length != 128) revert InvalidInput();
        }
        owner = initialOwner;
        legacyRegistry = legacy;
    }
    modifier onlyOwner() {
        if (msg.sender != owner) revert NotOwner();
        _;
    }

    function transferOwnership(address next) external onlyOwner {
        if (next == address(0)) revert InvalidInput();
        pendingOwner = next;
    }

    function acceptOwnership() external {
        if (msg.sender != pendingOwner) revert NotOwner();
        owner = msg.sender;
        pendingOwner = address(0);
    }

    function setFactory(address value) external onlyOwner {
        if (value == address(0)) revert InvalidInput();
        factory = value;
        emit FactorySet(value);
    }

    function configureTopic(bytes32 topicId, string calldata label, bool enabled) external onlyOwner {
        if (topicId == bytes32(0) || bytes(label).length == 0) revert InvalidInput();
        topics[topicId] = Topic(enabled, label);
        emit TopicConfigured(topicId, label, enabled);
    }

    function registerMarket(address market, bytes32 topicId) external {
        if (msg.sender != factory) revert NotFactory();
        if (market == address(0) || !topics[topicId].enabled || marketTopics[market] != bytes32(0)) {
            revert InvalidInput();
        }
        marketTopics[market] = topicId;
        emit MarketRegistered(market, topicId);
    }

    function effectiveScore(address account, bytes32 topicId) public view returns (uint256) {
        uint256 score = reputations[account][topicId].score;
        if (score == 0 && legacyRegistry != address(0)) {
            (score,,,) = ILegacyTopicReputationV5(legacyRegistry).reputationOf(account, topicId);
        }
        return score == 0 ? INITIAL_SCORE : score;
    }

    function isEstablished(address account, bytes32 topicId) external view returns (bool) {
        (uint256 forecasts,) = _votingEvidence(account, topicId);
        return forecasts >= ESTABLISHED_FORECASTS;
    }

    function eligibleForVoting(address account, bytes32 topicId) external view returns (bool) {
        (uint256 forecasts, uint256 evidence) = _votingEvidence(account, topicId);
        return forecasts >= ESTABLISHED_FORECASTS && evidence >= MIN_VOTING_EVIDENCE;
    }

    function reputationOf(address account, bytes32 topicId)
        external
        view
        returns (uint256 score, uint256 evidence, uint256 resolvedForecasts, uint256 lastUpdatedAt)
    {
        Reputation storage reputation = reputations[account][topicId];
        score = reputation.score;
        evidence = reputation.evidence;
        resolvedForecasts = reputation.resolvedForecasts;
        lastUpdatedAt = reputation.lastUpdatedAt;
        if (score == 0 && legacyRegistry != address(0)) {
            (score, evidence, resolvedForecasts, lastUpdatedAt) =
                ILegacyTopicReputationV5(legacyRegistry).reputationOf(account, topicId);
        }
        if (score == 0) score = INITIAL_SCORE;
    }

    function _votingEvidence(address account, bytes32 topicId)
        private
        view
        returns (uint256 forecasts, uint256 evidence)
    {
        Reputation storage reputation = reputations[account][topicId];
        forecasts = reputation.resolvedForecasts;
        evidence = reputation.evidence;
        if (forecasts == 0 && legacyRegistry != address(0)) {
            (, evidence, forecasts,) = ILegacyTopicReputationV5(legacyRegistry).reputationOf(account, topicId);
        }
    }

    function recordObservation(address account, uint256 observationScore, uint256 evidence) external {
        bytes32 topicId = marketTopics[msg.sender];
        if (topicId == bytes32(0)) revert NotMarket();
        if (account == address(0) || observationScore > SCORE_SCALE || evidence == 0) revert InvalidInput();
        if (observationRecorded[msg.sender][account]) revert AlreadyRecorded();
        uint256 credited = evidence > MAX_EVIDENCE_PER_MARKET ? MAX_EVIDENCE_PER_MARKET : evidence;
        Reputation storage reputation = reputations[account][topicId];
        uint256 oldScore = reputation.score;
        uint256 oldEvidence = reputation.evidence;
        uint256 oldForecasts = reputation.resolvedForecasts;
        if (oldScore == 0 && legacyRegistry != address(0)) {
            (oldScore, oldEvidence, oldForecasts,) =
                ILegacyTopicReputationV5(legacyRegistry).reputationOf(account, topicId);
        }
        if (oldScore == 0) oldScore = INITIAL_SCORE;
        uint256 newEvidence = oldEvidence + credited;
        if (newEvidence > type(uint128).max) revert InvalidInput();
        uint256 newScore = (oldScore * oldEvidence + observationScore * credited) / newEvidence;
        if (newScore < MIN_SCORE) newScore = MIN_SCORE;
        observationRecorded[msg.sender][account] = true;
        reputation.score = uint128(newScore);
        reputation.evidence = uint128(newEvidence);
        if (oldForecasts >= type(uint64).max) revert InvalidInput();
        reputation.resolvedForecasts = uint64(oldForecasts + 1);
        reputation.lastUpdatedAt = uint64(block.timestamp);
        emit ReputationUpdated(
            account, topicId, msg.sender, oldScore, newScore, credited, newEvidence, reputation.resolvedForecasts
        );
    }
}

interface ILegacyTopicReputationV5 {
    function effectiveScore(address account, bytes32 topicId) external view returns (uint256);

    function reputationOf(address account, bytes32 topicId)
        external
        view
        returns (uint256 score, uint256 evidence, uint256 resolvedForecasts, uint256 lastUpdatedAt);
}
