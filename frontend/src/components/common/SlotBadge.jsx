import { getSlotMeta } from '../../constants/readings';

const SlotBadge = ({ slot, label }) => {
  const meta = getSlotMeta(slot);
  const displayLabel = label || meta?.label || slot;
  const badgeClass = meta?.badgeClass || 'bg-slate-50 text-slate-700 border-slate-200';
  const dotClass = meta?.dotClass || 'bg-slate-400';

  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-xs font-medium ${badgeClass}`}
    >
      <span className={`h-1.5 w-1.5 rounded-full ${dotClass}`} />
      {displayLabel}
    </span>
  );
};

export default SlotBadge;
