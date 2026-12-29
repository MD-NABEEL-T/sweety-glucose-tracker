import { Link } from 'react-router-dom';
import { Pencil, Trash2 } from 'lucide-react';
import SlotBadge from '../common/SlotBadge';
import { formatDisplayDate } from '../../utils/dateUtils';

const ReadingTable = ({ readings, showDate = true, onDeleteClick }) => (
  <div className="overflow-x-auto">
    <table className="w-full text-left text-sm">
      <thead>
        <tr className="border-b border-[#141619]/8 bg-[#f4f7f5]/60 font-mono text-[10px] font-semibold uppercase tracking-wider text-[#5a6270]">
          {showDate && <th className="py-3 pl-5 pr-3">Date</th>}
          <th className={`py-3 pr-3 ${showDate ? '' : 'pl-5'}`}>Time Slot</th>
          <th className="py-3 px-3 text-right">Reading</th>
          <th className="py-3 pl-3 pr-5 text-right">Actions</th>
        </tr>
      </thead>
      <tbody className="divide-y divide-[#141619]/6">
        {readings.map((reading) => (
          <tr
            key={reading.id}
            className="transition-colors hover:bg-[#eef7f4]/40"
          >
            {showDate && (
              <td className="whitespace-nowrap py-3.5 pl-5 pr-3 font-mono text-xs font-medium text-[#141619]">
                {formatDisplayDate(reading.date, { short: true })}
              </td>
            )}
            <td className={`whitespace-nowrap py-3.5 pr-3 ${showDate ? '' : 'pl-5'}`}>
              <SlotBadge slot={reading.slot} label={reading.slotLabel} />
            </td>
            <td className="whitespace-nowrap py-3.5 px-3 text-right">
              <span className="font-display text-lg font-bold text-[#141619] tabular-nums">
                {reading.value}
              </span>
              <span className="ml-1 font-mono text-[11px] text-[#5a6270]">mg/dL</span>
            </td>
            <td className="whitespace-nowrap py-3.5 pl-3 pr-5 text-right">
              <div className="inline-flex items-center gap-1">
                <Link
                  to={`/readings/${reading.id}/edit`}
                  className="inline-flex items-center gap-1 rounded-xl px-2.5 py-1.5 font-mono text-[11px] font-medium text-[#5a6270] transition-colors hover:bg-[#eef7f4] hover:text-[#17594a]"
                  aria-label={`Edit reading for ${reading.date} ${reading.slotLabel}`}
                >
                  <Pencil className="h-3.5 w-3.5" />
                  <span className="hidden sm:inline">Edit</span>
                </Link>
                {onDeleteClick && (
                  <button
                    type="button"
                    onClick={() => onDeleteClick(reading)}
                    className="inline-flex items-center gap-1 rounded-xl px-2.5 py-1.5 font-mono text-[11px] font-medium text-[#5a6270] transition-colors hover:bg-rose-50 hover:text-rose-700"
                    aria-label={`Delete reading for ${reading.date} ${reading.slotLabel}`}
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                    <span className="hidden sm:inline">Delete</span>
                  </button>
                )}
              </div>
            </td>
          </tr>
        ))}
      </tbody>
    </table>
  </div>
);

export default ReadingTable;
