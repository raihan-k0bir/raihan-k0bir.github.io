# raihan-k0bir.me

Personal academic & developer website for **Raihan Kabir**, hosted on GitHub Pages with Astro 5.

Combines:
- **`al-folio` structure** — Academic homepage, dated news/milestones feed, selected publications with expandable Abstracts & BibTeX, and printable CV.
- **`distill.pub` color scheme & blog style** — Light Mode default with a Harbor Slate (`#153243`) & Cool Cerulean (`#0e6b8a`) palette (plus Dark Mode toggle), editorial 3-column articles with Byline Grid, sticky TOC, right-margin `<Sidenote>`s, KaTeX math, syntax-highlighted code, and Citation appendix.
- **`paco.me` developer showcase** — Crisp typographic project lists grouped into *Building*, *Projects*, and *Experiments* with Newsreader italic flourishes and offset link underlines.
- **`/~rkr` Open Courseware Portal** — `cs.cmu.edu/~br`-style teaching index and MIT OCW-style individual course pages (announcements, syllabus, grading, lecture schedule, problem sets, and resources).
- **Global Search (`Cmd+K` / `Ctrl+K` / `/`)** — Static client-side search across blogs, publications, projects, `~rkr` courses, events, and milestones.
- **Browser Visual CMS (`/admin`)** — Sveltia CMS config for writing blogs, uploading event photos, and managing publications, awards, and courses visually.

## Routes

- `/` — Home overview
- `/research` — Published papers, preprints under review, and upcoming work
- `/projects` — Developer project directory
- `/blog` & `/blog/<slug>` — Distill-inspired technical blog with LaTeX & sidenotes
- `/events` — Events archive & photo gallery with lightbox viewer
- `/milestones` — Timeline of milestones, achievements, awards, and talks
- `/cv` — Printable academic CV (auto-generated from site data & collections)
- `/~rkr` — Teaching portal & faculty directory
- `/~rkr/<course>` — MIT OCW-style courseware page
- `/admin` — Sveltia CMS visual editor

## Local Development

```bash
npm install
npm run dev      # Start local dev server at http://localhost:4321
npm run check    # Run Astro & TypeScript checks
npm run build    # Build static output into ./dist
npm run preview  # Preview the built ./dist folder
```

## Customizing Your Details

1. Edit [src/data/site.ts](src/data/site.ts) to update your bio, university name, office hours, links, education, and appointments.
2. Replace `public/images/avatar.svg` with your headshot photo (update `avatar` in `src/data/site.ts` if using `.jpg`/`.png`).
3. Replace the sample entries in `src/content/` (`blog`, `publications`, `projects`, `events`, `milestones`, `courses`) directly or through `/admin`.

## Using `/admin` (Visual CMS)

- Update `repo:` in `public/admin/config.yml` if your GitHub repository path differs from `shunnobir/raihan-k0bir.me`.
- In production, navigate to `https://raihan-k0bir.me/admin` to sign in with GitHub, upload event images to `public/images/uploads/`, and publish content (each save commits to `main` and triggers GitHub Pages rebuild).
- Note: GitHub OAuth sign-in in a static site requires either a lightweight OAuth proxy or Sveltia CMS's direct **Personal Access Token** sign-in option (available right on the Sveltia login screen).

## GitHub Pages Deployment

```bash
git remote add origin https://github.com/<your-username>/<your-repo>.git
git push -u origin main
```

1. In your GitHub repo, open **Settings → Pages**.
2. Set **Build and deployment → Source** to **GitHub Actions**.
3. Set **Custom domain** to `raihan-k0bir.me` (matches `public/CNAME`) and enable **Enforce HTTPS** once DNS propagates.
