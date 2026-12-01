import { useEffect, useLayoutEffect, type RefObject } from 'react'
import { addScene, absTop, isStatic } from '../home/scrollStage'

const useIso = typeof window === 'undefined' ? useEffect : useLayoutEffect

export type Put = (el: Element | null | undefined, k: string, v: string) => void

/**
 * Desktop sticky scroll story, shared by #demo and #app (#month keeps its own copy of the same pattern).
 * While live (>= minPx wide, not a static tier, no reduced motion) the track gets `cls`, and CSS turns it
 * into a tall track with a 100vh sticky stage. `update(p, put)` runs on one damped progress from the shared
 * scroll loop. Every style written through `put` is memoised (no repeat writes) and removed again when the
 * story switches off, so phones and narrow windows keep the plain stacked layout.
 */
export function useStickyStory(
  ref: RefObject<HTMLElement | null>,
  cls: string,
  update: (p: number, put: Put) => void,
  onOff?: (on: boolean) => void,
  minPx = 900,
) {
  useIso(() => {
    const track = ref.current
    if (!track || isStatic() || matchMedia('(prefers-reduced-motion: reduce)').matches) return
    const mq = matchMedia(`(min-width: ${minPx}px)`)
    const memo = new Map<HTMLElement, Record<string, string>>()
    const put: Put = (el, k, v) => {
      if (!el) return
      const h = el as HTMLElement
      let m = memo.get(h)
      if (!m) { m = {}; memo.set(h, m) }
      if (m[k] === v) return
      m[k] = v
      h.style.setProperty(k, v)
    }
    const clear = () => {
      memo.forEach((m, el) => { for (const k in m) el.style.removeProperty(k) })
      memo.clear()
    }
    let on = false
    const stop = addScene({
      warm: track,
      measure: () => {
        if (mq.matches !== on) {
          on = mq.matches
          track.classList.toggle(cls, on)
          if (!on) clear()
          onOff?.(on)
        }
        const top = absTop(track)
        return on ? [top, top + track.offsetHeight - window.innerHeight] : [top, top + 1]
      },
      update: (p) => {
        if (!on) return
        memo.forEach((_, el) => { if (!el.isConnected) memo.delete(el) })
        update(p, put)
      },
    })
    return () => { stop(); track.classList.remove(cls); clear(); onOff?.(false) }
  }, [])
}
