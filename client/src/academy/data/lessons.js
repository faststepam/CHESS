import { academyChallenges } from './challenges.js';

export const academyChapters = [
  {
    id: 'foundations',
    order: 1,
    title: 'Chapter 1 — Introduction',
    summary: 'Learn how the board is built, how coordinates work, and how to navigate the map.',
    theme: 'Board Vision'
  },
  {
    id: 'pieces',
    order: 2,
    title: 'Chapter 2 — Chess Pieces',
    summary: 'Train every piece one by one until the movement patterns feel natural.',
    theme: 'Movement School'
  },
  {
    id: 'gameplay',
    order: 3,
    title: 'Chapter 3 — Gameplay Training',
    summary: 'Capture, give check, castle, promote, and build healthy openings.',
    theme: 'Practical Play'
  },
  {
    id: 'tactics',
    order: 4,
    title: 'Chapter 4 — Basic Tactics',
    summary: 'Spot forks, pins, skewers, and discovered attacks before your opponent does.',
    theme: 'Tactical Vision'
  },
  {
    id: 'endgames',
    order: 5,
    title: 'Chapter 5 — Endgame Technique',
    summary: 'Learn how to guide the king, push passed pawns, and win the simplest endgames cleanly.',
    theme: 'Endgame Control'
  },
  {
    id: 'strategy',
    order: 6,
    title: 'Chapter 6 — Strategic Thinking',
    summary: 'Build plans around piece activity, weak squares, and long-term improvement moves.',
    theme: 'Planning Room'
  }
];

const LESSON_REWARD_MULTIPLIER = 0.45;
const TARGET_LESSON_COUNT = 200;

function getLessonRewardPoints(xpReward) {
  return Math.max(30, Math.round((xpReward || 0) * LESSON_REWARD_MULTIPLIER));
}

function clampFileIndex(index) {
  return Math.max(0, Math.min(7, index));
}

function clampRank(rank) {
  return Math.max(1, Math.min(8, rank));
}

function offsetSquare(square, fileOffset = 0, rankOffset = 0) {
  if (!square || square.length < 2) {
    return square;
  }

  const fileIndex = clampFileIndex(square.charCodeAt(0) - 97 + fileOffset);
  const rank = clampRank(Number(square[1]) + rankOffset);
  return `${String.fromCharCode(97 + fileIndex)}${rank}`;
}

function formatMoveCode(moveCode) {
  if (!moveCode || moveCode.length < 4) {
    return moveCode;
  }

  const from = moveCode.slice(0, 2);
  const to = moveCode.slice(2, 4);
  const promotion = moveCode.slice(4);

  if (promotion) {
    return `${from} to ${to}=${promotion.toUpperCase()}`;
  }

  return `${from} to ${to}`;
}

function getChallengeChapterId(challenge) {
  const category = (challenge.category || '').toLowerCase();

  if (category.includes('coordinate')) {
    return 'foundations';
  }

  if (
    category.includes('pawn') ||
    category.includes('rook route') ||
    category.includes('bishop route') ||
    category.includes('queen route') ||
    category.includes('knight route')
  ) {
    return 'pieces';
  }

  if (
    category.includes('king safety') ||
    category.includes('castling') ||
    category.includes('opening') ||
    category.includes('mate') ||
    category.includes('defend the king') ||
    category.includes('best move')
  ) {
    return 'gameplay';
  }

  if (
    category.includes('fork') ||
    category.includes('pin') ||
    category.includes('skewer') ||
    category.includes('discovered attack')
  ) {
    return 'tactics';
  }

  if (category.includes('promotion')) {
    return 'endgames';
  }

  return 'strategy';
}

function getGeneratedOutcomes(challenge) {
  const category = challenge.category || 'Pattern';
  return [
    `Read the ${category.toLowerCase()} pattern clearly`,
    `Execute ${challenge.objective?.toLowerCase() || 'the core move'} with purpose`,
    'Confirm the idea before moving on'
  ];
}

function getGeneratedHighlights(challenge) {
  if (challenge.highlightedSquares?.length) {
    return challenge.highlightedSquares;
  }

  if (challenge.targetSquares?.length) {
    return challenge.targetSquares.map((square) => ({ square, tone: 'focus', label: square, pulse: true }));
  }

  const moveCode = challenge.allowedMoves?.[0];

  if (!moveCode) {
    return [];
  }

  const from = moveCode.slice(0, 2);
  const to = moveCode.slice(2, 4);

  return [
    { square: from, tone: 'hint', label: 'Start' },
    { square: to, tone: 'focus', label: 'Goal', pulse: true }
  ];
}

function getGeneratedQuiz(challenge) {
  if (challenge.interaction === 'select-square') {
    const target = challenge.targetSquares?.[0] || 'e4';
    const options = [
      { id: 'a', label: target },
      { id: 'b', label: offsetSquare(target, 1, 0) },
      { id: 'c', label: offsetSquare(target, 0, 1) },
      { id: 'd', label: offsetSquare(target, -1, 0) }
    ];

    return {
      question: 'Which square is the exact focus of this lesson?',
      options,
      correctOption: 'a',
      explanation: `${target} is the square this lesson is training you to recognize instantly.`
    };
  }

  const correctMove = challenge.allowedMoves?.[0] || 'e2e4';
  const from = correctMove.slice(0, 2);
  const to = correctMove.slice(2, 4);
  const options = [
    { id: 'a', label: formatMoveCode(correctMove) },
    { id: 'b', label: `${from} to ${offsetSquare(to, 1, 0)}` },
    { id: 'c', label: `${from} to ${offsetSquare(to, 0, 1)}` },
    { id: 'd', label: `${from} to ${offsetSquare(to, -1, 0)}` }
  ];

  return {
    question: 'Which move matches the central idea of this lesson?',
    options,
    correctOption: 'a',
    explanation: `${formatMoveCode(correctMove)} is the move that expresses the lesson idea correctly.`
  };
}

function createGeneratedLesson(challenge, index, startingOrder) {
  const order = startingOrder + index;
  const highlights = getGeneratedHighlights(challenge);
  const quiz = getGeneratedQuiz(challenge);
  const moveCode = challenge.allowedMoves?.[0] || null;
  const arrows = moveCode
    ? [
        {
          from: moveCode.slice(0, 2),
          to: moveCode.slice(2, 4),
          tone: 'gold'
        }
      ]
    : [];

  return {
    id: `academy-lesson-${challenge.id}`,
    chapterId: getChallengeChapterId(challenge),
    order,
    title: `Lesson ${order} — ${challenge.title}`,
    category: challenge.category,
    description: `${challenge.description} This lesson turns that pattern into one focused study block.`,
    estimatedMinutes: Math.max(4, Math.min(8, Math.round((challenge.xpReward || 80) / 18))),
    xpReward: 85 + (index % 5) * 8,
    badge: `${challenge.category} Builder`,
    outcomes: getGeneratedOutcomes(challenge),
    steps: [
      {
        id: `${challenge.id}-intro`,
        type: 'info',
        title: `${challenge.title} explained`,
        body: `${challenge.description} Carefully study the position and understand the key tactical or positional idea before finding the best move.`,
        coach: `Coach Mira: ${challenge.hints?.[0] || challenge.objective || 'Take time to understand the position and its main idea before making a move.'}`,
        fen: challenge.fen,
        orientation: challenge.orientation,
        highlightedSquares: highlights,
        arrows,
        squareDescriptions: {}
      },
      {
        id: `${challenge.id}-practice`,
        type: 'board-task',
        title: challenge.title,
        body: challenge.description,
        coach: `Coach Mira: ${challenge.hints?.[1] || challenge.hints?.[0] || challenge.objective}`,
        objective: challenge.objective,
        fen: challenge.fen,
        orientation: challenge.orientation,
        interaction: challenge.interaction,
        allowedMoves: challenge.allowedMoves,
        targetSquares: challenge.targetSquares,
        highlightedSquares: highlights,
        hint: challenge.hints?.[0],
        hints: challenge.hints,
        successMessage: challenge.successMessage,
        illegalReason: challenge.illegalReason,
        wrongStartMessage: challenge.wrongStartMessage,
        arrows,
        squareDescriptions: {}
      },
      {
        id: `${challenge.id}-quiz`,
        type: 'quiz',
        title: 'Pattern Check',
        coach: 'Coach Mira: Explain the idea in your own words to better recognize and remember the pattern.',
        question: quiz.question,
        options: quiz.options,
        correctOption: quiz.correctOption,
        explanation: challenge.continuation || quiz.explanation
      }
    ]
  };
}

const rawAcademyLessons = [
  {
    id: 'intro-board',
    chapterId: 'foundations',
    order: 1,
    title: 'Meet the Chessboard',
    category: 'Introduction',
    description: 'Learn to read the board as a coordinate map so each square name means something concrete.',
    estimatedMinutes: 5,
    xpReward: 80,
    badge: 'Board Scout',
    outcomes: ['Recognize the center', 'Read a coordinate aloud', 'Spot light and dark squares'],
    steps: [
      {
        id: 'board-overview',
        type: 'info',
        title: 'See the board as a map, not a pattern of colors',
        body: 'Strong chess thinking starts with understanding the board clearly. The chessboard has 64 named squares, with White positioned at the bottom and Black at the top. Controlling the center is important because it allows your pieces to move and influence the game more effectively.',
        coach: 'Coach Mira: Once you recognize square names naturally, the board becomes easier to understand and every position feels more organized.',
        fen: '7k/8/8/3K4/8/8/8/8 w - - 0 1',
        highlightedSquares: [
          { square: 'd4', tone: 'hint', label: 'Center' },
          { square: 'e4', tone: 'hint' },
          { square: 'd5', tone: 'hint' },
          { square: 'e5', tone: 'hint' }
        ],
        squareDescriptions: {
          d4: 'One of the four center squares.',
          e4: 'One of the four center squares.',
          d5: 'One of the four center squares.',
          e5: 'One of the four center squares.'
        }
      },
      {
        id: 'find-e4',
        type: 'board-task',
        title: 'Read e4 the way you read an address',
        body: 'A coordinate is not something to guess. The letter tells you the file, and the number tells you the rank. Use that logic to locate e4 precisely.',
        coach: 'Coach Mira: First identify file e, then move to rank 4. The goal is not speed yet, but certainty.',
        objective: 'Select the square e4.',
        fen: '7k/8/8/8/8/8/8/K7 w - - 0 1',
        interaction: 'select-square',
        targetSquares: ['e4'],
        highlightedSquares: [{ square: 'e4', tone: 'focus', label: 'e4', pulse: true }],
        hint: 'Find the e-file first, then count to the fourth rank.',
        successMessage: 'Correct. You identified the square by reading the coordinates accurately, not by guessing.',
        illegalReason: 'That square has a different coordinate. Recheck the file and the rank separately.'
      },
      {
        id: 'dark-square',
        type: 'board-task',
        title: 'Train your eye to notice square color',
        body: 'A square keeps the same color for the entire game. That becomes important later when you study bishops, diagonals, and tactical patterns. For now, connect the square name with its color.',
        coach: 'Coach Mira: Good board vision means the square name and the square color arrive in your mind together.',
        objective: 'Select c6.',
        fen: '7k/8/8/8/8/8/8/K7 w - - 0 1',
        interaction: 'select-square',
        targetSquares: ['c6'],
        highlightedSquares: [{ square: 'c6', tone: 'info', label: 'c6', pulse: true }],
        hint: 'Start by locating c6 correctly, then confirm its color.',
        successMessage: 'Exactly. This is the kind of quiet recognition that supports later tactical thinking.',
        illegalReason: 'Not quite. Read the coordinate carefully and try again.'
      },
      {
        id: 'board-quiz',
        type: 'quiz',
        title: 'Board check',
        coach: 'Coach Mira: A short recall question helps turn a simple fact into something you can remember quickly in a real game.',
        question: 'How many total squares does a standard chessboard contain?',
        options: [
          { id: 'a', label: '32' },
          { id: 'b', label: '48' },
          { id: 'c', label: '64' },
          { id: 'd', label: '81' }
        ],
        correctOption: 'c',
        explanation: 'A standard chessboard is made of 8 rows and 8 columns, resulting in a total of 64 squares.',
      }
    ]
  },
  {
    id: 'coordinates',
    chapterId: 'foundations',
    order: 2,
    title: 'Files, Ranks, and Coordinates',
    category: 'Board Language',
    description: 'Build a reliable coordinate habit so notation and board instructions feel natural.',
    estimatedMinutes: 6,
    xpReward: 90,
    badge: 'Coordinate Cadet',
    outcomes: ['Read files and ranks', 'Find a square from notation', 'Name a corner square'],
    steps: [
      {
        id: 'coordinate-map',
        type: 'info',
        title: 'Understand how files and ranks build a square name',
        body: 'Files are the vertical columns labeled a through h, and ranks are the horizontal rows labeled 1 through 8. A coordinate becomes meaningful when you can combine one file with one rank and picture the square immediately.',
        coach: 'Coach Mira: The goal is not to recite coordinates, but to see them clearly the moment you hear them.',
        fen: '7k/8/8/8/8/8/8/K7 w - - 0 1',
        highlightedSquares: [
          { square: 'a1', tone: 'success', label: 'a1' },
          { square: 'h8', tone: 'success', label: 'h8' },
          { square: 'd4', tone: 'hint', label: 'd4' }
        ]
      },
      {
        id: 'select-f2',
        type: 'board-task',
        title: 'Find f2 without hesitation',
        body: 'Treat f2 like a board address. Start with the file, then confirm the rank, and only then click the square.',
        coach: 'Coach Mira: First go to file f. Once that is fixed, rank 2 becomes easy to confirm.',
        objective: 'Select f2.',
        fen: '7k/8/8/8/8/8/8/K7 w - - 0 1',
        interaction: 'select-square',
        targetSquares: ['f2'],
        highlightedSquares: [{ square: 'f2', tone: 'focus', label: 'f2', pulse: true }],
        hint: 'f is the sixth file from White’s left side.',
        successMessage: 'Good. That is the kind of clean coordinate reading you want to make automatic.',
        illegalReason: 'That is not f2. Check the file and the rank separately before clicking.'
      },
      {
        id: 'select-b7',
        type: 'board-task',
        title: 'Locate b7 from notation alone',
        body: 'This time rely on the coordinate itself rather than on the visual cue. Read b7 carefully and let the notation guide your eye.',
        coach: 'Coach Mira: Later, chess books and puzzles will give you squares by name only. This is where that skill begins.',
        objective: 'Select b7.',
        fen: '7k/8/8/8/8/8/8/K7 w - - 0 1',
        interaction: 'select-square',
        targetSquares: ['b7'],
        highlightedSquares: [{ square: 'b7', tone: 'info', label: 'b7', pulse: true }],
        hint: 'Look for the second file, then move up to rank 7.',
        successMessage: 'Correct. You are starting to use notation as a practical tool, not just a label.',
        illegalReason: 'That is not b7. Focus on the second file and the seventh rank.'
      },
      {
        id: 'coordinates-quiz',
        type: 'quiz',
        title: 'Coordinate check',
        coach: 'Coach Mira: A quick check like this tells you whether the board is becoming familiar or still feels abstract.',
        question: 'Which square is White’s bottom-left corner?',
        options: [
          { id: 'a', label: 'a1' },
          { id: 'b', label: 'h1' },
          { id: 'c', label: 'a8' },
          { id: 'd', label: 'h8' }
        ],
        correctOption: 'a',
        explanation: 'White always sees a1 on the bottom-left corner.'
      }
    ]
  },
  {
    id: 'pawn-school',
    chapterId: 'pieces',
    order: 3,
    title: 'Pawn School',
    category: 'Pieces',
    description: 'Learn the pawn’s forward logic, capture pattern, and why these small pieces shape the whole game.',
    estimatedMinutes: 6,
    xpReward: 95,
    badge: 'Pawn Pathfinder',
    outcomes: ['Advance one or two squares', 'Capture diagonally', 'Understand promotion pressure'],
    steps: [
      {
        id: 'pawn-demo',
        type: 'info',
        title: 'Understand the pawn’s simple rules and deep importance',
        body: 'A pawn usually advances one square forward. From its starting square it may advance two squares if nothing blocks the path. It does not capture straight ahead; it captures one square diagonally forward. These simple rules influence almost every structure in chess.',
        coach: 'Coach Mira: Pawns look modest, but they decide space, structure, and many long-term plans.',
        fen: '7k/8/8/8/8/8/4P3/K7 w - - 0 1',
        demoMoves: ['e2e4'],
        highlightedSquares: [
          { square: 'e2', tone: 'hint', label: 'Pawn' },
          { square: 'e4', tone: 'focus', label: '2-step' }
        ],
        arrows: [{ from: 'e2', to: 'e4', tone: 'gold' }]
      },
      {
        id: 'pawn-double-step',
        type: 'board-task',
        title: 'Use the first double-step correctly',
        body: 'From its starting square, a pawn may move two squares if both squares are clear. Use that rule now with the pawn on e2.',
        coach: 'Coach Mira: A double-step is a privilege of the starting square. Once the pawn moves, that option is gone.',
        objective: 'Play e2 to e4.',
        fen: '7k/8/8/8/8/8/4P3/K7 w - - 0 1',
        interaction: 'move',
        allowedMoves: ['e2e4'],
        highlightedSquares: [
          { square: 'e2', tone: 'hint', label: 'Start' },
          { square: 'e4', tone: 'focus', label: 'Goal', pulse: true }
        ],
        hint: 'Because the pawn is still on its starting square, it may advance two squares in one move.',
        successMessage: 'Exactly. This is one of the most common ways a game begins.',
        illegalReason: 'Pawns move straight ahead, and this lesson is training the double-step from the starting rank.',
        wrongStartMessage: 'Start with the pawn on e2.'
      },
      {
        id: 'pawn-capture',
        type: 'board-task',
        title: 'Use the pawn’s diagonal capture',
        body: 'A pawn attacks differently from the way it moves. Here the pawn on e4 can capture the pawn on d5 because captures happen diagonally.',
        coach: 'Coach Mira: One of the first serious pawn rules is this: straight ahead to move, diagonally to capture.',
        objective: 'Play e4 to d5.',
        fen: '7k/8/8/3p4/4P3/8/8/K7 w - - 0 1',
        interaction: 'move',
        allowedMoves: ['e4d5'],
        highlightedSquares: [
          { square: 'e4', tone: 'hint', label: 'Pawn' },
          { square: 'd5', tone: 'danger', label: 'Capture', pulse: true }
        ],
        hint: 'Look one square diagonally forward from e4.',
        successMessage: 'Exactly. That distinction between movement and capture is fundamental.',
        illegalReason: 'That move does not use the pawn’s diagonal capture pattern.',
        wrongStartMessage: 'Start with the white pawn on e4.'
      },
      {
        id: 'pawn-quiz',
        type: 'quiz',
        title: 'Pawn check',
        coach: 'Coach Mira: Pawn rules should become automatic early, because the rest of the game is built on them.',
        question: 'When may a pawn move two squares forward?',
        options: [
          { id: 'a', label: 'Any time if the file is open' },
          { id: 'b', label: 'Only from its starting square when the path is clear' },
          { id: 'c', label: 'Only when it captures' },
          { id: 'd', label: 'Only when it gives check' }
        ],
        correctOption: 'b',
        explanation: 'The double-step is only available from a pawn’s starting square.'
      }
    ]
  },
  {
    id: 'rook-routes',
    chapterId: 'pieces',
    order: 4,
    title: 'Rook Routes',
    category: 'Pieces',
    description: 'Train straight-line movement across files and ranks.',
    estimatedMinutes: 5,
    xpReward: 95,
    badge: 'Rook Rider',
    outcomes: ['Move vertically', 'Move horizontally', 'Use open lines'],
    steps: [
      {
        id: 'rook-demo',
        type: 'info',
        title: 'Rooks own straight lines',
        body: 'A rook moves any number of squares up, down, left, or right. Open files make rooks especially powerful.',
        coach: 'Coach Mira: If a line is open, the rook wants it.',
        fen: '7k/8/8/8/3R4/8/8/K7 w - - 0 1',
        demoMoves: ['d4d8'],
        highlightedSquares: [
          { square: 'd4', tone: 'hint', label: 'Rook' },
          { square: 'd8', tone: 'focus', label: 'File', pulse: true }
        ],
        arrows: [{ from: 'd4', to: 'd8', tone: 'gold' }]
      },
      {
        id: 'rook-file',
        type: 'board-task',
        title: 'Climb the file',
        body: 'Move the rook from d4 to d8.',
        coach: 'Coach Mira: Same file, different rank. That is a rook move.',
        objective: 'Play d4 to d8.',
        fen: '7k/8/8/8/3R4/8/8/K7 w - - 0 1',
        interaction: 'move',
        allowedMoves: ['d4d8'],
        highlightedSquares: [
          { square: 'd4', tone: 'hint', label: 'Start' },
          { square: 'd8', tone: 'focus', label: 'Goal', pulse: true }
        ],
        hint: 'Stay on the same file and move straight up.',
        successMessage: 'Good. Rooks dominate open files.',
        illegalReason: 'Rooks do not move diagonally. Stay on one file or one rank.',
        wrongStartMessage: 'Begin with the rook on d4.'
      },
      {
        id: 'rook-rank',
        type: 'board-task',
        title: 'Slide across the rank',
        body: 'Now move the rook from d4 to a4.',
        coach: 'Coach Mira: Same rank this time. Straight sideways is still rook territory.',
        objective: 'Play d4 to a4.',
        fen: '7k/8/8/8/3R4/8/8/K7 w - - 0 1',
        interaction: 'move',
        allowedMoves: ['d4a4'],
        highlightedSquares: [
          { square: 'd4', tone: 'hint', label: 'Start' },
          { square: 'a4', tone: 'focus', label: 'Rank', pulse: true }
        ],
        hint: 'Stay on the fourth rank and move straight left.',
        successMessage: 'Exactly. Files and ranks are the rook’s roads.',
        illegalReason: 'That move leaves the rook’s straight-line movement pattern.',
        wrongStartMessage: 'Select the rook on d4 first.'
      },
      {
        id: 'rook-quiz',
        type: 'quiz',
        title: 'Mini Quiz',
        coach: 'Coach Mira: Rooks are easy to move, but easy to misuse too. Keep them active.',
        question: 'Which description fits a rook?',
        options: [
          { id: 'a', label: 'Moves only diagonally' },
          { id: 'b', label: 'Moves in L-shapes' },
          { id: 'c', label: 'Moves any number of squares on files and ranks' },
          { id: 'd', label: 'Moves one square only' }
        ],
        correctOption: 'c',
        explanation: 'Rooks travel in straight lines on files and ranks.'
      }
    ]
  },
  {
    id: 'knight-hops',
    chapterId: 'pieces',
    order: 5,
    title: 'Knight Hops',
    category: 'Pieces',
    description: 'Master the L-shape and the knight’s special ability to jump.',
    estimatedMinutes: 5,
    xpReward: 100,
    badge: 'Knight Jumper',
    outcomes: ['See the L-shape', 'Jump over traffic', 'Spot forks later'],
    steps: [
      {
        id: 'knight-demo',
        type: 'info',
        title: 'Knights move in an L-shape',
        body: 'A knight moves two squares in one direction and then one square to the side. It is the only piece that jumps over other pieces.',
        coach: 'Coach Mira: Think two plus one. Never think “diagonal” with a knight.',
        fen: '7k/8/8/8/3N4/8/8/K7 w - - 0 1',
        demoMoves: ['d4f5'],
        highlightedSquares: [
          { square: 'd4', tone: 'hint', label: 'Knight' },
          { square: 'f5', tone: 'focus', label: 'L', pulse: true }
        ],
        arrows: [{ from: 'd4', to: 'f5', tone: 'sky' }]
      },
      {
        id: 'knight-task',
        type: 'board-task',
        title: 'Jump to f5',
        body: 'Move the knight from d4 to f5.',
        coach: 'Coach Mira: Count two squares forward, then one sideways.',
        objective: 'Play d4 to f5.',
        fen: '7k/8/8/8/3N4/8/8/K7 w - - 0 1',
        interaction: 'move',
        allowedMoves: ['d4f5'],
        highlightedSquares: [
          { square: 'd4', tone: 'hint', label: 'Start' },
          { square: 'f5', tone: 'focus', label: 'Goal', pulse: true }
        ],
        hint: 'Knights do not slide. They hop.',
        successMessage: 'Great move. That is the knight’s signature pattern.',
        illegalReason: 'That square is not one knight jump away.',
        wrongStartMessage: 'Start with the knight on d4.'
      },
      {
        id: 'knight-second-hop',
        type: 'board-task',
        title: 'Find another L-shape',
        body: 'Move the knight from d4 to b5.',
        coach: 'Coach Mira: Same pattern, new direction.',
        objective: 'Play d4 to b5.',
        fen: '7k/8/8/8/3N4/8/8/K7 w - - 0 1',
        interaction: 'move',
        allowedMoves: ['d4b5'],
        highlightedSquares: [
          { square: 'd4', tone: 'hint', label: 'Start' },
          { square: 'b5', tone: 'info', label: 'L', pulse: true }
        ],
        hint: 'Two to the left, one up.',
        successMessage: 'Exactly. Knights can jump to eight different destinations from the center.',
        illegalReason: 'Stay with the L-shape. Knights never move in straight lines.',
        wrongStartMessage: 'Use the knight on d4.'
      },
      {
        id: 'knight-quiz',
        type: 'quiz',
        title: 'Mini Quiz',
        coach: 'Coach Mira: Knights confuse beginners for about a week. Then they become tactical monsters.',
        question: 'What makes the knight unique?',
        options: [
          { id: 'a', label: 'It can move two turns in a row' },
          { id: 'b', label: 'It can jump over pieces' },
          { id: 'c', label: 'It can move backward only' },
          { id: 'd', label: 'It never captures' }
        ],
        correctOption: 'b',
        explanation: 'The knight is the only piece that can hop over occupied squares.'
      }
    ]
  },
  {
    id: 'bishop-diagonals',
    chapterId: 'pieces',
    order: 6,
    title: 'Bishop Diagonals',
    category: 'Pieces',
    description: 'Learn how bishops glide along diagonals and stay on one color complex.',
    estimatedMinutes: 5,
    xpReward: 100,
    badge: 'Diagonal Guide',
    outcomes: ['Move diagonally', 'Stay on one color', 'Recognize long-range pressure'],
    steps: [
      {
        id: 'bishop-demo',
        type: 'info',
        title: 'Bishops live on diagonals',
        body: 'A bishop moves any number of squares diagonally. A bishop that starts on a dark square will stay on dark squares forever.',
        coach: 'Coach Mira: Bishops love open diagonals. Closed pawn structures can shut them down.',
        fen: '7k/8/8/8/8/8/8/K1B5 w - - 0 1',
        demoMoves: ['c1g5'],
        highlightedSquares: [
          { square: 'c1', tone: 'hint', label: 'Bishop' },
          { square: 'g5', tone: 'focus', label: 'Diagonal', pulse: true }
        ],
        arrows: [{ from: 'c1', to: 'g5', tone: 'emerald' }]
      },
      {
        id: 'bishop-forward',
        type: 'board-task',
        title: 'Move the bishop to g5',
        body: 'Play c1 to g5.',
        coach: 'Coach Mira: Track the diagonal, not the file or rank.',
        objective: 'Play c1 to g5.',
        fen: '7k/8/8/8/8/8/8/K1B5 w - - 0 1',
        interaction: 'move',
        allowedMoves: ['c1g5'],
        highlightedSquares: [
          { square: 'c1', tone: 'hint', label: 'Start' },
          { square: 'g5', tone: 'focus', label: 'Goal', pulse: true }
        ],
        hint: 'Move the same number of files and ranks.',
        successMessage: 'Good. Bishops glide across open diagonals.',
        illegalReason: 'That is not a diagonal bishop move.',
        wrongStartMessage: 'Begin with the bishop on c1.'
      },
      {
        id: 'bishop-backward',
        type: 'board-task',
        title: 'Slide back to d2',
        body: 'From g5, move the bishop to d2.',
        coach: 'Coach Mira: Bishops move backward on diagonals just as easily as forward.',
        objective: 'Play g5 to d2.',
        fen: '7k/8/8/6B1/8/8/8/K7 w - - 0 1',
        interaction: 'move',
        allowedMoves: ['g5d2'],
        highlightedSquares: [
          { square: 'g5', tone: 'hint', label: 'Start' },
          { square: 'd2', tone: 'info', label: 'Goal', pulse: true }
        ],
        hint: 'Count three files left and three ranks down.',
        successMessage: 'Exactly. A bishop controls every square on its diagonal path.',
        illegalReason: 'Stay on the diagonal. Bishops do not move like rooks.',
        wrongStartMessage: 'Use the bishop on g5.'
      },
      {
        id: 'bishop-quiz',
        type: 'quiz',
        title: 'Mini Quiz',
        coach: 'Coach Mira: Light-squared and dark-squared bishops often do different jobs.',
        question: 'A bishop that starts on a dark square can later move to:',
        options: [
          { id: 'a', label: 'Only dark squares' },
          { id: 'b', label: 'Only light squares' },
          { id: 'c', label: 'Any square if the path is clear' },
          { id: 'd', label: 'Only center squares' }
        ],
        correctOption: 'a',
        explanation: 'A bishop always stays on the same color complex.'
      }
    ]
  },
  {
    id: 'queen-command',
    chapterId: 'pieces',
    order: 7,
    title: 'Queen Command',
    category: 'Pieces',
    description: 'Combine rook movement and bishop movement into one powerful piece.',
    estimatedMinutes: 5,
    xpReward: 105,
    badge: 'Royal Reach',
    outcomes: ['Move like rook and bishop', 'See long-range checks', 'Avoid drifting too early'],
    steps: [
      {
        id: 'queen-demo',
        type: 'info',
        title: 'The queen combines lines and diagonals',
        body: 'The queen moves any number of squares on files, ranks, and diagonals. It is the most powerful piece, but that also makes it a target.',
        coach: 'Coach Mira: The queen is strong, but early queen adventures often backfire.',
        fen: '7k/8/8/8/3Q4/8/8/K7 w - - 0 1',
        demoMoves: ['d4d8'],
        highlightedSquares: [
          { square: 'd4', tone: 'hint', label: 'Queen' },
          { square: 'd8', tone: 'focus', label: 'Line', pulse: true }
        ],
        arrows: [{ from: 'd4', to: 'd8', tone: 'gold' }]
      },
      {
        id: 'queen-file',
        type: 'board-task',
        title: 'Use the open file',
        body: 'Move the queen from d4 to d8.',
        coach: 'Coach Mira: Same file, different rank. The queen can do that like a rook.',
        objective: 'Play d4 to d8.',
        fen: '7k/8/8/8/3Q4/8/8/K7 w - - 0 1',
        interaction: 'move',
        allowedMoves: ['d4d8'],
        highlightedSquares: [
          { square: 'd4', tone: 'hint', label: 'Start' },
          { square: 'd8', tone: 'focus', label: 'Goal', pulse: true }
        ],
        hint: 'Queens move like rooks on files and ranks.',
        successMessage: 'Correct. Long straight lines belong to the queen too.',
        illegalReason: 'That move leaves the queen’s straight-line route.',
        wrongStartMessage: 'Start with the queen on d4.'
      },
      {
        id: 'queen-diagonal',
        type: 'board-task',
        title: 'Use the diagonal',
        body: 'Now move the queen from d4 to g7.',
        coach: 'Coach Mira: Same piece, different geometry. This time it is a bishop move.',
        objective: 'Play d4 to g7.',
        fen: '7k/8/8/8/3Q4/8/8/K7 w - - 0 1',
        interaction: 'move',
        allowedMoves: ['d4g7'],
        highlightedSquares: [
          { square: 'd4', tone: 'hint', label: 'Start' },
          { square: 'g7', tone: 'info', label: 'Diagonal', pulse: true }
        ],
        hint: 'Count three files right and three ranks up.',
        successMessage: 'Exactly. The queen mixes rook routes with bishop diagonals.',
        illegalReason: 'Queens may move straight or diagonal. This lesson is training the diagonal route.',
        wrongStartMessage: 'Use the queen on d4.'
      },
      {
        id: 'queen-quiz',
        type: 'quiz',
        title: 'Mini Quiz',
        coach: 'Coach Mira: The queen is priceless, so keep it active but safe.',
        question: 'Which pieces combine to describe how a queen moves?',
        options: [
          { id: 'a', label: 'King and knight' },
          { id: 'b', label: 'Rook and bishop' },
          { id: 'c', label: 'Pawn and rook' },
          { id: 'd', label: 'Knight and bishop' }
        ],
        correctOption: 'b',
        explanation: 'The queen moves like a rook plus a bishop.'
      }
    ]
  },
  {
    id: 'king-safety',
    chapterId: 'pieces',
    order: 8,
    title: 'King Safety',
    category: 'Pieces',
    description: 'Move the king correctly and understand why king safety always comes first.',
    estimatedMinutes: 5,
    xpReward: 105,
    badge: 'Royal Guard',
    outcomes: ['Move one square', 'Respect danger squares', 'Treat safety as priority'],
    steps: [
      {
        id: 'king-demo',
        type: 'info',
        title: 'Kings move one square in any direction',
        body: 'The king may move one square in any direction, but it may never move into check. Protecting the king is the main rule of chess.',
        coach: 'Coach Mira: If the king is unsafe, everything else stops mattering.',
        fen: '7k/8/8/8/4K3/8/8/8 w - - 0 1',
        demoMoves: ['e4f5'],
        highlightedSquares: [
          { square: 'e4', tone: 'hint', label: 'King' },
          { square: 'f5', tone: 'focus', label: '1 step', pulse: true }
        ],
        arrows: [{ from: 'e4', to: 'f5', tone: 'rose' }]
      },
      {
        id: 'king-step',
        type: 'board-task',
        title: 'Step diagonally',
        body: 'Move the king from e4 to f5.',
        coach: 'Coach Mira: One square only. Kings never sprint.',
        objective: 'Play e4 to f5.',
        fen: '7k/8/8/8/4K3/8/8/8 w - - 0 1',
        interaction: 'move',
        allowedMoves: ['e4f5'],
        highlightedSquares: [
          { square: 'e4', tone: 'hint', label: 'Start' },
          { square: 'f5', tone: 'focus', label: 'Goal', pulse: true }
        ],
        hint: 'Kings move one square, even on diagonals.',
        successMessage: 'Good. One controlled step is all the king gets.',
        illegalReason: 'The king may only move one square at a time.',
        wrongStartMessage: 'Begin with the king on e4.'
      },
      {
        id: 'king-second-step',
        type: 'board-task',
        title: 'Move back safely',
        body: 'Move the king from e4 to d3.',
        coach: 'Coach Mira: Same rule, different direction.',
        objective: 'Play e4 to d3.',
        fen: '7k/8/8/8/4K3/8/8/8 w - - 0 1',
        interaction: 'move',
        allowedMoves: ['e4d3'],
        highlightedSquares: [
          { square: 'e4', tone: 'hint', label: 'Start' },
          { square: 'd3', tone: 'info', label: 'Safe', pulse: true }
        ],
        hint: 'One square diagonally backward is still legal.',
        successMessage: 'Exactly. Kings move one square in any direction.',
        illegalReason: 'Keep the move to a single square.',
        wrongStartMessage: 'Select the king on e4 first.'
      },
      {
        id: 'king-quiz',
        type: 'quiz',
        title: 'Mini Quiz',
        coach: 'Coach Mira: This rule never changes, from beginner games to grandmaster games.',
        question: 'What can a king never do?',
        options: [
          { id: 'a', label: 'Move diagonally' },
          { id: 'b', label: 'Capture a piece' },
          { id: 'c', label: 'Move into check' },
          { id: 'd', label: 'Castle later in the game' }
        ],
        correctOption: 'c',
        explanation: 'A king may never move into check.'
      }
    ]
  },
  {
    id: 'capture-and-check',
    chapterId: 'gameplay',
    order: 9,
    title: 'Capturing, Check, and Checkmate',
    category: 'Gameplay',
    description: 'See how attacks work, how to give check, and how to answer danger immediately.',
    estimatedMinutes: 7,
    xpReward: 120,
    badge: 'Check Caller',
    outcomes: ['Give check', 'Respond to check', 'Understand mate as no escape'],
    steps: [
      {
        id: 'check-demo',
        type: 'info',
        title: 'Check means the king is under attack',
        body: 'If your move attacks the enemy king, you give check. The opponent must answer that threat immediately by moving the king, blocking the line, or capturing the attacker.',
        coach: 'Coach Mira: When a king is in check, that threat becomes the whole position.',
        fen: '6k1/8/8/8/3Q4/8/8/K7 w - - 0 1',
        demoMoves: ['d4d8'],
        highlightedSquares: [
          { square: 'd4', tone: 'hint', label: 'Queen' },
          { square: 'g8', tone: 'danger', label: 'King' }
        ],
        arrows: [{ from: 'd4', to: 'd8', tone: 'rose' }]
      },
      {
        id: 'give-check',
        type: 'board-task',
        title: 'Give check with the queen',
        body: 'Move the queen from d4 to d8 to check the king.',
        coach: 'Coach Mira: Use the file to attack the king across the eighth rank.',
        objective: 'Play d4 to d8.',
        fen: '6k1/8/8/8/3Q4/8/8/K7 w - - 0 1',
        interaction: 'move',
        allowedMoves: ['d4d8'],
        highlightedSquares: [
          { square: 'd4', tone: 'hint', label: 'Queen' },
          { square: 'd8', tone: 'focus', label: 'Check', pulse: true },
          { square: 'g8', tone: 'danger', label: 'King' }
        ],
        hint: 'A queen on d8 attacks g8 across the row.',
        successMessage: 'Correct. The black king is in check.',
        illegalReason: 'This lesson is about attacking the king directly with the queen.',
        wrongStartMessage: 'Start with the queen on d4.'
      },
      {
        id: 'escape-check',
        type: 'board-task',
        title: 'Answer the check',
        body: 'White is in check. Move the king from h2 to h1 to escape.',
        coach: 'Coach Mira: You may not ignore a check. Fix the king first.',
        objective: 'Play h2 to h1.',
        fen: '7k/8/8/8/8/8/6rK/8 w - - 0 1',
        interaction: 'move',
        allowedMoves: ['h2h1'],
        highlightedSquares: [
          { square: 'h2', tone: 'danger', label: 'Check' },
          { square: 'h1', tone: 'success', label: 'Safe', pulse: true }
        ],
        hint: 'The rook attacks h2. Step out of the line.',
        successMessage: 'Exactly. You answered the check before doing anything else.',
        illegalReason: 'That move does not solve the check. The king must become safe immediately.',
        wrongStartMessage: 'Move the king that is under attack on h2.'
      },
      {
        id: 'check-quiz',
        type: 'quiz',
        title: 'Mini Quiz',
        coach: 'Coach Mira: This is the rule that keeps chess honest.',
        question: 'If your king is in check, what must happen?',
        options: [
          { id: 'a', label: 'You may play any move if it attacks something' },
          { id: 'b', label: 'You must respond to the check immediately' },
          { id: 'c', label: 'You lose at once' },
          { id: 'd', label: 'You can skip a turn' }
        ],
        correctOption: 'b',
        explanation: 'Every legal move must leave your king safe.'
      }
    ]
  },
  {
    id: 'special-moves',
    chapterId: 'gameplay',
    order: 10,
    title: 'Castling, En Passant, and Promotion',
    category: 'Gameplay',
    description: 'Train the special rules that surprise new players most often.',
    estimatedMinutes: 8,
    xpReward: 130,
    badge: 'Rule Keeper',
    outcomes: ['Castle correctly', 'Recognize en passant', 'Promote a pawn'],
    steps: [
      {
        id: 'castle-info',
        type: 'info',
        title: 'Castling keeps the king safe and activates the rook',
        body: 'Castling is the only move where two pieces move at once. The king moves two squares toward a rook, and the rook jumps to the square beside the king.',
        coach: 'Coach Mira: If the center is opening, castling early is often the best practical decision.',
        fen: '4k2r/8/8/8/8/8/8/R3K2R w KQk - 0 1',
        demoMoves: ['e1g1'],
        highlightedSquares: [
          { square: 'e1', tone: 'danger', label: 'King' },
          { square: 'g1', tone: 'success', label: 'Castle', pulse: true },
          { square: 'h1', tone: 'hint', label: 'Rook' }
        ],
        arrows: [{ from: 'e1', to: 'g1', tone: 'gold' }]
      },
      {
        id: 'castle-task',
        type: 'board-task',
        title: 'Castle short',
        body: 'Castle the white king from e1 to g1.',
        coach: 'Coach Mira: Move the king. The rook will follow automatically.',
        objective: 'Play e1 to g1.',
        fen: '4k2r/8/8/8/8/8/8/R3K2R w KQk - 0 1',
        interaction: 'move',
        allowedMoves: ['e1g1'],
        highlightedSquares: [
          { square: 'e1', tone: 'danger', label: 'King' },
          { square: 'g1', tone: 'success', label: 'Safe', pulse: true }
        ],
        hint: 'Only the king is clicked. The rook will land on f1.',
        successMessage: 'Correct. Castling makes the king safer and the rook more active.',
        illegalReason: 'This lesson is focused on short castling: king from e1 to g1.',
        wrongStartMessage: 'Start with the king on e1.'
      },
      {
        id: 'en-passant-task',
        type: 'board-task',
        title: 'Play en passant',
        body: 'White can capture en passant here. Play e5 to d6.',
        coach: 'Coach Mira: En passant is a special one-move-only capture after a pawn jumps two squares.',
        objective: 'Play e5 to d6.',
        fen: '7k/8/8/3pP3/8/8/8/K7 w - d6 0 1',
        interaction: 'move',
        allowedMoves: ['e5d6'],
        highlightedSquares: [
          { square: 'e5', tone: 'hint', label: 'Pawn' },
          { square: 'd6', tone: 'focus', label: 'En passant', pulse: true }
        ],
        hint: 'Capture diagonally as if the pawn had advanced only one square.',
        successMessage: 'Exactly. En passant is only legal immediately after the double-step.',
        illegalReason: 'That is not the en passant capture. Use the diagonal move to d6.',
        wrongStartMessage: 'Start with the pawn on e5.'
      },
      {
        id: 'promotion-task',
        type: 'board-task',
        title: 'Promote the pawn',
        body: 'Advance the pawn from a7 to a8 and promote it.',
        coach: 'Coach Mira: Promotion usually turns a pawn into a queen, because the queen gives the most power.',
        objective: 'Play a7 to a8.',
        fen: '7k/P7/8/8/8/8/8/K7 w - - 0 1',
        interaction: 'move',
        allowedMoves: ['a7a8q'],
        highlightedSquares: [
          { square: 'a7', tone: 'hint', label: 'Pawn' },
          { square: 'a8', tone: 'success', label: 'Promote', pulse: true }
        ],
        hint: 'Reach the final rank and the pawn will transform.',
        successMessage: 'Perfect. The pawn promoted automatically to a queen.',
        illegalReason: 'The lesson goal is to promote the pawn on a7.',
        wrongStartMessage: 'Use the pawn that is one step from promotion.'
      },
      {
        id: 'special-rules-quiz',
        type: 'quiz',
        title: 'Mini Quiz',
        coach: 'Coach Mira: Special rules are only confusing until you see them in action a few times.',
        question: 'Which statement about castling is true?',
        options: [
          { id: 'a', label: 'The rook moves first' },
          { id: 'b', label: 'The king may castle out of check' },
          { id: 'c', label: 'The king moves two squares toward the rook' },
          { id: 'd', label: 'Castling is only legal after move 10' }
        ],
        correctOption: 'c',
        explanation: 'During castling, the king moves two squares toward the rook.'
      }
    ]
  },
  {
    id: 'opening-principles',
    chapterId: 'gameplay',
    order: 11,
    title: 'Opening Principles',
    category: 'Gameplay',
    description: 'Learn the beginner rules of the opening: control the center, develop pieces, and castle.',
    estimatedMinutes: 7,
    xpReward: 125,
    badge: 'Opening Builder',
    outcomes: ['Control the center', 'Develop knights and bishops', 'Prepare king safety'],
    steps: [
      {
        id: 'opening-info',
        type: 'info',
        title: 'Good openings fight for the center and develop pieces',
        body: 'A healthy opening usually grabs space with a central pawn, brings knights and bishops out, and prepares castling. Avoid moving the same piece again and again without a reason.',
        coach: 'Coach Mira: In the opening, time matters. Develop efficiently.',
        fen: 'rnbqkbnr/pppppppp/8/8/4P3/8/PPPP1PPP/RNBQKBNR w KQkq - 0 1',
        highlightedSquares: [
          { square: 'e4', tone: 'focus', label: 'Center' },
          { square: 'g1', tone: 'hint', label: 'Knight' },
          { square: 'f1', tone: 'hint', label: 'Bishop' }
        ]
      },
      {
        id: 'develop-knight',
        type: 'board-task',
        title: 'Develop the knight',
        body: 'After 1.e4, develop the king’s knight from g1 to f3.',
        coach: 'Coach Mira: Knights belong toward the center in the opening.',
        objective: 'Play g1 to f3.',
        fen: 'rnbqkbnr/pppppppp/8/8/4P3/8/PPPP1PPP/RNBQKBNR w KQkq - 0 1',
        interaction: 'move',
        allowedMoves: ['g1f3'],
        highlightedSquares: [
          { square: 'g1', tone: 'hint', label: 'Knight' },
          { square: 'f3', tone: 'focus', label: 'Develop', pulse: true }
        ],
        hint: 'This square helps control the center.',
        successMessage: 'Good. Nf3 is a classic developing move.',
        illegalReason: 'Choose a move that develops a piece toward the center.',
        wrongStartMessage: 'Start with the knight on g1.'
      },
      {
        id: 'develop-bishop',
        type: 'board-task',
        title: 'Develop the bishop',
        body: 'Now bring the bishop from f1 to c4.',
        coach: 'Coach Mira: Active bishops point into the center and toward the enemy king.',
        objective: 'Play f1 to c4.',
        fen: 'rnbqkbnr/pppppppp/8/8/4P3/5N2/PPPP1PPP/RNBQKB1R w KQkq - 1 2',
        interaction: 'move',
        allowedMoves: ['f1c4'],
        highlightedSquares: [
          { square: 'f1', tone: 'hint', label: 'Bishop' },
          { square: 'c4', tone: 'focus', label: 'Develop', pulse: true }
        ],
        hint: 'Aim the bishop at the sensitive f7 square.',
        successMessage: 'Exactly. You are building a sensible opening shape.',
        illegalReason: 'In this lesson, the bishop should come to c4 to pressure the center and king side.',
        wrongStartMessage: 'Use the bishop on f1.'
      },
      {
        id: 'opening-quiz',
        type: 'quiz',
        title: 'Mini Quiz',
        coach: 'Coach Mira: Opening rules are simple, but they save beginners from a lot of pain.',
        question: 'Which is usually the best opening goal?',
        options: [
          { id: 'a', label: 'Move the queen out as early as possible' },
          { id: 'b', label: 'Develop pieces and control the center' },
          { id: 'c', label: 'Push side pawns randomly' },
          { id: 'd', label: 'Ignore king safety until later' }
        ],
        correctOption: 'b',
        explanation: 'Strong openings prioritize development, center control, and king safety.'
      }
    ]
  },
  {
    id: 'tactics-patterns',
    chapterId: 'tactics',
    order: 12,
    title: 'Tactical Patterns',
    category: 'Tactics',
    description: 'Meet the four beginner tactical themes you will solve again in practice and puzzle mode.',
    estimatedMinutes: 8,
    xpReward: 140,
    badge: 'Tactic Scout',
    outcomes: ['Recognize a pin', 'Spot forks and skewers', 'Understand discovered attacks'],
    steps: [
      {
        id: 'tactics-info',
        type: 'info',
        title: 'Forks, pins, skewers, and discovered attacks',
        body: 'A fork attacks two targets at once. A pin freezes a piece because moving it loses something more valuable. A skewer attacks a valuable target first and wins the piece behind it. A discovered attack appears when one piece moves and reveals another attacker.',
        coach: 'Coach Mira: Tactics are patterns. The more often you see the pattern, the faster your eyes will find it.',
        fen: '4k3/4n3/8/8/8/8/8/K3R3 w - - 0 1',
        highlightedSquares: [
          { square: 'e7', tone: 'danger', label: 'Pinned' },
          { square: 'e8', tone: 'danger', label: 'King' },
          { square: 'e1', tone: 'hint', label: 'Rook' }
        ]
      },
      {
        id: 'pin-select',
        type: 'board-task',
        title: 'Identify the pinned piece',
        body: 'Click the black piece that cannot move because the king stands behind it.',
        coach: 'Coach Mira: If moving a piece exposes the king, that piece is pinned.',
        objective: 'Select e7.',
        fen: '4k3/4n3/8/8/8/8/8/K3R3 w - - 0 1',
        interaction: 'select-square',
        targetSquares: ['e7'],
        highlightedSquares: [{ square: 'e7', tone: 'danger', label: 'Pin', pulse: true }],
        hint: 'Look on the e-file between the rook and the king.',
        successMessage: 'Correct. The knight on e7 is pinned to the king.',
        illegalReason: 'That piece can still move safely. Find the one trapped in front of the king.'
      },
      {
        id: 'win-pinned-piece',
        type: 'board-task',
        title: 'Win the pinned piece',
        body: 'Use the rook to capture the pinned knight on e7.',
        coach: 'Coach Mira: Pins often lead to tactics because the pinned piece cannot defend itself properly.',
        objective: 'Play e1 to e7.',
        fen: '4k3/4n3/8/8/8/8/8/K3R3 w - - 0 1',
        interaction: 'move',
        allowedMoves: ['e1e7'],
        highlightedSquares: [
          { square: 'e1', tone: 'hint', label: 'Rook' },
          { square: 'e7', tone: 'focus', label: 'Win it', pulse: true }
        ],
        hint: 'Travel straight up the e-file.',
        successMessage: 'Excellent. You converted the pin into material.',
        illegalReason: 'This tactic wins the knight on e7. Stay on the e-file.',
        wrongStartMessage: 'Begin with the rook on e1.'
      },
      {
        id: 'tactics-quiz',
        type: 'quiz',
        title: 'Mini Quiz',
        coach: 'Coach Mira: After this, practice mode will drill these ideas until they become reflexes.',
        question: 'Which tactic attacks two targets at the same time?',
        options: [
          { id: 'a', label: 'Pin' },
          { id: 'b', label: 'Fork' },
          { id: 'c', label: 'Skewer' },
          { id: 'd', label: 'Castling' }
        ],
        correctOption: 'b',
        explanation: 'A fork creates two threats with one move.'
      }
    ]
  },
  {
    id: 'double-attack-lab',
    chapterId: 'tactics',
    order: 13,
    title: 'Double Attack Lab',
    category: 'Tactics',
    description: 'Train your eye to spot one move that creates two problems at the same time.',
    estimatedMinutes: 8,
    xpReward: 145,
    badge: 'Fork Finder',
    outcomes: ['Notice two targets at once', 'Use forcing moves', 'Convert tactics into material'],
    steps: [
      {
        id: 'double-attack-info',
        type: 'info',
        title: 'One move, two threats',
        body: 'A double attack becomes powerful because your opponent usually cannot solve both threats at once. Knights are famous for forks, but many pieces can do it.',
        coach: 'Coach Mira: When two valuable targets line up in your vision, slow down and search for a forcing move.',
        fen: '6k1/8/8/3r4/8/2N5/8/6K1 w - - 0 1',
        highlightedSquares: [
          { square: 'c3', tone: 'hint', label: 'Knight' },
          { square: 'd5', tone: 'danger', label: 'Rook' },
          { square: 'g8', tone: 'danger', label: 'King' }
        ]
      },
      {
        id: 'double-attack-spot',
        type: 'board-task',
        title: 'Spot the fork square',
        body: 'Find the square where the knight would attack both the rook and the king.',
        coach: 'Coach Mira: Count the knight jumps until one landing square hits both targets.',
        objective: 'Select e4.',
        fen: '6k1/8/8/3r4/8/2N5/8/6K1 w - - 0 1',
        interaction: 'select-square',
        targetSquares: ['e4'],
        highlightedSquares: [{ square: 'e4', tone: 'focus', label: 'Fork', pulse: true }],
        hint: 'From e4 the knight attacks d6, f6, c5, c3, d2, f2, g5, and g3.',
        successMessage: 'Correct. That square creates a double attack.',
        illegalReason: 'That landing square does not attack both targets at once.'
      },
      {
        id: 'double-attack-play',
        type: 'board-task',
        title: 'Play the double attack',
        body: 'Now move the knight from c3 to e4.',
        coach: 'Coach Mira: Play the move that makes the opponent answer two threats.',
        objective: 'Play c3 to e4.',
        fen: '6k1/8/8/3r4/8/2N5/8/6K1 w - - 0 1',
        interaction: 'move',
        allowedMoves: ['c3e4'],
        highlightedSquares: [
          { square: 'c3', tone: 'hint', label: 'Start' },
          { square: 'e4', tone: 'focus', label: 'Fork', pulse: true }
        ],
        hint: 'Jump the knight into the center.',
        successMessage: 'Excellent. The knight now attacks both key targets.',
        illegalReason: 'The tactic works only if the knight lands on e4.',
        wrongStartMessage: 'Begin with the knight on c3.'
      },
      {
        id: 'double-attack-quiz',
        type: 'quiz',
        title: 'Mini Quiz',
        coach: 'Coach Mira: Tactical growth comes from naming the pattern quickly.',
        question: 'What is the main idea of a double attack?',
        options: [
          { id: 'a', label: 'Trade pieces without calculation' },
          { id: 'b', label: 'Attack two important targets with one move' },
          { id: 'c', label: 'Defend your king with a pawn move' },
          { id: 'd', label: 'Repeat checks forever' }
        ],
        correctOption: 'b',
        explanation: 'A double attack creates two threats at the same time.'
      }
    ]
  },
  {
    id: 'remove-the-defender',
    chapterId: 'tactics',
    order: 14,
    title: 'Remove The Defender',
    category: 'Tactics',
    description: 'Learn to eliminate the one piece that keeps the whole enemy position together.',
    estimatedMinutes: 8,
    xpReward: 150,
    badge: 'Breaker',
    outcomes: ['Find the key defender', 'Simplify with purpose', 'Win material after the defender disappears'],
    steps: [
      {
        id: 'defender-info',
        type: 'info',
        title: 'Some pieces hold the whole position together',
        body: 'A defender may protect a strong square, a pinned piece, or the king itself. If you remove it, the rest of the position can collapse quickly.',
        coach: 'Coach Mira: Before attacking the target, ask what is actually defending it.',
        fen: '6k1/8/8/8/3r4/8/3Q4/3R2K1 w - - 0 1',
        highlightedSquares: [
          { square: 'd4', tone: 'danger', label: 'Defender' },
          { square: 'd8', tone: 'danger', label: 'Back rank' },
          { square: 'd1', tone: 'hint', label: 'Rook' }
        ]
      },
      {
        id: 'defender-select',
        type: 'board-task',
        title: 'Identify the defender',
        body: 'Click the black piece that is holding the file together.',
        coach: 'Coach Mira: The correct target is the piece standing between pressure and collapse.',
        objective: 'Select d4.',
        fen: '6k1/8/8/8/3r4/8/3Q4/3R2K1 w - - 0 1',
        interaction: 'select-square',
        targetSquares: ['d4'],
        highlightedSquares: [{ square: 'd4', tone: 'focus', label: 'Defender', pulse: true }],
        hint: 'It is the rook on the open d-file.',
        successMessage: 'Correct. Remove that defender and the position weakens immediately.',
        illegalReason: 'That piece is not the one holding the file together.'
      },
      {
        id: 'defender-capture',
        type: 'board-task',
        title: 'Remove the defender',
        body: 'Capture the defender with the queen from d2 to d4.',
        coach: 'Coach Mira: Exchange the defender first, then your pressure becomes real.',
        objective: 'Play d2 to d4.',
        fen: '6k1/8/8/8/3r4/8/3Q4/3R2K1 w - - 0 1',
        interaction: 'move',
        allowedMoves: ['d2d4'],
        highlightedSquares: [
          { square: 'd2', tone: 'hint', label: 'Queen' },
          { square: 'd4', tone: 'focus', label: 'Capture', pulse: true }
        ],
        hint: 'Use the queen to take the rook on the same file.',
        successMessage: 'Well done. The key defender is gone.',
        illegalReason: 'The lesson target is the defender on d4.',
        wrongStartMessage: 'Begin with the queen on d2.'
      },
      {
        id: 'defender-quiz',
        type: 'quiz',
        title: 'Mini Quiz',
        coach: 'Coach Mira: Strong tactics often begin with one simple question: who is defending?',
        question: 'Why remove a defender?',
        options: [
          { id: 'a', label: 'To make the board look cleaner' },
          { id: 'b', label: 'To take away the piece protecting an important target' },
          { id: 'c', label: 'To avoid moving active pieces' },
          { id: 'd', label: 'Because exchanges are always best' }
        ],
        correctOption: 'b',
        explanation: 'The idea is to eliminate the piece that keeps the target protected.'
      }
    ]
  },
  {
    id: 'king-and-pawn-wins',
    chapterId: 'endgames',
    order: 15,
    title: 'King And Pawn Wins',
    category: 'Endgames',
    description: 'Use your king actively and support a passed pawn all the way to promotion.',
    estimatedMinutes: 8,
    xpReward: 155,
    badge: 'Endgame Starter',
    outcomes: ['Bring the king forward', 'Support the passed pawn', 'Understand simple promotion plans'],
    steps: [
      {
        id: 'kp-info',
        type: 'info',
        title: 'The king becomes a fighting piece in the endgame',
        body: 'When queens and heavy pieces disappear, the king should become active. In king-and-pawn endings, the king often escorts the pawn to promotion.',
        coach: 'Coach Mira: Passive kings lose endgames. Active kings win them.',
        fen: '6k1/8/8/4K3/4P3/8/8/8 w - - 0 1',
        highlightedSquares: [
          { square: 'e5', tone: 'hint', label: 'King' },
          { square: 'e4', tone: 'hint', label: 'Pawn' },
          { square: 'e8', tone: 'focus', label: 'Goal' }
        ]
      },
      {
        id: 'kp-advance-king',
        type: 'board-task',
        title: 'Improve the king',
        body: 'Move the king from e5 to e6.',
        coach: 'Coach Mira: One step forward can decide the whole ending.',
        objective: 'Play e5 to e6.',
        fen: '6k1/8/8/4K3/4P3/8/8/8 w - - 0 1',
        interaction: 'move',
        allowedMoves: ['e5e6'],
        highlightedSquares: [
          { square: 'e5', tone: 'hint', label: 'King' },
          { square: 'e6', tone: 'focus', label: 'Advance', pulse: true }
        ],
        hint: 'Take space with the king before pushing too fast.',
        successMessage: 'Good. Active kings lead winning endgames.',
        illegalReason: 'This lesson wants the king to take the key square on e6.',
        wrongStartMessage: 'Start with the king on e5.'
      },
      {
        id: 'kp-pawn-push',
        type: 'board-task',
        title: 'Push with support',
        body: 'Advance the pawn from e4 to e5.',
        coach: 'Coach Mira: Once the king is placed well, the pawn can march safely.',
        objective: 'Play e4 to e5.',
        fen: '6k1/8/4K3/8/4P3/8/8/8 w - - 0 1',
        interaction: 'move',
        allowedMoves: ['e4e5'],
        highlightedSquares: [
          { square: 'e4', tone: 'hint', label: 'Pawn' },
          { square: 'e5', tone: 'focus', label: 'Push', pulse: true }
        ],
        hint: 'Now the king is far enough forward to support the pawn.',
        successMessage: 'Exactly. King first, pawn second is often the clean method.',
        illegalReason: 'Push the supported passed pawn one step to e5.',
        wrongStartMessage: 'Begin with the pawn on e4.'
      },
      {
        id: 'kp-quiz',
        type: 'quiz',
        title: 'Mini Quiz',
        coach: 'Coach Mira: Endgames reward patience and king activity.',
        question: 'What is usually true in simple king-and-pawn endings?',
        options: [
          { id: 'a', label: 'The king should stay far away' },
          { id: 'b', label: 'The king becomes an active attacking piece' },
          { id: 'c', label: 'Only pawns matter' },
          { id: 'd', label: 'Checks are impossible' }
        ],
        correctOption: 'b',
        explanation: 'In the endgame, an active king is one of your strongest assets.'
      }
    ]
  },
  {
    id: 'opposition-basics',
    chapterId: 'endgames',
    order: 16,
    title: 'Opposition Basics',
    category: 'Endgames',
    description: 'Learn the king battle where one move of waiting can win the key squares.',
    estimatedMinutes: 7,
    xpReward: 160,
    badge: 'Square Controller',
    outcomes: ['Understand direct opposition', 'Use waiting moves', 'Claim key squares'],
    steps: [
      {
        id: 'opposition-info',
        type: 'info',
        title: 'Opposition is about whose turn it is',
        body: 'When kings face each other with one square between them, the side not to move often has the advantage. That is called the opposition.',
        coach: 'Coach Mira: In king endings, tempo becomes territory.',
        fen: '8/8/4k3/8/4K3/8/8/8 w - - 0 1',
        highlightedSquares: [
          { square: 'e6', tone: 'danger', label: 'Enemy king' },
          { square: 'e4', tone: 'hint', label: 'Your king' },
          { square: 'e5', tone: 'focus', label: 'Opposition' }
        ]
      },
      {
        id: 'opposition-step',
        type: 'board-task',
        title: 'Take the opposition',
        body: 'Move the king from e3 to e4.',
        coach: 'Coach Mira: Step directly in front of the enemy king and pass the move problem back.',
        objective: 'Play e3 to e4.',
        fen: '8/8/4k3/8/8/4K3/8/8 w - - 0 1',
        interaction: 'move',
        allowedMoves: ['e3e4'],
        highlightedSquares: [
          { square: 'e3', tone: 'hint', label: 'King' },
          { square: 'e4', tone: 'focus', label: 'Opposition', pulse: true }
        ],
        hint: 'Move straight into the square between both kings.',
        successMessage: 'Correct. You seized the opposition.',
        illegalReason: 'The lesson is about direct opposition on e4.',
        wrongStartMessage: 'Begin with the king on e3.'
      },
      {
        id: 'opposition-key-square',
        type: 'board-task',
        title: 'Step around and gain ground',
        body: 'From e4, move the king to d5.',
        coach: 'Coach Mira: Once the enemy king gives way, step into the next useful square.',
        objective: 'Play e4 to d5.',
        fen: '8/5k2/8/8/4K3/8/8/8 w - - 0 1',
        interaction: 'move',
        allowedMoves: ['e4d5'],
        highlightedSquares: [
          { square: 'e4', tone: 'hint', label: 'King' },
          { square: 'd5', tone: 'focus', label: 'Gain space', pulse: true }
        ],
        hint: 'Win the side square after taking the opposition.',
        successMessage: 'Excellent. Endgame king play is all about gaining useful ground.',
        illegalReason: 'This lesson is guiding the king to d5.',
        wrongStartMessage: 'Start with the king on e4.'
      },
      {
        id: 'opposition-quiz',
        type: 'quiz',
        title: 'Mini Quiz',
        coach: 'Coach Mira: Opposition feels abstract at first, but it decides many pawn endings.',
        question: 'What usually matters most in opposition?',
        options: [
          { id: 'a', label: 'Whose move it is' },
          { id: 'b', label: 'Which king is taller' },
          { id: 'c', label: 'How many pieces are left' },
          { id: 'd', label: 'Whether queens have moved' }
        ],
        correctOption: 'a',
        explanation: 'Opposition is fundamentally a battle over tempo and move order.'
      }
    ]
  },
  {
    id: 'piece-coordination',
    chapterId: 'strategy',
    order: 17,
    title: 'Piece Coordination',
    category: 'Strategy',
    description: 'Build positions where your pieces support each other instead of working alone.',
    estimatedMinutes: 7,
    xpReward: 165,
    badge: 'Team Builder',
    outcomes: ['Connect pieces', 'Prefer harmony over random activity', 'Spot mutual support'],
    steps: [
      {
        id: 'coordination-info',
        type: 'info',
        title: 'Good pieces work together',
        body: 'A strong position is not only about one active piece. It is about pieces controlling the same area, defending each other, and supporting a shared plan.',
        coach: 'Coach Mira: One great piece can help. Three coordinated pieces can dominate.',
        fen: '6k1/8/8/8/3B4/5N2/8/6K1 w - - 0 1',
        highlightedSquares: [
          { square: 'd4', tone: 'hint', label: 'Bishop' },
          { square: 'f3', tone: 'hint', label: 'Knight' },
          { square: 'e5', tone: 'focus', label: 'Shared control' }
        ]
      },
      {
        id: 'coordination-square',
        type: 'board-task',
        title: 'Spot the shared square',
        body: 'Click the square both white pieces are helping to control.',
        coach: 'Coach Mira: Look for the square where both lines of influence meet.',
        objective: 'Select e5.',
        fen: '6k1/8/8/8/3B4/5N2/8/6K1 w - - 0 1',
        interaction: 'select-square',
        targetSquares: ['e5'],
        highlightedSquares: [{ square: 'e5', tone: 'focus', label: 'Support', pulse: true }],
        hint: 'The bishop and knight both influence the center.',
        successMessage: 'Correct. Shared control is the start of coordination.',
        illegalReason: 'That is not the main shared square in this setup.'
      },
      {
        id: 'coordination-improve',
        type: 'board-task',
        title: 'Improve the team',
        body: 'Move the bishop from d4 to e5 to take a stronger central post.',
        coach: 'Coach Mira: Strong strategy often means improving the worst piece or strengthening the central net.',
        objective: 'Play d4 to e5.',
        fen: '6k1/8/8/8/3B4/5N2/8/6K1 w - - 0 1',
        interaction: 'move',
        allowedMoves: ['d4e5'],
        highlightedSquares: [
          { square: 'd4', tone: 'hint', label: 'Bishop' },
          { square: 'e5', tone: 'focus', label: 'Central post', pulse: true }
        ],
        hint: 'Improve the bishop onto the shared square.',
        successMessage: 'Good. Now the pieces reinforce each other more naturally.',
        illegalReason: 'This lesson improves the bishop specifically to e5.',
        wrongStartMessage: 'Start with the bishop on d4.'
      },
      {
        id: 'coordination-quiz',
        type: 'quiz',
        title: 'Mini Quiz',
        coach: 'Coach Mira: Strategy gets easier when you stop asking for one magic move.',
        question: 'What is piece coordination?',
        options: [
          { id: 'a', label: 'Moving the same piece repeatedly' },
          { id: 'b', label: 'Pieces supporting the same plan and squares' },
          { id: 'c', label: 'Trading every active piece' },
          { id: 'd', label: 'Keeping all pieces on the back rank' }
        ],
        correctOption: 'b',
        explanation: 'Coordination means your pieces work together toward the same goals.'
      }
    ]
  },
  {
    id: 'weak-squares-outposts',
    chapterId: 'strategy',
    order: 18,
    title: 'Weak Squares And Outposts',
    category: 'Strategy',
    description: 'Learn why some squares cannot be chased away and how to plant pieces there.',
    estimatedMinutes: 8,
    xpReward: 170,
    badge: 'Planner',
    outcomes: ['Recognize weak squares', 'Use an outpost', 'Build a long-term plan'],
    steps: [
      {
        id: 'outpost-info',
        type: 'info',
        title: 'An outpost is a protected square the enemy cannot easily attack',
        body: 'A knight on an outpost can become a permanent headache. The best outposts sit in the center or near the enemy camp and are supported by a pawn.',
        coach: 'Coach Mira: Strategy often means improving one piece until the whole board bends around it.',
        fen: '6k1/8/8/4N3/3P4/8/8/6K1 w - - 0 1',
        highlightedSquares: [
          { square: 'e5', tone: 'focus', label: 'Outpost' },
          { square: 'd4', tone: 'hint', label: 'Support pawn' }
        ]
      },
      {
        id: 'outpost-select',
        type: 'board-task',
        title: 'Find the outpost',
        body: 'Click the strong square for the knight.',
        coach: 'Coach Mira: The best square is already protected by the pawn and sits deep in useful territory.',
        objective: 'Select e5.',
        fen: '6k1/8/8/4N3/3P4/8/8/6K1 w - - 0 1',
        interaction: 'select-square',
        targetSquares: ['e5'],
        highlightedSquares: [{ square: 'e5', tone: 'focus', label: 'Outpost', pulse: true }],
        hint: 'Look at the square protected by the pawn on d4.',
        successMessage: 'Correct. That is the kind of square a knight loves.',
        illegalReason: 'That is not the key outpost in this position.'
      },
      {
        id: 'outpost-hold',
        type: 'board-task',
        title: 'Occupy the strong square',
        body: 'Move the knight from c4 to e5.',
        coach: 'Coach Mira: Knights become monsters when they land on protected central outposts.',
        objective: 'Play c4 to e5.',
        fen: '6k1/8/8/8/2N5/8/3P4/6K1 w - - 0 1',
        interaction: 'move',
        allowedMoves: ['c4e5'],
        highlightedSquares: [
          { square: 'c4', tone: 'hint', label: 'Knight' },
          { square: 'e5', tone: 'focus', label: 'Outpost', pulse: true }
        ],
        hint: 'Jump the knight into the protected center square.',
        successMessage: 'Excellent. That knight is now posted on a long-term strong square.',
        illegalReason: 'This lesson is about planting the knight on e5.',
        wrongStartMessage: 'Begin with the knight on c4.'
      },
      {
        id: 'outpost-quiz',
        type: 'quiz',
        title: 'Mini Quiz',
        coach: 'Coach Mira: Planning improves when you start seeing good squares before good moves.',
        question: 'Why is an outpost valuable?',
        options: [
          { id: 'a', label: 'Because it guarantees checkmate immediately' },
          { id: 'b', label: 'Because a piece can sit there safely and influence many squares' },
          { id: 'c', label: 'Because it lets pawns move backward' },
          { id: 'd', label: 'Because it always wins a queen' }
        ],
        correctOption: 'b',
        explanation: 'An outpost gives a piece a secure, influential home square.'
      }
    ]
  },
  {
    id: 'rook-endgame-activity',
    chapterId: 'endgames',
    order: 19,
    title: 'Rook Endgame Activity',
    category: 'Endgames',
    description: 'Learn why active rooks belong behind passed pawns and on open files in the endgame.',
    estimatedMinutes: 8,
    xpReward: 175,
    badge: 'Active Rook',
    outcomes: ['Activate the rook', 'Use open files', 'Support passed pawns from behind'],
    steps: [
      {
        id: 'rook-endgame-info',
        type: 'info',
        title: 'Endgame rooks want space and open lines',
        body: 'In rook endings, activity usually matters more than passive defense. A rook placed behind a passed pawn can both support it and attack laterally.',
        coach: 'Coach Mira: In rook endings, the more active rook often decides the whole result.',
        fen: '6k1/8/8/2P5/8/8/3R4/6K1 w - - 0 1',
        highlightedSquares: [
          { square: 'd2', tone: 'hint', label: 'Rook' },
          { square: 'c5', tone: 'hint', label: 'Passed pawn' },
          { square: 'd8', tone: 'focus', label: 'Open file' }
        ]
      },
      {
        id: 'rook-endgame-file',
        type: 'board-task',
        title: 'Lift the rook up the file',
        body: 'Move the rook from d2 to d8.',
        coach: 'Coach Mira: Use the open file to make the rook active immediately.',
        objective: 'Play d2 to d8.',
        fen: '6k1/8/8/2P5/8/8/3R4/6K1 w - - 0 1',
        interaction: 'move',
        allowedMoves: ['d2d8'],
        highlightedSquares: [
          { square: 'd2', tone: 'hint', label: 'Start' },
          { square: 'd8', tone: 'focus', label: 'Active rook', pulse: true }
        ],
        hint: 'Climb straight up the d-file.',
        successMessage: 'Correct. The rook is now far more active.',
        illegalReason: 'The lesson goal is rook activity on the open d-file.',
        wrongStartMessage: 'Start with the rook on d2.'
      },
      {
        id: 'rook-endgame-behind-pawn',
        type: 'board-task',
        title: 'Stay behind the passed pawn',
        body: 'Move the rook from d1 to d6 so it stays behind the pawn and supports it.',
        coach: 'Coach Mira: Behind the pawn is a classic rook ending rule.',
        objective: 'Play d1 to d6.',
        fen: '6k1/3P4/8/8/8/8/8/3R2K1 w - - 0 1',
        interaction: 'move',
        allowedMoves: ['d1d6'],
        highlightedSquares: [
          { square: 'd1', tone: 'hint', label: 'Rook' },
          { square: 'd6', tone: 'focus', label: 'Behind pawn', pulse: true }
        ],
        hint: 'Place the rook on the same file as the pawn, behind it.',
        successMessage: 'Exactly. The rook now supports the pawn from behind.',
        illegalReason: 'This ending lesson wants the rook on d6.',
        wrongStartMessage: 'Begin with the rook on d1.'
      },
      {
        id: 'rook-endgame-quiz',
        type: 'quiz',
        title: 'Mini Quiz',
        coach: 'Coach Mira: Endgame rules matter most when they place your pieces on useful squares.',
        question: 'What usually matters most in rook endings?',
        options: [
          { id: 'a', label: 'Keeping the rook on the back rank forever' },
          { id: 'b', label: 'Rook activity and open lines' },
          { id: 'c', label: 'Avoiding every exchange' },
          { id: 'd', label: 'Ignoring passed pawns' }
        ],
        correctOption: 'b',
        explanation: 'Active rooks on open files are one of the core ideas of rook endings.'
      }
    ]
  },
  {
    id: 'breakthrough-pawns',
    chapterId: 'endgames',
    order: 20,
    title: 'Pawn Breakthroughs',
    category: 'Endgames',
    description: 'See how one pawn sacrifice can open a path for another pawn to queen.',
    estimatedMinutes: 8,
    xpReward: 180,
    badge: 'Breaker Pawn',
    outcomes: ['Open a route for promotion', 'Use sacrifice with purpose', 'Calculate simple pawn races'],
    steps: [
      {
        id: 'breakthrough-info',
        type: 'info',
        title: 'Sometimes one pawn must disappear so another can run',
        body: 'A pawn breakthrough happens when you sacrifice one pawn to destroy the blocking structure, letting another pawn race forward.',
        coach: 'Coach Mira: Material is not the only thing that matters. Sometimes structure matters more.',
        fen: '7k/8/8/8/2PP4/2pp4/8/7K w - - 0 1',
        highlightedSquares: [
          { square: 'c4', tone: 'hint', label: 'Pawn' },
          { square: 'd4', tone: 'hint', label: 'Pawn' },
          { square: 'c3', tone: 'danger', label: 'Blocker' }
        ]
      },
      {
        id: 'breakthrough-open',
        type: 'board-task',
        title: 'Open the path',
        body: 'Play c4 to c5.',
        coach: 'Coach Mira: The first pawn push challenges the whole blocking chain.',
        objective: 'Play c4 to c5.',
        fen: '7k/8/8/8/2PP4/2pp4/8/7K w - - 0 1',
        interaction: 'move',
        allowedMoves: ['c4c5'],
        highlightedSquares: [
          { square: 'c4', tone: 'hint', label: 'Start' },
          { square: 'c5', tone: 'focus', label: 'Breakthrough', pulse: true }
        ],
        hint: 'Push the c-pawn one step to challenge the structure.',
        successMessage: 'Good. The pawn structure is starting to change.',
        illegalReason: 'This lesson starts the breakthrough with c4 to c5.',
        wrongStartMessage: 'Begin with the pawn on c4.'
      },
      {
        id: 'breakthrough-runner',
        type: 'board-task',
        title: 'Send the runner through',
        body: 'With the path open, play d4 to d5.',
        coach: 'Coach Mira: After the structure cracks, the surviving pawn must run immediately.',
        objective: 'Play d4 to d5.',
        fen: '7k/8/8/2P5/3P4/2pp4/8/7K w - - 0 1',
        interaction: 'move',
        allowedMoves: ['d4d5'],
        highlightedSquares: [
          { square: 'd4', tone: 'hint', label: 'Runner' },
          { square: 'd5', tone: 'focus', label: 'Advance', pulse: true }
        ],
        hint: 'The remaining pawn must take space fast.',
        successMessage: 'Exactly. The breakthrough works because the second pawn becomes free.',
        illegalReason: 'The lesson continuation is d4 to d5.',
        wrongStartMessage: 'Begin with the pawn on d4.'
      },
      {
        id: 'breakthrough-quiz',
        type: 'quiz',
        title: 'Mini Quiz',
        coach: 'Coach Mira: Pawn endings reward precise structure play.',
        question: 'What is the point of a pawn breakthrough?',
        options: [
          { id: 'a', label: 'To lose pawns for no reason' },
          { id: 'b', label: 'To open a route for another pawn to advance' },
          { id: 'c', label: 'To bring your king backward' },
          { id: 'd', label: 'To force stalemate immediately' }
        ],
        correctOption: 'b',
        explanation: 'A breakthrough sacrifices structure in one place to create a winning pawn elsewhere.'
      }
    ]
  },
  {
    id: 'bishop-vs-knight-plans',
    chapterId: 'strategy',
    order: 21,
    title: 'Bishop Vs Knight Plans',
    category: 'Strategy',
    description: 'Understand when bishops love open boards and knights love locked structures.',
    estimatedMinutes: 8,
    xpReward: 185,
    badge: 'Minor Piece Judge',
    outcomes: ['Compare bishops and knights', 'Read open versus closed positions', 'Choose the better plan'],
    steps: [
      {
        id: 'minor-piece-info',
        type: 'info',
        title: 'Open lines help bishops, blocked lines help knights',
        body: 'Bishops shine when diagonals are open. Knights shine when pawn chains block the board and create fixed outposts.',
        coach: 'Coach Mira: Good strategy begins with understanding which piece belongs to the position.',
        fen: '6k1/8/3p4/3P4/2N5/8/2B5/6K1 w - - 0 1',
        highlightedSquares: [
          { square: 'c4', tone: 'hint', label: 'Knight' },
          { square: 'c2', tone: 'hint', label: 'Bishop' },
          { square: 'd5', tone: 'focus', label: 'Closed center' }
        ]
      },
      {
        id: 'minor-piece-square',
        type: 'board-task',
        title: 'Find the stronger piece square',
        body: 'Click the square showing why the knight is strong in this closed structure.',
        coach: 'Coach Mira: In blocked positions, a central outpost often belongs to the knight.',
        objective: 'Select e5.',
        fen: '6k1/8/3p4/3P4/2N5/8/2B5/6K1 w - - 0 1',
        interaction: 'select-square',
        targetSquares: ['e5'],
        highlightedSquares: [{ square: 'e5', tone: 'focus', label: 'Knight post', pulse: true }],
        hint: 'Look for the central square the knight would love to occupy.',
        successMessage: 'Correct. Closed positions often create ideal knight squares.',
        illegalReason: 'That is not the key outpost for the knight here.'
      },
      {
        id: 'minor-piece-improve',
        type: 'board-task',
        title: 'Improve the knight',
        body: 'Move the knight from c4 to e5.',
        coach: 'Coach Mira: Put the right piece on the right square.',
        objective: 'Play c4 to e5.',
        fen: '6k1/8/3p4/3P4/2N5/8/2B5/6K1 w - - 0 1',
        interaction: 'move',
        allowedMoves: ['c4e5'],
        highlightedSquares: [
          { square: 'c4', tone: 'hint', label: 'Knight' },
          { square: 'e5', tone: 'focus', label: 'Outpost', pulse: true }
        ],
        hint: 'Jump into the stable central outpost.',
        successMessage: 'Exactly. The plan matches the structure now.',
        illegalReason: 'This strategy lesson improves the knight to e5.',
        wrongStartMessage: 'Begin with the knight on c4.'
      },
      {
        id: 'minor-piece-quiz',
        type: 'quiz',
        title: 'Mini Quiz',
        coach: 'Coach Mira: Piece quality depends on the position, not just the piece name.',
        question: 'Which piece usually improves in a closed position?',
        options: [
          { id: 'a', label: 'Bishop on a blocked diagonal' },
          { id: 'b', label: 'Knight with stable central outposts' },
          { id: 'c', label: 'Rook trapped behind pawns' },
          { id: 'd', label: 'Queen without targets' }
        ],
        correctOption: 'b',
        explanation: 'Knights often become stronger when pawn chains block the board.'
      }
    ]
  },
  {
    id: 'open-file-pressure',
    chapterId: 'strategy',
    order: 22,
    title: 'Open File Pressure',
    category: 'Strategy',
    description: 'Use rooks and queens on open files to build long-term pressure against weaknesses.',
    estimatedMinutes: 8,
    xpReward: 185,
    badge: 'File Master',
    outcomes: ['Recognize open files', 'Occupy them first', 'Turn files into pressure'],
    steps: [
      {
        id: 'open-file-info',
        type: 'info',
        title: 'Open files are highways for heavy pieces',
        body: 'Rooks and queens become stronger when pawns are gone from a file. Control of an open file often leads to infiltration on the seventh rank.',
        coach: 'Coach Mira: If you see an open file, you should immediately ask which rook gets there first.',
        fen: '6k1/8/8/8/8/8/3R4/3Q2K1 w - - 0 1',
        highlightedSquares: [
          { square: 'd2', tone: 'hint', label: 'Rook' },
          { square: 'd1', tone: 'hint', label: 'Queen' },
          { square: 'd7', tone: 'focus', label: 'Invasion' }
        ]
      },
      {
        id: 'open-file-select',
        type: 'board-task',
        title: 'Find the target rank',
        body: 'Click the ideal invasion square on the open file.',
        coach: 'Coach Mira: Heavy pieces love the seventh rank once the file opens.',
        objective: 'Select d7.',
        fen: '6k1/8/8/8/8/8/3R4/3Q2K1 w - - 0 1',
        interaction: 'select-square',
        targetSquares: ['d7'],
        highlightedSquares: [{ square: 'd7', tone: 'focus', label: 'Invasion', pulse: true }],
        hint: 'Stay on the d-file and look near the enemy king side of the board.',
        successMessage: 'Correct. The seventh rank is often the pressure point.',
        illegalReason: 'That is not the main invasion square for this file.'
      },
      {
        id: 'open-file-rook',
        type: 'board-task',
        title: 'Occupy the file',
        body: 'Move the rook from d2 to d7.',
        coach: 'Coach Mira: The first rook to the file often sets the whole plan.',
        objective: 'Play d2 to d7.',
        fen: '6k1/8/8/8/8/8/3R4/3Q2K1 w - - 0 1',
        interaction: 'move',
        allowedMoves: ['d2d7'],
        highlightedSquares: [
          { square: 'd2', tone: 'hint', label: 'Rook' },
          { square: 'd7', tone: 'focus', label: 'Pressure', pulse: true }
        ],
        hint: 'Travel straight up the open file.',
        successMessage: 'Excellent. The rook now applies real pressure.',
        illegalReason: 'This lesson is about rook occupation of d7.',
        wrongStartMessage: 'Begin with the rook on d2.'
      },
      {
        id: 'open-file-quiz',
        type: 'quiz',
        title: 'Mini Quiz',
        coach: 'Coach Mira: Strategic pressure usually begins with space and lines.',
        question: 'Why are open files valuable?',
        options: [
          { id: 'a', label: 'They stop rooks from moving' },
          { id: 'b', label: 'They give heavy pieces direct routes into the position' },
          { id: 'c', label: 'They protect every pawn automatically' },
          { id: 'd', label: 'They only matter in openings' }
        ],
        correctOption: 'b',
        explanation: 'Open files give rooks and queens direct access to active squares.'
      }
    ]
  },
  {
    id: 'good-bad-bishop',
    chapterId: 'strategy',
    order: 23,
    title: 'Good Bishop, Bad Bishop',
    category: 'Strategy',
    description: 'See how your own pawns can either help a bishop breathe or trap it behind its own chain.',
    estimatedMinutes: 8,
    xpReward: 190,
    badge: 'Diagonal Judge',
    outcomes: ['Evaluate your bishop', 'Understand pawn color complexes', 'Choose useful improvements'],
    steps: [
      {
        id: 'bad-bishop-info',
        type: 'info',
        title: 'A bishop blocked by its own pawns becomes bad',
        body: 'If your bishop sits on the same color as a fixed pawn chain, its diagonals can disappear. A good bishop works on open diagonals and attacks opposite-color weaknesses.',
        coach: 'Coach Mira: Do not judge bishops by name. Judge them by the pawns around them.',
        fen: '6k1/8/8/8/2P5/3P4/2B5/6K1 w - - 0 1',
        highlightedSquares: [
          { square: 'c2', tone: 'hint', label: 'Bishop' },
          { square: 'c4', tone: 'danger', label: 'Pawn chain' },
          { square: 'd3', tone: 'danger', label: 'Pawn chain' }
        ]
      },
      {
        id: 'bad-bishop-select',
        type: 'board-task',
        title: 'Identify the blocked bishop line',
        body: 'Click the pawn square that shows why the bishop is cramped.',
        coach: 'Coach Mira: The bishop is stuck because its own pawns share its color complex.',
        objective: 'Select d3.',
        fen: '6k1/8/8/8/2P5/3P4/2B5/6K1 w - - 0 1',
        interaction: 'select-square',
        targetSquares: ['d3'],
        highlightedSquares: [{ square: 'd3', tone: 'focus', label: 'Blocked line', pulse: true }],
        hint: 'Look at the pawn directly choking the bishop’s diagonal.',
        successMessage: 'Correct. That pawn helps explain why the bishop is limited.',
        illegalReason: 'That square is not the key blocker in this lesson.'
      },
      {
        id: 'bad-bishop-improve',
        type: 'board-task',
        title: 'Improve the bishop',
        body: 'Move the bishop from c2 to b1 to open a longer diagonal.',
        coach: 'Coach Mira: When the structure is fixed, sometimes the bishop needs a new diagonal.',
        objective: 'Play c2 to b1.',
        fen: '6k1/8/8/8/2P5/3P4/2B5/6K1 w - - 0 1',
        interaction: 'move',
        allowedMoves: ['c2b1'],
        highlightedSquares: [
          { square: 'c2', tone: 'hint', label: 'Bishop' },
          { square: 'b1', tone: 'focus', label: 'Long diagonal', pulse: true }
        ],
        hint: 'Retreat to a square with more breathing room.',
        successMessage: 'Good. Better diagonals make for a better bishop.',
        illegalReason: 'The intended improvement square is b1.',
        wrongStartMessage: 'Begin with the bishop on c2.'
      },
      {
        id: 'bad-bishop-quiz',
        type: 'quiz',
        title: 'Mini Quiz',
        coach: 'Coach Mira: Strategic judgment starts with honest piece evaluation.',
        question: 'What often makes a bishop bad?',
        options: [
          { id: 'a', label: 'It stands near the king' },
          { id: 'b', label: 'Its own pawns block the same color squares' },
          { id: 'c', label: 'It can move diagonally' },
          { id: 'd', label: 'It has not captured yet' }
        ],
        correctOption: 'b',
        explanation: 'A bishop becomes bad when its own pawn structure shuts down its color complex.'
      }
    ]
  },
  {
    id: 'pawn-chain-plans',
    chapterId: 'strategy',
    order: 24,
    title: 'Pawn Chain Plans',
    category: 'Strategy',
    description: 'Learn to read the base and head of the pawn chain before deciding where to play.',
    estimatedMinutes: 8,
    xpReward: 190,
    badge: 'Structure Reader',
    outcomes: ['Find the pawn chain base', 'Attack the right side of the chain', 'Build plans from structure'],
    steps: [
      {
        id: 'pawn-chain-info',
        type: 'info',
        title: 'Every pawn chain has a head and a base',
        body: 'The head points toward space. The base is the foundation holding the structure together. Good plans often attack the base instead of the advanced pawn.',
        coach: 'Coach Mira: Structure tells you where to play long before tactics appear.',
        fen: '6k1/8/8/4p3/3P4/2P5/8/6K1 w - - 0 1',
        highlightedSquares: [
          { square: 'd4', tone: 'hint', label: 'Head' },
          { square: 'c3', tone: 'focus', label: 'Base' }
        ]
      },
      {
        id: 'pawn-chain-base',
        type: 'board-task',
        title: 'Find the base',
        body: 'Click the base of the white pawn chain.',
        coach: 'Coach Mira: Attack plans often begin by identifying the pawn that supports the rest.',
        objective: 'Select c3.',
        fen: '6k1/8/8/4p3/3P4/2P5/8/6K1 w - - 0 1',
        interaction: 'select-square',
        targetSquares: ['c3'],
        highlightedSquares: [{ square: 'c3', tone: 'focus', label: 'Base', pulse: true }],
        hint: 'Look at the pawn holding up the advanced pawn on d4.',
        successMessage: 'Correct. That pawn is the structural base.',
        illegalReason: 'That is not the base of the chain.'
      },
      {
        id: 'pawn-chain-advance',
        type: 'board-task',
        title: 'Strengthen the chain',
        body: 'Move the king from g1 to f2 to support the structure.',
        coach: 'Coach Mira: Sometimes the best plan is to reinforce the chain before pushing further.',
        objective: 'Play g1 to f2.',
        fen: '6k1/8/8/4p3/3P4/2P5/8/6K1 w - - 0 1',
        interaction: 'move',
        allowedMoves: ['g1f2'],
        highlightedSquares: [
          { square: 'g1', tone: 'hint', label: 'King' },
          { square: 'f2', tone: 'focus', label: 'Support', pulse: true }
        ],
        hint: 'Central king support can make pawn chains harder to break.',
        successMessage: 'Good. Plans around structure often begin with support moves.',
        illegalReason: 'This lesson improves king support to f2.',
        wrongStartMessage: 'Begin with the king on g1.'
      },
      {
        id: 'pawn-chain-quiz',
        type: 'quiz',
        title: 'Mini Quiz',
        coach: 'Coach Mira: Pawns shape everything, even when nothing tactical is happening yet.',
        question: 'Which pawn in a chain is often the best target?',
        options: [
          { id: 'a', label: 'The base' },
          { id: 'b', label: 'The king pawn always' },
          { id: 'c', label: 'The pawn farthest from the fight' },
          { id: 'd', label: 'Any pawn at random' }
        ],
        correctOption: 'a',
        explanation: 'Attacking the base can undermine the entire pawn chain.'
      }
    ]
  },
  {
    id: 'space-advantage',
    chapterId: 'strategy',
    order: 25,
    title: 'Playing With Space',
    category: 'Strategy',
    description: 'Use your extra room sensibly by improving pieces and avoiding unnecessary pawn rushes.',
    estimatedMinutes: 8,
    xpReward: 195,
    badge: 'Space Keeper',
    outcomes: ['Understand space advantage', 'Improve pieces behind the space', 'Avoid overextension'],
    steps: [
      {
        id: 'space-info',
        type: 'info',
        title: 'Space is useful only if your pieces can use it',
        body: 'More advanced pawns give you more room, but they also create weaknesses if pushed without support. Space should help your pieces improve first.',
        coach: 'Coach Mira: Space is not a finish line. It is a platform for better piece placement.',
        fen: '6k1/8/3P4/4P3/8/5N2/8/6K1 w - - 0 1',
        highlightedSquares: [
          { square: 'd6', tone: 'hint', label: 'Space pawn' },
          { square: 'e5', tone: 'hint', label: 'Space pawn' },
          { square: 'f3', tone: 'focus', label: 'Piece to improve' }
        ]
      },
      {
        id: 'space-piece-square',
        type: 'board-task',
        title: 'Find the improving square',
        body: 'Click the square where the knight should go to use the space better.',
        coach: 'Coach Mira: More room means you can improve pieces deeper in the board.',
        objective: 'Select g5.',
        fen: '6k1/8/3P4/4P3/8/5N2/8/6K1 w - - 0 1',
        interaction: 'select-square',
        targetSquares: ['g5'],
        highlightedSquares: [{ square: 'g5', tone: 'focus', label: 'Use space', pulse: true }],
        hint: 'The knight wants to jump forward into the extra room.',
        successMessage: 'Correct. Space should improve your pieces, not just your pawns.',
        illegalReason: 'That square does not make the best use of the extra space here.'
      },
      {
        id: 'space-piece-move',
        type: 'board-task',
        title: 'Improve the knight',
        body: 'Move the knight from f3 to g5.',
        coach: 'Coach Mira: Use the available room to make pieces more active.',
        objective: 'Play f3 to g5.',
        fen: '6k1/8/3P4/4P3/8/5N2/8/6K1 w - - 0 1',
        interaction: 'move',
        allowedMoves: ['f3g5'],
        highlightedSquares: [
          { square: 'f3', tone: 'hint', label: 'Knight' },
          { square: 'g5', tone: 'focus', label: 'Active square', pulse: true }
        ],
        hint: 'Use the extra room to place the knight more aggressively.',
        successMessage: 'Exactly. Space pays off only when your pieces occupy it.',
        illegalReason: 'The lesson improvement move is Nf3-g5.',
        wrongStartMessage: 'Begin with the knight on f3.'
      },
      {
        id: 'space-quiz',
        type: 'quiz',
        title: 'Mini Quiz',
        coach: 'Coach Mira: The best players turn space into better squares, not just bigger shapes.',
        question: 'What is the best use of a space advantage?',
        options: [
          { id: 'a', label: 'Push every pawn blindly' },
          { id: 'b', label: 'Improve pieces behind the advanced pawns' },
          { id: 'c', label: 'Avoid moving pieces' },
          { id: 'd', label: 'Trade queens immediately every time' }
        ],
        correctOption: 'b',
        explanation: 'Space is most useful when it gives your pieces better squares and more freedom.'
      }
    ]
  },
  {
    id: 'candidate-moves',
    chapterId: 'strategy',
    order: 26,
    title: 'Candidate Moves',
    category: 'Strategy',
    description: 'Train the habit of listing good options before committing to one move.',
    estimatedMinutes: 7,
    xpReward: 195,
    badge: 'Think First',
    outcomes: ['Pause before moving', 'Compare strong options', 'Choose a plan with reason'],
    steps: [
      {
        id: 'candidate-info',
        type: 'info',
        title: 'Strong players do not jump at the first move they see',
        body: 'Candidate moves are the small set of serious options worth calculating. Building that shortlist keeps your thinking organized.',
        coach: 'Coach Mira: First look for forcing moves, then improving moves, then plans.',
        fen: '6k1/8/8/8/3Q4/5N2/8/6K1 w - - 0 1',
        highlightedSquares: [
          { square: 'd4', tone: 'hint', label: 'Queen' },
          { square: 'f3', tone: 'hint', label: 'Knight' },
          { square: 'd8', tone: 'focus', label: 'Candidate' }
        ]
      },
      {
        id: 'candidate-select',
        type: 'board-task',
        title: 'Find one serious candidate',
        body: 'Click the forcing square for the queen.',
        coach: 'Coach Mira: Good candidates usually improve activity or create a direct threat.',
        objective: 'Select d8.',
        fen: '6k1/8/8/8/3Q4/5N2/8/6K1 w - - 0 1',
        interaction: 'select-square',
        targetSquares: ['d8'],
        highlightedSquares: [{ square: 'd8', tone: 'focus', label: 'Forcing move', pulse: true }],
        hint: 'The queen can invade along the open file.',
        successMessage: 'Correct. That is a genuine candidate move.',
        illegalReason: 'That square is not the main forcing candidate in this position.'
      },
      {
        id: 'candidate-play',
        type: 'board-task',
        title: 'Play the candidate',
        body: 'Move the queen from d4 to d8.',
        coach: 'Coach Mira: This is the kind of forcing move you want on your shortlist.',
        objective: 'Play d4 to d8.',
        fen: '6k1/8/8/8/3Q4/5N2/8/6K1 w - - 0 1',
        interaction: 'move',
        allowedMoves: ['d4d8'],
        highlightedSquares: [
          { square: 'd4', tone: 'hint', label: 'Queen' },
          { square: 'd8', tone: 'focus', label: 'Candidate', pulse: true }
        ],
        hint: 'Play the most forcing queen move on the file.',
        successMessage: 'Exactly. Candidate move selection keeps calculation clean.',
        illegalReason: 'This thinking lesson is centered on Qd8.',
        wrongStartMessage: 'Begin with the queen on d4.'
      },
      {
        id: 'candidate-quiz',
        type: 'quiz',
        title: 'Mini Quiz',
        coach: 'Coach Mira: Better decisions begin with better options.',
        question: 'What is a candidate move?',
        options: [
          { id: 'a', label: 'Any random move you notice first' },
          { id: 'b', label: 'A serious option worth calculating' },
          { id: 'c', label: 'Only a king move' },
          { id: 'd', label: 'A move you make without thinking' }
        ],
        correctOption: 'b',
        explanation: 'A candidate move is a credible option you intentionally compare with others.'
      }
    ]
  },
  {
    id: 'prophylaxis-basics',
    chapterId: 'strategy',
    order: 27,
    title: 'Prophylaxis Basics',
    category: 'Strategy',
    description: 'Learn to ask what your opponent wants before deciding your own next move.',
    estimatedMinutes: 7,
    xpReward: 200,
    badge: 'Preventer',
    outcomes: ['Think about the opponent plan', 'Make useful preventive moves', 'Improve safety without panic'],
    steps: [
      {
        id: 'prophylaxis-info',
        type: 'info',
        title: 'Strong moves sometimes prevent threats before they happen',
        body: 'Prophylaxis means anticipating the opponent’s plan and stopping it early. It often looks quiet, but it can make later play much easier.',
        coach: 'Coach Mira: Ask what your opponent wants, then make that idea harder to achieve.',
        fen: '6k1/8/8/8/8/5r2/6P1/6K1 w - - 0 1',
        highlightedSquares: [
          { square: 'f3', tone: 'danger', label: 'Enemy rook' },
          { square: 'g2', tone: 'hint', label: 'Pawn target' },
          { square: 'h2', tone: 'focus', label: 'Preventive square' }
        ]
      },
      {
        id: 'prophylaxis-select',
        type: 'board-task',
        title: 'Spot the preventive move',
        body: 'Click the square where the king can step to reduce the rook pressure.',
        coach: 'Coach Mira: A small king move can often remove the target or improve safety.',
        objective: 'Select h2.',
        fen: '6k1/8/8/8/8/5r2/6P1/6K1 w - - 0 1',
        interaction: 'select-square',
        targetSquares: ['h2'],
        highlightedSquares: [{ square: 'h2', tone: 'focus', label: 'Prevent', pulse: true }],
        hint: 'Move away from the rook line and support the pawn at the same time.',
        successMessage: 'Correct. Prophylaxis often looks simple from the outside.',
        illegalReason: 'That is not the main preventive square here.'
      },
      {
        id: 'prophylaxis-play',
        type: 'board-task',
        title: 'Play the preventive move',
        body: 'Move the king from g1 to h2.',
        coach: 'Coach Mira: Solve tomorrow’s problem before it becomes today’s crisis.',
        objective: 'Play g1 to h2.',
        fen: '6k1/8/8/8/8/5r2/6P1/6K1 w - - 0 1',
        interaction: 'move',
        allowedMoves: ['g1h2'],
        highlightedSquares: [
          { square: 'g1', tone: 'hint', label: 'King' },
          { square: 'h2', tone: 'focus', label: 'Safer square', pulse: true }
        ],
        hint: 'A king step can be a strategic move, not just a forced one.',
        successMessage: 'Good. Prevention is one of the quiet skills that wins games.',
        illegalReason: 'This lesson improves the king with Kh2.',
        wrongStartMessage: 'Begin with the king on g1.'
      },
      {
        id: 'prophylaxis-quiz',
        type: 'quiz',
        title: 'Mini Quiz',
        coach: 'Coach Mira: Quiet strategic moves often separate improving players from impulsive ones.',
        question: 'What is prophylaxis in chess?',
        options: [
          { id: 'a', label: 'A move that anticipates and limits the opponent plan' },
          { id: 'b', label: 'A sacrifice for checkmate every time' },
          { id: 'c', label: 'Only a pawn promotion rule' },
          { id: 'd', label: 'Ignoring the opponent completely' }
        ],
        correctOption: 'a',
        explanation: 'Prophylaxis means preventing or reducing the opponent’s best ideas ahead of time.'
      }
    ]
  },
  {
    id: 'mating-net-basics',
    chapterId: 'tactics',
    order: 28,
    title: 'Mating Net Basics',
    category: 'Tactics',
    description: 'Learn to restrict the enemy king first and only then finish the attack.',
    estimatedMinutes: 8,
    xpReward: 205,
    badge: 'Net Builder',
    outcomes: ['Restrict king squares', 'Coordinate attackers', 'Recognize mating net patterns'],
    steps: [
      {
        id: 'net-info',
        type: 'info',
        title: 'A mating net is built before mate arrives',
        body: 'Checkmate is often the final result of earlier restriction. When the king loses safe squares, every attacking piece becomes stronger.',
        coach: 'Coach Mira: Do not only look for checks. Look for moves that remove the king’s exits.',
        fen: '6k1/6pp/8/8/8/6Q1/6PP/6K1 w - - 0 1',
        highlightedSquares: [
          { square: 'g8', tone: 'danger', label: 'King' },
          { square: 'g3', tone: 'hint', label: 'Queen' },
          { square: 'b8', tone: 'focus', label: 'Escape squares matter' }
        ]
      },
      {
        id: 'net-square',
        type: 'board-task',
        title: 'Find the restricting square',
        body: 'Click the square where the queen gives check and reduces the king’s space.',
        coach: 'Coach Mira: The best move both checks and shrinks the escape box.',
        objective: 'Select b8.',
        fen: '6k1/6pp/8/8/8/6Q1/6PP/6K1 w - - 0 1',
        interaction: 'select-square',
        targetSquares: ['b8'],
        highlightedSquares: [{ square: 'b8', tone: 'focus', label: 'Net square', pulse: true }],
        hint: 'Look for a queen line that would trap the king from far away.',
        successMessage: 'Correct. Restriction is the heart of the mating net.',
        illegalReason: 'That is not the main net-building square here.'
      },
      {
        id: 'net-move',
        type: 'board-task',
        title: 'Begin the net',
        body: 'Move the queen from g3 to b8.',
        coach: 'Coach Mira: Build the cage first, and the finish becomes easier.',
        objective: 'Play g3 to b8.',
        fen: '6k1/6pp/8/8/8/6Q1/6PP/6K1 w - - 0 1',
        interaction: 'move',
        allowedMoves: ['g3b8'],
        highlightedSquares: [
          { square: 'g3', tone: 'hint', label: 'Queen' },
          { square: 'b8', tone: 'focus', label: 'Net', pulse: true }
        ],
        hint: 'Use the long diagonal to restrict the king.',
        successMessage: 'Exactly. The king now has fewer safe squares.',
        illegalReason: 'The mating net begins with Qb8.',
        wrongStartMessage: 'Begin with the queen on g3.'
      },
      {
        id: 'net-quiz',
        type: 'quiz',
        title: 'Mini Quiz',
        coach: 'Coach Mira: Great attacks often feel simple after the king loses room.',
        question: 'What is the first goal of a mating net?',
        options: [
          { id: 'a', label: 'Trade queens immediately' },
          { id: 'b', label: 'Reduce the king’s safe escape squares' },
          { id: 'c', label: 'Move every pawn forward' },
          { id: 'd', label: 'Ignore your own pieces' }
        ],
        correctOption: 'b',
        explanation: 'Mating nets work by shrinking the king’s available safe squares.'
      }
    ]
  },
  {
    id: 'deflection-tactics',
    chapterId: 'tactics',
    order: 29,
    title: 'Deflection Tactics',
    category: 'Tactics',
    description: 'Pull a defending piece away from its job so the real target becomes loose.',
    estimatedMinutes: 8,
    xpReward: 210,
    badge: 'Deflector',
    outcomes: ['Recognize overloaded defenders', 'Pull pieces off key squares', 'Win material after deflection'],
    steps: [
      {
        id: 'deflection-info',
        type: 'info',
        title: 'Deflection means dragging a piece away from a critical duty',
        body: 'If one piece guards something important, you can sometimes attack that piece so it must move away. Once it leaves, the target behind it falls.',
        coach: 'Coach Mira: Deflection works because the defender cannot do two jobs from two places at once.',
        fen: '6k1/8/8/8/8/8/3Q4/3Rr1K1 w - - 0 1',
        highlightedSquares: [
          { square: 'e1', tone: 'danger', label: 'Defender' },
          { square: 'd1', tone: 'hint', label: 'Rook' },
          { square: 'd8', tone: 'focus', label: 'Target behind' }
        ]
      },
      {
        id: 'deflection-square',
        type: 'board-task',
        title: 'Find the deflection target',
        body: 'Click the piece that must be pulled away.',
        coach: 'Coach Mira: The right target is the defender doing the important job right now.',
        objective: 'Select e1.',
        fen: '6k1/8/8/8/8/8/3Q4/3Rr1K1 w - - 0 1',
        interaction: 'select-square',
        targetSquares: ['e1'],
        highlightedSquares: [{ square: 'e1', tone: 'focus', label: 'Deflect', pulse: true }],
        hint: 'It is the rook on e1.',
        successMessage: 'Correct. That is the defender to deflect.',
        illegalReason: 'That is not the piece doing the key defensive job.'
      },
      {
        id: 'deflection-move',
        type: 'board-task',
        title: 'Play the deflection',
        body: 'Move the queen from d2 to e1 and capture the defender.',
        coach: 'Coach Mira: Once the defender is forced away, the real target becomes loose.',
        objective: 'Play d2 to e1.',
        fen: '6k1/8/8/8/8/8/3Q4/3Rr1K1 w - - 0 1',
        interaction: 'move',
        allowedMoves: ['d2e1'],
        highlightedSquares: [
          { square: 'd2', tone: 'hint', label: 'Queen' },
          { square: 'e1', tone: 'focus', label: 'Capture', pulse: true }
        ],
        hint: 'Use the queen to remove the defender directly.',
        successMessage: 'Excellent. The defender is gone and the position collapses.',
        illegalReason: 'This deflection tactic starts with Qe1.',
        wrongStartMessage: 'Begin with the queen on d2.'
      },
      {
        id: 'deflection-quiz',
        type: 'quiz',
        title: 'Mini Quiz',
        coach: 'Coach Mira: Many tactical motifs are really about piece duties and overload.',
        question: 'What is deflection?',
        options: [
          { id: 'a', label: 'Forcing a defending piece away from an important duty' },
          { id: 'b', label: 'Moving your king to the corner' },
          { id: 'c', label: 'Trading pawns on both wings' },
          { id: 'd', label: 'Ignoring the defended target' }
        ],
        correctOption: 'a',
        explanation: 'Deflection drags a key defender away so another target can be won.'
      }
    ]
  },
  {
    id: 'calculation-ladder',
    chapterId: 'tactics',
    order: 30,
    title: 'Calculation Ladder',
    category: 'Tactics',
    description: 'Practice calculating in order: checks, captures, threats, and only then quiet improvements.',
    estimatedMinutes: 9,
    xpReward: 220,
    badge: 'Calculator',
    outcomes: ['Calculate forcing moves first', 'Organize your search', 'Reduce random blunders'],
    steps: [
      {
        id: 'calculation-info',
        type: 'info',
        title: 'Checks, captures, threats',
        body: 'A simple calculation ladder starts by scanning checks, then captures, then threats. That order helps you notice forcing ideas before drifting into random moves.',
        coach: 'Coach Mira: Good calculation is often just good order.',
        fen: '6k1/8/8/8/3Q4/8/8/6K1 w - - 0 1',
        highlightedSquares: [
          { square: 'd4', tone: 'hint', label: 'Queen' },
          { square: 'd8', tone: 'focus', label: 'Check first' },
          { square: 'g8', tone: 'danger', label: 'King' }
        ]
      },
      {
        id: 'calculation-first-check',
        type: 'board-task',
        title: 'Find the first forcing move',
        body: 'Click the checking square the queen should consider first.',
        coach: 'Coach Mira: The first scan is always for checks.',
        objective: 'Select d8.',
        fen: '6k1/8/8/8/3Q4/8/8/6K1 w - - 0 1',
        interaction: 'select-square',
        targetSquares: ['d8'],
        highlightedSquares: [{ square: 'd8', tone: 'focus', label: 'Check', pulse: true }],
        hint: 'Stay on the file and look for the forcing queen move.',
        successMessage: 'Correct. Checks come first in the calculation ladder.',
        illegalReason: 'That is not the main checking square here.'
      },
      {
        id: 'calculation-play-check',
        type: 'board-task',
        title: 'Play the forcing move',
        body: 'Move the queen from d4 to d8.',
        coach: 'Coach Mira: Start your search with the move that demands an answer.',
        objective: 'Play d4 to d8.',
        fen: '6k1/8/8/8/3Q4/8/8/6K1 w - - 0 1',
        interaction: 'move',
        allowedMoves: ['d4d8'],
        highlightedSquares: [
          { square: 'd4', tone: 'hint', label: 'Queen' },
          { square: 'd8', tone: 'focus', label: 'Forcing move', pulse: true }
        ],
        hint: 'Lead with the checking move.',
        successMessage: 'Exactly. Organized calculation starts with forcing ideas.',
        illegalReason: 'This lesson wants the queen to give check on d8.',
        wrongStartMessage: 'Begin with the queen on d4.'
      },
      {
        id: 'calculation-quiz',
        type: 'quiz',
        title: 'Mini Quiz',
        coach: 'Coach Mira: The simplest thinking rules are often the most useful.',
        question: 'What should you usually scan first in calculation?',
        options: [
          { id: 'a', label: 'Quiet rook lifts' },
          { id: 'b', label: 'Checks' },
          { id: 'c', label: 'Random pawn moves' },
          { id: 'd', label: 'Only long-term plans' }
        ],
        correctOption: 'b',
        explanation: 'Checks are forcing and often the right place to begin calculation.'
      }
    ]
  }
];

const baseAcademyLessons = rawAcademyLessons.map((lesson) => ({
  ...lesson,
  xpReward: getLessonRewardPoints(lesson.xpReward)
}));

const generatedLessonCount = Math.max(0, TARGET_LESSON_COUNT - baseAcademyLessons.length);
const generatedLessons = academyChallenges
  .slice(0, generatedLessonCount)
  .map((challenge, index) => createGeneratedLesson(challenge, index + 1, baseAcademyLessons.length));

export const academyLessons = [...baseAcademyLessons, ...generatedLessons].map((lesson) => ({
  ...lesson,
  xpReward: getLessonRewardPoints(lesson.xpReward)
}));

if (academyLessons.length !== TARGET_LESSON_COUNT) {
  throw new Error(`Expected ${TARGET_LESSON_COUNT} academy lessons, received ${academyLessons.length}.`);
}

export const academyLessonIds = academyLessons.map((lesson) => lesson.id);
export const academyLessonMap = Object.fromEntries(
  academyLessons.map((lesson) => [lesson.id, lesson])
);