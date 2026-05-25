import { Chess } from 'chess.js';
import React, { useMemo } from 'react';
import { Dimensions, Pressable, StyleSheet, Text, View } from 'react-native';
import Svg, { Defs, Line, Marker, Path } from 'react-native-svg';
import { arrowColors, colors, highlightTones, radii, shadows } from '../constants/theme.js';

const FILES = ['a', 'b', 'c', 'd', 'e', 'f', 'g', 'h'];
const BOARD_OUTER_PADDING = 10;
const BOARD_INNER_BORDER_WIDTH = 1;
const BOARD_GRID_BORDER_WIDTH = 1;
const PIECE_SYMBOLS = {
  p: '♟',
  r: '♜',
  n: '♞',
  b: '♝',
  q: '♛',
  k: '♚',
};
const PIECE_NAMES = {
  p: 'pawn',
  r: 'rook',
  n: 'knight',
  b: 'bishop',
  q: 'queen',
  k: 'king',
};

function createPieceMap(fen) {
  const chess = new Chess(fen);
  const map = new Map();

  chess.board().forEach((rank, rankIndex) => {
    rank.forEach((piece, fileIndex) => {
      if (!piece) {
        return;
      }

      map.set(`${FILES[fileIndex]}${8 - rankIndex}`, piece);
    });
  });

  return map;
}

function findCheckedKingSquare(fen) {
  const chess = new Chess(fen);

  if (!chess.isCheck()) {
    return null;
  }

  const turn = chess.turn();
  let kingSquare = null;

  chess.board().forEach((rank, rankIndex) => {
    rank.forEach((piece, fileIndex) => {
      if (piece?.type === 'k' && piece.color === turn) {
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

function getDisplayCoordinates(square, orientation) {
  const fileIndex = FILES.indexOf(square[0]);
  const rankIndex = Number(square[1]) - 1;

  if (orientation === 'b') {
    return { column: 7 - fileIndex, row: rankIndex };
  }

  return { column: fileIndex, row: 7 - rankIndex };
}

function normalizeSquareMarker(marker) {
  if (typeof marker === 'string') {
    return { square: marker, tone: 'focus' };
  }

  if (!marker?.square) {
    return null;
  }

  return {
    square: marker.square,
    tone: marker.tone || 'focus',
  };
}

function normalizeArrow(arrow) {
  if (!arrow?.from || !arrow?.to) {
    return null;
  }

  return {
    from: arrow.from,
    to: arrow.to,
    tone: arrow.tone || 'gold',
  };
}

function getArrowGeometry(arrow, orientation) {
  const from = getDisplayCoordinates(arrow.from, orientation);
  const to = getDisplayCoordinates(arrow.to, orientation);

  return {
    ...arrow,
    x1: from.column * 100 + 50,
    y1: from.row * 100 + 50,
    x2: to.column * 100 + 50,
    y2: to.row * 100 + 50,
  };
}

function getSquareA11yLabel({ square, piece, isSelected, isTarget, isChecked, description, content }) {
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

function getSquareSize() {
  const { width } = Dimensions.get('window');
  return Math.max(280, Math.min(width - 32, 392));
}

export function collectCapturedPieces(fen) {
  const chess = new Chess(fen);
  const counts = {
    w: { p: 8, r: 2, n: 2, b: 2, q: 1, k: 1 },
    b: { p: 8, r: 2, n: 2, b: 2, q: 1, k: 1 },
  };

  chess.board().forEach((rank) => {
    rank.forEach((piece) => {
      if (piece) {
        counts[piece.color][piece.type] -= 1;
      }
    });
  });

  const capturedByWhite = [];
  const capturedByBlack = [];

  Object.entries(counts.b).forEach(([type, missing]) => {
    for (let index = 0; index < missing; index += 1) {
      capturedByWhite.push({ color: 'b', type });
    }
  });

  Object.entries(counts.w).forEach(([type, missing]) => {
    for (let index = 0; index < missing; index += 1) {
      capturedByBlack.push({ color: 'w', type });
    }
  });

  return { capturedByWhite, capturedByBlack };
}

export default function ChessBoard({
  fen,
  orientation = 'w',
  selectedSquare = '',
  legalTargets = [],
  onSquarePress = () => {},
  lastMove = null,
  canInteract = true,
  highlightSquares = [],
  arrows = [],
  squareDescriptions = {},
  ariaLabel = 'Chess board',
  content = (value) => value,
}) {
  const safeFen = fen || '8/8/8/8/8/8/8/8 w - - 0 1';
  const boardSize = getSquareSize();
  const playableBoardSize = boardSize - (BOARD_OUTER_PADDING * 2) - (BOARD_INNER_BORDER_WIDTH * 2) - (BOARD_GRID_BORDER_WIDTH * 2);
  const squareSize = Math.floor(playableBoardSize / 8);
  const gridSize = squareSize * 8;
  const pieces = useMemo(() => createPieceMap(safeFen), [safeFen]);
  const checkedKingSquare = useMemo(() => findCheckedKingSquare(safeFen), [safeFen]);
  const displaySquares = useMemo(() => getDisplaySquares(orientation), [orientation]);
  const displayRows = useMemo(
    () => Array.from({ length: 8 }, (_, rowIndex) => displaySquares.slice(rowIndex * 8, rowIndex * 8 + 8)),
    [displaySquares]
  );
  const highlightMap = useMemo(() => {
    return highlightSquares
      .map(normalizeSquareMarker)
      .filter(Boolean)
      .reduce((map, item) => {
        map.set(item.square, item);
        return map;
      }, new Map());
  }, [highlightSquares]);
  const lastMoveSquares = useMemo(() => new Set(lastMove?.from && lastMove?.to ? [lastMove.from, lastMove.to] : []), [lastMove]);
  const arrowGeometry = useMemo(
    () => arrows.map(normalizeArrow).filter(Boolean).map((arrow) => getArrowGeometry(arrow, orientation)),
    [arrows, orientation]
  );

  return (
    <View accessibilityLabel={ariaLabel} style={[styles.boardWrap, { width: boardSize }]}>
      <View style={[styles.boardOuter, { width: boardSize, height: boardSize }]}> 
        <View style={styles.boardInner}>
          <View style={[styles.boardSurface, { width: gridSize, height: gridSize }]}> 
            <Svg pointerEvents="none" style={StyleSheet.absoluteFill} viewBox="0 0 800 800">
              <Defs>
                <Marker id="arrowHead" markerHeight="9" markerWidth="9" orient="auto" refX="6" refY="3">
                  <Path d="M0,0 L0,6 L6,3 z" fill={arrowColors.gold} />
                </Marker>
              </Defs>
              {arrowGeometry.map((arrow, index) => (
                <Line
                  key={`${arrow.from}-${arrow.to}-${index}`}
                  markerEnd="url(#arrowHead)"
                  opacity={0.88}
                  stroke={arrowColors[arrow.tone] || arrowColors.gold}
                  strokeLinecap="round"
                  strokeWidth={16}
                  x1={arrow.x1}
                  x2={arrow.x2}
                  y1={arrow.y1}
                  y2={arrow.y2}
                />
              ))}
            </Svg>
            <View style={[styles.boardGrid, { width: gridSize, height: gridSize }]}> 
              {displayRows.map((rowSquares, row) => (
                <View key={`row-${row}`} style={styles.boardRow}>
                {rowSquares.map((square, column) => {
                  const piece = pieces.get(square);
                  const isLight = (row + column) % 2 === 0;
                  const isTarget = legalTargets.includes(square);
                  const isSelected = selectedSquare === square;
                  const isChecked = checkedKingSquare === square;
                  const lastMoveActive = lastMoveSquares.has(square);
                  const marker = highlightMap.get(square);
                  const tone = marker ? highlightTones[marker.tone] || highlightTones.focus : null;
                  const squareStyle = [
                    styles.square,
                    { width: squareSize, height: squareSize },
                    isLight ? styles.lightSquare : styles.darkSquare,
                    lastMoveActive ? styles.lastMoveSquare : null,
                    isChecked ? styles.checkedSquare : null,
                  ];
                  const pieceFontSize = squareSize * 0.64;

                  return (
                    <Pressable
                      accessibilityLabel={getSquareA11yLabel({
                        square,
                        piece,
                        isSelected,
                        isTarget,
                        isChecked,
                        description: squareDescriptions[square],
                        content,
                      })}
                      accessibilityRole="button"
                      disabled={!canInteract}
                      key={square}
                      onPress={() => onSquarePress(square)}
                      style={({ pressed }) => [squareStyle, pressed && canInteract ? styles.squarePressed : null]}
                    >
                      {tone ? (
                        <View
                          style={[
                            styles.marker,
                            {
                              backgroundColor: tone.background,
                              borderColor: tone.border,
                            },
                          ]}
                        />
                      ) : null}
                      {isSelected ? <View style={styles.selectedRing} /> : null}
                      {isTarget ? <View style={piece ? styles.captureHint : styles.moveHint} /> : null}
                      {row === 7 ? <Text style={[styles.coordinate, styles.fileCoordinate]}>{square[0]}</Text> : null}
                      {column === 0 ? <Text style={[styles.coordinate, styles.rankCoordinate]}>{square[1]}</Text> : null}
                      {piece ? (
                        <Text
                          style={[
                            styles.piece,
                            piece.color === 'w' ? styles.whitePiece : styles.blackPiece,
                            { fontSize: pieceFontSize },
                          ]}
                        >
                          {PIECE_SYMBOLS[piece.type]}
                        </Text>
                      ) : null}
                    </Pressable>
                  );
                })}
                </View>
              ))}
            </View>
          </View>
        </View>
      </View>
    </View>
  );
}

export function PieceGlyph({ piece, size = 22 }) {
  if (!piece) {
    return null;
  }

  return (
    <Text style={[styles.piece, piece.color === 'w' ? styles.whitePiece : styles.blackPiece, { fontSize: size }]}> 
      {PIECE_SYMBOLS[piece.type]}
    </Text>
  );
}

const styles = StyleSheet.create({
  boardWrap: {
    alignSelf: 'center',
    ...shadows.glow,
  },
  boardOuter: {
    padding: BOARD_OUTER_PADDING,
    borderRadius: radii.lg,
    borderWidth: 1,
    borderColor: colors.boardOuterBorder,
    backgroundColor: colors.boardOuterBottom,
  },
  boardInner: {
    flex: 1,
    borderRadius: 22,
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: colors.boardInnerBorder,
    backgroundColor: colors.boardInnerBottom,
    alignItems: 'center',
    justifyContent: 'center',
  },
  boardSurface: {
    position: 'relative',
  },
  boardGrid: {
    borderWidth: BOARD_GRID_BORDER_WIDTH,
    borderColor: colors.boardGridBorder,
    overflow: 'hidden',
  },
  boardRow: {
    flexDirection: 'row',
  },
  square: {
    alignItems: 'center',
    justifyContent: 'center',
    position: 'relative',
    overflow: 'hidden',
  },
  lightSquare: {
    backgroundColor: colors.boardLight,
  },
  darkSquare: {
    backgroundColor: colors.boardDark,
  },
  lastMoveSquare: {
    backgroundColor: 'rgba(242,211,152,0.42)',
  },
  checkedSquare: {
    backgroundColor: 'rgba(255,122,122,0.38)',
  },
  selectedRing: {
    position: 'absolute',
    inset: 6,
    borderRadius: 16,
    borderWidth: 2,
    borderColor: 'rgba(255,255,255,0.82)',
  },
  moveHint: {
    position: 'absolute',
    width: 16,
    height: 16,
    borderRadius: 999,
    backgroundColor: 'rgba(8,12,18,0.26)',
  },
  captureHint: {
    position: 'absolute',
    inset: 5,
    borderRadius: 999,
    borderWidth: 3,
    borderColor: 'rgba(8,12,18,0.34)',
  },
  marker: {
    position: 'absolute',
    inset: 6,
    borderRadius: 16,
    borderWidth: 2,
  },
  coordinate: {
    position: 'absolute',
    color: 'rgba(8,12,18,0.52)',
    fontSize: 10,
    fontWeight: '700',
  },
  fileCoordinate: {
    right: 6,
    bottom: 3,
  },
  rankCoordinate: {
    left: 6,
    top: 4,
  },
  piece: {
    includeFontPadding: false,
  },
  whitePiece: {
    color: colors.boardWhitePiece,
    textShadowColor: 'rgba(30, 20, 16, 0.35)',
    textShadowRadius: 10,
    textShadowOffset: { width: 0, height: 2 },
  },
  blackPiece: {
    color: colors.boardBlackPiece,
    textShadowColor: 'rgba(255,255,255,0.1)',
    textShadowRadius: 6,
    textShadowOffset: { width: 0, height: 1 },
  },
  squarePressed: {
    opacity: 0.82,
  },
});
