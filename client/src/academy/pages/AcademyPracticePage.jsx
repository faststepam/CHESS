import { Chess } from 'chess.js';
import { useEffect, useMemo, useState } from 'react';
import ChessBoard from '../../components/ChessBoard.jsx';
import { useI18n } from '../../context/I18nContext.jsx';
import { useUiSound } from '../../lib/uiSound.js';
import AcademyShell from '../components/AcademyShell.jsx';

const PIECE_VALUES = {
  p: 100,
  n: 320,
  b: 330,
  r: 500,
  q: 900,
  k: 0
};

function setTurnInFen(fen, color) {
  const parts = fen.split(' ');
  parts[1] = color;
  return parts.join(' ');
}

function hasLegalAttackOnSquare(chess, square, color) {
  const probe = new Chess(setTurnInFen(chess.fen(), color));
  return probe.moves({ verbose: true }).some((move) => move.to === square);
}

function getBestEvaluations(chess, options) {
  return chess
    .moves({ verbose: true })
    .map((move) => scoreMove(chess, move, options))
    .sort((left, right) => right.score - left.score);
}

function scoreMove(chess, move, { includeNoise = false } = {}) {
  const next = new Chess(chess.fen());
  next.move({ from: move.from, to: move.to, promotion: move.promotion || 'q' });

  const fileIndex = move.to.charCodeAt(0) - 97;
  const rankIndex = Number(move.to[1]) - 1;
  const centerDistance = Math.abs(3.5 - fileIndex) + Math.abs(3.5 - rankIndex);
  const movedPiece = next.get(move.to);
  const moverColor = movedPiece?.color || chess.turn();
  const opponentColor = moverColor === 'w' ? 'b' : 'w';
  const wasBackRankMinorPiece = ['n', 'b'].includes(move.piece) && ((moverColor === 'w' && move.from[1] === '1') || (moverColor === 'b' && move.from[1] === '8'));
  const attackedAfterMove = movedPiece ? hasLegalAttackOnSquare(next, move.to, opponentColor) : false;
  const defendedAfterMove = movedPiece ? hasLegalAttackOnSquare(next, move.to, moverColor) : false;
  const reasons = [];
  const tags = [];

  let score = includeNoise ? Math.random() * 18 : 0;

  if (next.isCheckmate()) {
    score += 100000;
    reasons.push('This move finishes the game immediately.');
    tags.push('mate');
  }

  if (next.isCheck()) {
    score += 75;
    reasons.push('It gives check and forces the bot to respond.');
    tags.push('check');
  }

  if (move.captured) {
    score += PIECE_VALUES[move.captured] || 0;
    reasons.push(move.captured === 'p' ? 'It wins material by taking a pawn.' : 'It wins material by taking a piece.');
    tags.push('capture');
  }

  if (move.promotion) {
    score += PIECE_VALUES[move.promotion] || 800;
    reasons.push('It promotes a pawn into a stronger piece.');
    tags.push('promotion');
  }

  if (move.flags.includes('k') || move.flags.includes('q')) {
    score += 35;
    reasons.push('Castling improves king safety and connects the rooks.');
    tags.push('castle');
  }

  if (wasBackRankMinorPiece) {
    score += 24;
    reasons.push('It develops a piece from the back rank into the game.');
    tags.push('development');
  }

  const centerBonus = 16 - centerDistance * 3;
  score += centerBonus;

  if (centerBonus >= 7) {
    reasons.push('It improves central control.');
    tags.push('center');
  }

  if (attackedAfterMove && !defendedAfterMove && movedPiece) {
    score -= Math.max(40, (PIECE_VALUES[movedPiece.type] || 100) * 0.7);
    reasons.push('It leaves the moved piece exposed to an immediate attack.');
    tags.push('hanging');
  } else if (!attackedAfterMove && movedPiece && !next.isCheckmate()) {
    score += 18;
    reasons.push('The moved piece lands on a stable square.');
    tags.push('stable');
  } else if (attackedAfterMove && defendedAfterMove) {
    reasons.push('The square is contested, but your piece is still protected.');
    tags.push('contested');
  }

  if (!reasons.length) {
    reasons.push('It is playable, but it does not create immediate pressure.');
    tags.push('quiet');
  }

  return {
    attackedAfterMove,
    defendedAfterMove,
    move,
    next,
    reasons,
    score,
    tags
  };
}

function chooseBotMove(chess) {
  const evaluations = getBestEvaluations(chess, { includeNoise: true });

  if (!evaluations.length) {
    return null;
  }

  const bestScore = evaluations[0].score;
  const bestMoves = evaluations.filter((evaluation) => evaluation.score === bestScore).map((evaluation) => evaluation.move);

  return bestMoves[Math.floor(Math.random() * bestMoves.length)] || null;
}

function analyzePlayerMove(chess, selectedMove) {
  const evaluations = getBestEvaluations(chess);
  const chosenEvaluation = evaluations.find(
    (evaluation) =>
      evaluation.move.from === selectedMove.from &&
      evaluation.move.to === selectedMove.to &&
      (evaluation.move.promotion || 'q') === (selectedMove.promotion || 'q')
  );

  if (!chosenEvaluation || !evaluations.length) {
    return null;
  }

  const bestEvaluation = evaluations[0];
  const scoreGap = bestEvaluation.score - chosenEvaluation.score;
  const bestReply = getBestEvaluations(chosenEvaluation.next)[0] || null;

  let tone = 'Good move';

  if (scoreGap <= 20) {
    tone = 'Great move';
  } else if (scoreGap <= 80) {
    tone = 'Good move';
  } else if (scoreGap <= 180) {
    tone = 'Inaccuracy';
  } else {
    tone = 'Mistake';
  }

  const details = [];

  if (chosenEvaluation.next.isCheckmate()) {
    details.push('You found a checkmate. There is nothing stronger than that.');
  } else {
    if (chosenEvaluation.tags.includes('hanging')) {
      details.push('This move leaves a piece hanging where the bot can attack it immediately.');
    } else if (chosenEvaluation.tags.includes('capture')) {
      details.push(chosenEvaluation.reasons.find((reason) => reason.startsWith('It wins material')) || chosenEvaluation.reasons[0]);
    } else if (chosenEvaluation.tags.includes('check')) {
      details.push('It creates an immediate forcing threat against the king.');
    } else if (chosenEvaluation.tags.includes('castle')) {
      details.push('It makes your king safer and prepares the rooks to work together.');
    } else if (chosenEvaluation.tags.includes('development')) {
      details.push('It develops a sleeping piece and improves your coordination.');
    } else if (chosenEvaluation.tags.includes('stable')) {
      details.push('Your piece lands on a stable square without giving the bot an easy target.');
    } else if (chosenEvaluation.tags.includes('center')) {
      details.push('It fights for useful central squares, but it does not force much yet.');
    } else {
      details.push(chosenEvaluation.reasons[0]);
    }

    if (bestReply?.tags.includes('capture') && scoreGap > 80) {
      details.push('The bot has a strong material-winning reply if you play this way.');
    } else if (bestReply?.tags.includes('check') && scoreGap > 80) {
      details.push('This move allows the bot to answer with an immediate forcing move.');
    } else if (chosenEvaluation.tags.includes('contested')) {
      details.push('The square is contested, so calculate the reply carefully.');
    } else if (chosenEvaluation.tags.includes('quiet') && scoreGap > 80) {
      details.push('It is too quiet for the position, and the bot can seize the initiative.');
    } else if (chosenEvaluation.reasons[1]) {
      details.push(chosenEvaluation.reasons[1]);
    }
  }

  return {
    bestMoveSan: bestEvaluation.move.san,
    hasStrongerMove: scoreGap > 80 && bestEvaluation.move.san !== chosenEvaluation.move.san,
    scoreGap,
    summary: tone,
    detailKeys: details,
    userMoveSan: chosenEvaluation.move.san
  };
}

function getStatusMessage(chess, playerColor, botThinking, content) {
  if (!playerColor) {
return content('Select your side to start the practice game.');  }

  if (chess.isCheckmate()) {
    const winnerColor = chess.turn() === 'w' ? 'b' : 'w';
    return content(winnerColor === playerColor ? 'You win.' : 'Bot wins.');
  }

  if (chess.isStalemate()) {
    return content('Stalemate.');
  }

  if (chess.isDraw()) {
    return content('Draw.');
  }

  if (botThinking) {
    return content('Bot is thinking...');
  }

  if (chess.isCheck()) {
    return content(chess.turn() === playerColor ? 'Your king is in check.' : 'Bot king is in check.');
  }

  return content(chess.turn() === playerColor ? 'Your move.' : 'Bot move.');
}

export default function AcademyPracticePage() {
  const { content } = useI18n();
  const { playClick, playHover, playMove, playSuccess } = useUiSound();
  const [playerColor, setPlayerColor] = useState(null);
  const [currentFen, setCurrentFen] = useState(() => new Chess().fen());
  const [selectedSquare, setSelectedSquare] = useState('');
  const [legalTargets, setLegalTargets] = useState([]);
  const [lastMove, setLastMove] = useState(null);
  const [botThinking, setBotThinking] = useState(false);
  const [moveFeedback, setMoveFeedback] = useState(null);

  const chess = useMemo(() => new Chess(currentFen), [currentFen]);
  const botColor = playerColor === 'w' ? 'b' : playerColor === 'b' ? 'w' : null;
  const statusMessage = useMemo(
    () => getStatusMessage(chess, playerColor, botThinking, content),
    [botThinking, chess, content, playerColor]
  );

  function startBotGame(color) {
    const freshGame = new Chess();
    setPlayerColor(color);
    setCurrentFen(freshGame.fen());
    setSelectedSquare('');
    setLegalTargets([]);
    setLastMove(null);
    setBotThinking(false);
    setMoveFeedback(null);
    playClick();
  }

  function restartGame() {
    if (!playerColor) {
      return;
    }

    startBotGame(playerColor);
  }

  function clearSelection() {
    setSelectedSquare('');
    setLegalTargets([]);
  }

  function handleSquareClick(square) {
    if (!playerColor || botThinking || chess.isGameOver() || chess.turn() !== playerColor) {
      return;
    }

    const piece = chess.get(square);

    if (!selectedSquare) {
      if (!piece || piece.color !== playerColor) {
        return;
      }

      setSelectedSquare(square);
      setLegalTargets(chess.moves({ square, verbose: true }).map((move) => move.to));
      playClick();
      return;
    }

    if (piece && piece.color === playerColor) {
      setSelectedSquare(square);
      setLegalTargets(chess.moves({ square, verbose: true }).map((move) => move.to));
      playClick();
      return;
    }

    const next = new Chess(currentFen);
    const move = next.move({ from: selectedSquare, to: square, promotion: 'q' });

    if (!move) {
      return;
    }

    const feedback = analyzePlayerMove(chess, move);

    setCurrentFen(next.fen());
    setLastMove(move);
    setMoveFeedback(feedback);
    clearSelection();
    playMove();

    if (next.isGameOver()) {
      playSuccess();
    }
  }

  useEffect(() => {
    if (!playerColor || !botColor) {
      return;
    }

    const liveGame = new Chess(currentFen);

    if (liveGame.isGameOver() || liveGame.turn() !== botColor) {
      return;
    }

    setBotThinking(true);

    const timeoutId = window.setTimeout(() => {
      const botGame = new Chess(liveGame.fen());
      const botMove = chooseBotMove(botGame);

      if (!botMove) {
        setBotThinking(false);
        return;
      }

      const move = botGame.move({ from: botMove.from, to: botMove.to, promotion: botMove.promotion || 'q' });
      setCurrentFen(botGame.fen());
      setLastMove(move);
      clearSelection();
      setBotThinking(false);
      playMove();

      if (botGame.isGameOver()) {
        playSuccess();
      }
    }, 120);

    return () => {
      window.clearTimeout(timeoutId);
    };
  }, [botColor, currentFen, playMove, playSuccess, playerColor]);

  return (
    <AcademyShell
      kicker={content('Practice Mode')}
      meta={[
        content('Choose your color'),
        content(playerColor ? (playerColor === 'w' ? 'You are playing as White.' : 'You are playing as Black.') : 'Training bot')
      ]}
      shellClassName="page-shell-game"
      subtitle={content('Play a full game against a training bot. Choose your color and start immediately.')}
      title={content('Bot Practice')}
    >
      <div className="grid gap-5 xl:grid-cols-[minmax(18rem,0.75fr)_minmax(0,2fr)_minmax(18rem,0.75fr)]">
        <aside className="hidden xl:block space-y-4">
          <section className="premium-panel p-5">
            <p className="premium-kicker">{content('Game status')}</p>
            <p className="mt-4 text-sm leading-7 text-slate-300">{statusMessage}</p>
          </section>
        </aside>

        <section className="premium-panel p-4 sm:p-5 flex items-center justify-center">
          {playerColor ? (
            <div className="w-full max-w-[min(90vw,680px)]">
              <ChessBoard
                ariaLabel={content('Bot practice board')}
                canInteract={!botThinking && !chess.isGameOver() && chess.turn() === playerColor}
                fen={currentFen}
                highlightSquares={[]}
                lastMove={lastMove}
                legalTargets={legalTargets}
                onSquareClick={handleSquareClick}
                orientation={playerColor}
                playerColor={playerColor}
                selectedSquare={selectedSquare}
                squareDescriptions={{}}
              />
            </div>
          ) : (
            <div className="flex min-h-[30rem] items-center justify-center rounded-[1.6rem] border border-white/10 bg-white/5 px-6 py-8 text-center">
              <div className="max-w-xl">
                <h2 className="text-2xl font-semibold text-white sm:text-3xl">{content('Choose a side')}</h2>
                <p className="mt-4 text-sm leading-7 text-slate-300 sm:text-base">
                  {content('Pick a side to begin your practice game.')}
                </p>
                <div className="mt-6 flex flex-wrap justify-center gap-3">
                  <button className="premium-button" onClick={() => startBotGame('w')} onMouseEnter={playHover} type="button">
                    {content('Play as White')}
                  </button>
                  <button className="premium-button-secondary" onClick={() => startBotGame('b')} onMouseEnter={playHover} type="button">
                    {content('Play as Black')}
                  </button>
                </div>
              </div>
            </div>
          )}
        </section>

        <aside className="space-y-4">
          {/* Mobile status shown here on small screens */}
          <section className="premium-panel p-5 xl:hidden">
            <p className="premium-kicker">{content('Game status')}</p>
            <p className="mt-4 text-sm leading-7 text-slate-300">{statusMessage}</p>
          </section>

          <section className="premium-panel p-5">
            <p className="premium-kicker">{content('Choose your color')}</p>
            <div className="mt-4 grid gap-3">
              <button
                className={playerColor === 'w' ? 'premium-button' : 'premium-button-secondary'}
                onClick={() => startBotGame('w')}
                onMouseEnter={playHover}
                type="button"
              >
                {content('Play as White')}
              </button>
              <button
                className={playerColor === 'b' ? 'premium-button' : 'premium-button-secondary'}
                onClick={() => startBotGame('b')}
                onMouseEnter={playHover}
                type="button"
              >
                {content('Play as Black')}
              </button>
            </div>
          </section>

          <section className="premium-panel p-5">
            <p className="premium-kicker">{content('Move coach')}</p>
            {moveFeedback ? (
              <>
                <div className="mt-4 flex items-center justify-between gap-3">
                  <p className="text-base font-semibold text-white">{content(moveFeedback.summary)}</p>
                  <span className="rounded-full border border-white/10 bg-white/5 px-3 py-1 text-xs uppercase tracking-[0.2em] text-slate-300">
                    {moveFeedback.userMoveSan}
                  </span>
                </div>
                <div className="mt-4 space-y-3 text-sm leading-7 text-slate-300">
                  {moveFeedback.detailKeys.map((detailKey) => (
                    <p key={detailKey}>{content(detailKey)}</p>
                  ))}
                </div>
                {moveFeedback.scoreGap > 80 ? (
                  <p className="mt-4 rounded-[1.2rem] border border-white/10 bg-white/5 px-4 py-3 text-sm text-slate-200">
                    {content('Best practical move')}: {moveFeedback.bestMoveSan}
                  </p>
                ) : null}
              </>
            ) : (
              <p className="mt-4 text-sm leading-7 text-slate-300">
                {content('Make a move and this panel will explain whether it was strong or loose.')}
              </p>
            )}
          </section>
        </aside>
      </div>
    </AcademyShell>
  );
}