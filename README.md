# Siqaiah (سقاية) — demo store, version 2

A working demo of the Siqaiah water-delivery store: Arabic first, English with one tap, built mobile-first.

Version 2 adds:

- customer sign-up and sign-in, with each customer's details, saved address, orders and support tickets kept in their account;
- product photos for every brand;
- an illustrated banner on every page;
- an About us page with the mission, vision, values and roadmap;
- a Support page;
- an admin panel.

> This is a prototype for demos and feedback. No real payment is taken. The live store will be built on Salla, which provides customer accounts, payments and an order dashboard of its own.

## Two ways to run it

### 1. Just open it (no install)

Unzip the folder and double-click `index.html` (or `Open-Demo.bat` on Windows, `Open-Demo.command` on macOS).

- Everything works, including accounts and the admin panel.
- Data is saved **in that browser only**. Another browser or your phone will not see the same accounts or orders.
- On macOS, the first time you open a `.command` file, right-click it, choose Open, then Open again.

### 2. With the small built-in server (recommended for demos)

This needs [Node.js](https://nodejs.org) 18 or newer. There are no packages to install.

- Windows: double-click `Start-Server.bat`.
- macOS: double-click `Start-Server.command`.
- Any system: in a terminal inside this folder, run `node server.js` (or `npm start`).

Then open http://localhost:8080. Accounts, orders and tickets are saved in `data/db.json`, so every browser on the laptop shares the same store.

**To demo on your phone over the same Wi-Fi:** run `node server.js --lan` (or `npm run start:lan`). The server prints an address such as `http://192.168.1.20:8080` to open on the phone. While it runs, anyone on that network can open the store, so use it on a trusted network.

To use another port, run `PORT=3000 node server.js` (on Windows: `set PORT=3000 && node server.js`).

## Sign in to the admin panel

| | |
|---|---|
| Email | `admin@siqaiah.demo` |
| Password | `Siqaiah@2026` |

The sign-in page shows these demo details and has a button that fills them in. Once you change the password (My account → Security), the page stops showing them.

Change the password before you show the server to anyone outside your team.

## A ten-minute demo script

1. **Home:**
   - the banner carousel;
   - the brand row, with a photo for each of the 11 brands;
   - best sellers and offers;
   - the mission teaser;
   - the footer with contact details.
2. **About us:**
   - our story and the meaning of the name;
   - mission and vision;
   - five values;
   - figures, which are counted live from the catalog;
   - the district roadmap (Jeddah phases 1–2, then Makkah).
3. **Shop and product:** open Nova 330 ml, choose "10 cartons + 1 free", and try the monthly subscription (5% off).
4. **Cart → Checkout:** checkout asks you to sign in or create an account.
5. **Create an account:**
   - Enter a name, a Saudi mobile number (05xxxxxxxx), an optional email, a district and a password.
   - Wrong entries show clear messages next to each field.
   - You return straight to checkout with your phone number filled in.
6. **Checkout:**
   - Choose home or mosque, a delivery slot and a payment method, then place the order.
   - The address is saved to your account for next time.
7. **My account:**
   - profile and saved address;
   - order history with a live status tracker;
   - Order again;
   - cancel while the order is still "New";
   - support tickets;
   - change password.
8. **Support:**
   - quick contact cards (track, WhatsApp, call, email);
   - frequently asked questions, which follow the current delivery rules;
   - the ticket form, which works signed in or as a guest;
   - order tracking by order number plus mobile number.
9. **Admin panel** (sign in as admin; it opens automatically):
   - **Overview:**
     - key figures: today, in progress, sales, average order, cartons, customers, open tickets, waiting list;
     - a 14-day sales chart;
     - breakdowns by status, district, time slot and top products.
     - Use **Add sample data** to fill it with fictional orders.
   - **Orders:**
     - filter by status or district, and search;
     - change a status straight from the list;
     - export to CSV, which opens in Excel with Arabic intact;
     - open an order to assign a driver, add an internal note and see its status history.
   - **Customers:** order count and spend for each customer; block or unblock; make admin.
   - **Products:** change a price, hide or show a product, and set its image path. Changes appear in the store at once.
   - **Districts:** switch a district on or off for orders, and see the waiting list.
   - **Support:** reply to tickets, and reply and close in one step. The customer sees the reply in their account.
   - **Settings:**
     - contact details, which feed the footer and Support page;
     - delivery fee, free-delivery threshold and same-day cut-off;
     - export a JSON backup;
     - clear all store data.
10. **Language:** tap "English" / "العربية". Every page flips direction, including the banners.

## Product photos

Each product has a 1200 × 1200 image in `assets/products/<SKU>.webp`, and each page banner is in `assets/banners/`.

These are original illustrations in the Siqaiah style, showing the brand name on a name plate. They do **not** copy any brand's logo or packaging.

For the real store, use the official product photos your distributors supply. Either:

- save them with the same file names (for example `assets/products/NOV-330-40.webp`), or
- put them anywhere under `assets/` and set the path in Admin → Products.

## Security notes

These protections apply to the demo:

- **Passwords are never stored as plain text.**
  - The server uses scrypt with a random salt for each user.
  - The open-the-file mode uses salted, repeated SHA-256.
- **Sign-in sessions** use random tokens and last 30 days. Changing a password signs out the account's other devices. Blocking a customer ends their sessions.
- **Prices are checked on the server.** Prices, totals, free cartons, delivery fees and delivery times are recalculated from the catalog. Prices sent by the browser are ignored.
- **The server:**
  - only serves the store files; `data/db.json` and `server.js` cannot be downloaded;
  - limits request size and sign-in attempts (10 every 5 minutes per address);
  - sends strict browser security headers.
- **All text typed by customers is escaped** before it is shown, and the CSV export blocks spreadsheet formulas.

The open-the-file mode keeps everything in the browser's storage on that device. It is for demos only. Anyone using that browser could read it.

## What is in the folder

```
index.html                 the page shell
css/styles.css, v2.css     brand colours, type and layout (mobile and desktop)
js/data.js                 catalog, prices, districts, time slots (read by the browser and the server)
js/text.js                 all Arabic and English text, FAQ, mission, vision, values
js/core.js                 the rules: accounts, sessions, pricing, orders, tickets, admin (shared by both modes)
js/sha256.js, js/api.js    hashing, and the switch between server mode and in-browser mode
js/ui.js                   header, page banners, footer, forms
js/store.js                home, shop, product, cart, checkout, order pages
js/account.js              sign in, sign up, My account
js/pages.js                About us, Support
js/admin.js                admin panel
js/main.js                 page routing and start-up
server.js                  optional server (Node.js 18+, no packages)
assets/products/           18 product images (1200 × 1200)
assets/banners/            9 banner illustrations (1920 × 520)
assets/fonts/              Tajawal and El Messiri (SIL Open Font License), bundled for offline use
data/catalog-salla.csv     the 18 products for the Salla import, now with image file names
data/db.json               created by the server: accounts, orders, tickets (not in the zip)
```

## Change prices, products or districts

- **Day to day:** use Admin → Products, Districts and Settings.
- **To change the base catalog** (add a product, rename it, add a district): edit `js/data.js`, save, and refresh. If the server is running, restart it.
- **Prices are indicative.** Some come from a 2023 survey and some are estimates. Replace them with your 2026 supplier prices.

## Moving to Salla

The demo uses the same catalog (`data/catalog-salla.csv`), delivery rules, districts, banners and brand as the planned Salla store.

On Salla, these come built in:

- customer accounts;
- payments: mada, Apple Pay and cards;
- the order dashboard;
- shipping zones.

The demo's admin panel shows how the team will work, but it does not replace Salla's dashboard.

Nothing has been published to Salla. That step waits for your go-ahead and your Salla sign-in.
