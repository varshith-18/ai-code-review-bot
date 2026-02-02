import { useEffect, useState } from 'react'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Label } from '@/components/ui/label'
import { Input } from '@/components/ui/input'
import { Checkbox } from '@/components/ui/checkbox'
import { Button } from '@/components/ui/button'
import { useToast } from '@/hooks/use-toast'
import { getSettings, saveSettings } from '@/lib/api'

export default function Settings(){
  const { toast } = useToast()
  const [openai, setOpenai] = useState('')
  const [anthropic, setAnthropic] = useState('')
  const [ghToken, setGhToken] = useState('')
  const [repo, setRepo] = useState('')
  const [security, setSecurity] = useState(true)
  const [snippets, setSnippets] = useState(true)

  useEffect(() => {
    (async () => {
      try {
        const s = await getSettings()
        if (s.default_repo) setRepo(s.default_repo)
      } catch (e: any) {
        toast({ variant: 'destructive', title: 'Failed to load settings', description: e.message })
      }
    })()
  }, [toast])

  const onSave = async () => {
    try {
      await saveSettings({
        openai_api_key: openai || undefined,
        anthropic_api_key: anthropic || undefined,
        github_token: ghToken || undefined,
        default_repo: repo || undefined,
      })
      toast({ title: 'Settings saved' })
    } catch (e: any) {
      toast({ variant: 'destructive', title: 'Save failed', description: e.message })
    }
  }

  return (
    <div>
      <h1 className="text-2xl font-bold mb-2">Settings</h1>
      <p className="text-muted-foreground mb-6">Configure your provider keys and preferences.</p>
      <div className="grid gap-4 md:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle className="text-base">Providers</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="openai">OpenAI API Key</Label>
              <Input id="openai" type="password" placeholder="sk-..." value={openai} onChange={e=>setOpenai(e.target.value)} />
            </div>
            <div className="space-y-2">
              <Label htmlFor="anthropic">Anthropic API Key</Label>
              <Input id="anthropic" type="password" placeholder="sk-ant-..." value={anthropic} onChange={e=>setAnthropic(e.target.value)} />
            </div>
            <div className="space-y-2">
              <Label htmlFor="gh">GitHub Token</Label>
              <Input id="gh" type="password" placeholder="ghp_..." value={ghToken} onChange={e=>setGhToken(e.target.value)} />
            </div>
            <div className="space-y-2">
              <Label htmlFor="repo">Default Repository (owner/name)</Label>
              <Input id="repo" placeholder="owner/name" value={repo} onChange={e=>setRepo(e.target.value)} />
            </div>
            <Button size="sm" className="mt-2" onClick={onSave}>Save</Button>
          </CardContent>
        </Card>
        <Card>
          <CardHeader>
            <CardTitle className="text-base">Review Preferences</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <label className="flex items-center gap-2 text-sm">
              <Checkbox id="security" checked={security} onCheckedChange={(v)=>setSecurity(!!v)} />
              <span>Enable security checks</span>
            </label>
            <label className="flex items-center gap-2 text-sm">
              <Checkbox id="snippets" checked={snippets} onCheckedChange={(v)=>setSnippets(!!v)} />
              <span>Suggest code snippets</span>
            </label>
            <div className="text-xs text-muted-foreground">(These preferences are local-only for now.)</div>
          </CardContent>
        </Card>
      </div>
    </div>
  )
}
