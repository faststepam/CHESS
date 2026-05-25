import { motion } from 'framer-motion';
import { useEffect, useMemo, useRef, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import AcademyShell from '../components/AcademyShell.jsx';
import BoardChallengePanel from '../components/BoardChallengePanel.jsx';
import LessonDemoBoard from '../components/LessonDemoBoard.jsx';
import { useAcademy } from '../../context/AcademyContext.jsx';
import { useI18n } from '../../context/I18nContext.jsx';
import { useUiSound } from '../../lib/uiSound.js';

function createEmptySet() {
  return new Set();
}

function calculateLessonScore(accuracy, xpReward, hintsUsed) {
  return Math.max(80, Math.round(xpReward + accuracy + 40 - hintsUsed * 8));
}

function getStepTypeLabel(step, content) {
  if (step.type === 'board-task') {
    return content('Guided practice');
  }

  if (step.type === 'quiz') {
    return content('Reflection practice');
  }

  return content('Teaching board');
}

export default function AcademyLessonPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const {
    getLessonById,
    isLessonUnlocked,
    lessons,
    markLessonStarted,
    progress,
    recordLessonCompletion,
    recordStudyTime
  } = useAcademy();
  const { content } = useI18n();
  const { playClick, playError, playHover, playSuccess, playReward } = useUiSound();
  const lesson = getLessonById(id);
  const [stepIndex, setStepIndex] = useState(0);
  const [completedSteps, setCompletedSteps] = useState(createEmptySet);
  const [quizState, setQuizState] = useState({});
  const [coachState, setCoachState] = useState({ message: '', tone: 'info', detail: '' });
  const [metrics, setMetrics] = useState({ correctActions: 0, totalActions: 0, hintsUsed: 0 });
  const [completionSummary, setCompletionSummary] = useState(null);
  const sessionStartedRef = useRef(Date.now());
  const didCompleteRef = useRef(false);
  const markLessonStartedRef = useRef(markLessonStarted);
  const recordStudyTimeRef = useRef(recordStudyTime);

  const orderedLessons = useMemo(() => [...lessons].sort((left, right) => left.order - right.order), [lessons]);
  const lessonIndex = orderedLessons.findIndex((entry) => entry.id === lesson?.id);
  const nextLesson = lessonIndex >= 0 ? orderedLessons[lessonIndex + 1] || null : null;

  useEffect(() => {
    markLessonStartedRef.current = markLessonStarted;
  }, [markLessonStarted]);

  useEffect(() => {
    recordStudyTimeRef.current = recordStudyTime;
  }, [recordStudyTime]);

  useEffect(() => {
    if (!lesson) {
      return;
    }

    markLessonStartedRef.current(lesson.id);
    sessionStartedRef.current = Date.now();
    didCompleteRef.current = false;
    setStepIndex(0);
    setCompletedSteps(createEmptySet());
    setQuizState({});
    setMetrics({ correctActions: 0, totalActions: 0, hintsUsed: 0 });
    setCompletionSummary(null);
    setCoachState({
      message: lesson.steps[0]?.coach || lesson.description,
      tone: 'info',
      detail: lesson.steps[0]?.body || lesson.description
    });
  }, [lesson]);

  useEffect(() => {
    return () => {
      if (!lesson || didCompleteRef.current) {
        return;
      }

      recordStudyTimeRef.current((Date.now() - sessionStartedRef.current) / 1000);
    };
  }, [lesson]);

  useEffect(() => {
    if (!lesson) {
      return;
    }

    const currentStep = lesson.steps[stepIndex];
    setCoachState({
      message: currentStep?.coach || lesson.description,
      tone: 'info',
      detail: currentStep?.body || lesson.description
    });
  }, [lesson, stepIndex]);

  if (!lesson) {
    return (
      <AcademyShell
        kicker="Learning Room"
        subtitle={content('The lesson you requested does not exist or has been moved.')}
        title={content('Lesson not found')}
      >
        <section className="premium-panel p-8 text-center text-slate-200">
          <p>{content('Return to the academy dashboard and choose another lesson.')}</p>
          <div className="mt-5 flex justify-center">
            <Link className="premium-button" to="/academy">
              {content('Back to academy')}
            </Link>
          </div>
        </section>
      </AcademyShell>
    );
  }

  const isCompletedAlready = progress.completedLessons.includes(lesson.id);
  const isUnlocked = isCompletedAlready || isLessonUnlocked(lesson.id);

  if (!isUnlocked) {
    return (
      <AcademyShell
        kicker={lesson.category}
        subtitle={content('This lesson is still locked. Finish the previous lesson to open it.')}
        title={content(lesson.title)}
      >
        <section className="premium-panel p-8 text-center text-slate-200">
          <p>{content(lesson.description)}</p>
          <div className="mt-6 flex justify-center gap-3">
            <Link className="premium-button-secondary" to="/academy">
              {content('Back to academy')}
            </Link>
            <button className="premium-button" onClick={() => navigate(-1)} type="button">
              {content('Go back')}
            </button>
          </div>
        </section>
      </AcademyShell>
    );
  }

  const currentStep = lesson.steps[stepIndex];
  const teachingStep =
    currentStep.type === 'info'
      ? currentStep
      : [...lesson.steps.slice(0, stepIndex + 1)].reverse().find((step) => step.type === 'info') || currentStep;
  const isCurrentStepComplete = currentStep.type === 'info' || completedSteps.has(currentStep.id);
  const accuracy = metrics.totalActions
    ? Math.round((metrics.correctActions / metrics.totalActions) * 100)
    : 100;

  function markStepComplete(stepId) {
    setCompletedSteps((current) => {
      const next = new Set(current);
      next.add(stepId);
      return next;
    });
  }

  function handleBoardSolved(result) {
    markStepComplete(currentStep.id);
    setMetrics((current) => ({
      correctActions: current.correctActions + 1,
      totalActions: current.totalActions + result.attempts,
      hintsUsed: current.hintsUsed + result.hintsUsed
    }));
  }

  function handleQuizAnswer(optionId) {
    const isCorrect = optionId === currentStep.correctOption;

    setQuizState((current) => ({
      ...current,
      [currentStep.id]: {
        selected: optionId,
        correct: isCorrect
      }
    }));
    setMetrics((current) => ({
      ...current,
      correctActions: current.correctActions + (isCorrect ? 1 : 0),
      totalActions: current.totalActions + 1
    }));

    if (isCorrect) {
      markStepComplete(currentStep.id);
      setCoachState({
        message: content('Great move. The concept is landing.'),
        tone: 'success',
        detail: currentStep.explanation
      });
      playSuccess();
      return;
    }

    setCoachState({
      message: content('Not quite. Revisit the idea and test your choice again.'),
      tone: 'danger',
      detail: currentStep.explanation
    });
    playError();
  }

  function finishLesson() {
    const timeSpentSeconds = Math.max(1, Math.round((Date.now() - sessionStartedRef.current) / 1000));
    const score = calculateLessonScore(accuracy, lesson.xpReward, metrics.hintsUsed);
    const outcome = recordLessonCompletion({
      lessonId: lesson.id,
      xpReward: lesson.xpReward,
      accuracy,
      correctActions: metrics.correctActions,
      totalActions: Math.max(metrics.totalActions, metrics.correctActions || 1),
      hintsUsed: metrics.hintsUsed,
      timeSpentSeconds,
      score
    });

    const summary = {
      accuracy,
      score,
      xpAwarded: outcome?.xpAwarded || lesson.xpReward,
      firstCompletion: outcome?.firstCompletion ?? !isCompletedAlready,
      timeSpentSeconds
    };

    didCompleteRef.current = true;
    setCoachState({
      message: content('Lesson complete. Strong work.'),
      tone: 'success',
      detail: `${content('Accuracy')} ${accuracy}%. ${content('You earned')} ${outcome?.xpAwarded || lesson.xpReward} ${content('points')}.`
    });
    playReward();

    return summary;
  }

  function handleNext() {
    if (!isCurrentStepComplete) {
      return;
    }

    if (stepIndex === lesson.steps.length - 1) {
      const summary = finishLesson();

      if (nextLesson) {
        navigate(`/academy/lesson/${nextLesson.id}`);
        return;
      }

      setCompletionSummary(summary);
      return;
    }

    setStepIndex((current) => current + 1);
    playClick();
  }

  return (
    <AcademyShell
      compactHero
      compactShell
      hideHero
      kicker={lesson.category}
      meta={[
        `${content('Step')} ${stepIndex + 1} ${content('of')} ${lesson.steps.length}`,
        `${lesson.estimatedMinutes} ${content('min')}`,
        `+${lesson.xpReward} ${content('points')}`
      ]}
      shellClassName="page-shell-game"
      subtitle={content(currentStep.type === 'quiz' ? currentStep.question : currentStep.objective || currentStep.body || lesson.description)}
      title={content(currentStep.title)}
    >
      {completionSummary ? (
        <section className="premium-panel mb-6 overflow-hidden p-6 sm:p-8">
          <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_top,rgba(57,195,138,0.16),transparent_36%)]" />
          <div className="relative flex flex-col gap-5 lg:flex-row lg:items-center lg:justify-between">
            <div>
              <p className="premium-kicker">{content('Lesson complete')}</p>
              <h2 className="premium-heading mt-3 text-3xl font-bold">{content(completionSummary.firstCompletion ? 'Fresh reward unlocked' : 'Review complete')}</h2>
              <p className="mt-3 max-w-2xl text-sm leading-7 text-slate-300">
                {content('Accuracy')} {completionSummary.accuracy}% • {content('Score')} {completionSummary.score} • {content('Time spent')} {Math.max(1, Math.round(completionSummary.timeSpentSeconds / 60))} {content('min')}
              </p>
            </div>

            <div className="flex flex-wrap gap-3">
              <div className="rounded-[1.5rem] border border-emerald-400/25 bg-emerald-400/10 px-5 py-4 text-center text-white">
                <p className="text-xs font-semibold uppercase tracking-[0.24em] text-emerald-100">{content('Points gained')}</p>
                <p className="mt-3 text-3xl font-bold">+{completionSummary.xpAwarded}</p>
              </div>

              {nextLesson ? (
                <Link className="premium-button" to={`/academy/lesson/${nextLesson.id}`}>
                  {content('Next lesson')}
                </Link>
              ) : (
                <Link className="premium-button" to="/academy">
                  {content('Back to academy')}
                </Link>
              )}
            </div>
          </div>
        </section>
      ) : null}

      <div className="grid gap-4 xl:grid-cols-[minmax(0,1fr)_18rem]">
        <section className="premium-panel p-4 sm:p-5">
          <div className="mb-3 rounded-[1.2rem] border border-white/10 bg-white/5 px-4 py-3 sm:px-4 sm:py-4">
            <h2 className="text-xl font-semibold leading-8 text-white sm:text-2xl sm:leading-9">
              {content(currentStep.title)}
            </h2>
            <p className="mt-2 text-sm leading-7 text-slate-300 sm:text-base">
              {content(currentStep.type === 'quiz' ? currentStep.question : currentStep.objective || currentStep.body || lesson.description)}
            </p>
          </div>

          <div className="mt-2 flex justify-center xl:justify-start">
            <div className="w-full max-w-xl">
            {currentStep.type === 'quiz' ? (
              <div className="rounded-[1.8rem] border border-white/10 bg-white/5 p-5 sm:p-6">
                <div className="grid gap-3">
                  {currentStep.options.map((option) => {
                    const state = quizState[currentStep.id];
                    const isSelected = state?.selected === option.id;
                    const isCorrectAnswer = currentStep.correctOption === option.id;

                    return (
                      <button
                        key={option.id}
                        className={`choice-card ${isSelected ? 'choice-card-active' : ''} ${
                          state && isSelected && !state.correct ? 'border-rose-400/30 bg-rose-400/10' : ''
                        } ${state?.correct && isCorrectAnswer ? 'border-emerald-400/30 bg-emerald-400/10' : ''}`}
                        onClick={() => handleQuizAnswer(option.id)}
                        onMouseEnter={playHover}
                        type="button"
                      >
                        {content(option.label)}
                      </button>
                    );
                  })}
                </div>
              </div>
            ) : currentStep.type === 'board-task' ? (
              <BoardChallengePanel
                config={currentStep}
                frameless
                key={currentStep.id}
                onSolved={handleBoardSolved}
                onStatusChange={(status) => setCoachState(status)}
                showHeading={false}
                showSupportUi={false}
              />
            ) : (
              <LessonDemoBoard
                arrows={teachingStep.arrows || currentStep.arrows || []}
                caption=""
                demoMoves={teachingStep.demoMoves || []}
                fen={teachingStep.fen || currentStep.fen}
                highlightedSquares={teachingStep.highlightedSquares || currentStep.highlightedSquares || []}
                orientation={teachingStep.orientation || currentStep.orientation || 'w'}
                squareDescriptions={teachingStep.squareDescriptions || currentStep.squareDescriptions || {}}
              />
            )}
            </div>
          </div>

          <div className="mt-4 border-t border-white/10 pt-4 xl:hidden">
            <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
            <div className="flex flex-wrap gap-2">
              {lesson.steps.map((step, index) => {
                const isCurrent = index === stepIndex;
                const done = completedSteps.has(step.id) || (step.type === 'info' && index < stepIndex);

                return (
                  <span
                    key={step.id}
                    className={`rounded-full px-3 py-2 text-xs font-semibold uppercase tracking-[0.2em] ${
                      isCurrent
                        ? 'bg-amber-300/20 text-amber-100'
                        : done
                          ? 'bg-emerald-400/15 text-emerald-100'
                          : 'bg-white/5 text-slate-400'
                    }`}
                  >
                    {index + 1}
                  </span>
                );
              })}
            </div>

            <div className="flex flex-wrap gap-3">
              <button
                className="premium-button-secondary"
                disabled={stepIndex === 0}
                onClick={() => setStepIndex((current) => Math.max(0, current - 1))}
                type="button"
              >
                {content('Previous step')}
              </button>
              <button
                className="premium-button"
                disabled={!isCurrentStepComplete || Boolean(completionSummary)}
                onClick={handleNext}
                type="button"
              >
                {content(stepIndex === lesson.steps.length - 1 ? (nextLesson ? 'Next lesson' : 'Claim lesson reward') : 'Next step')}
              </button>
            </div>
            </div>
          </div>
        </section>

        <aside className="hidden xl:block">
          <div className="sticky top-24 space-y-4">
            <section className="premium-panel p-5">
              <p className="text-xs font-semibold uppercase tracking-[0.24em] text-slate-400">
                {content('Lesson outline')}
              </p>
              <div className="mt-4 grid grid-cols-3 gap-2">
                {lesson.steps.map((step, index) => {
                  const isCurrent = index === stepIndex;
                  const done = completedSteps.has(step.id) || (step.type === 'info' && index < stepIndex);

                  return (
                    <span
                      key={step.id}
                      className={`flex h-12 items-center justify-center rounded-[1rem] border text-sm font-semibold ${
                        isCurrent
                          ? 'border-amber-300/30 bg-amber-300/14 text-amber-100 shadow-[0_12px_30px_rgba(245,158,11,0.16)]'
                          : done
                            ? 'border-emerald-400/20 bg-emerald-400/12 text-emerald-100'
                            : 'border-white/10 bg-white/5 text-slate-400'
                      }`}
                    >
                      {index + 1}
                    </span>
                  );
                })}
              </div>

              <div className="mt-5 rounded-[1.3rem] border border-white/10 bg-white/5 px-4 py-4 text-sm leading-7 text-slate-300">
                {content(getStepTypeLabel(currentStep, content))}
              </div>
            </section>

            <section className="premium-panel p-5">
              <p className="text-xs font-semibold uppercase tracking-[0.24em] text-slate-400">
                {content('Step')} {stepIndex + 1} {content('of')} {lesson.steps.length}
              </p>
              <div className="mt-4 grid gap-3">
                <button
                  className="premium-button-secondary justify-center"
                  disabled={stepIndex === 0}
                  onClick={() => setStepIndex((current) => Math.max(0, current - 1))}
                  type="button"
                >
                  {content('Previous step')}
                </button>
                <button
                  className="premium-button justify-center"
                  disabled={!isCurrentStepComplete || Boolean(completionSummary)}
                  onClick={handleNext}
                  type="button"
                >
                  {content(stepIndex === lesson.steps.length - 1 ? (nextLesson ? 'Next lesson' : 'Claim lesson reward') : 'Next step')}
                </button>
              </div>
            </section>
          </div>
        </aside>
      </div>
    </AcademyShell>
  );
}

function RewardCard({ label, value }) {
  return (
    <div className="rounded-[1.4rem] border border-white/10 bg-white/5 p-4">
      <p className="text-xs font-semibold uppercase tracking-[0.24em] text-slate-400">{label}</p>
      <p className="mt-3 text-2xl font-semibold text-white">{value}</p>
    </div>
  );
}