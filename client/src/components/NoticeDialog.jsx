import { motion } from 'framer-motion';
import { useI18n } from '../context/I18nContext.jsx';

export default function NoticeDialog({ open, title, message, tone = 'error', onClose }) {
  const { t } = useI18n();

  if (!open || !message) {
    return null;
  }

  const accentClass =
    tone === 'success'
      ? 'border-emerald-400/30 bg-emerald-400/10 text-emerald-200'
      : 'border-rose-400/30 bg-rose-400/10 text-rose-200';

  return (
    <div className="fixed inset-0 z-[60] flex items-center justify-center px-4">
      <button
        aria-label={t('common.close')}
        className="absolute inset-0 bg-slate-950/70 backdrop-blur-sm"
        onClick={onClose}
        type="button"
      />
      <motion.div
        initial={{ opacity: 0, y: 18, scale: 0.96 }}
        animate={{ opacity: 1, y: 0, scale: 1 }}
        className="premium-panel relative z-10 w-full max-w-md p-6"
      >
        <div className={`rounded-2xl border px-4 py-3 ${accentClass}`}>
          <p className="text-xs font-semibold uppercase tracking-[0.3em]">{title || t('common.notice')}</p>
          <p className="mt-3 text-sm leading-7 text-white">{message}</p>
        </div>

        <div className="mt-5 flex justify-end">
          <button className="premium-button" onClick={onClose} type="button">
            {t('common.close')}
          </button>
        </div>
      </motion.div>
    </div>
  );
}