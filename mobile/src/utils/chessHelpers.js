import { Chess } from 'chess.js';

const PIECE_VALUES = {
  p: 100,
  n: 320,
  b: 330,
  r: 500,
  q: 900,
  k: 0,
};

export function buildChess(fen) {
  return new Chess(fen || undefined);
}

export function getLegalTargets(chess, square) {
  return chess.moves({ square, verbose: true }).map((move) => move.to);
}

export function isPromotionMove(chess, from, to) {
  const piece = chess.get(from);

  if (!piece || piece.type !== 'p') {
    return false;
  }

  const targetRank = Number(to?.[1]);

  if ((piece.color === 'w' && targetRank !== 8) || (piece.color === 'b' && targetRank !== 1)) {
    return false;
  }

  return chess.moves({ square: from, verbose: true }).some((move) => move.to === to && move.promotion);
}

export function parseMoveCode(moveCode) {
  if (!moveCode || moveCode.length < 4) {
    return null;
  }

  return {
    from: moveCode.slice(0, 2),
    to: moveCode.slice(2, 4),
    promotion: moveCode.slice(4) || undefined,
  };
}

export function applyMoveCode(fen, moveCode) {
  const parsed = parseMoveCode(moveCode);

  if (!parsed) {
    return fen;
  }

  const chess = new Chess(fen);
  chess.move(parsed);
  return chess.fen();
}

export function applyDemoMoves(fen, moveCodes = []) {
  return moveCodes.reduce((currentFen, moveCode) => applyMoveCode(currentFen, moveCode), fen);
}

function setTurnInFen(fen, color) {
  const parts = fen.split(' ');
  parts[1] = color;
  return parts.join(' ');
}

function hasLegalAttackOnSquare(chess, square, color) {
  const probe = new Chess(setTurnInFen(chess.fen(), color));
  return probe.moves({ verbose: true }).some((move) => move.to === square);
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
  const wasBackRankMinorPiece =
    ['n', 'b'].includes(move.piece) &&
    ((moverColor === 'w' && move.from[1] === '1') || (moverColor === 'b' && move.from[1] === '8'));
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
    reasons.push(
      move.captured === 'p'
        ? 'It wins material by taking a pawn.'
        : 'It wins material by taking a piece.'
    );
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
    tags,
  };
}

function getBestEvaluations(chess, options) {
  return chess
    .moves({ verbose: true })
    .map((move) => scoreMove(chess, move, options))
    .sort((left, right) => right.score - left.score);
}

export function chooseBotMove(chess) {
  const evaluations = getBestEvaluations(chess, { includeNoise: true });

  if (!evaluations.length) {
    return null;
  }

  const bestScore = evaluations[0].score;
  const bestMoves = evaluations.filter((evaluation) => evaluation.score === bestScore).map((evaluation) => evaluation.move);

  return bestMoves[Math.floor(Math.random() * bestMoves.length)] || null;
}

export function analyzePlayerMove(chess, selectedMove) {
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
    userMoveSan: chosenEvaluation.move.san,
  };
}

export function getStatusMessage(chess, playerColor, botThinking, content) {
  if (!playerColor) {
    return content('Select your side to start the practice game.');
  }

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
