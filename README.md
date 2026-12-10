# KEZA — A clearer relationship with money

KEZA is a premium personal expense tracker that runs entirely in your browser. Record everyday expenses in Indian Rupees (₹), organise them by category, and see where your money goes through monthly summaries and clear, calm charts.

KEZA has a premium dark interface: deep black and charcoal surfaces, softly lit rounded cards, and champagne and mustard-gold accents on the navigation, charts and progress rings. Headings use Cormorant Garamond, the wordmark uses Cinzel and body text uses Inter. The four screens (Overview, Transactions, Analytics and Add Expense) began as Google Stitch exports and share one sidebar, one design system and one data store.

## Features

- **Add expenses** with an amount, title, category, date and optional notes, plus inline validation.
- **Edit and delete** any expense. Every delete can be undone from the confirmation message.
- **Six categories:** Dining & Groceries, Housing & Utilities, Transport, Shopping, Health & Wellness, and Other.
- **Search, filter and sort** transactions by title, category, notes or month. A summary strip shows the filtered total, the entry count and the largest expense.
- **Add Expense** has a live budget check that shows how the new expense affects this month's budget and its category.
- **Overview dashboard:** total spending with a trend sparkline, monthly budget usage (₹35,000 by default), average daily spend, a 6- or 12-month spending chart, a budget progress ring with a daily allowance and on-track guidance, recent transactions with quick delete (and Undo), top categories for this month or last month, and a spending insight.
- **Analytics:** monthly expenditure, change from the previous month, average daily spend, highest category, a six-month trend line (peak month, lowest month, comparison with the six-month average), a category breakdown, and a monthly summaries table.
- **Categories:** every category with its icon, colour, monthly total, share of spending, entry count and change from the previous month, for any month you choose. Each card links to the matching transactions.
- **Settings:** change the monthly budget (saved and used across every screen), see currency details (INR, ₹, Indian digit grouping), and manage sample data with a confirmation step.
- **Persistent storage:** everything is saved in your browser's LocalStorage, and open tabs stay in sync.
- **Sample data:** realistic demo data loads on first launch. **Clear sample data** in the sidebar removes it (with Undo) and leaves your own entries untouched.
- **Responsive** layouts for desktop, tablet and mobile, including a slide-in navigation menu.

Every figure is calculated from your saved expenses. Nothing is hardcoded.

## Tech stack

| Layer | Technology |
| --- | --- |
| Markup | HTML5 |
| Styling | Tailwind CSS (Play CDN) with one shared design config, plus a small `keza.css` |
| Logic | Vanilla JavaScript (no framework, no build step) |
| Charts | [Chart.js 4](https://www.chartjs.org/) via CDN |
| Storage | Browser LocalStorage |

## Getting started

KEZA has no build step and no dependencies to install.

**Option 1: open it directly**

Open `index.html` in Chrome, Edge or Safari.

**Option 2: run a local server (recommended)**

Some browsers, such as Firefox, keep LocalStorage separately for each `file://` page. A local server makes every screen share the same data:

```bash
# from the project folder
python -m http.server 8000
# then open http://localhost:8000
```

The VS Code **Live Server** extension works too.

> An internet connection is needed the first time the app loads, to fetch Tailwind, Chart.js and Google Fonts from their CDNs. Without Chart.js the charts show a short notice and the rest of the app still works.

## Project structure

```
KEZA/
├── index.html            # Overview dashboard
├── transactions.html     # Search, filter, sort, edit, delete
├── analytics.html        # Trends, category breakdown, monthly summaries
├── add-expense.html      # Add expense form + live budget check
├── categories.html       # Per-category totals and shares by month
├── settings.html         # Monthly budget, currency, sample data
└── assets/
    ├── css/keza.css                # Small global styles (icons, toast, inputs)
    └── js/
        ├── tailwind.config.js      # Shared dark & gold design tokens (colours, type, spacing)
        ├── format.js               # ₹ formatting, dates, HTML escaping
        ├── categories.js           # The single list of categories, icons, colours
        ├── sample-data.js          # First-launch demo data
        ├── store.js                # LocalStorage data layer (add/edit/delete/undo)
        ├── stats.js                # All calculations (totals, averages, breakdowns)
        ├── charts.js               # Gold Chart.js charts + SVG sparkline / ring / bar helpers
        ├── shell.js                # Sidebar + profile, mobile menu, toasts, modals
        └── pages/
            ├── overview.js
            ├── transactions.js
            ├── analytics.js
            ├── categories.js
            ├── settings.js
            └── add-expense.js
```

## How the screens share data

1. **`store.js`** is the only file that reads or writes LocalStorage (key `keza.expenses.v1`).
2. Every page subscribes with `KEZA.store.subscribe(render)`. Any add, edit, delete or undo re-renders the page. Changes made in another tab arrive through the browser's `storage` event.
3. **`stats.js`** turns the raw list of expenses into the numbers each screen shows, so the Overview and Analytics screens always agree.

Each expense is stored as:

```json
{
  "id": "…",
  "title": "Blue Tokai Coffee Roasters",
  "amount": 420,
  "category": "dining",
  "date": "2026-12-10",
  "notes": "",
  "sample": false,
  "createdAt": 1765360000000,
  "updatedAt": 1765360000000
}
```

## How the numbers are calculated

- **This month:** the sum of the current calendar month's expenses.
- **vs. previous month:** this month so far compared with all of last month.
- **Average daily spend:** this month's total divided by the days elapsed so far. The previous month's daily pace is its total divided by the number of days in that month.
- **6-month average:** the mean of the last six monthly totals, including the current month.
- **Category shares:** rounded with the largest-remainder method so they always add up to 100%.

## Personalising

The name and initials in the sidebar and greeting are set in `PROFILE` at the top of `assets/js/shell.js`. Change the monthly budget on the **Settings** page; it defaults to ₹35,000 and is saved under the `keza.settings.v1` LocalStorage key.

## Resetting the app

To start completely fresh, open your browser's developer tools and run:

```js
localStorage.removeItem('keza.expenses.v1');
location.reload();
```
