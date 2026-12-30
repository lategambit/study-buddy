import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import ReactMarkdown from 'react-markdown'
import remarkGfm from 'remark-gfm'
import { Share2, Download, Copy, Check } from 'lucide-react'
import { Screen, AppBar, Pressable, Card } from '@/components/ui'
import { generateReport } from '@/lib/report'
import { shareFile, downloadBlob } from '@/lib/image'

export function ReportScreen() {
  const navigate = useNavigate()
  const [md, setMd] = useState<string | null>(null)
  const [copied, setCopied] = useState(false)

  useEffect(() => {
    generateReport().then(setMd)
  }, [])

  function blob(): Blob {
    return new Blob([md ?? ''], { type: 'text/markdown' })
  }

  async function onShare() {
    await shareFile(blob(), 'lern-report.md', 'Mein Lern-Report')
  }
  function onDownload() {
    downloadBlob(blob(), 'lern-report.md')
  }
  async function onCopy() {
    try {
      await navigator.clipboard.writeText(md ?? '')
      setCopied(true)
      setTimeout(() => setCopied(false), 1500)
    } catch {
      /* ignore */
    }
  }

  return (
    <Screen>
      <AppBar title="Lern-Report" subtitle="Zum Teilen oder für dich" onBack={() => navigate('/mehr')} />

      <div className="mb-4 grid grid-cols-3 gap-2">
        <Pressable onClick={onShare} className="flex flex-col items-center gap-1 rounded-2xl bg-accent py-3 text-[12px] font-semibold text-white">
          <Share2 className="h-5 w-5" />
          Teilen
        </Pressable>
        <Pressable onClick={onDownload} className="flex flex-col items-center gap-1 rounded-2xl border border-border bg-surface py-3 text-[12px] font-semibold">
          <Download className="h-5 w-5" />
          Download
        </Pressable>
        <Pressable onClick={onCopy} className="flex flex-col items-center gap-1 rounded-2xl border border-border bg-surface py-3 text-[12px] font-semibold">
          {copied ? <Check className="h-5 w-5 text-emerald-500" /> : <Copy className="h-5 w-5" />}
          {copied ? 'Kopiert' : 'Kopieren'}
        </Pressable>
      </div>

      <Card className="p-5">
        {md == null ? (
          <p className="text-[14px] text-muted">Report wird erstellt …</p>
        ) : (
          <div className="reader-prose text-[14px]">
            <ReactMarkdown remarkPlugins={[remarkGfm]}>{md}</ReactMarkdown>
          </div>
        )}
      </Card>
    </Screen>
  )
}
