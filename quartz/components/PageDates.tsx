// The line under each page title: "Published 1 Dec 2026 · Updated 10 Dec 2026 · 3 min read".
// It replaces the stock content-meta component, which can only show one date (see quartz.ts).
//
// - Published: shown only if the note has `published:` in its properties.
// - Updated: the note's `updated:` property; without one, the date of the last commit
//   that changed the note.
import { QuartzComponent, QuartzComponentConstructor, QuartzComponentProps } from "./types"
import { classNames } from "../util/lang"

interface Options {
  showPublished: boolean
  showUpdated: boolean
  showReadingTime: boolean
  publishedLabel: string
  updatedLabel: string
}

const defaultOptions: Options = {
  showPublished: true,
  showUpdated: true,
  showReadingTime: true,
  publishedLabel: "Published",
  updatedLabel: "Updated",
}

const format = (d: Date) =>
  d.toLocaleDateString("en-GB", { year: "numeric", month: "short", day: "numeric" })

// 200 words a minute, the usual reading speed.
const minutesToRead = (text: string) =>
  Math.max(1, Math.ceil(text.trim().split(/\s+/).length / 200))

export default ((userOpts?: Partial<Options>) => {
  const opts = { ...defaultOptions, ...userOpts }

  const PageDates: QuartzComponent = ({ fileData, displayClass }: QuartzComponentProps) => {
    if (!fileData.text) return null

    // Quartz fills a missing published date with today's, so check the property itself.
    const published = fileData.frontmatter?.published ? fileData.dates?.published : undefined
    const updated = fileData.dates?.modified

    return (
      <p class={classNames(displayClass, "content-meta", "page-dates")}>
        {opts.showPublished && published && (
          <span>
            {opts.publishedLabel}{" "}
            <time datetime={published.toISOString()}>{format(published)}</time>
          </span>
        )}
        {opts.showUpdated && updated && (
          <span>
            {opts.updatedLabel} <time datetime={updated.toISOString()}>{format(updated)}</time>
          </span>
        )}
        {opts.showReadingTime && <span>{minutesToRead(fileData.text)} min read</span>}
      </p>
    )
  }

  PageDates.css = `
.page-dates { margin-top: 0; color: var(--darkgray); }
.page-dates > span:not(:last-child)::after { content: "·"; margin: 0 0.4em; }
`
  return PageDates
}) satisfies QuartzComponentConstructor<Partial<Options> | undefined>
