# raihan-k0bir.github.io

Personal academic & developer website for **Raihan Kabir**, hosted on GitHub Pages (`https://raihan-k0bir.github.io`) with Astro 5.

Combines:
- **`al-folio` structure** — Academic homepage, dated news/milestones feed, selected publications with expandable Abstracts & BibTeX, and printable CV.
- **`distill.pub` color scheme & blog style** — Light Mode default with a Harbor Slate (`#153243`) & Cool Cerulean (`#0e6b8a`) palette (plus Dark Mode toggle), editorial 3-column articles with Byline Grid, sticky TOC, right-margin `<Sidenote>`s, KaTeX math, syntax-highlighted code, and Citation appendix.
- **`paco.me` developer showcase** — Crisp typographic project lists grouped into *Building*, *Projects*, and *Experiments* with Newsreader italic flourishes and offset link underlines.
- **`/~rkr` Open Courseware Portal** — `cs.cmu.edu/~br`-style teaching index and MIT OCW-style individual course pages (announcements, syllabus, grading, lecture schedule, problem sets, and resources).
- **Global Search (`Cmd+K` / `Ctrl+K` / `/`)** — Static client-side search across blogs, publications, projects, `~rkr` courses, events, and milestones.
- **Localhost-Only Admin Studio (`admin/`)** — Private browser admin panel running on `http://127.0.0.1:4322` (never built into `dist/` or deployed to the live site) for editing every section, uploading images/PDFs/slides, verifying builds, and committing & pushing directly to GitHub.

## Public Routes

- `/` — Home overview
- `/research` — Published papers, preprints under review, and upcoming work
- `/projects` — Developer project directory
- `/blog` & `/blog/<slug>` — Distill-inspired technical blog with LaTeX & sidenotes
- `/events` — Events archive & photo gallery with lightbox viewer
- `/milestones` — Timeline of milestones, achievements, awards, and talks
- `/cv` — Printable academic CV (auto-generated from `src/data/profile.json` & collections)
- `/~rkr` — Teaching portal & faculty directory
- `/~rkr/<course>` — MIT OCW-style courseware page

> No `/admin` route exists on the live website.

## Localhost Admin Studio

Run the private Admin Studio alongside live local preview:

```bash
npm run studio
```

This starts:
- **Admin Studio:** `http://127.0.0.1:4322`
- **Local Site Preview:** `http://localhost:4321`

Or run only the Admin Studio without the Astro dev server:

```bash
npm run admin
```

From the Admin Studio you can:
- Edit **Profile & CV** (`src/data/profile.json`) and upload a new portrait photo.
- Create/edit/delete **Blog Posts** (with `+ Sidenote`, `+ Math Block`, and image upload helpers).
- Manage **Publications** (published, under-review, preprint, in-progress) and upload PDFs & slides.
- Manage **Teaching (`~rkr`)** courses, announcements, grading, lectures (with slide/note uploads), assignments, and resources.
- Manage **Projects**, **Milestones & Awards**, and **Events & Gallery** (multi-photo uploader + captions).
- Browse/delete uploads in the **Media Library** (`public/images/uploads/` and `public/files/`).
- Click **Verify Build** to run `npm run build`, and **Commit & Push** to publish straight to GitHub Pages.

## Local Development

```bash
npm install
npm run dev      # Start local dev server at http://localhost:4321
npm run check    # Run Astro & TypeScript checks
npm run build    # Build static output into ./dist
npm run preview  # Preview the built ./dist folder
```

## GitHub Pages Deployment

Pushes to `main` automatically trigger [.github/workflows/deploy.yml](.github/workflows/deploy.yml) to build and deploy `https://raihan-k0bir.github.io`.

In GitHub **Settings → Pages**:
- Set **Source** to **GitHub Actions**.
- If you later connect a custom domain (e.g., `raihan-k0bir.me`), add it under **Custom domain** — the workflow reads `origin` and `base_path` dynamically via `actions/configure-pages@v5`.
