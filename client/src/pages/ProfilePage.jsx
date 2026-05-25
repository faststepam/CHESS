import { motion } from 'framer-motion';
import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext.jsx';
import { localizeAuthError } from '../lib/authError.js';
import { useUiSound } from '../lib/uiSound.js';
import LanguageSwitcher from '../components/LanguageSwitcher.jsx';
import NoticeDialog from '../components/NoticeDialog.jsx';
import { useI18n } from '../context/I18nContext.jsx';

export default function ProfilePage() {
  const { getProfile, updateProfile } = useAuth();
  const { playAlert, playClick, playSuccess } = useUiSound();
  const { t } = useI18n();
  const [profile, setProfile] = useState(null);
  const [form, setForm] = useState({ username: '', email: '', password: '', confirmPassword: '' });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [formErrors, setFormErrors] = useState({});
  const [submitting, setSubmitting] = useState(false);
  const [notice, setNotice] = useState(null);

  async function loadProfile() {
    setLoading(true);
    setError('');

    try {
      const data = await getProfile();

      setProfile(data.profile);
      setForm({
        username: data.profile.user.username,
        email: data.profile.user.email,
        password: '',
        confirmPassword: ''
      });
    } catch (requestError) {
      setError(requestError.message);
      setNotice({ tone: 'error', message: requestError.message });
      playAlert();
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    let active = true;

    async function loadProfileState() {
      try {
        const data = await getProfile();

        if (active) {
          setProfile(data.profile);
          setForm({
            username: data.profile.user.username,
            email: data.profile.user.email,
            password: '',
            confirmPassword: ''
          });
        }
      } catch (requestError) {
        if (active) {
          setError(requestError.message);
          setNotice({ tone: 'error', message: requestError.message });
          playAlert();
        }
      } finally {
        if (active) {
          setLoading(false);
        }
      }
    }

    loadProfileState();

    return () => {
      active = false;
    };
  }, [getProfile, playAlert]);

  function validateForm() {
    const nextErrors = {};
    const normalizedUsername = form.username.trim();
    const normalizedEmail = form.email.trim();

    if (normalizedUsername.length < 3 || normalizedUsername.length > 30) {
      nextErrors.username = t('auth.usernameRange');
    }

    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(normalizedEmail)) {
      nextErrors.email = t('auth.validEmail');
    }

    if (form.password && form.password.length < 6) {
      nextErrors.password = t('auth.passwordMin');
    }

    if (form.password !== form.confirmPassword) {
      nextErrors.confirmPassword = t('auth.passwordMatch');
    }

    setFormErrors(nextErrors);
    return Object.keys(nextErrors).length === 0;
  }

  async function handleSubmit(event) {
    event.preventDefault();

    if (!validateForm()) {
      return;
    }

    setSubmitting(true);
    setFormErrors({});
    setNotice(null);

    try {
      const data = await updateProfile({
        username: form.username.trim(),
        email: form.email.trim(),
        password: form.password || undefined
      });

      setProfile((current) => ({
        ...current,
        user: data.user
      }));
      setForm((current) => ({ ...current, password: '', confirmPassword: '' }));
      setNotice({ tone: 'success', message: t('profile.profileUpdated') });
      playClick();
      playSuccess?.();
    } catch (requestError) {
      const localized = localizeAuthError(t, requestError);
      setFormErrors({ ...localized.fieldErrors });
      if (localized.formMessage) {
        setNotice({ tone: 'error', message: localized.formMessage });
      }
      playAlert();
    } finally {
      setSubmitting(false);
    }
  }

  if (loading) {
    return (
      <div className="page-shell flex items-center justify-center px-6 text-center text-slate-200">
        <div className="premium-panel-soft w-full max-w-md p-8">
          <p className="premium-kicker">{t('profile.title')}</p>
          <p className="mt-3 text-base text-white">{t('common.loading')}</p>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="page-shell flex items-center justify-center px-6 text-center text-slate-200">
        <div className="premium-panel-soft w-full max-w-lg p-8">
          <p className="premium-kicker">{t('profile.title')}</p>
          <p className="mt-3 text-base text-rose-300">{error}</p>
          <button className="premium-button mt-6" onClick={loadProfile} type="button">
            {t('common.refresh')}
          </button>
        </div>
      </div>
    );
  }

  if (!profile) {
    return (
      <div className="page-shell flex items-center justify-center px-6 text-center text-slate-200">
        <div className="premium-panel-soft w-full max-w-lg p-8">
          <p className="premium-kicker">{t('profile.title')}</p>
          <p className="mt-3 text-base text-slate-200">{t('common.notice')}</p>
          <button className="premium-button mt-6" onClick={loadProfile} type="button">
            {t('common.refresh')}
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="page-shell">
      <NoticeDialog
        message={notice?.message}
        onClose={() => setNotice(null)}
        open={Boolean(notice?.message)}
        tone={notice?.tone}
      />
      <motion.div
        initial={{ opacity: 0, y: 18 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.35, ease: 'easeOut' }}
        className="relative mx-auto max-w-7xl"
      >
        <div className="mb-4 flex items-center justify-between gap-4">
          <Link className="premium-button-secondary" onClick={playClick} to="/lobby">
            {t('common.tables')}
          </Link>
          <LanguageSwitcher />
        </div>
        <section className="premium-panel p-8">
          <p className="premium-kicker">{t('profile.title')}</p>
          <div className="grid gap-6 xl:grid-cols-[minmax(0,1.1fr)_minmax(18rem,0.9fr)] xl:items-start">
            <div>
              <h1 className="premium-heading mt-3 text-4xl font-bold">{profile.user.username}</h1>
              <p className="mt-2 text-slate-300">{profile.user.email}</p>
              <p className="mt-4 max-w-2xl text-sm leading-7 text-slate-300">{t('profile.subtitle')}</p>
            </div>

            <div className="grid gap-3 sm:grid-cols-2">
              <InfoCard label={t('common.coins')} value={profile.user.coins} />
              <InfoCard label={t('common.level')} value={profile.user.level} />
              <InfoCard label={t('common.points')} value={profile.user.points} />
              <InfoCard label={t('common.rating')} value={profile.user.rating} />
            </div>
          </div>

          <div className="mt-6 grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
            <InfoCard label={t('profile.games')} value={profile.stats.totalGames} />
            <InfoCard label={t('profile.wins')} value={profile.stats.wins} />
            <InfoCard label={t('profile.draws')} value={profile.stats.draws} />
            <InfoCard label={t('profile.losses')} value={profile.stats.losses} />
          </div>
        </section>

        <div className="mt-8 grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
          <StatCard label={t('profile.games')} value={profile.stats.totalGames} />
          <StatCard label={t('profile.wins')} value={profile.stats.wins} />
          <StatCard label={t('profile.winRate')} value={`${profile.stats.winRate}%`} />
          <StatCard label={t('profile.coinsEarned')} value={profile.stats.coinsEarned} />
        </div>

        <div className="mt-8 grid gap-6 xl:grid-cols-[0.95fr_1.05fr]">
          <section className="premium-panel p-6">
            <p className="premium-kicker">{t('profile.gameStats')}</p>
            <div className="mt-5 grid gap-4 sm:grid-cols-2">
              <InfoCard label={t('profile.draws')} value={profile.stats.draws} />
              <InfoCard label={t('profile.losses')} value={profile.stats.losses} />
              <InfoCard label={t('profile.averageMoves')} value={profile.stats.averageMoves} />
              <InfoCard label={t('common.points')} value={profile.user.points} />
              <InfoCard label={t('common.rating')} value={profile.user.rating} />
              <InfoCard label={t('common.level')} value={profile.user.level} />
              <InfoCard label={t('common.coins')} value={profile.user.coins} />
            </div>
          </section>

          <section className="premium-panel p-6">
            <p className="premium-kicker">{t('profile.accountSettings')}</p>
            <h2 className="premium-heading mt-2 text-2xl font-bold">{t('profile.editProfile')}</h2>

            <form className="mt-6 space-y-5" onSubmit={handleSubmit}>
              <FormField
                label={t('common.username')}
                name="username"
                value={form.username}
                error={formErrors.username}
                onChange={(event) =>
                  setForm((current) => ({ ...current, username: event.target.value }))
                }
              />
              <FormField
                label={t('common.email')}
                name="email"
                type="email"
                value={form.email}
                error={formErrors.email}
                onChange={(event) => setForm((current) => ({ ...current, email: event.target.value }))}
              />
              <FormField
                label={t('profile.newPassword')}
                name="password"
                type="password"
                value={form.password}
                error={formErrors.password}
                hint={t('profile.newPasswordHint')}
                onChange={(event) =>
                  setForm((current) => ({ ...current, password: event.target.value }))
                }
              />
              <FormField
                label={t('profile.confirmNewPassword')}
                name="confirmPassword"
                type="password"
                value={form.confirmPassword}
                error={formErrors.confirmPassword}
                onChange={(event) =>
                  setForm((current) => ({ ...current, confirmPassword: event.target.value }))
                }
              />

              <button className="premium-button w-full" disabled={submitting} type="submit">
                {submitting ? t('profile.savingChanges') : t('profile.saveChanges')}
              </button>
            </form>
          </section>
        </div>
      </motion.div>
    </div>
  );
}

function StatCard({ label, value }) {
  return (
    <div className="metric-card">
      <p className="text-sm uppercase tracking-[0.3em] text-slate-400">{label}</p>
      <p className="mt-4 text-3xl font-bold text-white">{value}</p>
    </div>
  );
}

function InfoCard({ label, value, compact = false }) {
  return (
    <div className={`metric-card ${compact ? 'px-4 py-3' : 'px-4 py-4'}`}>
      <p className="text-xs uppercase tracking-[0.25em] text-slate-500">{label}</p>
      <p className="mt-2 text-base font-semibold text-white">{value}</p>
    </div>
  );
}

function FormField({ label, error, hint, ...props }) {
  return (
    <label className="block space-y-2 text-sm text-slate-200">
      <span>{label}</span>
      <input
        {...props}
        className="w-full rounded-2xl border border-white/10 bg-slate-950/60 px-4 py-3 text-white outline-none transition focus:border-ember"
      />
      {hint ? <span className="text-xs text-slate-400">{hint}</span> : null}
      {error ? <span className="text-xs text-rose-300">{error}</span> : null}
    </label>
  );
}