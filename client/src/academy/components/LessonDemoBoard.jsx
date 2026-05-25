import { Chess } from 'chess.js';
import { useEffect, useMemo, useState } from 'react';
import ChessBoard from '../../components/ChessBoard.jsx';
import { useI18n } from '../../context/I18nContext.jsx';

function parseMoveCode(code) {
  return {
    from: code.slice(0, 2),
    to: code.slice(2, 4),
    promotion: code.length > 4 ? code[4] : 'q'
  };
}

export default function LessonDemoBoard({
  fen,
  orientation = 'w',
  demoMoves = [],
  highlightedSquares = [],
  arrows = [],
  squareDescriptions = {},
  caption = ''
}) {
  const { content } = useI18n();
  const [currentFen, setCurrentFen] = useState(fen);
  const [lastMove, setLastMove] = useState(null);

  const moveSignature = useMemo(() => demoMoves.join('|'), [demoMoves]);

  useEffect(() => {
    setCurrentFen(fen);
    setLastMove(null);

    if (!demoMoves.length) {
      return undefined;
    }

    let intervalId = null;
    let timeouts = [];

    function clearTimers() {
      timeouts.forEach((timeoutId) => window.clearTimeout(timeoutId));
      timeouts = [];
      if (intervalId) {
        window.clearInterval(intervalId);
      }
    }

    function runSequence() {
      const chess = new Chess(fen);
      setCurrentFen(fen);
      setLastMove(null);

      demoMoves.forEach((code, index) => {
        const timeoutId = window.setTimeout(() => {
          const move = chess.move(parseMoveCode(code));

          if (!move) {
            return;
          }

          setCurrentFen(chess.fen());
          setLastMove(move);
        }, 850 * (index + 1));

        timeouts.push(timeoutId);
      });
    }

    runSequence();
    intervalId = window.setInterval(runSequence, Math.max(3200, 900 * (demoMoves.length + 2)));

    return clearTimers;
  }, [fen, moveSignature, demoMoves]);

  return (
    <div>
      <ChessBoard
        ariaLabel={content('Lesson demonstration board')}
        arrows={arrows}
        canInteract={false}
        fen={currentFen}
        highlightSquares={highlightedSquares}
        lastMove={lastMove}
        legalTargets={[]}
        onSquareClick={() => {}}
        orientation={orientation}
        playerColor={orientation}
        selectedSquare=""
        squareDescriptions={squareDescriptions}
      />

      {caption ? <p className="mt-4 text-sm leading-7 text-slate-300">{content(caption)}</p> : null}
    </div>
  );
}