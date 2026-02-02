import { useEffect, useState } from 'react'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { getSettings, getStats, type StatsSummary } from '@/lib/api'

export default function Dashboard(){
  const [repo, setRepo] = useState<string>('')
  const [stats, setStats] = useState<StatsSummary | null>(null)
  const [loading, setLoading] = useState<boolean>(false)
  const [error, setError] = useState<string | null>(null)

  async function fetchOnce(currentRepo?: string){
    setLoading(true)
    setError(null)
    try{
      const s = await getStats(currentRepo || repo || undefined, 5)
      setStats(s)
    }catch(e:any){
      setError(e?.message || 'Failed to load stats')
    }finally{
      setLoading(false)
    }
  }

  // Initialize from backend DEFAULT_REPO and kick off first fetch
  useEffect(()=>{
    let alive = true
    ;(async () => {
      try{
        const cfg = await getSettings()
        if (!alive) return
        if (cfg?.default_repo) setRepo(cfg.default_repo)
      }catch{}
      if (!alive) return
      fetchOnce()
    })()
    return () => { alive = false }
  },[])

  // Poll every 30s for live updates
  useEffect(()=>{
    if (!repo) return
    const id = setInterval(() => { fetchOnce() }, 30000)
    return () => clearInterval(id)
  }, [repo])

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold mb-1">Dashboard</h1>
        <p className="text-muted-foreground">Overview of your PR reviews{repo? ` for ${repo}`: ''}.</p>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        <Card>
          <CardHeader>
            <CardTitle className="text-base">Open Reviews</CardTitle>
            <CardDescription>Pull requests pending analysis</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="text-3xl font-bold">{stats? stats.open_count : '—'}</div>
          </CardContent>
        </Card>
        <Card>
          <CardHeader>
            <CardTitle className="text-base">Avg. Findings</CardTitle>
            <CardDescription>Per recent PR</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="text-3xl font-bold">{stats? stats.avg_findings : '—'}</div>
          </CardContent>
        </Card>
        <Card>
          <CardHeader>
            <CardTitle className="text-base">Last Run</CardTitle>
            <CardDescription>Minutes ago</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="text-3xl font-bold">{loading? 'now' : '≤30s'}</div>
          </CardContent>
        </Card>
      </div>

      <div className="grid gap-4 sm:grid-cols-1 lg:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle className="text-base">Recent PRs</CardTitle>
            <CardDescription>Quick findings per PR (sample)</CardDescription>
          </CardHeader>
          <CardContent>
            {error && (<div className="text-sm text-rose-600">{error}</div>)}
            {!error && (!stats || stats.items.length === 0) && (
              <div className="text-sm text-muted-foreground">{loading? 'Loading…' : 'No recent PRs or missing GitHub token.'}</div>
            )}
            {!error && stats && stats.items.length > 0 && (
              <ul className="space-y-2">
                {stats.items.map(it => (
                  <li key={it.number} className="flex items-center justify-between border rounded-md px-3 py-2">
                    <div className="truncate">
                      <span className="text-sm font-medium mr-2">#{it.number}</span>
                      <span className="text-sm text-muted-foreground">{it.title}</span>
                    </div>
                    <div className="text-sm font-semibold">{it.findings} findings</div>
                  </li>
                ))}
              </ul>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  )
}
