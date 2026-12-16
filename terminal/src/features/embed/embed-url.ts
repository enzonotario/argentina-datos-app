export type EmbedThemeParam = 'light' | 'dark' | 'auto'

/** Build a shareable embed URL: `/embed?path=<page>&panel=<key>&theme=…` */
export function buildEmbedUrl(options: {
  path: string
  panel: string
  theme?: EmbedThemeParam
  origin?: string
}): string {
  const origin = options.origin ?? window.location.origin
  const url = new URL('/embed', origin)
  url.searchParams.set('path', options.path || '/')
  url.searchParams.set('panel', options.panel)
  if (options.theme && options.theme !== 'auto') {
    url.searchParams.set('theme', options.theme)
  }
  return url.toString()
}
