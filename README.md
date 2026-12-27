# raihan-k0bir.me

Personal academic & developer website, technical blog, research archive, event gallery, milestones, and an MIT OpenCourseWare-style teaching portal hosted on GitHub Pages.

## Planned Structure

- `/` — Home / Overview (bio, current roles, recent updates, selected publications, latest posts)
- `/research` — Published papers, preprints, and upcoming work (`PDF`, `Code`, `BibTeX`)
- `/blog` — Technical & academic blog (Markdown/MDX, LaTeX math, syntax-highlighted code)
- `/projects` — Software projects & coding artifacts
- `/events` — Events & photo gallery with descriptions
- `/milestones` — Milestones, achievements, and awards
- `/~rkr` — Teaching index (`cs.cmu.edu/~br`-style faculty landing page)
- `/~rkr/<course>` — Individual MIT OpenCourseWare-style courseware pages (syllabus, lecture schedule, slides, notes, readings, problem sets, office hours, announcements)
- Global Search (`Cmd+K` / `Ctrl+K`) across blogs, papers, projects, events, awards, and courses

## Connecting to GitHub

Create an empty repository on GitHub (without README or `.gitignore`), then connect and push:

```bash
git remote add origin https://github.com/<your-username>/<your-repo>.git
git push -u origin main
```

## GitHub Pages Setup

1. Go to your repository **Settings → Pages**.
2. Under **Build and deployment**, set **Source** to **GitHub Actions** (once the site framework and workflow are scaffolded).
3. Under **Custom domain**, enter `raihan-k0bir.me` and enable **Enforce HTTPS** after DNS records propagate.
