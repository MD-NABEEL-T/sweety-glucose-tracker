import { Link } from 'react-router-dom';
import { ArrowLeft } from 'lucide-react';
import Button from '../components/common/Button';

const NotFoundPage = () => (
  <div className="flex min-h-[70vh] flex-col items-center justify-center px-4 text-center">
    <p className="text-sm font-semibold uppercase tracking-widest text-brand-600">404</p>
    <h1 className="mt-2 text-3xl font-bold tracking-tight text-slate-900">Page not found</h1>
    <p className="mt-2 max-w-md text-sm text-slate-500">
      The page you are looking for does not exist or may have been moved.
    </p>
    <Link to="/" className="mt-6">
      <Button>
        <ArrowLeft className="h-4 w-4" />
        Back to dashboard
      </Button>
    </Link>
  </div>
);

export default NotFoundPage;
