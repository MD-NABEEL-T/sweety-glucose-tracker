import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Plus,
  CalendarCheck,
  CalendarRange,
  CalendarClock,
  ChevronLeft,
  ChevronRight,
  ArrowRight,
  Droplet,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { fetchDailyReport } from '../api/reportApi';
import { deleteReading } from '../api/readingApi';
import { extractApiError } from '../api/client';
import { MAX_READINGS_PER_DAY, READING_SLOTS } from '../constants/readings';
import {
  getTodayDateString,
  shiftDateString,
  formatDisplayDate,
} from '../utils/dateUtils';
import Card from '../components/common/Card';
import Button from '../components/common/Button';
import DailyGauge from '../components/common/DailyGauge';
import ErrorAlert from '../components/common/ErrorAlert';
import LoadingSpinner from '../components/common/LoadingSpinner';
import EmptyState from '../components/common/EmptyState';
import ReportStatsGrid from '../components/reports/ReportStatsGrid';
import ReadingTable from '../components/readings/ReadingTable';
import DeleteReadingModal from '../components/readings/DeleteReadingModal';

const DashboardPage = () => {
  const { user } = useAuth();
  const today = getTodayDateString();
  const [selectedDate, setSelectedDate] = useState(today);
  const [report, setReport] = useState(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState('');
  const [readingToDelete, setReadingToDelete] = useState(null);
  const [isDeleting, setIsDeleting] = useState(false);

  const loadDashboard = useCallback(async (date) => {
    setIsLoading(true);
    setError('');
    try {
      const data = await fetchDailyReport(date);
      setReport(data);
    } catch (err) {
      setError(extractApiError(err, 'Failed to load dashboard data.').message);
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    loadDashboard(selectedDate);
  }, [selectedDate, loadDashboard]);

  const handleConfirmDelete = async () => {
    if (!readingToDelete) return;
    setIsDeleting(true);
    try {
      await deleteReading(readingToDelete.id);
      setReadingToDelete(null);
      await loadDashboard(selectedDate);
    } catch (err) {
      setError(extractApiError(err, 'Failed to delete reading.').message);
      setReadingToDelete(null);
    } finally {
      setIsDeleting(false);
    }
  };

  const count = report?.total || 0;
  const isToday = selectedDate === today;
  const firstName = user?.name ? user.name.split(' ')[0] : 'there';

  const readingsBySlot = new Map(
    (report?.readings || []).map((reading) => [reading.slot, reading])
  );

  return (
    <div className="space-y-6">
      {/* Editorial header row */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <div className="eyebrow-pill mb-2.5">
            <span className="h-1.5 w-1.5 rounded-full bg-[#17594a]" />
            Dashboard
          </div>
          <h1 className="font-display text-2xl font-bold tracking-tight text-[#141619] sm:text-4xl">
            Welcome back, {firstName}
          </h1>
          <p className="mt-1 font-mono text-xs text-[#5a6270]">
            {formatDisplayDate(selectedDate, { includeWeekday: true })}
            {isToday ? ' · Today' : ''}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <div className="inline-flex items-center rounded-xl border border-[#141619]/12 bg-white p-1 shadow-card">
            <button
              type="button"
              onClick={() => setSelectedDate((prev) => shiftDateString(prev, -1))}
              className="rounded-lg p-1.5 text-[#5a6270] hover:bg-[#f4f7f5] hover:text-[#141619]"
              aria-label="Previous day"
            >
              <ChevronLeft className="h-4 w-4" />
            </button>
            <input
              type="date"
              value={selectedDate}
              max={today}
              onChange={(e) => {
                if (e.target.value && e.target.value <= today) {
                  setSelectedDate(e.target.value);
                }
              }}
              className="border-0 bg-transparent px-2 font-mono text-xs font-medium text-[#141619] focus:outline-none"
              aria-label="Select date"
            />
            <button
              type="button"
              disabled={isToday}
              onClick={() => setSelectedDate((prev) => shiftDateString(prev, 1))}
              className="rounded-lg p-1.5 text-[#5a6270] hover:bg-[#f4f7f5] hover:text-[#141619] disabled:opacity-35 disabled:hover:bg-transparent"
              aria-label="Next day"
            >
              <ChevronRight className="h-4 w-4" />
            </button>
          </div>

          <Link to={`/readings/new?date=${selectedDate}`}>
            <Button>
              <Plus className="h-4 w-4" />
              Add Reading
            </Button>
          </Link>
        </div>
      </div>

      <ErrorAlert message={error} />

      {/* Daily progress gauge + 4-slot architectural overview */}
      <Card>
        <div className="flex flex-col gap-6 md:flex-row md:items-center">
          <div className="flex flex-col items-center justify-center rounded-2xl border border-[#141619]/8 bg-[#f4f7f5] px-6 py-5 sm:min-w-[168px]">
            <DailyGauge count={count} max={MAX_READINGS_PER_DAY} size={114} />
            <p className="mt-2 font-mono text-[10px] uppercase tracking-wider text-[#5a6270]">
              Daily Quota
            </p>
          </div>

          <div className="flex-1 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h2 className="font-display text-lg font-bold text-[#141619]">
                  Daily Time Slots
                </h2>
                <p className="text-xs text-[#5a6270]">
                  Record up to {MAX_READINGS_PER_DAY} readings for{' '}
                  {isToday ? 'today' : formatDisplayDate(selectedDate, { short: true })} (one per
                  slot).
                </p>
              </div>
              <span className="rounded-full border border-[#17594a]/20 bg-[#eef7f4] px-3 py-1 font-mono text-[11px] font-semibold text-[#17594a] tabular-nums">
                {count}/{MAX_READINGS_PER_DAY} Slots Filled
              </span>
            </div>

            <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
              {READING_SLOTS.map((slot) => {
                const entry = readingsBySlot.get(slot.key);
                return (
                  <div
                    key={slot.key}
                    className={`flex items-center justify-between rounded-2xl border px-4 py-3.5 transition-colors ${
                      entry
                        ? 'border-[#17594a]/20 bg-[#eef7f4]/50'
                        : 'border-dashed border-[#141619]/15 bg-[#f4f7f5]/60 hover:border-[#17594a]/35'
                    }`}
                  >
                    <div className="min-w-0">
                      <div className="flex items-center gap-2">
                        <span className={`h-2 w-2 rounded-full ${slot.dotClass}`} />
                        <p className="truncate font-mono text-[11px] text-[#5a6270]">
                          {slot.label}
                        </p>
                      </div>
                      {entry ? (
                        <p className="mt-1 font-display text-xl font-bold text-[#141619] tabular-nums">
                          {entry.value}{' '}
                          <span className="font-mono text-[11px] font-medium text-[#5a6270]">
                            mg/dL
                          </span>
                        </p>
                      ) : (
                        <p className="mt-1 text-xs font-medium text-[#5a6270]/70">Not logged</p>
                      )}
                    </div>
                    {entry ? (
                      <Link
                        to={`/readings/${entry.id}/edit`}
                        className="rounded-xl border border-[#141619]/10 bg-white px-2.5 py-1.5 font-mono text-[11px] font-medium text-[#17594a] transition-colors hover:border-[#17594a]"
                      >
                        Edit
                      </Link>
                    ) : (
                      <Link
                        to={`/readings/new?date=${selectedDate}&slot=${slot.key}`}
                        className="rounded-xl border border-[#141619]/10 bg-white px-2.5 py-1.5 font-mono text-[11px] font-medium text-[#141619] transition-colors hover:border-[#17594a] hover:text-[#17594a]"
                      >
                        + Add
                      </Link>
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      </Card>

      {/* Statistics */}
      {isLoading ? (
        <LoadingSpinner label="Loading readings..." />
      ) : (
        <>
          <ReportStatsGrid
            report={report}
            countHelper={`${count} of ${MAX_READINGS_PER_DAY} daily slots`}
          />

          <Card padding="p-0">
            <div className="flex items-center justify-between border-b border-[#141619]/8 px-5 py-4 sm:px-6">
              <div>
                <h2 className="font-display text-lg font-bold text-[#141619]">
                  {isToday
                    ? "Today's readings"
                    : `Readings for ${formatDisplayDate(selectedDate, { short: true })}`}
                </h2>
                <p className="font-mono text-[11px] text-[#5a6270]">
                  All values recorded in mg/dL
                </p>
              </div>
              <Link
                to="/readings"
                className="inline-flex items-center gap-1 rounded-xl border border-[#141619]/10 bg-[#f4f7f5] px-3 py-1.5 text-xs font-semibold text-[#141619] transition-colors hover:border-[#17594a] hover:text-[#17594a]"
              >
                View history
                <ArrowRight className="h-3.5 w-3.5" />
              </Link>
            </div>

            {report && report.readings.length > 0 ? (
              <ReadingTable
                readings={report.readings}
                showDate={false}
                onDeleteClick={setReadingToDelete}
              />
            ) : (
              <div className="p-5 sm:p-6">
                <EmptyState
                  icon={Droplet}
                  title="No readings logged for this date"
                  description="Record your first reading for the selected day to see daily statistics."
                  action={
                    <Link to={`/readings/new?date=${selectedDate}`}>
                      <Button>
                        <Plus className="h-4 w-4" />
                        Add first reading
                      </Button>
                    </Link>
                  }
                />
              </div>
            )}
          </Card>
        </>
      )}

      {/* Report shortcuts */}
      <div className="space-y-3">
        <div className="flex items-center gap-2">
          <span className="font-mono text-[11px] font-medium uppercase tracking-wider text-[#5a6270]">
            Summary Reports
          </span>
        </div>
        <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
          {[
            {
              to: `/reports/daily?date=${selectedDate}`,
              title: 'Daily Report',
              description: 'Review slot-by-slot values and summary stats for any single day.',
              icon: CalendarCheck,
            },
            {
              to: `/reports/month-to-date?date=${selectedDate}`,
              title: 'Month-to-Date Report',
              description: 'Track highest, lowest, average, and total from the 1st through today.',
              icon: CalendarRange,
            },
            {
              to: `/reports/previous-month?date=${selectedDate}`,
              title: 'Previous Month Report',
              description: 'Inspect the complete previous calendar month summary and trend.',
              icon: CalendarClock,
            },
          ].map((item) => (
            <Link
              key={item.to}
              to={item.to}
              className="group rounded-3xl border border-[#141619]/10 bg-white p-5 shadow-card transition-all duration-200 hover:-translate-y-0.5 hover:border-[#17594a]/35 hover:shadow-soft"
            >
              <div className="flex items-start justify-between">
                <div className="flex h-10 w-10 items-center justify-center rounded-xl border border-[#17594a]/15 bg-[#eef7f4] text-[#17594a]">
                  <item.icon className="h-4 w-4" strokeWidth={2.2} />
                </div>
                <ArrowRight className="h-4 w-4 text-[#5a6270]/40 transition-transform group-hover:translate-x-0.5 group-hover:text-[#17594a]" />
              </div>
              <h3 className="mt-4 font-display text-base font-bold text-[#141619]">
                {item.title}
              </h3>
              <p className="mt-1 text-xs leading-relaxed text-[#5a6270]">{item.description}</p>
            </Link>
          ))}
        </div>
      </div>

      <DeleteReadingModal
        reading={readingToDelete}
        isDeleting={isDeleting}
        onConfirm={handleConfirmDelete}
        onCancel={() => setReadingToDelete(null)}
      />
    </div>
  );
};

export default DashboardPage;
