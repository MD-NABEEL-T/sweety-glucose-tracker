import { useCallback, useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { CalendarClock, Plus } from 'lucide-react';
import { fetchPreviousMonthReport } from '../api/reportApi';
import { deleteReading } from '../api/readingApi';
import { extractApiError } from '../api/client';
import {
  getTodayDateString,
  isValidDateString,
  formatDateRange,
  formatMonthYear,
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

const PreviousMonthReportPage = () => {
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
      const data = await fetchPreviousMonthReport(date);
      setReport(data);
    } catch (err) {
      setError(extractApiError(err, 'Failed to load previous month report.').message);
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
  const monthLabel = report ? formatMonthYear(report.startDate) : '';

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <div className="eyebrow-pill mb-2">
            <span className="h-1.5 w-1.5 rounded-full bg-[#17594a]" />
            Previous Month
          </div>
          <h1 className="font-display text-2xl font-bold tracking-tight text-[#141619] sm:text-4xl">
            Previous month report
          </h1>
          <p className="mt-1 font-mono text-xs text-[#5a6270]">
            {monthLabel
              ? `${monthLabel} (${rangeLabel})`
              : 'Summary for the entire previous calendar month.'}
          </p>
        </div>

        <div>
          <label htmlFor="prev-month-ref-date" className="mb-1 block text-xs font-medium text-slate-500">
            Reference date
          </label>
          <input
            id="prev-month-ref-date"
            type="date"
            max={today}
            value={selectedDate}
            onChange={(e) => handleDateChange(e.target.value)}
            className="rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-sm font-medium text-slate-800 shadow-card focus-ring"
          />
        </div>
      </div>

      <ErrorAlert message={error} />

      {isLoading ? (
        <LoadingSpinner label="Generating previous month report..." />
      ) : report?.isEmpty ? (
        <Card>
          <EmptyState
            icon={CalendarClock}
            title={`No readings in ${monthLabel || 'the previous month'}`}
            description={`No readings were logged between ${rangeLabel}. Select another reference date to view a different month.`}
            action={
              <Link to="/readings/new">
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
          <ReportStatsGrid report={report} countHelper={monthLabel} />

          <GlucoseTrendChart
            dailyTrend={report?.dailyTrend}
            title={`${monthLabel} Daily Average Trend`}
          />

          <Card padding="p-0">
            <div className="border-b border-slate-100 px-5 py-4 sm:px-6">
              <h2 className="text-base font-semibold text-slate-900">
                Readings in {monthLabel}
              </h2>
              <p className="text-xs text-slate-500">
                {report?.total || 0} reading{report?.total === 1 ? '' : 's'} logged ({rangeLabel})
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

export default PreviousMonthReportPage;
