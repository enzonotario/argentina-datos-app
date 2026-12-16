import { useState } from 'react'
import { Button } from '@/components/ui/button'

interface EndpointCopyProps {
  endpointUrl: string
}

export function EndpointCopy({ endpointUrl }: EndpointCopyProps) {
  const [copied, setCopied] = useState<'url' | 'curl' | null>(null)
  const curl = `curl -sS -H 'Accept: application/json' '${endpointUrl}'`

  async function copy(kind: 'url' | 'curl', text: string) {
    try {
      await navigator.clipboard.writeText(text)
      setCopied(kind)
      window.setTimeout(() => setCopied(null), 1500)
    } catch {
      setCopied(null)
    }
  }

  return (
    <div className="space-y-2">
      <div className="flex flex-wrap items-center gap-2">
        <code className="bg-muted/50 max-w-full flex-1 truncate rounded-sm px-2 py-1 font-mono text-[10px]">
          {endpointUrl}
        </code>
        <Button
          type="button"
          variant="outline"
          size="xs"
          className="font-mono text-[10px] uppercase"
          onClick={() => void copy('url', endpointUrl)}
        >
          {copied === 'url' ? 'Copiado' : 'Copiar URL'}
        </Button>
      </div>
      <div className="flex flex-wrap items-start gap-2">
        <pre className="bg-muted/50 max-h-24 flex-1 overflow-auto rounded-sm px-2 py-1 font-mono text-[10px] whitespace-pre-wrap">
          {curl}
        </pre>
        <Button
          type="button"
          variant="outline"
          size="xs"
          className="font-mono text-[10px] uppercase"
          onClick={() => void copy('curl', curl)}
        >
          {copied === 'curl' ? 'Copiado' : 'Copiar curl'}
        </Button>
      </div>
    </div>
  )
}
