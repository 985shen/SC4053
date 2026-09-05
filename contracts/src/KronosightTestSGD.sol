// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

/// @title Kronosight Test SGD
/// @notice Economically worthless, fixed-supply ERC-20 for Sepolia demonstrations only.
contract KronosightTestSGD {
    string public constant name = "Kronosight Test SGD";
    string public constant symbol = "kSGD";
    uint8 public constant decimals = 6;
    uint256 public constant totalSupply = 1_000_000 * 10 ** decimals;

    mapping(address account => uint256 amount) public balanceOf;
    mapping(address owner => mapping(address spender => uint256 amount)) public allowance;

    event Transfer(address indexed from, address indexed to, uint256 amount);
    event Approval(address indexed owner, address indexed spender, uint256 amount);

    error InvalidRecipient();
    error InsufficientBalance();
    error InsufficientAllowance();

    constructor(address recipient) {
        if (recipient == address(0)) revert InvalidRecipient();
        balanceOf[recipient] = totalSupply;
        emit Transfer(address(0), recipient, totalSupply);
    }

    function approve(address spender, uint256 amount) external returns (bool) {
        allowance[msg.sender][spender] = amount;
        emit Approval(msg.sender, spender, amount);
        return true;
    }

    function transfer(address recipient, uint256 amount) external returns (bool) {
        _transfer(msg.sender, recipient, amount);
        return true;
    }

    function transferFrom(address sender, address recipient, uint256 amount) external returns (bool) {
        uint256 permitted = allowance[sender][msg.sender];
        if (permitted < amount) revert InsufficientAllowance();
        if (permitted != type(uint256).max) {
            allowance[sender][msg.sender] = permitted - amount;
            emit Approval(sender, msg.sender, permitted - amount);
        }
        _transfer(sender, recipient, amount);
        return true;
    }

    function _transfer(address sender, address recipient, uint256 amount) private {
        if (recipient == address(0)) revert InvalidRecipient();
        uint256 balance = balanceOf[sender];
        if (balance < amount) revert InsufficientBalance();
        balanceOf[sender] = balance - amount;
        balanceOf[recipient] += amount;
        emit Transfer(sender, recipient, amount);
    }
}
