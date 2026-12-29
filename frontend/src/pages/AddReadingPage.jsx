import { useCallback, useEffect, useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { ArrowLeft } from 'lucide-react';
import { createReading, fetchReadings } from '../api/readingApi';
import { extractApiError } from '../api/client';
import { getTodayDateString, isValidDateString, isFutureDate } from '../utils/dateUtils';
import { SLOT_BY_KEY } from '../constants/readings';
import Card from '../components/common/Card';
import ReadingForm from '../components/readings/ReadingForm';

const AddReadingPage = () => {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const today = getTodayDateString();

  const paramDate = searchParams.get('date');
  const initialDate =
    paramDate && isValidDateString(paramDate) && !isFutureDate(paramDate) ? paramDate : today;
  const paramSlot = searchParams.get('slot');
  const initialSlot = paramSlot && SLOT_BY_KEY[paramSlot] ? paramSlot : 'MORNING_FASTING';

  const [existingForDate, setExistingForDate] = useState([]);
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
    loadExistingSlots(initialDate);
  }, [initialDate, loadExistingSlots]);

  const handleSubmit = async (payload) => {
    setIsSubmitting(true);
    setServerError('');
    setServerFieldErrors(null);
    try {
      await createReading(payload);
      navigate('/readings', { replace: true });
    } catch (err) {
      const apiErr = extractApiError(err, 'Unable to save reading.');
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
          to="/"
          className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-500 hover:text-brand-700"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          Back to dashboard
        </Link>
        <h1 className="mt-2 font-display text-2xl font-bold tracking-tight text-[#141619] sm:text-3xl">
          Add glucose reading
        </h1>
        <p className="mt-1 text-sm text-[#5a6270]">
          Log one reading per time slot (up to 4 readings per calendar day).
        </p>
      </div>

      <Card>
        <ReadingForm
          initialValues={{ date: initialDate, slot: initialSlot, value: '' }}
          existingSlotsForDate={existingForDate}
          onDateChange={loadExistingSlots}
          onSubmit={handleSubmit}
          onCancel={() => navigate(-1)}
          submitLabel="Save reading"
          isSubmitting={isSubmitting}
          serverError={serverError}
          serverFieldErrors={serverFieldErrors}
        />
      </Card>
    </div>
  );
};

export default AddReadingPage;
