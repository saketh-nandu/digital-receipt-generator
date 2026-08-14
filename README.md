# Digital Receipt Generator

A lightweight offline-first receipt and billing app built with React, TypeScript, Vite, and Tailwind CSS.

## Overview

Digital Receipt Generator helps small shops quickly create, print, and manage receipts from the browser.
All app data is stored locally in IndexedDB, so no backend is required for day-to-day usage.

## Features

- Dashboard with today sales, receipt count, and product stats
- Create receipts with item search, custom items, discount, tax, and payment method
- Product management with category filters
- Receipt history with search, preview, print, download, and delete actions
- Shop settings (name, address, GST, currency, default tax, footer)
- Data export/import as JSON backup
- Full local data reset (danger zone)
- Mobile-friendly responsive UI

## Tech Stack

- React 18 + TypeScript
- Vite 5
- Tailwind CSS
- lucide-react icons
- IndexedDB for local persistence

## Project Structure

```text
src/
  components/
    EmptyState.tsx
    Modal.tsx
    ReceiptPrint.tsx
    Toast.tsx
  lib/
    calc.ts
    db.ts
    download.ts
  pages/
    Dashboard.tsx
    DataPage.tsx
    HistoryPage.tsx
    NewReceipt.tsx
    Products.tsx
    SettingsPage.tsx
  App.tsx
  main.tsx
  index.css
```

## Getting Started

### Prerequisites

- Node.js 18 or newer
- npm

### Install

```bash
npm install
```

### Run Development Server

```bash
npm run dev
```

### Build for Production

```bash
npm run build
```

### Preview Production Build

```bash
npm run preview
```

### Lint and Typecheck

```bash
npm run lint
npm run typecheck
```

## Data and Backups

- Data is stored in browser IndexedDB (`DigitalReceiptDB`)
- Use Data Management page to export JSON backups regularly
- Importing a backup replaces existing local data

## Notes

- This project is frontend-only and does not include server-side auth or cloud sync
- Printing uses the browser print dialog

## License

Add your preferred license here (for example: MIT).
