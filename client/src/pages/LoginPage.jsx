import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import AuthShell from '../components/AuthShell.jsx';
import NoticeDialog from '../components/NoticeDialog.jsx';
import { useAuth } from '../context/AuthContext.jsx';
import { useI18n } from '../context/I18nContext.jsx';
import { localizeAuthError } from '../lib/authError.js';

export default function LoginPage() {
  const navigate = useNavigate();
  const { login } = useAuth();
  const { t } = useI18n();
  const [form, setForm] = useState({ email: '', password: '' });
  const [errors, setErrors] = useState({});
  const [submitting, setSubmitting] = useState(false);
  const [notice, setNotice] = useState('');

  function validateForm() {
    const nextErrors = {};

    if (!form.email.trim()) {
      nextErrors.email = t('auth.emailRequired');
    }

    if (!form.password) {
      nextErrors.password = t('auth.passwordRequired');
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
      await login(form);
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
        title={t('auth.loginTitle')}
        subtitle={t('auth.loginSubtitle')}
        alternateText={t('auth.needAccount')}
        alternateLabel={t('auth.register')}
        alternateTo="/register"
      >
        <form className="space-y-5" onSubmit={handleSubmit}>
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

          <button
            className="w-full rounded-2xl bg-ember px-4 py-3 font-semibold text-white transition hover:bg-orange-500 disabled:cursor-not-allowed disabled:opacity-70"
            disabled={submitting}
            type="submit"
          >
            {submitting ? t('auth.signingIn') : t('auth.login')}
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