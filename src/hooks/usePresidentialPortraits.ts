import { useEffect, useMemo, useState } from 'react'
import { personaInitials } from '@/lib/personas'
import {
  initialsMarkerDataUrl,
  loadPortraitMarkerDataUrl,
} from '@/lib/portrait-marker'

export interface PresidentialPortraitSource {
  nombre: string
  imagen?: string
}

/** Circular canvas portraits keyed by president name, with initials fallback. */
export function usePresidentialPortraits(
  people: readonly PresidentialPortraitSource[],
  style: { ring: string; fill: string; text: string },
): Record<string, string> {
  const unique = useMemo(() => {
    const map = new Map<string, string | undefined>()
    for (const person of people) {
      if (!map.has(person.nombre)) map.set(person.nombre, person.imagen)
    }
    return [...map.entries()]
  }, [people])

  const { ring, fill, text } = style

  const fallbacks = useMemo(() => {
    const next: Record<string, string> = {}
    for (const [nombre] of unique) {
      const url = initialsMarkerDataUrl(personaInitials(nombre), { ring, fill, text })
      if (url) next[nombre] = url
    }
    return next
  }, [unique, ring, fill, text])

  const [photos, setPhotos] = useState<Record<string, string>>({})

  useEffect(() => {
    let cancelled = false
    void Promise.all(
      unique.map(async ([nombre, imagen]) => {
        if (!imagen) return { nombre, dataUrl: null as string | null }
        const dataUrl = await loadPortraitMarkerDataUrl(imagen, ring)
        return { nombre, dataUrl }
      }),
    ).then((results) => {
      if (cancelled) return
      const next: Record<string, string> = {}
      for (const { nombre, dataUrl } of results) {
        if (dataUrl) next[nombre] = dataUrl
      }
      setPhotos(next)
    })
    return () => {
      cancelled = true
    }
  }, [unique, ring])

  return useMemo(() => {
    const merged: Record<string, string> = { ...fallbacks }
    for (const [nombre, url] of Object.entries(photos)) {
      merged[nombre] = url
    }
    return merged
  }, [fallbacks, photos])
}
