// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

interface ITopicReputationRegistryV6 {
    function effectiveScore(address account, bytes32 topicId) external view returns (uint256);
    function eligibleForVoting(address account, bytes32 topicId) external view returns (bool);
    function recordObservation(address account, uint256 observationScore, uint256 evidence) external;
}

interface IERC20V6 {
    function balanceOf(address account) external view returns (uint256);
    function transfer(address recipient, uint256 amount) external returns (bool);
    function transferFrom(address sender, address recipient, uint256 amount) external returns (bool);
}

/// @title A fully-collateralised, multi-outcome prediction market
/// @notice V6 preserves V4 and adds reputation-weighted commit-reveal resolution voting.
contract PredictionMarketV6 {
    uint256 public constant VERSION = 6;
    uint256 public constant PRICE_SCALE = 1e18;
    uint256 public constant SCORE_SCALE = 1e18;
    uint64 public constant COMMIT_PERIOD = 10 minutes;
    uint64 public constant REVEAL_PERIOD = 10 minutes;
    uint64 public constant DISPUTE_PERIOD = 10 minutes;
    uint256 public constant QUORUM_BPS = 3_000;
    uint256 public constant MAX_VOTER_INFLUENCE_BPS = 2_000;
    uint256 public constant BPS = 10_000;

    struct SellOrder {
        address seller;
        uint64 expiry;
        uint256 outcome;
        uint256 sharesRemaining;
        uint256 priceWad;
    }

    enum Status {
        Open,
        Resolved,
        Cancelled
    }

    error InvalidMarket();
    error TradingClosed();
    error NotArbitrator();
    error TooEarly();
    error InvalidOutcome();
    error Slippage();
    error NothingToClaim();
    error TransferFailed();
    error Reentrant();
    error MathOverflow();
    error InvalidOrder();
    error NotSeller();
    error InvalidPrice();
    error InvalidExpiry();
    error InvalidAmount();
    error PaymentMismatch();
    error SelfFill();
    error DeadlineExpired();
    error WrongCollateralMode();
    error UnexpectedEther();
    error UnexpectedBalanceChange();
    error VotingUnavailable();
    error IneligibleVoter();
    error InvalidCommitment();
    error AlreadyVoted();
    error QuorumNotMet();
    error VoteTied();
    error DisputeUnavailable();

    uint64 public constant GRACE_PERIOD = 10 minutes;

    string public question;
    string public description;
    address public immutable creator;
    address public immutable arbitrator;
    uint64 public immutable closeTime;
    uint64 public immutable resolutionTime;
    uint256 public immutable initialLiquidity;
    address public immutable collateralToken;
    ITopicReputationRegistryV6 public immutable reputationRegistry;
    bytes32 public immutable topicId;
    uint8 public immutable collateralDecimals;

    Status public status;
    uint256 public winningOutcome;
    uint256 public totalCollateral;
    uint256 public totalVolume;
    uint256 public totalBets;
    bool public creatorClaimed;
    uint256 public proposedOutcome;
    uint64 public voteTalliedAt;
    bool public voteDisputed;

    string[] private _outcomes;
    uint256[] public poolBalances;
    uint256[] public issuedShares;
    mapping(address account => mapping(uint256 outcome => uint256 amount)) public shares;
    mapping(address account => uint256 amount) public contributions;
    mapping(address account => mapping(uint256 outcome => uint256 amount)) public costBasis;
    mapping(address account => uint256 amount) public cancellationBasis;
    mapping(address account => mapping(uint256 outcome => uint256 amount)) public escrowedShares;
    mapping(address account => mapping(uint256 outcome => bool consumed)) public escrowConsumed;
    mapping(address account => uint256 amount) public claimableProceeds;
    mapping(address account => mapping(uint256 outcome => uint256 amount)) public signalBasis;
    mapping(address account => mapping(uint256 outcome => uint256 amount)) public weightedContribution;
    uint256[] public aggregateSignalBasis;
    uint256[] public aggregateWeightedContribution;
    mapping(address account => bool processed) public reputationFinalized;
    mapping(address voter => bytes32 commitment) public voteCommitments;
    mapping(address voter => bool revealed) public voteRevealed;
    mapping(address voter => uint256 weight) public revealedVoteWeight;
    uint256[] public outcomeVoteWeights;
    uint256 public totalRevealedVoteWeight;
    mapping(uint256 orderId => SellOrder order) public sellOrders;

    uint256 public nextOrderId = 1;
    uint256 public totalSecondaryVolume;
    uint256 public totalSecondaryTrades;
    uint256 public totalOrderCancellations;
    uint256 public totalOrderRecoveries;
    uint256 public totalPendingProceeds;

    bool private _entered;

    event SharesBought(address indexed buyer, uint256 indexed outcome, uint256 collateral, uint256 shares);
    event Resolved(uint256 indexed outcome);
    event Cancelled();
    event Claimed(address indexed user, uint256 amount);
    event SellOrderCreated(
        uint256 indexed orderId,
        address indexed seller,
        uint256 indexed outcome,
        uint256 shares,
        uint256 priceWad,
        uint64 expiry
    );
    event SellOrderFilled(
        uint256 indexed orderId,
        address indexed seller,
        address indexed buyer,
        uint256 outcome,
        uint256 shares,
        uint256 payment,
        uint256 basisTransferred,
        uint256 sharesRemaining
    );
    event SellOrderCancelled(uint256 indexed orderId, address indexed seller, uint256 sharesReturned);
    event SellOrderRecovered(uint256 indexed orderId, address indexed seller, uint256 sharesReturned);
    event ProceedsClaimed(address indexed seller, uint256 amount);
    event InfluenceChanged(
        address indexed account,
        uint256 indexed outcome,
        uint256 oldBasis,
        uint256 newBasis,
        uint256 oldContribution,
        uint256 newContribution,
        uint256 snapshotScore
    );
    event ReputationFinalized(address indexed account, uint256 observationScore, uint256 evidence);
    event VoteCommitted(address indexed voter, bytes32 indexed commitment);
    event VoteRevealed(address indexed voter, uint256 indexed outcome, uint256 weight);
    event VoteTallied(uint256 indexed proposedOutcome, uint256 participation, uint64 disputeDeadline);
    event VoteDisputed(address indexed voter, uint256 indexed proposedOutcome);

    modifier nonReentrant() {
        if (_entered) revert Reentrant();
        _entered = true;
        _;
        _entered = false;
    }

    constructor(
        string memory marketQuestion,
        string memory marketDescription,
        string[] memory outcomeNames,
        uint64 tradingCloseTime,
        uint64 marketResolutionTime,
        address judge,
        address owner,
        address token,
        uint8 tokenDecimals,
        uint256 liquidity,
        address registry,
        bytes32 marketTopic
    ) payable {
        if (
            bytes(marketQuestion).length == 0 || bytes(marketDescription).length == 0 || outcomeNames.length < 2
                || outcomeNames.length > 8 || liquidity == 0 || judge == address(0) || owner == address(0)
                || judge == owner || registry == address(0) || marketTopic == bytes32(0)
                || tradingCloseTime <= block.timestamp || marketResolutionTime <= tradingCloseTime
        ) revert InvalidMarket();
        if (token == address(0)) {
            if (msg.value != liquidity || tokenDecimals != 18) revert InvalidMarket();
        } else if (msg.value != 0 || token.code.length == 0) {
            revert InvalidMarket();
        }

        question = marketQuestion;
        description = marketDescription;
        creator = owner;
        arbitrator = judge;
        closeTime = tradingCloseTime;
        resolutionTime = marketResolutionTime;
        totalCollateral = liquidity;
        initialLiquidity = liquidity;
        collateralToken = token;
        collateralDecimals = tokenDecimals;
        reputationRegistry = ITopicReputationRegistryV6(registry);
        topicId = marketTopic;

        for (uint256 i; i < outcomeNames.length; ++i) {
            if (bytes(outcomeNames[i]).length == 0) revert InvalidMarket();
            for (uint256 j; j < i; ++j) {
                if (keccak256(bytes(outcomeNames[i])) == keccak256(bytes(outcomeNames[j]))) {
                    revert InvalidMarket();
                }
            }
            _outcomes.push(outcomeNames[i]);
            poolBalances.push(liquidity);
            issuedShares.push(0);
            aggregateSignalBasis.push(0);
            aggregateWeightedContribution.push(0);
            outcomeVoteWeights.push(0);
        }
    }

    function outcomes() external view returns (string[] memory) {
        return _outcomes;
    }

    function outcomeCount() external view returns (uint256) {
        return _outcomes.length;
    }

    /// @notice Implied probabilities, scaled to 1e18 in total.
    function probabilities() external view returns (uint256[] memory values) {
        values = new uint256[](poolBalances.length);
        uint256 minimum = poolBalances[0];
        for (uint256 i = 1; i < poolBalances.length; ++i) {
            if (poolBalances[i] < minimum) minimum = poolBalances[i];
        }

        uint256 totalWeight;
        for (uint256 i; i < poolBalances.length; ++i) {
            values[i] = minimum * 1e18 / poolBalances[i];
            totalWeight += values[i];
        }
        uint256 normalizedTotal;
        for (uint256 i; i + 1 < values.length; ++i) {
            values[i] = values[i] * 1e18 / totalWeight;
            normalizedTotal += values[i];
        }
        values[values.length - 1] = 1e18 - normalizedTotal;
    }

    /// @notice Returns shares received for `investment`, rounding against the buyer.
    function quote(uint256 outcome, uint256 investment) public view returns (uint256 bought) {
        if (outcome >= poolBalances.length) revert InvalidOutcome();
        if (investment == 0) return 0;

        uint256 endingBalance = poolBalances[outcome];
        for (uint256 i; i < poolBalances.length; ++i) {
            if (i != outcome) {
                endingBalance = _mulDivUp(endingBalance, poolBalances[i], poolBalances[i] + investment);
            }
        }
        bought = poolBalances[outcome] + investment - endingBalance;
    }

    function buy(uint256 outcome, uint256 minShares) external payable nonReentrant returns (uint256 bought) {
        if (collateralToken != address(0)) revert WrongCollateralMode();
        if (status != Status.Open || block.timestamp >= closeTime) revert TradingClosed();
        bought = _recordPurchase(msg.sender, outcome, msg.value, minShares);
    }

    function buyToken(uint256 outcome, uint256 investment, uint256 minShares)
        external
        payable
        nonReentrant
        returns (uint256 bought)
    {
        if (collateralToken == address(0)) revert WrongCollateralMode();
        if (msg.value != 0) revert UnexpectedEther();
        if (status != Status.Open || block.timestamp >= closeTime) revert TradingClosed();
        _receiveToken(msg.sender, investment);
        bought = _recordPurchase(msg.sender, outcome, investment, minShares);
    }

    function _recordPurchase(address buyer, uint256 outcome, uint256 investment, uint256 minShares)
        private
        returns (uint256 bought)
    {
        bought = quote(outcome, investment);
        if (bought == 0 || bought < minShares) revert Slippage();

        for (uint256 i; i < poolBalances.length; ++i) {
            poolBalances[i] += investment;
        }
        poolBalances[outcome] -= bought;
        shares[buyer][outcome] += bought;
        issuedShares[outcome] += bought;
        contributions[buyer] += investment;
        costBasis[buyer][outcome] += investment;
        cancellationBasis[buyer] += investment;
        _addInfluence(buyer, outcome, investment);
        totalCollateral += investment;
        totalVolume += investment;
        totalBets += 1;

        emit SharesBought(buyer, outcome, investment, bought);
    }

    /// @notice Escrows existing shares in a fixed-price on-chain sell order.
    function createSellOrder(uint256 outcome, uint256 sharesToSell, uint256 priceWad, uint64 expiry)
        external
        returns (uint256 orderId)
    {
        if (status != Status.Open || block.timestamp >= closeTime) revert TradingClosed();
        if (outcome >= poolBalances.length) revert InvalidOutcome();
        if (sharesToSell == 0 || shares[msg.sender][outcome] < sharesToSell) {
            revert InvalidAmount();
        }
        if (priceWad == 0 || priceWad > PRICE_SCALE) revert InvalidPrice();
        if (expiry <= block.timestamp || expiry > closeTime) revert InvalidExpiry();

        shares[msg.sender][outcome] -= sharesToSell;
        escrowedShares[msg.sender][outcome] += sharesToSell;
        orderId = nextOrderId++;
        sellOrders[orderId] = SellOrder({
            seller: msg.sender, expiry: expiry, outcome: outcome, sharesRemaining: sharesToSell, priceWad: priceWad
        });

        emit SellOrderCreated(orderId, msg.sender, outcome, sharesToSell, priceWad, expiry);
    }

    /// @notice Quotes a fill, rounding payment upward so the seller is never underpaid.
    function quoteOrderFill(uint256 orderId, uint256 sharesToBuy) public view returns (uint256 payment) {
        SellOrder storage order = sellOrders[orderId];
        if (order.seller == address(0) || sharesToBuy == 0 || sharesToBuy > order.sharesRemaining) {
            revert InvalidOrder();
        }
        payment = _mulDivUp(sharesToBuy, order.priceWad, PRICE_SCALE);
    }

    function fillSellOrder(uint256 orderId, uint256 sharesToBuy, uint256 maxPayment, uint64 deadline)
        external
        payable
        nonReentrant
    {
        if (collateralToken != address(0)) revert WrongCollateralMode();
        _fillSellOrder(orderId, sharesToBuy, maxPayment, deadline, msg.value);
    }

    function fillSellOrderToken(uint256 orderId, uint256 sharesToBuy, uint256 maxPayment, uint64 deadline)
        external
        payable
        nonReentrant
    {
        if (collateralToken == address(0)) revert WrongCollateralMode();
        if (msg.value != 0) revert UnexpectedEther();
        uint256 payment = quoteOrderFill(orderId, sharesToBuy);
        if (payment > maxPayment) revert PaymentMismatch();
        _receiveToken(msg.sender, payment);
        _fillSellOrder(orderId, sharesToBuy, maxPayment, deadline, payment);
    }

    function _fillSellOrder(
        uint256 orderId,
        uint256 sharesToBuy,
        uint256 maxPayment,
        uint64 deadline,
        uint256 suppliedPayment
    ) private {
        if (status != Status.Open || block.timestamp >= closeTime) revert TradingClosed();
        if (block.timestamp > deadline) revert DeadlineExpired();

        SellOrder storage order = sellOrders[orderId];
        if (
            order.seller == address(0) || sharesToBuy == 0 || sharesToBuy > order.sharesRemaining
                || block.timestamp >= order.expiry
        ) revert InvalidOrder();
        if (msg.sender == order.seller) revert SelfFill();

        uint256 payment = _mulDivUp(sharesToBuy, order.priceWad, PRICE_SCALE);
        if (payment > maxPayment || suppliedPayment != payment) revert PaymentMismatch();

        address seller = order.seller;
        uint256 outcome = order.outcome;
        uint256 sellerOwned = shares[seller][outcome] + escrowedShares[seller][outcome];
        uint256 sellerBasis = costBasis[seller][outcome];
        uint256 basisTransferred =
            sharesToBuy == sellerOwned ? sellerBasis : _mulDiv(sellerBasis, sharesToBuy, sellerOwned);
        uint256 sellerSignalBasis = signalBasis[seller][outcome];
        uint256 signalTransferred =
            sharesToBuy == sellerOwned ? sellerSignalBasis : _mulDiv(sellerSignalBasis, sharesToBuy, sellerOwned);
        uint256 sellerContribution = weightedContribution[seller][outcome];
        uint256 contributionRemoved = sharesToBuy == sellerOwned
            ? sellerContribution
            : sellerSignalBasis == 0 ? 0 : _mulDiv(sellerContribution, signalTransferred, sellerSignalBasis);

        order.sharesRemaining -= sharesToBuy;
        escrowedShares[seller][outcome] -= sharesToBuy;
        shares[msg.sender][outcome] += sharesToBuy;
        costBasis[seller][outcome] -= basisTransferred;
        costBasis[msg.sender][outcome] += basisTransferred;
        cancellationBasis[seller] -= basisTransferred;
        cancellationBasis[msg.sender] += basisTransferred;
        _removeInfluence(seller, outcome, signalTransferred, contributionRemoved);
        _addInfluence(msg.sender, outcome, signalTransferred);
        claimableProceeds[seller] += payment;
        totalPendingProceeds += payment;
        totalSecondaryVolume += payment;
        totalSecondaryTrades += 1;

        emit SellOrderFilled(
            orderId, seller, msg.sender, outcome, sharesToBuy, payment, basisTransferred, order.sharesRemaining
        );
    }

    function cancelSellOrder(uint256 orderId) external {
        if (status != Status.Open || block.timestamp >= closeTime) revert TradingClosed();
        SellOrder storage order = sellOrders[orderId];
        if (order.seller == address(0) || order.sharesRemaining == 0) revert InvalidOrder();
        if (msg.sender != order.seller) revert NotSeller();
        _releaseOrder(orderId, order, false);
    }

    /// @notice Releases an expired order without reopening trading.
    function recoverSellOrder(uint256 orderId) external {
        SellOrder storage order = sellOrders[orderId];
        if (order.seller == address(0) || order.sharesRemaining == 0) revert InvalidOrder();
        if (msg.sender != order.seller) revert NotSeller();
        if (status == Status.Open && block.timestamp < order.expiry && block.timestamp < closeTime) {
            revert TooEarly();
        }
        _releaseOrder(orderId, order, true);
    }

    function claimProceeds() external nonReentrant {
        uint256 amount = claimableProceeds[msg.sender];
        if (amount == 0) revert NothingToClaim();
        claimableProceeds[msg.sender] = 0;
        totalPendingProceeds -= amount;
        _send(msg.sender, amount);
        emit ProceedsClaimed(msg.sender, amount);
    }

    function reputationWeightedProbabilities() external view returns (uint256[] memory values) {
        values = new uint256[](aggregateWeightedContribution.length);
        uint256 total;
        for (uint256 i; i < values.length; ++i) {
            total += aggregateWeightedContribution[i];
        }
        if (total == 0) {
            uint256 each = SCORE_SCALE / values.length;
            uint256 assigned;
            for (uint256 i; i + 1 < values.length; ++i) {
                values[i] = each;
                assigned += each;
            }
            values[values.length - 1] = SCORE_SCALE - assigned;
            return values;
        }
        uint256 normalized;
        for (uint256 i; i + 1 < values.length; ++i) {
            values[i] = _mulDiv(aggregateWeightedContribution[i], SCORE_SCALE, total);
            normalized += values[i];
        }
        values[values.length - 1] = SCORE_SCALE - normalized;
    }

    function finalizeReputation(address account) external {
        if (status != Status.Resolved) revert TooEarly();
        if (reputationFinalized[account]) revert NothingToClaim();
        if (account == creator || account == arbitrator) revert InvalidAmount();
        uint256 total;
        for (uint256 i; i < poolBalances.length; ++i) {
            total += signalBasis[account][i];
        }
        if (total == 0) revert NothingToClaim();
        reputationFinalized[account] = true;
        uint256 brier;
        for (uint256 i; i < poolBalances.length; ++i) {
            uint256 forecast = _mulDiv(signalBasis[account][i], SCORE_SCALE, total);
            uint256 target = i == winningOutcome ? SCORE_SCALE : 0;
            uint256 difference = forecast > target ? forecast - target : target - forecast;
            brier += _mulDiv(difference, difference, SCORE_SCALE);
        }
        uint256 maximum = 2 * SCORE_SCALE;
        uint256 observation = brier >= maximum ? 0 : SCORE_SCALE - brier / 2;
        reputationRegistry.recordObservation(account, observation, _normalizeEvidence(total));
        emit ReputationFinalized(account, observation, total);
    }

    function _normalizeEvidence(uint256 amount) private view returns (uint256) {
        if (collateralDecimals == 18) return amount;
        return amount * (10 ** (18 - collateralDecimals));
    }

    function _addInfluence(address account, uint256 outcome, uint256 basis) private {
        if (basis == 0) return;
        uint256 oldBasis = signalBasis[account][outcome];
        uint256 oldContribution = weightedContribution[account][outcome];
        uint256 score = reputationRegistry.effectiveScore(account, topicId);
        uint256 added = _mulDiv(basis, score, SCORE_SCALE);
        signalBasis[account][outcome] = oldBasis + basis;
        weightedContribution[account][outcome] = oldContribution + added;
        aggregateSignalBasis[outcome] += basis;
        aggregateWeightedContribution[outcome] += added;
        emit InfluenceChanged(
            account, outcome, oldBasis, oldBasis + basis, oldContribution, oldContribution + added, score
        );
    }

    function _removeInfluence(address account, uint256 outcome, uint256 basis, uint256 contribution) private {
        uint256 oldBasis = signalBasis[account][outcome];
        uint256 oldContribution = weightedContribution[account][outcome];
        signalBasis[account][outcome] = oldBasis - basis;
        weightedContribution[account][outcome] = oldContribution - contribution;
        aggregateSignalBasis[outcome] -= basis;
        aggregateWeightedContribution[outcome] -= contribution;
        emit InfluenceChanged(
            account, outcome, oldBasis, oldBasis - basis, oldContribution, oldContribution - contribution, 0
        );
    }

    /// @notice Builds a commitment with domain separation for this market and voter.
    function voteCommitment(address voter, uint256 outcome, bytes32 salt) external view returns (bytes32) {
        return keccak256(abi.encode(address(this), voter, outcome, salt));
    }

    /// @notice Commits an established participant's secret vote during the commit window.
    function commitVote(bytes32 commitment) external {
        if (
            status != Status.Open || block.timestamp < resolutionTime
                || block.timestamp >= resolutionTime + COMMIT_PERIOD
        ) revert VotingUnavailable();
        if (!_eligibleVoter(msg.sender)) revert IneligibleVoter();
        if (commitment == bytes32(0)) revert InvalidCommitment();
        voteCommitments[msg.sender] = commitment;
        emit VoteCommitted(msg.sender, commitment);
    }

    /// @notice Reveals a committed vote and applies topic reputation and the per-voter cap.
    function revealVote(uint256 outcome, bytes32 salt) external {
        if (
            status != Status.Open || block.timestamp < resolutionTime + COMMIT_PERIOD
                || block.timestamp >= resolutionTime + COMMIT_PERIOD + REVEAL_PERIOD
        ) revert VotingUnavailable();
        if (outcome >= poolBalances.length) revert InvalidOutcome();
        if (voteRevealed[msg.sender]) revert AlreadyVoted();
        bytes32 commitment = voteCommitments[msg.sender];
        if (commitment == bytes32(0) || commitment != keccak256(abi.encode(address(this), msg.sender, outcome, salt))) {
            revert InvalidCommitment();
        }

        uint256 weight = _voterWeight(msg.sender);
        if (weight == 0) revert IneligibleVoter();
        uint256 cap = _totalVotingWeight() * MAX_VOTER_INFLUENCE_BPS / BPS;
        if (weight > cap) weight = cap;
        voteRevealed[msg.sender] = true;
        revealedVoteWeight[msg.sender] = weight;
        outcomeVoteWeights[outcome] += weight;
        totalRevealedVoteWeight += weight;
        emit VoteRevealed(msg.sender, outcome, weight);
    }

    /// @notice Selects the unique vote leader and opens the dispute period.
    function tallyVotes() external {
        if (
            status != Status.Open || voteTalliedAt != 0
                || block.timestamp < resolutionTime + COMMIT_PERIOD + REVEAL_PERIOD
        ) revert VotingUnavailable();
        uint256 required = _totalVotingWeight() * QUORUM_BPS / BPS;
        if (totalRevealedVoteWeight < required || totalRevealedVoteWeight == 0) {
            revert QuorumNotMet();
        }
        uint256 leader;
        uint256 leaderWeight = outcomeVoteWeights[0];
        bool tied;
        for (uint256 i = 1; i < outcomeVoteWeights.length; ++i) {
            if (outcomeVoteWeights[i] > leaderWeight) {
                leader = i;
                leaderWeight = outcomeVoteWeights[i];
                tied = false;
            } else if (outcomeVoteWeights[i] == leaderWeight) {
                tied = true;
            }
        }
        if (tied) revert VoteTied();
        proposedOutcome = leader;
        voteTalliedAt = uint64(block.timestamp);
        emit VoteTallied(leader, totalRevealedVoteWeight, uint64(block.timestamp + DISPUTE_PERIOD));
    }

    /// @notice Lets one eligible revealing voter escalate the provisional result.
    function disputeVoteResult() external {
        if (voteTalliedAt == 0 || block.timestamp >= voteTalliedAt + DISPUTE_PERIOD || voteDisputed) {
            revert DisputeUnavailable();
        }
        if (!voteRevealed[msg.sender]) revert IneligibleVoter();
        voteDisputed = true;
        emit VoteDisputed(msg.sender, proposedOutcome);
    }

    /// @notice Finalizes an undisputed vote result after its challenge window.
    function finalizeVoteResult() external {
        if (voteTalliedAt == 0 || voteDisputed || block.timestamp < voteTalliedAt + DISPUTE_PERIOD) {
            revert DisputeUnavailable();
        }
        _resolve(proposedOutcome);
    }

    /// @notice The independent arbitrator decides only after a participant disputes the vote.
    function resolveDispute(uint256 outcome) external {
        if (msg.sender != arbitrator) revert NotArbitrator();
        if (!voteDisputed || outcome >= poolBalances.length) revert DisputeUnavailable();
        _resolve(outcome);
    }

    function _resolve(uint256 outcome) private {
        if (status != Status.Open) revert VotingUnavailable();
        status = Status.Resolved;
        winningOutcome = outcome;
        emit Resolved(outcome);
    }

    function _eligibleVoter(address account) private view returns (bool) {
        if (account == creator || account == arbitrator) return false;
        if (!reputationRegistry.eligibleForVoting(account, topicId)) return false;
        return _voterBasis(account) != 0;
    }

    function _voterBasis(address account) private view returns (uint256 total) {
        for (uint256 i; i < poolBalances.length; ++i) {
            total += signalBasis[account][i];
        }
    }

    function _voterWeight(address account) private view returns (uint256) {
        uint256 contribution;
        for (uint256 i; i < poolBalances.length; ++i) {
            contribution += weightedContribution[account][i];
        }
        return _normalizeEvidence(contribution);
    }

    function _totalVotingWeight() private view returns (uint256 total) {
        for (uint256 i; i < aggregateWeightedContribution.length; ++i) {
            total += _normalizeEvidence(aggregateWeightedContribution[i]);
        }
    }

    function cancel() external {
        if (status != Status.Open || block.timestamp < cancellationEligibleAt()) {
            revert TooEarly();
        }
        status = Status.Cancelled;
        emit Cancelled();
    }

    function cancellationEligibleAt() public view returns (uint256) {
        if (voteTalliedAt != 0) return voteTalliedAt + DISPUTE_PERIOD + GRACE_PERIOD;
        return resolutionTime + COMMIT_PERIOD + REVEAL_PERIOD + DISPUTE_PERIOD + GRACE_PERIOD;
    }

    function claim() external nonReentrant {
        uint256 amount;
        if (status == Status.Resolved) {
            amount = shares[msg.sender][winningOutcome] + escrowedShares[msg.sender][winningOutcome];
            shares[msg.sender][winningOutcome] = 0;
            escrowedShares[msg.sender][winningOutcome] = 0;
            escrowConsumed[msg.sender][winningOutcome] = true;
        } else if (status == Status.Cancelled) {
            amount = cancellationBasis[msg.sender];
            cancellationBasis[msg.sender] = 0;
        }
        if (amount == 0) revert NothingToClaim();
        _send(msg.sender, amount);
    }

    /// @notice Returns unused collateral to the liquidity provider after liabilities are fixed.
    function claimCreatorRemainder() external nonReentrant {
        if (msg.sender != creator || creatorClaimed) revert NothingToClaim();

        uint256 amount;
        if (status == Status.Resolved) {
            amount = totalCollateral - issuedShares[winningOutcome];
        } else if (status == Status.Cancelled) {
            amount = initialLiquidity;
        } else {
            revert NothingToClaim();
        }

        creatorClaimed = true;
        _send(msg.sender, amount);
    }

    function _send(address recipient, uint256 amount) private {
        if (collateralToken == address(0)) {
            (bool ok,) = recipient.call{value: amount}("");
            if (!ok) revert TransferFailed();
        } else {
            IERC20V6 token = IERC20V6(collateralToken);
            uint256 senderBefore = token.balanceOf(address(this));
            uint256 recipientBefore = token.balanceOf(recipient);
            _callToken(abi.encodeCall(token.transfer, (recipient, amount)));
            uint256 senderAfter = token.balanceOf(address(this));
            uint256 recipientAfter = token.balanceOf(recipient);
            if (
                senderBefore < senderAfter || senderBefore - senderAfter != amount || recipientAfter < recipientBefore
                    || recipientAfter - recipientBefore != amount
            ) revert UnexpectedBalanceChange();
        }
        emit Claimed(recipient, amount);
    }

    function _receiveToken(address sender, uint256 amount) private {
        if (amount == 0) revert InvalidAmount();
        IERC20V6 token = IERC20V6(collateralToken);
        uint256 beforeBalance = token.balanceOf(address(this));
        _callToken(abi.encodeCall(token.transferFrom, (sender, address(this), amount)));
        uint256 afterBalance = token.balanceOf(address(this));
        if (afterBalance < beforeBalance || afterBalance - beforeBalance != amount) {
            revert UnexpectedBalanceChange();
        }
    }

    function _callToken(bytes memory data) private {
        (bool ok, bytes memory returned) = collateralToken.call(data);
        if (!ok || (returned.length != 0 && (returned.length != 32 || !abi.decode(returned, (bool))))) {
            revert TransferFailed();
        }
    }

    function _releaseOrder(uint256 orderId, SellOrder storage order, bool recovered) private {
        uint256 returned = order.sharesRemaining;
        order.sharesRemaining = 0;
        if (recovered) totalOrderRecoveries += 1;
        else totalOrderCancellations += 1;

        if (!(status == Status.Resolved && order.outcome == winningOutcome
                    && escrowConsumed[order.seller][order.outcome])) {
            escrowedShares[order.seller][order.outcome] -= returned;
            shares[order.seller][order.outcome] += returned;
        } else {
            returned = 0;
        }

        if (recovered) emit SellOrderRecovered(orderId, order.seller, returned);
        else emit SellOrderCancelled(orderId, order.seller, returned);
    }

    function _mulDivUp(uint256 x, uint256 y, uint256 denominator) private pure returns (uint256) {
        uint256 result = _mulDiv(x, y, denominator);
        if (mulmod(x, y, denominator) == 0) return result;
        if (result == type(uint256).max) revert MathOverflow();
        return result + 1;
    }

    /// @dev Full-precision floor(x * y / denominator), based on the standard 512-bit mulDiv algorithm.
    function _mulDiv(uint256 x, uint256 y, uint256 denominator) private pure returns (uint256 result) {
        unchecked {
            uint256 productLow;
            uint256 productHigh;
            assembly ("memory-safe") {
                let mm := mulmod(x, y, not(0))
                productLow := mul(x, y)
                productHigh := sub(sub(mm, productLow), lt(mm, productLow))
            }

            if (productHigh == 0) return productLow / denominator;
            if (denominator <= productHigh) revert MathOverflow();

            uint256 remainder;
            assembly ("memory-safe") {
                remainder := mulmod(x, y, denominator)
                productHigh := sub(productHigh, gt(remainder, productLow))
                productLow := sub(productLow, remainder)
            }

            uint256 powerOfTwo = denominator & (0 - denominator);
            assembly ("memory-safe") {
                denominator := div(denominator, powerOfTwo)
                productLow := div(productLow, powerOfTwo)
                powerOfTwo := add(div(sub(0, powerOfTwo), powerOfTwo), 1)
            }
            productLow |= productHigh * powerOfTwo;

            uint256 inverse = (3 * denominator) ^ 2;
            inverse *= 2 - denominator * inverse;
            inverse *= 2 - denominator * inverse;
            inverse *= 2 - denominator * inverse;
            inverse *= 2 - denominator * inverse;
            inverse *= 2 - denominator * inverse;
            inverse *= 2 - denominator * inverse;
            result = productLow * inverse;
        }
    }
}
