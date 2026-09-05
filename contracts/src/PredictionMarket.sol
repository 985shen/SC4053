// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

/// @title A fully-collateralised, multi-outcome prediction market
/// @notice Kronosight V1.2 uses a one-hour cancellation grace period. Outcome shares cannot be sold.
contract PredictionMarket {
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

    uint64 public constant GRACE_PERIOD = 1 hours;

    string public question;
    string public description;
    address public immutable creator;
    address public immutable arbitrator;
    uint64 public immutable closeTime;
    uint64 public immutable resolutionTime;
    uint256 public immutable initialLiquidity;

    Status public status;
    uint256 public winningOutcome;
    uint256 public totalCollateral;
    uint256 public totalVolume;
    uint256 public totalBets;
    bool public creatorClaimed;

    string[] private _outcomes;
    uint256[] public poolBalances;
    uint256[] public issuedShares;
    mapping(address account => mapping(uint256 outcome => uint256 amount)) public shares;
    mapping(address account => uint256 amount) public contributions;

    bool private _entered;

    event SharesBought(
        address indexed buyer,
        uint256 indexed outcome,
        uint256 collateral,
        uint256 shares
    );
    event Resolved(uint256 indexed outcome);
    event Cancelled();
    event Claimed(address indexed user, uint256 amount);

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
        address owner
    ) payable {
        if (
            bytes(marketQuestion).length == 0 ||
            bytes(marketDescription).length == 0 ||
            outcomeNames.length < 2 ||
            outcomeNames.length > 8 ||
            msg.value == 0 ||
            judge == address(0) ||
            owner == address(0) ||
            judge == owner ||
            tradingCloseTime <= block.timestamp ||
            marketResolutionTime <= tradingCloseTime
        ) revert InvalidMarket();

        question = marketQuestion;
        description = marketDescription;
        creator = owner;
        arbitrator = judge;
        closeTime = tradingCloseTime;
        resolutionTime = marketResolutionTime;
        totalCollateral = msg.value;
        initialLiquidity = msg.value;

        for (uint256 i; i < outcomeNames.length; ++i) {
            if (bytes(outcomeNames[i]).length == 0) revert InvalidMarket();
            for (uint256 j; j < i; ++j) {
                if (keccak256(bytes(outcomeNames[i])) == keccak256(bytes(outcomeNames[j]))) {
                    revert InvalidMarket();
                }
            }
            _outcomes.push(outcomeNames[i]);
            poolBalances.push(msg.value);
            issuedShares.push(0);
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
                endingBalance = _mulDivUp(
                    endingBalance,
                    poolBalances[i],
                    poolBalances[i] + investment
                );
            }
        }
        bought = poolBalances[outcome] + investment - endingBalance;
    }

    function buy(uint256 outcome, uint256 minShares)
        external
        payable
        returns (uint256 bought)
    {
        if (status != Status.Open || block.timestamp >= closeTime) revert TradingClosed();
        bought = quote(outcome, msg.value);
        if (bought == 0 || bought < minShares) revert Slippage();

        for (uint256 i; i < poolBalances.length; ++i) poolBalances[i] += msg.value;
        poolBalances[outcome] -= bought;
        shares[msg.sender][outcome] += bought;
        issuedShares[outcome] += bought;
        contributions[msg.sender] += msg.value;
        totalCollateral += msg.value;
        totalVolume += msg.value;
        totalBets += 1;

        emit SharesBought(msg.sender, outcome, msg.value, bought);
    }

    function resolve(uint256 outcome) external {
        if (msg.sender != arbitrator) revert NotArbitrator();
        if (block.timestamp < resolutionTime) revert TooEarly();
        if (status != Status.Open || outcome >= poolBalances.length) revert InvalidOutcome();
        status = Status.Resolved;
        winningOutcome = outcome;
        emit Resolved(outcome);
    }

    function cancel() external {
        if (status != Status.Open || block.timestamp < resolutionTime + GRACE_PERIOD) {
            revert TooEarly();
        }
        status = Status.Cancelled;
        emit Cancelled();
    }

    function claim() external nonReentrant {
        uint256 amount;
        if (status == Status.Resolved) {
            amount = shares[msg.sender][winningOutcome];
            shares[msg.sender][winningOutcome] = 0;
        } else if (status == Status.Cancelled) {
            amount = contributions[msg.sender];
            contributions[msg.sender] = 0;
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
        (bool ok,) = recipient.call{value: amount}("");
        if (!ok) revert TransferFailed();
        emit Claimed(recipient, amount);
    }

    function _mulDivUp(uint256 x, uint256 y, uint256 denominator)
        private
        pure
        returns (uint256)
    {
        uint256 result = _mulDiv(x, y, denominator);
        if (mulmod(x, y, denominator) == 0) return result;
        if (result == type(uint256).max) revert MathOverflow();
        return result + 1;
    }

    /// @dev Full-precision floor(x * y / denominator), based on the standard 512-bit mulDiv algorithm.
    function _mulDiv(uint256 x, uint256 y, uint256 denominator)
        private
        pure
        returns (uint256 result)
    {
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
