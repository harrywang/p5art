# p5art playground

The try-it page for the p5art package, built with Vite, React and shadcn/ui. It imports the package from this repo (`../src`), so it always shows the current code. Pieces are drawn in a Web Worker so heavy styles never block the page.

```sh
npm install
npm run dev      # http://localhost:5175
npm run build    # static files in dist/
```

Deployed to GitHub Pages by `.github/workflows/pages.yml` on every push to `main` (enable Pages → "GitHub Actions" in the repo settings once).
