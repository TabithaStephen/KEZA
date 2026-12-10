/*
 * categories.js — the single list of expense categories.
 * Form pills, filters, legends and charts all read from here, so a
 * category's label, icon and colour are identical on every screen.
 * Colours are shades of the KEZA gold palette; "Other" uses neutral grey.
 */
(function () {
  const KEZA = (window.KEZA = window.KEZA || {});

  const CATEGORIES = [
    { id: 'dining',    label: 'Dining & Groceries',  short: 'Dining',    icon: 'restaurant',     color: '#E2B65F' },
    { id: 'housing',   label: 'Housing & Utilities', short: 'Utilities', icon: 'bolt',           color: '#B8862F' },
    { id: 'transport', label: 'Transport',           short: 'Transport', icon: 'directions_car', color: '#F3E0B5' },
    { id: 'shopping',  label: 'Shopping',            short: 'Shopping',  icon: 'shopping_bag',   color: '#8E6824' },
    { id: 'health',    label: 'Health & Wellness',   short: 'Wellness',  icon: 'fitness_center', color: '#5C4419' },
    { id: 'other',     label: 'Other',               short: 'Other',     icon: 'receipt_long',   color: '#6F6B64' },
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
