// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

import {PredictionMarketV7} from "../src/PredictionMarketV7.sol";
import {PredictionMarketDeployerV7} from "../src/PredictionMarketDeployerV7.sol";
import {PredictionMarketFactoryV7} from "../src/PredictionMarketFactoryV7.sol";
import {TopicReputationRegistryV7} from "../src/TopicReputationRegistryV7.sol";
import {KronosightTestSGD} from "../src/KronosightTestSGD.sol";

interface VmV7Test {
    function deal(address account, uint256 balance) external;
    function prank(address caller) external;
    function warp(uint256 timestamp) external;
    function expectRevert(bytes4 selector) external;
}

contract LegacyReputationV7Test {
    // Models V5: its raw local mapping is empty while reputationOf exposes V4-inherited credentials.
    function effectiveScore(address, bytes32) external pure returns (uint256) {
        return 8e17;
    }

    function reputations(address, bytes32) external pure returns (uint128, uint128, uint64, uint64) {
        return (0, 0, 0, 0);
    }

    function reputationOf(address, bytes32) external pure returns (uint256, uint256, uint256, uint256) {
        return (8e17, 5e18, 5, 1);
    }
}

contract IncompatibleLegacyV7Test {}

contract PredictionMarketV7VotingTest {
    VmV7Test private constant vm = VmV7Test(address(uint160(uint256(keccak256("hevm cheat code")))));
    bytes32 private constant TOPIC = keccak256("technology");
    address private constant ARBITRATOR = address(0xA11CE);
    address private constant VOTER_ONE = address(0xB0B);
    address private constant VOTER_TWO = address(0xCAFE);
    address private constant OUTSIDER = address(0xBAD);

    TopicReputationRegistryV7 private registry;
    PredictionMarketFactoryV7 private factory;
    PredictionMarketV7 private market;
    uint64 private closeTime;
    uint64 private resolutionTime;

    receive() external payable {}

    function testAcceleratedPeriodsAreTenMinutes() public view {
        require(market.COMMIT_PERIOD() == 10 minutes, "commit period");
        require(market.REVEAL_PERIOD() == 10 minutes, "reveal period");
        require(market.DISPUTE_PERIOD() == 10 minutes, "dispute period");
        require(market.GRACE_PERIOD() == 10 minutes, "grace period");
    }

    function setUp() public {
        registry = new TopicReputationRegistryV7(address(this), address(0));
        registry.configureTopic(TOPIC, "Technology", true);
        _seedReputation(VOTER_ONE, 1e18);
        _seedReputation(VOTER_TWO, 2e17);

        PredictionMarketDeployerV7 deployer = new PredictionMarketDeployerV7(address(this));
        factory = new PredictionMarketFactoryV7(address(this), address(registry), address(deployer));
        deployer.setFactory(address(factory));
        registry.setFactory(address(factory));
        closeTime = uint64(block.timestamp + 1 hours);
        resolutionTime = uint64(block.timestamp + 2 hours);
        string[] memory names = new string[](2);
        names[0] = "Yes";
        names[1] = "No";
        market = PredictionMarketV7(
            payable(factory.createNativeMarket{value: 1 ether}(
                    "Will weighted voters select Yes?",
                    "Resolved by reputation-weighted commit-reveal voting.",
                    names,
                    closeTime,
                    resolutionTime,
                    ARBITRATOR,
                    TOPIC
                ))
        );
        vm.deal(VOTER_ONE, 1 ether);
        vm.deal(VOTER_TWO, 1 ether);
        vm.prank(VOTER_ONE);
        market.buy{value: 0.1 ether}(0, 0);
        vm.prank(VOTER_TWO);
        market.buy{value: 0.1 ether}(1, 0);
    }

    function testReputationWeightedCommitRevealFinalizesUniqueWinner() public {
        bytes32 saltOne = keccak256("one");
        bytes32 saltTwo = keccak256("two");
        vm.warp(resolutionTime);
        vm.prank(VOTER_ONE);
        market.commitVote(keccak256(abi.encode(address(market), VOTER_ONE, uint256(0), saltOne)));
        vm.prank(VOTER_TWO);
        market.commitVote(keccak256(abi.encode(address(market), VOTER_TWO, uint256(1), saltTwo)));

        vm.warp(resolutionTime + market.COMMIT_PERIOD());
        vm.prank(VOTER_ONE);
        market.revealVote(0, saltOne);
        vm.prank(VOTER_TWO);
        market.revealVote(1, saltTwo);
        assertGt(market.outcomeVoteWeights(0), market.outcomeVoteWeights(1));

        vm.warp(resolutionTime + market.COMMIT_PERIOD() + market.REVEAL_PERIOD());
        market.tallyVotes();
        assertEq(market.proposedOutcome(), 0);
        vm.warp(block.timestamp + market.DISPUTE_PERIOD());
        market.finalizeVoteResult();
        assertEq(uint256(market.status()), uint256(PredictionMarketV7.Status.Resolved));
        assertEq(market.winningOutcome(), 0);
        vm.prank(VOTER_ONE);
        market.claim();
        market.claimCreatorRemainder();
        assertEq(address(market).balance, 0);
    }

    function testCommitRevealRejectsOutsiderAndWrongSalt() public {
        vm.warp(resolutionTime);
        vm.prank(OUTSIDER);
        vm.expectRevert(PredictionMarketV7.IneligibleVoter.selector);
        market.commitVote(bytes32(uint256(1)));

        bytes32 salt = keccak256("secret");
        vm.prank(VOTER_ONE);
        market.commitVote(keccak256(abi.encode(address(market), VOTER_ONE, uint256(0), salt)));
        vm.warp(resolutionTime + market.COMMIT_PERIOD());
        vm.prank(VOTER_ONE);
        vm.expectRevert(PredictionMarketV7.InvalidCommitment.selector);
        market.revealVote(0, keccak256("copied"));
    }

    function testCommitmentIsDomainSeparatedAndMayBeReplaced() public {
        bytes32 firstSalt = keccak256("first");
        bytes32 replacementSalt = keccak256("replacement");
        bytes32 commitment = market.voteCommitment(VOTER_ONE, 0, firstSalt);
        assertEq(uint256(commitment), uint256(keccak256(abi.encode(address(market), VOTER_ONE, 0, firstSalt))));
        require(commitment != market.voteCommitment(VOTER_TWO, 0, firstSalt), "voter domain missing");
        require(commitment != market.voteCommitment(VOTER_ONE, 1, firstSalt), "outcome domain missing");

        vm.warp(resolutionTime - 1);
        vm.prank(VOTER_ONE);
        vm.expectRevert(PredictionMarketV7.VotingUnavailable.selector);
        market.commitVote(commitment);

        vm.warp(resolutionTime);
        vm.prank(VOTER_ONE);
        vm.expectRevert(PredictionMarketV7.InvalidCommitment.selector);
        market.commitVote(bytes32(0));
        vm.prank(VOTER_ONE);
        market.commitVote(commitment);
        bytes32 replacement = market.voteCommitment(VOTER_ONE, 1, replacementSalt);
        vm.prank(VOTER_ONE);
        market.commitVote(replacement);
        assertEq(uint256(market.voteCommitments(VOTER_ONE)), uint256(replacement));

        vm.warp(resolutionTime + market.COMMIT_PERIOD());
        vm.prank(VOTER_ONE);
        vm.expectRevert(PredictionMarketV7.VotingUnavailable.selector);
        market.commitVote(replacement);
        vm.prank(VOTER_ONE);
        market.revealVote(1, replacementSalt);
        vm.prank(VOTER_ONE);
        vm.expectRevert(PredictionMarketV7.AlreadyVoted.selector);
        market.revealVote(1, replacementSalt);
    }

    function testCreatorAndArbitratorCannotVoteDespiteReputationAndExposure() public {
        _seedReputation(address(this), 1e18);
        _seedReputation(ARBITRATOR, 1e18);
        vm.deal(ARBITRATOR, 1 ether);
        market.buy{value: 0.01 ether}(0, 0);
        vm.prank(ARBITRATOR);
        market.buy{value: 0.01 ether}(0, 0);

        vm.warp(resolutionTime);
        vm.expectRevert(PredictionMarketV7.IneligibleVoter.selector);
        market.commitVote(bytes32(uint256(1)));
        vm.prank(ARBITRATOR);
        vm.expectRevert(PredictionMarketV7.IneligibleVoter.selector);
        market.commitVote(bytes32(uint256(2)));
    }

    function testRevealWindowEndsExactlyAtDeadline() public {
        bytes32 salt = keccak256("deadline");
        bytes32 commitment = market.voteCommitment(VOTER_ONE, 0, salt);
        vm.warp(resolutionTime);
        vm.prank(VOTER_ONE);
        market.commitVote(commitment);
        vm.warp(resolutionTime + market.COMMIT_PERIOD() + market.REVEAL_PERIOD());
        vm.prank(VOTER_ONE);
        vm.expectRevert(PredictionMarketV7.VotingUnavailable.selector);
        market.revealVote(0, salt);
    }

    function testTallyAndUndisputedFinalizationUseExactBoundaries() public {
        bytes32 saltOne = keccak256("boundary-one");
        bytes32 saltTwo = keccak256("boundary-two");
        vm.warp(resolutionTime);
        vm.prank(VOTER_ONE);
        market.commitVote(keccak256(abi.encode(address(market), VOTER_ONE, uint256(0), saltOne)));
        vm.prank(VOTER_TWO);
        market.commitVote(keccak256(abi.encode(address(market), VOTER_TWO, uint256(0), saltTwo)));

        vm.warp(resolutionTime + market.COMMIT_PERIOD());
        vm.prank(VOTER_ONE);
        market.revealVote(0, saltOne);
        vm.prank(VOTER_TWO);
        market.revealVote(0, saltTwo);

        uint256 tallyTime = resolutionTime + market.COMMIT_PERIOD() + market.REVEAL_PERIOD();
        vm.warp(tallyTime - 1);
        vm.expectRevert(PredictionMarketV7.VotingUnavailable.selector);
        market.tallyVotes();
        vm.warp(tallyTime);
        market.tallyVotes();

        uint256 finalizeTime = market.voteTalliedAt() + market.DISPUTE_PERIOD();
        vm.warp(finalizeTime - 1);
        vm.expectRevert(PredictionMarketV7.DisputeUnavailable.selector);
        market.finalizeVoteResult();
        vm.warp(finalizeTime);
        market.finalizeVoteResult();
        assertEq(uint256(market.status()), uint256(PredictionMarketV7.Status.Resolved));
    }

    function testRevealedVoteIsCappedAndDisputeRequiresArbitrator() public {
        bytes32 salt = keccak256("cap");
        bytes32 secondSalt = keccak256("second");
        vm.warp(resolutionTime);
        vm.prank(VOTER_ONE);
        market.commitVote(keccak256(abi.encode(address(market), VOTER_ONE, uint256(0), salt)));
        vm.prank(VOTER_TWO);
        market.commitVote(keccak256(abi.encode(address(market), VOTER_TWO, uint256(0), secondSalt)));
        vm.warp(resolutionTime + market.COMMIT_PERIOD());
        vm.prank(VOTER_ONE);
        market.revealVote(0, salt);
        assertEq(market.revealedVoteWeight(VOTER_ONE), 0.024 ether);
        vm.prank(VOTER_TWO);
        market.revealVote(0, secondSalt);

        vm.warp(resolutionTime + market.COMMIT_PERIOD() + market.REVEAL_PERIOD());
        market.tallyVotes();
        vm.prank(VOTER_ONE);
        market.disputeVoteResult();
        vm.prank(VOTER_ONE);
        vm.expectRevert(PredictionMarketV7.NotArbitrator.selector);
        market.resolveDispute(1);
        vm.prank(ARBITRATOR);
        market.resolveDispute(1);
        assertEq(market.winningOutcome(), 1);
    }

    function testDisputeRequiresRevealedVoterAndBlocksUndisputedFinalization() public {
        bytes32 saltOne = keccak256("dispute-one");
        bytes32 saltTwo = keccak256("dispute-two");
        bytes32 commitmentOne = market.voteCommitment(VOTER_ONE, 0, saltOne);
        bytes32 commitmentTwo = market.voteCommitment(VOTER_TWO, 0, saltTwo);
        vm.warp(resolutionTime);
        vm.prank(VOTER_ONE);
        market.commitVote(commitmentOne);
        vm.prank(VOTER_TWO);
        market.commitVote(commitmentTwo);
        vm.warp(resolutionTime + market.COMMIT_PERIOD());
        vm.prank(VOTER_ONE);
        market.revealVote(0, saltOne);
        vm.prank(VOTER_TWO);
        market.revealVote(0, saltTwo);
        vm.warp(resolutionTime + market.COMMIT_PERIOD() + market.REVEAL_PERIOD());
        market.tallyVotes();

        vm.prank(ARBITRATOR);
        vm.expectRevert(PredictionMarketV7.DisputeUnavailable.selector);
        market.resolveDispute(0);
        vm.prank(OUTSIDER);
        vm.expectRevert(PredictionMarketV7.IneligibleVoter.selector);
        market.disputeVoteResult();
        vm.expectRevert(PredictionMarketV7.DisputeUnavailable.selector);
        market.finalizeVoteResult();
        vm.prank(VOTER_TWO);
        market.disputeVoteResult();
        vm.prank(VOTER_ONE);
        vm.expectRevert(PredictionMarketV7.DisputeUnavailable.selector);
        market.disputeVoteResult();
        vm.prank(ARBITRATOR);
        vm.expectRevert(PredictionMarketV7.DisputeUnavailable.selector);
        market.resolveDispute(2);
        vm.prank(ARBITRATOR);
        market.resolveDispute(0);
        vm.prank(ARBITRATOR);
        vm.expectRevert(PredictionMarketV7.VotingUnavailable.selector);
        market.resolveDispute(0);
    }

    function testNoQuorumFallsBackToPermissionlessCancellation() public {
        vm.warp(resolutionTime + market.COMMIT_PERIOD() + market.REVEAL_PERIOD());
        vm.expectRevert(PredictionMarketV7.QuorumNotMet.selector);
        market.tallyVotes();
        vm.expectRevert(PredictionMarketV7.TooEarly.selector);
        market.cancel();
        uint256 cancellationTime = resolutionTime + market.COMMIT_PERIOD() + market.REVEAL_PERIOD()
            + market.DISPUTE_PERIOD() + market.GRACE_PERIOD();
        vm.warp(cancellationTime - 1);
        vm.expectRevert(PredictionMarketV7.TooEarly.selector);
        market.cancel();
        vm.warp(cancellationTime);
        vm.prank(OUTSIDER);
        market.cancel();
        assertEq(uint256(market.status()), uint256(PredictionMarketV7.Status.Cancelled));
    }

    function testRegistryCarriesNestedV4ReputationThroughV5Accessor() public {
        LegacyReputationV7Test legacy = new LegacyReputationV7Test();
        TopicReputationRegistryV7 migrated = new TopicReputationRegistryV7(address(this), address(legacy));
        assertEq(migrated.effectiveScore(VOTER_ONE, TOPIC), 8e17);
        require(migrated.isEstablished(VOTER_ONE, TOPIC), "not established");
        require(migrated.eligibleForVoting(VOTER_ONE, TOPIC), "not eligible");
        (uint256 score, uint256 evidence, uint256 forecasts,) = migrated.reputationOf(VOTER_ONE, TOPIC);
        assertEq(score, 8e17);
        assertEq(evidence, 5e18);
        assertEq(forecasts, 5);
    }

    function testFirstV7ObservationBuildsOnNestedLegacyCredentials() public {
        LegacyReputationV7Test legacy = new LegacyReputationV7Test();
        TopicReputationRegistryV7 migrated = new TopicReputationRegistryV7(address(this), address(legacy));
        migrated.configureTopic(TOPIC, "Technology", true);
        migrated.setFactory(address(this));
        migrated.registerMarket(address(this), TOPIC);
        migrated.recordObservation(VOTER_ONE, 1e18, 1e18);

        (uint256 score, uint256 evidence, uint256 forecasts,) = migrated.reputationOf(VOTER_ONE, TOPIC);
        assertEq(score, 833333333333333333);
        assertEq(evidence, 6e18);
        assertEq(forecasts, 6);
    }

    function testRegistryRejectsInvalidLegacySources() public {
        vm.expectRevert(TopicReputationRegistryV7.InvalidInput.selector);
        new TopicReputationRegistryV7(address(this), OUTSIDER);
        IncompatibleLegacyV7Test incompatible = new IncompatibleLegacyV7Test();
        vm.expectRevert(TopicReputationRegistryV7.InvalidInput.selector);
        new TopicReputationRegistryV7(address(this), address(incompatible));
    }

    function testVotingUsesFrozenExposureScoresAfterReputationChanges() public {
        registry.setFactory(address(this));
        address source = address(0x5151);
        registry.registerMarket(source, TOPIC);
        vm.prank(source);
        registry.recordObservation(VOTER_TWO, 1e18, 1_000e18);
        registry.setFactory(address(factory));

        bytes32 firstSalt = keccak256("frozen-one");
        bytes32 secondSalt = keccak256("frozen-two");
        vm.warp(resolutionTime);
        vm.prank(VOTER_ONE);
        market.commitVote(keccak256(abi.encode(address(market), VOTER_ONE, uint256(0), firstSalt)));
        vm.prank(VOTER_TWO);
        market.commitVote(keccak256(abi.encode(address(market), VOTER_TWO, uint256(0), secondSalt)));
        vm.warp(resolutionTime + market.COMMIT_PERIOD());
        vm.prank(VOTER_ONE);
        market.revealVote(0, firstSalt);
        vm.prank(VOTER_TWO);
        market.revealVote(0, secondSalt);

        assertEq(market.revealedVoteWeight(VOTER_ONE), 0.024 ether);
        assertEq(market.revealedVoteWeight(VOTER_TWO), 0.02 ether);
        vm.warp(resolutionTime + market.COMMIT_PERIOD() + market.REVEAL_PERIOD());
        market.tallyVotes();
        assertEq(market.proposedOutcome(), 0);
    }

    function testTokenCancellationRetainsV4PullSettlement() public {
        KronosightTestSGD token = new KronosightTestSGD(address(this));
        factory.setTokenSupported(address(token), true);
        token.approve(address(factory), 100e6);
        string[] memory names = new string[](2);
        names[0] = "Up";
        names[1] = "Down";
        PredictionMarketV7 tokenMarket = PredictionMarketV7(
            factory.createTokenMarket(
                "Will token voting preserve refunds?",
                "Cancelled V7 token markets refund current holders.",
                names,
                uint64(block.timestamp + 1 hours),
                uint64(block.timestamp + 2 hours),
                ARBITRATOR,
                TOPIC,
                address(token),
                100e6
            )
        );
        token.transfer(VOTER_ONE, 10e6);
        token.transfer(VOTER_TWO, 10e6);
        vm.prank(VOTER_ONE);
        token.approve(address(tokenMarket), 10e6);
        vm.prank(VOTER_ONE);
        tokenMarket.buyToken(0, 10e6, 0);
        vm.prank(VOTER_TWO);
        token.approve(address(tokenMarket), 10e6);
        vm.prank(VOTER_TWO);
        tokenMarket.buyToken(1, 10e6, 0);

        vm.warp(tokenMarket.cancellationEligibleAt());
        tokenMarket.cancel();
        vm.prank(VOTER_ONE);
        tokenMarket.claim();
        vm.prank(VOTER_TWO);
        tokenMarket.claim();
        tokenMarket.claimCreatorRemainder();
        assertEq(token.balanceOf(address(tokenMarket)), 0);
    }

    function _seedReputation(address account, uint256 score) private {
        registry.setFactory(address(this));
        for (uint256 i; i < registry.ESTABLISHED_FORECASTS(); ++i) {
            address source = address(uint160(0x1000 + i + uint160(account)));
            registry.registerMarket(source, TOPIC);
            vm.prank(source);
            registry.recordObservation(account, score, 1e18);
        }
    }

    function assertEq(uint256 left, uint256 right) private pure {
        require(left == right, "not equal");
    }

    function assertGt(uint256 left, uint256 right) private pure {
        require(left > right, "not greater");
    }
}
