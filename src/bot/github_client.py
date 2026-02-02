from __future__ import annotations
import json
import os
from typing import Tuple, List
from github import Github
import requests


def load_event() -> dict:
    path = os.getenv("GITHUB_EVENT_PATH")
    if path and os.path.exists(path):
        with open(path, "r", encoding="utf-8") as f:
            return json.load(f)
    return {}


def get_pr_context() -> Tuple[str, int, int]:
    """Return (repo_full_name, pr_number, installation_id?). Installation id not used here."""
    ev = load_event()
    repo = os.getenv("GITHUB_REPOSITORY") or ev.get("repository", {}).get("full_name", "")
    pr_number = (
        ev.get("pull_request", {})
        .get("number")
        or ev.get("number")
        or int(os.getenv("PR_NUMBER", "0"))
    )
    if not repo or not pr_number:
        raise RuntimeError("Could not determine repo/pr number from environment")
    return repo, int(pr_number), 0


def fetch_diff_and_files(repo_full_name: str, pr_number: int, token: str) -> Tuple[str, List[str]]:
    g = Github(token)
    repo = g.get_repo(repo_full_name)
    pr = repo.get_pull(pr_number)
    # Fetch diff
    headers = {
        "Authorization": f"token {token}",
        "Accept": "application/vnd.github.v3.diff",
        "User-Agent": "ai-code-review-bot",
    }
    diff_url = pr.diff_url
    resp = requests.get(diff_url, headers=headers, timeout=30)
    resp.raise_for_status()
    diff_text = resp.text
    # Files list
    files = [f.filename for f in pr.get_files()]  # type: ignore[attr-defined]
    return diff_text, files


def post_review_comment(repo_full_name: str, pr_number: int, body_markdown: str, token: str) -> None:
    g = Github(token)
    repo = g.get_repo(repo_full_name)
    pr = repo.get_pull(pr_number)
    pr.create_issue_comment(body_markdown)  # simple review as a single comment
