// The state of a comparison's Changes scope when the comparison has no changes, in place of an empty picture.
import {useDrawnPart} from './drawn-report.js'
import {nothingDrawn} from '../drawn.js'

/**
 * What a kit renderer draws in the Changes scope of a comparison without changes (`showsNoChanges`), in place of its
 * picture. `noun` is what the projection describes (`MountOptions.subjectNoun`, for example `schema`): "No schema
 * changes"). The projection's title scopes the result, even when the renderer has no noun for the subject.
 * The host's All scope still draws every item.
 */
export function NoChanges({noun, title}: {noun?: string | undefined; title?: string | undefined}) {
  // It says so in place of a picture: it draws nothing.
  useDrawnPart(nothingDrawn)
  return (
    <div className="empty-state" role="status" data-no-changes="">
      <h3>{heading(noun, title)}</h3>
      <p>Both revisions present the same {noun ?? 'items'} in this projection.</p>
    </div>
  )
}

function heading(noun?: string, title?: string): string {
  if (noun) return `No ${noun} changes`
  if (title) return `No changes tracked by “${title}”`
  return 'No changes in this projection'
}
