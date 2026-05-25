import { Chess } from 'chess.js';
import { useId, useMemo, useRef } from 'react';
import { useI18n } from '../context/I18nContext.jsx';

const FILES = ['a', 'b', 'c', 'd', 'e', 'f', 'g', 'h'];
const PIECE_SYMBOLS = {
  p: '♟',
  r: '♜',
  n: '♞',
  b: '♝',
  q: '♛',
  k: '♚'
};
const PIECE_NAMES = {
  p: 'pawn',
  r: 'rook',
  n: 'knight',
  b: 'bishop',
  q: 'queen',
  k: 'king'
};
const HIGHLIGHT_STYLES = {
  focus: {
    background: 'rgba(245, 158, 11, 0.2)',
    border: 'rgba(245, 158, 11, 0.9)',
    glow: '0 0 0 10px rgba(245, 158, 11, 0.14)'
  },
  hint: {
    background: 'rgba(242, 211, 152, 0.18)',
    border: 'rgba(242, 211, 152, 0.9)',
    glow: '0 0 0 10px rgba(242, 211, 152, 0.14)'
  },
  success: {
    background: 'rgba(57, 195, 138, 0.18)',
    border: 'rgba(57, 195, 138, 0.88)',
    glow: '0 0 0 10px rgba(57, 195, 138, 0.14)'
  },
  danger: {
    background: 'rgba(255, 122, 122, 0.18)',
    border: 'rgba(255, 122, 122, 0.88)',
    glow: '0 0 0 10px rgba(255, 122, 122, 0.14)'
  },
  info: {
    background: 'rgba(130, 164, 214, 0.2)',
    border: 'rgba(130, 164, 214, 0.88)',
    glow: '0 0 0 10px rgba(130, 164, 214, 0.14)'
  }
};
const ARROW_COLORS = {
  gold: '#f2d398',
  ember: '#c96b2c',
  sky: '#82a4d6',
  emerald: '#39c38a',
  rose: '#ff7a7a'
};

function createPieceMap(fen) {
  const chess = new Chess(fen);
  const map = new Map();

  chess.board().forEach((rank, rankIndex) => {
    rank.forEach((piece, fileIndex) => {
      if (!piece) {
        return;
      }

      const square = `${FILES[fileIndex]}${8 - rankIndex}`;
      map.set(square, piece);
    });
  });

  return map;
}

function findCheckedKingSquare(fen) {
  const chess = new Chess(fen);

  if (!chess.isCheck()) {
    return null;
  }

  const kingColor = chess.turn();
  let kingSquare = null;

  chess.board().forEach((rank, rankIndex) => {
    rank.forEach((piece, fileIndex) => {
      if (piece?.type === 'k' && piece.color === kingColor) {
        kingSquare = `${FILES[fileIndex]}${8 - rankIndex}`;
      }
    });
  });

  return kingSquare;
}

function getDisplaySquares(orientation) {
  const ranks = orientation === 'b' ? [1, 2, 3, 4, 5, 6, 7, 8] : [8, 7, 6, 5, 4, 3, 2, 1];
  const files = orientation === 'b' ? [...FILES].reverse() : FILES;

  return ranks.flatMap((rank) => files.map((file) => `${file}${rank}`));
}

function getPieceSymbol(piece) {
  if (!piece) {
    return '';
  }

  return PIECE_SYMBOLS[piece.type] || '';
}

function getPieceStyle(piece, playerColor) {
  const isWhitePiece = piece.color === 'w';

  return {
    fontSize: 'clamp(2rem, 4.8vw, 3.8rem)',
    color: isWhitePiece ? '#f3ead8' : '#2a2320',
    WebkitTextStroke: isWhitePiece ? '0.8px rgba(53,41,31,0.7)' : '0.6px rgba(19,15,13,0.24)',
    textShadow: isWhitePiece
      ? '0 1px 0 rgba(255,255,255,0.42), 0 4px 10px rgba(0,0,0,0.26)'
      : '0 1px 0 rgba(255,255,255,0.14), 0 4px 10px rgba(0,0,0,0.28)',
    transform: playerColor === piece.color ? 'translateY(-1px)' : 'none'
  };
}

function normalizeSquareMarker(marker) {
  if (typeof marker === 'string') {
    return { square: marker, tone: 'focus', label: '', pulse: false };
  }

  if (!marker?.square) {
    return null;
  }

  return {
    square: marker.square,
    tone: marker.tone || 'focus',
    label: marker.label || '',
    pulse: Boolean(marker.pulse)
  };
}

function normalizeArrow(arrow) {
  if (!arrow?.from || !arrow?.to) {
    return null;
  }

  return {
    from: arrow.from,
    to: arrow.to,
    tone: arrow.tone || 'gold'
  };
}

function getDisplayCoordinates(square, orientation) {
  const fileIndex = FILES.indexOf(square[0]);
  const rankIndex = Number(square[1]) - 1;

  if (orientation === 'b') {
    return {
      column: 7 - fileIndex,
      row: rankIndex
    };
  }

  return {
    column: fileIndex,
    row: 7 - rankIndex
  };
}

function getSquareFromDisplayCoordinates(row, column, orientation) {
  const file = orientation === 'b' ? FILES[7 - column] : FILES[column];
  const rank = orientation === 'b' ? row + 1 : 8 - row;

  return `${file}${rank}`;
}

function getArrowGeometry(arrow, orientation) {
  const from = getDisplayCoordinates(arrow.from, orientation);
  const to = getDisplayCoordinates(arrow.to, orientation);

  return {
    ...arrow,
    x1: from.column * 100 + 50,
    y1: from.row * 100 + 50,
    x2: to.column * 100 + 50,
    y2: to.row * 100 + 50
  };
}

function getSquareAriaLabel({ square, piece, isSelected, isTarget, isChecked, description, content }) {
  const parts = [square];

  if (piece) {
    parts.push(`${content(piece.color === 'w' ? 'white' : 'black')} ${content(PIECE_NAMES[piece.type])}`);
  } else {
    parts.push(content('empty square'));
  }

  if (isSelected) {
    parts.push(content('selected'));
  }

  if (isTarget) {
    parts.push(content('legal move target'));
  }

  if (isChecked) {
    parts.push(content('king in check'));
  }

  if (description) {
    parts.push(description);
  }

  return parts.join(', ');
}

export default function ChessBoard({
  fen,
  orientation = 'w',
  selectedSquare = '',
  legalTargets = [],
  onSquareClick = () => {},
  lastMove,
  playerColor = 'w',
  canInteract = true,
  highlightSquares = [],
  arrows = [],
  squareDescriptions = {},
  ariaLabel = 'Chess board'
}) {
  const { content } = useI18n();
  const safeFen = fen || '8/8/8/8/8/8/8/8 w - - 0 1';
  const boardId = useId();
  const squareRefs = useRef(new Map());
  const pieces = useMemo(() => createPieceMap(safeFen), [safeFen]);
  const checkedKingSquare = useMemo(() => findCheckedKingSquare(safeFen), [safeFen]);
  const displaySquares = useMemo(() => getDisplaySquares(orientation), [orientation]);
  const highlightMap = useMemo(() => {
    return highlightSquares
      .map(normalizeSquareMarker)
      .filter(Boolean)
      .reduce((map, marker) => {
        map.set(marker.square, marker);
        return map;
      }, new Map());
  }, [highlightSquares]);
  const normalizedArrows = useMemo(() => {
    return arrows.map(normalizeArrow).filter(Boolean).map((arrow) => getArrowGeometry(arrow, orientation));
  }, [arrows, orientation]);
  const arrowTones = useMemo(() => Array.from(new Set(normalizedArrows.map((arrow) => arrow.tone))), [normalizedArrows]);
  const lastMoveSquares = useMemo(() => {
    if (!lastMove?.from || !lastMove?.to) {
      return new Set();
    }

    return new Set([lastMove.from, lastMove.to]);
  }, [lastMove]);

  function focusSquare(square) {
    squareRefs.current.get(square)?.focus();
  }

  function handleSquareKeyDown(event, square) {
    if (!canInteract) {
      return;
    }

    const current = getDisplayCoordinates(square, orientation);
    let nextRow = current.row;
    let nextColumn = current.column;

    if (event.key === 'ArrowUp') {
      nextRow -= 1;
    } else if (event.key === 'ArrowDown') {
      nextRow += 1;
    } else if (event.key === 'ArrowLeft') {
      nextColumn -= 1;
    } else if (event.key === 'ArrowRight') {
      nextColumn += 1;
    } else {
      return;
    }

    if (nextRow < 0 || nextRow > 7 || nextColumn < 0 || nextColumn > 7) {
      return;
    }

    event.preventDefault();
    focusSquare(getSquareFromDisplayCoordinates(nextRow, nextColumn, orientation));
  }

  return (
    <div className="relative isolate z-10 mx-auto aspect-square w-full max-w-none rounded-[2rem] border border-[#4a2314]/80 bg-[linear-gradient(180deg,#522213_0%,#34120b_100%)] p-4 shadow-[0_28px_70px_rgba(0,0,0,0.42)] sm:p-5">
      <div className="relative h-full w-full rounded-[1.6rem] border border-[#845230]/70 bg-[linear-gradient(180deg,#6b351f_0%,#512414_100%)] p-3 shadow-[inset_0_1px_0_rgba(255,237,211,0.18)] sm:p-4">
        <div
          aria-label={content(ariaLabel)}
          className="relative z-[1] grid h-full w-full grid-cols-8 overflow-hidden rounded-[1rem] border border-[#7b482b]/70"
          role="grid"
          style={{
            backgroundImage:
              'linear-gradient(135deg, rgba(255,255,255,0.04), transparent 42%), radial-gradient(circle at top, rgba(255,255,255,0.06), transparent 26%)'
          }}
        >
          {normalizedArrows.length ? (
            <svg
              aria-hidden="true"
              className="pointer-events-none absolute inset-0 z-[1] h-full w-full"
              viewBox="0 0 800 800"
            >
              <defs>
                {arrowTones.map((tone) => (
                  <marker
                    key={tone}
                    id={`${boardId}-${tone}`}
                    markerHeight="10"
                    markerWidth="10"
                    orient="auto-start-reverse"
                    refX="8"
                    refY="5"
                    viewBox="0 0 10 10"
                  >
                    <path d="M 0 0 L 10 5 L 0 10 z" fill={ARROW_COLORS[tone] || ARROW_COLORS.gold} />
                  </marker>
                ))}
              </defs>

              {normalizedArrows.map((arrow) => {
                const stroke = ARROW_COLORS[arrow.tone] || ARROW_COLORS.gold;

                return (
                  <g key={`${arrow.from}-${arrow.to}-${arrow.tone}`}>
                    <line
                      markerEnd={`url(#${boardId}-${arrow.tone})`}
                      stroke={stroke}
                      strokeLinecap="round"
                      strokeOpacity="0.84"
                      strokeWidth="14"
                      x1={arrow.x1}
                      x2={arrow.x2}
                      y1={arrow.y1}
                      y2={arrow.y2}
                    />
                    <circle cx={arrow.x1} cy={arrow.y1} fill={stroke} fillOpacity="0.24" r="20" />
                  </g>
                );
              })}
            </svg>
          ) : null}

          {displaySquares.map((square, index) => {
            const fileIndex = FILES.indexOf(square[0]);
            const rankIndex = Number(square[1]) - 1;
            const isDark = (fileIndex + rankIndex) % 2 === 1;
            const piece = pieces.get(square);
            const isSelected = selectedSquare === square;
            const isTarget = legalTargets.includes(square);
            const isChecked = checkedKingSquare === square;
            const wasLastMove = lastMoveSquares.has(square);
            const marker = highlightMap.get(square);
            const markerStyle = marker ? HIGHLIGHT_STYLES[marker.tone] || HIGHLIGHT_STYLES.focus : null;

            return (
              <button
                aria-label={getSquareAriaLabel({
                  square,
                  piece,
                  isSelected,
                  isTarget,
                  isChecked,
                  description: content(squareDescriptions[square]),
                  content
                })}
                aria-pressed={isSelected}
                aria-disabled={!canInteract}
                key={square}
                className="group relative flex aspect-square items-center justify-center overflow-hidden"
                onClick={() => {
                  if (!canInteract) {
                    return;
                  }

                  onSquareClick(square);
                }}
                onKeyDown={(event) => handleSquareKeyDown(event, square)}
                ref={(node) => {
                  if (node) {
                    squareRefs.current.set(square, node);
                    return;
                  }

                  squareRefs.current.delete(square);
                }}
                role="gridcell"
                tabIndex={canInteract ? 0 : -1}
                type="button"
                style={{
                  backgroundColor: isDark ? '#a56738' : '#d8b07a',
                  backgroundImage: isDark
                    ? 'linear-gradient(135deg, rgba(255,255,255,0.04), rgba(255,255,255,0.015) 45%, rgba(64,28,14,0.1) 100%)'
                    : 'linear-gradient(135deg, rgba(255,255,255,0.1), rgba(255,255,255,0.025) 45%, rgba(130,87,45,0.08) 100%)',
                  cursor: canInteract ? 'pointer' : 'default'
                }}
              >
                {wasLastMove ? (
                  <span className="pointer-events-none absolute inset-0 bg-[rgba(249,218,124,0.22)]" />
                ) : null}
                {markerStyle ? (
                  <span
                    className={`pointer-events-none absolute inset-[8%] rounded-[0.5rem] border ${marker?.pulse ? 'animate-pulse' : ''}`}
                    style={{
                      background: markerStyle.background,
                      borderColor: markerStyle.border,
                      boxShadow: markerStyle.glow
                    }}
                  />
                ) : null}
                {isSelected ? (
                  <span className="pointer-events-none absolute inset-[6%] rounded-[0.4rem] border-2 border-amber-500 bg-[rgba(245,158,11,0.14)]" />
                ) : null}
                {isChecked ? (
                  <span className="pointer-events-none absolute inset-[10%] rounded-[0.45rem] border border-rose-500/70 bg-[rgba(244,63,94,0.14)]" />
                ) : null}
                {isTarget ? (
                  <span className="pointer-events-none absolute h-4 w-4 rounded-full bg-emerald-600/60 shadow-[0_0_0_6px_rgba(22,163,74,0.12)]" />
                ) : null}

                {piece ? (
                  <span
                    className="pointer-events-none relative z-10 select-none font-serif leading-none"
                    style={getPieceStyle(piece, playerColor)}
                  >
                    {getPieceSymbol(piece)}
                  </span>
                ) : null}
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
}