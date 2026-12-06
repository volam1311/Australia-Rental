#!/usr/bin/env python3
"""Refuse a task branch whose diff leaves its allowlist or touches frozen files.

Usage:
  governance/check-task.sh <task-id> [integration-branch]

A trailing /* in an allowlist entry covers every file under that directory.
Forbidden paths fail even when an allowlist names them. .env.example is not
an env file; .env, .env.local, and any other .env.* name are.
"""

from __future__ import annotations

import json
import subprocess
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
OWNERSHIP_PATH = Path(__file__).resolve().parent / "ownership.json"


def git(*args: str, cwd: Path | None = None) -> subprocess.CompletedProcess[str]:
    return subprocess.run(
        ["git", *args],
        cwd=cwd or ROOT,
        text=True,
        capture_output=True,
    )


def fail(message: str, code: int = 1) -> None:
    print(f"check-task: {message}", file=sys.stderr)
    sys.exit(code)


def load_ownership() -> dict:
    try:
        return json.loads(OWNERSHIP_PATH.read_text())
    except (OSError, json.JSONDecodeError) as error:
        fail(f"could not read {OWNERSHIP_PATH.name}: {error}")


def normalise_task_id(raw: str, tasks: dict) -> str:
    task_id = raw.strip()
    if task_id in tasks:
        return task_id
    upper = task_id.upper()
    if upper in tasks:
        return upper
    known = ", ".join(tasks)
    fail(f"unknown task {raw!r}. Known tasks: {known}")


def is_env_file(path: str) -> bool:
    name = Path(path).name
    if name == ".env.example":
        return False
    return name == ".env" or name.startswith(".env.")


def forbidden_reason(path: str, forbidden: dict) -> str | None:
    if path in forbidden.get("paths", []):
        return "frozen path"
    name = Path(path).name
    if name in forbidden.get("basenames", []):
        return f"frozen filename {name}"
    for extension in forbidden.get("extensions", []):
        if name.endswith(extension):
            return f"frozen extension {extension}"
    if is_env_file(path):
        return "env file"
    return None


def is_allowed(path: str, patterns: list[str]) -> bool:
    for pattern in patterns:
        if pattern.endswith("/*"):
            root = pattern[:-2].rstrip("/")
            if path == root or path.startswith(root + "/"):
                return True
        elif path == pattern:
            return True
    return False


def require_ref(ref: str, label: str) -> None:
    result = git("rev-parse", "--verify", "--quiet", ref)
    if result.returncode != 0:
        fail(f"{label} {ref!r} does not exist")


def changed_paths(base: str, branch: str) -> list[str]:
    result = git("diff", "--name-status", "--find-renames", f"{base}...{branch}")
    if result.returncode != 0:
        detail = (result.stderr or result.stdout).strip()
        fail(f"git diff failed: {detail}")
    paths: list[str] = []
    for line in result.stdout.splitlines():
        if not line.strip():
            continue
        parts = line.split("\t")
        paths.extend(parts[1:])
    return paths


def dirty_worktree(branch: str) -> tuple[str, str] | None:
    result = git("worktree", "list", "--porcelain")
    if result.returncode != 0:
        detail = (result.stderr or "").strip()
        fail(f"git worktree list failed: {detail}")
    current_path = ""
    current_branch = ""
    blocks: list[tuple[str, str]] = []
    for line in result.stdout.splitlines() + [""]:
        if line.startswith("worktree "):
            current_path = line[len("worktree ") :]
            current_branch = ""
        elif line.startswith("branch "):
            current_branch = line[len("branch ") :]
        elif line == "":
            if current_path:
                blocks.append((current_path, current_branch))
            current_path = ""
            current_branch = ""
    wanted = f"refs/heads/{branch}"
    for path, ref in blocks:
        if ref != wanted:
            continue
        status = git("status", "--porcelain", cwd=Path(path))
        if status.returncode != 0:
            detail = (status.stderr or "").strip()
            fail(f"git status failed in {path}: {detail}")
        if status.stdout.strip():
            return path, status.stdout.strip()
    return None


def main() -> None:
    if len(sys.argv) not in (2, 3) or sys.argv[1] in {"-h", "--help"}:
        fail(
            "usage: governance/check-task.sh <task-id> [integration-branch]",
            2,
        )
    ownership = load_ownership()
    tasks = ownership["tasks"]
    task_id = normalise_task_id(sys.argv[1], tasks)
    task = tasks[task_id]
    base = sys.argv[2] if len(sys.argv) == 3 else ownership["integrationBranch"]
    branch = task["branch"]

    inside = git("rev-parse", "--is-inside-work-tree")
    if inside.returncode != 0 or inside.stdout.strip() != "true":
        fail("run this from the Aussie Rentals repository")

    require_ref(base, "integration branch")
    require_ref(branch, "task branch")

    dirty = dirty_worktree(branch)
    if dirty is not None:
        path, status = dirty
        fail(
            f"{branch} has uncommitted changes in {path}. Commit them before merging.\n{status}"
        )

    paths = changed_paths(base, branch)
    if not paths:
        fail(
            f"no changes on {branch} relative to {base}. "
            "Commit the task first. If it is already merged, skip this check."
        )

    violations: list[str] = []
    for path in paths:
        reason = forbidden_reason(path, ownership.get("forbidden", {}))
        if reason is not None:
            violations.append(f"  {path}  ({reason})")
            continue
        if not is_allowed(path, task["allowed"]):
            violations.append(f"  {path}  (outside allowlist)")

    if violations:
        print(
            f"check-task: {task_id} failed ({base}...{branch})",
            file=sys.stderr,
        )
        print("\n".join(violations), file=sys.stderr)
        sys.exit(1)

    print(f"check-task: {task_id} ok ({len(paths)} file(s), {base}...{branch})")


if __name__ == "__main__":
    main()
