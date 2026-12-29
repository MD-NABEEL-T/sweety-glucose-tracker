import { useEffect, useState } from 'react';
import { CalendarDays, Clock, CheckCircle2 } from 'lucide-react';
import { READING_SLOTS, GLUCOSE_MIN, GLUCOSE_MAX } from '../../constants/readings';
import { getTodayDateString } from '../../utils/dateUtils';
import { validateReadingForm } from '../../utils/validation';
import Input from '../common/Input';
import Button from '../common/Button';
import ErrorAlert from '../common/ErrorAlert';

const ReadingForm = ({
  initialValues,
  existingSlotsForDate = [],
  currentReadingId = null,
  onDateChange,
  onSubmit,
  onCancel,
  submitLabel = 'Save Reading',
  isSubmitting = false,
  serverError = '',
  serverFieldErrors = null,
}) => {
  const today = getTodayDateString();

  const [form, setForm] = useState({
    date: initialValues?.date || today,
    slot: initialValues?.slot || 'MORNING_FASTING',
    value: initialValues?.value !== undefined && initialValues?.value !== null ? String(initialValues.value) : '',
  });
  const [fieldErrors, setFieldErrors] = useState({});

  useEffect(() => {
    if (serverFieldErrors) {
      setFieldErrors((prev) => ({ ...prev, ...serverFieldErrors }));
    }
  }, [serverFieldErrors]);

  const occupiedSlots = new Set(
    existingSlotsForDate
      .filter((r) => r.id !== currentReadingId)
      .map((r) => r.slot)
  );

  const handleChange = (field, nextValue) => {
    setForm((prev) => ({ ...prev, [field]: nextValue }));
    setFieldErrors((prev) => {
      if (!prev[field]) return prev;
      const copy = { ...prev };
      delete copy[field];
      return copy;
    });

    if (field === 'date' && typeof onDateChange === 'function') {
      onDateChange(nextValue);
    }
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    const errors = validateReadingForm(form);
    if (Object.keys(errors).length > 0) {
      setFieldErrors(errors);
      return;
    }

    onSubmit({
      date: form.date.trim(),
      slot: form.slot,
      value: Number(form.value.trim()),
    });
  };

  return (
    <form onSubmit={handleSubmit} noValidate className="space-y-6">
      <ErrorAlert message={serverError} />

      <div className="grid gap-5 sm:grid-cols-2">
        <Input
          id="reading-date"
          type="date"
          label="Date"
          max={today}
          value={form.date}
          onChange={(e) => handleChange('date', e.target.value)}
          error={fieldErrors.date}
          helperText="Past dates and today are allowed. Future dates cannot be logged."
        />

        <Input
          id="reading-value"
          type="number"
          inputMode="numeric"
          step="1"
          min={GLUCOSE_MIN}
          max={GLUCOSE_MAX}
          label="Glucose value"
          placeholder="e.g. 112"
          value={form.value}
          onChange={(e) => handleChange('value', e.target.value)}
          error={fieldErrors.value}
          helperText={`Whole number between ${GLUCOSE_MIN} and ${GLUCOSE_MAX} mg/dL.`}
          rightElement="mg/dL"
        />
      </div>

      <div className="space-y-2.5">
        <div className="flex items-center justify-between">
          <label className="flex items-center gap-1.5 text-sm font-medium text-slate-700">
            <Clock className="h-4 w-4 text-slate-400" />
            Time slot
          </label>
          <span className="text-xs text-slate-500 flex items-center gap-1">
            <CalendarDays className="h-3.5 w-3.5" />
            {occupiedSlots.size}/4 slots used
          </span>
        </div>

        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          {READING_SLOTS.map((slot) => {
            const isSelected = form.slot === slot.key;
            const isOccupied = occupiedSlots.has(slot.key);

            return (
              <button
                key={slot.key}
                type="button"
                onClick={() => handleChange('slot', slot.key)}
                className={`relative flex items-center justify-between rounded-xl border px-4 py-3.5 text-left transition-all focus-ring ${
                  isSelected
                    ? 'border-brand-500 bg-brand-50/70 text-brand-900 shadow-sm'
                    : isOccupied
                    ? 'border-slate-200 bg-slate-50 text-slate-500 hover:border-slate-300'
                    : 'border-slate-200 bg-white text-slate-800 hover:border-brand-300 hover:bg-brand-50/30'
                }`}
              >
                <div className="flex items-center gap-3">
                  <span className={`h-2.5 w-2.5 rounded-full ${slot.dotClass}`} />
                  <div>
                    <span className="block text-sm font-medium">{slot.label}</span>
                    {isOccupied && (
                      <span className="block text-[11px] text-amber-700">Already logged</span>
                    )}
                  </div>
                </div>
                {isSelected && <CheckCircle2 className="h-5 w-5 text-brand-600 shrink-0" />}
              </button>
            );
          })}
        </div>

        {fieldErrors.slot && (
          <p className="text-xs font-medium text-rose-600" role="alert">
            {fieldErrors.slot}
          </p>
        )}
      </div>

      <div className="flex flex-col-reverse gap-3 border-t border-slate-100 pt-5 sm:flex-row sm:justify-end">
        {onCancel && (
          <Button type="button" variant="secondary" onClick={onCancel} disabled={isSubmitting}>
            Cancel
          </Button>
        )}
        <Button type="submit" isLoading={isSubmitting}>
          {submitLabel}
        </Button>
      </div>
    </form>
  );
};

export default ReadingForm;
