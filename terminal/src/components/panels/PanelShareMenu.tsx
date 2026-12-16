import { Code2, Copy, Download, Link2, MoreHorizontal } from 'lucide-react'
import type { ComponentProps, ReactNode, RefObject } from 'react'
import { useCallback } from 'react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import {
  ContextMenu,
  ContextMenuContent,
  ContextMenuItem,
  ContextMenuSeparator,
  ContextMenuTrigger,
} from '@/components/ui/context-menu'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu'
import { buildEmbedUrl } from '@/features/embed/embed-url'
import {
  CAPTURE_EXCLUDE_ATTR,
  capturePanelPng,
  copyPngToClipboard,
  downloadBlob,
  slugifyFilename,
} from '@/lib/panel-capture'

type ItemProps = ComponentProps<typeof ContextMenuItem>

export async function captureAndSharePanel(
  panelRef: RefObject<HTMLElement | null>,
  title: string,
  sourceNames: string[] | undefined,
  mode: 'copy' | 'download',
): Promise<void> {
  const el = panelRef.current
  if (!el) {
    toast.error('No se encontró el panel para capturar')
    return
  }

  let blob: Blob
  try {
    blob = await capturePanelPng(el, { sourceNames })
  } catch (err) {
    console.error(err)
    toast.error('No se pudo generar la imagen')
    return
  }

  const filename = slugifyFilename(title)

  if (mode === 'download') {
    downloadBlob(blob, filename)
    toast.success('PNG descargado')
    return
  }

  try {
    await copyPngToClipboard(blob)
    toast.success('Imagen copiada al portapapeles')
  } catch {
    toast.error('No se pudo copiar la imagen', {
      description: 'Tu navegador puede bloquear imágenes en el portapapeles.',
      action: {
        label: 'Descargar',
        onClick: () => downloadBlob(blob, filename),
      },
    })
  }
}

export async function copyEmbedLink(path: string, panelKey: string): Promise<void> {
  const url = buildEmbedUrl({ path, panel: panelKey })
  try {
    await navigator.clipboard.writeText(url)
    toast.success('Enlace copiado')
  } catch {
    toast.error('No se pudo copiar el enlace')
  }
}

function ShareMenuItems({
  onCopyImage,
  onDownload,
  onEmbed,
  onCopyLink,
  showEmbed,
  Item,
  Separator,
}: {
  onCopyImage: () => void
  onDownload: () => void
  onEmbed: () => void
  onCopyLink: () => void
  showEmbed: boolean
  Item: (props: ItemProps) => ReactNode
  Separator: (props: { className?: string }) => ReactNode
}) {
  return (
    <>
      <Item onClick={onCopyImage}>
        <Copy className="size-3.5" />
        Copiar imagen
      </Item>
      <Item onClick={onDownload}>
        <Download className="size-3.5" />
        Descargar PNG
      </Item>
      {showEmbed ? (
        <>
          <Separator />
          <Item onClick={onEmbed}>
            <Code2 className="size-3.5" />
            Insertar widget…
          </Item>
          <Item onClick={onCopyLink}>
            <Link2 className="size-3.5" />
            Copiar enlace
          </Item>
        </>
      ) : null}
    </>
  )
}

export interface PanelShareHandlers {
  onCopyImage: () => void
  onDownload: () => void
  onEmbed: () => void
  onCopyLink: () => void
  showEmbed: boolean
}

export function PanelContextMenuShell({
  handlers,
  children,
}: {
  handlers: PanelShareHandlers
  children: ReactNode
}) {
  return (
    <ContextMenu>
      <ContextMenuTrigger className="flex h-full min-h-0 flex-col">
        {children}
      </ContextMenuTrigger>
      <ContextMenuContent className="min-w-44">
        <ShareMenuItems
          {...handlers}
          Item={ContextMenuItem}
          Separator={ContextMenuSeparator}
        />
      </ContextMenuContent>
    </ContextMenu>
  )
}

export function PanelMoreButton({ handlers }: { handlers: PanelShareHandlers }) {
  return (
    <DropdownMenu>
      <DropdownMenuTrigger
        render={
          <Button
            variant="ghost"
            size="icon-xs"
            aria-label="Más acciones"
            {...{ [CAPTURE_EXCLUDE_ATTR]: '' }}
          />
        }
      >
        <MoreHorizontal />
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="min-w-44">
        <ShareMenuItems
          {...handlers}
          Item={DropdownMenuItem}
          Separator={DropdownMenuSeparator}
        />
      </DropdownMenuContent>
    </DropdownMenu>
  )
}

export function usePanelShareHandlers({
  title,
  sourceNames,
  path,
  panelKey,
  panelRef,
  onOpenEmbed,
  showEmbed = true,
}: {
  title: string
  sourceNames?: string[]
  path: string
  panelKey: string
  panelRef: RefObject<HTMLElement | null>
  onOpenEmbed: () => void
  showEmbed?: boolean
}): PanelShareHandlers {
  const onCopyImage = useCallback(() => {
    void captureAndSharePanel(panelRef, title, sourceNames, 'copy')
  }, [panelRef, title, sourceNames])

  const onDownload = useCallback(() => {
    void captureAndSharePanel(panelRef, title, sourceNames, 'download')
  }, [panelRef, title, sourceNames])

  const onCopyLink = useCallback(() => {
    void copyEmbedLink(path, panelKey)
  }, [path, panelKey])

  return {
    onCopyImage,
    onDownload,
    onEmbed: onOpenEmbed,
    onCopyLink,
    showEmbed,
  }
}
