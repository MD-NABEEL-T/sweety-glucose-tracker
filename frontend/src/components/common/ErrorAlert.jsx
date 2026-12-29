import { AlertCircle } from 'lucide-react';

const ErrorAlert = ({ message, className = '' }) => {
  if (!message) return null;

  return (
    <div
      role="alert"
      className={`flex items-start gap-2.5 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700 ${className}`}
    >
      <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-rose-500" />
      <span>{message}</span>
    </div>
  );
};

export default ErrorAlert;
