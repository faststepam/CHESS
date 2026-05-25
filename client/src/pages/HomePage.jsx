import { motion } from 'framer-motion';
import { Link } from 'react-router-dom';
import { useUiSound } from '../lib/uiSound.js';
import LanguageSwitcher from '../components/LanguageSwitcher.jsx';
import { useI18n } from '../context/I18nContext.jsx';

export default function HomePage() {
  const { playClick, playHover } = useUiSound();
  const { t } = useI18n();

  return (
    <div className="page-shell flex items-center justify-center px-6 py-12">
      <motion.div
        initial={{ opacity: 0, scale: 0.96, y: 20 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        transition={{ duration: 0.55, ease: 'easeOut' }}
        className="premium-panel relative max-w-6xl overflow-hidden p-8 text-center sm:p-12"
      >
        <div className="relative mb-6 flex justify-end">
          <LanguageSwitcher />
        </div>
        <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_top,rgba(222,180,106,0.14),transparent_28%),linear-gradient(135deg,rgba(255,255,255,0.03),transparent_42%)]" />
        <div className="relative grid gap-10 lg:grid-cols-[1.15fr_0.85fr] lg:text-left">
          <div>
            <p className="premium-kicker mb-4">{t('home.kicker')}</p>
            <h1 className="premium-heading text-5xl font-bold leading-[1.04] sm:text-6xl">
              {t('home.title')}
            </h1>
            <p className="mt-6 max-w-2xl text-lg leading-8 text-slate-300">
              {t('home.subtitle')}
            </p>

            <div className="mt-10 flex flex-col gap-4 sm:flex-row">
              <Link
                className="premium-button"
                onClick={playClick}
                onMouseEnter={playHover}
                to="/register"
              >
                {t('common.createAccount')}
              </Link>
              <Link
                className="premium-button-secondary"
                onClick={playClick}
                onMouseEnter={playHover}
                to="/login"
              >
                {t('common.signIn')}
              </Link>
            </div>
          </div>

          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-1">
            <motion.div
              className="premium-panel-soft hover-lift p-6 text-left"
              initial={{ opacity: 0, x: 22 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ delay: 0.12, duration: 0.4 }}
            >
              <p className="premium-kicker">{t('home.liveTables')}</p>
              <p className="mt-3 text-3xl font-bold text-white">{t('home.liveTablesText')}</p>
            </motion.div>
            <motion.div
              className="premium-panel-soft hover-lift p-6 text-left"
              initial={{ opacity: 0, x: 22 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ delay: 0.2, duration: 0.4 }}
            >
              <p className="premium-kicker">{t('home.realtimePlay')}</p>
              <p className="mt-3 text-3xl font-bold text-white">{t('home.realtimePlayText')}</p>
            </motion.div>
          </div>
        </div>
      </motion.div>
    </div>
  );
}