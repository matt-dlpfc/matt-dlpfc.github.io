// Turns a Goodreads export into the data behind the Books page.
//
//   node scripts/books.mjs "C:/path/to/goodreads_library_export.csv"
//
// It writes, in site-pages/:
//   Library/<book title>.md     one small note per book: the rows of the table
//   Books.md                    the page, which shows Books.base
// It never touches site-pages/Books.base (views, filters, columns): edit that by hand.
//
// Then run  node scripts/publish.mjs  to add the pages to the preview.
// To refresh: export again from Goodreads (My Books > Import and export) and re-run.
//
// Only title, author, shelf, rating, month read, pages and year are used. Reviews, private
// notes and the "bought" shelves are never copied. Keep the CSV itself outside this folder.

import fs from "node:fs"
import path from "node:path"
import { fileURLToPath } from "node:url"

// Goodreads shelf name -> name on the site (used by the filters in Books.base).
// Books on a shelf that isn't listed here are left out.
const SHELVES = {
  "currently-reading": "Currently reading",
  read: "Read",
  "to-read": "Want to read",
  "might-wanna-read": "Might want to read",
  "did-not-finish": "Did not finish",
}

const PAGES = path.join(path.dirname(fileURLToPath(import.meta.url)), "..", "site-pages")
const LIBRARY = path.join(PAGES, "Library")

const csvPath = process.argv[2]
if (!csvPath || !fs.existsSync(csvPath)) {
  console.error('Give the path of the export: node scripts/books.mjs "C:/path/to/export.csv"')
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
    shelf: get("Exclusive Shelf"),
    properties: {
      title,
      subtitle,
      author: get("Author"),
      shelf: SHELVES[get("Exclusive Shelf")],
      rating: Number(get("My Rating")) || undefined,
      finished: get("Date Read").slice(0, 7).replace("/", "-") || undefined, // YYYY-MM, often empty
      pages: Number(get("Number of Pages")) || undefined,
      year: Number(get("Original Publication Year") || get("Year Published")) || undefined,
      goodreads: `https://www.goodreads.com/book/show/${id}`,
    },
  }
})

const shown = books.filter((b) => b.shelf in SHELVES && /^\d+$/.test(b.id))
const others = books.filter((b) => !shown.includes(b))

// Start from an empty Library, so books removed from Goodreads disappear here too.
fs.mkdirSync(LIBRARY, { recursive: true })
for (const f of fs.readdirSync(LIBRARY)) if (f.endsWith(".md")) fs.rmSync(path.join(LIBRARY, f))

// Named after the book, without characters that Windows or links can't handle.
const safe = (s) => tidy(s.replace(/[\\/:*?"<>|#^[\]]/g, " ")).replace(/[. ]+$/, "")
const used = new Set(["", "index"])
function fileName({ id, properties: { title, author } }) {
  // Two books with the same title: add the author, then the Goodreads number.
  const options = [title, `${title} (${author})`, `${title} (${id})`].map(safe)
  const name = options.find((n) => !used.has(n.toLowerCase())) ?? id
  used.add(name.toLowerCase())
  return `${name}.md`
}

for (const book of shown) {
  const { properties } = book
  const yaml = Object.entries(properties)
    .filter(([, v]) => v !== undefined)
    .map(([k, v]) => `${k}: ${JSON.stringify(v)}`)
  const { title, subtitle, author, goodreads } = properties
  const full = subtitle ? `${title}: ${subtitle}` : title
  fs.writeFileSync(
    path.join(LIBRARY, fileName(book)),
    `---\n${yaml.join("\n")}\n---\n\n${full}, by ${author}. [See it on Goodreads](${goodreads}).\n`,
  )
}

const today = new Date().toLocaleDateString("sv-SE") // YYYY-MM-DD
fs.writeFileSync(
  path.join(PAGES, "Books.md"),
  `---\ntitle: Books\nupdated: ${today}\n---\n\nMy Goodreads shelves. Click a column name to sort.\n\n![[Books.base]]\n`,
)

for (const [shelf, name] of Object.entries(SHELVES))
  console.log(`${name}: ${shown.filter((b) => b.shelf === shelf).length}`)
if (others.length)
  console.log(`Left out, shelf not listed in books.mjs: ${[...new Set(others.map((b) => b.shelf))].join(", ")}`)
console.log(`Wrote ${shown.length} of ${books.length} books to site-pages/Library/.`)
