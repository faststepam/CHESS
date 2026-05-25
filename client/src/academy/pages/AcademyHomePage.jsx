import { Link } from 'react-router-dom';
import AcademyShell from '../components/AcademyShell.jsx';
import { useAcademy } from '../../context/AcademyContext.jsx';
import { useI18n } from '../../context/I18nContext.jsx';
import { useUiSound } from '../../lib/uiSound.js';

export default function AcademyHomePage() {
  const {
    academyProgressPercent,
    completedLessonCount,
    continueLessonId,
    levelDetails,
    lessons,
    progress
  } = useAcademy();
  const { content } = useI18n();
  const { playClick, playHover } = useUiSound();

  const continueLesson = lessons.find((lesson) => lesson.id === continueLessonId) || lessons[0] || null;
  const hasStartedAcademy = progress.completedLessons.length > 0 || Boolean(progress.lastLessonId);

  return (
    <AcademyShell
      heroActions={
        <Link
          className="premium-button"
          onClick={playClick}
          onMouseEnter={playHover}
          to={continueLesson ? `/academy/lesson/${continueLesson.id}` : '/academy'}
        >
          {content(hasStartedAcademy ? 'Continue learning' : 'Start learning')}
        </Link>
      }
      kicker={content('Learning Room')}
      meta={[
        `${completedLessonCount}/${lessons.length} ${content('lessons complete')}`,
        `${content('Level')} ${levelDetails.level}`,
        `${academyProgressPercent}% ${content('complete')}`
      ]}
      subtitleClassName="text-lg leading-8 sm:text-2xl sm:leading-10"
      subtitle={content('One lesson at a time. Finish the current lesson to unlock the next one.')}
      title={null}
    >
      <section className="premium-panel-soft p-5 sm:p-6">
        <p className="premium-kicker">{content('Extra practice')}</p>
        <p className="mt-3 max-w-3xl text-sm leading-7 text-slate-300">
          {content('Play a full game against the bot any time you want extra repetition.')}
        </p>
        <div className="mt-5 flex flex-wrap gap-3">
          <Link className="premium-button-secondary" onClick={playClick} onMouseEnter={playHover} to="/academy/practice">
            {content('Play the bot')}
          </Link>
        </div>
      </section>
    </AcademyShell>
  );
}