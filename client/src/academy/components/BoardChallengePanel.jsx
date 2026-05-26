import { Chess } from 'chess.js';
import { motion } from 'framer-motion';
import { useEffect, useMemo, useState } from 'react';
import ChessBoard from '../../components/ChessBoard.jsx';
import { useI18n } from '../../context/I18nContext.jsx';
import { useUiSound } from '../../lib/uiSound.js';
import RewardBurst from './RewardBurst.jsx';

function moveToCode(move) {
  return `${move.from}${move.to}${move.promotion || ''}`;
}

function createChess(fen) {
  return new Chess(fen || '7k/8/8/8/8/8/8/K7 w - - 0 1');
}

function calculateScore(baseXp, attempts, hintsUsed) {
  return Math.max(40, Math.round((baseXp || 80) + 24 - Math.max(0, attempts - 1) * 12 - hintsUsed * 10));
}

export default function BoardChallengePanel({
  config,
  showHeading = true,
  showSupportUi = true,
  frameless = false,
  onSolved,
  onStatusChange
}) {
  const { content } = useI18n();
  const { playError, playReward } = useUiSound();
  const [selectedSquare, setSelectedSquare] = useState('');
  const [legalTargets, setLegalTargets] = useState([]);
  const [currentFen, setCurrentFen] = useState(config.fen);
  const [lastMove, setLastMove] = useState(null);
  const [feedback, setFeedback] = useState('');
  const [feedbackTone, setFeedbackTone] = useState('info');
  const [solved, setSolved] = useState(false);
  const [attempts, setAttempts] = useState(0);
  const [hintCount, setHintCount] = useState(0);
  const [startedAt, setStartedAt] = useState(Date.now());

  const hints = useMemo(() => {
    if (Array.isArray(config.hints)) {
      return config.hints;
    }

    if (config.hint) {
      return [config.hint];
    }

    return [];
  }, [config.hint, config.hints]);

  const revealedHints = hints.slice(0, hintCount);

  useEffect(() => {
    setSelectedSquare('');
    setLegalTargets([]);
    setCurrentFen(config.fen);
    setLastMove(null);
    setFeedback('');
    setFeedbackTone('info');
    setSolved(false);
    setAttempts(0);
    setHintCount(0);
    setStartedAt(Date.now());
  }, [config]);

  useEffect(() => {
    onStatusChange?.({
      message: feedback || config.coach || config.description || config.objective,
      tone: feedback ? feedbackTone : 'info',
      detail: revealedHints.at(-1) || config.body || '',
      solved
    });
  }, [config.body, config.coach, config.description, config.objective, feedback, feedbackTone, onStatusChange, revealedHints, solved]);

  function resetBoard() {
    setSelectedSquare('');
    setLegalTargets([]);
    setCurrentFen(config.fen);
    setLastMove(null);
    setFeedback('');
    setFeedbackTone('info');
    setSolved(false);
    setAttempts(0);
    setHintCount(0);
  }

  function getFilteredTargets(chess, square) {
    return chess
      .moves({ square, verbose: true })
      .filter((move) => {
        if (!config.allowedMoves?.length) {
          return true;
        }

        return config.allowedMoves.includes(moveToCode(move));
      })
      .map((move) => move.to);
  }

  function registerFailure(message) {
    setAttempts((current) => current + 1);
    setSelectedSquare('');
    setLegalTargets([]);
    setFeedback(message);
    setFeedbackTone('danger');
    playError();
  }

  function registerSuccess(move, nextFen) {
    const totalAttempts = attempts + 1;
    const timeSpentSeconds = Math.max(1, Math.round((Date.now() - startedAt) / 1000));
    const score = calculateScore(config.xpReward, totalAttempts, hintCount);

    setAttempts(totalAttempts);
    setCurrentFen(nextFen);
    setLastMove(move || null);
    setSelectedSquare('');
    setLegalTargets([]);
    setSolved(true);
    setFeedback(config.successMessage || content('Correct.'));
    setFeedbackTone('success');
    playReward();
    onSolved?.({
      attempts: totalAttempts,
      hintsUsed: hintCount,
      timeSpentSeconds,
      score,
      moveCode: move ? moveToCode(move) : null
    });
  }

  function handleSquareClick(square) {
    if (solved) {
      return;
    }

    if (config.interaction === 'select-square') {
      if (config.targetSquares?.includes(square)) {
        registerSuccess(null, currentFen);
        return;
      }

      registerFailure(config.illegalReason || content('That square does not solve the task. Read the position again.'));
      return;
    }

    const chess = createChess(currentFen);
    const piece = chess.get(square);

    if (!selectedSquare) {
      if (!piece || piece.color !== chess.turn()) {
        registerFailure(config.wrongStartMessage || config.illegalReason || content('Begin with the piece that can actually carry out the idea.'));
        return;
      }

      if (config.allowedMoves?.length && !config.allowedMoves.some((move) => move.startsWith(square))) {
        registerFailure(config.wrongStartMessage || content('Start from the piece this exercise is built around.'));
        return;
      }

      setSelectedSquare(square);
      setLegalTargets(getFilteredTargets(chess, square));
      setFeedback(content('Now choose the square that completes the idea correctly.'));
      setFeedbackTone('info');
      return;
    }

    if (piece && piece.color === chess.turn()) {
      if (config.allowedMoves?.length && !config.allowedMoves.some((move) => move.startsWith(square))) {
        registerFailure(config.wrongStartMessage || content('That piece is not the key actor in this position.'));
        return;
      }

      setSelectedSquare(square);
      setLegalTargets(getFilteredTargets(chess, square));
      setFeedback(content('Good. Keep that piece selected and finish the plan.'));
      setFeedbackTone('info');
      return;
    }

    const nextChess = createChess(currentFen);
    const move = nextChess.move({ from: selectedSquare, to: square, promotion: 'q' });

    if (!move) {
      registerFailure(config.illegalReason || content('That move is not legal here. Keep the position rules in mind.'));
      return;
    }

    const moveCode = moveToCode(move);

    if (config.allowedMoves?.length && !config.allowedMoves.includes(moveCode)) {
      registerFailure(config.illegalReason || content('That move may be legal, but it does not express the idea this lesson is teaching.'));
      return;
    }

    registerSuccess(move, nextChess.fen());
  }

  function revealHint() {
    if (hintCount >= hints.length) {
      return;
    }

    const nextHint = hints[hintCount];
    setHintCount((current) => current + 1);
    setFeedback(nextHint);
    setFeedbackTone('info');
  }

  const wrapperClassName = frameless
    ? 'relative overflow-hidden'
    : 'premium-panel-soft relative overflow-hidden p-4 sm:p-6';

  return (
    <section className={wrapperClassName}>
      <RewardBurst label={content('Correct')} show={solved} />
      {frameless ? null : <div className="pointer-events-none absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-[rgba(222,180,106,0.45)] to-transparent" />}

      {showHeading ? (
        <div className="mb-5 flex flex-col gap-2">
          <p className="text-sm font-semibold uppercase tracking-[0.26em] text-slate-400">{content('Interactive task')}</p>
          <h3 className="text-2xl font-semibold text-white">{content(config.title)}</h3>
          <p className="text-sm leading-7 text-slate-300">{content(config.objective || config.description || config.body)}</p>
        </div>
      ) : null}

      <div className="space-y-4">
        <div className="flex justify-center">
          <div className="w-full max-w-[min(90vw,650px)]">
            <ChessBoard
              ariaLabel={content(config.title || 'Interactive training board')}
              arrows={config.arrows || []}
              canInteract={!solved}
              fen={currentFen}
              highlightSquares={config.highlightedSquares || []}
              lastMove={lastMove}
              legalTargets={legalTargets}
              onSquareClick={handleSquareClick}
              orientation={config.orientation || 'w'}
              playerColor={config.orientation || 'w'}
              selectedSquare={selectedSquare}
              squareDescriptions={config.squareDescriptions || {}}
            />
          </div>
        </div>

        {showSupportUi ? (
          <>
            <motion.div
              animate={{ opacity: 1, y: 0 }}
              className={`rounded-[1.4rem] border px-4 py-4 ${
                feedbackTone === 'success'
                  ? 'border-emerald-400/30 bg-emerald-400/10 text-emerald-50'
                  : feedbackTone === 'danger'
                    ? 'border-rose-400/30 bg-rose-400/10 text-rose-50'
                    : 'border-sky-300/20 bg-sky-300/10 text-slate-100'
              }`}
              initial={{ opacity: 0, y: 8 }}
            >
              <p className="text-sm leading-7">{content(feedback || config.coach || config.description)}</p>
            </motion.div>

            <div className="flex flex-wrap gap-3">
              <div className="rounded-[1.5rem] border border-white/10 bg-white/5 px-4 py-3 text-sm text-slate-200">
                <span className="text-xs font-semibold uppercase tracking-[0.24em] text-slate-400">{content('Attempts')}</span>
                <span className="ml-3 text-lg font-semibold text-white">{attempts}</span>
              </div>

              <div className="rounded-[1.5rem] border border-white/10 bg-white/5 px-4 py-3 text-sm text-slate-200">
                <span className="text-xs font-semibold uppercase tracking-[0.24em] text-slate-400">{content('Hints used')}</span>
                <span className="ml-3 text-lg font-semibold text-white">{hintCount}</span>
              </div>

              <button
                className="premium-button-secondary"
                disabled={hintCount >= hints.length}
                onClick={revealHint}
                type="button"
              >
                {content(hintCount >= hints.length ? 'No more hints' : 'Show hint')}
              </button>

              <button className="premium-button-secondary" onClick={resetBoard} type="button">
                {content('Retry position')}
              </button>
            </div>

            {revealedHints.length ? (
              <div className="rounded-[1.5rem] border border-white/10 bg-white/5 p-4 text-sm leading-7 text-slate-200">
                <p className="text-xs font-semibold uppercase tracking-[0.24em] text-slate-400">{content('Hints')}</p>
                <div className="mt-3 space-y-2">
                  {revealedHints.map((hint) => (
                    <p key={hint}>{content(hint)}</p>
                  ))}
                </div>
              </div>
            ) : null}
          </>
        ) : null}
      </div>
    </section>
  );
}