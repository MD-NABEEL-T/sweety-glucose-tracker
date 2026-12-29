import Modal from '../common/Modal';
import Button from '../common/Button';
import SlotBadge from '../common/SlotBadge';
import { formatDisplayDate } from '../../utils/dateUtils';

const DeleteReadingModal = ({ reading, isDeleting, onConfirm, onCancel }) => {
  if (!reading) return null;

  return (
    <Modal isOpen={Boolean(reading)} onClose={onCancel} title="Delete reading?">
      <p className="text-sm text-slate-600">
        This action will permanently remove the following blood glucose reading from your log:
      </p>

      <div className="mt-4 flex items-center justify-between rounded-xl border border-slate-200 bg-slate-50 px-4 py-3">
        <div className="space-y-1">
          <p className="text-sm font-semibold text-slate-800">
            {formatDisplayDate(reading.date)}
          </p>
          <SlotBadge slot={reading.slot} label={reading.slotLabel} />
        </div>
        <div className="text-right">
          <span className="text-xl font-bold text-slate-900">{reading.value}</span>
          <span className="ml-1 text-xs font-medium text-slate-500">mg/dL</span>
        </div>
      </div>

      <div className="mt-6 flex flex-col-reverse gap-2.5 sm:flex-row sm:justify-end">
        <Button type="button" variant="secondary" onClick={onCancel} disabled={isDeleting}>
          Cancel
        </Button>
        <Button type="button" variant="danger" onClick={onConfirm} isLoading={isDeleting}>
          Delete reading
        </Button>
      </div>
    </Modal>
  );
};

export default DeleteReadingModal;
