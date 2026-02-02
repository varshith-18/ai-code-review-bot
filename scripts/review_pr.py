from __future__ import annotations
import argparse
import os
import sys, pathlib
sys.path.append(str(pathlib.Path(__file__).resolve().parents[1] / "src"))
from bot.github_client import get_pr_context, fetch_diff_and_files, post_review_comment
from bot.analyzer import analyze_diff


def main():
    parser = argparse.ArgumentParser(description="AI Code Review Bot - Review a PR and post a comment")
    parser.add_argument("--repo", help="owner/name (optional, inferred from env)")
    parser.add_argument("--pr", type=int, help="PR number (optional, inferred from event)")
    args = parser.parse_args()

    token = os.getenv("GITHUB_TOKEN") or os.getenv("GH_TOKEN")
    if not token:
        raise SystemExit("Missing GITHUB_TOKEN/GH_TOKEN in environment")

    if args.repo and args.pr:
        repo_full_name = args.repo
        pr_number = args.pr
    else:
        repo_full_name, pr_number, _ = get_pr_context()

    diff_text, files = fetch_diff_and_files(repo_full_name, pr_number, token)
    body = analyze_diff(repo_full_name, pr_number, diff_text, files)
    post_review_comment(repo_full_name, pr_number, body, token)
    print("Review posted.")


if __name__ == "__main__":
    main()
