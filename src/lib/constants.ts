export const URGENCY_LABELS: Record<number, string> = {
  1: 'Routine',
  2: 'Low',
  3: 'Moderate',
  4: 'High',
  5: 'Emergency',
};

export const URGENCY_BADGE_CLASS: Record<number, string> = {
  1: 'badge-neutral',
  2: 'badge-neutral',
  3: 'badge-blue',
  4: 'badge-amber',
  5: 'badge-red',
};

export const CATEGORIES = [
  { id: 'fresh-produce',   name: 'Fresh Produce',    icon: '🥦', unit: 'lb',   perishability_days: 7   },
  { id: 'dairy',           name: 'Dairy',             icon: '🥛', unit: 'lb',   perishability_days: 14  },
  { id: 'meat-protein',    name: 'Meat & Protein',    icon: '🥩', unit: 'lb',   perishability_days: 5   },
  { id: 'canned-goods',    name: 'Canned Goods',      icon: '🥫', unit: 'item', perishability_days: 730 },
  { id: 'dry-goods',       name: 'Dry Goods',         icon: '🌾', unit: 'lb',   perishability_days: 365 },
  { id: 'bread-bakery',    name: 'Bread & Bakery',    icon: '🍞', unit: 'item', perishability_days: 5   },
  { id: 'hygiene',         name: 'Hygiene Products',  icon: '🧼', unit: 'item', perishability_days: 730 },
  { id: 'baby-supplies',   name: 'Baby Supplies',     icon: '👶', unit: 'item', perishability_days: 365 },
  { id: 'prepared-meals',  name: 'Prepared Meals',    icon: '🍽️', unit: 'meal', perishability_days: 2   },
  { id: 'beverages',       name: 'Beverages',         icon: '💧', unit: 'item', perishability_days: 365 },
];

export const UNITS = ['lb', 'kg', 'item', 'meal', 'box'] as const;
