# Sample UI for Zynk (Phase 1)

Below is a quick visual mock‑up of the current **green‑themed** UI that we have built so far. It shows the main layout, login screen, and dashboard.

---

## 1️⃣ Login Page
- Centered card with email & password fields
- Show/hide password toggle
- Remember‑me checkbox
- Clean, professional look using the green primary colour for the button

![Login page](/C:/Users/HP/.gemini/antigravity/brain/d0d6cc55-2a1b-4874-a6b3-68be6f43cbf2/.user_uploaded/media_1795412198936_decf900a.jpg)

---

## 2️⃣ Application Shell (App.html)
- Collapsible left sidebar with navigation items (Dashboard, Orders, Bills, etc.)
- Header with page title, user avatar, name, role and a Logout button
- Main content area where the dashboard module is rendered
- Responsive behaviour – sidebar collapses into a drawer on mobile

---

## 3️⃣ Dashboard Overview
- Statistic cards (Total Orders, Pending Orders, Completed Orders, etc.) using the green palette
- Quick‑action buttons for common tasks
- Two Chart.js visualisations (Orders over time, Revenue over time)
- Recent‑activity tables for orders and bills

---

### How to view the UI locally
1. Start a static server inside the `zynk` folder, e.g.:
   ```powershell
   cd "C:\Users\HP\OneDrive\Documents\zynk"
   python -m http.server 8000
   ```
2. Open `http://localhost:8000/` in a browser.
3. Log in with either demo account:
   - Admin: `admin@zynk.demo` / `Admin@123`
   - Staff: `staff@zynk.demo` / `Staff@123`
4. You will be redirected to the dashboard where you can explore the UI.

---

**Next steps** – we can extend this UI with the remaining modules (Orders, Bills, Customers, etc.) while keeping the same green design system. Let me know which part you’d like to see next or any tweaks you’d like to apply!
