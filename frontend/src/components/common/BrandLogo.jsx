import { Droplet } from 'lucide-react';

const BrandLogo = ({ compact = false, subtitle = 'Glucose Tracker' }) => (
  <div className="flex items-center gap-2.5 select-none">
    <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[#17594a] text-white shadow-sm ring-1 ring-[#17594a]/20">
      <Droplet className="h-4 w-4" strokeWidth={2.2} />
    </div>
    {!compact && (
      <div className="leading-tight">
        <span className="block font-display text-lg font-bold tracking-tight text-[#141619]">
          Sweety
        </span>
        {subtitle && (
          <span className="block font-mono text-[10px] uppercase tracking-wider text-[#17594a]">
            {subtitle}
          </span>
        )}
      </div>
    )}
  </div>
);

export default BrandLogo;
