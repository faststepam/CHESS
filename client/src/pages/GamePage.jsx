import { Chess } from 'chess.js';
import { motion } from 'framer-motion';
import { useEffect, useRef, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import ChessBoard from '../components/ChessBoard.jsx';
import NoticeDialog from '../components/NoticeDialog.jsx';
import { useAuth } from '../context/AuthContext.jsx';
import LanguageSwitcher from '../components/LanguageSwitcher.jsx';
import { useI18n } from '../context/I18nContext.jsx';
import { createGameSocket } from '../lib/socket.js';
import { useUiSound } from '../lib/uiSound.js';

const INITIAL_PIECE_COUNTS = {
  w: { p: 8, r: 2, n: 2, b: 2, q: 1 },
  b: { p: 8, r: 2, n: 2, b: 2, q: 1 }
};

const CAPTURE_SYMBOLS = {
  p: '♟',
  r: '♜',
  n: '♞',
  b: '♝',
  q: '♛'
};

const PROMOTION_OPTIONS = ['q', 'r', 'b', 'n'];

function getPromotionSymbol(type) {
  return CAPTURE_SYMBOLS[type] || '♛';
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

    if (table.game?.result?.type === 'checkmate') {
      return t('game.checkmate');
    }

    return t('game.finished');
  }

  if (!table.guest && !table.guestPlayer) {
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

function getDisplayedClockMs(table, color, nowMs) {
  const clock = table?.game?.clock;

  if (!clock) {
    return 0;
  }

  const baseMs = color === 'w' ? clock.whiteTimeLeftMs : clock.blackTimeLeftMs;

  if (
    table?.status === 'finished' ||
    table?.game?.activeColor !== color ||
    !clock.turnStartedAt
  ) {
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

function isPromotionMove(chess, from, to) {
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

function getCapturedPieces(fen) {
  const chess = new Chess(fen || '8/8/8/8/8/8/8/8 w - - 0 1');
  const remaining = {
    w: { p: 0, r: 0, n: 0, b: 0, q: 0 },
    b: { p: 0, r: 0, n: 0, b: 0, q: 0 }
  };

  chess.board().forEach((rank) => {
    rank.forEach((piece) => {
      if (!piece || piece.type === 'k') {
        return;
      }

      remaining[piece.color][piece.type] += 1;
    });
  });

  return {
    w: Object.entries(INITIAL_PIECE_COUNTS.w).flatMap(([type, count]) =>
      Array.from({ length: Math.max(0, count - remaining.w[type]) }, () => ({ color: 'w', type }))
    ),
    b: Object.entries(INITIAL_PIECE_COUNTS.b).flatMap(([type, count]) =>
      Array.from({ length: Math.max(0, count - remaining.b[type]) }, () => ({ color: 'b', type }))
    )
  };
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

export default function GamePage() {
  const { tableId } = useParams();
  const navigate = useNavigate();
  const { getTable, refreshUser, recordGameResult, user } = useAuth();
  const { playAlert, playClick, playHover, playMove, playSuccess } = useUiSound();
  const { t } = useI18n();
  const socketRef = useRef(null);
  const getTableRef = useRef(getTable);
  const refreshUserRef = useRef(refreshUser);
  const recordGameResultRef = useRef(recordGameResult);
  const userRef = useRef(user);
  const tableRef = useRef(null);
  const completedGameRef = useRef(false);
  const exitTimerRef = useRef(null);
  const [table, setTable] = useState(null);
  const [selectedSquare, setSelectedSquare] = useState('');
  const [legalTargets, setLegalTargets] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [activity, setActivity] = useState('');
  const [resigning, setResigning] = useState(false);
  const [nowMs, setNowMs] = useState(Date.now());
  const [resultModal, setResultModal] = useState(null);
  const [promotionMove, setPromotionMove] = useState(null);

  function getStatusLabel(status) {
    if (status === 'waiting') {
      return t('lobby.waiting');
    }

    if (status === 'ready') {
      return t('lobby.ready');
    }

    if (status === 'in_progress') {
      return t('lobby.inProgress');
    }

    if (status === 'finished') {
      return t('lobby.finished');
    }

    return status || '-';
  }

  function getResultLabel(resultType) {
    if (!resultType) {
      return t('game.inProgress');
    }

    if (resultType === 'draw') {
      return t('profile.draws');
    }

    if (resultType === 'checkmate') {
      return t('game.checkmate');
    }

    if (resultType === 'timeout') {
      return t('game.timeout');
    }

    if (resultType === 'resign') {
      return t('game.resign');
    }

    return resultType;
  }

  useEffect(() => {
    completedGameRef.current = false;
    setResultModal(null);
    setPromotionMove(null);
    setError('');
  }, [tableId]);

  useEffect(() => {
    getTableRef.current = getTable;
    refreshUserRef.current = refreshUser;
    recordGameResultRef.current = recordGameResult;
    userRef.current = user;
  }, [getTable, recordGameResult, refreshUser, user]);

  useEffect(() => {
    tableRef.current = table;
  }, [table]);

  useEffect(() => {
    return () => {
      if (exitTimerRef.current) {
        window.clearTimeout(exitTimerRef.current);
      }
    };
  }, []);

  useEffect(() => {
    const intervalId = window.setInterval(() => {
      setNowMs(Date.now());
    }, 1000);

    return () => {
      window.clearInterval(intervalId);
    };
  }, []);

  useEffect(() => {
    let active = true;

    async function loadTable() {
      try {
        const data = await getTableRef.current(tableId);

        if (active) {
          setTable(data.table);
          setActivity(getTableActivityMessage(data.table, t, userRef.current?.id));
        }
      } catch (requestError) {
        if (active) {
          setError(requestError.message);
        }
      } finally {
        if (active) {
          setLoading(false);
        }
      }
    }

    loadTable();

    return () => {
      active = false;
    };
  }, [t, tableId]);

  useEffect(() => {
    const socket = createGameSocket();
    socketRef.current = socket;

    async function finalizeGame(nextTable, reason) {
      if (completedGameRef.current) {
        return;
      }

      completedGameRef.current = true;

      const currentUserId = userRef.current?.id;
      const outcome = getPlayerResult(nextTable, currentUserId);
      let summary = null;

      try {
        if (outcome === 'win' || outcome === 'loss') {
          const progression = await recordGameResultRef.current(outcome);
          summary = progression.summary;
        }
      } catch {
        // Keep the finish flow visible even if progression sync fails.
      }

      refreshUserRef.current().catch(() => {});
      setResultModal(buildResultModalState(nextTable, reason, t, currentUserId, summary));
    }

    socket.on('connect', () => {
      setError('');
      setActivity(getTableActivityMessage(tableRef.current, t, userRef.current?.id));
      socket.emit('table:join', { tableId });
    });

    socket.on('connect_error', () => {
      setActivity(t('game.waitingRealtime'));
      setError(t('game.connectionLost'));
    });

    socket.on('disconnect', () => {
      setActivity(t('game.connectionLost'));
    });

    socket.io.on('reconnect_attempt', () => {
      setActivity(t('game.waitingRealtime'));
    });

    socket.on('table:state', ({ table: nextTable }) => {
      setTable((current) => ({ ...current, ...nextTable }));
      setPromotionMove(null);
      setActivity(getTableActivityMessage(nextTable, t, userRef.current?.id));
      refreshUserRef.current().catch(() => {});
    });

    socket.on('game:started', ({ table: nextTable }) => {
      setTable((current) => ({ ...current, ...nextTable }));
      setPromotionMove(null);
      setActivity(getTableActivityMessage(nextTable, t, userRef.current?.id));
      refreshUserRef.current().catch(() => {});
    });

    socket.on('game:presence', ({ userId, state }) => {
      if (!userId || userId === userRef.current?.id) {
        return;
      }

      setActivity(state === 'disconnected' ? t('game.opponentDisconnected') : t('game.opponentReconnected'));
    });

    socket.on('game:move', ({ table: nextTable, move }) => {
      setTable((current) => ({ ...current, ...nextTable }));
      setSelectedSquare('');
      setLegalTargets([]);
      setPromotionMove(null);
      setActivity(nextTable?.game?.isCheck ? t('game.check') : getTableActivityMessage(nextTable, t, userRef.current?.id));
      playMove();
    });

    socket.on('game:resigned', ({ table: nextTable }) => {
      setTable((current) => ({ ...current, ...nextTable }));
      setPromotionMove(null);
      setActivity(nextTable?.game?.result?.winner?.id === userRef.current?.id ? t('game.youWon') : t('game.youLost'));
      setResigning(false);
      playAlert();
      refreshUserRef.current().catch(() => {});
    });

    socket.on('game:ended', ({ table: nextTable, reason }) => {
      setTable((current) => ({ ...current, ...nextTable }));
      setPromotionMove(null);
      if (reason === 'draw') {
        setActivity(t('game.draw'));
      } else if (nextTable?.game?.result?.winner?.id === userRef.current?.id) {
        setActivity(t('game.youWon'));
      } else if (nextTable?.game?.result?.winner?.id) {
        setActivity(t('game.youLost'));
      } else {
        setActivity(getResultLabel(reason));
      }
      setResigning(false);
      playSuccess();
      refreshUserRef.current().catch(() => {});
      finalizeGame(nextTable, reason).catch(() => {});
    });

    socket.on('game:error', ({ message }) => {
      setPromotionMove(null);
      setError(localizeGameErrorMessage(message, t));
      setResigning(false);
      playAlert();
    });

    return () => {
      socket.disconnect();
    };
  }, [navigate, playAlert, playMove, playSuccess, t, tableId]);

  function updateSelection(square) {
    if (!table?.game) {
      return;
    }

    const chess = new Chess(table.game.currentFen);
    const piece = chess.get(square);
    const yourColor = table.yourColor;
    const isYourTurn = yourColor === table.game.activeColor && table.status !== 'finished';

    if (!isYourTurn) {
      return;
    }

    if (selectedSquare === square) {
      setSelectedSquare('');
      setLegalTargets([]);
      return;
    }

    if (!selectedSquare) {
      if (!piece || piece.color !== yourColor) {
        return;
      }

      setSelectedSquare(square);
      setLegalTargets(chess.moves({ square, verbose: true }).map((move) => move.to));
      return;
    }

    if (piece && piece.color === yourColor) {
      setSelectedSquare(square);
      setLegalTargets(chess.moves({ square, verbose: true }).map((move) => move.to));
      return;
    }

    if (isPromotionMove(chess, selectedSquare, square)) {
      setPromotionMove({ from: selectedSquare, to: square });
      return;
    }

    socketRef.current?.emit('game:move', {
      tableId,
      from: selectedSquare,
      to: square,
      promotion: 'q'
    });
  }

  function handlePromotionSelect(promotion) {
    if (!promotionMove) {
      return;
    }

    socketRef.current?.emit('game:move', {
      tableId,
      from: promotionMove.from,
      to: promotionMove.to,
      promotion
    });
    setPromotionMove(null);
  }

  function closePromotionModal() {
    setPromotionMove(null);
  }

  function handleResign() {
    setResigning(true);
    setError('');
    socketRef.current?.emit('game:resign', { tableId });
  }

  if (loading) {
    return <div className="flex min-h-screen items-center justify-center text-slate-200">{t('common.loading')}</div>;
  }

  if (error && !table) {
    return (
      <div className="flex min-h-screen items-center justify-center px-6 text-center text-slate-200">
        <div>
          <p className="text-lg">{error}</p>
          <button
            className="mt-4 rounded-full bg-ember px-5 py-3 font-semibold text-white"
            onClick={() => navigate('/lobby')}
            type="button"
          >
            {t('game.backToLobby')}
          </button>
        </div>
      </div>
    );
  }

  const yourTurn = table?.yourColor === table?.game?.activeColor && table?.status !== 'finished';
  const boardOrientation = table?.yourColor || 'w';
  const winnerName = table?.game?.result?.winner?.username || t('game.noWinner');
  const whiteClock = formatClock(getDisplayedClockMs(table, 'w', nowMs));
  const blackClock = formatClock(getDisplayedClockMs(table, 'b', nowMs));
  const capturedPieces = getCapturedPieces(table?.game?.currentFen);
  const lostPieces = table?.yourColor === 'b' ? capturedPieces.b : capturedPieces.w;
  const yourCaptures = table?.yourColor === 'b' ? capturedPieces.w : capturedPieces.b;

  return (
    <div className="page-shell page-shell-game">
      <NoticeDialog message={error} onClose={() => setError('')} open={Boolean(error)} tone="error" />
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.4, ease: 'easeOut' }}
        className="relative mx-auto max-w-7xl"
      >
        <div className="mb-4 flex justify-end">
          <LanguageSwitcher />
        </div>
        <div className="premium-panel mb-8 flex flex-col gap-5 p-6 lg:flex-row lg:items-end lg:justify-between">
          <div>
            <p className="premium-kicker">{t('game.liveMatch')}</p>
            <h1 className="premium-heading mt-3 text-4xl font-bold">{t('game.tableLabel')} {table?.id}</h1>
            <p className="mt-3 text-sm text-slate-300">{activity}</p>
          </div>

          <div className="flex flex-wrap gap-3">
            <Link
              className="premium-button-secondary"
              onClick={playClick}
              onMouseEnter={playHover}
              to="/lobby"
            >
              {t('common.lobby')}
            </Link>
            <button
              className="inline-flex items-center justify-center rounded-full bg-[linear-gradient(135deg,#ff9f80,#d84f4f)] px-5 py-3 font-semibold text-white transition duration-300 hover:translate-y-[-1px] hover:brightness-105 disabled:cursor-not-allowed disabled:opacity-70"
              disabled={table?.status === 'finished' || resigning}
              onClick={handleResign}
              onMouseEnter={playHover}
              type="button"
            >
              {resigning ? t('game.resigning') : t('game.resign')}
            </button>
          </div>
        </div>

        <div className="grid items-start gap-6 xl:grid-cols-[minmax(20rem,0.7fr)_minmax(0,2fr)_minmax(20rem,0.7fr)]">
          <aside className="hidden xl:block space-y-6">
            <section className="premium-panel p-6">
              <p className="premium-kicker">{t('game.players')}</p>
              <div className="mt-5 grid gap-3">
                <PlayerCard active={table?.game?.activeColor === 'w'} color={t('game.white')} name={table?.whitePlayer?.username} timeLabel={whiteClock} />
                <PlayerCard active={table?.game?.activeColor === 'b'} color={t('game.black')} name={table?.blackPlayer?.username || t('common.waiting')} timeLabel={blackClock} />
              </div>
            </section>

            <section className="premium-panel p-5">
              <CaptureTray
                align="left"
                label={t('game.capturedFromYou')}
                pieces={lostPieces}
              />
            </section>
          </aside>

          <section className="premium-panel self-start p-5 sm:p-6 flex items-center justify-center">
            <div className="w-full max-w-[min(90vw,700px)]">
              <ChessBoard
                canInteract={yourTurn}
                fen={table?.game?.currentFen}
                lastMove={table?.game?.moveHistory?.[table?.game?.moveHistory.length - 1] ?? null}
                legalTargets={legalTargets}
                onSquareClick={updateSelection}
                orientation={boardOrientation}
                playerColor={table?.yourColor}
                selectedSquare={selectedSquare}
              />
            </div>

            {/* Mobile captures - shown below board on small screens */}
            <div className="grid gap-4 grid-cols-2 mt-6 xl:hidden">
              <CaptureTray
                align="left"
                label={t('game.capturedFromYou')}
                pieces={lostPieces}
              />

              <CaptureTray
                align="right"
                label={t('game.yourCaptures')}
                pieces={yourCaptures}
              />
            </div>
          </section>

          <aside className="space-y-6">
            {/* Mobile players section */}
            <section className="premium-panel p-6 xl:hidden">
              <p className="premium-kicker">{t('game.players')}</p>
              <div className="mt-5 grid gap-3">
                <PlayerCard active={table?.game?.activeColor === 'w'} color={t('game.white')} name={table?.whitePlayer?.username} timeLabel={whiteClock} />
                <PlayerCard active={table?.game?.activeColor === 'b'} color={t('game.black')} name={table?.blackPlayer?.username || t('common.waiting')} timeLabel={blackClock} />
              </div>
            </section>

            <section className="premium-panel p-5 hidden xl:block">
              <CaptureTray
                align="right"
                label={t('game.yourCaptures')}
                pieces={yourCaptures}
              />
            </section>

            <section className="premium-panel p-6">
              <p className="premium-kicker">{t('game.gameState')}</p>
              <div className="mt-5 grid gap-3 sm:grid-cols-2">
                <InfoCard label={t('game.turn')} value={yourTurn ? t('game.yourMove') : table?.status === 'finished' ? t('game.gameOver') : table?.game?.activeColor === 'w' ? t('game.whiteToMove') : t('game.blackToMove')} />
                <InfoCard label={t('game.clock')} value={table?.game?.clock ? formatClock(table.game.clock.timeControlMs) : '--:--'} />
                <InfoCard label={t('game.check')} value={table?.game?.isCheck ? t('common.yes') : t('common.no')} />
                <InfoCard label={t('dashboard.result')} value={table?.game?.result ? getResultLabel(table.game.result.type) : t('game.inProgress')} />
                <InfoCard label={t('common.winner')} value={table?.game?.result ? winnerName : t('game.toBeDecided')} />
                <InfoCard label={t('game.yourColor')} value={table?.yourColor === 'w' ? t('game.white') : table?.yourColor === 'b' ? t('game.black') : t('game.spectator')} />
              </div>
            </section>

            <section className="premium-panel p-6">
              <p className="premium-kicker">{t('game.moves')}</p>
              <div className="scroll-premium mt-5 max-h-[22rem] space-y-3 overflow-y-auto pr-2">
                {table?.game?.moveHistory?.length ? (
                  table.game.moveHistory.map((move, index) => (
                    <motion.div
                      whileHover={{ y: -2, scale: 1.01 }}
                      key={`${move.san}-${move.at}-${index}`}
                      className="metric-card flex items-center justify-between px-4 py-3 text-sm text-slate-200"
                    >
                      <span className="font-semibold text-white">{index + 1}. {move.san}</span>
                      <span className="text-slate-400">{move.from} {t('game.to')} {move.to}</span>
                    </motion.div>
                  ))
                ) : (
                  <p className="text-sm text-slate-400">{t('game.noMoves')}</p>
                )}
              </div>
            </section>
          </aside>
        </div>
      </motion.div>

      {resultModal ? (
        <div className="fixed inset-0 z-50 flex items-center justify-center px-4">
          <div className="absolute inset-0 bg-slate-950/72 backdrop-blur-sm" />
          <motion.div
            initial={{ opacity: 0, y: 18, scale: 0.96 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            className="premium-panel relative z-10 w-full max-w-lg p-8"
          >
            <p className="premium-kicker">{t('game.gameOver')}</p>
            <h2 className="premium-heading mt-3 text-3xl font-bold">{resultModal.title}</h2>
            <p className="mt-3 text-sm leading-7 text-slate-300">{resultModal.subtitle}</p>

            {resultModal.summary ? (
              <div className="mt-6 grid gap-3 sm:grid-cols-3">
                <InfoCard label={t('dashboard.pointsEarned')} value={`+${resultModal.summary.pointsEarned}`} />
                <InfoCard label={t('dashboard.coinsRewarded')} value={`+${resultModal.summary.rewardedCoins}`} />
                <InfoCard label={t('dashboard.levelsGained')} value={`+${resultModal.summary.levelsGained}`} />
              </div>
            ) : null}

            <div className="mt-6 flex flex-wrap items-center justify-between gap-4">
              <p className="text-sm text-slate-400">{t('game.finished')}</p>
              <button
                className="premium-button"
                onClick={() => navigate('/lobby', { replace: true })}
                type="button"
              >
                {t('game.backToLobby')}
              </button>
            </div>
          </motion.div>
        </div>
      ) : null}

      {promotionMove ? (
        <div className="fixed inset-0 z-50 flex items-center justify-center px-4">
          <div className="absolute inset-0 bg-slate-950/72 backdrop-blur-sm" onClick={closePromotionModal} />
          <motion.div
            animate={{ opacity: 1, y: 0, scale: 1 }}
            className="premium-panel relative z-10 w-full max-w-md p-6"
            initial={{ opacity: 0, y: 18, scale: 0.96 }}
          >
            <p className="premium-kicker">{t('game.promotePawn')}</p>
            <h2 className="premium-heading mt-3 text-2xl font-bold">{t('game.choosePromotion')}</h2>

            <div className="mt-6 grid grid-cols-2 gap-3 sm:grid-cols-4">
              {PROMOTION_OPTIONS.map((type) => (
                <button
                  key={type}
                  className="metric-card flex min-h-[6rem] flex-col items-center justify-center gap-2 px-4 py-4 text-white transition duration-300 hover:border-amber-300/50 hover:bg-amber-300/10"
                  onClick={() => handlePromotionSelect(type)}
                  type="button"
                >
                  <span className="text-4xl leading-none">{getPromotionSymbol(type)}</span>
                  <span className="text-sm font-semibold">{t(`game.${type === 'q' ? 'queen' : type === 'r' ? 'rook' : type === 'b' ? 'bishop' : 'knight'}`)}</span>
                </button>
              ))}
            </div>
          </motion.div>
        </div>
      ) : null}
    </div>
  );
}

function CaptureTray({ label, pieces, align }) {
  return (
    <div className={`metric-card flex min-h-[8.5rem] flex-col justify-between px-4 py-4 ${align === 'right' ? 'xl:order-3' : 'xl:order-1'}`}>
      <p className="text-xs uppercase tracking-[0.25em] text-slate-500">{label}</p>
      <div className={`mt-4 flex min-h-[3rem] flex-wrap gap-2 ${align === 'right' ? 'justify-start xl:justify-end' : 'justify-start'}`}>
        {pieces.length ? (
          pieces.map((piece, index) => (
            <span
              className="inline-flex h-10 w-10 items-center justify-center rounded-2xl border border-white/10 bg-black/10 text-2xl"
              key={`${piece.color}-${piece.type}-${index}`}
              style={{
                color: piece.color === 'w' ? '#f3ead8' : '#2a2320',
                textShadow:
                  piece.color === 'w'
                    ? '0 1px 0 rgba(255,255,255,0.36), 0 3px 8px rgba(0,0,0,0.18)'
                    : '0 1px 0 rgba(255,255,255,0.14), 0 3px 8px rgba(0,0,0,0.22)'
              }}
            >
              {CAPTURE_SYMBOLS[piece.type]}
            </span>
          ))
        ) : (
          <span className="text-sm text-slate-500">-</span>
        )}
      </div>
    </div>
  );
}

function PlayerCard({ color, name, active, timeLabel }) {
  return (
    <div className={`metric-card px-4 py-4 ${active ? 'border-amber-400/60 bg-amber-400/10 shadow-[0_0_26px_rgba(222,180,106,0.12)]' : ''}`}>
      <p className="text-xs uppercase tracking-[0.28em] text-slate-400">{color}</p>
      <div className="mt-2 flex items-end justify-between gap-4">
        <p className="text-lg font-semibold text-white">{name}</p>
        <p className={`rounded-full px-3 py-1 text-sm font-semibold ${active ? 'bg-black/20 text-amber-100' : 'bg-black/10 text-slate-200'}`}>{timeLabel}</p>
      </div>
    </div>
  );
}

function InfoCard({ label, value }) {
  return (
    <div className="metric-card px-4 py-4">
      <p className="text-xs uppercase tracking-[0.25em] text-slate-500">{label}</p>
      <p className="mt-2 text-base font-semibold text-white">{value}</p>
    </div>
  );
}