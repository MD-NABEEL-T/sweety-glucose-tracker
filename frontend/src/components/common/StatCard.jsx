const TONE_STYLES = {
  teal: 'bg-[#eef7f4] text-[#17594a] border-[#17594a]/15',
  emerald: 'bg-[#eaf6f0] text-[#1d6f52] border-[#1d6f52]/15',
  sky: 'bg-[#edf5f8] text-[#1e5f74] border-[#1e5f74]/15',
  slate: 'bg-[#f4f7f5] text-[#5a6270] border-[#141619]/10',
};

const StatCard = ({ label, value, unit, helper, icon: Icon, tone = 'teal' }) => (
  <div className="rounded-2xl border border-[#141619]/10 bg-white p-5 shadow-card transition-all duration-200 hover:-translate-y-0.5 hover:border-[#17594a]/30 hover:shadow-soft">
    <div className="flex items-start justify-between gap-3">
      <div className="min-w-0">
        <p className="font-mono text-[11px] font-medium uppercase tracking-wider text-[#5a6270]">
          {label}
        </p>
        <div className="mt-2.5 flex items-baseline gap-1.5">
          <span className="font-display text-3xl font-bold tracking-tight text-[#141619] tabular-nums">
            {value}
          </span>
          {unit && value !== '—' && (
            <span className="font-mono text-[11px] font-medium text-[#5a6270]">{unit}</span>
          )}
        </div>
        {helper && <p className="mt-1.5 font-mono text-[11px] text-[#5a6270]">{helper}</p>}
      </div>
      {Icon && (
        <div
          className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border ${
            TONE_STYLES[tone] || TONE_STYLES.teal
          }`}
        >
          <Icon className="h-4 w-4" strokeWidth={2.2} />
        </div>
      )}
    </div>
  </div>
);

export default StatCard;
