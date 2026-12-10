/*
 * sample-data.js — realistic demo expenses loaded on first launch.
 *
 * The figures reproduce the Stitch designs: six monthly totals of
 * ₹26,400 · ₹28,900 · ₹22,400 · ₹25,360 · ₹27,130 and a current month of
 * ₹24,850 split 38 / 26 / 15 / 12 / 9 % across the five main categories.
 * Dates are generated relative to today, so the demo always looks current.
 * Every sample entry carries `sample: true` so it can be cleared later.
 */
(function () {
  const KEZA = (window.KEZA = window.KEZA || {});

  // Current month: [day, title, category, amount, notes?]
  const CURRENT_MONTH = [
    [10, 'Blue Tokai Coffee Roasters', 'dining', 420],
    [10, 'Corner House Bakery', 'dining', 290],
    [9, "Nature's Basket Fresh Market", 'dining', 2180, 'Weekly groceries'],
    [9, 'Third Wave Coffee', 'dining', 340],
    [8, 'BESCOM Electricity Bill', 'housing', 1840, 'Paid via UPI'],
    [8, 'Swiggy Dinner Order', 'dining', 610],
    [8, 'Rapido Bike Taxi', 'transport', 140],
    [7, 'Uber Premier — Indiranagar', 'transport', 385],
    [7, 'Dunzo Daily Essentials', 'dining', 280],
    [6, 'Zepto Groceries', 'dining', 890],
    [6, 'Shell Petrol', 'transport', 1790],
    [5, 'Fabindia Home Linen', 'shopping', 2980],
    [5, 'Starbucks Reserve', 'dining', 380],
    [5, 'Indane LPG Refill', 'housing', 1150],
    [4, 'Chai Point', 'dining', 120],
    [4, 'Uber — Koramangala', 'transport', 505],
    [3, 'Cult.fit Monthly Renewal', 'health', 1750],
    [3, 'Meghana Foods', 'dining', 720],
    [3, 'Ola Auto', 'transport', 410],
    [2, 'Airtel Fiber Broadband', 'housing', 1180],
    [2, 'BigBasket Staples', 'dining', 640],
    [2, 'Apollo Pharmacy', 'health', 510],
    [2, 'Jio Mobile Recharge', 'housing', 330],
    [1, 'Toit Brewpub Dinner', 'dining', 2550, 'Team dinner'],
    [1, 'Society Maintenance', 'housing', 1500],
    [1, 'BWSSB Water Bill', 'housing', 460],
    [1, 'Namma Metro Card Top-up', 'transport', 500],
  ];

  // A typical past month. Three kinds of entries, so history looks real:
  //   fixed    — subscriptions / fixed bills: same day, same amount every month
  //   bill     — utilities: same day, amount varies a little (±8%)
  //   variable — everyday spending: random day, amount and frequency
  // Only `variable` entries are scaled so each month hits its exact total.
  // [kind, day, title, category, amount, probability (variable only)]
  const PAST_TEMPLATE = [
    ['fixed', 1, 'Society Maintenance', 'housing', 1500],
    ['fixed', 1, 'Namma Metro Card Top-up', 'transport', 500],
    ['fixed', 2, 'Airtel Fiber Broadband', 'housing', 1180],
    ['fixed', 2, 'Jio Mobile Recharge', 'housing', 330],
    ['fixed', 3, 'Cult.fit Monthly Renewal', 'health', 1750],
    ['fixed', 12, 'Netflix Premium', 'other', 649],
    ['bill', 1, 'BWSSB Water Bill', 'housing', 450],
    ['bill', 8, 'BESCOM Electricity Bill', 'housing', 1750],
    ['variable', 0, 'BigBasket Monthly Groceries', 'dining', 3200, 1],
    ['variable', 0, 'Toit Brewpub Dinner', 'dining', 2200, 0.8],
    ['variable', 0, "Nature's Basket Fresh Market", 'dining', 1900, 0.9],
    ['variable', 0, 'Swiggy Instamart Groceries', 'dining', 1490, 0.9],
    ['variable', 0, 'Meghana Foods', 'dining', 820, 0.8],
    ['variable', 0, 'Swiggy Dinner Order', 'dining', 680, 0.9],
    ['variable', 0, 'Zomato Weekend Order', 'dining', 540, 0.7],
    ['variable', 0, 'Blue Tokai Coffee Roasters', 'dining', 450, 0.9],
    ['variable', 0, 'Third Wave Coffee', 'dining', 360, 0.8],
    ['variable', 0, 'Shell Petrol', 'transport', 1800, 0.9],
    ['variable', 0, 'Uber — Koramangala', 'transport', 460, 0.9],
    ['variable', 0, 'Rapido Bike Taxi', 'transport', 150, 0.8],
    ['variable', 0, 'Amazon Order', 'shopping', 1650, 0.9],
    ['variable', 0, 'Decathlon Running Gear', 'shopping', 1800, 0.4],
    ['variable', 0, 'Apollo Pharmacy', 'health', 540, 0.6],
    ['variable', 0, 'Movie Night — PVR', 'other', 900, 0.6],
    ['variable', 0, 'Birthday Gift', 'other', 1200, 0.3],
  ];

  // Oldest → newest: 5 months ago … last month.
  const PAST_TOTALS = [26400, 28900, 22400, 25360, 27130];

  // Small deterministic random generator so the demo is the same every time.
  function seededRandom(seed) {
    let state = seed;
    return function () {
      state = (state * 1664525 + 1013904223) % 4294967296;
      return state / 4294967296;
    };
  }

  function makeExpense(year, monthIndex, day, title, category, amount, notes) {
    const lastDay = new Date(year, monthIndex + 1, 0).getDate();
    const date = new Date(year, monthIndex, Math.min(day, lastDay));
    return {
      title: title,
      category: category,
      amount: amount,
      date: KEZA.format.toISODate(date),
      notes: notes || '',
      sample: true,
    };
  }

  /** Builds a past month whose entries add up to exactly `target`. */
  function buildPastMonth(year, monthIndex, target, seed) {
    const random = seededRandom(seed);
    const rows = [];
    PAST_TEMPLATE.forEach(function (t) {
      const kind = t[0];
      if (kind === 'fixed') {
        rows.push({ day: t[1], title: t[2], category: t[3], amount: t[4], fixed: true });
      } else if (kind === 'bill') {
        rows.push({ day: t[1], title: t[2], category: t[3], amount: Math.round(t[4] * (0.92 + random() * 0.16) / 10) * 10, fixed: true });
      } else if (random() < t[5]) {
        rows.push({ day: 1 + Math.floor(random() * 28), title: t[2], category: t[3], weight: t[4] * (0.55 + random() * 0.9), fixed: false });
      }
    });

    // Scale the everyday entries to fill what the fixed costs leave.
    const fixedTotal = rows.reduce(function (sum, r) { return sum + (r.fixed ? r.amount : 0); }, 0);
    const variable = rows.filter(function (r) { return !r.fixed; });
    const weightSum = variable.reduce(function (sum, r) { return sum + r.weight; }, 0);
    const room = target - fixedTotal;
    variable.forEach(function (r) { r.amount = Math.max(50, Math.round((r.weight / weightSum) * room / 10) * 10); });

    // Put any rounding difference on the largest everyday entry so the total is exact.
    const diff = target - rows.reduce(function (sum, r) { return sum + r.amount; }, 0);
    const largest = variable.reduce(function (a, b) { return b.amount > a.amount ? b : a; });
    largest.amount += diff;

    return rows.map(function (r) {
      return makeExpense(year, monthIndex, r.day, r.title, r.category, r.amount);
    });
  }

  /** Returns the full demo dataset relative to `today`. */
  function buildSampleData(today) {
    const now = today || new Date();
    const list = [];

    PAST_TOTALS.forEach(function (total, i) {
      const monthsAgo = PAST_TOTALS.length - i;
      const d = new Date(now.getFullYear(), now.getMonth() - monthsAgo, 1);
      list.push.apply(list, buildPastMonth(d.getFullYear(), d.getMonth(), total, 7 + i * 31));
    });

    // Current-month entries never land after today.
    CURRENT_MONTH.forEach(function (row) {
      list.push(makeExpense(now.getFullYear(), now.getMonth(), Math.min(row[0], now.getDate()), row[1], row[2], row[3], row[4]));
    });

    return list;
  }

  KEZA.buildSampleData = buildSampleData;
})();
