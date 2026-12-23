# Zynk — Business & Billing Suite

> *From cart to cash, effortlessly.*

Zynk is a client-side ES-module web application for managing sales orders, tax invoices, customers, product catalogs, analytics, and bilingual **English & Tamil (`தமிழ்`)** billing, with cloud sync via **Supabase** and automatic invoice image archiving to **Google Drive**.

---

## Tech Stack

| Layer | Technology |
| :--- | :--- |
| **Frontend** | HTML5, CSS3 (custom design tokens in `css/variables.css`), Vanilla JavaScript (ES Modules) |
| **UI & Typography** | Lucide Icons, Google Fonts (`Plus Jakarta Sans` & `Noto Sans Tamil` for Unicode Tamil) |
| **Charts & Export** | Chart.js `4.4.0` (analytics), `html2canvas` `1.4.1` (high-DPI PNG invoice/order export) |
| **Local Persistence** | Browser `localStorage` + IndexedDB (`js/idb-storage.js` for logo/media assets) |
| **Backend / Cloud DB** | Supabase (PostgreSQL + PostgREST API via `js/supabase.js`) |
| **Local Database** | PostgreSQL 17 (`ZYNK` database, schema in `supabase_schema.sql`) |
| **Cloud Storage** | Google Drive via Google Apps Script Web App (`google_drive_uploader.gs` + `js/drive-service.js`) |

---

## Project Structure

```text
zynk/
├── index.html                  # Entry redirect
├── login.html                  # Authentication & welcome transition
├── app.html                    # Main application shell
├── supabase_schema.sql         # PostgreSQL / Supabase table definitions & migrations
├── google_drive_uploader.gs    # Google Apps Script Web App for Drive PNG uploads
├── .env                        # Environment credentials (Supabase, local PG, Drive)
├── css/
│   ├── variables.css           # Theme colors, spacing, typography (--font-sans, --font-tamil)
│   ├── base.css                # Base resets and layout typography
│   ├── layout.css              # Sidebar, header, and workspace grid
│   ├── dashboard.css           # KPI cards and chart containers
│   ├── components.css          # Modals, tables, badges, searchable comboboxes, print rules
│   └── responsive.css          # Mobile & tablet breakpoints
├── js/
│   ├── app.js                  # Shell orchestrator & startup Supabase sync
│   ├── auth.js                 # Role-based login & session management
│   ├── permissions.js          # Admin & Staff access control
│   ├── router.js               # Hash-based SPA router (#dashboard, #orders, #bills, etc.)
│   ├── storage.js              # localStorage wrapper
│   ├── idb-storage.js          # IndexedDB wrapper for organization logo
│   ├── mock-data.js            # Data store, CRUD helpers, auto-increment IDs, Supabase sync
│   ├── supabase-config.js      # Public Supabase URL & anon key
│   ├── supabase.js             # PostgREST client & camelCase/snake_case mappers
│   ├── drive-config.js         # Google Drive folder ID & Apps Script webhook URL
│   ├── drive-service.js        # Off-screen PNG rendering & Drive upload service
│   └── utils/ui.js             # Toast notifications & currency formatting
└── modules/
    ├── dashboard.js            # Daily KPIs, live charts, quick actions, recent tables
    ├── orders.js               # Sales orders, searchable pickers, priority sorting, billing
    ├── bills.js                # Tax invoices, Tamil translation engine, edit/delete, print/PNG
    ├── customers.js            # Customer directory with optional Tamil fields
    ├── products.js             # Product catalog, category priorities & Tamil translations
    ├── reports.js              # Date-filtered analytics, CSV export & activity audit logs
    ├── bill-customization.js   # Invoice layout, GPay number, Tamil labels & live simulation
    ├── organization.js         # Organization profile, logo upload & Tamil preview
    └── users-roles.js          # User & role management (Admin / Staff)
```

---

## Modules & Functionalities

### 1. Dashboard (`modules/dashboard.js`)
- **Today's KPIs**: Displays metrics for the current day (`Today's billed`, `Today's outstanding`, `Bills created today`, and `Today's open orders`).
- **Interactive Charts**:
  - *Orders Completed vs In Progress* (dual-series line chart grouped by date).
  - *Revenue Collected (₹)* (bar chart of actual paid amounts).
  - Working time-range filter pills (`Today`, `This Week`, `This Month`, `This Year`, `All Time`).
- **Recent Orders & Bills**: Inline status editing for orders and quick status filters.

### 2. Orders (`modules/orders.js`)
- **Searchable Text + Dropdown Pickers**: Dynamic type-to-filter comboboxes for both **Customers** and **Products** (searches English name, Tamil name, category, SKU, and phone).
- **Category Priority Ordering**: Line items automatically sort by configured category priorities.
- **Single-Amount & Price Editing**: Defaults to catalog price; allows editing unit price or individual line-item amount on non-converted orders.
- **Auto-Incrementing IDs**: Collision-safe `ORD-XXXX` sequence generation.
- **Voucher Print & Local PNG Export**: Isolated voucher printing (`#printableOrderDocument`) and **Save as Image** to local computer.
- **Order-to-Bill Conversion**: Converts `Completed` orders into bills in English or Tamil and automatically uploads `<BILL_ID>.png` to Google Drive.

### 3. Bills (`modules/bills.js`)
- **Bilingual Invoices (English & Tamil)**: Full invoice translation dictionary (`BILL_TRANSLATIONS_TA`) with automatic English fallback for any empty Tamil field. Persists `language` (`en` / `ta`) per bill.
- **Unpaid / Partial Bill Editing**: Edit `Amount Paid`, bill language, Tamil/English notes, and individual line-item prices/amounts (with a **Reset** button to restore catalog price) until fully paid.
- **24-Hour Delete & Order Unlock**: Deleting an unpaid/partial bill (or a paid bill within 24 hours of full payment) unlocks the linked order for editing.
- **Isolated Print & Local PNG Export**: Prints only the invoice document (`Noto Sans Tamil` + `Plus Jakarta Sans`) and saves `<BILL_ID>.png` locally.

### 4. Customers (`modules/customers.js`)
- Manage customer profiles with optional Tamil fields (`name_ta`, `address_ta`, `notes_ta`), search, and order/billing history.

### 5. Products & Categories (`modules/products.js`)
- Manage active/inactive products with optional Tamil fields (`name_ta`, `category_ta`, `unit_ta`, `description_ta`).
- **Category Priorities Modal**: Edit category names, Tamil translations, priority order (`1 = Highest`), or delete categories (reassigning existing products to `General`).

### 6. Bill Customization (`modules/bill-customization.js`)
- Configure bill/order prefixes, currency, paper size (`A4`, `A5`, `Letter`, `Thermal`), optional **GPay / UPI Number**, custom table headers, notes, footer, and signature labels in English & Tamil with a **Live Bill Simulation** preview.
- Configure the Google Apps Script Webhook URL for direct Drive uploads.

### 7. Organization Profile (`modules/organization.js`)
- Configure business name, tagline, address, contact details, social handles, and logo (stored in IndexedDB) with optional Tamil fields and live preview toggle.

### 8. Reports & Activity (`modules/reports.js`)
- Period-filtered analytics (`Today`, `This Week`, `This Month`, `This Year`, `All Time`, or custom date range), doughnut/bar charts, **Export CSV Report**, and searchable **Activity Logs**.

### 9. Users & Roles (`modules/users-roles.js`)
- Role-based access control for **Admin** and **Staff** accounts.

---

## Deploying to a Local System & Connected Network (LAN)

Because Zynk uses native ES Modules (`<script type="module">`), it must be served over HTTP (not opened via `file://`).

### Step 1: Prerequisites
- **Python 3** (or **Node.js**) installed on the host machine.
- *(Optional)* **PostgreSQL 17** running locally if you want a local database mirror (`ZYNK`) using `supabase_schema.sql`.
- *(Optional)* Internet access for Google Fonts (`Plus Jakarta Sans`, `Noto Sans Tamil`), Chart.js, `html2canvas`, Lucide CDN, Supabase, and Google Drive uploads.

### Step 2: Configure Environment & Integrations
1. Ensure `js/supabase-config.js` contains your `SUPABASE_URL` and `SUPABASE_ANON_KEY`.
2. Ensure `js/drive-config.js` contains your `GOOGLE_DRIVE_FOLDER_ID` and deployed `GOOGLE_DRIVE_WEBHOOK_URL` (from `google_drive_uploader.gs`).

### Step 3: Start the Local Server (Accessible on LAN)
Open PowerShell in the project folder (`c:\Users\HP\OneDrive\Documents\zynk`) and bind the server to `0.0.0.0` so other devices on the same network can connect:

```powershell
python -m http.server 8000 --bind 0.0.0.0
```

*(Alternative using Node.js:)*
```powershell
npx serve -l 8000
```

### Step 4: Find Your Host Machine's Local IP Address
In a new PowerShell window, run:
```powershell
ipconfig
```
Look for **IPv4 Address** under your active Wi-Fi or Ethernet adapter (for example, `192.168.1.25`).

### Step 5: Allow Port 8000 Through Windows Firewall
To allow phones, tablets, or other PCs on the same Wi-Fi/LAN to reach the app, run PowerShell **as Administrator**:
```powershell
New-NetFirewallRule -DisplayName "Zynk Local Server" -Direction Inbound -Protocol TCP -LocalPort 8000 -Action Allow
```

### Step 6: Access Zynk
- **On the host computer**: Open `http://localhost:8000/login.html`
- **On any device connected to the same Wi-Fi / LAN**: Open `http://<YOUR_IPV4_ADDRESS>:8000/login.html` (e.g., `http://192.168.1.25:8000/login.html`)

### Step 7: Local PostgreSQL Setup (Optional)
If you want a local PostgreSQL mirror of the Supabase schema:
1. Create a database named `ZYNK` in PostgreSQL.
2. Run `supabase_schema.sql` against `ZYNK`:
   ```powershell
   & "C:\Program Files\PostgreSQL\17\bin\psql.exe" -h localhost -p 5432 -U postgres -d ZYNK -f supabase_schema.sql
   ```
