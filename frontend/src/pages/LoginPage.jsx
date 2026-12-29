import { useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { ShieldCheck, CalendarCheck, TrendingUp } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { extractApiError } from '../api/client';
import { validateLoginForm } from '../utils/validation';
import BrandLogo from '../components/common/BrandLogo';
import Input from '../components/common/Input';
import Button from '../components/common/Button';
import ErrorAlert from '../components/common/ErrorAlert';

const LoginPage = () => {
  const { login } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const redirectPath = location.state?.from?.pathname || '/';

  const [form, setForm] = useState({ email: '', password: '' });
  const [fieldErrors, setFieldErrors] = useState({});
  const [serverError, setServerError] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  const handleChange = (field, value) => {
    setForm((prev) => ({ ...prev, [field]: value }));
    setServerError('');
    setFieldErrors((prev) => {
      if (!prev[field]) return prev;
      const copy = { ...prev };
      delete copy[field];
      return copy;
    });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    const errors = validateLoginForm(form);
    if (Object.keys(errors).length > 0) {
      setFieldErrors(errors);
      return;
    }

    setIsSubmitting(true);
    setServerError('');
    try {
      await login({
        email: form.email.trim(),
        password: form.password,
      });
      navigate(redirectPath, { replace: true });
    } catch (err) {
      const apiErr = extractApiError(err, 'Unable to sign in. Please check your credentials.');
      setServerError(apiErr.message);
      if (apiErr.details) {
        setFieldErrors((prev) => ({ ...prev, ...apiErr.details }));
      }
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#f4f7f5] bg-architectural-grid lg:grid lg:grid-cols-12">
      {/* Left Architectural Brand Panel */}
      <div className="hidden bg-[#17594a] p-10 text-white lg:col-span-5 lg:flex lg:flex-col lg:justify-between">
        <div className="flex items-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl border border-white/20 bg-white/10 font-display text-lg font-bold">
            S
          </div>
          <div>
            <p className="font-display text-xl font-bold tracking-tight">Sweety</p>
            <p className="font-mono text-[10px] uppercase tracking-widest text-white/70">
              Blood Glucose Tracker
            </p>
          </div>
        </div>

        <div className="space-y-6">
          <div className="inline-flex items-center gap-2 rounded-full border border-white/20 bg-white/10 px-3 py-1 font-mono text-[10px] uppercase tracking-widest text-white/90">
            <span className="h-1.5 w-1.5 rounded-full bg-emerald-300" />
            Private Health Log
          </div>
          <h1 className="font-display text-3xl font-bold leading-tight tracking-tight xl:text-4xl">
            Calm, structured daily blood glucose tracking.
          </h1>
          <p className="text-sm leading-relaxed text-white/80">
            Log up to four daily time-slot readings and review clear daily, month-to-date, and
            previous month summaries in one private workspace.
          </p>

          <div className="space-y-3 pt-2">
            {[
              {
                icon: CalendarCheck,
                title: 'Structured 4-slot daily log',
                text: 'Morning (fasting), After breakfast, After lunch, and After dinner.',
              },
              {
                icon: TrendingUp,
                title: 'Instant summary reports',
                text: 'Highest, lowest, average, and total counts computed accurately.',
              },
              {
                icon: ShieldCheck,
                title: 'Private by design',
                text: 'Every account sees only its own authenticated readings.',
              },
            ].map((item) => (
              <div
                key={item.title}
                className="flex items-start gap-3 rounded-2xl border border-white/12 bg-white/[0.07] p-3.5"
              >
                <item.icon className="mt-0.5 h-4 w-4 shrink-0 text-emerald-200" />
                <div>
                  <p className="font-display text-sm font-semibold">{item.title}</p>
                  <p className="text-xs text-white/75">{item.text}</p>
                </div>
              </div>
            ))}
          </div>
        </div>

        <p className="font-mono text-[10px] text-white/60">
          Personal tracking tool only. Does not provide medical diagnosis or treatment advice.
        </p>
      </div>

      {/* Right Form Panel */}
      <div className="flex min-h-screen items-center justify-center p-6 sm:p-10 lg:col-span-7">
        <div className="w-full max-w-md space-y-6">
          <div className="lg:hidden">
            <BrandLogo />
          </div>

          <div className="space-y-2">
            <div className="eyebrow-pill">
              <span className="h-1.5 w-1.5 rounded-full bg-[#17594a]" />
              Sign In
            </div>
            <h2 className="font-display text-3xl font-bold tracking-tight text-[#141619]">
              Welcome back
            </h2>
            <p className="text-sm text-[#5a6270]">
              Sign in to view your glucose log and reports.
            </p>
          </div>

          <div className="rounded-3xl border border-[#141619]/10 bg-white p-6 shadow-soft sm:p-8">
            <form onSubmit={handleSubmit} noValidate className="space-y-5">
              <ErrorAlert message={serverError} />

              <Input
                id="login-email"
                type="email"
                label="Email address"
                autoComplete="email"
                placeholder="you@example.com"
                value={form.email}
                onChange={(e) => handleChange('email', e.target.value)}
                error={fieldErrors.email}
              />

              <Input
                id="login-password"
                type="password"
                label="Password"
                autoComplete="current-password"
                placeholder="Enter your password"
                value={form.password}
                onChange={(e) => handleChange('password', e.target.value)}
                error={fieldErrors.password}
              />

              <Button type="submit" isLoading={isSubmitting} className="w-full" size="lg">
                Sign in
              </Button>
            </form>
          </div>

          <p className="text-center text-sm text-[#5a6270]">
            New to Sweety?{' '}
            <Link
              to="/register"
              className="font-semibold text-[#17594a] hover:underline"
            >
              Create an account
            </Link>
          </p>
        </div>
      </div>
    </div>
  );
};

export default LoginPage;
