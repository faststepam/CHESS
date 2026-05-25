import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import AuthShell from '../components/AuthShell.jsx';
import NoticeDialog from '../components/NoticeDialog.jsx';
import { useAuth } from '../context/AuthContext.jsx';
import { useI18n } from '../context/I18nContext.jsx';
import { localizeAuthError } from '../lib/authError.js';

export default function RegisterPage() {
  const navigate = useNavigate();
  const { register } = useAuth();
  const { t } = useI18n();
  const [form, setForm] = useState({ username: '', email: '', password: '', confirmPassword: '' });
  const [errors, setErrors] = useState({});
  const [submitting, setSubmitting] = useState(false);
  const [notice, setNotice] = useState('');

  function validateForm() {
    const nextErrors = {};

    if (form.username.trim().length < 3) {
      nextErrors.username = t('auth.usernameMin');
    }

    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email)) {
      nextErrors.email = t('auth.validEmail');
    }

    if (form.password.length < 6) {
      nextErrors.password = t('auth.passwordMin');
    }

    if (form.password !== form.confirmPassword) {
      nextErrors.confirmPassword = t('auth.passwordMatch');
    }

    setErrors(nextErrors);
    return Object.keys(nextErrors).length === 0;
  }

  async function handleSubmit(event) {
    event.preventDefault();

    if (!validateForm()) {
      return;
    }

    setSubmitting(true);
    setErrors({});
    setNotice('');

    try {
      await register({
        username: form.username,
        email: form.email,
        password: form.password
      });
      navigate('/lobby');
    } catch (error) {
      const localized = localizeAuthError(t, error);
      setErrors({ ...localized.fieldErrors });
      setNotice(localized.formMessage || '');
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <>
      <NoticeDialog message={notice} onClose={() => setNotice('')} open={Boolean(notice)} tone="error" />
      <AuthShell
        title={t('auth.registerTitle')}
        subtitle={t('auth.registerSubtitle')}
        alternateText={t('auth.alreadyHaveAccount')}
        alternateLabel={t('auth.login')}
        alternateTo="/login"
      >
        <form className="space-y-5" onSubmit={handleSubmit}>
          <FormField
            label={t('common.username')}
            name="username"
            value={form.username}
            error={errors.username}
            onChange={(event) => {
              setForm((current) => ({ ...current, username: event.target.value }));
              setErrors((current) => ({ ...current, username: '' }));
            }}
          />
          <FormField
            label={t('common.email')}
            name="email"
            type="email"
            value={form.email}
            error={errors.email}
            onChange={(event) => {
              setForm((current) => ({ ...current, email: event.target.value }));
              setErrors((current) => ({ ...current, email: '' }));
            }}
          />
          <FormField
            label={t('common.password')}
            name="password"
            type="password"
            value={form.password}
            error={errors.password}
            onChange={(event) => {
              setForm((current) => ({ ...current, password: event.target.value }));
              setErrors((current) => ({ ...current, password: '' }));
            }}
          />
          <FormField
            label={t('common.confirmPassword')}
            name="confirmPassword"
            type="password"
            value={form.confirmPassword}
            error={errors.confirmPassword}
                onChange={(event) => {
                  setForm((current) => ({ ...current, confirmPassword: event.target.value }));
                  setErrors((current) => ({ ...current, confirmPassword: '' }));
                }}
          />

          <button
            className="w-full rounded-2xl bg-ember px-4 py-3 font-semibold text-white transition hover:bg-orange-500 disabled:cursor-not-allowed disabled:opacity-70"
            disabled={submitting}
            type="submit"
          >
            {submitting ? t('auth.creatingAccount') : t('auth.register')}
          </button>
        </form>
      </AuthShell>
    </>
  );
}

function FormField({ label, error, ...props }) {
  return (
    <label className="block space-y-2 text-sm text-slate-200">
      <span>{label}</span>
      <input
        {...props}
        aria-invalid={Boolean(error)}
        className="w-full rounded-2xl border border-white/10 bg-slate-950/60 px-4 py-3 text-white outline-none transition focus:border-ember"
      />
      {error ? <span className="text-xs text-rose-300">{error}</span> : null}
    </label>
  );
}