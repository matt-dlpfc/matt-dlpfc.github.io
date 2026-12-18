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

const config = await loadQuartzConfig()
export default config
export const layout = await loadQuartzLayout()
