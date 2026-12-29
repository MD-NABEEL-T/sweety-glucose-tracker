export const READING_SLOTS = [
  {
    key: 'MORNING_FASTING',
    label: 'Morning (fasting)',
    shortLabel: 'Fasting',
    article: 'a',
    order: 1,
    badgeClass: 'bg-emerald-50 text-emerald-700 border-emerald-200',
    dotClass: 'bg-emerald-500',
  },
  {
    key: 'AFTER_BREAKFAST',
    label: 'After breakfast',
    shortLabel: 'Breakfast',
    article: 'an',
    order: 2,
    badgeClass: 'bg-teal-50 text-teal-700 border-teal-200',
    dotClass: 'bg-teal-500',
  },
  {
    key: 'AFTER_LUNCH',
    label: 'After lunch',
    shortLabel: 'Lunch',
    article: 'an',
    order: 3,
    badgeClass: 'bg-cyan-50 text-cyan-700 border-cyan-200',
    dotClass: 'bg-cyan-600',
  },
  {
    key: 'AFTER_DINNER',
    label: 'After dinner',
    shortLabel: 'Dinner',
    article: 'an',
    order: 4,
    badgeClass: 'bg-sky-50 text-sky-700 border-sky-200',
    dotClass: 'bg-sky-600',
  },
];

export const SLOT_BY_KEY = Object.fromEntries(
  READING_SLOTS.map((slot) => [slot.key, slot])
);

export const GLUCOSE_MIN = 40;
export const GLUCOSE_MAX = 600;
export const MAX_READINGS_PER_DAY = 4;

export const getSlotMeta = (slotKey) => SLOT_BY_KEY[slotKey] || null;
export const getSlotLabel = (slotKey) => SLOT_BY_KEY[slotKey]?.label || slotKey;
