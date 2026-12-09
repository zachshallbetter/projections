// A path prefix every route in a list shares, such as Rails' optional `(/locale/:locale)`, shown once on the list
// rather than on every row, where it uses up the room the rest of each path needs.
import type {Entity} from '@githubnext/projections-schemas'

/** A route's label: its verb, a space, and its path (`GET (/locale/:locale)/articles`). */
const ROUTE_LABEL = /^(\S+) ([/(]\S*)$/u

/**
 * The path prefix all of `routes` share, ending before a `/` each continues with, or none when any route's label
 * isn't a verb and path, there are fewer than two, or they share nothing but the root. Each route must go on past it
 * (`/pets` isn't shared by `GET /pets` and `GET /pets/{id}`, or one would read `GET /`), except past an optional group
 * (`(/locale/:locale)`), which a route may be alone: it is the root, `/`, without it.
 */
export function sharedRoutePrefix(routes: readonly Entity[]): string | undefined {
  const paths = routes.flatMap(route => ROUTE_LABEL.exec(route.label)?.[2] ?? [])
  if (paths.length < 2 || paths.length < routes.length) return undefined
  const [first = '', ...rest] = paths
  let common = first
  for (const path of rest) {
    let length = 0
    while (length < common.length && length < path.length && common[length] === path[length]) length++
    common = common.slice(0, length)
  }
  // Only whole segments: back to the last `/` every path has after the prefix.
  for (let end = common.length; end > 0; end = common.lastIndexOf('/', end - 1)) {
    const prefix = common.slice(0, end)
    if (paths.every(path => continues(path, prefix))) return prefix
  }
  return undefined
}

/** Whether a path goes on past a prefix (`/` after it), or is an optional group alone (see `sharedRoutePrefix`). */
function continues(path: string, prefix: string): boolean {
  return path.startsWith(`${prefix}/`) || (path === prefix && prefix.startsWith('(') && prefix.endsWith(')'))
}

/** A route's name without the prefix its list shows once: `GET (/locale/:locale)/articles` is `GET /articles`. */
export function withoutRoutePrefix(name: string, prefix: string | undefined): string {
  if (prefix === undefined) return name
  const match = ROUTE_LABEL.exec(name)
  const path = match?.[2]
  if (!match || path === undefined || !continues(path, prefix)) return name
  return `${match[1]} ${path.slice(prefix.length) || '/'}`
}
