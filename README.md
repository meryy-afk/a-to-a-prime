# A → A′

An explorable guide to transformations on the coordinate plane (textbook sections 2.1 and 2.2): translation, rotation, reflection, compositions and dilation.

## Run it

```
npm install
npm run dev        # http://localhost:5173
```

## Check it

```
npm test           # unit tests: every textbook example and the animation paths
npm run audit      # style rules and colour contrast (light and dark)
npm run build      # production build in dist/
npm run shots      # screenshots at 4 sizes, light and dark, into qa/ (needs Microsoft Edge)
```

## Publish it

The site uses hash links (`#/lab`), so `dist/` works from any folder.

- **GitHub Pages:** push this folder to a GitHub repository, then in Settings > Pages choose "GitHub Actions" as the source. The workflow in `.github/workflows/deploy.yml` tests, builds and publishes on every push to `main`.
- **Netlify:** drag the `dist/` folder onto app.netlify.com/drop, or connect the repository with build command `npm run build` and publish directory `dist`.

See `BUILD_LOG.md` for progress and `DECISIONS.md` for the choices made along the way.
