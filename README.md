# AI Code Review Bot

A GitHub bot that auto-reviews Pull Requests using GPT (OpenAI) or Claude (Anthropic).

- Backend: Python (FastAPI)
- AI: GPT-4 / Claude
- Integration: GitHub API + GitHub Actions
- CI/CD: GitHub Actions

## Two ways to use

1. GitHub Action (recommended): runs on every PR and posts a review comment.
2. FastAPI service: optional HTTP service with simple endpoints (health + on-demand review).

## Quick start: GitHub Action in this repo

Secrets you need in your repository settings:

- `GITHUB_TOKEN` (provided automatically in Actions; ensure permissions for contents: read, pull-requests: write)
- One of these LLM keys:
  - `OPENAI_API_KEY` (for GPT-4/4o/3.5)
  - or `ANTHROPIC_API_KEY` (for Claude)
- Optional: `AI_PROVIDER` with values `openai` (default) or `anthropic`.

Workflow triggers on pull_request and runs the bot.

## Folder layout

```
ai-code-review-bot/
  .github/workflows/ai-code-review.yml   # GH Action workflow
  scripts/review_pr.py                    # Entry point for Action
  src/bot/
    analyzer.py                           # Diff analysis + prompts
    github_client.py                      # PR fetch + review post
    providers/
      openai_provider.py                  # OpenAI Chat API wrapper
      anthropic_provider.py               # Anthropic Claude wrapper
  server/
    main.py                               # FastAPI app (optional)
  requirements.txt                        # Dependencies
```

## Local dev

```
# Windows PowerShell
python -m venv .venv
. .\.venv\Scripts\Activate.ps1
pip install -r requirements.txt
$env:OPENAI_API_KEY = "sk-..."   # or ANTHROPIC_API_KEY
$env:GITHUB_TOKEN = "ghp_..."    # classic or fine-grained with PR write
python scripts/review_pr.py --repo owner/name --pr 123
```

To run the service locally:

```
uvicorn server.main:app --reload --port 8080
```

## Permissions

Ensure the workflow has permissions to read contents and write PR reviews.
Add this to the workflow if needed:

```
permissions:
  contents: read
  pull-requests: write
```

## Notes

- If neither OpenAI nor Anthropic keys are present, the bot falls back to a heuristic review (linty hints) so the workflow still succeeds.
- You can set `$env:RAG_FAST = "1"` in other projects; it’s not used here.
