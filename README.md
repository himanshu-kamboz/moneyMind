# MoneyMind

A client-side personal finance and expense tracking web application built with HTML, CSS, vanilla JavaScript (ES modules), and Chart.js. All data is persisted locally in the browser using `localStorage`.

## Features

- **Authentication (`index.html`)**
  - Sign in with demo credentials (`admin@gmail.com` / `admin123`) or create a new local account via the **Sign Up** toggle.
  - Supports **Remember Me** email persistence and password hint feedback.
- **Dashboard (`pages/dashboard.html`)**
  - Monthly KPI summary cards for **Total balance**, **Income**, and **Expenses** formatted in `INR (₹)`.
  - Month selector (`#dashboard-month`) with automatic fallback to the latest month containing recorded transactions.
  - **4 interactive Chart.js visualizations:**
    1. **Daily cash flow & balance** — Mixed bar & area line chart comparing daily spending against cumulative running net balance.
    2. **Payment method mix** — Polar area chart and percentage breakdown by payment channel (`Card`, `Bank transfer`, `Cash`, `Other`).
    3. **Savings rate trend** — 6-month area line chart tracking the share of income saved each month.
    4. **Weekly spending rhythm** — Day-of-week (`Mon`–`Sun`) radar chart highlighting peak spending days.
  - **Recent transactions** snapshot table for the selected month.
- **Transactions (`pages/transactions.html`)**
  - Add **Income** and **Expense** records with title, amount, category, date, payment method, and optional notes.
  - Search and filter by text query, category, date range (`From` / `To`), and type (`Income` / `Expense`).
  - Inline **Edit** and **Delete** actions for every transaction, plus expandable pagination (`Show All` / `Show Less`).
- **Analytics (`pages/analytics.html`)**
  - **Income vs. expenses** comparison bar chart with net savings headline.
  - **Spending by category** doughnut chart and proportional progress list.
  - **Monthly performance** 6-month grouped bar chart (income vs. expenses).
  - **Expense distribution** sorted horizontal bar chart.
- **Settings (`pages/settings.html`)**
  - **Profile settings:** Edit full name, email, username, and upload/crop a profile photo.
  - **Appearance:** Switch between **Midnight Slate (Dark)** and **Daylight Slate (Light)** themes or match system preference.
  - **Data management:** Load 6 months of sample transactions, export a JSON backup, import JSON backups, clear transactions, or delete the local account.

## Project Structure

```text
moneyMind/
├── index.html                        # Sign-in and sign-up page
├── style.css                         # Shared layout, dark/light theme tokens, and responsive styles
├── README.md
├── images/                           # Brand logos and sign-in illustration
├── pages/
│   ├── dashboard.html                # Monthly overview and 4 dashboard charts
│   ├── transactions.html             # Transaction history, filters, add & edit forms
│   ├── analytics.html                # Detailed financial charts
│   └── settings.html                 # Profile, appearance, and data management
└── js/
    ├── script.js                     # Auth (sign-in / sign-up) logic
    ├── dashboard.js                  # Dashboard KPIs, recent table, and 4 Chart.js graphs
    ├── transaction.js                # Transaction CRUD, filtering, and pagination
    ├── analytics.js                  # Analytics summary and 4 Chart.js graphs
    ├── setting.js                    # Profile, theme switching, sample data, import/export
    └── services/
        ├── transactionService.js     # localStorage CRUD helpers for transactions
        └── profileService.js         # Profile syncing, theme persistence, and toast notifications
```

## Getting Started

Because the application uses native ES modules (`<script type="module">`), serve the project over HTTP rather than opening HTML files directly with `file://`.

1. **Using VS Code Live Server:**
   - Open the `moneyMind` folder in VS Code.
   - Right-click `index.html` and select **Open with Live Server**.
2. **Or using a local static server:**
   ```bash
   npx serve .
   ```
   Then open the displayed `http://localhost:...` URL in your browser.

### Quick Test Flow

1. Sign in on `index.html` using `admin@gmail.com` / `admin123` (or click **Sign Up** to create a local profile).
2. Go to **Settings → Data management** and click **Load sample data** to populate 6 months of sample transactions.
3. Explore **Dashboard**, **Transactions**, and **Analytics** across different months.

## Notes

- **Chart.js** is loaded via CDN (`https://cdn.jsdelivr.net/npm/chart.js`) on `pages/dashboard.html` and `pages/analytics.html`.
- All profile, theme, and transaction data is stored strictly in your browser's `localStorage` (`transactions`, `userProfile`, `moneyMindAccount`, `moneyMindTheme`, `moneyMindThemePref`).
