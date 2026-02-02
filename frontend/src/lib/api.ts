const BASE = (import.meta.env.VITE_API_BASE as string) || 'http://localhost:8000';

export type PullRequestItem = {
  number: number;
  title: string;
  state: string;
  user?: string;
  created_at?: string | null;
  head?: string | null;
  base?: string | null;
};

export type PullRequestDetail = PullRequestItem & {
  files: string[];
};

export type SettingsSummary = {
  provider: string;
  openai_configured: boolean;
  anthropic_configured: boolean;
  github_configured: boolean;
  default_repo: string | null;
};

export type StatsSummary = {
  open_count: number;
  avg_findings: number;
  items: { number: number; title: string; findings: number }[];
  repo: string;
};

async function http<T>(path: string, init?: RequestInit): Promise<T> {
  const res = await fetch(`${BASE}${path}`, {
    headers: { 'Content-Type': 'application/json', ...(init?.headers || {}) },
    ...init,
  });
  if (!res.ok) {
    let detail: any = null;
    try { detail = await res.json(); } catch {}
    throw new Error(detail?.detail || `Request failed: ${res.status}`);
  }
  return res.json() as Promise<T>;
}

export async function getSettings(): Promise<SettingsSummary> {
  return http<SettingsSummary>('/settings');
}

export async function saveSettings(payload: {
  openai_api_key?: string;
  anthropic_api_key?: string;
  ai_provider?: string;
  github_token?: string;
  default_repo?: string;
}): Promise<{ ok: boolean }>{
  return http<{ ok: boolean }>(
    '/settings',
    { method: 'POST', body: JSON.stringify(payload) }
  );
}

export async function getPullRequests(repo: string): Promise<{ items: PullRequestItem[] }>{
  const p = new URLSearchParams({ repo });
  return http<{ items: PullRequestItem[] }>(`/pull-requests?${p.toString()}`);
}

export async function getPullRequest(repo: string, pr: number): Promise<PullRequestDetail>{
  const p = new URLSearchParams({ repo });
  return http<PullRequestDetail>(`/pull-requests/${pr}?${p.toString()}`);
}

export async function getAnalysis(repo: string, pr: number): Promise<{ body: string }>{
  return http<{ body: string }>(
    '/review',
    { method: 'POST', body: JSON.stringify({ repo, pr, body_only: true }) }
  );
}

export async function getStats(repo?: string, limit: number = 5): Promise<StatsSummary> {
  const p = new URLSearchParams();
  if (repo) p.set('repo', repo);
  if (limit) p.set('limit', String(limit));
  return http<StatsSummary>(`/stats?${p.toString()}`);
}
