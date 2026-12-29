import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Plus, Filter, ChevronLeft, ChevronRight, ClipboardList } from 'lucide-react';
import { deleteReading, fetchReadings } from '../api/readingApi';
import { extractApiError } from '../api/client';
import { READING_SLOTS } from '../constants/readings';
import { getTodayDateString } from '../utils/dateUtils';
import Card from '../components/common/Card';
import Button from '../components/common/Button';
import ErrorAlert from '../components/common/ErrorAlert';
import LoadingSpinner from '../components/common/LoadingSpinner';
import EmptyState from '../components/common/EmptyState';
import ReadingTable from '../components/readings/ReadingTable';
import DeleteReadingModal from '../components/readings/DeleteReadingModal';

const PAGE_LIMIT = 15;

const ReadingHistoryPage = () => {
  const today = getTodayDateString();
  const [filters, setFilters] = useState({ startDate: '', endDate: '', slot: '' });
  const [page, setPage] = useState(1);
  const [readings, setReadings] = useState([]);
  const [pagination, setPagination] = useState(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState('');
  const [readingToDelete, setReadingToDelete] = useState(null);
  const [isDeleting, setIsDeleting] = useState(false);

  const loadHistory = useCallback(async () => {
    setIsLoading(true);
    setError('');
    try {
      const data = await fetchReadings({
        startDate: filters.startDate || undefined,
        endDate: filters.endDate || undefined,
        slot: filters.slot || undefined,
        page,
        limit: PAGE_LIMIT,
      });
      setReadings(data.readings || []);
      setPagination(data.pagination || null);
    } catch (err) {
      setError(extractApiError(err, 'Failed to load reading history.').message);
    } finally {
      setIsLoading(false);
    }
  }, [filters, page]);

  useEffect(() => {
    loadHistory();
  }, [loadHistory]);

  const handleFilterChange = (field, value) => {
    setFilters((prev) => ({ ...prev, [field]: value }));
    setPage(1);
  };

  const handleResetFilters = () => {
    setFilters({ startDate: '', endDate: '', slot: '' });
    setPage(1);
  };

  const hasActiveFilters = Boolean(filters.startDate || filters.endDate || filters.slot);

  const handleConfirmDelete = async () => {
    if (!readingToDelete) return;
    setIsDeleting(true);
    try {
      await deleteReading(readingToDelete.id);
      setReadingToDelete(null);
      await loadHistory();
    } catch (err) {
      setError(extractApiError(err, 'Failed to delete reading.').message);
      setReadingToDelete(null);
    } finally {
      setIsDeleting(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <div className="eyebrow-pill mb-2">
            <span className="h-1.5 w-1.5 rounded-full bg-[#17594a]" />
            History
          </div>
          <h1 className="font-display text-2xl font-bold tracking-tight text-[#141619] sm:text-4xl">
            Reading history
          </h1>
          <p className="mt-1 text-sm text-[#5a6270]">
            Browse, filter, edit, or delete your logged blood glucose readings.
          </p>
        </div>

        <Link to="/readings/new">
          <Button>
            <Plus className="h-4 w-4" />
            Add Reading
          </Button>
        </Link>
      </div>

      <Card padding="p-4 sm:p-5">
        <div className="mb-3 flex items-center justify-between">
          <span className="inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wide text-slate-500">
            <Filter className="h-3.5 w-3.5" />
            Filter readings
          </span>
          {hasActiveFilters && (
            <button
              type="button"
              onClick={handleResetFilters}
              className="text-xs font-semibold text-brand-700 hover:underline"
            >
              Clear filters
            </button>
          )}
        </div>
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
          <div>
            <label htmlFor="filter-start" className="mb-1 block text-xs font-medium text-slate-600">
              From date
            </label>
            <input
              id="filter-start"
              type="date"
              max={filters.endDate || today}
              value={filters.startDate}
              onChange={(e) => handleFilterChange('startDate', e.target.value)}
              className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm text-slate-800 focus-ring"
            />
          </div>

          <div>
            <label htmlFor="filter-end" className="mb-1 block text-xs font-medium text-slate-600">
              To date
            </label>
            <input
              id="filter-end"
              type="date"
              min={filters.startDate || undefined}
              max={today}
              value={filters.endDate}
              onChange={(e) => handleFilterChange('endDate', e.target.value)}
              className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm text-slate-800 focus-ring"
            />
          </div>

          <div>
            <label htmlFor="filter-slot" className="mb-1 block text-xs font-medium text-slate-600">
              Time slot
            </label>
            <select
              id="filter-slot"
              value={filters.slot}
              onChange={(e) => handleFilterChange('slot', e.target.value)}
              className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm text-slate-800 focus-ring"
            >
              <option value="">All time slots</option>
              {READING_SLOTS.map((slot) => (
                <option key={slot.key} value={slot.key}>
                  {slot.label}
                </option>
              ))}
            </select>
          </div>
        </div>
      </Card>

      <ErrorAlert message={error} />

      <Card padding="p-0">
        {isLoading ? (
          <LoadingSpinner label="Loading reading history..." />
        ) : readings.length > 0 ? (
          <>
            <ReadingTable
              readings={readings}
              showDate
              onDeleteClick={setReadingToDelete}
            />

            {pagination && pagination.totalPages > 1 && (
              <div className="flex flex-wrap items-center justify-between gap-3 border-t border-slate-100 px-5 py-3.5 text-xs text-slate-500">
                <span>
                  Showing page <strong className="text-slate-800">{pagination.page}</strong> of{' '}
                  <strong className="text-slate-800">{pagination.totalPages}</strong> (
                  {pagination.total} total)
                </span>
                <div className="inline-flex items-center gap-1.5">
                  <Button
                    variant="secondary"
                    size="sm"
                    disabled={pagination.page <= 1}
                    onClick={() => setPage((p) => Math.max(1, p - 1))}
                  >
                    <ChevronLeft className="h-3.5 w-3.5" />
                    Prev
                  </Button>
                  <Button
                    variant="secondary"
                    size="sm"
                    disabled={pagination.page >= pagination.totalPages}
                    onClick={() => setPage((p) => p + 1)}
                  >
                    Next
                    <ChevronRight className="h-3.5 w-3.5" />
                  </Button>
                </div>
              </div>
            )}
          </>
        ) : (
          <div className="p-6">
            <EmptyState
              icon={ClipboardList}
              title={hasActiveFilters ? 'No readings match your filters' : 'No readings recorded yet'}
              description={
                hasActiveFilters
                  ? 'Try adjusting or clearing your date and time-slot filters.'
                  : 'Start logging your blood glucose readings to build your personal history.'
              }
              action={
                hasActiveFilters ? (
                  <Button variant="secondary" onClick={handleResetFilters}>
                    Clear filters
                  </Button>
                ) : (
                  <Link to="/readings/new">
                    <Button>
                      <Plus className="h-4 w-4" />
                      Add first reading
                    </Button>
                  </Link>
                )
              }
            />
          </div>
        )}
      </Card>

      <DeleteReadingModal
        reading={readingToDelete}
        isDeleting={isDeleting}
        onConfirm={handleConfirmDelete}
        onCancel={() => setReadingToDelete(null)}
      />
    </div>
  );
};

export default ReadingHistoryPage;
