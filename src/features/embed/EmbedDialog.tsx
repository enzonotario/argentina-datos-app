import {
  useCallback,
  useMemo,
  useRef,
  useState,
  type ReactNode,
  type SyntheticEvent,
} from 'react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import { Input } from '@/components/ui/input'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import { Toggle } from '@/components/ui/toggle'
import { buildEmbedUrl, type EmbedThemeParam } from '@/features/embed/embed-url'
import {
  EMBED_RESIZE_MESSAGE,
  measurePanelEmbedHeight,
} from '@/features/embed/embed-resize'

const EMBED_ORIGIN = 'https://dashboard.argentinadatos.com'

interface EmbedDialogProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  /** Page pathname that hosts the panel (e.g. `/` or `/economia`). */
  path: string
  /** Stable panel key (slugified title). */
  panelKey: string
  title: string
}

function StepTitle({ n, children }: { n: number; children: ReactNode }) {
  return (
    <div className="flex items-center gap-2 font-mono text-[11px] font-semibold tracking-wide uppercase">
      <span className="bg-foreground text-background flex size-4 items-center justify-center rounded-full text-[10px]">
        {n}
      </span>
      {children}
    </div>
  )
}

function buildExamplePage(snippet: string, title: string): string {
  return `<!doctype html>
<html lang="es">
  <body>
    <h2>${title}</h2>
    <p>Datos actualizados automáticamente.</p>
    ${snippet}
  </body>
</html>`
}

function buildFixedIframeSnippet(
  src: string,
  width: string,
  height: string,
  title: string,
): string {
  return `<iframe src="${src}" width="${width}" height="${height}" style="border:0" loading="lazy" title="${title}"></iframe>`
}

function buildAutoIframeSnippet(
  src: string,
  width: string,
  height: string,
  title: string,
): string {
  return `<iframe data-argentinadatos-embed src="${src}" width="${width}" height="${height}" style="border:0" loading="lazy" title="${title}"></iframe>
<script>
(function () {
  var iframe = document.currentScript.previousElementSibling
  window.addEventListener('message', function (event) {
    if (event.origin !== '${EMBED_ORIGIN}') return
    if (!iframe || event.source !== iframe.contentWindow) return
    var data = event.data
    if (!data || data.type !== '${EMBED_RESIZE_MESSAGE}') return
    var next = Number(data.height)
    if (next > 0) iframe.style.height = next + 'px'
  })
})()
</script>`
}

export function EmbedDialog({
  open,
  onOpenChange,
  path,
  panelKey,
  title,
}: EmbedDialogProps) {
  const [theme, setTheme] = useState<EmbedThemeParam>('auto')
  const [width, setWidth] = useState('100%')
  const [height, setHeight] = useState('420')
  const [fixedHeight, setFixedHeight] = useState(false)

  const measuredHeight = String(measurePanelEmbedHeight(panelKey))
  const snippetHeight = fixedHeight ? height : measuredHeight

  const src = useMemo(
    () => buildEmbedUrl({ path, panel: panelKey, theme }),
    [path, panelKey, theme],
  )
  const snippet = useMemo(
    () =>
      fixedHeight
        ? buildFixedIframeSnippet(src, width, snippetHeight, title)
        : buildAutoIframeSnippet(src, width, snippetHeight, title),
    [src, width, snippetHeight, title, fixedHeight],
  )

  const example = useMemo(() => buildExamplePage(snippet, title), [snippet, title])

  const titleRef = useRef<HTMLHeadingElement>(null)

  // The preview iframe is same-origin: keystrokes inside it never reach the
  // dialog, so forward Escape to close it like the rest of the page.
  const onPreviewLoad = useCallback(
    (event: SyntheticEvent<HTMLIFrameElement>) => {
      const win = event.currentTarget.contentWindow
      if (!win) return
      try {
        win.addEventListener('keydown', (e) => {
          if (e.key === 'Escape') onOpenChange(false)
        })
      } catch {
        // Cross-origin preview (should not happen): ignore.
      }
    },
    [onOpenChange],
  )

  const copy = async (text: string, ok: string) => {
    try {
      await navigator.clipboard.writeText(text)
      toast.success(ok)
    } catch {
      toast.error('No se pudo copiar')
    }
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent
        className="max-h-[90svh] overflow-y-auto sm:max-w-xl"
        showCloseButton
        initialFocus={titleRef}
      >
        <DialogHeader>
          <DialogTitle ref={titleRef} tabIndex={-1} className="outline-none">
            Insertar widget
          </DialogTitle>
          <DialogDescription>
            Mostrá «{title}» en tu sitio o blog. El widget se actualiza solo con los datos
            más recientes.
          </DialogDescription>
        </DialogHeader>

        <div className="min-w-0 space-y-3">
          <StepTitle n={1}>Personalizalo</StepTitle>
          <div className="border-border bg-muted/30 overflow-hidden rounded-md border">
            <iframe
              key={src}
              src={src}
              title={`Vista previa: ${title}`}
              className="bg-background h-[220px] w-full"
              loading="lazy"
              tabIndex={-1}
              onLoad={onPreviewLoad}
            />
          </div>

          <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
            <label className="space-y-1">
              <span className="text-muted-foreground font-mono text-[10px] uppercase">
                Tema
              </span>
              <Select
                value={theme}
                onValueChange={(v) => setTheme((v as EmbedThemeParam) ?? 'auto')}
              >
                <SelectTrigger className="w-full" size="sm">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="auto">Auto</SelectItem>
                  <SelectItem value="light">Claro</SelectItem>
                  <SelectItem value="dark">Oscuro</SelectItem>
                </SelectContent>
              </Select>
            </label>

            <label className="space-y-1">
              <span className="text-muted-foreground font-mono text-[10px] uppercase">
                Ancho
              </span>
              <Input
                value={width}
                onChange={(e) => setWidth(e.target.value)}
                className="h-7 font-mono text-xs"
              />
            </label>
            {fixedHeight ? (
              <label className="space-y-1">
                <span className="text-muted-foreground font-mono text-[10px] uppercase">
                  Alto
                </span>
                <Input
                  value={height}
                  onChange={(e) => setHeight(e.target.value)}
                  className="h-7 font-mono text-xs"
                />
              </label>
            ) : null}
          </div>

          <Toggle
            pressed={fixedHeight}
            onPressedChange={(pressed) => {
              setFixedHeight(pressed)
              if (pressed) setHeight(measuredHeight)
            }}
            variant="outline"
            size="sm"
            className="font-mono text-[11px] uppercase"
          >
            Alto fijo
          </Toggle>

          <StepTitle n={2}>Copiá el código</StepTitle>
          <label className="block space-y-1">
            <span className="text-muted-foreground font-mono text-[10px] uppercase">
              Código HTML
            </span>
            <textarea
              readOnly
              value={snippet}
              rows={fixedHeight ? 3 : 12}
              className="border-input bg-background text-foreground w-full resize-none rounded-md border px-2 py-1.5 font-mono text-[11px]"
              onFocus={(e) => e.currentTarget.select()}
            />
          </label>

          <StepTitle n={3}>Pegalo en tu sitio</StepTitle>
          <ul className="text-muted-foreground list-disc space-y-1 pl-5 text-xs">
            <li>
              <span className="text-foreground">HTML propio:</span> pegalo dentro del{' '}
              <code className="font-mono">&lt;body&gt;</code>, donde quieras que aparezca.
            </li>
            <li>
              <span className="text-foreground">WordPress:</span> agregá un bloque «HTML
              personalizado» y pegá el código.
            </li>
            <li>
              <span className="text-foreground">Notion, Medium y similares:</span> usá
              «Copiar enlace» y pegalo como embed.
            </li>
            <li>
              {fixedHeight
                ? 'Si se corta, aumentá el alto.'
                : 'El alto se ajusta solo al contenido.'}{' '}
              Con ancho <code className="font-mono">100%</code> se adapta al contenedor.
              Los controles del panel (p. ej. rango) siguen disponibles dentro del iframe.
            </li>
          </ul>

          <details className="border-border min-w-0 rounded-md border">
            <summary className="cursor-pointer px-2 py-1.5 font-mono text-[11px] uppercase">
              Ejemplo completo
            </summary>
            <pre className="bg-muted/40 overflow-x-auto border-t px-2 py-1.5 font-mono text-[11px] leading-relaxed">
              {example}
            </pre>
          </details>
        </div>

        <DialogFooter className="gap-2 sm:justify-between">
          <Button
            variant="outline"
            size="sm"
            onClick={() => void copy(src, 'Enlace copiado')}
          >
            Copiar enlace
          </Button>
          <Button size="sm" onClick={() => void copy(snippet, 'Código copiado')}>
            Copiar código
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
