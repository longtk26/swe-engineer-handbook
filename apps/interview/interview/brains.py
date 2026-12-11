"""Runs the interviewer through a logged-in CLI, so no API key is needed: Claude Code (claude) or agy.

Each call is one headless turn (`-p`). A conversation continues by passing back the session id the
previous turn returned (claude --resume, agy -r).
"""

import json
import re
import shutil
import subprocess
from dataclasses import dataclass
from pathlib import Path

BRAINS = ("claude", "agy")
# agy reads the prompt from stdin as one stream-json message: an argument would be capped at 128 KiB by Linux,
# and the job plan (posting + the handbook's index and roadmap) outgrows that.
# Outside drafting, agy may not run shell commands: research uses its web tools only, and a page it reads can't
# talk it into running anything.
AGY_NO_SHELL_SETTINGS = json.dumps({"permissions": {"deny": ["command(*)"]}})
# Headless agy can't ask before running a shell command: one it isn't sure about (a pipe such as
# `find … | sort`, or `grep … || true; echo`) is denied and the turn ends with an empty reply. When drafting,
# allow these read-only ones, and resume the conversation a few times when it still trips over one.
AGY_ALLOWED = ("ls", "find", "cat", "head", "tail", "wc", "grep", "sort", "uniq")
AGY_EDIT_SETTINGS = json.dumps({"permissions": {"allow": [f"command({c})" for c in AGY_ALLOWED]}})
AGY_DENIED_RETRIES = 3
AGY_DENIED_NUDGE = (
    "Your last shell command was denied, so your turn stopped. Here a command runs only when it is one plain "
    f"{', '.join(AGY_ALLOWED)} call: no pipes, ;, &&, ||, redirects, echo or true. Prefer your file tools for "
    "reading and searching. Carry on from where you stopped without redoing finished work, then give the final reply "
    "the task asked for."
)


class BrainError(RuntimeError):
    pass


class Denied(BrainError):
    """agy stopped at a tool headless mode can't approve; session is the conversation to resume."""

    def __init__(self, message: str, session: str | None):
        super().__init__(message)
        self.session = session


@dataclass
class Reply:
    text: str
    data: dict | None
    session: str | None


def available() -> list[str]:
    return [b for b in BRAINS if shutil.which(b)]


def parse_json(text: str) -> dict | None:
    """The first JSON object in a reply, also when it's wrapped in a code fence or prose."""
    text = text.strip()
    candidates = [text]
    fence = re.search(r"```(?:json)?\s*(\{.*?\})\s*```", text, re.DOTALL)
    if fence:
        candidates.append(fence.group(1))
    if "{" in text:
        candidates.append(text[text.index("{") : text.rindex("}") + 1])
    for c in candidates:
        try:
            value = json.loads(c)
        except (json.JSONDecodeError, ValueError):
            continue
        if isinstance(value, dict):
            return value
    return None


def ask(
    brain: str,
    prompt: str,
    *,
    cwd: Path,
    model: str = "",
    system: str | None = None,
    session: str | None = None,
    schema: dict | None = None,
    tools: str = "none",
    timeout: int = 300,
    _denied_retries: int = AGY_DENIED_RETRIES,
) -> Reply:
    """One turn. tools: "none" (a plain conversation), "web" (may fetch and search the web), or "edit" (may
    read and write files in cwd, and use the web; used only to draft handbook pages)."""
    cwd.mkdir(parents=True, exist_ok=True)
    if brain == "claude":
        cmd, stdin = _claude_cmd(model, system, session, schema, tools), prompt
    elif brain == "agy":
        cmd, stdin = _agy_cmd(model, session, schema, tools), _agy_input(prompt, system, session)
    else:
        raise BrainError(f"unknown brain {brain!r}: use one of {', '.join(BRAINS)}")
    if not shutil.which(cmd[0]):
        raise BrainError(f"{cmd[0]} is not installed or not on PATH")
    try:
        proc = subprocess.run(cmd, input=stdin, capture_output=True, text=True, cwd=cwd, timeout=timeout, check=False)
    except subprocess.TimeoutExpired as e:
        raise BrainError(f"{brain} did not answer within {timeout} s") from e
    try:
        text, session_id = (_claude_result if brain == "claude" else _agy_result)(proc)
    except Denied as e:
        # While drafting, a denied command shouldn't throw away the work done so far: resume the same
        # conversation and tell agy which commands it may run.
        if tools != "edit" or not e.session or _denied_retries <= 0:
            raise
        return ask(
            brain,
            AGY_DENIED_NUDGE,
            cwd=cwd,
            model=model,
            session=e.session,
            schema=schema,
            tools=tools,
            timeout=timeout,
            _denied_retries=_denied_retries - 1,
        )
    data = None
    if schema is not None:
        data = parse_json(text) if not isinstance(text, dict) else text
        if data is None:
            got = str(text).strip()[:300] or f"an empty reply. {proc.stderr.strip()[:300]}"
            raise BrainError(f"{brain} did not return JSON: {got}")
    return Reply(text=text if isinstance(text, str) else json.dumps(text), data=data, session=session_id)


def _claude_cmd(model, system, session, schema, tools) -> list[str]:
    cmd = ["claude", "-p", "--output-format", "json"]
    if tools == "edit":
        # Runs in the repository: the handbook's CLAUDE.md loads, edits are accepted, nothing else runs.
        names = ["Read", "Write", "Edit", "Glob", "Grep", "WebFetch", "WebSearch"]
        cmd += ["--tools", *names, "--allowedTools", *names, "--permission-mode", "acceptEdits"]
    elif tools == "web":
        names = ["WebFetch", "WebSearch"]
        cmd += ["--tools", *names, "--allowedTools", *names, "--setting-sources", ""]
    else:
        # A plain conversation: no tools, no user settings, hooks or plugins.
        cmd += ["--tools", "", "--setting-sources", ""]
    if system:
        cmd += ["--append-system-prompt", system]
    if session:
        cmd += ["--resume", session]
    if schema:
        cmd += ["--json-schema", json.dumps(schema)]
    if model:
        cmd += ["--model", model]
    return cmd


def _claude_result(proc: subprocess.CompletedProcess) -> tuple[str | dict, str | None]:
    try:
        d = json.loads(proc.stdout)
    except json.JSONDecodeError as e:
        raise BrainError(f"claude failed: {(proc.stderr or proc.stdout).strip()[:500]}") from e
    if d.get("is_error"):
        raise BrainError(f"claude error: {str(d.get('result'))[:500]}")
    return d.get("structured_output") or d.get("result") or "", d.get("session_id")


def _agy_input(prompt: str, system: str | None, session: str | None) -> str:
    if system and not session:
        # agy has no system-prompt flag: the first turn carries the instructions, and the
        # conversation keeps them for the following turns.
        prompt = f"{system}\n\n---\n\n{prompt}"
    return json.dumps({"event": "user", "message": {"content": prompt}}) + "\n"


def _agy_cmd(model, session, schema, tools) -> list[str]:
    # -p= with --input-format stream-json: the prompt is the one message on stdin
    cmd = ["agy", "--input-format", "stream-json", "--output-format", "stream-json", "-p="]
    if tools == "edit":
        cmd += ["--mode", "accept-edits", "--settings", AGY_EDIT_SETTINGS]
    else:
        cmd += ["--settings", AGY_NO_SHELL_SETTINGS]
    if session:
        cmd += ["-r", session]
    if schema:
        cmd += ["--json-schema", json.dumps(schema)]
    if model:
        cmd += ["--model", model]
    return cmd


def _agy_result(proc: subprocess.CompletedProcess) -> tuple[str | dict, str | None]:
    d = None
    for line in proc.stdout.splitlines():  # step updates, then the result event last
        try:
            event = json.loads(line)
        except json.JSONDecodeError:
            continue
        if isinstance(event, dict) and event.get("event") == "result":
            d = event.get("result") or {}
    if d is None:
        raise BrainError(f"agy failed: {(proc.stderr or proc.stdout).strip()[-500:]}")
    if d.get("status") != "SUCCESS":
        raise BrainError(f"agy error: {d.get('error') or d.get('response') or 'unknown'}"[:500])
    if not (d.get("response") or "").strip() and d.get("denied_actions"):
        # It stopped at a tool it wasn't allowed to use; its explanation is on stderr.
        denied = ", ".join(a.get("display_name") or a.get("action", "?") for a in d["denied_actions"])
        raise Denied(
            f"agy stopped: it needed a tool headless mode can't approve ({denied}). {proc.stderr.strip()}"[:500],
            d.get("conversation_id") or None,
        )
    return d.get("structured_output") or d.get("response") or "", d.get("conversation_id") or None
