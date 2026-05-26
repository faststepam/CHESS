import { Chess } from 'chess.js';
import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Modal, Pressable, StyleSheet, Text, View } from 'react-native';
import { CapturedPiecesRow } from '../components/CapturedPiecesRow.jsx';
import ChessBoard, { collectCapturedPieces } from '../components/ChessBoard.jsx';
import { PageTopBar } from '../components/PageTopBar.jsx';
import { PromotionModal } from '../components/PromotionModal.jsx';
import { BodyText, Heading, Kicker, LoadingState, NoticeBanner, PremiumButton, PremiumCard, ScreenShell, StatPill } from '../components/PremiumUI.jsx';
import { colors, radii, spacing } from '../constants/theme.js';
import { useAuth } from '../context/AuthContext.js';
import { useI18n } from '../context/I18nContext.js';
import { useUiSound } from '../hooks/useUiSound.js';
import { createGameSocket } from '../services/socket.js';
import { getLegalTargets, isPromotionMove } from '../utils/chessHelpers.js';

function localizeGameErrorMessage(message, t) {
  if (message === 'Table not found for this player.') {
    return t('game.tableNotFound');
  }

  if (message === 'The game cannot start until a second player joins.') {
    return t('game.secondPlayerRequired');
  }

  if (message === 'The active player ran out of time.') {
    return t('game.timeExpired');
  }

  if (message === 'This game has already finished.') {
    return t('game.gameAlreadyFinished');
  }

  if (message === 'It is not your turn.') {
    return t('game.notYourTurn');
  }

  if (message === 'Invalid move.') {
    return t('game.invalidMove');
  }

  return message;
}

function getTableActivityMessage(table, t, currentUserId = null) {
  if (!table) {
    return t('game.waitingRealtime');
  }

  if (table.status === 'finished') {
    if (table.game?.result?.type === 'draw') {
      return t('game.draw');
    }

    if (table.game?.result?.winner?.id && currentUserId && table.game.result.winner.id === currentUserId) {
      return t('game.youWon');
    }

    if (table.game?.result?.winner?.id && currentUserId && table.game.result.winner.id !== currentUserId) {
      return t('game.youLost');
    }

    return t('game.finished');
  }

  if (!table.guest) {
    return t('game.waitingOpponent');
  }

  if (table.game?.isCheck) {
    return t('game.check');
  }

  if (!table.yourColor) {
    return table.game?.activeColor === 'b' ? t('game.blackToMove') : t('game.whiteToMove');
  }

  return table.game?.activeColor === table.yourColor ? t('game.yourMove') : t('game.opponentTurn');
}

function getDisplayedClockMs(table, color, nowMs) {
  const clock = table?.game?.clock;

  if (!clock) {
    return 0;
  }

  const baseMs = color === 'w' ? clock.whiteTimeLeftMs : clock.blackTimeLeftMs;

  if (table?.status === 'finished' || table?.game?.activeColor !== color || !clock.turnStartedAt) {
    return Math.max(0, baseMs ?? 0);
  }

  const elapsedMs = Math.max(0, nowMs - new Date(clock.turnStartedAt).getTime());
  return Math.max(0, (baseMs ?? 0) - elapsedMs);
}

function formatClock(ms) {
  const totalSeconds = Math.max(0, Math.ceil(ms / 1000));
  const minutes = Math.floor(totalSeconds / 60);
  const seconds = totalSeconds % 60;

  return `${String(minutes).padStart(2, '0')}:${String(seconds).padStart(2, '0')}`;
}

function getPlayerResult(table, currentUserId) {
  if (!table?.game?.result) {
    return null;
  }

  if (!table.game.result.winner?.id) {
    return 'draw';
  }

  return table.game.result.winner.id === currentUserId ? 'win' : 'loss';
}

function buildResultModalState(table, reason, t, currentUserId, summary = null) {
  const outcome = getPlayerResult(table, currentUserId);
  const title = outcome === 'draw' ? t('game.draw') : outcome === 'win' ? t('game.youWon') : t('game.youLost');

  return {
    title,
    subtitle: reason === 'stalemate'
      ? t('game.stalemate')
      : reason === 'insufficient_material'
        ? t('game.insufficientMaterial')
        : reason === 'repetition'
          ? t('game.repetition')
          : reason === 'timeout'
            ? t('game.timeout')
            : reason === 'checkmate'
              ? t('game.checkmate')
              : reason === 'resign'
                ? t('game.resign')
                : t('game.finished'),
    summary
  };
}

export function GameScreen({ navigation, route }) {
  const { tableId } = route.params;
  const { getTable, recordGameResult, user } = useAuth();
  const { t, content } = useI18n();
  const { playAlert, playMove, playSuccess } = useUiSound();
  const [table, setTable] = useState(null);
  const [selectedSquare, setSelectedSquare] = useState('');
  const [legalTargets, setLegalTargets] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [activity, setActivity] = useState('');
  const [promotionState, setPromotionState] = useState(null);
  const [nowMs, setNowMs] = useState(Date.now());
  const [recordedOutcome, setRecordedOutcome] = useState(null);
  const [resultModal, setResultModal] = useState(null);
  const [completedGame, setCompletedGame] = useState(false);
  const socketRef = useRef(null);

  const fen = table?.game?.currentFen || undefined;
  const chess = useMemo(() => new Chess(fen || undefined), [fen]);
  const captures = useMemo(() => collectCapturedPieces(fen), [fen]);
  const lastMove = table?.game?.moveHistory?.at(-1) || null;
  const canMove = Boolean(table?.yourColor) && table?.status !== 'finished' && chess.turn() === table.yourColor;

  useEffect(() => {
    const intervalId = setInterval(() => setNowMs(Date.now()), 1000);
    return () => clearInterval(intervalId);
  }, []);

  useEffect(() => {
    setSelectedSquare('');
    setLegalTargets([]);
    setRecordedOutcome(null);
    setResultModal(null);
    setCompletedGame(false);
  }, [tableId]);

  useEffect(() => {
    let active = true;

    async function loadState() {
      try {
        const data = await getTable(tableId);
        if (!active) {
          return;
        }

        setTable(data.table);
        setActivity(getTableActivityMessage(data.table, t, user?.id));
      } catch (requestError) {
        if (active) {
          setError(localizeGameErrorMessage(requestError.message, t));
        }
      } finally {
        if (active) {
          setLoading(false);
        }
      }
    }

    loadState();

    return () => {
      active = false;
    };
  }, [getTable, tableId, t, user?.id]);

  useEffect(() => {
    let mounted = true;

    async function connectSocket() {
      const socket = await createGameSocket();
      if (!mounted) {
        socket.close();
        return;
      }

      socketRef.current = socket;
      socket.emit('table:join', { tableId });

      const handleTablePayload = (payload) => {
        setTable(payload.table);
        setActivity(getTableActivityMessage(payload.table, t, user?.id));
      };

      socket.on('table:state', handleTablePayload);
      socket.on('game:started', handleTablePayload);
      socket.on('game:move', handleTablePayload);
      socket.on('game:ended', (payload) => {
        handleTablePayload(payload);
        playSuccess();
        
        if (!completedGame) {
          setCompletedGame(true);
          const reason = payload.table?.game?.result?.type || 'finished';
          const summary = payload.summary || null;
          setResultModal(buildResultModalState(payload.table, reason, t, user?.id, summary));
        }
      });
      socket.on('game:resigned', (payload) => {
        handleTablePayload(payload);
        playSuccess();
        
        if (!completedGame) {
          setCompletedGame(true);
          const summary = payload.summary || null;
          setResultModal(buildResultModalState(payload.table, 'resign', t, user?.id, summary));
        }
      });
      socket.on('game:error', ({ message }) => {
        setError(localizeGameErrorMessage(message, t));
        playAlert();
      });
      socket.on('game:presence', ({ state }) => {
        setActivity(state === 'connected' ? t('game.opponentReconnected') : t('game.opponentDisconnected'));
      });
    }

    connectSocket();

    return () => {
      mounted = false;
      socketRef.current?.close();
      socketRef.current = null;
    };
  }, [playAlert, playSuccess, t, tableId, user?.id]);

  useEffect(() => {
    if (!table || table.status !== 'finished' || recordedOutcome) {
      return;
    }

    const outcome = getPlayerResult(table, user?.id);

    if (!outcome || outcome === 'draw') {
      setRecordedOutcome(outcome || 'draw');
      return;
    }

    recordGameResult(outcome)
      .then(() => setRecordedOutcome(outcome))
      .catch(() => setRecordedOutcome(outcome));
  }, [recordGameResult, recordedOutcome, table, user?.id]);

  function resetSelection() {
    setSelectedSquare('');
    setLegalTargets([]);
  }

  function submitMove(from, to, promotion = 'q') {
    socketRef.current?.emit('game:move', { tableId, from, to, promotion });
    resetSelection();
  }

  function handleSquarePress(square) {
    if (!canMove) {
      return;
    }

    const piece = chess.get(square);

    if (!selectedSquare) {
      if (!piece || piece.color !== table.yourColor) {
        return;
      }

      setSelectedSquare(square);
      setLegalTargets(getLegalTargets(chess, square));
      return;
    }

    if (piece && piece.color === table.yourColor) {
      setSelectedSquare(square);
      setLegalTargets(getLegalTargets(chess, square));
      return;
    }

    if (isPromotionMove(chess, selectedSquare, square)) {
      setPromotionState({ from: selectedSquare, to: square });
      return;
    }

    submitMove(selectedSquare, square);
    playMove();
  }

  async function handleResign() {
    socketRef.current?.emit('game:resign', { tableId });
  }

  if (loading) {
    return (
      <ScreenShell>
        <LoadingState label={t('common.loading')} />
      </ScreenShell>
    );
  }

  return (
    <ScreenShell>
      <PageTopBar
        actions={[
          { key: 'tables', label: t('common.tables'), onPress: () => navigation.navigate('MainTabs', { screen: 'LobbyTab' }) },
          { key: 'academy', label: content('Academy Home'), onPress: () => navigation.navigate('MainTabs', { screen: 'AcademyTab' }) },
        ]}
      />
      <PremiumCard>
        <Kicker>{t('game.liveMatch')}</Kicker>
        <Heading>{`${t('game.tableLabel')} #${table?.id || tableId}`}</Heading>
        <NoticeBanner message={error || activity} tone={error ? 'error' : 'info'} />
        <View style={styles.metaRow}>
          <StatPill label={t('game.white')} value={formatClock(getDisplayedClockMs(table, 'w', nowMs))} />
          <StatPill label={t('game.black')} value={formatClock(getDisplayedClockMs(table, 'b', nowMs))} />
          <StatPill label={t('game.yourColor')} value={table?.yourColor === 'w' ? t('game.white') : table?.yourColor === 'b' ? t('game.black') : t('game.spectator')} />
        </View>
      </PremiumCard>

      <PremiumCard soft style={styles.boardCard}>
        <View style={styles.boardContainer}>
          <ChessBoard
            canInteract={canMove}
            content={content}
            fen={fen}
            lastMove={lastMove}
            legalTargets={legalTargets}
            onSquarePress={handleSquarePress}
            orientation={table?.yourColor || 'w'}
            selectedSquare={selectedSquare}
          />
        </View>
        <View style={styles.captureGrid}>
          <CapturedPiecesRow label={t('game.yourCaptures')} pieces={table?.yourColor === 'w' ? captures.capturedByWhite : captures.capturedByBlack} />
          <CapturedPiecesRow label={t('game.capturedFromYou')} pieces={table?.yourColor === 'w' ? captures.capturedByBlack : captures.capturedByWhite} />
        </View>
      </PremiumCard>

      <PremiumCard>
        <Text style={styles.sectionTitle}>{t('game.players')}</Text>
        <BodyText>{`${t('game.white')}: ${table?.whitePlayer?.username || '-'}`}</BodyText>
        <BodyText>{`${t('game.black')}: ${table?.blackPlayer?.username || '-'}`}</BodyText>
        <Text style={styles.sectionTitle}>{t('game.moves')}</Text>
        <View style={styles.movesList}>
          {(table?.game?.moveHistory || []).slice(-10).map((move, index) => (
            <Text key={`${move.san}-${index}`} style={styles.moveItem}>{move.san}</Text>
          ))}
          {!table?.game?.moveHistory?.length ? <BodyText>{t('game.noMoves')}</BodyText> : null}
        </View>
        <View style={styles.actionRow}>
          <PremiumButton onPress={handleResign} secondary title={t('game.resign')} />
          <PremiumButton onPress={() => navigation.goBack()} secondary title={t('game.backToLobby')} />
        </View>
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

      <Modal animationType="fade" transparent visible={Boolean(resultModal)}>
        <View style={styles.modalOverlay}>
          <Pressable onPress={() => setResultModal(null)} style={styles.modalBackdrop} />
          <View style={styles.modalContent}>
            <Kicker>{t('game.gameOver')}</Kicker>
            <Heading style={styles.modalTitle}>{resultModal?.title}</Heading>
            <BodyText>{resultModal?.subtitle}</BodyText>
            {resultModal?.summary ? (
              <View style={styles.summaryGrid}>
                <View style={styles.summaryCard}>
                  <Text style={styles.summaryLabel}>{t('dashboard.pointsEarned')}</Text>
                  <Text style={styles.summaryValue}>+{resultModal.summary.pointsEarned}</Text>
                </View>
                <View style={styles.summaryCard}>
                  <Text style={styles.summaryLabel}>{t('dashboard.coinsRewarded')}</Text>
                  <Text style={styles.summaryValue}>+{resultModal.summary.rewardedCoins}</Text>
                </View>
                <View style={styles.summaryCard}>
                  <Text style={styles.summaryLabel}>{t('dashboard.levelsGained')}</Text>
                  <Text style={styles.summaryValue}>+{resultModal.summary.levelsGained}</Text>
                </View>
              </View>
            ) : null}
            <View style={styles.modalActions}>
              <PremiumButton onPress={() => navigation.navigate('MainTabs', { screen: 'LobbyTab' })} title={t('game.backToLobby')} />
            </View>
          </View>
        </View>
      </Modal>
    </ScreenShell>
  );
}

const styles = StyleSheet.create({
  metaRow: {
    flexDirection: 'row',
    gap: spacing.sm,
    flexWrap: 'wrap',
  },
  boardCard: {
    alignItems: 'center',
  },
  boardContainer: {
    width: '100%',
    maxWidth: 500,
    alignItems: 'center',
    marginBottom: spacing.lg,
  },
  captureGrid: {
    gap: spacing.sm,
    width: '100%',
  },
  sectionTitle: {
    color: colors.text,
    fontSize: 20,
    fontWeight: '800',
  },
  movesList: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.sm,
  },
  moveItem: {
    color: colors.textSoft,
    fontSize: 14,
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 999,
    backgroundColor: 'rgba(255,255,255,0.06)',
  },
  actionRow: {
    gap: spacing.sm,
  },
  modalOverlay: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: spacing.lg,
  },
  modalBackdrop: {
    position: 'absolute',
    inset: 0,
    backgroundColor: 'rgba(2, 8, 23, 0.88)',
  },
  modalContent: {
    width: '100%',
    maxWidth: 480,
    borderRadius: radii.xl,
    borderWidth: 1,
    borderColor: colors.line,
    backgroundColor: colors.surface,
    padding: spacing.xl,
    gap: spacing.md,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 12 },
    shadowOpacity: 0.4,
    shadowRadius: 24,
    elevation: 8,
  },
  modalTitle: {
    fontSize: 28,
  },
  summaryGrid: {
    flexDirection: 'row',
    gap: spacing.sm,
  },
  summaryCard: {
    flex: 1,
    padding: spacing.md,
    borderRadius: radii.md,
    borderWidth: 1,
    borderColor: colors.line,
    backgroundColor: 'rgba(255,255,255,0.03)',
    alignItems: 'center',
  },
  summaryLabel: {
    fontSize: 11,
    fontWeight: '700',
    color: colors.textMuted,
    textTransform: 'uppercase',
    letterSpacing: 1.2,
    textAlign: 'center',
  },
  summaryValue: {
    marginTop: spacing.xs,
    fontSize: 22,
    fontWeight: '700',
    color: colors.gold,
  },
  modalActions: {
    marginTop: spacing.sm,
  },
});
