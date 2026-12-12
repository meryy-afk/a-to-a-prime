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
npm run og         # remake the share image public/og.png and the PNG icons (needs Microsoft Edge)
npm run print-pdf  # print the Learn page to qa/learn-print.pdf on A4, to check the print stylesheet
npm run a11y       # names of controls, headings, ids, no sideways scrolling (after npm run build; needs Microsoft Edge)
```

## Pages

- `#/` Learn: the chapters on 2.1 and 2.2, each with its own moving figure, and "For the curious": matrices
- `#/lab` the Lab: choose a transformation and its numbers, watch every move
- `#/compose` the Composition studio
- `#/real-life` six situations from the textbook and beyond
- `#/challenge` three kinds of practice: name the move (three levels), find the rule of a hidden machine (`?mode=rule`), spot the mistake in a worked solution (`?mode=mistake`)
- `#/glossary` terms in English, Russian and Kazakh
- `#/about` how the site meets the task, exact demo links for the teacher, and the template for "How I built it"

The live site: https://meryy-afk.github.io/a-to-a-prime/

## Publish it

The site uses hash links (`#/lab`), so `dist/` works from any folder.

- **GitHub Pages:** push this folder to a GitHub repository, then in Settings > Pages choose "GitHub Actions" as the source. The workflow in `.github/workflows/deploy.yml` tests, builds and publishes on every push to `main`.
- **Netlify:** drag the `dist/` folder onto app.netlify.com/drop, or connect the repository with build command `npm run build` and publish directory `dist`.

See `BUILD_LOG.md` for progress and `DECISIONS.md` for the choices made along the way. `STUDENT_GUIDE.md` lists the headings, words and hand checks for the student's own criterion C explanation.
