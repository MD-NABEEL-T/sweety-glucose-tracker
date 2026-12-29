import { useCallback, useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { CalendarRange, Plus } from 'lucide-react';
import { fetchMonthToDateReport } from '../api/reportApi';
import { deleteReading } from '../api/readingApi';
import { extractApiError } from '../api/client';
import {
  getTodayDateString,
  isValidDateString,
  formatDateRange,
} from '../utils/dateUtils';
import Card from '../components/common/Card';
import Button from '../components/common/Button';
import ErrorAlert from '../components/common/ErrorAlert';
import LoadingSpinner from '../components/common/LoadingSpinner';
import EmptyState from '../components/common/EmptyState';
import ReportStatsGrid from '../components/reports/ReportStatsGrid';
import GlucoseTrendChart from '../components/reports/GlucoseTrendChart';
import ReadingTable from '../components/readings/ReadingTable';
import DeleteReadingModal from '../components/readings/DeleteReadingModal';

const MonthToDateReportPage = () => {
  const today = getTodayDateString();
  const [searchParams, setSearchParams] = useSearchParams();
  const initialParam = searchParams.get('date');
  const [selectedDate, setSelectedDate] = useState(
    initialParam && isValidDateString(initialParam) && initialParam <= today ? initialParam : today
  );
  const [report, setReport] = useState(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState('');
  const [readingToDelete, setReadingToDelete] = useState(null);
  const [isDeleting, setIsDeleting] = useState(false);

  const loadReport = useCallback(async (date) => {
    setIsLoading(true);
    setError('');
    try {
      const data = await fetchMonthToDateReport(date);
      setReport(data);
    } catch (err) {
      setError(extractApiError(err, 'Failed to load month-to-date report.').message);
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    loadReport(selectedDate);
  }, [selectedDate, loadReport]);

  const handleDateChange = (nextDate) => {
    if (!nextDate) return;
    setSelectedDate(nextDate);
    setSearchParams({ date: nextDate });
  };

  const handleConfirmDelete = async () => {
    if (!readingToDelete) return;
    setIsDeleting(true);
    try {
      await deleteReading(readingToDelete.id);
      setReadingToDelete(null);
      await loadReport(selectedDate);
    } catch (err) {
      setError(extractApiError(err, 'Failed to delete reading.').message);
      setReadingToDelete(null);
    } finally {
      setIsDeleting(false);
    }
  };

  const rangeLabel = report ? formatDateRange(report.startDate, report.endDate) : '';

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <div className="eyebrow-pill mb-2">
            <span className="h-1.5 w-1.5 rounded-full bg-[#17594a]" />
            Month-to-Date
          </div>
          <h1 className="font-display text-2xl font-bold tracking-tight text-[#141619] sm:text-4xl">
            Month-to-date report
          </h1>
          <p className="mt-1 font-mono text-xs text-[#5a6270]">
            {rangeLabel
              ? `Covering ${rangeLabel}`
              : 'From the first day of the selected month through the selected date.'}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <div>
            <label htmlFor="mtd-report-date" className="sr-only">
              Select reference date
            </label>
            <input
              id="mtd-report-date"
              type="date"
              max={today}
              value={selectedDate}
              onChange={(e) => handleDateChange(e.target.value)}
              className="rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-sm font-medium text-slate-800 shadow-card focus-ring"
            />
          </div>
        </div>
      </div>

      <ErrorAlert message={error} />

      {isLoading ? (
        <LoadingSpinner label="Generating month-to-date report..." />
      ) : report?.isEmpty ? (
        <Card>
          <EmptyState
            icon={CalendarRange}
            title="No readings for this period"
            description={`No readings were recorded between ${rangeLabel}.`}
            action={
              <Link to={`/readings/new?date=${selectedDate}`}>
                <Button>
                  <Plus className="h-4 w-4" />
                  Add a reading
                </Button>
              </Link>
            }
          />
        </Card>
      ) : (
        <>
          <ReportStatsGrid report={report} countHelper={rangeLabel} />

          <GlucoseTrendChart
            dailyTrend={report?.dailyTrend}
            title="Month-to-Date Daily Average Trend"
          />

          <Card padding="p-0">
            <div className="border-b border-slate-100 px-5 py-4 sm:px-6">
              <h2 className="text-base font-semibold text-slate-900">Readings in period</h2>
              <p className="text-xs text-slate-500">
                {report?.total || 0} reading{report?.total === 1 ? '' : 's'} logged from{' '}
                {rangeLabel}
              </p>
            </div>
            <ReadingTable
              readings={report?.readings || []}
              showDate
              onDeleteClick={setReadingToDelete}
            />
          </Card>
        </>
      )}

      <DeleteReadingModal
        reading={readingToDelete}
        isDeleting={isDeleting}
        onConfirm={handleConfirmDelete}
        onCancel={() => setReadingToDelete(null)}
      />
    </div>
  );
};

export default MonthToDateReportPage;
