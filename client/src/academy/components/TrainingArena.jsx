import { motion } from 'framer-motion';
import { useEffect, useMemo, useState } from 'react';
import { useI18n } from '../../context/I18nContext.jsx';
import { useAcademy } from '../../context/AcademyContext.jsx';
import { useUiSound } from '../../lib/uiSound.js';
import AcademyCoachPanel from './AcademyCoachPanel.jsx';
import BoardChallengePanel from './BoardChallengePanel.jsx';

export default function TrainingArena({ title, subtitle, items }) {
  const { content } = useI18n();
  const {
    challengeStats,
    levelDetails,
    progress,
    puzzleSuccessRate,
    recordChallengeResult
  } = useAcademy();
  const { playClick, playHover } = useUiSound();
  const [selectedCategory, setSelectedCategory] = useState('All');
  const [activeId, setActiveId] = useState(items[0]?.id || '');
  const [sessionSolved, setSessionSolved] = useState(0);
  const [sessionScore, setSessionScore] = useState(0);
  const [lastReward, setLastReward] = useState(0);
  const [coachState, setCoachState] = useState({
    message: subtitle,
    tone: 'info',
    detail: 'Pick a drill and solve it on the board.'
  });

  const categories = useMemo(() => {
    return ['All', ...Array.from(new Set(items.map((item) => item.category)))];
  }, [items]);

  const filteredItems = useMemo(() => {
    if (selectedCategory === 'All') {
      return items;
    }

    return items.filter((item) => item.category === selectedCategory);
  }, [items, selectedCategory]);

  useEffect(() => {
    if (!filteredItems.some((item) => item.id === activeId)) {
      setActiveId(filteredItems[0]?.id || '');
    }
  }, [activeId, filteredItems]);

  const currentChallenge = useMemo(() => {
    return filteredItems.find((item) => item.id === activeId) || filteredItems[0] || null;
  }, [activeId, filteredItems]);

  useEffect(() => {
    if (!currentChallenge) {
      return;
    }

    setCoachState({
      message: currentChallenge.description,
      tone: 'info',
      detail: currentChallenge.objective
    });
  }, [currentChallenge]);

  function handleSolved(result) {
    if (!currentChallenge) {
      return;
    }

    const outcome = recordChallengeResult({
      challengeId: currentChallenge.id,
      solved: true,
      attempts: result.attempts,
      hintsUsed: result.hintsUsed,
      timeSpentSeconds: result.timeSpentSeconds,
      score: result.score,
      xpReward: currentChallenge.xpReward
    });

    setSessionSolved((current) => current + 1);
    setSessionScore((current) => current + result.score);
    setLastReward(outcome?.xpAwarded || currentChallenge.xpReward);
    setCoachState({
      message: currentChallenge.successMessage,
      tone: 'success',
      detail: currentChallenge.continuation || 'Strong tactical work. Keep the pattern in memory.'
    });
  }

  function goToNextChallenge() {
    if (!filteredItems.length || !currentChallenge) {
      return;
    }

    const currentIndex = filteredItems.findIndex((item) => item.id === currentChallenge.id);
    const nextIndex = (currentIndex + 1) % filteredItems.length;
    setActiveId(filteredItems[nextIndex].id);
  }

  if (!currentChallenge) {
    return (
      <div className="premium-panel p-8 text-center text-slate-200">
        {content('No training items are available yet.')}
      </div>
    );
  }

  return (
    <div className="grid gap-6 xl:grid-cols-[minmax(0,1.28fr)_minmax(20rem,0.72fr)]">
      <div className="space-y-6">
        <section className="premium-panel p-5 sm:p-6">
          <div className="flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
            <div>
              <p className="premium-kicker">{content('Training Arena')}</p>
              <h2 className="premium-heading mt-3 text-3xl font-bold">{content(title)}</h2>
              <p className="mt-3 max-w-2xl text-sm leading-7 text-slate-300">{content(subtitle)}</p>
            </div>

            <div className="pill-row">
              {categories.map((category) => (
                <button
                  key={category}
                  className={category === selectedCategory ? 'pill-button pill-button-active' : 'pill-button'}
                  onClick={() => {
                    setSelectedCategory(category);
                    playClick();
                  }}
                  onMouseEnter={playHover}
                  type="button"
                >
                  {content(category)}
                </button>
              ))}
            </div>
          </div>
        </section>

        <BoardChallengePanel
          config={currentChallenge}
          key={currentChallenge.id}
          onSolved={handleSolved}
          onStatusChange={(status) => setCoachState(status)}
        />
      </div>

      <aside className="space-y-6">
        <AcademyCoachPanel
          detail={coachState.detail}
          footer={`${content('Level')} ${levelDetails.level} ${content('academy player')} • ${content('Session score')} ${sessionScore}`}
          message={coachState.message}
          tone={coachState.tone}
          actions={
            <button className="premium-button-secondary" onClick={goToNextChallenge} type="button">
              {content('Next challenge')}
            </button>
          }
        />

        <section className="premium-panel-soft p-5">
          <p className="premium-kicker">{content('Session')}</p>
          <div className="mt-5 grid gap-3 sm:grid-cols-3 xl:grid-cols-1">
            <StatTile label={content('Solved now')} value={sessionSolved} />
            <StatTile label={content('Last points reward')} value={`+${lastReward}`} />
            <StatTile label={content('Overall success')} value={`${puzzleSuccessRate}%`} />
          </div>
          <p className="mt-4 text-sm leading-7 text-slate-300">
            {content('Total academy points:')} {progress.xp}. {content('Every correct drill sharpens your tactical recognition.')}
          </p>
        </section>

        <section className="premium-panel-soft p-5">
          <p className="premium-kicker">{content('Challenge List')}</p>
          <div className="mt-4 space-y-3">
            {filteredItems.map((item) => {
              const solvedBefore = Boolean(challengeStats[item.id]?.solvedCount > 0);
              const isActive = item.id === currentChallenge.id;

              return (
                <button
                  key={item.id}
                  className={`w-full rounded-[1.4rem] border px-4 py-4 text-left transition duration-300 ${
                    isActive
                      ? 'border-amber-300/30 bg-amber-300/10'
                      : 'border-white/10 bg-white/5 hover:border-amber-300/20 hover:bg-white/8'
                  }`}
                  onClick={() => {
                    setActiveId(item.id);
                    playClick();
                  }}
                  onMouseEnter={playHover}
                  type="button"
                >
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <p className="text-xs font-semibold uppercase tracking-[0.24em] text-slate-400">{content(item.category)}</p>
                      <p className="mt-2 text-base font-semibold text-white">{content(item.title)}</p>
                    </div>
                    <span className={`rounded-full border px-3 py-1 text-xs font-semibold ${solvedBefore ? 'border-emerald-400/30 bg-emerald-400/10 text-emerald-100' : 'border-white/10 bg-white/5 text-slate-300'}`}>
                      {content(solvedBefore ? 'Solved' : item.difficulty)}
                    </span>
                  </div>
                </button>
              );
            })}
          </div>
        </section>
      </aside>
    </div>
  );
}

function StatTile({ label, value }) {
  return (
    <motion.div
      animate={{ opacity: 1, y: 0 }}
      className="rounded-[1.4rem] border border-white/10 bg-white/5 p-4"
      initial={{ opacity: 0, y: 8 }}
    >
      <p className="text-xs font-semibold uppercase tracking-[0.24em] text-slate-400">{label}</p>
      <p className="mt-3 text-2xl font-semibold text-white">{value}</p>
    </motion.div>
  );
}