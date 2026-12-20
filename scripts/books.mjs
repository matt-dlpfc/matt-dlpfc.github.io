// Brings a Goodreads export into the vault, as public book notes.
//
//   node scripts/books.mjs "C:/path/to/export.csv"           preview: says what would change
//   node scripts/books.mjs "C:/path/to/export.csv" --write   really changes the vault
//
// Use --write only after Matteo agrees, each time: the vault is his (see CLAUDE.md).
//
// The vault holds the originals, all editable in Obsidian:
//   Public/Books.md                  the page
//   Public/Books.base                the table: views, filters, columns
//   Public/Books/Title (Author).md   one note per book
// This script creates what is missing. In a book note that already exists it changes only
// `shelf`, `rating` and `finished`, and only when Goodreads has a value; the text and all other
// properties stay as they are. It never deletes, moves or renames a note, and never changes
// Books.base. Notes are recognised by their `goodreads` link, so they can be renamed.
//
// Reviews, private notes and the "bought" shelves are never copied. Keep the CSV outside this
// folder. Then publish as usual, with scripts/publish.mjs.

import fs from "node:fs"
import path from "node:path"

// Goodreads shelf name -> name on the site (used by the filters in Books.base).
// Books on a shelf that isn't listed here are left out.
const SHELVES = {
  "currently-reading": "Currently reading",
  read: "Read",
  "to-read": "Want to read",
  "might-wanna-read": "Might want to read",
  "did-not-finish": "Did not finish",
}
const REFRESHED = ["shelf", "rating", "finished"]

const VAULT = process.env.VAULT || "C:/Users/Matteo/Documents/Matteo Simple Brain"
const PUBLIC = path.join(VAULT, "Public")
const BOOKS = path.join(PUBLIC, "Books")

const args = process.argv.slice(2)
const write = args.includes("--write")
const csvPath = args.find((a) => !a.startsWith("--"))
if (!csvPath || !fs.existsSync(csvPath)) {
  console.error('Give the path of the export: node scripts/books.mjs "C:/path/to/export.csv"')
  process.exit(1)
}
if (!fs.existsSync(PUBLIC)) {
  console.error(`No Public/ folder in the vault (${PUBLIC}).`)
  process.exit(1)
}

// CSV with quoted fields, which may contain commas, line breaks and "" for a quote.
function parseCsv(text) {
  const rows = []
  let row = []
  let cell = ""
  let quoted = false
  for (let i = 0; i < text.length; i++) {
    const c = text[i]
    if (quoted) {
      if (c !== '"') cell += c
      else if (text[i + 1] === '"') (cell += '"'), i++
      else quoted = false
    } else if (c === '"') quoted = true
    else if (c === ",") row.push(cell), (cell = "")
    else if (c === "\n") row.push(cell), rows.push(row), (row = []), (cell = "")
    else if (c !== "\r") cell += c
  }
  if (cell || row.length) rows.push([...row, cell])
  return rows.filter((r) => r.length > 1)
}

const [header, ...rows] = parseCsv(fs.readFileSync(csvPath, "utf8").replace(/^\uFEFF/, ""))
const COLUMNS = ["Book Id", "Title", "Author", "My Rating", "Date Read", "Exclusive Shelf"]
const missing = COLUMNS.filter((c) => !header?.includes(c))
if (missing.length) {
  console.error(`This doesn't look like a Goodreads export. Missing columns: ${missing.join(", ")}`)
  process.exit(1)
}

const tidy = (s) => s.replace(/\s+/g, " ").trim()
const books = rows.map((r) => {
  const get = (c) => tidy(r[header.indexOf(c)] ?? "")
  const full = get("Title").replace(/ \((?:[^()]*#[\d.]+|[^()]* Edition)\)$/, "") // series, edition
  const [, title, subtitle] = full.match(/^(.+?)(?:: (.+))?$/) ?? [, full]
  const id = get("Book Id")
  return {
    id,
    full,
    author: get("Author"),
    goodreadsShelf: get("Exclusive Shelf"),
    properties: {
      title,
      subtitle,
      authors: [get("Author")],
      shelf: SHELVES[get("Exclusive Shelf")],
      rating: Number(get("My Rating")) || undefined,
      finished: get("Date Read").slice(0, 7).replace("/", "-") || undefined, // YYYY-MM, often empty
      pages: Number(get("Number of Pages")) || undefined,
      year: Number(get("Original Publication Year") || get("Year Published")) || undefined,
      goodreads: `https://www.goodreads.com/book/show/${id}`,
      draft: false, // every public note has it; only set on new notes, so Matteo's `true` stays
    },
  }
})
const shown = books.filter((b) => b.goodreadsShelf in SHELVES && /^\d+$/.test(b.id))
const others = books.filter((b) => !shown.includes(b))

function walk(dir, out = []) {
  if (!fs.existsSync(dir)) return out
  for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
    if ([".git", ".obsidian", ".trash", "node_modules"].includes(e.name)) continue
    const p = path.join(dir, e.name)
    if (e.isDirectory()) walk(p, out)
    else if (e.name.endsWith(".md")) out.push(p)
  }
  return out
}

// ---------- Properties at the top of a note -------------------
const FRONTMATTER = /^---\r?\n([\s\S]*?)\r?\n---(?=\r?\n|$)/
const propertyLines = (key) => new RegExp(`^${key}:[^\\r\\n]*(?:\\r?\\n[ \\t]*- [^\\r\\n]*)*`, "m")

function readProperty(text, key) {
  const value = text.match(FRONTMATTER)?.[1].match(propertyLines(key))?.[0].slice(key.length + 1)
  return value?.replace(/[\r\n]+[ \t]*- /, "").trim().replace(/^(["'])(.*)\1$/, "$2")
}

function setProperty(text, key, value) {
  return text.replace(FRONTMATTER, (block, inside) => {
    const line = `${key}: ${JSON.stringify(value)}`
    const next = propertyLines(key).test(inside)
      ? inside.replace(propertyLines(key), () => line)
      : `${inside}\n${line}`
    return block.replace(inside, () => next)
  })
}

// ---------- File names: "Title (Author).md" -------------------
// Always with the author, without characters that Windows or links can't handle, and
// unique in the whole vault (a clash gets the Goodreads number too).
const safe = (s) => tidy(s.replace(/[\\/:*?"<>|#^[\]]/g, " ")).replace(/[. ]+$/, "")
const usedNames = new Set(walk(VAULT).map((f) => path.basename(f, ".md").toLowerCase()))
function fileName({ id, author, properties: { title } }) {
  let name = safe(`${title} (${author})`)
  if (usedNames.has(name.toLowerCase())) name = safe(`${title} (${author}, ${id})`)
  usedNames.add(name.toLowerCase())
  return `${name}.md`
}

// ---------- Compare the export with the vault -----------------
const idOf = (link) => link?.match(/goodreads\.com\/(?:[a-z]+\/)?book\/show\/(\d+)/)?.[1]
const existing = new Map() // Goodreads number -> { file, text }
for (const file of walk(BOOKS)) {
  const text = fs.readFileSync(file, "utf8")
  const id = idOf(readProperty(text, "goodreads"))
  if (id) existing.set(id, { file, text })
}

const writes = [] // [file, text]
let added = 0
let changed = 0
for (const book of shown) {
  const { id, full, author, properties } = book
  const note = existing.get(id)
  if (!note) {
    const name = fileName(book)
    const yaml = Object.entries(properties)
      .filter(([, v]) => v !== undefined)
      .map(([k, v]) => (Array.isArray(v) ? `${k}:\n${v.map((x) => `  - ${JSON.stringify(x)}`).join("\n")}` : `${k}: ${JSON.stringify(v)}`))
    writes.push([
      path.join(BOOKS, name),
      `---\n${yaml.join("\n")}\n---\n\n${full}, by ${author}. [See it on Goodreads](${properties.goodreads}).\n`,
    ])
    added++
    console.log(`  new: ${name}`)
    continue
  }
  let text = note.text
  const changes = []
  for (const key of REFRESHED) {
    const before = readProperty(text, key)
    if (properties[key] === undefined || String(properties[key]) === before) continue
    text = setProperty(text, key, properties[key])
    changes.push(`${key} ${before || "(empty)"} -> ${properties[key]}`)
  }
  if (!changes.length) continue
  writes.push([note.file, text])
  changed++
  console.log(`  changed: ${path.basename(note.file)}: ${changes.join(", ")}`)
}

// The page: created once. Later only its `updated` date changes, when a book changed.
const today = new Date().toLocaleDateString("sv-SE") // YYYY-MM-DD
const page = path.join(PUBLIC, "Books.md")
if (!fs.existsSync(page))
  writes.push([
    page,
    `---\ntitle: Books\nupdated:\n  - ${today}\ndraft: false\n---\n\nMy Goodreads shelves. Click a column name to sort.\n\n![[Books.base]]\n`,
  ])
else if (writes.length) {
  const text = fs.readFileSync(page, "utf8")
  writes.push([page, text.replace(FRONTMATTER, (b) => b.replace(propertyLines("updated"), `updated:\n  - ${today}`))])
}

const ids = new Set(shown.map((b) => b.id))
for (const [id, { file }] of existing)
  if (!ids.has(id)) console.log(`  not in this export, left alone: ${path.basename(file)}`)
if (others.length)
  console.log(`Left out, shelf not listed in books.mjs: ${[...new Set(others.map((b) => b.goodreadsShelf))].join(", ")}`)
if (!fs.existsSync(path.join(PUBLIC, "Books.base"))) console.log("Note: Public/Books.base is missing, so the page has no table.")

if (write) {
  fs.mkdirSync(BOOKS, { recursive: true })
  for (const [file, text] of writes) fs.writeFileSync(file, text)
}
console.log(`${shown.length} books: ${added} new, ${changed} changed, ${shown.length - added - changed} as they were.`)
if (!write) console.log("Preview only, nothing was written. Add --write to apply.")
