# Contributing

Bug reports, ideas and pull requests are welcome, in English or German.

## Set up

You need [Node.js](https://nodejs.org/) 22 or later.

```bash
npm install
npm run dev
```

## Before you open a pull request

- For anything larger than a small fix, open an issue first so we can agree on the approach.
- Run `npm run lint`, `npm test`, `npm run check:content` and `npm run build`.
- The user interface and most of the content are in German.
- The app works without a server and without an account. Please keep it that way: no tracking, no network calls.

## Learning content

- Write in your own words. Do not copy text or exercises from textbooks, worksheets or websites.
- No names, schools or grades of real people.
- Subject packs live in `src/content/*.json`. The format is described in
  [docs/PACK-SCHEMA.md](docs/PACK-SCHEMA.md) (German). `test/path.test.ts` lists the units and has to match.
- Graphics are React components in `src/content/books/visuals.tsx`. If you add one, list its ID in the schema document.
