import { Chess } from 'chess.js';
import React, { useEffect, useMemo, useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { CapturedPiecesRow } from '../../components/CapturedPiecesRow.jsx';
import ChessBoard, { collectCapturedPieces } from '../../components/ChessBoard.jsx';
import { PageTopBar } from '../../components/PageTopBar.jsx';
import { BodyText, Heading, Kicker, NoticeBanner, PremiumButton, PremiumCard, ScreenShell } from '../../components/PremiumUI.jsx';
import { colors, spacing } from '../../constants/theme.js';
import { useI18n } from '../../context/I18nContext.js';
import { useUiSound } from '../../hooks/useUiSound.js';
import { analyzePlayerMove, chooseBotMove, getLegalTargets, getStatusMessage, isPromotionMove } from '../../utils/chessHelpers.js';
import { PromotionModal } from '../../components/PromotionModal.jsx';

export function AcademyPracticeScreen({ navigation }) {
  const { content, t } = useI18n();
  const { playClick, playMove, playSuccess } = useUiSound();
  const [playerColor, setPlayerColor] = useState(null);
  const [currentFen, setCurrentFen] = useState(() => new Chess().fen());
  const [selectedSquare, setSelectedSquare] = useState('');
  const [legalTargets, setLegalTargets] = useState([]);
  const [lastMove, setLastMove] = useState(null);
  const [botThinking, setBotThinking] = useState(false);
  const [moveFeedback, setMoveFeedback] = useState(null);
  const [promotionState, setPromotionState] = useState(null);

  const chess = useMemo(() => new Chess(currentFen), [currentFen]);
  const captures = useMemo(() => collectCapturedPieces(currentFen), [currentFen]);
  const botColor = playerColor === 'w' ? 'b' : playerColor === 'b' ? 'w' : null;
  const statusMessage = useMemo(() => getStatusMessage(chess, playerColor, botThinking, content), [botThinking, chess, content, playerColor]);

  function resetSelection() {
    setSelectedSquare('');
    setLegalTargets([]);
  }

  function startBotGame(color) {
    const freshGame = new Chess();
    setPlayerColor(color);
    setCurrentFen(freshGame.fen());
    setLastMove(null);
    setMoveFeedback(null);
    setBotThinking(false);
    setPromotionState(null);
    resetSelection();
    playClick();
  }

  function submitMove(from, to, promotion = 'q') {
    const next = new Chess(currentFen);
    const move = next.move({ from, to, promotion });

    if (!move) {
      return;
    }

    const feedback = analyzePlayerMove(chess, move);
    setCurrentFen(next.fen());
    setLastMove(move);
    setMoveFeedback(feedback);
    resetSelection();
    playMove();

    if (next.isGameOver()) {
      playSuccess();
    }
  }

  function handleSquarePress(square) {
    if (!playerColor || botThinking || chess.isGameOver() || chess.turn() !== playerColor) {
      return;
    }

    const piece = chess.get(square);

    if (!selectedSquare) {
      if (!piece || piece.color !== playerColor) {
        return;
      }

      setSelectedSquare(square);
      setLegalTargets(getLegalTargets(chess, square));
      playClick();
      return;
    }

    if (piece && piece.color === playerColor) {
      setSelectedSquare(square);
      setLegalTargets(getLegalTargets(chess, square));
      playClick();
      return;
    }

    if (isPromotionMove(chess, selectedSquare, square)) {
      setPromotionState({ from: selectedSquare, to: square });
      return;
    }

    submitMove(selectedSquare, square);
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

    const timeoutId = setTimeout(() => {
      const botGame = new Chess(liveGame.fen());
      const botMove = chooseBotMove(botGame);

      if (!botMove) {
        setBotThinking(false);
        return;
      }

      const move = botGame.move({ from: botMove.from, to: botMove.to, promotion: botMove.promotion || 'q' });
      setCurrentFen(botGame.fen());
      setLastMove(move);
      resetSelection();
      setBotThinking(false);
      playMove();

      if (botGame.isGameOver()) {
        playSuccess();
      }
    }, 120);

    return () => clearTimeout(timeoutId);
  }, [botColor, currentFen, playMove, playSuccess, playerColor]);

  return (
    <ScreenShell>
      <PageTopBar
        actions={[
          { key: 'tables', label: t('common.tables'), onPress: () => navigation.navigate('MainTabs', { screen: 'LobbyTab' }) },
          { key: 'academy', label: content('Academy Home'), onPress: () => navigation.navigate('MainTabs', { screen: 'AcademyTab' }) },
        ]}
      />
      <PremiumCard>
        <Kicker>{content('Practice Mode')}</Kicker>
        <Heading>{content('Bot Practice')}</Heading>
        <BodyText>{content('Play a full game against a training bot. Choose your color and start immediately.')}</BodyText>
        <NoticeBanner message={statusMessage} tone="info" />
        {!playerColor ? (
          <View style={styles.colorRow}>
            <PremiumButton onPress={() => startBotGame('w')} title={content('Play as White')} />
            <PremiumButton onPress={() => startBotGame('b')} secondary title={content('Play as Black')} />
          </View>
        ) : null}
      </PremiumCard>

      <PremiumCard soft style={styles.boardCard}>
        <View style={styles.boardContainer}>
          <ChessBoard
            ariaLabel={content('Bot practice board')}
            canInteract={!botThinking && !chess.isGameOver() && chess.turn() === playerColor}
            content={content}
            fen={currentFen}
            lastMove={lastMove}
            legalTargets={legalTargets}
            onSquarePress={handleSquarePress}
            orientation={playerColor || 'w'}
            selectedSquare={selectedSquare}
          />
        </View>
        <View style={styles.boardMeta}>
          <CapturedPiecesRow label={t('game.yourCaptures')} pieces={playerColor === 'w' ? captures.capturedByWhite : captures.capturedByBlack} />
          <CapturedPiecesRow label={t('game.capturedFromYou')} pieces={playerColor === 'w' ? captures.capturedByBlack : captures.capturedByWhite} />
        </View>
        <View style={styles.colorRow}>
          <PremiumButton onPress={() => playerColor && startBotGame(playerColor)} secondary title={content('New bot game')} />
          <PremiumButton onPress={() => startBotGame(playerColor === 'w' ? 'b' : 'w')} secondary title={content('Change side')} />
        </View>
      </PremiumCard>

      <PremiumCard>
        <Text style={styles.coachTitle}>{content('Move coach')}</Text>
        {moveFeedback ? (
          <>
            <View style={styles.feedbackHeader}>
              <Text style={styles.feedbackSummary}>{content(moveFeedback.summary)}</Text>
              <Text style={styles.feedbackMove}>{moveFeedback.userMoveSan}</Text>
            </View>
            <View style={styles.feedbackList}>
              {moveFeedback.detailKeys.map((detailKey) => (
                <Text key={detailKey} style={styles.feedbackDetail}>{content(detailKey)}</Text>
              ))}
            </View>
            {moveFeedback.scoreGap > 80 ? <NoticeBanner message={`${content('Best practical move')}: ${moveFeedback.bestMoveSan}`} tone="info" /> : null}
          </>
        ) : (
          <BodyText>{content('Make a move and this panel will explain whether it was strong or loose.')}</BodyText>
        )}
      </PremiumCard>

      <PromotionModal
        onClose={() => setPromotionState(null)}
        onSelect={(promotion) => {
          if (!promotionState) {
            return;
          }

          setPromotionState(null);
          submitMove(promotionState.from, promotionState.to, promotion);
        }}
        t={t}
        visible={Boolean(promotionState)}
      />
    </ScreenShell>
  );
}

const styles = StyleSheet.create({
  boardCard: {
    alignItems: 'center',
  },
  boardContainer: {
    width: '100%',
    maxWidth: 500,
    alignItems: 'center',
    marginBottom: spacing.md,
  },
  colorRow: {
    gap: spacing.sm,
  },
  boardMeta: {
    gap: spacing.sm,
    width: '100%',
  },
  coachTitle: {
    color: colors.text,
    fontSize: 22,
    fontWeight: '800',
  },
  feedbackHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: spacing.sm,
  },
  feedbackSummary: {
    color: colors.text,
    fontSize: 18,
    fontWeight: '700',
    flex: 1,
  },
  feedbackMove: {
    color: colors.gold,
    fontSize: 14,
    fontWeight: '700',
  },
  feedbackList: {
    gap: spacing.sm,
  },
  feedbackDetail: {
    color: colors.textSoft,
    lineHeight: 22,
  },
});
