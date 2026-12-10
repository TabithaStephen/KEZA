# KEZA — A clearer relationship with money

> Not just where your money goes. A clearer understanding of what it can do.

KEZA is a premium personal expense tracker that runs entirely in your browser. Record everyday expenses in Indian Rupees (₹), organise them by category, and see where your money goes through monthly summaries and clear, calm charts.

KEZA has a premium dark interface: deep black and charcoal surfaces, softly lit rounded cards, and champagne and mustard-gold accents on the navigation, charts and progress rings. Headings use Cormorant Garamond, the wordmark uses Cinzel and body text uses Inter. The four screens (Overview, Transactions, Analytics and Add Expense) began as Google Stitch exports and share one sidebar, one design system and one data store.

## Features

- **Cinematic sign-in** (`login.html`) with demo authentication:
  - email or username plus password, show/hide password and Remember me
  - "Use demo account" to reveal or fill in the credentials
  - a forgot-password view (no fake emails)
  - every page protected, and Log out in the sidebar

- **Add expenses** with an amount, title, category, date and optional notes, plus inline validation.
- **Edit and delete** any expense. Every delete can be undone from the confirmation message.
- **Six categories:** Dining & Groceries, Housing & Utilities, Transport, Shopping, Health & Wellness, and Other.
- **Search, filter and sort** transactions by title, category, notes or month. A summary strip shows the filtered total, the entry count and the largest expense.
- **Add Expense** has a live budget check that shows how the new expense affects this month's budget and its category.
- **Overview dashboard:** total spending with a trend sparkline, monthly budget usage (₹35,000 by default), average daily spend, a 6- or 12-month spending chart, a budget progress ring with a daily allowance and on-track guidance, recent transactions with quick delete (and Undo), top categories for this month or last month, and a spending insight.
- **Analytics:** monthly expenditure, change from the previous month, average daily spend, highest category, a six-month trend line (peak month, lowest month, comparison with the six-month average), a category breakdown, and a monthly summaries table.
- **Categories:** every category with its icon, colour, monthly total, share of spending, entry count and change from the previous month, for any month you choose. Each card links to the matching transactions.
- **Settings:** change the monthly budget (saved and used across every screen), see currency details (INR, ₹, Indian digit grouping), and manage sample data with a confirmation step.
- **KEZA Intelligence:** the forward-looking side of KEZA (details below).
  - **Spending insights** in plain language, with figures, the comparison period, a short explanation and a suggestion.
  - **A month-end forecast** that shows its calculation.
  - **Recurring-expense detection** that you confirm or dismiss.
- **Savings goals:** create, edit and delete goals with a target amount, the amount saved and an optional date. Each goal shows its progress, what's left and a suggested monthly amount. Goals are stored separately and **never count as expenses**.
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

Open `index.html` (or `login.html`) in Chrome, Edge or Safari and sign in with the demo account below.

**Option 2: run a local server (recommended)**

Some browsers, such as Firefox, keep LocalStorage separately for each `file://` page. A local server makes every screen share the same data:

```bash
# from the project folder
python -m http.server 8000
# then open http://localhost:8000
```

The VS Code **Live Server** extension works too.

> An internet connection is needed the first time the app loads, to fetch Tailwind, Chart.js and Google Fonts from their CDNs. Without Chart.js the charts show a short notice and the rest of the app still works.

## Deploy on Vercel

KEZA is a static site with no build step:

1. Push the repository to GitHub.
2. In Vercel choose **Add New → Project**, then import the repository.
3. Use **Framework Preset: Other**. Leave **Build Command** empty, and set **Output Directory** to `./` (the repository root).
4. Deploy. `index.html` is served at `/`; without a session it sends visitors to `login.html`.

Every page is a real file (`/transactions.html`, `/analytics.html` and so on), so links and page refreshes work without any rewrite rules. All data stays in each visitor's own browser.

## Project structure

```
KEZA/
├── login.html            # Cinematic sign-in (entry point without a session)
├── index.html            # Overview dashboard
├── transactions.html     # Search, filter, sort, edit, delete
├── analytics.html        # Trends, category breakdown, monthly summaries
├── add-expense.html      # Add expense form + live budget check
├── categories.html       # Per-category totals and shares by month
├── settings.html         # Monthly budget, currency, sample data
├── intelligence.html     # Insights, month-end forecast, recurring expenses
├── goals.html            # Savings goals
└── assets/
    ├── css/keza.css                # Small global styles (icons, toast, inputs)
    ├── css/login.css               # Sign-in screen atmosphere and form styles
    └── js/
        ├── auth.js                 # Demo account, session, page guard, logout (central)
        ├── tailwind.config.js      # Shared dark & gold design tokens (colours, type, spacing)
        ├── format.js               # ₹ formatting, dates, HTML escaping
        ├── categories.js           # The single list of categories, icons, colours
        ├── sample-data.js          # First-launch demo data
        ├── store.js                # LocalStorage data layer (add/edit/delete/undo)
        ├── stats.js                # All calculations (totals, averages, breakdowns)
        ├── intelligence.js         # Insights, forecast and recurring detection (pure functions)
        ├── plans.js                # Savings goals + recurring confirmations storage
        ├── charts.js               # Gold Chart.js charts + SVG sparkline / ring / bar helpers
        ├── shell.js                # Sidebar + profile, mobile menu, toasts, modals
        └── pages/
            ├── overview.js
            ├── transactions.js
            ├── analytics.js
            ├── categories.js
            ├── settings.js
            ├── intelligence.js
            ├── goals.js
            ├── login.js
            └── add-expense.js
```

## Demo sign-in

KEZA opens on `login.html`. The demo account is set in **one place**, `DEMO_ACCOUNT` in `assets/js/auth.js`:

| Email | Username | Password |
| --- | --- | --- |
| `demo@keza.app` | `demo` | `Keza@2026` |

- `auth.js` loads first on every page. Without a session it redirects to the login page before the page renders, then returns you to the page you asked for.
- **Remember me** keeps the session in LocalStorage for 30 days. Without it, the session lasts until the browser tab closes. Either way, a refresh keeps you signed in.
- **Log out** removes only `keza.session.v1`. Expenses, budget, goals and preferences are never deleted.

> ⚠️ **Demonstration only.** The credentials are in client-side code and the session is a flag in browser storage. This is not real security and does not protect financial data from anyone with access to the browser. A real deployment needs a server-side identity provider.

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

## What each screen is for

| Screen | Question it answers |
| --- | --- |
| Overview | Where do I stand right now? |
| Transactions | What did I spend money on? |
| Analytics | What happened to my spending over time? |
| Intelligence | What should I understand or anticipate? |
| Savings Goals | What am I working towards? |
| Categories | Where does my spending belong? |
| Settings | How do I configure KEZA? |

## KEZA Intelligence: how it works

Everything is plain arithmetic, done in your browser on your saved expenses. There is no AI service, and no data leaves the device.

**Spending insights** (`KEZA.intel.insights`) compare like with like. The first N days of this month are compared with the same N days of up to three previous months. Analytics compares full months, so this doesn't repeat it. An insight is only reported when a change is large in both percentage and rupees:
- the overall pace
- per-category spending and purchase frequency
- average purchase size
- a category taking a bigger share
- unusually large purchases, compared with that merchant's own history where there is one
- the last 7 days against your usual week
- weekend against weekday everyday spending

Monthly comparisons start on day 5. With too little history KEZA says so rather than guessing.

**Month-end forecast** (`KEZA.intel.forecast`):
- Pace estimate = spent so far ÷ days elapsed × days in the month.
- Once you confirm recurring expenses, the estimate is refined: confirmed commitments are taken out before the everyday pace is projected forward, and commitments still due this month are added on.
- In the first week, the estimate is blended with your recent months' average.
- The card shows each step and is always labelled as an estimate.

**Recurring detection** (`KEZA.intel.detectRecurring`) needs all of these:
- at least 3 payments to the same merchant in the same category
- regular gaps: weekly, fortnightly, monthly or quarterly
- an amount that varies by no more than 15%
- a pattern that is still active

Repeated one-off purchases at irregular times or amounts are ignored. Suggestions stay separate from the commitments you confirm. KEZA never creates transactions or payments.

The daily allowance (remaining budget ÷ days left) stays on Overview's Monthly Progress card. Its tip and the Overview insight banner use the same Intelligence calculations, so the two screens never disagree.

## Storage keys

| Key | Holds |
| --- | --- |
| `keza.expenses.v1` | Expenses (the single source of truth for spending) |
| `keza.settings.v1` | Monthly budget |
| `keza.goals.v1` | Savings goals (separate from expenses) |
| `keza.recurring.v1` | Confirmed and dismissed recurring suggestions |
| `keza.session.v1` | Demo sign-in session (LocalStorage with Remember me, otherwise SessionStorage) |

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
