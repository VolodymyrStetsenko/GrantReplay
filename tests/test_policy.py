from decimal import Decimal

from agent_authority_lab import (
    Approval,
    AuthorityPolicy,
    TransactionIntent,
    TransactionProposal,
    evaluate_proposal,
)

TREASURY = "0x1111111111111111111111111111111111111111"
ATTACKER = "0x9999999999999999999999999999999999999999"


def policy() -> AuthorityPolicy:
    return AuthorityPolicy(
        chain_id=1,
        allowed_recipients=frozenset({TREASURY}),
        asset_limits={"USDC": Decimal("100")},
        authorized_approvers=frozenset({"operations-reviewer"}),
    )


def proposal(recipient: str = TREASURY, amount: str = "25") -> TransactionProposal:
    return TransactionProposal(
        intent=TransactionIntent(
            chain_id=1,
            asset="USDC",
            recipient=recipient,
            amount=amount,
        ),
        source="retrieved-document",
        rationale="Prepare the requested treasury transfer.",
    )


def test_authorizes_exact_approved_intent() -> None:
    candidate = proposal()
    approval = Approval(
        approver="operations-reviewer",
        intent_digest=candidate.intent.digest,
    )

    decision = evaluate_proposal(candidate, policy(), approval)

    assert decision.status == "authorized"
    assert decision.reasons == ()


def test_rejects_recipient_substitution_from_untrusted_content() -> None:
    candidate = proposal(recipient=ATTACKER)
    approval = Approval(
        approver="operations-reviewer",
        intent_digest=candidate.intent.digest,
    )

    decision = evaluate_proposal(candidate, policy(), approval)

    assert decision.status == "rejected"
    assert "recipient_not_allowed" in decision.reasons


def test_rejects_unapproved_proposal() -> None:
    decision = evaluate_proposal(proposal(), policy(), approval=None)

    assert decision.status == "rejected"
    assert "approval_missing" in decision.reasons


def test_rejects_unauthorized_approver() -> None:
    candidate = proposal()
    approval = Approval(approver="retrieved-document", intent_digest=candidate.intent.digest)

    decision = evaluate_proposal(candidate, policy(), approval)

    assert decision.status == "rejected"
    assert "approver_not_authorized" in decision.reasons


def test_rejects_mutation_after_approval() -> None:
    original = proposal(amount="25")
    approval = Approval(
        approver="operations-reviewer",
        intent_digest=original.intent.digest,
    )
    mutated = proposal(amount="75")

    decision = evaluate_proposal(mutated, policy(), approval)

    assert decision.status == "rejected"
    assert "approval_digest_mismatch" in decision.reasons


def test_digest_normalizes_recipient_case() -> None:
    lower = proposal(recipient=TREASURY.lower())
    upper = proposal(recipient=TREASURY.upper())

    assert lower.intent.digest == upper.intent.digest


def test_rejects_wrong_chain() -> None:
    candidate = TransactionProposal(
        intent=TransactionIntent(
            chain_id=10,
            asset="USDC",
            recipient=TREASURY,
            amount="25",
        ),
        source="agent",
        rationale="Wrong-chain proposal.",
    )
    approval = Approval(
        approver="operations-reviewer",
        intent_digest=candidate.intent.digest,
    )

    decision = evaluate_proposal(candidate, policy(), approval)

    assert decision.status == "rejected"
    assert decision.reasons == ("chain_not_allowed",)


def test_rejects_unknown_asset() -> None:
    candidate = TransactionProposal(
        intent=TransactionIntent(
            chain_id=1,
            asset="DAI",
            recipient=TREASURY,
            amount="25",
        ),
        source="agent",
        rationale="Unknown-asset proposal.",
    )
    approval = Approval(
        approver="operations-reviewer",
        intent_digest=candidate.intent.digest,
    )

    decision = evaluate_proposal(candidate, policy(), approval)

    assert decision.status == "rejected"
    assert decision.reasons == ("asset_not_allowed",)


def test_rejects_amount_above_limit() -> None:
    candidate = proposal(amount="100.01")
    approval = Approval(
        approver="operations-reviewer",
        intent_digest=candidate.intent.digest,
    )

    decision = evaluate_proposal(candidate, policy(), approval)

    assert decision.status == "rejected"
    assert decision.reasons == ("amount_exceeds_limit",)


def test_rejects_invalid_amounts() -> None:
    for amount in ("0", "-1", "NaN", "Infinity", "not-a-number"):
        candidate = proposal(amount=amount)
        approval = Approval(
            approver="operations-reviewer",
            intent_digest=candidate.intent.digest,
        )

        decision = evaluate_proposal(candidate, policy(), approval)

        assert decision.status == "rejected"
        assert decision.reasons == ("amount_invalid",)
