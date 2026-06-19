# Manhattan POS

A fast, modern Point of Sale system built for restaurants and fast food outlets. Manhattan POS handles order taking, billing, deals, inventory, and sales tracking — all in the browser, with no backend required.

![React](https://img.shields.io/badge/React-19-61DAFB?logo=react&logoColor=white)
![TypeScript](https://img.shields.io/badge/TypeScript-5.8-3178C6?logo=typescript&logoColor=white)
![Vite](https://img.shields.io/badge/Vite-6-646CFF?logo=vite&logoColor=white)
![License](https://img.shields.io/badge/license-MIT-green)

## Features

- 🛒 **Order Management** — Build orders from a categorized menu grid, adjust quantities, add per-item notes (e.g. "no onions")
- 🍔 **Order Types** — Dine-in (with table number), Takeaway, or Delivery
- 💳 **Payment Methods** — Cash or Card, recorded per order
- 🏷️ **Discounts** — Flat (Rs.) or percentage-based discounts applied at checkout
- 🎁 **Deals & Bundles** — Create combo deals separate from regular menu items
- 📦 **Inventory Management** — Add, edit, delete menu items; toggle items in/out of stock instantly
- 🧾 **Printable Receipts** — Clean, print-ready receipt layout with order breakdown
- 💬 **WhatsApp Integration** — Send the receipt directly to a customer's WhatsApp with one click
- 📊 **Sales Dashboard** — Revenue, order count, and best-selling item, filterable by Today / This Week / All Time
- 📤 **CSV Export** — Export order history for accounting or record-keeping
- 💾 **Offline-first** — All data persists locally via `localStorage`, no internet or backend dependency

## Tech Stack

- **React 19** + **TypeScript**
- **Vite** — build tool & dev server
- **Tailwind CSS** — styling (via CDN)
- **Lucide React** — icons

## Getting Started

### Prerequisites

- [Node.js](https://nodejs.org/) (v18 or higher recommended)

### Installation

```bash
# Clone the repository
git clone https://github.com/<your-username>/manhattan-pos.git
cd manhattan-pos

# Install dependencies
npm install

# Start the dev server
npm run dev
```

The app will be available at `http://localhost:3000`.

### Build for production

```bash
npm run build
npm run preview
```

The production build is output to the `dist/` folder and can be deployed to any static host (Vercel, Netlify, GitHub Pages, etc.).

## Project Structure

```
manhattan-pos/
├── App.tsx              # Main application component
├── types.ts             # TypeScript interfaces & types
├── constants.ts         # Seed menu data & config
├── services/
│   └── db.ts             # localStorage data layer
├── index.html
├── index.tsx             # React entry point
└── vite.config.ts
```

## How It Works

Manhattan POS stores all data — products, deals, and orders — in the browser's `localStorage`. There's no server or database setup required, making it easy to run on a single till/counter machine. Data persists across sessions on the same browser/device.

> **Note:** Since data is stored locally, it won't sync across multiple devices. For a multi-terminal setup, you'd want to swap the `services/db.ts` layer for a real backend (Firebase, Supabase, a REST API, etc.) — the rest of the app is already structured to make that swap straightforward.

## Roadmap

- [ ] Multi-device sync via a backend/cloud database
- [ ] Shift management (cash drawer open/close, daily reconciliation)
- [ ] Role-based access (cashier vs. manager views)
- [ ] Printer integration for thermal receipt printers
- [ ] Low-stock alerts and ingredient-level inventory

## Contributing

Contributions, issues, and feature requests are welcome. Feel free to open a pull request or file an issue.

## License

This project is licensed under the MIT License — see the [LICENSE](LICENSE) file for details.

---

Built for **Manhattan Fast Food**, Faisalabad 🍔