# Study Buddy

![Four screens: today, a lesson, a practice task and the grade tracker](docs/screenshot.png)

A study app for school that runs in the browser, works offline and needs no account. It is built for phones and can be
installed like an app. The user interface is in German.

## Features

- **Flashcards** with five Leitner boxes: what you know comes back less often.
- **Quizzes** that adapt to your results. Wrong answers go into an error deck until you get them right twice in a row.
- **Guided lessons** with small steps: sort, classify, predict, move a slider, then read the explanation.
- **Paper exercises** with worked solutions and self-rating.
- **Grade tracker** for the German scale from 1 to 6, with target grades and a "what do I need?" calculator.
- **Reader** for PDF, Markdown and text files, with highlights and notes.
- **Photos** of your notes, with areas you can cover to test yourself.
- Homework, exam dates, a study timer, a study report, and a backup as a ZIP file.

It comes with starter content in German for maths, chemistry, English and arguing a case, roughly at lower secondary level.
You can add your own subjects and books as JSON files while the app is running.

## Run it

You need [Node.js](https://nodejs.org/) 22 or later. No keys, no accounts, no configuration.

1. Download the code: **Code → Download ZIP**, then unpack it. Or clone the repository.
2. Open a terminal in that folder:

   ```bash
   npm install
   npm run dev
   ```

3. Open <http://localhost:5173/>.

`npm run build` writes a static site to `dist/`, and `npm run preview` serves it on your computer and your local network.

### Use it on your phone

Put `dist/` on any static host with HTTPS. The host has to send unknown paths to `index.html`; for Vercel,
`vercel.json` already does that. Then open the site on the phone and choose **Install app** or
**Add to Home Screen**. On Android, the installed app also shows up in the share menu for photos, PDFs and packs.

The app has to be served from the root of a domain, not from a subfolder.

## Add your own content

In the app, open **Mehr → Inhalte importieren** and pick a JSON file. Two small examples are in
[`examples/`](examples). The format is described in [docs/PACK-SCHEMA.md](docs/PACK-SCHEMA.md) (German).

## Limits

- German interface and mostly German content. There are no translations yet.
- The grade tracker follows German rules: grades from 1 to 6, written exams counted once, twice or three times as
  much as other grades. Other grading systems are not supported.
- The starter content was written with the help of AI and does not follow any particular textbook. It was checked,
  but it can still contain mistakes. It is a base to build on, not a full curriculum: compare it with your own lessons.
- There is no sync between devices. Use the backup to move your data.

## Privacy

Everything you enter stays in your browser. The app sends nothing to a server and has no tracking.
Clearing the browser data deletes your progress, so export a backup now and then (**Mehr → Backup**).
The backup file contains your grades, notes and photos. Keep it private. When you use a share button, your device
passes the file to the app you choose.

## Tests

```bash
npm run lint
npm test
npm run check:content
```

## Project layout

| Path | Contents |
|---|---|
| `src/content/` | Subject packs, study guide, graphics |
| `src/lib/` | Grade calculation, Leitner boxes, import, backup |
| `src/screens/`, `src/components/` | Screens and shared components |
| `src/store/` | State, saved in local storage |
| `src/sw.ts` | Service worker for offline use and the share menu |
| `examples/` | Packs you can import |

Built with React, TypeScript, Vite and Tailwind CSS. The interface uses the
[Inter](https://github.com/rsms/inter) typeface (SIL Open Font License) and [Lucide](https://lucide.dev/) icons (ISC).

## Contributing

See [CONTRIBUTING.md](CONTRIBUTING.md). Bugs and ideas go to the issues.

## License

[MIT](LICENSE)
