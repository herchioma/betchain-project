// SPDX-License-Identifier: MIT
pragma solidity ^0.8.19;

import "@openzeppelin/contracts/token/ERC20/IERC20.sol";
import "@openzeppelin/contracts/token/ERC20/extensions/IERC20Metadata.sol";
import "@openzeppelin/contracts/token/ERC20/utils/SafeERC20.sol";
import "@openzeppelin/contracts/security/ReentrancyGuard.sol";
import "@openzeppelin/contracts/access/Ownable.sol";

/// @title Simple IDO contract (cleaned-up, Ownable fix)
/// @dev Assumes token uses standard ERC20 interface. Owner should fund this contract with `tokensForSale` before sale starts.
contract IDO is ReentrancyGuard, Ownable {
    using SafeERC20 for IERC20;

    IERC20 public immutable token;
    uint8 public immutable tokenDecimals;

    address public treasury; // where collected ETH will be withdrawn to

    /// price per 1 * (10**tokenDecimals) tokens in wei (native currency)
    uint256 public tokenPriceWei;

    /// total tokens allocated for sale (in token smallest units)
    uint256 public tokensForSale;

    /// tokens sold so far (in token smallest units)
    uint256 public tokensSold;

    uint256 public startTime;
    uint256 public endTime;
    bool public isPaused;

    mapping(address => uint256) public contributions; // amount of native currency contributed (wei)
    mapping(address => uint256) public allocatedTokens; // token smallest units

    event Purchased(address indexed buyer, uint256 amountPaidWei, uint256 tokensAllocated);
    event Claimed(address indexed buyer, uint256 tokensClaimed);
    event WithdrawFunds(address indexed to, uint256 amountWei);
    event WithdrawUnsold(address indexed to, uint256 amount);
    event Pause(bool paused);

    /// @param _token ERC20 token address
    /// @param _treasury address to receive ETH after owner withdraws
    /// @param _tokenPriceWei price for 1 token (adjusted by decimals) in wei
    /// @param _tokensForSale number of tokens allocated for sale (in smallest units)
    /// @param _startTime UNIX start
    /// @param _endTime UNIX end
    constructor(
        address _token,
        address _treasury,
        uint256 _tokenPriceWei,
        uint256 _tokensForSale,
        uint256 _startTime,
        uint256 _endTime
    ) Ownable(msg.sender) { // Pass deployer as initial owner
        require(_token != address(0), "token 0");
        require(_treasury != address(0), "treasury 0");
        require(_startTime < _endTime, "invalid time");
        require(_tokenPriceWei > 0, "price 0");

        token = IERC20(_token);
        tokenDecimals = IERC20Metadata(_token).decimals();

        treasury = _treasury;
        tokenPriceWei = _tokenPriceWei;
        tokensForSale = _tokensForSale;
        startTime = _startTime;
        endTime = _endTime;
    }

    modifier onlyWhileOpen() {
        require(block.timestamp >= startTime && block.timestamp <= endTime, "sale closed");
        require(!isPaused, "paused");
        _;
    }

    function buy() public payable nonReentrant onlyWhileOpen {
        require(msg.value > 0, "zero value");

        uint256 scaling = 10 ** uint256(tokenDecimals);
        uint256 tokensToAllocate = (msg.value * scaling) / tokenPriceWei;

        require(tokensToAllocate > 0, "value too small for price");
        require(tokensSold + tokensToAllocate <= tokensForSale, "not enough tokens left");
        require(token.balanceOf(address(this)) >= tokensSold + tokensToAllocate, "contract not funded");

        contributions[msg.sender] += msg.value;
        allocatedTokens[msg.sender] += tokensToAllocate;
        tokensSold += tokensToAllocate;

        emit Purchased(msg.sender, msg.value, tokensToAllocate);
    }

    function claim() external nonReentrant {
        require(block.timestamp > endTime, "sale not ended");
        uint256 amount = allocatedTokens[msg.sender];
        require(amount > 0, "no tokens to claim");

        allocatedTokens[msg.sender] = 0;
        token.safeTransfer(msg.sender, amount);

        emit Claimed(msg.sender, amount);
    }

    function withdrawFunds() external onlyOwner nonReentrant {
        require(block.timestamp > endTime, "sale not ended");
        uint256 balance = address(this).balance;
        require(balance > 0, "no funds");

        (bool sent, ) = treasury.call{ value: balance }("");
        require(sent, "transfer failed");

        emit WithdrawFunds(treasury, balance);
    }

    function withdrawUnsoldTokens(address to) external onlyOwner nonReentrant {
        require(block.timestamp > endTime, "too early");
        require(to != address(0), "zero addr");

        uint256 contractBalance = token.balanceOf(address(this));
        uint256 unsold = 0;
        if (tokensForSale > tokensSold) {
            unsold = tokensForSale - tokensSold;
        }

        uint256 amountToSend = unsold <= contractBalance ? unsold : contractBalance;
        require(amountToSend > 0, "no unsold tokens");

        token.safeTransfer(to, amountToSend);
        emit WithdrawUnsold(to, amountToSend);
    }

    function setPause(bool _p) external onlyOwner {
        isPaused = _p;
        emit Pause(_p);
    }

    function setTokenPrice(uint256 _priceWei) external onlyOwner {
        require(_priceWei > 0, "price 0");
        tokenPriceWei = _priceWei;
    }

    function setSaleWindow(uint256 _start, uint256 _end) external onlyOwner {
        require(block.timestamp < startTime, "sale already started");
        require(_start < _end, "invalid time");
        startTime = _start;
        endTime = _end;
    }

    function setTreasury(address _treasury) external onlyOwner {
        require(_treasury != address(0), "zero addr");
        treasury = _treasury;
    }

    function fundTokens(uint256 amount) external onlyOwner {
        require(amount > 0, "zero");
        IERC20(address(token)).safeTransferFrom(msg.sender, address(this), amount);
    }

    function rescueERC20(address erc20, address to, uint256 amount) external onlyOwner {
        require(erc20 != address(token), "cannot rescue sale token");
        require(to != address(0), "zero addr");
        IERC20(erc20).safeTransfer(to, amount);
    }

    receive() external payable {
        buy();
    }

    fallback() external payable {
        buy();
    }
}
