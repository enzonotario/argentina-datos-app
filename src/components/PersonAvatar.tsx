import { useState } from 'react'
import { personaImageUrl, personaInitials } from '@/lib/personas'
import { cn } from '@/lib/utils'

const SIZE_PX = {
  sm: 20,
  md: 28,
} as const

interface PersonAvatarProps {
  name: string
  size?: keyof typeof SIZE_PX
  className?: string
  /** Override the slug-based portrait URL (e.g. the `imagen` field from `/presidentes`). */
  src?: string | null
}

/** Round portrait with an initials fallback when the photo is missing. */
export function PersonAvatar({ name, size = 'md', className, src: srcProp }: PersonAvatarProps) {
  const src = srcProp || personaImageUrl(name)
  const px = SIZE_PX[size]
  const [failedSrc, setFailedSrc] = useState<string | null>(null)
  const initials = personaInitials(name)

  return (
    <span
      className={cn(
        'bg-muted text-muted-foreground relative inline-flex shrink-0 items-center justify-center overflow-hidden rounded-full',
        size === 'sm' ? 'size-5 text-[8px]' : 'size-7 text-[10px]',
        className,
      )}
      title={name}
    >
      {src && failedSrc !== src ? (
        <img
          src={src}
          alt={name}
          width={px}
          height={px}
          loading="lazy"
          decoding="async"
          className="size-full object-cover"
          onError={() => setFailedSrc(src)}
        />
      ) : (
        <span aria-hidden className="font-mono font-medium tracking-tight">
          {initials}
        </span>
      )}
    </span>
  )
}
