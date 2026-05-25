import { Chess } from 'chess.js';
import { academyChallenges } from './src/academy/data/challenges.js';
import { academyLessons } from './src/academy/data/lessons.js';

let errors = [];

function validateMove(fen, move, source) {
  try {
    const chess = new Chess(fen);
    const result = chess.move(move);
    if (!result) {
      errors.push("[" + source + "] Illegal move: \"" + move + "\" for FEN: \"" + fen + "\"");
    }
  } catch (e) {
    errors.push("[" + source + "] Invalid FEN: \"" + fen + "\" (for move \"" + move + "\"): " + e.message);
  }
}

function validateFen(fen, source) {
  try {
    const chess = new Chess(fen);
  } catch (e) {
    errors.push("[" + source + "] Invalid FEN: \"" + fen + "\": " + e.message);
  }
}

academyChallenges.forEach((challenge, idx) => {
  const source = "Challenge: " + (challenge.id || idx);
  if (challenge.interaction === 'move' && challenge.allowedMoves) {
    challenge.allowedMoves.forEach(move => {
      validateMove(challenge.fen, move, source);
    });
  } else if (challenge.interaction === 'select-square' && (!challenge.targetSquares || challenge.targetSquares.length === 0)) {
     errors.push("[" + source + "] interaction 'select-square' but targetSquares is empty or missing");
  }
  if (challenge.fen) {
    validateFen(challenge.fen, source);
  }
});

academyLessons.forEach((lesson, lIdx) => {
  if (lesson.steps) {
    lesson.steps.forEach((step, sIdx) => {
      const source = "Lesson: " + lesson.id + ", Step: " + (step.id || sIdx);
      if (step.type === 'board-task' || step.type === 'demo-move') {
        if (step.interaction === 'move' && step.allowedMoves) {
          step.allowedMoves.forEach(move => {
            validateMove(step.fen, move, source);
          });
        }
        if (step.interaction === 'select-square') {
          if (!step.targetSquares || step.targetSquares.length === 0) {
            errors.push("[" + source + "] interaction 'select-square' but targetSquares is empty or missing");
          }
        }
      }
      if (step.fen) {
        validateFen(step.fen, source);
      }
    });
  }
});

if (errors.length > 0) {
  console.log("Validation Failed:");
  errors.forEach(err => console.log(err));
  process.exit(0);
} else {
  console.log("Validation Passed: All FENs and moves are valid.");
}
