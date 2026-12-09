// A long name cut at its start, so its end, where names differ, stays in view: `…RequestMirror.DeepCopyInto`.
import {useLayoutEffect, useRef, useState} from 'react'
import {startCutTolerance} from './constants.js'

/** What stands for the characters a cut leaves out. */
export const ELLIPSIS = '…'

/**
 * `text` cut at its start to `room` characters, the ellipsis one of them; whole when it fits or `room` isn't known.
 * Names are monospace, so a character count is a width.
 */
export function startCut(text: string, room: number | undefined): string {
  const characters = Array.from(text)
  if (room === undefined || characters.length <= room) return text
  return `${ELLIPSIS}${characters.slice(characters.length - Math.max(0, room - ELLIPSIS.length)).join('')}`
}

/**
 * How many monospace characters `element`'s box holds: its width over the width of a character of the text it draws.
 * Undefined before it draws any.
 */
function roomOf(element: HTMLElement): number | undefined {
  const range = element.ownerDocument.createRange()
  range.selectNodeContents(element)
  const drawn = range.getBoundingClientRect().width
  const count = Array.from(element.textContent || '').length
  if (!count || !drawn) return undefined
  return Math.floor((element.getBoundingClientRect().width + startCutTolerance) / (drawn / count))
}

/**
 * A name cut at its start to the room its box has (see `startCut`), whole in the tooltip of what holds it. The box
 * keeps the whole name's width as its own (`data-full`, drawn invisibly at no height), so the column it sits in is as
 * wide as it would be for the whole name, and the room measured doesn't shrink with the cut.
 */
export function StartCut({text}: {text: string}) {
  const ref = useRef<HTMLSpanElement>(null)
  const [characters, setCharacters] = useState<number>()
  useLayoutEffect(() => {
    const element = ref.current
    if (!element) return undefined
    const measure = () => setCharacters(roomOf(element))
    measure()
    const observer = new ResizeObserver(measure)
    observer.observe(element)
    // A web font that arrives later draws characters at another width.
    let current = true
    void element.ownerDocument.fonts.ready.then(() => {
      if (current) measure()
    })
    return () => {
      current = false
      observer.disconnect()
    }
  }, [text])
  return (
    <span ref={ref} className="api-start-cut" data-full={text}>
      {startCut(text, characters)}
    </span>
  )
}
