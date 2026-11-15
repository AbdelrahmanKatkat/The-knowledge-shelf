# The Knowledge Shelf

A visual library: books turned into diagrams you can move, ideas you can see, and practices you can actually use.

## Run locally
```
npm install
npm run dev        # http://localhost:4321
npm run build      # static site + search index in dist/
npm run preview    # serve dist/ (search works here)
```

## Publish on GitHub Pages
Push to `main`. In the repo settings, set **Pages → Source: GitHub Actions**. The workflow in `.github/workflows/pages.yml` builds and deploys, and works under any repo name.

## Add a book
One YAML file in `src/content/books/` for the book, and one MDX file per chapter in `src/content/chapters/<book>/`, built from the reusable visual and practice blocks in `src/components/blocks.ts`. Use `src/content/chapters/cptsd-toolkit/01-nervous-system.mdx` as the template.

## Privacy
No accounts, no tracking. Progress, notes and practice entries are stored only in the reader's browser.
