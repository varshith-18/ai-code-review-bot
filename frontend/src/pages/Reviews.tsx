import { Link } from 'react-router-dom'
import { useEffect, useState } from 'react'
import { Card, CardContent } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Skeleton } from '@/components/ui/skeleton'
import { useToast } from '@/hooks/use-toast'
import { getPullRequests, getSettings, type PullRequestItem } from '@/lib/api'

export default function Reviews(){
  const [items, setItems] = useState<PullRequestItem[] | null>(null)
  const [repo, setRepo] = useState<string | null>(null)
  const { toast } = useToast()

  useEffect(() => {
    let cancelled = false
    async function load() {
      try {
        const settings = await getSettings()
        const r = settings.default_repo || (import.meta.env.VITE_GITHUB_REPO as string) || ''
        setRepo(r || null)
        if (!r) return
        const res = await getPullRequests(r)
        if (!cancelled) setItems(res.items)
      } catch (e: any) {
        toast({ variant: 'destructive', title: 'Failed to load PRs', description: e.message })
      }
    }
    load()
    return () => { cancelled = true }
  }, [toast])

  return (
    <div>
      <h1 className="text-2xl font-bold mb-2">Reviews</h1>
      <p className="text-muted-foreground mb-4">Recent pull requests analyzed by the bot.</p>

      {!repo && (
        <div className="text-sm text-muted-foreground">Set a default repository in Settings to see PRs.</div>
      )}

      {repo && items === null && (
        <div className="space-y-3">
          {Array.from({ length: 4 }).map((_, i) => (
            <Card key={i}>
              <CardContent className="py-4">
                <Skeleton className="h-5 w-2/3" />
              </CardContent>
            </Card>
          ))}
        </div>
      )}

      {repo && items?.length === 0 && (
        <div className="text-sm text-muted-foreground">No pull requests found.</div>
      )}

      {repo && items && items.length > 0 && (
        <div className="space-y-3">
          {items.map(r => (
            <Card key={r.number}>
              <CardContent className="flex items-center justify-between py-4">
                <div>
                  <div className="font-medium">{r.title}</div>
                  <div className="text-xs text-muted-foreground">#{r.number} • {r.user} • {r.head} → {r.base}</div>
                </div>
                <Button asChild size="sm" variant="outline">
                  <Link to={`/review/${r.number}`}>View</Link>
                </Button>
              </CardContent>
            </Card>
          ))}
        </div>
      )}
    </div>
  )
}
