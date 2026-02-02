from __future__ import annotations
import os
import sys
import pathlib
import logging
from typing import Optional

from fastapi import FastAPI, HTTPException, Query
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel
from starlette.middleware.base import BaseHTTPMiddleware

logger = logging.getLogger(__name__)

# Make src importable when running with `uvicorn server.main:app`
sys.path.append(str(pathlib.Path(__file__).resolve().parents[1] / "src"))
from bot.github_client import fetch_diff_and_files, post_review_comment  # type: ignore
from bot.analyzer import analyze_diff  # type: ignore

app = FastAPI(title="AI Code Review Bot")

# Enable CORS for local frontend dev (Vite) and any other localhost origins
app.add_middleware(
    CORSMiddleware,
    allow_origins=[
        "http://localhost:5173",
        "http://127.0.0.1:5173",
        "http://localhost:5174",
        "http://127.0.0.1:5174",
        "http://localhost:5175",
        "http://127.0.0.1:5175",
    ],
    # Also allow any origin (useful when Vite is opened via LAN IP)
    allow_origin_regex=r".*",
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


# Private Network Access helper middleware
# Chrome (and other browsers) require the server to respond to preflight
# requests with the header `Access-Control-Allow-Private-Network: true`
# when the browser sends `Access-Control-Request-Private-Network: true`.
# Without this, requests from a public context to a private/local backend
# may be blocked by the browser as an insecure private network request.
class PrivateNetworkMiddleware(BaseHTTPMiddleware):
    async def dispatch(self, request, call_next):
        # Let the request be handled by the rest of the app (including CORS middleware)
        response = await call_next(request)
        # If the browser asked for private-network access in the preflight, allow it
        if request.headers.get("Access-Control-Request-Private-Network", "").lower() == "true":
            response.headers["Access-Control-Allow-Private-Network"] = "true"
        return response

# Register after CORS so we can amend the preflight response produced by the CORS middleware
app.add_middleware(PrivateNetworkMiddleware)


class ReviewRequest(BaseModel):
    repo: str
    pr: int
    body_only: bool = False  # if true, just return markdown instead of posting


class SettingsPayload(BaseModel):
    openai_api_key: Optional[str] = None
    anthropic_api_key: Optional[str] = None
    ai_provider: Optional[str] = None  # "openai" | "anthropic"
    github_token: Optional[str] = None
    default_repo: Optional[str] = None


ROOT_DIR = pathlib.Path(__file__).resolve().parents[1]
ENV_PATH = ROOT_DIR / ".env"


def _load_env_file_into_os() -> None:
    if not ENV_PATH.exists():
        return
    try:
        for line in ENV_PATH.read_text(encoding="utf-8").splitlines():
            if not line or line.strip().startswith("#"):
                continue
            if "=" not in line:
                continue
            k, v = line.split("=", 1)
            k = k.strip()
            v = v.strip().strip('"').strip("'")
            # do not overwrite already-set envs
            if k and (k not in os.environ):
                os.environ[k] = v
    except Exception:
        # best-effort only
        pass


def _read_env_file() -> dict:
    env: dict[str, str] = {}
    if ENV_PATH.exists():
        try:
            for line in ENV_PATH.read_text(encoding="utf-8").splitlines():
                if not line or line.strip().startswith("#") or "=" not in line:
                    continue
                k, v = line.split("=", 1)
                env[k.strip()] = v.strip()
        except Exception:
            pass
    return env


def _write_env_file(updates: dict[str, Optional[str]]) -> None:
    env = _read_env_file()
    # apply updates (None or empty -> delete)
    for k, v in updates.items():
        if v is None or v == "":
            env.pop(k, None)
        else:
            env[k] = v
    # write back
    lines = [f"{k}={env[k]}" for k in sorted(env.keys())]
    ENV_PATH.write_text("\n".join(lines) + ("\n" if lines else ""), encoding="utf-8")


@app.get("/")
async def health():
    return {"status": "ok"}


@app.on_event("startup")
async def _startup_load_env():
    _load_env_file_into_os()


@app.post("/review")
async def review(req: ReviewRequest):
    token = os.getenv("GITHUB_TOKEN") or os.getenv("GH_TOKEN")
    if not token:
        raise HTTPException(status_code=400, detail="Missing GITHUB_TOKEN/GH_TOKEN")
    diff, files = fetch_diff_and_files(req.repo, req.pr, token)
    body = analyze_diff(req.repo, req.pr, diff, files)
    if req.body_only:
        return {"body": body}
    post_review_comment(req.repo, req.pr, body, token)
    return {"posted": True}


@app.get("/pull-requests")
async def list_pull_requests(repo: str = Query(..., description="owner/name"), state: str = "open", limit: int = 20):
    token = os.getenv("GITHUB_TOKEN") or os.getenv("GH_TOKEN")
    if not token:
        logger.warning("Pull requests requested without GitHub token - returning empty list")
        return {"items": []}
    
    try:
        from github import Github
        g = Github(token)
        r = g.get_repo(repo)
        pulls = r.get_pulls(state=state)
        items = []
        for i, pr in enumerate(pulls):
            if i >= limit:
                break
            items.append(
                {
                    "number": pr.number,
                    "title": pr.title,
                    "state": pr.state,
                    "user": getattr(pr.user, "login", None),
                    "created_at": pr.created_at.isoformat() if getattr(pr, "created_at", None) else None,
                    "head": getattr(pr.head, "ref", None),
                    "base": getattr(pr.base, "ref", None),
                }
            )
        return {"items": items}
    except Exception as e:
        logger.error(f"GitHub error fetching pull requests: {e}", exc_info=True)
        return {"items": []}


@app.get("/pull-requests/{pr}")
async def pull_request_detail(pr: int, repo: str = Query(..., description="owner/name")):
    token = os.getenv("GITHUB_TOKEN") or os.getenv("GH_TOKEN")
    if not token:
        logger.warning("Pull request detail requested without GitHub token")
        raise HTTPException(status_code=400, detail="Missing GITHUB_TOKEN/GH_TOKEN")
    
    try:
        from github import Github
        g = Github(token)
        r = g.get_repo(repo)
        p = r.get_pull(pr)
        files = [f.filename for f in p.get_files()]  # type: ignore[attr-defined]
        return {
            "number": p.number,
            "title": p.title,
            "state": p.state,
            "user": getattr(p.user, "login", None),
            "created_at": p.created_at.isoformat() if getattr(p, "created_at", None) else None,
            "head": getattr(p.head, "ref", None),
            "base": getattr(p.base, "ref", None),
            "files": files,
        }
    except Exception as e:
        logger.error(f"GitHub error fetching PR detail: {e}", exc_info=True)
        raise HTTPException(status_code=500, detail=f"GitHub error: {e}")


@app.get("/settings")
async def get_settings():
    ai_provider = (os.getenv("AI_PROVIDER") or "openai").lower()
    return {
        "provider": ai_provider,
        "openai_configured": bool(os.getenv("OPENAI_API_KEY")),
        "anthropic_configured": bool(os.getenv("ANTHROPIC_API_KEY")),
        "github_configured": bool(os.getenv("GITHUB_TOKEN") or os.getenv("GH_TOKEN")),
        "default_repo": os.getenv("DEFAULT_REPO") or None,
    }


@app.post("/settings")
async def update_settings(payload: SettingsPayload):
    updates: dict[str, Optional[str]] = {}

    if payload.openai_api_key is not None:
        os.environ["OPENAI_API_KEY"] = payload.openai_api_key
        updates["OPENAI_API_KEY"] = payload.openai_api_key
    if payload.anthropic_api_key is not None:
        os.environ["ANTHROPIC_API_KEY"] = payload.anthropic_api_key
        updates["ANTHROPIC_API_KEY"] = payload.anthropic_api_key
    if payload.github_token is not None:
        os.environ["GITHUB_TOKEN"] = payload.github_token
        updates["GITHUB_TOKEN"] = payload.github_token
    if payload.ai_provider is not None:
        os.environ["AI_PROVIDER"] = payload.ai_provider
        updates["AI_PROVIDER"] = payload.ai_provider
    if payload.default_repo is not None:
        os.environ["DEFAULT_REPO"] = payload.default_repo
        updates["DEFAULT_REPO"] = payload.default_repo

    try:
        _write_env_file(updates)
    except Exception as e:
        # Even if file write fails, the in-memory env is updated; report partial success
        raise HTTPException(status_code=500, detail=f"Failed to write .env: {e}")

    return {"ok": True}


class StatsResponse(BaseModel):
    open_count: int
    avg_findings: float
    items: list[dict]
    repo: str


def _count_findings(markdown: str) -> int:
    # naive heuristic: count bullet points "- " or numbered items "1. ", and code suggestions blocks markers
    lines = [ln.strip() for ln in (markdown or "").splitlines()]
    bullets = sum(1 for ln in lines if ln.startswith("- ") or ln[:3].lower() in {"1. ", "2. ", "3. ", "4. ", "5. "})
    return int(bullets)


@app.get("/stats", response_model=StatsResponse)
async def stats(repo: Optional[str] = Query(None, description="owner/name"), limit: int = 5):
    """Return lightweight real-time stats for the dashboard.

    - Counts open PRs in the repository
    - Computes a quick 'findings' score by running analysis on up to N PRs (markdown bullet count)
    """
    token = os.getenv("GITHUB_TOKEN") or os.getenv("GH_TOKEN")
    repo_name = repo or (os.getenv("DEFAULT_REPO") or "")
    
    # Return empty stats if no credentials configured
    if not token or not repo_name:
        logger.info("Stats requested without GitHub token or repo - returning empty stats")
        return {
            "open_count": 0,
            "avg_findings": 0.0,
            "items": [],
            "repo": repo_name or "unknown",
        }
    
    try:
        from github import Github, GithubException
        g = Github(token)
        r = g.get_repo(repo_name)
        pulls = r.get_pulls(state="open")
        # Collect up to 'limit' PRs
        items = []
        open_count = pulls.totalCount if hasattr(pulls, "totalCount") else 0
        checked = 0
        total_findings = 0
        for pr in pulls:
            if checked >= max(1, min(limit, 10)):
                break
            try:
                diff, files = fetch_diff_and_files(repo_name, pr.number, token)
                body = analyze_diff(repo_name, pr.number, diff, files)
                findings = _count_findings(body)
                total_findings += findings
            except Exception as e:
                logger.warning(f"Could not analyze PR {pr.number}: {e}")
                findings = 0
            items.append({
                "number": pr.number,
                "title": pr.title,
                "findings": findings,
            })
            checked += 1
        avg_findings = (total_findings / checked) if checked else 0.0
        return {
            "open_count": int(open_count),
            "avg_findings": float(round(avg_findings, 2)),
            "items": items,
            "repo": repo_name,
        }
    except Exception as e:
        logger.error(f"Stats error: {e}", exc_info=True)
        # Return empty stats on error instead of 500
        return {
            "open_count": 0,
            "avg_findings": 0.0,
            "items": [],
            "repo": repo_name,
        }
