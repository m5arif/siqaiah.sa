# Siqaiah (سقاية) — local demo store

A clickable demo of the Siqaiah water-delivery store: Arabic first, English on one tap, built mobile-first.
It runs entirely in your browser. There is nothing to install, no internet connection is needed, and no real payment is taken.

> This is a prototype for demos and feedback. The live store is built on Salla using the same catalog, prices, delivery rules and brand.

## Run it

**Easiest (any laptop):** unzip the folder and double-click `index.html`. It opens in your default browser (Chrome, Edge, Safari or Firefox).

- Windows: you can also double-click `Open-Demo.bat`.
- macOS: you can also double-click `Open-Demo.command`. The first time, macOS may ask you to allow it: right-click it, choose Open, then Open again.

**Optional: as a local website** (useful for opening it on your phone over the same Wi-Fi). In a terminal, from inside this folder:

```
python -m http.server 8080      # or: python3 -m http.server 8080
# or, with Node.js installed:
npx serve -l 8080
```

Then open http://localhost:8080 on your laptop. On your phone, open http://YOUR-LAPTOP-IP:8080.

## A five-minute demo script

1. **Home page:** the banners (launch offer, mosque giving, subscription), categories, best sellers and the delivery promise.
2. **Delivery area:** tap "التوصيل إلى / Deliver to" and choose a district.
   - Al-Salamah, Al-Marwah and Al-Rawdah take orders now.
   - Phase 2 Jeddah districts and Makkah show "coming soon", with a join-the-list button.
3. **Product page:** open Nova 330 ml, pick "10 cartons + 1 free", and switch to the monthly subscription (5% off).
4. **Cart:** the free-delivery bar fills up at 5 cartons. VAT (15%) is shown as already included.
5. **Checkout:** choose "My home" or "A mosque (Siqaya)", then a delivery slot. Same-day slots appear for orders placed before 2 pm Riyadh time. Choose a payment method and place the order.
6. **Order confirmation and My orders:** the order number, delivery time, and Order again.
7. **Operations board** (desktop top menu, or the link at the bottom of the home page): orders, cartons, sales and average order, plus breakdowns by district and time slot. Each order's status can be changed.
8. **Language:** tap "English" / "العربية" in the header. The whole store flips direction.

To start again from empty, use "مسح بيانات التجربة / Clear demo data" on the Operations board or at the bottom of the home page.

## What is in the folder

```
index.html              the app shell
css/styles.css          brand colours, type and layout (mobile and desktop)
js/data.js              catalog, prices, delivery zones, time slots, all Arabic/English text
js/app.js               the app: pages, cart, checkout, orders, operations board
assets/                 Siqaiah logos, favicon, app icon
assets/fonts/           Tajawal and El Messiri, bundled so the demo works offline (SIL Open Font License)
data/catalog-salla.csv  the 18 products as a CSV, ready to adapt for the Salla product import
Open-Demo.bat           Windows shortcut that opens index.html
Open-Demo.command       macOS shortcut that opens index.html
```

## Change prices, products or districts

Edit `js/data.js` in any text editor, save, and refresh the browser.

- **Prices:** change `price` on each product. The prices are indicative: some come from a 2023 survey, some are estimates. Replace them with your 2026 supplier prices.
- **Delivery rules:** `delivery.fee` (SAR 10), `delivery.freeFromCartons` (5) and `delivery.sameDayCutoffHour` (14 = 2 pm).
- **Open a district:** set `live: true` on that district in `zones`.

Cart, orders and settings are saved only in this browser (localStorage). Nothing is sent anywhere.

## Notes

- Browsers: current Chrome, Edge, Safari and Firefox, on desktop and mobile.
- Product pictures are drawn placeholders (no brand logos or photos are used). Replace them with licensed product photos in the real Salla store.
- The mosque option assumes each listed mosque has agreed to receive deliveries.
