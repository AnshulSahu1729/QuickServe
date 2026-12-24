<div align="center">

# QuickServe

**Smart QR Restaurant Ordering, Kitchen Display & Admin Management System**

*One unified MERN platform connecting guests, kitchen teams, and restaurant owners—styled in a refined warm ivory & burnished gold (light) and obsidian & champagne gold (dark) theme.*

<p>
  <img src="https://img.shields.io/badge/React-19-8C6622?style=for-the-badge&logo=react&logoColor=white" alt="React 19" />
  <img src="https://img.shields.io/badge/Vite-8-1F1912?style=for-the-badge&logo=vite&logoColor=D4AF6A" alt="Vite 8" />
  <img src="https://img.shields.io/badge/Tailwind_CSS-v4-8C6622?style=for-the-badge&logo=tailwindcss&logoColor=white" alt="Tailwind CSS v4" />
  <img src="https://img.shields.io/badge/MongoDB-Atlas-1B7A4E?style=for-the-badge&logo=mongodb&logoColor=white" alt="MongoDB Atlas" />
  <img src="https://img.shields.io/badge/Express-5-1F1912?style=for-the-badge&logo=express&logoColor=D4AF6A" alt="Express 5" />
  <img src="https://img.shields.io/badge/Socket.IO-4-8C6622?style=for-the-badge&logo=socketdotio&logoColor=white" alt="Socket.IO" />
</p>

[Explore Features](#-features) · [Architecture](#-architecture) · [Getting Started](#-getting-started) · [Preview Routes](#-preview-routes) · [Roadmap](#-roadmap)

</div>

---

## Highlights

| Mobile-First Guest Menu | 4-Column Kitchen Display | Complete Admin Panel |
| :--- | :--- | :--- |
| Scan a table QR code, browse 17 categories, add dishes, call a waiter, view WiFi, track orders live, and settle the bill. | Uniform-height live board (`New → Accepted → Preparing → Ready`), reducing countdown timers, guest notes, and chef/waiter assignment. | 11 responsive pages covering orders, menu CRUD, inventory, 9 tables, party hall bookings, QR PNG/PDF/Print export, staff permissions, and reports. |

> **Design Note:** Light and dark themes are synced across every interface via `ThemeContext` and CSS custom properties (`--qs-*`), pairing **Cormorant Garamond** display typography with **Plus Jakarta Sans** UI controls.

---

## Features

### 1. Customer Menu UI *(Mobile-First)*
- **QR Table Resolution (`/table/:token`)** — Loads the table dynamically from a unique non-numeric `qrToken` (demo: `tbl_8f7a92`).
- **Smart Browsing** — Category filter pills, swipeable category drawer, Veg/Non-Veg markers, and live stock sync (`isAvailable`).
- **One-Tap Services** — **Call Waiter** notification toast and **Free WiFi** modal with copy-password helper.
- **Cart & Order Flow** — Quantity controls and live subtotal (`/cart`), 4-step order tracker (`/order/:id`), and itemized receipt with payment choices & review link (`/bill/:id`).

### 2. Kitchen Display System (`/kitchen`)
- **4-Column Kanban Board** — `New Orders`, `Accepted`, `Preparing`, and `Ready to Serve` with uniform-height cards (`1` col mobile · `2` tablet · `4` desktop).
- **Reducing Countdown Timers** — Live per-second estimated countdown with priority badges (`On Time`, `Almost Due`, `Due Now`, `Ready`).
- **Special Instructions** — Dedicated scrollable note box on every ticket so guest preferences never get missed.
- **Grouped Staff Assignment** — Assign active staff directly from the ticket, grouped into **Waiters (Serving)** (`Karan Nair`, `Deepak Rao`) and **Kitchen & Management**.
- **One-Tap Status Progression** — `Accept Order → Start Preparing → Mark Ready → Mark Served`, synced across Customer, Kitchen, and Admin.

### 3. Owner / Admin Panel *(Desktop, Tablet & Mobile)*
- **Dashboard (`/admin/dashboard`)** — 6 KPI cards, Recharts sales trend, popular dishes, live orders table, low-stock alerts, and recent activity.
- **Orders (`/admin/orders`)** — Search, filter across 7 statuses (`New`, `Accepted`, `Preparing`, `Ready`, `Served`, `Completed`, `Cancelled`), quick Accept/Reject, and order details modal.
- **Menu (`/admin/menu`)** — Full dish CRUD, image upload preview, Veg/Non-Veg labels, category manager, and instant On/Off availability toggle.
- **Inventory (`/admin/inventory`)** — Ingredient CRUD, low-stock & out-of-stock alerts, Stock In / Stock Out adjustments, and movement history logs.
- **Tables (`/admin/tables`)** — Manage 9 restaurant tables with seating capacity, floor, section, and status (`Available`, `Occupied`, `Reserved`, `Cleaning`).
- **Party Hall (`/admin/halls`)** — Manage the private event hall and bookings for **birthday parties, kitty parties, small ceremonies, anniversaries, and family functions** (advance & due tracking included).
- **QR Codes (`/admin/qr-codes`)** — Real QR generation (`qrcode`) for every table with **PNG / PDF download**, **Print**, copy URL, activate/deactivate toggle, and token regeneration.
- **Staff (`/admin/staff`)** — Staff directory, shifts, active/on-shift toggles, 6 roles (`Owner`, `Admin`, `Manager`, `Kitchen Staff`, `Waiter`, `Receptionist`), and interactive **Role Permissions Matrix**.
- **Reports (`/admin/reports`)** — Daily/weekly/monthly revenue charts, category-wise & table-wise sales, payment breakdown, and **CSV / PDF export**.
- **Notifications (`/admin/notifications`)** — Order, kitchen, and low-stock alert feed plus **WhatsApp Alerts** preferences.
- **Settings (`/admin/settings`)** — Branding/logo upload, contact info, currency, tax & service charge, admin profile/password, and system preferences.

---

## Architecture

```mermaid
flowchart LR
  subgraph Client["React + Vite Frontend (client/)"]
    C["Customer UI<br/>/table/:token · /cart · /order/:id · /bill/:id"]
    K["Kitchen Display (KDS)<br/>/kitchen"]
    A["Admin Panel<br/>/admin/* (11 routes)"]
    API["services/api.js<br/>Central API Layer"]
    C --> API
    K --> API
    A --> API
  end

  subgraph Server["Node.js + Express Backend (server/)"]
    E["Express REST API<br/>+ Socket.IO Server"]
    DB[("MongoDB Atlas<br/>Table · Category · MenuItem · Order")]
    E --> DB
  end

  API -. "Phase 2: localStorage Mock<br/>Phase 3: Axios + Socket.IO" .-> E
```

> **Single-File Backend Swap:** No UI component imports `mockData.js` directly. All reads and writes go through `client/src/services/api.js`, so connecting the live Express API only requires replacing the function bodies in `api.js` with Axios calls.

<details>
<summary><strong>View Full Project Structure</strong></summary>

```text
QuickServe/
├── client/                          # Shared React + Vite frontend
│   └── src/
│       ├── context/                 # CartContext, ThemeContext (light/dark)
│       ├── data/mockData.js         # Shared Phase 2 mock data
│       ├── pages/
│       │   ├── customer/            # MenuPage, CartPage, OrderTrackingPage, BillPage
│       │   ├── kitchen/             # KitchenPage (4-column live KDS)
│       │   └── admin/               # 11 responsive pages + reusable components/
│       │       ├── components/      # AdminLayout.jsx, AdminUI.jsx
│       │       ├── adminUtils.js    # Formatters, CSV/PDF/QR export helpers
│       │       ├── DashboardPage.jsx
│       │       ├── OrdersPage.jsx
│       │       ├── MenuPage.jsx
│       │       ├── InventoryPage.jsx
│       │       ├── TablesPage.jsx
│       │       ├── HallsPage.jsx
│       │       ├── QrCodesPage.jsx
│       │       ├── StaffPage.jsx
│       │       ├── ReportsPage.jsx
│       │       ├── NotificationsPage.jsx
│       │       └── SettingsPage.jsx
│       ├── services/
│       │   ├── api.js               # Centralized API layer
│       │   └── socket.js            # Socket.IO client setup
│       └── App.jsx                  # Route registry
└── server/                          # Express + MongoDB backend
    ├── config/db.js                 # MongoDB Atlas connection helper
    ├── models/                      # Table, Category, MenuItem, Order
    ├── controllers/                 # (Phase 3) Business logic & price checks
    ├── routes/                      # (Phase 3) REST endpoints
    ├── sockets/orderSocket.js       # Socket.IO real-time rooms & events
    ├── seed.js                      # Idempotent seed (9 tables, 17 categories, 55 items)
    └── server.js                    # (Phase 3) Express + Socket.IO entry point
```

</details>

<details>
<summary><strong>View Core Database Collections</strong></summary>

| Collection | Key Fields |
| :--- | :--- |
| **Table** | `tableNumber`, `qrToken`, `capacity`, `floor`, `section`, `status` (`available` \| `occupied` \| `reserved` \| `cleaning`) |
| **Category** | `name`, `image`, `isActive` |
| **MenuItem** | `name`, `price`, `description`, `image`, `categoryId`, `isAvailable`, `prepTime` |
| **Order** | `orderNumber`, `tableId`, `items[]` (price snapshot), `totalAmount`, `orderStatus`, `paymentStatus`, `paymentMethod`, `createdAt` |

</details>

---

## Getting Started

### Prerequisites
- **Node.js** `v18+` & **npm**
- **MongoDB Atlas** account *(only required when seeding/connecting the backend)*

### 1. Clone the Repository
```bash
git clone https://github.com/AnshulSahu1729/QuickServe.git
cd QuickServe
```

### 2. Start the Frontend
```bash
cd client
npm install
npm run dev
```
Open **http://localhost:5173/** to switch between all three interfaces.

### 3. Build for Production
```bash
cd client
npm run build
```

### 4. Seed MongoDB *(Optional for Frontend Preview)*
```bash
cd ../server
npm install
```
Create `server/.env` from `server/.env.example`:
```env
MONGO_URI=your_mongodb_atlas_connection_string
PORT=5000
CLIENT_URL=http://localhost:5173
```
Run the idempotent seed script (**9 tables**, **17 categories**, **55 menu items**):
```bash
npm run seed
```

---

## Preview Routes

| Interface | Route | Highlights |
| :--- | :--- | :--- |
| **Home Switcher** | `/` | Quick links to Customer, Kitchen & Admin |
| **Customer Menu** | `/table/tbl_8f7a92` | Table 5 mobile ordering menu |
| **Kitchen Display** | `/kitchen` | 4-column board with countdown & waiters |
| **Admin Dashboard** | `/admin/dashboard` | KPIs, sales trend, live orders & alerts |
| **Table QR Codes** | `/admin/qr-codes` | 9 table QRs with PNG / PDF / Print |
| **Party Hall** | `/admin/halls` | Private events & function bookings |

---

## Tech Stack

| Layer | Tools |
| :--- | :--- |
| **Frontend** | React 19 · Vite 8 · Tailwind CSS v4 · React Router 7 · Recharts · Lucide React · QRCode · jsPDF · Axios · Socket.IO Client |
| **Backend** | Node.js · Express 5 · MongoDB Atlas · Mongoose 9 · Socket.IO · dotenv · cors · bcryptjs · jsonwebtoken · qrcode |

---

## Roadmap

- [x] Phase 1: Core Mongoose models (`Table`, `Category`, `MenuItem`, `Order`) & idempotent seed script
- [x] Phase 2: Customer Menu UI (`/table/:token`, `/cart`, `/order/:id`, `/bill/:id`)
- [x] Phase 2: Kitchen Display System (`/kitchen`) — 4-column board, countdown timers, waiter assignment
- [x] Phase 2: Responsive Admin Panel (`/admin/*` — 11 pages including Party Hall & 9-table QR Manager)
- [ ] Phase 3: Express REST controllers & routes in `server/server.js` + Axios swap in `api.js`
- [ ] Phase 3: Real-time Socket.IO sync (`new-order`, `order-status-updated`, `waiter-request`)
- [ ] Phase 4: JWT auth for `/admin` & `/kitchen`, Razorpay/online checkout, and Vercel + Render deployment

---

<div align="center">

Built with care for fast, modern dining operations · **[QuickServe](https://github.com/AnshulSahu1729/QuickServe)**

</div>
