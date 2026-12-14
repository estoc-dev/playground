# Estoc playground

Interactive explanations of the parts Estoc is made of. Each page loads the
published package from npm and runs it in the browser, so what you see is
what the package answers.

Live at <https://estoc-dev.github.io/playground/>.

| Page | Package |
| --- | --- |
| [Continuity](https://estoc-dev.github.io/playground/continuity/) | [`@estoc/continuity`](https://www.npmjs.com/package/@estoc/continuity) |
| [Recovery eras](https://estoc-dev.github.io/playground/era/) | none yet: a research rule, run by the sketch in `src/era/model.ts` |
| [The object format](https://estoc-dev.github.io/playground/object/), [中文](https://estoc-dev.github.io/playground/object/zh/) | none yet: `@estoc/object` is unpublished, so `src/object/eof.ts` sketches the encoding on the libraries it uses |
| [Data and semantics](https://estoc-dev.github.io/playground/model/) | none: the model itself, with nothing to run |
| [Facts and views](https://estoc-dev.github.io/playground/facts/), [中文](https://estoc-dev.github.io/playground/facts/zh/) | none: the idea behind what a store sees, with a small story in `src/facts/universe.ts` |

## Working on it

```
pnpm install
pnpm dev        # http://localhost:5173/continuity/
pnpm test       # the answers the prose claims, checked against the package
pnpm build      # dist/, deployed to GitHub Pages from main
```

A page is a directory with its own `index.html`, listed in
`vite.config.ts` and on the home page. Its code lives under `src/<page>/`;
`src/shared/style.css` holds the colours and type every page shares, and
`src/shared/lab.css` the interactive figures' frame and panels.

A page about a rule that no package implements yet runs a sketch of it in
`src/<page>/model.ts` and says so on the page. When the package ships the
rule, the page moves onto it and the sketch goes.

Where the prose states what the model answers, the scenario carries that
answer as a claim (`src/continuity/scenarios.ts`), and `pnpm test` checks
every claim against the installed package. Upgrading the package therefore
fails the tests before the page says something the package no longer does.

## License

Apache-2.0
