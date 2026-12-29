import { useCallback, useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { ArrowLeft } from 'lucide-react';
import { fetchReadingById, fetchReadings, updateReading } from '../api/readingApi';
import { extractApiError } from '../api/client';
import { isValidDateString, isFutureDate } from '../utils/dateUtils';
import Card from '../components/common/Card';
import LoadingSpinner from '../components/common/LoadingSpinner';
import ErrorAlert from '../components/common/ErrorAlert';
import ReadingForm from '../components/readings/ReadingForm';
import Button from '../components/common/Button';

const EditReadingPage = () => {
  const { id } = useParams();
  const navigate = useNavigate();

  const [reading, setReading] = useState(null);
  const [existingForDate, setExistingForDate] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [loadError, setLoadError] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [serverError, setServerError] = useState('');
  const [serverFieldErrors, setServerFieldErrors] = useState(null);

  const loadExistingSlots = useCallback(async (dateStr) => {
    if (!isValidDateString(dateStr) || isFutureDate(dateStr)) {
      setExistingForDate([]);
      return;
    }
    try {
      const data = await fetchReadings({ date: dateStr });
      setExistingForDate(data.readings || []);
    } catch {
      setExistingForDate([]);
    }
  }, []);

  useEffect(() => {
    let active = true;
    const load = async () => {
      setIsLoading(true);
      setLoadError('');
      try {
        const fetched = await fetchReadingById(id);
        if (!active) return;
        setReading(fetched);
        await loadExistingSlots(fetched.date);
      } catch (err) {
        if (active) {
          setLoadError(extractApiError(err, 'Reading could not be found.').message);
        }
      } finally {
        if (active) setIsLoading(false);
      }
    };
    load();
    return () => {
      active = false;
    };
  }, [id, loadExistingSlots]);

  const handleSubmit = async (payload) => {
    setIsSubmitting(true);
    setServerError('');
    setServerFieldErrors(null);
    try {
      await updateReading(id, payload);
      navigate('/readings', { replace: true });
    } catch (err) {
      const apiErr = extractApiError(err, 'Unable to update reading.');
      setServerError(apiErr.message);
      if (apiErr.details) {
        setServerFieldErrors(apiErr.details);
      }
      await loadExistingSlots(payload.date);
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="mx-auto max-w-2xl space-y-6">
      <div>
        <Link
          to="/readings"
          className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-500 hover:text-brand-700"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          Back to reading history
        </Link>
        <h1 className="mt-2 font-display text-2xl font-bold tracking-tight text-[#141619] sm:text-3xl">
          Edit glucose reading
        </h1>
        <p className="mt-1 text-sm text-[#5a6270]">
          Update the date, time slot, or glucose value for this entry.
        </p>
      </div>

      {isLoading ? (
        <Card>
          <LoadingSpinner label="Loading reading..." />
        </Card>
      ) : loadError ? (
        <Card className="space-y-4">
          <ErrorAlert message={loadError} />
          <Link to="/readings">
            <Button variant="secondary">Return to reading history</Button>
          </Link>
        </Card>
      ) : (
        <Card>
          <ReadingForm
            initialValues={reading}
            existingSlotsForDate={existingForDate}
            currentReadingId={id}
            onDateChange={loadExistingSlots}
            onSubmit={handleSubmit}
            onCancel={() => navigate(-1)}
            submitLabel="Update reading"
            isSubmitting={isSubmitting}
            serverError={serverError}
            serverFieldErrors={serverFieldErrors}
          />
        </Card>
      )}
    </div>
  );
};

export default EditReadingPage;
