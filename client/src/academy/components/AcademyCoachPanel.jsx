import { useI18n } from '../../context/I18nContext.jsx';

const TONE_STYLES = {
  neutral: 'border-white/10 bg-white/5',
  info: 'border-sky-300/30 bg-sky-300/10',
  success: 'border-emerald-400/30 bg-emerald-400/10',
  danger: 'border-rose-400/30 bg-rose-400/10'
};

const TONE_LABELS = {
  neutral: 'Coach note',
  info: 'Hint',
  success: 'Great move',
  danger: 'Careful'
};

export default function AcademyCoachPanel({
  title = 'Coach Mira',
  message,
  tone = 'neutral',
  detail = '',
  footer = '',
  actions = null
}) {
  const { content } = useI18n();

  return (
    <section aria-live="polite" className="premium-panel-soft p-5">
      <div className="flex items-center gap-4">
        <div className="flex h-14 w-14 items-center justify-center rounded-2xl border border-[#deb46a]/25 bg-[linear-gradient(135deg,rgba(242,211,152,0.16),rgba(201,107,44,0.18))] text-xl font-bold text-white shadow-[0_18px_30px_rgba(0,0,0,0.22)]">
          ♘
        </div>

        <div>
          <p className="premium-kicker">{content('Virtual Coach')}</p>
          <h2 className="mt-2 text-2xl font-semibold text-white">{content(title)}</h2>
        </div>
      </div>

      <div className={`mt-5 rounded-[1.5rem] border px-4 py-4 ${TONE_STYLES[tone] || TONE_STYLES.neutral}`}>
        <p className="text-xs font-semibold uppercase tracking-[0.24em] text-slate-300">{content(TONE_LABELS[tone] || TONE_LABELS.neutral)}</p>
        <p className="mt-3 text-sm leading-7 text-white">{content(message)}</p>
        {detail ? <p className="mt-3 text-sm leading-7 text-slate-200">{content(detail)}</p> : null}
      </div>

      {footer ? <p className="mt-4 text-sm leading-7 text-slate-300">{content(footer)}</p> : null}
      {actions ? <div className="mt-5 flex flex-wrap gap-3">{actions}</div> : null}
    </section>
  );
}