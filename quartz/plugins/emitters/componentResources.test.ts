import assert from "node:assert/strict"
import { readFileSync } from "node:fs"
import test, { describe } from "node:test"
import { createContext, runInContext, runInNewContext } from "node:vm"

// Exercise the actual generated script without importing the emitter's SCSS
// and inline-script assets into Node or copying its counting implementation.
// Cut out as text because TypeScript 7 has no JavaScript parser API.
const source = readFileSync(new URL("./componentResources.ts", import.meta.url), "utf8")
const marker = "window.goatcounter = {"
const markerIndex = source.indexOf(marker)
assert.notEqual(markerIndex, -1, "GoatCounter script template must exist")
assert.equal(source.lastIndexOf(marker), markerIndex, "expected a single GoatCounter script")
const template = source.slice(
  source.lastIndexOf("`", markerIndex),
  source.indexOf("`", markerIndex) + 1,
)

type Pageview = { path: string; title?: string }
type Script = {
  textContent: string
  src: string
  defer: boolean
  attributes: Record<string, string>
  onload?: () => void
  setAttribute: (name: string, value: string) => void
}

function setup(
  analytics = { websiteId: "example", host: undefined, scriptSrc: undefined } as {
    websiteId: string
    host?: string
    scriptSrc?: string
  },
) {
  const calls: Pageview[] = []
  const scripts: Script[] = []
  const location = { pathname: "/a" }
  const document = Object.assign(new EventTarget(), {
    title: "Page A",
    createElement: (): Script => ({
      textContent: "",
      src: "",
      defer: false,
      attributes: {},
      setAttribute(name: string, value: string) {
        this.attributes[name] = value
      },
    }),
    head: {
      appendChild(script: Script) {
        scripts.push(script)
        if (script.textContent) runInContext(script.textContent, context)
      },
    },
  })
  const context = createContext({ document, location })
  context.window = context
  // the emitter writes config values with this helper (JSON string literals)
  const js = (value: unknown) => JSON.stringify(String(value)).replace(/</g, "\\u003c")
  const script = runInNewContext(template, { analytics, js })
  runInContext(script, context)

  return {
    calls,
    scripts,
    context,
    navigate(path: string, title: string) {
      location.pathname = path
      document.title = title
      document.dispatchEvent(new Event("nav"))
    },
    load() {
      context.goatcounter.count = (pageview: Pageview) => {
        calls.push({ path: pageview.path, title: pageview.title ?? document.title })
      }
      scripts.find((script) => script.src)!.onload!()
    },
  }
}

describe("GoatCounter pageviews", () => {
  test("counts the initial nav once when the script loads first", () => {
    const counter = setup()
    counter.load()
    counter.navigate("/a", "Page A")
    assert.deepEqual(counter.calls, [{ path: "/a", title: "Page A" }])
  })

  test("counts the initial nav once when navigation happens first", () => {
    const counter = setup()
    counter.navigate("/a", "Page A")
    assert.deepEqual(counter.calls, [])
    counter.load()
    assert.deepEqual(counter.calls, [{ path: "/a", title: "Page A" }])
  })

  test("preserves paths, titles, and return visits while the script is loading", () => {
    const counter = setup()
    counter.navigate("/a", "Page A")
    counter.navigate("/b", "Page B")
    counter.navigate("/a", "Page A")
    assert.deepEqual(counter.calls, [])
    counter.load()
    assert.deepEqual(counter.calls, [
      { path: "/a", title: "Page A" },
      { path: "/b", title: "Page B" },
      { path: "/a", title: "Page A" },
    ])
  })

  test("counts later navigations without replaying the pending visits", () => {
    const counter = setup()
    counter.navigate("/a", "Page A")
    counter.load()
    counter.navigate("/b", "Page B")
    counter.navigate("/a", "Page A")
    assert.deepEqual(counter.calls, [
      { path: "/a", title: "Page A" },
      { path: "/b", title: "Page B" },
      { path: "/a", title: "Page A" },
    ])
  })

  test("retains automatic-count suppression and custom script/endpoint settings", () => {
    const counter = setup({
      websiteId: "garden",
      host: "stats.example.com",
      scriptSrc: "/analytics/count.js",
    })
    assert.equal(counter.context.goatcounter.no_onload, true)
    const script = counter.scripts.find((script) => script.src)!
    assert.equal(script.src, "/analytics/count.js")
    assert.equal(script.defer, true)
    assert.equal(script.attributes["data-goatcounter"], "https://garden.stats.example.com/count")
    counter.load()
    assert.equal(counter.context.goatcounter.endpoint, "https://garden.stats.example.com/count")
  })

  test("config values stay data: quotes and template syntax can't break out (#2571)", () => {
    const hostile = 'x"; globalThis.pwned = 1; "`${globalThis.pwned2 = 1}</script>'
    const counter = setup({ websiteId: hostile, host: undefined, scriptSrc: hostile })
    assert.equal(counter.context.pwned, undefined)
    assert.equal(counter.context.pwned2, undefined)
    assert.equal(counter.scripts.find((script) => script.src)!.src, hostile)
  })
})
