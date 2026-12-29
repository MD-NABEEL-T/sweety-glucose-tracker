const READING_SLOTS = [
  {
    key: 'MORNING_FASTING',
    label: 'Morning (fasting)',
    article: 'a',
    order: 1,
  },
  {
    key: 'AFTER_BREAKFAST',
    label: 'After breakfast',
    article: 'an',
    order: 2,
  },
  {
    key: 'AFTER_LUNCH',
    label: 'After lunch',
    article: 'an',
    order: 3,
  },
  {
    key: 'AFTER_DINNER',
    label: 'After dinner',
    article: 'an',
    order: 4,
  },
];

const SLOT_BY_KEY = Object.fromEntries(READING_SLOTS.map((slot) => [slot.key, slot]));

const SLOT_BY_LABEL_LOWER = Object.fromEntries(
  READING_SLOTS.map((slot) => [slot.label.toLowerCase(), slot])
);

const ALLOWED_SLOT_KEYS = READING_SLOTS.map((slot) => slot.key);

const GLUCOSE_MIN = 40;
const GLUCOSE_MAX = 600;
const MAX_READINGS_PER_DAY = 4;

const normalizeSlotKey = (input) => {
  if (typeof input !== 'string') return null;
  const trimmed = input.trim();
  if (SLOT_BY_KEY[trimmed]) return trimmed;
  const upper = trimmed.toUpperCase().replace(/\s+/g, '_');
  if (SLOT_BY_KEY[upper]) return upper;
  const byLabel = SLOT_BY_LABEL_LOWER[trimmed.toLowerCase()];
  return byLabel ? byLabel.key : null;
};

const getSlotMeta = (slotKey) => SLOT_BY_KEY[slotKey] || null;

const getSlotLabel = (slotKey) => SLOT_BY_KEY[slotKey]?.label || slotKey;

const getDuplicateSlotMessage = (slotKey) => {
  const meta = getSlotMeta(slotKey);
  if (!meta) return 'You already have a reading for this time slot and date.';
  return `You already have ${meta.article} ${meta.label} reading for this date.`;
};

module.exports = {
  READING_SLOTS,
  SLOT_BY_KEY,
  ALLOWED_SLOT_KEYS,
  GLUCOSE_MIN,
  GLUCOSE_MAX,
  MAX_READINGS_PER_DAY,
  normalizeSlotKey,
  getSlotMeta,
  getSlotLabel,
  getDuplicateSlotMessage,
};
