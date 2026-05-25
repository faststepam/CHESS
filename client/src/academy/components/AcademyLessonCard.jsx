import { Link } from 'react-router-dom';
import { useI18n } from '../../context/I18nContext.jsx';
import { useUiSound } from '../../lib/uiSound.js';

const STATUS_LABELS = {
  completed: 'Completed',
  current: 'Continue',
  unlocked: 'Unlocked',
  locked: 'Locked'
};

const STATUS_CLASSES = {
  completed: 'border-emerald-400/30 bg-emerald-400/10 text-emerald-100',
  current: 'border-amber-300/30 bg-amber-300/10 text-amber-100',
  unlocked: 'border-sky-300/30 bg-sky-300/10 text-sky-100',
  locked: 'border-white/10 bg-white/5 text-slate-400'
};

export default function AcademyLessonCard({ lesson, status, to }) {
  const { playClick, playHover } = useUiSound();
  const { content } = useI18n();
  const isLocked = status === 'locked';

  return (
    <article className="premium-panel-soft flex h-full flex-col gap-4 p-5 sm:flex-row sm:items-start sm:justify-between">
      <div className="min-w-0 flex-1">
        <div className="flex flex-wrap items-center gap-3">
          <span className="rounded-full border border-white/10 bg-white/5 px-3 py-1 text-xs font-semibold uppercase tracking-[0.24em] text-slate-300">
            {content('Step')} {lesson.order}
          </span>
          <span className={`rounded-full border px-3 py-1 text-xs font-semibold ${STATUS_CLASSES[status]}`}>
            {content(STATUS_LABELS[status])}
          </span>
        </div>

        <h3 className="mt-4 text-xl font-semibold text-white">{content(lesson.title)}</h3>
        <p className="mt-2 text-sm text-slate-400">{content(lesson.category)}</p>
        <p className="mt-3 max-w-3xl text-sm leading-7 text-slate-300">{content(lesson.description)}</p>

        <div className="mt-4 flex flex-wrap gap-2 text-xs text-slate-300">
          <span className="rounded-full border border-white/10 bg-white/5 px-3 py-2">
            {lesson.estimatedMinutes} {content('min')}
          </span>
          <span className="rounded-full border border-white/10 bg-white/5 px-3 py-2">
            +{lesson.xpReward} {content('points')}
          </span>
        </div>
      </div>

      <div className="sm:w-52 sm:flex-shrink-0">
        {isLocked ? (
          <button className="premium-button-secondary w-full cursor-not-allowed opacity-70" disabled type="button">
            {content('Finish the previous lesson first')}
          </button>
        ) : (
          <Link
            className="premium-button w-full"
            onClick={playClick}
            onMouseEnter={playHover}
            to={to}
          >
            {content(status === 'completed' ? 'Review lesson' : status === 'current' ? 'Continue learning' : 'Start lesson')}
          </Link>
        )}
      </div>
    </article>
  );
}