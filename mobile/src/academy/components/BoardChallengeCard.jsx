import { Chess } from 'chess.js';
import React, { useEffect, useMemo, useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import ChessBoard from '../../components/ChessBoard.jsx';
import { BodyText, NoticeBanner, PremiumButton, PremiumCard } from '../../components/PremiumUI.jsx';
import { colors, spacing } from '../../constants/theme.js';
import { useUiSound } from '../../hooks/useUiSound.js';
import { getLegalTargets, isPromotionMove, parseMoveCode } from '../../utils/chessHelpers.js';
import { PromotionModal } from '../../components/PromotionModal.jsx';
import { useI18n } from '../../context/I18nContext.js';

function normalizeAllowedMoves(allowedMoves = []) {
  return allowedMoves.map((moveCode) => ({
    key: moveCode,
    ...(parseMoveCode(moveCode) || {}),
  }));
}

export function BoardChallengeCard({ challenge, content, onSolved, solved = false }) {
  const { playAlert, playClick, playMove, playSuccess } = useUiSound();
  const { t } = useI18n();
  const [fen, setFen] = useState(challenge.fen);
  const [selectedSquare, setSelectedSquare] = useState('');
  const [legalTargets, setLegalTargets] = useState([]);
  const [feedback, setFeedback] = useState('');
  const [hintIndex, setHintIndex] = useState(0);
  const [attempts, setAttempts] = useState(0);
  const [promotionState, setPromotionState] = useState(null);

  const chess = useMemo(() => new Chess(fen), [fen]);
  const allowedMoves = useMemo(() => normalizeAllowedMoves(challenge.allowedMoves), [challenge.allowedMoves]);
  const isSelectSquare = challenge.interaction === 'select-square';

  useEffect(() => {
    setFen(challenge.fen);
    setSelectedSquare('');
    setLegalTargets([]);
    setFeedback('');
    setHintIndex(0);
    setAttempts(0);
    setPromotionState(null);
  }, [challenge]);

  function resetSelection() {
    setSelectedSquare('');
    setLegalTargets([]);
  }

  function applyAttempt(movePayload) {
    const matchedMove = allowedMoves.find(
      (item) =>
        item.from === movePayload.from &&
        item.to === movePayload.to &&
        (item.promotion || 'q') === (movePayload.promotion || 'q')
    );

    if (!matchedMove) {
      setAttempts((current) => current + 1);
      setFeedback(content(challenge.illegalReason || 'That move does not solve the exercise.'));
      resetSelection();
      playAlert();
      return;
    }

    const next = new Chess(challenge.fen);
    const move = next.move({ from: movePayload.from, to: movePayload.to, promotion: movePayload.promotion || 'q' });

    setFen(next.fen());
    setFeedback(content(challenge.successMessage || move?.san || 'Correct.'));
    resetSelection();
    playMove();
    playSuccess();
    onSolved?.({
      challenge,
      attempts: attempts + 1,
      hintsUsed: hintIndex,
      success: true,
    });
  }

  function handleSquarePress(square) {
    if (solved) {
      return;
    }

    if (isSelectSquare) {
      const matchedSquare = challenge.targetSquares?.includes(square);

      if (!matchedSquare) {
        setAttempts((current) => current + 1);
        setFeedback(content(challenge.illegalReason || 'That square does not solve the exercise.'));
        playAlert();
        return;
      }

      setFeedback(content(challenge.successMessage || 'Correct.'));
      playSuccess();
      onSolved?.({
        challenge,
        attempts: attempts + 1,
        hintsUsed: hintIndex,
        success: true,
      });
      return;
    }

    const piece = chess.get(square);

    if (!selectedSquare) {
      if (!piece || piece.color !== chess.turn()) {
        return;
      }

      setSelectedSquare(square);
      setLegalTargets(getLegalTargets(chess, square));
      playClick();
      return;
    }

    if (piece && piece.color === chess.turn()) {
      setSelectedSquare(square);
      setLegalTargets(getLegalTargets(chess, square));
      playClick();
      return;
    }

    if (isPromotionMove(chess, selectedSquare, square)) {
      setPromotionState({ from: selectedSquare, to: square });
      return;
    }

    applyAttempt({ from: selectedSquare, to: square });
  }

  function revealHint() {
    if (!challenge.hints?.length) {
      return;
    }

    const nextIndex = Math.min(hintIndex + 1, challenge.hints.length);
    setHintIndex(nextIndex);
    setFeedback(content(challenge.hints[nextIndex - 1]));
    playClick();
  }

  return (
    <PremiumCard style={styles.card}>
      <Text style={styles.title}>{content(challenge.title)}</Text>
      <BodyText>{content(challenge.description)}</BodyText>
      <View style={styles.boardContainer}>
        <ChessBoard
          ariaLabel={content(challenge.title)}
          canInteract={!solved}
          content={content}
          fen={fen}
          highlightSquares={challenge.highlightedSquares || []}
          legalTargets={legalTargets}
          onSquarePress={handleSquarePress}
          orientation={challenge.orientation || 'w'}
          selectedSquare={selectedSquare}
          squareDescriptions={challenge.squareDescriptions || {}}
        />
      </View>
      <View style={styles.metaRow}>
        <Text style={styles.meta}>{content(challenge.objective)}</Text>
        <Text style={styles.meta}>{content('XP')} {challenge.xpReward || 0}</Text>
      </View>
      <NoticeBanner message={feedback} tone={solved ? 'success' : feedback ? 'info' : 'info'} />
      <View style={styles.actions}>
        <PremiumButton
          disabled={hintIndex >= (challenge.hints?.length || 0)}
          onPress={revealHint}
          secondary
          title={content('Show hint')}
        />
        <PremiumButton
          onPress={() => {
            setFen(challenge.fen);
            setFeedback('');
            setHintIndex(0);
            setAttempts(0);
            resetSelection();
          }}
          secondary
          title={content('Reset position')}
        />
      </View>
      <PromotionModal
        onClose={() => setPromotionState(null)}
        onSelect={(promotion) => {
          if (!promotionState) {
            return;
          }

          setPromotionState(null);
          applyAttempt({ ...promotionState, promotion });
        }}
        t={t}
        visible={Boolean(promotionState)}
      />
    </PremiumCard>
  );
}

const styles = StyleSheet.create({
  card: {
    gap: spacing.md,
    alignItems: 'center',
  },
  boardContainer: {
    width: '100%',
    maxWidth: 500,
    alignItems: 'center',
  },
  title: {
    color: colors.text,
    fontSize: 22,
    fontWeight: '800',
    alignSelf: 'flex-start',
  },
  metaRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.sm,
    alignSelf: 'flex-start',
  },
  meta: {
    color: colors.textMuted,
    fontSize: 13,
  },
  actions: {
    flexDirection: 'row',
    gap: spacing.sm,
    flexWrap: 'wrap',
    alignSelf: 'stretch',
  },
});
