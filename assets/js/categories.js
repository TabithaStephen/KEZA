/*
 * categories.js — the single list of expense categories.
 * Form pills, filters, legends and charts all read from here, so a
 * category's label, icon and colour are identical on every screen.
 * Colours come from the Stitch doughnut chart; "Other" uses neutral grey.
 */
(function () {
  const KEZA = (window.KEZA = window.KEZA || {});

  const CATEGORIES = [
    { id: 'dining',    label: 'Dining & Groceries',  short: 'Dining',    icon: 'restaurant',     color: '#193D32' },
    { id: 'housing',   label: 'Housing & Utilities', short: 'Utilities', icon: 'bolt',           color: '#5A7E71' },
    { id: 'transport', label: 'Transport',           short: 'Transport', icon: 'directions_car', color: '#B7C7B2' },
    { id: 'shopping',  label: 'Shopping',            short: 'Shopping',  icon: 'shopping_bag',   color: '#7E544D' },
    { id: 'health',    label: 'Health & Wellness',   short: 'Wellness',  icon: 'fitness_center', color: '#DEE4DB' },
    { id: 'other',     label: 'Other',               short: 'Other',     icon: 'receipt_long',   color: '#858B83' },
  ];

  const byId = {};
  CATEGORIES.forEach(function (c) { byId[c.id] = c; });

  /** Look up a category by id; unknown ids fall back to "Other". */
  function getCategory(id) {
    return byId[id] || byId.other;
  }

  KEZA.CATEGORIES = CATEGORIES;
  KEZA.getCategory = getCategory;
})();
