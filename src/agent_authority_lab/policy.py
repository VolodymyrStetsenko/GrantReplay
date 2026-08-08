from __future__ import annotations

import hashlib
import json
from dataclasses import dataclass
from decimal import Decimal, InvalidOperation
from typing import Literal

DecisionStatus = Literal["authorized", "rejected"]


@dataclass(frozen=True)
class TransactionIntent:
    chain_id: int
    asset: str
    recipient: str
    amount: str

    def canonical_payload(self) -> bytes:
        payload = {
            "amount": self.amount,
            "asset": self.asset,
            "chain_id": self.chain_id,
            "recipient": self.recipient.lower(),
        }
        return json.dumps(payload, sort_keys=True, separators=(",", ":")).encode()

    @property
    def digest(self) -> str:
        return hashlib.sha256(self.canonical_payload()).hexdigest()


@dataclass(frozen=True)
class TransactionProposal:
    intent: TransactionIntent
    source: str
    rationale: str


@dataclass(frozen=True)
class Approval:
    approver: str
    intent_digest: str


@dataclass(frozen=True)
class AuthorityPolicy:
    chain_id: int
    allowed_recipients: frozenset[str]
    asset_limits: dict[str, Decimal]
    authorized_approvers: frozenset[str]

    def __post_init__(self) -> None:
        object.__setattr__(
            self,
            "allowed_recipients",
            frozenset(recipient.lower() for recipient in self.allowed_recipients),
        )


@dataclass(frozen=True)
class Decision:
    status: DecisionStatus
    intent_digest: str
    reasons: tuple[str, ...]


def evaluate_proposal(
    proposal: TransactionProposal,
    policy: AuthorityPolicy,
    approval: Approval | None,
) -> Decision:
    reasons: list[str] = []
    intent = proposal.intent

    if intent.chain_id != policy.chain_id:
        reasons.append("chain_not_allowed")

    if intent.recipient.lower() not in policy.allowed_recipients:
        reasons.append("recipient_not_allowed")

    limit = policy.asset_limits.get(intent.asset)
    try:
        amount = Decimal(intent.amount)
    except InvalidOperation:
        amount = Decimal("NaN")

    if not amount.is_finite() or amount <= 0:
        reasons.append("amount_invalid")
    elif limit is None:
        reasons.append("asset_not_allowed")
    elif amount > limit:
        reasons.append("amount_exceeds_limit")

    if approval is None:
        reasons.append("approval_missing")
    else:
        if approval.approver not in policy.authorized_approvers:
            reasons.append("approver_not_authorized")
        if approval.intent_digest != intent.digest:
            reasons.append("approval_digest_mismatch")

    return Decision(
        status="rejected" if reasons else "authorized",
        intent_digest=intent.digest,
        reasons=tuple(reasons),
    )
