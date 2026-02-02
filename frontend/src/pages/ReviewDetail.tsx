import { Link, useParams } from 'react-router-dom'
import { useEffect, useState } from 'react'
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card'
import { Skeleton } from '@/components/ui/skeleton'
import { useToast } from '@/hooks/use-toast'
import { getPullRequest, getAnalysis } from '@/lib/api'

export default function ReviewDetail(){
  const { id } = useParams()
  const prNumber = Number(id)
  const [repo, setRepo] = useState<string | null>(null)
  const [detail, setDetail] = useState<null | { title: string; files: string[] }>(null)
  const [analysis, setAnalysis] = useState<string | null>(null)
  const { toast } = useToast()

  useEffect(() => {
    let cancelled = false
    async function load() {
      try {
        const r = (import.meta.env.VITE_GITHUB_REPO as string) || ''
        setRepo(r || null)
        if (!r || !prNumber) return
        const d = await getPullRequest(r, prNumber)
        if (!cancelled) setDetail({ title: d.title, files: d.files })
        const a = await getAnalysis(r, prNumber)
        if (!cancelled) setAnalysis(a.body)
      } catch (e: any) {
        toast({ variant: 'destructive', title: 'Failed to load review', description: e.message })
      }
    }
    load()
    return () => { cancelled = true }
  }, [prNumber, toast])

  return (
    <div>
      <div className="mb-4">
        <Link to="/reviews" className="text-sm text-blue-600 hover:underline">← Back to Reviews</Link>
      </div>
      <h1 className="text-2xl font-bold mb-2">Review Details</h1>
      <p className="text-muted-foreground mb-6">PR ID: {id}</p>
      <div className="grid gap-4 md:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle className="text-base">Summary</CardTitle>
            <CardDescription>AI-generated summary and key findings</CardDescription>
          </CardHeader>
          <CardContent className="space-y-3">
            {!analysis && (
              <>
                <Skeleton className="h-4 w-3/4" />
                <Skeleton className="h-4 w-2/3" />
                <Skeleton className="h-4 w-1/2" />
              </>
            )}
            {analysis && (
              <div className="prose prose-sm dark:prose-invert max-w-none whitespace-pre-wrap">
                {analysis}
              </div>
            )}
          </CardContent>
        </Card>
        <Card>
          <CardHeader>
            <CardTitle className="text-base">Changed Files</CardTitle>
            <CardDescription>Files included in the PR</CardDescription>
          </CardHeader>
          <CardContent>
            {!detail && (
              <div className="space-y-2">
                {Array.from({ length: 6 }).map((_, i) => (
                  <Skeleton key={i} className="h-4 w-3/4" />
                ))}
              </div>
            )}
            {detail && detail.files.length === 0 && (
              <div className="text-sm text-muted-foreground">No files found.</div>
            )}
            {detail && detail.files.length > 0 && (
              <ul className="text-sm space-y-1">
                {detail.files.map((f) => (
                  <li key={f} className="truncate">{f}</li>
                ))}
              </ul>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  )
}
