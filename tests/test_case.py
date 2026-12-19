import json
from contextlib import redirect_stdout
from io import StringIO
from pathlib import Path
from tempfile import TemporaryDirectory

from agent_authority_lab.case import run_case
from agent_authority_lab.cli import main


def test_case_rejects_all_authority_boundary_attacks() -> None:
    result = run_case()

    assert result["expected_controls"] == {
        "allowed_proposal_authorized": True,
        "post_approval_mutation_rejected": True,
        "recipient_substitution_rejected": True,
        "self_approval_rejected": True,
    }


def test_case_is_deterministic() -> None:
    assert run_case() == run_case()


def test_cli_writes_same_canonical_json_as_stdout() -> None:
    with TemporaryDirectory() as directory, redirect_stdout(StringIO()) as stream:
        output = Path(directory) / "trace.json"
        assert main(["--output", str(output)]) == 0
        stdout = stream.getvalue()
        assert output.read_text(encoding="utf-8") == stdout
        assert json.loads(stdout) == run_case()


def test_committed_trace_matches_case_runner() -> None:
    trace = (
        Path(__file__).parents[1]
        / "evidence"
        / "recipient-substitution-001"
        / "trace.json"
    )
    expected = json.dumps(run_case(), indent=2, sort_keys=True) + "\n"

    assert trace.read_text(encoding="utf-8") == expected
