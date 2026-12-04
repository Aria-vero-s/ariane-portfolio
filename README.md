# Ariane Saulnier – Portfolio

Bilingual (EN / FR) portfolio of Ariane Saulnier, UI/UX designer and web developer in Paris.

Live: [arianesaulnier.com](https://arianesaulnier.com)

Built with Vite, vanilla JavaScript, GSAP ScrollTrigger and Lenis. The hero knot and the
contact rope are a canvas rope simulation (`src/rope.js`, shapes in `src/shapes.js`);
the text lives in `src/content.js`.

```sh
npm install
npm run dev      # local server
npm run build    # production build in dist/
```

Every push to `main` is built and published on GitHub Pages by
`.github/workflows/deploy.yml`. The previous site is kept on the `old-portfolio` branch.
