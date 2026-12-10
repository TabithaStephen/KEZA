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

  // A typical full month, scaled to hit each past month's exact total.
  const PAST_TEMPLATE = [
    [1, 'Toit Brewpub Dinner', 'dining', 2200],
    [3, 'BigBasket Monthly Groceries', 'dining', 3200],
    [6, 'Blue Tokai Coffee Roasters', 'dining', 450],
    [9, 'Swiggy Dinner Order', 'dining', 680],
    [13, 'Meghana Foods', 'dining', 820],
    [19, 'Swiggy Instamart Groceries', 'dining', 1490],
    [23, 'Third Wave Coffee', 'dining', 360],
    [27, "Nature's Basket Fresh Market", 'dining', 1900],
    [2, 'Airtel Fiber Broadband', 'housing', 1180],
    [8, 'BESCOM Electricity Bill', 'housing', 1750],
    [15, 'Society Maintenance', 'housing', 1500],
    [24, 'ACT Fibernet & Water', 'housing', 1620],
    [5, 'Namma Metro Card Top-up', 'transport', 500],
    [11, 'Shell Petrol', 'transport', 1800],
    [17, 'Uber — Koramangala', 'transport', 460],
    [26, 'Rapido Bike Taxi', 'transport', 150],
    [10, 'Amazon Order', 'shopping', 1650],
    [21, 'Decathlon Running Gear', 'shopping', 1800],
    [3, 'Cult.fit Monthly Renewal', 'health', 1750],
    [18, 'Apollo Pharmacy', 'health', 540],
    [14, 'Birthday Gift', 'other', 1200],
    [29, 'Movie Night — PVR', 'other', 900],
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
    const weighted = PAST_TEMPLATE.map(function (row) {
      return row[3] * (0.85 + random() * 0.3);
    });
    const sum = weighted.reduce(function (a, b) { return a + b; }, 0);
    const amounts = weighted.map(function (w) { return Math.round((w / sum) * target / 10) * 10; });

    // Put any rounding difference on the largest entry so the total is exact.
    const diff = target - amounts.reduce(function (a, b) { return a + b; }, 0);
    const largest = amounts.indexOf(Math.max.apply(null, amounts));
    amounts[largest] += diff;

    return PAST_TEMPLATE.map(function (row, i) {
      return makeExpense(year, monthIndex, row[0], row[1], row[2], amounts[i]);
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
