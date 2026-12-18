import { componentRegistry } from "./quartz/components/registry"
import PageDates from "./quartz/components/PageDates"
import { QuartzPluginData } from "./quartz/plugins/vfile"
import { loadQuartzConfig, loadQuartzLayout } from "./quartz/plugins/loader/config-loader"

// Matteo's additions. They must come before loadQuartzConfig().

// Show "Published … · Updated …" under the title, in place of the stock content-meta line.
// Its options and position are still set in quartz.config.yaml, under content-meta.
componentRegistry.register("@quartz-community/content-meta", PageDates, "local")

// "Latest writing" lists only notes that have a `published:` property, and never the homepage.
componentRegistry.setOptionOverrides("@quartz-community/recent-notes", {
  filter: (f: QuartzPluginData) => f.slug !== "index" && Boolean(f.frontmatter?.published),
})

// In the Explorer, show Books as one page, without the 87 book notes and the base behind it.
// These functions run in the visitor's browser, so they can't use anything defined outside them.
type ExplorerNode = { slugSegments: string[]; children: unknown[] }
componentRegistry.setOptionOverrides("@quartz-community/explorer", {
  filterFn: (node: ExplorerNode) =>
    !["tags", "books.base"].includes(node.slugSegments.join("/").toLowerCase()),
  mapFn: (node: ExplorerNode) => {
    if (node.slugSegments.join("/").toLowerCase() === "books") node.children = []
  },
})

const config = await loadQuartzConfig()
export default config
export const layout = await loadQuartzLayout()
