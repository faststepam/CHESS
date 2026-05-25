import { Link, useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import { useAcademy } from '../context/AcademyContext.jsx';
import { useAuth } from '../context/AuthContext.jsx';
import { useUiSound } from '../lib/uiSound.js';
import LanguageSwitcher from '../components/LanguageSwitcher.jsx';
import { useI18n } from '../context/I18nContext.jsx';

export default function DashboardPage() {
  const navigate = useNavigate();
  const { user, logout } = useAuth();
  const { academyProgressPercent, completedLessonCount, continueLessonId, levelDetails, lessons } = useAcademy();
  const { playClick, playHover } = useUiSound();
  const { t, content } = useI18n();

  function handleLogout() {
    logout();
    navigate('/login');
  }

  const progressPercent = user?.progression?.progressPercent ?? 0;
  const nextLevelPoints = user?.progression?.nextLevelPoints ?? 100;
  const rewardOnNextLevel = user?.progression?.rewardOnNextLevel ?? 0;
  const academyContinuePath = continueLessonId ? `/academy/lesson/${continueLessonId}` : '/academy';

  return (
    <div className="page-shell px-6 py-10">
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.35, ease: 'easeOut' }}
        className="relative mx-auto max-w-6xl"
      >
        <div className="mb-4 flex justify-end">
          <LanguageSwitcher />
        </div>
        <div className="premium-panel flex flex-col gap-5 overflow-hidden p-8 sm:flex-row sm:items-center sm:justify-between">
          <div className="pointer-events-none absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-[rgba(222,180,106,0.5)] to-transparent" />
          <div>
            <p className="premium-kicker">{t('dashboard.salon')}</p>
            <h1 className="premium-heading mt-3 text-4xl font-bold">{user?.username}</h1>
            <p className="mt-2 text-slate-300">{user?.email}</p>
          </div>

          <div className="flex flex-wrap gap-3">
            <Link
              className="premium-button-secondary"
              onClick={playClick}
              onMouseEnter={playHover}
              to="/academy"
            >
              {content('Chess Academy')}
            </Link>
            <Link
              className="premium-button"
              onClick={playClick}
              onMouseEnter={playHover}
              to="/lobby"
            >
              {t('common.tables')}
            </Link>
            <Link
              className="premium-button-secondary"
              onClick={playClick}
              onMouseEnter={playHover}
              to="/profile"
            >
              {t('common.profile')}
            </Link>
            <button
              className="premium-button-secondary"
              onClick={handleLogout}
              onMouseEnter={playHover}
              type="button"
            >
              {t('common.logout')}
            </button>
          </div>
        </div>

        <div className="mt-8 grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
          <StatCard label={t('common.coins')} value={user?.coins ?? 0} />
          <StatCard label={t('common.level')} value={user?.level ?? 1} />
          <StatCard label={t('common.points')} value={user?.points ?? 0} />
          <StatCard label={t('common.rating')} value={user?.rating ?? 1200} />
        </div>

        <div className="mt-8">
          <section className="premium-panel p-8">
            <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
              <div>
                <p className="premium-kicker">{t('dashboard.levelProgress')}</p>
                <h2 className="premium-heading mt-2 text-2xl font-bold">{t('common.level')} {user?.level ?? 1}</h2>
              </div>
              <p className="text-sm text-slate-300">
                {user?.points ?? 0} / {nextLevelPoints} {t('common.points').toLowerCase()}
              </p>
            </div>

            <div className="mt-6 h-4 overflow-hidden rounded-full bg-white/5 ring-1 ring-white/10">
              <motion.div
                animate={{ width: `${progressPercent}%` }}
                transition={{ duration: 0.35, ease: 'easeOut' }}
                className="h-full rounded-full bg-[linear-gradient(90deg,#f2d398_0%,#deb46a_32%,#c96b2c_100%)] shadow-[0_0_20px_rgba(222,180,106,0.4)]"
              />
            </div>

            <div className="mt-4 flex items-center justify-between text-sm text-slate-300">
              <span>{progressPercent}% {content('complete')}</span>
              <span>{t('dashboard.nextReward')}: {rewardOnNextLevel} {t('common.coins').toLowerCase()}</span>
            </div>
          </section>
        </div>

        <div className="mt-8">
          <section className="premium-panel overflow-hidden p-8">
            <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_top,rgba(222,180,106,0.1),transparent_34%)]" />
            <div className="relative flex flex-col gap-5 xl:flex-row xl:items-center xl:justify-between">
              <div className="max-w-3xl">
                <p className="premium-kicker">{content('Chess Academy')}</p>
                <h2 className="premium-heading mt-3 text-3xl font-bold">{content('Learning Room')}</h2>
                <p className="mt-3 text-sm leading-7 text-slate-300">
                  {content('Enter one clear lesson path and learn chess step by step.')}
                </p>

                <div className="mt-5 grid gap-3 sm:grid-cols-3">
                  <AcademyStat label={content('Academy progress')} value={`${academyProgressPercent}%`} />
                  <AcademyStat label={content('Lessons completed')} value={`${completedLessonCount}/${lessons.length}`} />
                  <AcademyStat label={content('Level')} value={levelDetails.level} />
                </div>
              </div>

              <div className="flex flex-wrap gap-3">
                <Link
                  className="premium-button"
                  onClick={playClick}
                  onMouseEnter={playHover}
                  to={academyContinuePath}
                >
                  {content('Continue learning')}
                </Link>
              </div>
            </div>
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

function AcademyStat({ label, value }) {
  return (
    <div className="rounded-[1.4rem] border border-white/10 bg-white/5 p-4">
      <p className="text-xs font-semibold uppercase tracking-[0.24em] text-slate-400">{label}</p>
      <p className="mt-3 text-2xl font-semibold text-white">{value}</p>
    </div>
  );
}