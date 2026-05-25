const FILES = 'abcdefgh';

function buildFen(pieces, options = {}) {
  const { turn = 'w', castling = '-', enPassant = '-', halfmove = 0, fullmove = 1 } = options;
  const rows = [];

  for (let rank = 8; rank >= 1; rank -= 1) {
    let row = '';
    let emptyCount = 0;

    for (let fileIndex = 0; fileIndex < FILES.length; fileIndex += 1) {
      const square = `${FILES[fileIndex]}${rank}`;
      const piece = pieces[square];

      if (!piece) {
        emptyCount += 1;
        continue;
      }

      if (emptyCount) {
        row += String(emptyCount);
        emptyCount = 0;
      }

      row += piece;
    }

    if (emptyCount) {
      row += String(emptyCount);
    }

    rows.push(row);
  }

  return `${rows.join('/')} ${turn} ${castling} ${enPassant} ${halfmove} ${fullmove}`;
}

function fileNumber(file) {
  return FILES.indexOf(file) + 1;
}

function createChallenge({
  id,
  surface,
  category,
  difficulty,
  title,
  description,
  fen,
  orientation = 'w',
  interaction,
  allowedMoves,
  targetSquares,
  hints,
  successMessage,
  illegalReason,
  objective,
  xpReward,
  continuation,
  highlightedSquares
}) {
  return {
    id,
    surface,
    category,
    difficulty,
    title,
    description,
    fen,
    orientation,
    interaction,
    allowedMoves,
    targetSquares,
    hints,
    successMessage,
    illegalReason,
    objective,
    xpReward,
    continuation,
    highlightedSquares
  };
}

const baseChallenges = [
  {
    id: 'mate-one-back-rank',
    surface: 'practice',
    category: 'Mate in 1',
    difficulty: 'Starter',
    title: 'Back-Rank Finish',
    description: 'White to move. End the game immediately.',
    fen: '6k1/5ppp/8/8/8/8/5PPP/4R1K1 w - - 0 1',
    orientation: 'w',
    interaction: 'move',
    allowedMoves: ['e1e8'],
    hints: [
  'Your rook has a clear path along the open e-file.',
  'The black king cannot escape because its own pawns trap it on the back rank.'
],
    successMessage: 'Correct. Re8 is checkmate on the spot.',
    illegalReason: 'Look for the move that ends the game immediately.',
    objective: 'Find mate in 1.',
    xpReward: 90,
    continuation: 'After Re8#, the king is boxed in by its own pawns.'
  },
  {
    id: 'mate-two-lift',
    surface: 'practice',
    category: 'Mate in 2',
    difficulty: 'Learning',
    title: 'Rook Lift Setup',
    description: 'White to move. Play the forcing first move that sets up mate on the next turn.',
    fen: '6k1/5ppp/8/8/8/6Q1/6PP/4R1K1 w - - 0 1',
    orientation: 'w',
    interaction: 'move',
    allowedMoves: ['g3b8'],
    hints: [
      'Find a queen move that checks the king and keeps the rook ready.',
      'The queen can use the long diagonal from g3.'
    ],
    successMessage: 'Good. Qb8+ starts a forcing mating net.',
    illegalReason: 'Search for the checking move that begins the mating pattern.',
    objective: 'Find the first move of a mate-in-2 pattern.',
    xpReward: 100,
    continuation: 'The check cuts off the king and prepares the rook to deliver the final blow.'
  },
  {
    id: 'defend-the-king',
    surface: 'practice',
    category: 'Defend the king',
    difficulty: 'Starter',
    title: 'Step Out of Check',
    description: 'White is in check. Find the safe king move.',
    fen: '7k/8/8/8/8/8/6rK/8 w - - 0 1',
    orientation: 'w',
    interaction: 'move',
    allowedMoves: ['h2h1'],
    hints: [
      'The rook attacks h2 along the second rank.',
      'Move the king to a square the rook no longer controls.'
    ],
    successMessage: 'Exactly. You defended the king before doing anything else.',
    illegalReason: 'Any legal answer to check must make the king safe immediately.',
    objective: 'Defend the king.',
    xpReward: 80,
    continuation: 'Escaping check is often the first tactical test in a game.'
  },
  {
    id: 'promotion-race',
    surface: 'practice',
    category: 'Best move',
    difficulty: 'Starter',
    title: 'Promote First',
    description: 'White to move. Choose the move that creates the biggest threat.',
    fen: '7k/P7/8/8/8/8/8/K7 w - - 0 1',
    orientation: 'w',
    interaction: 'move',
    allowedMoves: ['a7a8q'],
    hints: [
      'Passed pawns become dangerous when they reach the last rank.',
      'Promotion is usually stronger than shuffling the king.'
    ],
    successMessage: 'Correct. Promotion creates an immediate major-piece threat.',
    illegalReason: 'The strongest move is the one that turns the pawn into a new queen.',
    objective: 'Find the best move.',
    xpReward: 80,
    continuation: 'New queens often end games quickly.'
  },
  {
    id: 'opening-develop',
    surface: 'practice',
    category: 'Best move',
    difficulty: 'Learning',
    title: 'Develop with Purpose',
    description: 'After 1.e4, choose the healthy developing move.',
    fen: 'rnbqkbnr/pppppppp/8/8/4P3/8/PPPP1PPP/RNBQKBNR w KQkq - 0 1',
    orientation: 'w',
    interaction: 'move',
    allowedMoves: ['g1f3'],
    hints: [
      'Bring a minor piece toward the center.',
      'Knights usually develop before bishops and queens.'
    ],
    successMessage: 'Good. Nf3 develops, protects e5, and prepares castling.',
    illegalReason: 'Look for a move that improves development and center control.',
    objective: 'Play the best developing move.',
    xpReward: 85,
    continuation: 'Strong openings are usually about time, space, and king safety.'
  },
  {
    id: 'knight-fork',
    surface: 'puzzles',
    category: 'Fork',
    difficulty: 'Learning',
    title: 'Knight Fork',
    description: 'White to move. Fork the king and queen.',
    fen: '2q3k1/8/8/3N4/8/8/8/K7 w - - 0 1',
    orientation: 'w',
    interaction: 'move',
    allowedMoves: ['d5e7'],
    hints: [
      'Knights love squares that attack two valuable targets at once.',
      'From e7, the knight attacks both g8 and c8.'
    ],
    successMessage: 'Exactly. The knight forks the king and queen.',
    illegalReason: 'Find the L-shape move that creates two threats.',
    objective: 'Create a fork.',
    xpReward: 95,
    continuation: 'Forks are one of the knight’s most dangerous tactical weapons.'
  },
  {
    id: 'rook-pin',
    surface: 'puzzles',
    category: 'Pin',
    difficulty: 'Starter',
    title: 'Pinned Piece',
    description: 'White to move. Win the pinned knight.',
    fen: '4k3/4n3/8/8/8/8/8/K3R3 w - - 0 1',
    orientation: 'w',
    interaction: 'move',
    allowedMoves: ['e1e7'],
    hints: [
      'The knight cannot move because the king is behind it.',
      'Use the open e-file with the rook.'
    ],
    successMessage: 'Correct. The pin lets you win material cleanly.',
    illegalReason: 'Convert the pin by attacking straight up the e-file.',
    objective: 'Exploit the pin.',
    xpReward: 90,
    continuation: 'Pinned pieces are often overloaded and easy to win.'
  },
  {
    id: 'bishop-skewer',
    surface: 'puzzles',
    category: 'Skewer',
    difficulty: 'Learning',
    title: 'Bishop Skewer',
    description: 'White to move. Skewer the king and queen on the diagonal.',
    fen: '8/8/8/3q4/4k3/8/8/K6B w - - 0 1',
    orientation: 'w',
    interaction: 'move',
    allowedMoves: ['h1g2'],
    hints: [
      'Move the bishop so it attacks the king first and the queen behind it.',
      'The diagonal g2-f3-e4-d5 is the key line.'
    ],
    successMessage: 'Good. The king must move, and the queen behind it becomes loose.',
    illegalReason: 'Find the bishop move that lines up king first, queen second.',
    objective: 'Create a skewer.',
    xpReward: 100,
    continuation: 'Skewers reverse the pin: the more valuable piece has to move first.'
  },
  {
    id: 'discovered-attack',
    surface: 'puzzles',
    category: 'Discovered attack',
    difficulty: 'Learning',
    title: 'Reveal the Rook',
    description: 'White to move. Move the bishop and uncover an attack on the queen.',
    fen: '7k/4q3/8/8/8/8/4B3/K3R3 w - - 0 1',
    orientation: 'w',
    interaction: 'move',
    allowedMoves: ['e2c4'],
    hints: [
      'The bishop is standing in front of the rook.',
      'Move the bishop off the e-file and the rook will attack the queen on e7.'
    ],
    successMessage: 'Exactly. Moving the bishop revealed the rook’s attack.',
    illegalReason: 'Choose a bishop move that uncovers the rook on the same file.',
    objective: 'Play a discovered attack.',
    xpReward: 105,
    continuation: 'Discovered attacks are powerful because one move creates two ideas at once.'
  }
];

const coordinateTargets = [
  'a2', 'a4', 'a6', 'a8', 'b1', 'b3', 'b5', 'b7', 'c2', 'c4',
  'c6', 'c8', 'd1', 'd3', 'd5', 'd7', 'e2', 'e4', 'e6', 'e8',
  'f1', 'f3', 'f5', 'f7', 'g2', 'g4', 'g6', 'h1', 'h3', 'h5',
  'b8', 'c7', 'd6', 'e5', 'f4', 'g3', 'h2', 'g7', 'f8', 'c1'
];

const coordinateChallenges = coordinateTargets.map((targetSquare, index) => {
  const file = targetSquare[0];
  const rank = targetSquare[1];

  return createChallenge({
    id: `coord-${targetSquare}`,
    surface: 'practice',
    category: 'Coordinates',
    difficulty: index < 14 ? 'Starter' : index < 28 ? 'Learning' : 'Intermediate',
    title: `Board Address ${String(index + 1).padStart(2, '0')}`,
    description: `Click ${targetSquare} and prove that you can translate notation into a real square.`,
    fen: buildFen({ a1: 'K', h8: 'k' }),
    interaction: 'select-square',
    targetSquares: [targetSquare],
    hints: [
      `${file} is file ${fileNumber(file)} from White's left.`,
      `Now match it with rank ${rank} before you click.`
    ],
    successMessage: `Correct. ${targetSquare} is now becoming part of your board vocabulary.`,
    illegalReason: `That is not ${targetSquare}. Separate the file from the rank and try again.`,
    objective: `Find ${targetSquare}.`,
    xpReward: 45 + (index % 5) * 5,
    continuation: 'Fast coordinate recognition makes every later lesson easier.',
    highlightedSquares: [{ square: targetSquare, tone: 'focus', label: targetSquare, pulse: true }]
  });
});

const pawnDoubleStepChallenges = FILES.split('').map((file, index) => {
  const from = `${file}2`;
  const to = `${file}4`;

  return createChallenge({
    id: `pawn-double-${file}`,
    surface: 'practice',
    category: 'Pawn movement',
    difficulty: 'Starter',
    title: `Pawn Double-Step ${file.toUpperCase()}`,
    description: `Use the pawn on ${from} to claim space with a two-square advance.`,
    fen: buildFen({ a1: 'K', h8: 'k', [from]: 'P' }),
    interaction: 'move',
    allowedMoves: [`${from}${to}`],
    hints: [
      'A pawn may move two squares only from its starting square.',
      'The path must be completely clear.'
    ],
    successMessage: `Good. ${from}-${to} is the clean starting double-step.`,
    illegalReason: 'Use the pawn’s opening privilege from its home square.',
    objective: `Play ${from} to ${to}.`,
    xpReward: 60 + (index % 3) * 5,
    continuation: 'Early pawn moves shape space and open lines for your pieces.',
    highlightedSquares: [
      { square: from, tone: 'hint', label: 'Start' },
      { square: to, tone: 'focus', label: 'Goal', pulse: true }
    ]
  });
});

const pawnSingleStepChallenges = FILES.split('').map((file, index) => {
  const from = `${file}3`;
  const to = `${file}4`;

  return createChallenge({
    id: `pawn-step-${file}`,
    surface: 'practice',
    category: 'Pawn movement',
    difficulty: 'Starter',
    title: `Pawn Step ${file.toUpperCase()}`,
    description: `Advance the pawn from ${from} by a single square with control and patience.`,
    fen: buildFen({ a1: 'K', h8: 'k', [from]: 'P' }),
    interaction: 'move',
    allowedMoves: [`${from}${to}`],
    hints: [
      'Once the pawn has moved, it usually advances one square at a time.',
      'Keep the move straight ahead.'
    ],
    successMessage: `Correct. ${from}-${to} is a standard one-step advance.`,
    illegalReason: 'Pawns move forward in a straight line when they are not capturing.',
    objective: `Play ${from} to ${to}.`,
    xpReward: 60 + (index % 3) * 5,
    continuation: 'Single pawn steps are slow, but they often prepare precise plans.',
    highlightedSquares: [
      { square: from, tone: 'hint', label: 'Pawn' },
      { square: to, tone: 'focus', label: 'Advance', pulse: true }
    ]
  });
});

const pawnCaptureLeftConfigs = [
  ['b4', 'a5'], ['c4', 'b5'], ['d4', 'c5'], ['e4', 'd5'],
  ['f4', 'e5'], ['g4', 'f5'], ['h4', 'g5'], ['b5', 'a6']
];

const pawnCaptureRightConfigs = [
  ['a4', 'b5'], ['b4', 'c5'], ['c4', 'd5'], ['d4', 'e5'],
  ['e4', 'f5'], ['f4', 'g5'], ['g4', 'h5'], ['a5', 'b6']
];

const pawnCaptureLeftChallenges = pawnCaptureLeftConfigs.map(([from, to], index) => {
  return createChallenge({
    id: `pawn-capture-left-${index + 1}`,
    surface: 'practice',
    category: 'Pawn captures',
    difficulty: 'Learning',
    title: `Pawn Capture Left ${index + 1}`,
    description: `The pawn on ${from} can win material. Capture on ${to}.`,
    fen: buildFen({ a1: 'K', h8: 'k', [from]: 'P', [to]: 'p' }),
    interaction: 'move',
    allowedMoves: [`${from}${to}`],
    hints: [
      'Pawns capture one square diagonally forward.',
      'Do not move straight ahead when a capture is available on the diagonal.'
    ],
    successMessage: `Correct. ${from}x${to} uses the pawn’s diagonal capture pattern.`,
    illegalReason: 'The right move is a diagonal capture, not a straight pawn push.',
    objective: `Capture on ${to}.`,
    xpReward: 70 + (index % 3) * 5,
    continuation: 'Understanding pawn captures is the start of understanding pawn structure.',
    highlightedSquares: [
      { square: from, tone: 'hint', label: 'Pawn' },
      { square: to, tone: 'danger', label: 'Capture', pulse: true }
    ]
  });
});

const pawnCaptureRightChallenges = pawnCaptureRightConfigs.map(([from, to], index) => {
  return createChallenge({
    id: `pawn-capture-right-${index + 1}`,
    surface: 'practice',
    category: 'Pawn captures',
    difficulty: 'Learning',
    title: `Pawn Capture Right ${index + 1}`,
    description: `Use the pawn on ${from} to capture diagonally on ${to}.`,
    fen: buildFen({ a1: 'K', h8: 'k', [from]: 'P', [to]: 'p' }),
    interaction: 'move',
    allowedMoves: [`${from}${to}`],
    hints: [
      'A pawn attacks differently from the way it advances.',
      'Look one square diagonally forward to the right.'
    ],
    successMessage: `Good. ${from}x${to} shows that you understand the pawn’s attack pattern.`,
    illegalReason: 'This exercise is about diagonal pawn capture, not a forward move.',
    objective: `Capture on ${to}.`,
    xpReward: 70 + (index % 3) * 5,
    continuation: 'Pawns create threats not just by moving, but by controlling diagonals.',
    highlightedSquares: [
      { square: from, tone: 'hint', label: 'Pawn' },
      { square: to, tone: 'danger', label: 'Target', pulse: true }
    ]
  });
});

const pawnPromotionChallenges = FILES.split('').map((file, index) => {
  const from = `${file}7`;
  const targetSquare = `${file}8`;
  const moveCode = `${from}${targetSquare}q`;

  return createChallenge({
    id: `pawn-promotion-${file}`,
    surface: 'practice',
    category: 'Pawn promotion',
    difficulty: 'Intermediate',
    title: `Promotion Push ${file.toUpperCase()}`,
    description: `Guide the pawn from ${from} to promotion and create a new queen.`,
    fen: buildFen({ a1: 'K', h6: 'k', [from]: 'P' }),
    interaction: 'move',
    allowedMoves: [moveCode],
    hints: [
      'A pawn that reaches the last rank must promote.',
      'Promotion is often stronger than any waiting move.'
    ],
    successMessage: `Exactly. ${from}-${targetSquare}=Q turns a pawn into a major piece.`,
    illegalReason: 'Push the pawn to the last rank and complete the promotion.',
    objective: `Promote the pawn from ${from}.`,
    xpReward: 85 + (index % 4) * 5,
    continuation: 'Promotion is one of the reasons passed pawns become so dangerous.',
    highlightedSquares: [
      { square: from, tone: 'hint', label: 'Pawn' },
      { square: targetSquare, tone: 'focus', label: 'Promote', pulse: true }
    ]
  });
});

const pieceRouteConfigs = {
  rook: [
    ['d4', 'd8'], ['d4', 'a4'], ['e3', 'e7'], ['b5', 'g5'], ['c2', 'c7'],
    ['f4', 'f1'], ['g6', 'b6'], ['a3', 'a8'], ['h4', 'h1'], ['c5', 'f5']
  ],
  bishop: [
    ['c1', 'h6'], ['d2', 'a5'], ['e3', 'b6'], ['b2', 'g7'], ['f1', 'a6'],
    ['c4', 'f7'], ['g2', 'd5'], ['h3', 'e6'], ['a2', 'd5'], ['d5', 'g8']
  ],
  queen: [
    ['d4', 'h8'], ['d4', 'd8'], ['d4', 'a4'], ['e3', 'b6'], ['c5', 'h5'],
    ['f2', 'f7'], ['b3', 'g8'], ['g4', 'c8'], ['a5', 'e1'], ['h4', 'd4']
  ],
  knight: [
    ['d4', 'f5'], ['d4', 'e6'], ['e4', 'c5'], ['e4', 'f6'], ['c3', 'd5'],
    ['f3', 'h4'], ['b4', 'c6'], ['g5', 'e6'], ['c6', 'b8'], ['e5', 'd7']
  ]
};

const pieceSettings = {
  rook: { piece: 'R', category: 'Rook routes', difficulty: 'Learning', xpBase: 75 },
  bishop: { piece: 'B', category: 'Bishop routes', difficulty: 'Learning', xpBase: 80 },
  queen: { piece: 'Q', category: 'Queen routes', difficulty: 'Intermediate', xpBase: 85 },
  knight: { piece: 'N', category: 'Knight routes', difficulty: 'Intermediate', xpBase: 85 }
};

const pieceChallenges = Object.entries(pieceRouteConfigs).flatMap(([type, configs]) => {
  const settings = pieceSettings[type];

  return configs.map(([from, to], index) => {
    return createChallenge({
      id: `${type}-route-${index + 1}`,
      surface: 'practice',
      category: settings.category,
      difficulty: settings.difficulty,
      title: `${type[0].toUpperCase()}${type.slice(1)} Route ${index + 1}`,
      description: `Move the ${type} from ${from} to ${to} and follow its natural movement pattern.`,
      fen: buildFen({ a1: 'K', h8: 'k', [from]: settings.piece }),
      interaction: 'move',
      allowedMoves: [`${from}${to}`],
      hints: [
        type === 'knight' ? 'Knights jump in an L-shape and ignore blockers.' : `The ${type} should stay true to its movement geometry.`,
        type === 'rook'
          ? 'Rooks move in straight files and ranks.'
          : type === 'bishop'
            ? 'Bishops stay on diagonals.'
            : type === 'queen'
              ? 'Queens combine rook and bishop movement.'
              : 'Count two squares in one direction and one to the side.'
      ],
      successMessage: `Correct. ${from}-${to} is exactly how a ${type} should travel.`,
      illegalReason: `This move has to respect the ${type}'s movement pattern.`,
      objective: `Move the ${type} to ${to}.`,
      xpReward: settings.xpBase + (index % 4) * 5,
      continuation: 'The more natural these patterns feel, the easier tactics will become later.',
      highlightedSquares: [
        { square: from, tone: 'hint', label: 'Start' },
        { square: to, tone: 'focus', label: 'Goal', pulse: true }
      ]
    });
  });
});

const kingEscapeConfigs = [
  ['a1', 'a2', 'b1'], ['b1', 'b2', 'a1'], ['c1', 'c2', 'b1'], ['d1', 'd2', 'e1'], ['e1', 'e2', 'f1'],
  ['f1', 'f2', 'e1'], ['g1', 'g2', 'f1'], ['h1', 'h2', 'g1'], ['a2', 'b2', 'a1'], ['b2', 'c2', 'b1'],
  ['c2', 'd2', 'c1'], ['d2', 'e2', 'd1'], ['e2', 'f2', 'e1'], ['f2', 'g2', 'f1'], ['g2', 'h2', 'g1']
];

const kingEscapeChallenges = kingEscapeConfigs.map(([kingSquare, rookSquare, safeSquare], index) => {
  return createChallenge({
    id: `king-escape-${index + 1}`,
    surface: 'practice',
    category: 'King safety',
    difficulty: index < 8 ? 'Starter' : 'Learning',
    title: `King Escape ${index + 1}`,
    description: `White is in check. Move the king from ${kingSquare} to safety.`,
    fen: buildFen({ h8: 'k', [kingSquare]: 'K', [rookSquare]: 'r' }),
    interaction: 'move',
    allowedMoves: [`${kingSquare}${safeSquare}`],
    hints: [
      'When you are in check, king safety comes before every other plan.',
      'Choose the square the attacking rook does not control.'
    ],
    successMessage: 'Good. You solved the immediate threat before thinking about anything else.',
    illegalReason: 'The right move is the king move that escapes the line of attack.',
    objective: `Move the king to ${safeSquare}.`,
    xpReward: 75 + (index % 4) * 5,
    continuation: 'Strong players respect forcing moves first: check, capture, threat.',
    highlightedSquares: [
      { square: kingSquare, tone: 'danger', label: 'Check' },
      { square: safeSquare, tone: 'focus', label: 'Safe', pulse: true }
    ]
  });
});

const castlingConfigs = [
  {
    id: 'castle-k-1',
    title: 'Castle Kingside 1',
    description: 'Bring the king to safety and connect the rook with a simple kingside castle.',
    pieces: { e1: 'K', h1: 'R', h8: 'k' },
    castling: 'K',
    move: 'e1g1'
  },
  {
    id: 'castle-k-2',
    title: 'Castle Kingside 2',
    description: 'The pieces are ready. Castle kingside to improve king safety.',
    pieces: { e1: 'K', h1: 'R', c4: 'B', f3: 'N', h8: 'k' },
    castling: 'K',
    move: 'e1g1'
  },
  {
    id: 'castle-k-3',
    title: 'Castle Kingside 3',
    description: 'Finish development by castling to the kingside.',
    pieces: { e1: 'K', h1: 'R', d3: 'Q', c3: 'N', h8: 'k' },
    castling: 'K',
    move: 'e1g1'
  },
  {
    id: 'castle-k-4',
    title: 'Castle Kingside 4',
    description: 'Your king has stayed in the center long enough. Castle now.',
    pieces: { e1: 'K', h1: 'R', c4: 'B', a1: 'R', h8: 'k' },
    castling: 'K',
    move: 'e1g1'
  },
  {
    id: 'castle-q-1',
    title: 'Castle Queenside 1',
    description: 'Use queenside castling when the long side is clear.',
    pieces: { e1: 'K', a1: 'R', h8: 'k' },
    castling: 'Q',
    move: 'e1c1'
  },
  {
    id: 'castle-q-2',
    title: 'Castle Queenside 2',
    description: 'The c-file plan starts by castling long.',
    pieces: { e1: 'K', a1: 'R', e2: 'B', f3: 'N', h8: 'k' },
    castling: 'Q',
    move: 'e1c1'
  },
  {
    id: 'castle-q-3',
    title: 'Castle Queenside 3',
    description: 'The queenside is empty. Use the long castle to activate the rook.',
    pieces: { e1: 'K', a1: 'R', g2: 'B', h8: 'k' },
    castling: 'Q',
    move: 'e1c1'
  },
  {
    id: 'castle-q-4',
    title: 'Castle Queenside 4',
    description: 'Coordinate the king and rook with queenside castling.',
    pieces: { e1: 'K', a1: 'R', h1: 'R', h8: 'k' },
    castling: 'Q',
    move: 'e1c1'
  }
];

const castlingChallenges = castlingConfigs.map((config, index) => {
  const toSquare = config.move.slice(2, 4);

  return createChallenge({
    id: config.id,
    surface: 'practice',
    category: 'Castling',
    difficulty: 'Learning',
    title: config.title,
    description: config.description,
    fen: buildFen(config.pieces, { castling: config.castling }),
    interaction: 'move',
    allowedMoves: [config.move],
    hints: [
      'Castling improves king safety and rook activity at the same time.',
      config.castling === 'K' ? 'Move the king two squares toward the h1 rook.' : 'Move the king two squares toward the a1 rook.'
    ],
    successMessage: 'Correct. Castling solved king safety and development in one move.',
    illegalReason: 'This position is training the castling move specifically.',
    objective: `Castle to ${toSquare}.`,
    xpReward: 85 + (index % 4) * 5,
    continuation: 'Castling is often the cleanest way to make your position healthier.',
    highlightedSquares: [
      { square: 'e1', tone: 'hint', label: 'King' },
      { square: toSquare, tone: 'focus', label: 'Castle', pulse: true }
    ]
  });
});

const openingMoveConfigs = [
  {
    id: 'opening-move-1',
    title: 'Develop the Knight',
    description: 'After 1.e4, play the move that develops and helps control the center.',
    fen: 'rnbqkbnr/pppppppp/8/8/4P3/8/PPPP1PPP/RNBQKBNR w KQkq - 0 1',
    move: 'g1f3',
    to: 'f3'
  },
  {
    id: 'opening-move-2',
    title: 'Develop the Other Knight',
    description: 'After 1.d4, bring a knight toward the center.',
    fen: 'rnbqkbnr/pppppppp/8/8/3P4/8/PPP1PPPP/RNBQKBNR w KQkq - 0 1',
    move: 'b1c3',
    to: 'c3'
  },
  {
    id: 'opening-move-3',
    title: 'Bring Out the Bishop',
    description: 'With the e-pawn advanced, develop the bishop to an active diagonal.',
    fen: 'rnbqkbnr/pppppppp/8/8/4P3/8/PPPP1PPP/RNBQKBNR w KQkq - 0 1',
    move: 'f1c4',
    to: 'c4'
  },
  {
    id: 'opening-move-4',
    title: 'Claim the Center',
    description: 'Choose the central pawn push that supports piece play.',
    fen: 'rnbqkbnr/pppppppp/8/8/4P3/8/PPPP1PPP/RNBQKBNR w KQkq - 0 1',
    move: 'd2d4',
    to: 'd4'
  },
  {
    id: 'opening-move-5',
    title: 'Develop for Castling',
    description: 'Improve your kingside coordination with a natural developing move.',
    fen: 'rnbqkbnr/pppppppp/8/8/3P4/8/PPP1PPPP/RNBQKBNR w KQkq - 0 1',
    move: 'g1f3',
    to: 'f3'
  },
  {
    id: 'opening-move-6',
    title: 'Bishop to a Long Diagonal',
    description: 'Open the bishop and place it where it influences the center.',
    fen: 'rnbqkbnr/pppppppp/8/8/3P4/8/PPP1PPPP/RNBQKBNR w KQkq - 0 1',
    move: 'c1f4',
    to: 'f4'
  },
  {
    id: 'opening-move-7',
    title: 'Support the Center',
    description: 'Choose the knight move that helps central control without wasting time.',
    fen: 'rnbqkbnr/pppppppp/8/8/2P5/8/PP1PPPPP/RNBQKBNR w KQkq - 0 1',
    move: 'b1c3',
    to: 'c3'
  },
  {
    id: 'opening-move-8',
    title: 'Flexible Bishop Development',
    description: 'The bishop has a clear path. Develop it actively.',
    fen: 'rnbqkbnr/pppppppp/8/8/2P5/6P1/PP1PPP1P/RNBQKBNR w KQkq - 0 1',
    move: 'f1g2',
    to: 'g2'
  }
];

const openingMoveChallenges = openingMoveConfigs.map((config, index) => {
  return createChallenge({
    id: config.id,
    surface: 'practice',
    category: 'Opening principles',
    difficulty: 'Learning',
    title: config.title,
    description: config.description,
    fen: config.fen,
    interaction: 'move',
    allowedMoves: [config.move],
    hints: [
      'Use the opening to improve a piece or stake a claim in the center.',
      'Good openings are rarely about flashy moves; they are about healthy coordination.'
    ],
    successMessage: 'Good. That move fits the opening principles this drill is testing.',
    illegalReason: 'Look for the move that improves development or central control most directly.',
    objective: `Play the move to ${config.to}.`,
    xpReward: 85 + (index % 4) * 5,
    continuation: 'Opening quality often comes from simple, repeatable decisions.',
    highlightedSquares: [{ square: config.to, tone: 'focus', label: 'Goal', pulse: true }]
  });
});

const forkConfigs = [
  ['d5', 'e7', 'g8', 'c8'], ['e5', 'f7', 'h8', 'd8'], ['c5', 'd7', 'f8', 'b8'], ['d4', 'f5', 'g7', 'd6'], ['e4', 'c5', 'd7', 'b6'],
  ['f4', 'e6', 'g7', 'd8'], ['c4', 'b6', 'a8', 'd7'], ['g5', 'e6', 'f8', 'c7'], ['b5', 'd6', 'e8', 'c8'], ['f5', 'h6', 'g8', 'e8']
];

const forkChallenges = forkConfigs.map(([from, to, kingSquare, queenSquare], index) => {
  return createChallenge({
    id: `fork-${index + 1}`,
    surface: 'puzzles',
    category: 'Fork',
    difficulty: index < 4 ? 'Learning' : 'Intermediate',
    title: `Knight Fork ${index + 1}`,
    description: 'White to move. Find the knight jump that attacks the king and queen together.',
    fen: buildFen({ a1: 'K', [from]: 'N', [kingSquare]: 'k', [queenSquare]: 'q' }),
    interaction: 'move',
    allowedMoves: [`${from}${to}`],
    hints: [
      'Knights are strongest when one jump creates two serious threats.',
      'Look for a square that checks the king and hits the queen at the same time.'
    ],
    successMessage: 'Correct. The knight created a classic double attack.',
    illegalReason: 'This tactic works only if the knight hits both targets at once.',
    objective: 'Create a fork.',
    xpReward: 100 + (index % 4) * 5,
    continuation: 'Forks win material because the opponent can answer only one threat at a time.',
    highlightedSquares: [
      { square: to, tone: 'focus', label: 'Fork', pulse: true },
      { square: queenSquare, tone: 'danger', label: 'Queen' }
    ]
  });
});

const pinConfigs = [
  ['a1', 'a7', 'a8'], ['b1', 'b7', 'b8'], ['c1', 'c7', 'c8'], ['d1', 'd7', 'd8'], ['e1', 'e7', 'e8'],
  ['f1', 'f7', 'f8'], ['g1', 'g7', 'g8'], ['d2', 'd7', 'd8'], ['c2', 'c7', 'c8'], ['b2', 'b7', 'b8']
];

const pinChallenges = pinConfigs.map(([rookSquare, knightSquare, kingSquare], index) => {
  return createChallenge({
    id: `pin-${index + 1}`,
    surface: 'puzzles',
    category: 'Pin',
    difficulty: index < 4 ? 'Learning' : 'Intermediate',
    title: `Rook Pin ${index + 1}`,
    description: 'White to move. Use the rook to exploit the pinned knight.',
    fen: buildFen({ h1: 'K', [rookSquare]: 'R', [knightSquare]: 'n', [kingSquare]: 'k' }),
    interaction: 'move',
    allowedMoves: [`${rookSquare}${knightSquare}`],
    hints: [
      'The knight cannot move because the king is directly behind it.',
      'Use the rook to attack straight through the file.'
    ],
    successMessage: 'Good. You converted the pin into a concrete gain.',
    illegalReason: 'Attack along the pinned line and punish the piece in front.',
    objective: 'Exploit the pin.',
    xpReward: 100 + (index % 4) * 5,
    continuation: 'Pins are strongest when you can immediately increase the pressure.',
    highlightedSquares: [
      { square: knightSquare, tone: 'danger', label: 'Pinned' },
      { square: kingSquare, tone: 'danger', label: 'King' }
    ]
  });
});

const skewerConfigs = [
  ['h1', 'g2', 'e4', 'd5'], ['a1', 'b2', 'd4', 'e5'], ['b1', 'c2', 'e4', 'f5'], ['c1', 'd2', 'f4', 'g5'], ['d1', 'e2', 'g4', 'h5'],
  ['h2', 'g3', 'e5', 'd6'], ['a2', 'b3', 'd5', 'e6'], ['b2', 'c3', 'e5', 'f6'], ['c2', 'd3', 'f5', 'g6'], ['d2', 'e3', 'g5', 'h6']
];

const skewerChallenges = skewerConfigs.map(([bishopSquare, moveTo, kingSquare, queenSquare], index) => {
  return createChallenge({
    id: `skewer-${index + 1}`,
    surface: 'puzzles',
    category: 'Skewer',
    difficulty: index < 4 ? 'Learning' : 'Intermediate',
    title: `Bishop Skewer ${index + 1}`,
    description: 'White to move. Find the bishop move that attacks the king first and the queen behind it.',
    fen: buildFen({ a7: 'K', [bishopSquare]: 'B', [kingSquare]: 'k', [queenSquare]: 'q' }),
    interaction: 'move',
    allowedMoves: [`${bishopSquare}${moveTo}`],
    hints: [
      'In a skewer, the more valuable piece is attacked first.',
      'Find the diagonal that hits the king and leaves the queen behind it.'
    ],
    successMessage: 'Correct. The king must move and the queen is left hanging behind it.',
    illegalReason: 'The bishop has to line up king first and queen second on one diagonal.',
    objective: 'Create a skewer.',
    xpReward: 105 + (index % 4) * 5,
    continuation: 'Skewers often win material because the front piece is forced away.',
    highlightedSquares: [
      { square: moveTo, tone: 'focus', label: 'Skewer', pulse: true },
      { square: queenSquare, tone: 'danger', label: 'Queen' }
    ]
  });
});

const discoveredAttackConfigs = [
  ['e1', 'e2', 'c4', 'e6'], ['d1', 'd2', 'b4', 'd7'], ['c1', 'c2', 'a4', 'c7'], ['f1', 'f2', 'h4', 'f7'], ['g1', 'g2', 'e4', 'g7'],
  ['b1', 'b2', 'd4', 'b7'], ['h1', 'h2', 'f4', 'h7'], ['a1', 'a2', 'c4', 'a7', 'h3'], ['e1', 'e3', 'g5', 'e8'], ['d1', 'd3', 'f5', 'd7']
];

const discoveredAttackChallenges = discoveredAttackConfigs.map(([rookSquare, bishopSquare, moveTo, queenSquare, kingSquare = 'a3'], index) => {
  return createChallenge({
    id: `discovered-${index + 1}`,
    surface: 'puzzles',
    category: 'Discovered attack',
    difficulty: index < 4 ? 'Learning' : 'Advanced',
    title: `Discovered Attack ${index + 1}`,
    description: 'White to move. Move the bishop and reveal the rook’s attack on the queen.',
    fen: buildFen({ [kingSquare]: 'K', h8: 'k', [rookSquare]: 'R', [bishopSquare]: 'B', [queenSquare]: 'q' }),
    interaction: 'move',
    allowedMoves: [`${bishopSquare}${moveTo}`],
    hints: [
      'The bishop is currently blocking the rook’s line.',
      'Move the bishop away while keeping the rook pointed at the queen.'
    ],
    successMessage: 'Exactly. One move created a second threat by uncovering the rook.',
    illegalReason: 'Choose the bishop move that opens the file or rank for the rook.',
    objective: 'Reveal the rook’s attack.',
    xpReward: 110 + (index % 4) * 5,
    continuation: 'Discovered attacks are strong because your move improves one piece and activates another.',
    highlightedSquares: [
      { square: moveTo, tone: 'focus', label: 'Reveal', pulse: true },
      { square: queenSquare, tone: 'danger', label: 'Queen' }
    ]
  });
});

const generatedChallenges = [
  ...coordinateChallenges,
  ...pawnDoubleStepChallenges,
  ...pawnSingleStepChallenges,
  ...pawnCaptureLeftChallenges,
  ...pawnCaptureRightChallenges,
  ...pawnPromotionChallenges,
  ...pieceChallenges,
  ...kingEscapeChallenges,
  ...castlingChallenges,
  ...openingMoveChallenges,
  ...forkChallenges,
  ...pinChallenges,
  ...skewerChallenges,
  ...discoveredAttackChallenges
];

export const academyChallenges = [...baseChallenges, ...generatedChallenges];

if (academyChallenges.length !== 200) {
  throw new Error(`Expected 200 academy challenges, received ${academyChallenges.length}.`);
}

export const practiceChallenges = academyChallenges.filter((challenge) => challenge.surface === 'practice');
export const puzzleChallenges = academyChallenges.filter((challenge) => challenge.surface === 'puzzles');