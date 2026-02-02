from __future__ import annotations
import os
from typing import List, Dict, Optional

from .providers.openai_provider import OpenAIProvider
from .providers.anthropic_provider import AnthropicProvider

SYSTEM_PROMPT = (
    "You are a seasoned code reviewer. Review the diff and produce actionable, concise feedback.\n"
    "- Point out correctness issues, security concerns, and obvious bugs.\n"
    "- Highlight unclear names, missing tests, or dead code.\n"
    "- Keep tone helpful and professional.\n"
    "- If minor nits, batch them.\n"
    "- When relevant, show a short code suggestion using a fenced code block.\n"
)

USER_TEMPLATE = (
    "Repository: {repo}\n"
    "PR #{pr_number}\n\n"
    "Changed files:\n{files}\n\n"
    "Unified diff (truncated to {diff_len} chars):\n\n{diff}\n"
)


def _choose_provider() -> Optional[object]:
    provider = (os.getenv("AI_PROVIDER") or "openai").lower()
    if provider == "anthropic" and os.getenv("ANTHROPIC_API_KEY"):
        return AnthropicProvider()
    if os.getenv("OPENAI_API_KEY"):
        return OpenAIProvider()
    return None


def analyze_diff(repo: str, pr_number: int, diff_text: str, changed_files: List[str]) -> str:
    """Return a markdown review body. Falls back to heuristics when no LLM key is set."""
    files_md = "\n".join(f"- {f}" for f in changed_files[:100])
    payload = USER_TEMPLATE.format(
        repo=repo,
        pr_number=pr_number,
        files=files_md or "(no files listed)",
        diff=(diff_text[:30000] + ("\n... [truncated]" if len(diff_text) > 30000 else "")),
        diff_len=min(len(diff_text), 30000),
    )

    # Try LLM first
    provider = _choose_provider()
    if provider is not None:
        try:
            return provider.chat(SYSTEM_PROMPT, payload)
        except Exception as e:
            # graceful fallback to heuristic
            pass

    # Heuristic fallback
    hints: List[str] = []
    if "print(" in diff_text and "logging" not in diff_text:
        hints.append("Consider replacing debug prints with a structured logger.")
    if "except Exception" in diff_text:
        hints.append("Catching broad Exception; consider narrower exceptions.")
    if "eval(" in diff_text:
        hints.append("Avoid eval for security reasons; look for safer alternatives.")
    if any(k in diff_text for k in ["TODO", "FIXME"]):
        hints.append("Found TODO/FIXME notes; consider addressing or creating issues.")
    if ".ipynb" in "\n".join(changed_files):
        hints.append("Notebooks in PRs can be noisy; ensure outputs are cleared.")

    if not hints:
        hints.append("Looks good overall. Consider adding/confirming tests for the main changes.")

    md = ["## Automated Review (heuristic)", "", *[f"- {h}" for h in hints]]
    return "\n".join(md)
