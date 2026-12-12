# Trustlink Financials

A browser-based branch and transaction management prototype built with vanilla HTML, CSS, and JavaScript. No build step or server is required: open `index.html` in a modern browser.

The prototype includes branch and employee management, deposits and withdrawals for TNM Mpamba, Airtel Money, and bank channels, transaction search and CSV export, expected-balance calculations, reconciliation with shortage/overage reporting, and an audit log. Example data is loaded automatically the first time the app is opened.

Data is stored in this browser's `localStorage`. This is a demonstration only—not a production financial system. It has no real backend, secure authentication, access control, or tamper-resistant ledger. Do not enter real financial or personal information.

## Install as a Chrome app

Serve the app over HTTPS (or open it through `localhost`). Chrome will show an **Install app** button in the top bar, and the app can also be installed from Chrome’s address-bar install icon or **Chrome menu → Cast, save, and share → Install page as app**.

The app includes a web app manifest, service worker, offline shell, and Trustlink-branded icons in `icons/`.
