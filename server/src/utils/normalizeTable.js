import { Chess } from 'chess.js';

export function normalizeTable(row, options = {}) {
  const { includeGame = false, viewerId = null } = options;
  const hostColor = row.host_color || 'w';
  const guestColor = hostColor === 'w' ? 'b' : 'w';
  const whitePlayer = hostColor === 'w'
    ? {
        id: row.host_user_id,
        username: row.host_username
      }
    : row.guest_user_id
      ? {
          id: row.guest_user_id,
          username: row.guest_username
        }
      : null;
  const blackPlayer = hostColor === 'b'
    ? {
        id: row.host_user_id,
        username: row.host_username
      }
    : row.guest_user_id
      ? {
          id: row.guest_user_id,
          username: row.guest_username
        }
      : null;
  const table = {
    id: row.table_code,
    price: row.price,
    prizePool: row.prize_pool ?? 0,
    visibility: row.access_type,
    status: row.status,
    playersCount: row.guest_user_id ? 2 : 1,
    host: {
      id: row.host_user_id,
      username: row.host_username
    },
    guest: row.guest_user_id
      ? {
          id: row.guest_user_id,
          username: row.guest_username
        }
      : null,
    hostColor,
    whitePlayer,
    blackPlayer,
    createdAt: row.created_at,
    updatedAt: row.updated_at
    };

    if (!includeGame) {
      return table;
    }

    const chess = new Chess(row.current_fen);

    return {
      ...table,
      yourColor:
        viewerId === row.host_user_id ? hostColor : viewerId === row.guest_user_id ? guestColor : null,
      game: {
        currentFen: row.current_fen,
        activeColor: chess.turn(),
        isCheck: chess.isCheck(),
        isCheckmate: chess.isCheckmate(),
        isDraw: chess.isDraw(),
        moveHistory: Array.isArray(row.move_history) ? row.move_history : [],
        startedAt: row.started_at,
        finishedAt: row.finished_at,
        lastMoveAt: row.last_move_at,
        clock: {
          timeControlMs: row.time_control_ms,
          whiteTimeLeftMs: row.white_time_left_ms,
          blackTimeLeftMs: row.black_time_left_ms,
          turnStartedAt: row.turn_started_at
        },
        buyInDeductedAt: row.buy_in_deducted_at,
        payoutProcessedAt: row.payout_processed_at,
        result: row.result_type
          ? {
              type: row.result_type,
              winner: row.winner_user_id
                ? {
                    id: row.winner_user_id,
                    username: row.winner_username
                  }
                : null,
              resignedBy: row.resigned_by_user_id
                ? {
                    id: row.resigned_by_user_id,
                    username: row.resigned_by_username
                  }
                : null
            }
          : null
      }
    };
}