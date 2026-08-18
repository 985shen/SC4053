// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

contract PredictionMarket {
    enum Status { Open, Resolved, Cancelled }
    error InvalidMarket(); error TradingClosed(); error NotArbitrator(); error TooEarly(); error InvalidOutcome(); error Slippage(); error NothingToClaim(); error TransferFailed(); error Reentrant();
    string public question; string public description; address public immutable creator; address public immutable arbitrator;
    uint64 public immutable closeTime; uint64 public immutable resolutionTime; uint64 public constant GRACE_PERIOD = 7 days; uint256 public immutable initialLiquidity;
    Status public status; uint256 public winningOutcome; uint256 public totalCollateral; string[] private _outcomes; uint256[] public poolBalances;
    mapping(address => mapping(uint256 => uint256)) public shares; mapping(address => uint256) public contributions; uint256[] public issuedShares; bool public creatorClaimed; bool private _entered;
    event SharesBought(address indexed buyer,uint256 indexed outcome,uint256 collateral,uint256 shares); event Resolved(uint256 indexed outcome); event Cancelled(); event Claimed(address indexed user,uint256 amount);
    modifier lock(){if(_entered)revert Reentrant();_entered=true;_;_entered=false;}
    constructor(string memory q,string memory d,string[] memory names,uint64 close,uint64 resolution,address judge,address owner) payable {
        if(names.length<2||names.length>8||msg.value==0||judge==address(0)||close<=block.timestamp||resolution<=close) revert InvalidMarket();
        question=q;description=d;creator=owner;arbitrator=judge;closeTime=close;resolutionTime=resolution;totalCollateral=msg.value;initialLiquidity=msg.value;
        for(uint256 i;i<names.length;i++){if(bytes(names[i]).length==0)revert InvalidMarket();_outcomes.push(names[i]);poolBalances.push(msg.value);issuedShares.push(0);}
    }
    function outcomes() external view returns(string[] memory){return _outcomes;}
    function quote(uint256 outcome,uint256 investment) public view returns(uint256 bought){
        if(outcome>=poolBalances.length)revert InvalidOutcome(); if(investment==0)return 0;
        uint256 ending=poolBalances[outcome];
        for(uint256 i;i<poolBalances.length;i++){if(i!=outcome)ending=(ending*poolBalances[i]+(poolBalances[i]+investment)-1)/(poolBalances[i]+investment);}
        bought=poolBalances[outcome]+investment-ending;
    }
    function buy(uint256 outcome,uint256 minShares) external payable returns(uint256 bought){
        if(status!=Status.Open||block.timestamp>=closeTime)revert TradingClosed(); bought=quote(outcome,msg.value);if(bought<minShares||bought==0)revert Slippage();
        for(uint256 i;i<poolBalances.length;i++)poolBalances[i]+=msg.value;poolBalances[outcome]-=bought;shares[msg.sender][outcome]+=bought;issuedShares[outcome]+=bought;contributions[msg.sender]+=msg.value;totalCollateral+=msg.value;emit SharesBought(msg.sender,outcome,msg.value,bought);
    }
    function resolve(uint256 outcome) external {if(msg.sender!=arbitrator)revert NotArbitrator();if(block.timestamp<resolutionTime)revert TooEarly();if(status!=Status.Open||outcome>=poolBalances.length)revert InvalidOutcome();status=Status.Resolved;winningOutcome=outcome;emit Resolved(outcome);}
    function cancel() external {if(status!=Status.Open||block.timestamp<resolutionTime+GRACE_PERIOD)revert TooEarly();status=Status.Cancelled;emit Cancelled();}
    function claim() external lock {uint256 amount;if(status==Status.Resolved){amount=shares[msg.sender][winningOutcome];shares[msg.sender][winningOutcome]=0;}else if(status==Status.Cancelled){amount=contributions[msg.sender];contributions[msg.sender]=0;}if(amount==0)revert NothingToClaim();(bool ok,)=msg.sender.call{value:amount}("");if(!ok)revert TransferFailed();emit Claimed(msg.sender,amount);}
    function claimCreatorRemainder() external lock {if(msg.sender!=creator||creatorClaimed)revert NothingToClaim();uint256 amount;if(status==Status.Resolved)amount=totalCollateral-issuedShares[winningOutcome];else if(status==Status.Cancelled)amount=initialLiquidity;else revert NothingToClaim();creatorClaimed=true;(bool ok,)=msg.sender.call{value:amount}("");if(!ok)revert TransferFailed();emit Claimed(msg.sender,amount);}
}
