import { motion } from 'framer-motion';
import { Link } from 'react-router-dom';
import LanguageSwitcher from './LanguageSwitcher.jsx';
import { useI18n } from '../context/I18nContext.jsx';

export default function AuthShell({
  title,
  subtitle,
  alternateLabel,
  alternateTo,
  alternateText,
  children
}) {
  const { t } = useI18n();

  return (
    <div className="page-shell flex min-h-screen items-center justify-center px-4 py-10">
      <div className="auth-shell-ornaments" aria-hidden="true" />
      <motion.div
        initial={{ opacity: 0, y: 30 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.45, ease: 'easeOut' }}
        className="relative z-10 w-full max-w-md rounded-3xl border border-white/10 bg-white/5 p-8 shadow-glow backdrop-blur"
      >
        <div className="mb-6 flex items-center justify-between gap-3">
          <Link className="premium-button-secondary" to="/">
            {t('common.backHome')}
          </Link>
          <LanguageSwitcher compact />
        </div>

        <div className="mb-8 space-y-3 text-center">
          <p className="text-sm font-semibold uppercase tracking-[0.35em] text-ember">
            {t('common.appName')}
          </p>
          <h1 className="text-3xl font-bold text-white">{title}</h1>
          <p className="text-sm text-slate-300">{subtitle}</p>
        </div>

        {children}

        <p className="mt-6 text-center text-sm text-slate-400">
          {alternateText}{' '}
          <Link className="font-semibold text-ember hover:text-orange-300" to={alternateTo}>
            {alternateLabel}
          </Link>
        </p>
      </motion.div>
    </div>
  );
}