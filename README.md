<!--suppress HtmlDeprecatedAttribute -->
<p align="center">
  <a href="https://medomicslab.com/">
    <img src="docs/assets/banner/medomicslab-website-header.webp" width="100%" alt="MEDomicsLab Website banner with previews of the lab’s website">
  </a>
</p>

<p align="center"><strong>The official website for MEDomicsLab’s research, software, and resources.</strong></p>

<p align="center">
  <img src="https://img.shields.io/badge/React-18-blue" alt="React 18">
  <img src="https://img.shields.io/badge/Vite-5-blue" alt="Vite 5">
  <img src="https://img.shields.io/badge/Tailwind_CSS-4-blue" alt="Tailwind CSS 4">
  <a href="https://github.com/MEDomicsLab/MEDomicsLab-website/actions/workflows/ci.yml"><img src="https://github.com/MEDomicsLab/MEDomicsLab-website/actions/workflows/ci.yml/badge.svg?branch=main" alt="CI status on main"></a>
  <a href="#license"><img src="https://img.shields.io/badge/License-MIT-blue" alt="MIT license"></a>
</p>

<p align="center">
  <img src="docs/assets/icons/lucide/house.svg" width="20" height="20" alt="" align="absmiddle">&nbsp;<a href="https://medomicslab.com/">Live Website</a>
  &nbsp;&nbsp;·&nbsp;&nbsp;
  <img src="docs/assets/icons/lucide/badge-plus.svg" width="20" height="20" alt="" align="absmiddle">&nbsp;<a href="#how-to-add-content-user-friendly">Add Content</a>
  &nbsp;&nbsp;·&nbsp;&nbsp;
  <img src="docs/assets/icons/lucide/terminal.svg" width="20" height="20" alt="" align="absmiddle">&nbsp;<a href="#running-the-site-locally">Run Locally</a>
</p>

## <a id="how-to-add-content-user-friendly"></a><img src="docs/assets/icons/lucide/badge-plus.svg" width="32" alt="" /> How To Add Content (User-Friendly)

> [!TIP]
> This is the simple, no-code way to add or update lab content. Choose the matching form at [**Issues → New issue**](https://github.com/MEDomicsLab/MEDomicsLab-website/issues/new/choose), fill it in, and submit it. The automation validates your details and opens a draft pull request for a maintainer to review and merge—no local setup required.

<details>
<summary><strong><img src="docs/assets/icons/lucide/users-round.svg" width="18" alt="" align="absmiddle" />&nbsp;&nbsp;Add a team member</strong></summary>

<br>

Use the `Add a new team member` template.

What you'll need before opening the issue:

- A square portrait photo, **at least 512×512 pixels**, JPG or PNG. Drag it into the _Portrait photo_ field, or paste a public URL.
- A URL slug like `firstname-lastname`, lowercase, hyphenated. This becomes `/team/<slug>` on the site.
- The cohort the person belongs to. Free text, but check [`src/data/team.json`](./src/data/team.json) first to keep cohort names consistent (`Current`, `Past members`, `Lab Principal Investigator`, etc.).

The automation will:

1. Download the portrait you uploaded.
2. Generate the 12 responsive avatar variants (80, 128, 160, 256 px in AVIF, WebP, and JPG/PNG fallback).
3. Insert the entry into the right cohort in `src/data/team.json`.
4. Open a draft PR.

Leave optional fields blank when unknown. Fill every required field with the actual details.

</details>

<details>
<summary><strong><img src="docs/assets/icons/lucide/book-open-text.svg" width="18" alt="" align="absmiddle" />&nbsp;&nbsp;Add a publication</strong></summary>

<br>

Use the `Add a new publication` template.

A publication entry needs:

- A title, comma-separated authors, a venue, the publication date, and the display year.
- A _kind_ picked from the dropdown (`Journal Papers`, `Conference Papers`, `Preprints`). Use the event form for conference abstracts and talks, and the poster form for the Posters gallery.
- A public DOI, publisher, or preprint URL. The entry opens this URL directly.

The automation appends the entry to the matching year bucket in [`src/data/publications.json`](./src/data/publications.json).

Important to recall: if the paper has lab member co-authors, write their names exactly as they appear in `src/data/team.json` so the paper appears on their team profiles.

</details>

<details>
<summary><strong><img src="docs/assets/icons/lucide/calendar-days.svg" width="18" alt="" align="absmiddle" />&nbsp;&nbsp;Add an event</strong></summary>

<br>

Use the `Add an event` template.

Cover at minimum:

- Title (e.g. `Thesis Defense: ...`).
- Slug, usually prefixed with the date (`2026-05-15-msc-defense-x`).
- _Event kind_ from the dropdown (thesis defense, symposium, workshop, talk, lab meeting, outreach, other).
- A sourced start date (`YYYY-MM-DD`), or a listing month (`YYYY-MM`) when the exact day is unknown. The listing month only sets the timeline group.
- Optional end date for multi-day events, and venue when explicitly known. Keep meeting links in the body.
- Contributors / speakers, comma-separated, lab spelling.

Event details live in [`src/data/events.json`](./src/data/events.json) and appear in the right-hand sidebar: `date`, optional `endDate`, `kind` (falling back to `category`), and `venue`. The sidebar shows a date only when an exact date is available. News entries can store an exact `date`, or use an `event` object with any known `date`, `kind`, and `venue` (plus optional `endDate`, which requires `date`) for event recaps. News dates are added only when the source text, title, or imagery states them. Contributors appear underneath. The submission form saves event dates, kind, and location (as `venue`) automatically. Keep time, registration, links, description, abstract, agenda, and media in `src/content/community/events/<slug>.md`, which supports HTML and standard Markdown images. Add each photo in its own paragraph to display full-width images with rounded corners, as in the latest Mila news post.

</details>

<details>
<summary><strong>Add a research poster</strong></summary>

<br>

Use the `Add a poster` template for the Community Posters gallery.

- The poster title, a unique slug, and the event date in ISO format. If the event is unknown, use the poster's creation date and leave the venue blank.
- The venue and optional end date, along with the credited authors, presenters, supervisors or team members. Use names from `src/data/team.json` for lab members.
- A single-page PDF, up to 10 MB when uploaded. An existing PDF under `/publications/` can also be reused by pasting its public path.

The automation generates a WebP preview, saves uploaded PDFs under `public/publications/posters/`, and inserts the poster into [`src/data/posters.json`](./src/data/posters.json) in reverse chronological order. A maintainer reviews the draft PR before merging. Submit a separate event issue if the event also needs an entry on the calendar.

</details>

<details>
<summary><strong><img src="docs/assets/icons/lucide/newspaper.svg" width="18" alt="" align="absmiddle" />&nbsp;&nbsp;Add a news post</strong></summary>

<br>

Use the `Add a news post` template.

You'll need:

- A one-sentence headline.
- A slug prefixed with the publish date (`2026-04-24-symposium-recap`).
- The planned website publish date in ISO format. This sets the timeline group only.
- An optional **Date to display**, supported by the source text, title, or images. Leave unknown dates blank.
- For event news, optional event kind, venue, and end date. These appear in the sidebar.
- Comma-separated contributors. Lab spelling, again.
- A markdown body. The listing card shows the title only, so the opening paragraph here is what readers see first when they click through.

The automation adds the entry to [`src/data/news.json`](./src/data/news.json) and writes the body to `src/content/community/news/<slug>.md`.

Important to recall: drag and drop images (PNG, JPG, GIF, WebP) and PDFs straight into the content field, at most 10 MB each. The automation copies them into the PR, images under `public/images/albums/<slug>/` and PDFs under `public/publications/<slug>/`, and rewrites the links to point at those copies. The same applies to events. Files in the "Images / attachments for maintainer review" field are not copied. Maintainers: set the optional `ATTACHMENTS_TOKEN` repository secret (a personal access token with read access to this repository) so PDFs download at once; without it, the workflow waits for GitHub to publish them.

</details>

<details>
<summary><strong><img src="docs/assets/icons/lucide/info.svg" width="18" alt="" align="absmiddle" />&nbsp;&nbsp;What if I made a typo?</strong></summary>

<br>

Edit the issue. The workflow re-runs on every edit and updates (or replaces) the draft PR. If validation fails, the bot leaves a comment listing the schema errors and labels the issue `needs-changes`. Fix, save, the comment goes away, the PR appears.

</details>

<details>
<summary><strong><img src="docs/assets/icons/lucide/braces.svg" width="18" alt="" align="absmiddle" />&nbsp;&nbsp;For Developers: Edit Data JSON</strong></summary>

<br>

This is for maintainers and anyone who has cloned the repository locally. Every page on the site reads from a JSON file (sometimes plus markdown). Edit the JSON, run `npm run check`, push.

<details>
<summary><strong><img src="docs/assets/icons/lucide/users-round.svg" width="18" alt="" align="absmiddle" />&nbsp;&nbsp;Team: <code>src/data/team.json</code></strong></summary>

<br>

- **Schema:** [`src/data/_schemas/team.schema.json`](./src/data/_schemas/team.schema.json)
- **Page:** `TeamPage`, `TeamMemberDetailPage`
- **Avatars:** 12 variants per member under `public/images/team/<slug>/avatar-{80,128,160,256}.{avif,webp,jpg|png}`. Generate them with `sharp` or use the issue automation.

Top-level array of cohorts. Each cohort has a `year` (the cohort label, not a date) and a `members` array. Each member needs `name`, `slug`, `position`, `image` (path to the 256 base file). Socials, education, and biography are optional.

After editing run:

```bash
npm run lint:schemas    # validates JSON
npm run lint:avatars    # checks the 12-file matrix per slug
```

</details>

<details>
<summary><strong><img src="docs/assets/icons/lucide/book-open-text.svg" width="18" alt="" align="absmiddle" />&nbsp;&nbsp;Publications: <code>src/data/publications.json</code></strong></summary>

<br>

- **Schema:** [`src/data/_schemas/publications.schema.json`](./src/data/_schemas/publications.schema.json)
- **Pages:** Publications and team profiles.

Top-level array grouped by `year` (string). Each item has a stable `slug`, a `contributors` array, a `type` enum, and a direct publication `link`. Existing `/publications/<slug>` URLs redirect to the source.

</details>

<details>
<summary><strong><img src="docs/assets/icons/lucide/newspaper.svg" width="18" alt="" align="absmiddle" />&nbsp;&nbsp;News: <code>src/data/news.json</code></strong></summary>

<br>

- **Schema:** [`src/data/_schemas/news.schema.json`](./src/data/_schemas/news.schema.json)
- **Template:** [`src/content/_templates/news.md`](./src/content/_templates/news.md)
- **Pages:** `CommunityListPage` (`/community/news`), `CommunityItemDetailPage`.

Year → months → items. Each item references a markdown file under `src/content/community/news/`.

</details>

<details>
<summary><strong><img src="docs/assets/icons/lucide/calendar-days.svg" width="18" alt="" align="absmiddle" />&nbsp;&nbsp;Events: <code>src/data/events.json</code></strong></summary>

<br>

- **Schema:** [`src/data/_schemas/events.schema.json`](./src/data/_schemas/events.schema.json)
- **Template:** [`src/content/_templates/event.md`](./src/content/_templates/event.md)
- **Pages:** `CommunityListPage` (`/community/events`), `CommunityItemDetailPage`.

Same year/month grouping as news. Store event logistics in JSON using the optional `date`, `endDate`, `kind`, and `venue` fields. The detail page displays them above the researchers; Markdown holds times, links, and the event's main content.

</details>

<details>
<summary><strong><img src="docs/assets/icons/lucide/flask-conical.svg" width="18" alt="" align="absmiddle" />&nbsp;&nbsp;Research projects & tracks</strong></summary>

<br>

- **Projects:** [`src/data/research-projects.json`](./src/data/research-projects.json) ([schema](./src/data/_schemas/research-projects.schema.json))
- **Tracks:** [`src/data/research-tracks.json`](./src/data/research-tracks.json) ([schema](./src/data/_schemas/research-tracks.schema.json))

A research project belongs to one or more tracks. Tracks are defined as a flat object keyed by track name; projects reference tracks by that key.

A project's `researchers` list holds team member slugs from `team.json`; they link to their profiles. Researchers who are not on the team go in the optional `externalResearchers` list. Each entry is either a full name or an object with an optional link to the person's external profile and their affiliation:

```json
"externalResearchers": [
  "John Doe",
  { "name": "Jane Roe", "url": "https://orcid.org/0000-0000-0000-0000", "affiliation": "Placeholder University" }
]
```

They appear after the team members in the project's sidebar with an "External" tag. The name links to `url` (in a new tab) when one is given, and the affiliation shows under the name.

</details>

<details>
<summary><strong><img src="docs/assets/icons/lucide/book-open-text.svg" width="18" alt="" align="absmiddle" />&nbsp;&nbsp;Courses: <code>src/data/courses.json</code></strong></summary>

<br>

- **Schema:** [`src/data/_schemas/courses.schema.json`](./src/data/_schemas/courses.schema.json)
- **Template:** [`src/content/_templates/course.md`](./src/content/_templates/course.md)
- **Page:** `CoursesPage`, `CourseDetailPage`.

Each course has a `slug`, `title`, `summary`, instructor list, and optional links to syllabus / official course page.

</details>

<details>
<summary><strong><img src="docs/assets/icons/lucide/house.svg" width="18" alt="" align="absmiddle" />&nbsp;&nbsp;Homepage: <code>src/data/home.json</code></strong></summary>

<br>

- **Schema:** [`src/data/_schemas/home.schema.json`](./src/data/_schemas/home.schema.json)
- **Page:** `HomePage`.

**Update Featured Publications.** Edit `sections.featuredPublications` in [`src/data/home.json`](./src/data/home.json) directly and open a regular pull request. The publication issue form only updates the main catalogue.

1. Keep exactly four entries. Their order in the array sets the panel order. The first panel opens by default.
2. For each entry, set `title`, `venue`, `year` (a four-digit string), `type` (`Journal Paper`, `Conference Paper`, or `Preprint`), `abstract`, and `link`.
3. Use `\n\n` between paragraphs in the abstract string and Markdown for bold or italics. Set `link` to the public DOI, publisher, or preprint URL opened by **Read publication**.
4. Run `npm run lint:schemas` and preview the homepage to check the order, abstracts, and links.

This selection is independent of the publication dates and entries in `publications.json`.

</details>

<details>
<summary><strong><img src="docs/assets/icons/lucide/compass.svg" width="18" alt="" align="absmiddle" />&nbsp;&nbsp;Vision: <code>src/data/vision.json</code></strong></summary>

<br>

- **Schema:** [`src/data/_schemas/vision.schema.json`](./src/data/_schemas/vision.schema.json)
- **Page:** `VisionPage`.

Edit the research vision, clinical translation premises, three research axes, current work, and selected publications here. Citation codes such as `[JA1, CP2]` in axis paragraphs link to the corresponding publication entries.

</details>

<details>
<summary><strong><img src="docs/assets/icons/lucide/folder-tree.svg" width="18" alt="" align="absmiddle" />&nbsp;&nbsp;Layout & navigation: <code>src/data/layout.json</code></strong></summary>

<br>

- **Schema:** [`src/data/_schemas/layout.schema.json`](./src/data/_schemas/layout.schema.json)

Navbar items, footer columns, contact block, social links. Adding or reordering a top-level page only needs an edit here plus a route registration in `src/App.jsx`.

</details>

<details>
<summary><strong><img src="docs/assets/icons/lucide/database.svg" width="18" alt="" align="absmiddle" />&nbsp;&nbsp;Theme: <code>src/data/theme.json</code></strong></summary>

<br>

- **Schema:** [`src/data/_schemas/theme.schema.json`](./src/data/_schemas/theme.schema.json)

CSS custom properties consumed by Tailwind v4 and the design tokens. The website's blue is `--tertiary: #3c5280`, also used for these badges. The primary accent uses `var(--neue-paper)`, while the dark background is `#1a1a1a`. Edit the corresponding variables here to adjust the theme.

</details>

</details>

## <a id="running-the-site-locally"></a><img src="docs/assets/icons/lucide/terminal.svg" width="32" alt="" /> Running the Site Locally

```bash
node --version       # Node 20.x is the target. Anything older is unsupported.
git clone git@github.com:simonprovost/medomicslab.git
cd medomicslab
npm install
npm run dev          # vite dev server, http://localhost:5173
npm run build        # production build to dist/
npm run preview      # serve built dist/
```

<details>
<summary><strong><img src="docs/assets/icons/lucide/shield-check.svg" width="18" alt="" align="absmiddle" />&nbsp;&nbsp;Quality gates</strong></summary>

<br>

```bash
npm run check        # ESLint, Prettier, markdownlint, knip, schemas, internal links, licences
npm run check:full   # everything in `check` plus production build, size-limit, and full link crawl
npm run lhci         # Lighthouse CI audit of performance, accessibility, best practices, and SEO
```

</details>

<details>
<summary><strong><img src="docs/assets/icons/lucide/flask-conical.svg" width="18" alt="" align="absmiddle" />&nbsp;&nbsp;Tests</strong></summary>

<br>

```bash
npm run test:scripts     # Node test runner over `.github/scripts/__tests__/` (issue-to-PR handlers)
npm run test:e2e         # Full Playwright suite: smoke checks and SEO metadata regression tests
npm run test:seo         # Playwright check for titles, descriptions, canonical URLs, social tags, and JSON-LD
npm run test:a11y        # axe-core accessibility checks on every top-level route
npm run test:e2e:install # one-off: install the Chromium browser Playwright needs
```

</details>

<details>
<summary><strong><img src="docs/assets/icons/lucide/shield-check.svg" width="18" alt="" align="absmiddle" />&nbsp;&nbsp;SEO &amp; discovery</strong></summary>

<br>

The site uses `react-helmet-async` to set a unique title, description, canonical URL, Open Graph / Twitter metadata, and JSON-LD structured data for every route. Metadata for research projects, publications, team profiles, news, events, and courses is derived from the corresponding data file.

Every production build uses `vite-plugin-sitemap` to generate `dist/sitemap.xml` and `dist/robots.txt`. The sitemap includes static routes and every content-detail route discovered from the JSON data. The canonical production hostname is configured in [`vite.config.js`](./vite.config.js); update it if the domain changes.

Run `npm run test:seo` after changing routing, SEO metadata, or content URL structures. Run `npm run build` to inspect the generated sitemap and robots files locally.

</details>

## <a id="license"></a><img src="docs/assets/icons/lucide/scale.svg" width="32" alt="" /> License

`medomicslab` is released under the [MIT License](./LICENSE). Maintained by the [MEDomicsLab](https://medomicslab.com/) at McGill University and the Université de Sherbrooke.
