import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { extractApiError } from '../api/client';
import { validateRegisterForm } from '../utils/validation';
import BrandLogo from '../components/common/BrandLogo';
import Input from '../components/common/Input';
import Button from '../components/common/Button';
import ErrorAlert from '../components/common/ErrorAlert';

const RegisterPage = () => {
  const { register } = useAuth();
  const navigate = useNavigate();

  const [form, setForm] = useState({
    name: '',
    email: '',
    password: '',
    confirmPassword: '',
  });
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
    const errors = validateRegisterForm(form);
    if (Object.keys(errors).length > 0) {
      setFieldErrors(errors);
      return;
    }

    setIsSubmitting(true);
    setServerError('');
    try {
      await register({
        name: form.name.trim(),
        email: form.email.trim(),
        password: form.password,
      });
      navigate('/', { replace: true });
    } catch (err) {
      const apiErr = extractApiError(err, 'Unable to create your account. Please try again.');
      setServerError(apiErr.message);
      if (apiErr.details) {
        setFieldErrors((prev) => ({ ...prev, ...apiErr.details }));
      }
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="flex min-h-screen flex-col items-center justify-center bg-[#f4f7f5] bg-architectural-grid px-4 py-10 sm:px-6">
      <div className="w-full max-w-md space-y-6">
        <div className="flex justify-center">
          <BrandLogo />
        </div>

        <div className="space-y-2 text-center">
          <div className="eyebrow-pill mx-auto">
            <span className="h-1.5 w-1.5 rounded-full bg-[#17594a]" />
            Get Started
          </div>
          <h1 className="font-display text-3xl font-bold tracking-tight text-[#141619]">
            Create your account
          </h1>
          <p className="text-sm text-[#5a6270]">
            Start tracking your daily blood glucose readings securely.
          </p>
        </div>

        <div className="rounded-3xl border border-[#141619]/10 bg-white p-6 shadow-soft sm:p-8">
          <form onSubmit={handleSubmit} noValidate className="space-y-4">
            <ErrorAlert message={serverError} />

            <Input
              id="register-name"
              type="text"
              label="Full name"
              autoComplete="name"
              placeholder="e.g. Alex Morgan"
              value={form.name}
              onChange={(e) => handleChange('name', e.target.value)}
              error={fieldErrors.name}
            />

            <Input
              id="register-email"
              type="email"
              label="Email address"
              autoComplete="email"
              placeholder="you@example.com"
              value={form.email}
              onChange={(e) => handleChange('email', e.target.value)}
              error={fieldErrors.email}
            />

            <Input
              id="register-password"
              type="password"
              label="Password"
              autoComplete="new-password"
              placeholder="At least 8 characters"
              value={form.password}
              onChange={(e) => handleChange('password', e.target.value)}
              error={fieldErrors.password}
              helperText="Use at least 8 characters."
            />

            <Input
              id="register-confirm-password"
              type="password"
              label="Confirm password"
              autoComplete="new-password"
              placeholder="Re-enter your password"
              value={form.confirmPassword}
              onChange={(e) => handleChange('confirmPassword', e.target.value)}
              error={fieldErrors.confirmPassword}
            />

            <Button type="submit" isLoading={isSubmitting} className="w-full mt-2" size="lg">
              Create account
            </Button>
          </form>
        </div>

        <p className="text-center text-sm text-slate-600">
          Already have an account?{' '}
          <Link
            to="/login"
            className="font-semibold text-brand-700 hover:text-brand-800 hover:underline"
          >
            Sign in
          </Link>
        </p>

        <p className="text-center text-[11px] text-slate-400">
          Sweety is a tracking log only and does not offer medical diagnosis or advice.
        </p>
      </div>
    </div>
  );
};

export default RegisterPage;
