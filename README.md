# EcoPurify customer app

The app customers use at https://dashboard.ecopurify.io: water TDS, filter health, visits, invoices and visit requests.

- `site/` is the web app. Every push to `main` goes live by itself and phones update on the next open.
- `android/` is the Android shell. It opens the web app and reminds about filter changes, so it rarely needs a new APK.
- The server code is in the EcoPurify One project (`apps-script/Customers.gs`).

This repository is public. Never add customer data, passwords or the APK signing key.
