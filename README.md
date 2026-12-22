<div align="center">

  <a href="https://papora.vercel.app/">
    <img src="https://raw.githubusercontent.com/bilalmlkdev/papora/main/public/android-chrome-512x512.png" alt="Papora logo" width="120" height="120">
  </a>

  # Papora

  A free invoice and receipt maker that runs entirely in your browser.

  [![Live Demo](https://img.shields.io/badge/Live_Demo-Visit_Site-black?style=for-the-badge)](https://papora.vercel.app)
  [![License: MIT](https://img.shields.io/badge/License-MIT-yellow.svg?style=for-the-badge)](./LICENSE)

  [![Papora Dashboard](https://raw.githubusercontent.com/bilalmlkdev/papora/main/src/assets/preview.png)](https://papora.vercel.app/)
</div>

## What it is

Papora builds invoices and receipts in the browser. Fill in the form, watch the document update live, and download a PDF. There is no account, no backend and no subscription, and documents are saved locally in your browser.

## Features

- Live preview while you type
- Client-side PDF export with `@react-pdf/renderer`
- Autosaved documents with history (open, duplicate, delete)
- Client book and reusable item library
- Tax percentage and discounts
- Invoice and receipt editors, three page themes, multiple currencies
- Installable PWA that keeps working offline

## Tech stack

Vite 7, React 19, React Router 7, Tailwind CSS 4, `@react-pdf/renderer`, `lucide-react`. No UI component library and no backend.

## Getting started

```bash
npm install
npm run dev
```

Open <http://localhost:5173>. The landing page is at `/`, the editor at `/documents`.

```bash
npm run lint    # eslint
npm run build   # production build
```

## Project structure

```
src/
├── pages/                  workspace route
├── components/
│   ├── landing/            marketing page
│   ├── shell/              top bar, side nav
│   ├── shared/             dialogs, fields, document vault, totals
│   ├── invoice/            invoice editor, preview and PDF
│   └── receipt/            receipt editor, preview and PDF
```

## Notes

- Documents live in this browser only, with no sync. The PDF is your permanent record.
- Tax is a single percentage per document.
- Logo and signature are shared across documents.

## Contributing

Please read [CONTRIBUTING.md](./CONTRIBUTING.md) and the [Code of Conduct](./CODE_OF_CONDUCT.md).

## License

[MIT](./LICENSE) © Bilal Malik
