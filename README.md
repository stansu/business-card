# Business Card Studio

[![tests](https://github.com/stansu/business-card/actions/workflows/test.yml/badge.svg)](https://github.com/stansu/business-card/actions/workflows/test.yml)

> 🌐 English | [繁體中文](README.zh-TW.md)

**Live: <https://stansu.github.io/business-card/>**

Manage your employee list in Excel, select the people you need, and batch-generate bilingual SVG business cards. Built as a pure frontend (Vite + vanilla JavaScript): all data is processed in the browser, there is no backend, and employee data is never uploaded anywhere.

![Business card preview](docs/preview.png)

## Output format

Each person gets **one SVG** (180 × 54 mm):

- The left half is the Chinese card (90 × 54 mm); the right half is the English card (90 × 54 mm).
- If no English name is filled in, only the Chinese card is generated and the right half stays blank.
- Filename: `{employee_id}_{name_zh}.svg`.

The company address is static text inside the template. Use **Download template → edit → upload** to change it; there is no need to type it in the form.

## Features

- **Excel import** — SheetJS reads `.xlsx / .xls / .csv`, detects Chinese or English column headers automatically, and shows the parsed rows in a table.
- **Search and selection** — live keyword filtering over Chinese name, English name and employee ID; per-row checkboxes plus a header checkbox that selects all currently filtered rows (with an indeterminate state).
- **Template management** — download the current SVG template and edit address, colours, or positions in Illustrator / Inkscape; upload the edited SVG and it is applied to every card and stored in the browser; one click restores the default template.
- **Batch download** — only selected employees are rendered, one file per person via `Blob` + `URL.createObjectURL`.
- **Guard rails** — warns instead of generating files when nobody is selected; hides the whole `Mobile` row when there is no phone; hides the `Fax` row when there is no fax; shrinks long names, emails and titles; XML-escapes `& < > " '` in names and company names.
- **Preview** — see the complete bilingual card immediately and download a single person from there.
- **Company information** — company name, phone, fax and website are editable online and stored in `localStorage`.

## Quick start

Requires Node.js 18+ (20 or 22 recommended).

```bash
npm install
npm run dev              # http://localhost:5173/dev.html
npm run build            # build dist/ (entry dev.html is renamed to index.html)
npm run preview          # preview the build
npm run build:standalone # regenerate the single-file index.html in the repo root
npm test                 # run the unit tests
```

### No Node? Open `index.html` directly

Download the repository ZIP, extract it, and double-click `index.html` in the root. No Node, no server — the same functionality as GitHub Pages. The single file is about 400 KB and bundles SheetJS plus a sample Excel file.

`index.html` is produced by `npm run build:standalone`; edit `dev.html` and `src/` and run it again to rebuild.

### Company PCs block `file://` uploads

Some browser policies do not allow file picking or drag-and-drop on `file://` pages. Use a local server instead; data still stays on your machine:

1. Double-click `start-server.bat` in the root (uses Windows PowerShell, no installation).
2. The browser opens <http://127.0.0.1:8787/>.
3. Close the black console window when done.

If port 8787 is busy, use `start-server.bat -Port 8788`. If `.bat` files are blocked by policy, use `python -m http.server 8787` or `npx serve . -l 8787`. The server binds to `127.0.0.1` only.

> `xlsx` in `package.json` points at the official SheetJS 0.20.3 tarball on their CDN (the 0.18.5 version on npm has known vulnerabilities). `npm install` / `npm ci` need access to `cdn.sheetjs.com`.

## Excel format

The first row is the header. All of these names (or aliases) are recognised, in any order; extra columns are ignored:

| Field | Accepted headers | Notes |
| --- | --- | --- |
| Employee ID | `工號`, `員工編號`, `employee_id`, `id` | used in the filename |
| Chinese name | `中文姓名`, `姓名`, `name_zh` | falls back to the English name |
| English name | `英文姓名`, `name_en`, `english_name` | required for the right-hand English card |
| Title | `職稱`, `職位`, `title` | Chinese card |
| English title | `英文職稱`, `title_en`, `english_title` | English card (optional) |
| Department | `部門`, `單位`, `dept` | optional |
| Extension | `分機`, `分機號碼`, `ext`, `extension` | appended to `Tel` |
| Mobile | `手機`, `行動電話`, `mobile`, `phone` | row hidden when blank |
| Email | `Email`, `電子郵件`, `e-mail`, `mail` | shown on both cards |

A sample file is included at `public/sample-employees.xlsx` and can also be downloaded from the site. It contains rows without phone, extension, and English name so the guard rails can be exercised.

## Templates (download / upload)

The **3 · Card template** section offers three actions:

1. **Download SVG template** — gets the current 180 × 54 mm template (`business-card-template.svg`).
2. **Upload custom template** — applies the edited SVG to every card.
3. **Restore default template** — removes the custom template.

The template is plain SVG and opens in Illustrator, Inkscape or Figma. **Keep the `{{...}}` placeholders**; they are replaced with employee data on upload:

| Placeholder | Content |
| --- | --- |
| `{{name_zh}}` | left-card name (uses the English name if there is no Chinese name) |
| `{{title_zh}}` | left-card title |
| `{{company_zh}}` | Chinese company name |
| `{{name_en}}` | right-card English name |
| `{{title_en}}` | right-card English title |
| `{{company_en}}` | English company name |
| `{{tel_line}}` | `Tel 886 2 1234 5678 ext 233` |
| `{{fax}}` | fax |
| `{{phone}}` | mobile |
| `{{email}}` | email |
| `{{website}}` | website |

Conditional blocks remove the whole block (including the enclosing `<text>`) when false:

```xml
{{#if has_english}} … {{/if}}   show the right card only when both names exist
{{#if has_phone}} … {{/if}}     hide when there is no mobile
{{#if has_fax}} … {{/if}}       hide when there is no fax
```

Font sizes shrink with name length via the `data-size` attribute. Delete a `<text>`'s `data-size` attribute to keep a fixed size. Custom templates are stored in `localStorage` (`business-card-template-v1`); another computer or an incognito window falls back to the default. Templates may not contain `<script>` or event attributes.

## Deploy to GitHub Pages

1. Create a GitHub repository and push this folder to `main`.
2. Repository **Settings → Pages → Build and deployment**, Source: **GitHub Actions**.
3. Every push to `main` runs `npm ci`, `npm run build` in `.github/workflows/deploy.yml` and publishes `dist/`.
4. The URL is `https://<user>.github.io/<repo>/`.

`vite.config.js` uses `base: './'`, so the site works at any sub-path without hard-coding the repository name.

## Project structure

```
index.html                     single-file build (generated; do not edit by hand)
dev.html                       Vite dev entry (page shell)
start-server.bat               Windows local server for blocked file:// uploads
src/
  main.js                      import flow, search, selection, download, preview, template management
  excel.js                     SheetJS parsing, header detection, column aliases
  templates.js                 SVG template, nested condition engine, font sizing, filename rules
  style.css                    styles
public/sample-employees.xlsx   sample employee list
docs/preview.png               README preview
scripts/                       build and local-server helpers
tests/                         node:test unit tests
.github/workflows/deploy.yml   GitHub Pages deployment
.github/workflows/test.yml     CI tests
```

## Printing notes

- The template is 180 × 54 mm (two 90 × 54 mm cards side by side) **without bleed**. Ask the printer to add bleed, or wrap it with 3 mm (`viewBox="-3 -3 186 60"`) and add a background.
- There is no cut line between the cards; add your own if needed.
- Text uses system fonts (Noto Sans TC / Microsoft JhengHei / PingFang) and is not converted to outlines. Before printing, outline the text in Illustrator or Inkscape.
- When downloading multiple files, the browser may ask for permission to allow multiple downloads.

## FAQ

**The leading zero of a mobile number disappeared in Excel?**  
Excel treats `0912345678` as a number. Format the column as text, or enter it with spaces (`0912 345 678`). The app also restores the leading zero for 9-digit `9xxxxxxxx` values.

**The uploaded template has no effect?**  
Check that it is a complete `.svg`, still contains `{{name_zh}}` or `{{name_en}}`, and that the text has not been converted to outlines.

**Can this be a Vue 3 app?**  
The DOM operations in `main.js` are concentrated in the bottom half; `excel.js` and `templates.js` are pure functions and can be reused. Replace `main.js` with a Vue implementation without changing the template or parsing logic.

**Where is company information stored?**  
In `localStorage` (key `business-card-brand-v3`); nothing is uploaded. Another computer or incognito mode falls back to defaults.

## Tests

```bash
npm test
```

14 tests (`node --test`) cover XML escaping, the template engine (nested and auto-closed conditionals), template validation, card rendering, conditional rows, filename rules, and Excel/CSV import including leading-zero repair.

```
tests/templates.test.js   templates, engine, rendering, filenames
tests/excel.test.js       sample XLSX, CSV aliases, errors
```

CI runs on Node 22 in `.github/workflows/test.yml`.

## License

No license file yet. See the repository for the current status.
