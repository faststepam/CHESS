import pg from 'pg';
import { env } from './env.js';

const { Pool } = pg;
const initialFen = 'rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1';

export const pool = new Pool({
  connectionString: env.databaseUrl
});

export async function query(text, params = []) {
  return pool.query(text, params);
}

export async function withTransaction(callback) {
  const client = await pool.connect();

  try {
    await client.query('BEGIN');
    const result = await callback(client);
    await client.query('COMMIT');
    return result;
  } catch (error) {
    await client.query('ROLLBACK');
    throw error;
  } finally {
    client.release();
  }
}

export async function initializeDatabase() {
  await query(`
    CREATE TABLE IF NOT EXISTS users (
      id SERIAL PRIMARY KEY,
      username VARCHAR(30) UNIQUE NOT NULL,
      email VARCHAR(255) UNIQUE NOT NULL,
      password_hash VARCHAR(255) NOT NULL,
      coins INTEGER NOT NULL DEFAULT 200,
      level INTEGER NOT NULL DEFAULT 1,
      points INTEGER NOT NULL DEFAULT 0,
      rating INTEGER NOT NULL DEFAULT 1200,
      created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT NOW(),
      updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT NOW()
    )
  `);

  await query(`
    CREATE TABLE IF NOT EXISTS chess_tables (
      id SERIAL PRIMARY KEY,
      table_id UUID UNIQUE NOT NULL,
      table_code VARCHAR(6) UNIQUE,
      host_user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      guest_user_id INTEGER REFERENCES users(id) ON DELETE SET NULL,
      price INTEGER NOT NULL CHECK (price >= 50),
      access_type VARCHAR(20) NOT NULL CHECK (access_type IN ('public', 'password')),
      password_hash VARCHAR(255),
      host_color CHAR(1) NOT NULL DEFAULT 'w' CHECK (host_color IN ('w', 'b')),
      status VARCHAR(20) NOT NULL DEFAULT 'waiting' CHECK (status IN ('waiting', 'ready', 'in_progress', 'finished')),
      current_fen TEXT NOT NULL DEFAULT '${initialFen}',
      move_history JSONB NOT NULL DEFAULT '[]'::jsonb,
      result_type VARCHAR(30),
      winner_user_id INTEGER REFERENCES users(id) ON DELETE SET NULL,
      resigned_by_user_id INTEGER REFERENCES users(id) ON DELETE SET NULL,
      prize_pool INTEGER NOT NULL DEFAULT 0,
      buy_in_deducted_at TIMESTAMP WITH TIME ZONE,
      payout_processed_at TIMESTAMP WITH TIME ZONE,
      time_control_ms INTEGER NOT NULL DEFAULT 600000,
      white_time_left_ms INTEGER NOT NULL DEFAULT 600000,
      black_time_left_ms INTEGER NOT NULL DEFAULT 600000,
      turn_started_at TIMESTAMP WITH TIME ZONE,
      started_at TIMESTAMP WITH TIME ZONE,
      finished_at TIMESTAMP WITH TIME ZONE,
      last_move_at TIMESTAMP WITH TIME ZONE,
      created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT NOW(),
      updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT NOW(),
      CHECK (
        (access_type = 'public' AND password_hash IS NULL) OR
        (access_type = 'password' AND password_hash IS NOT NULL)
      )
    )
  `);

  await query(`
    ALTER TABLE chess_tables
    ADD COLUMN IF NOT EXISTS table_code VARCHAR(6)
  `);

  await query(`
    ALTER TABLE chess_tables
    ADD COLUMN IF NOT EXISTS current_fen TEXT NOT NULL DEFAULT '${initialFen}'
  `);

  await query(`
    ALTER TABLE chess_tables
    ADD COLUMN IF NOT EXISTS host_color CHAR(1) NOT NULL DEFAULT 'w'
  `);

  await query(`
    ALTER TABLE chess_tables
    ADD COLUMN IF NOT EXISTS move_history JSONB NOT NULL DEFAULT '[]'::jsonb
  `);

  await query(`
    ALTER TABLE chess_tables
    ADD COLUMN IF NOT EXISTS result_type VARCHAR(30)
  `);

  await query(`
    ALTER TABLE chess_tables
    ADD COLUMN IF NOT EXISTS winner_user_id INTEGER REFERENCES users(id) ON DELETE SET NULL
  `);

  await query(`
    ALTER TABLE chess_tables
    ADD COLUMN IF NOT EXISTS resigned_by_user_id INTEGER REFERENCES users(id) ON DELETE SET NULL
  `);

  await query(`
    ALTER TABLE chess_tables
    ADD COLUMN IF NOT EXISTS prize_pool INTEGER NOT NULL DEFAULT 0
  `);

  await query(`
    ALTER TABLE chess_tables
    ADD COLUMN IF NOT EXISTS buy_in_deducted_at TIMESTAMP WITH TIME ZONE
  `);

  await query(`
    ALTER TABLE chess_tables
    ADD COLUMN IF NOT EXISTS payout_processed_at TIMESTAMP WITH TIME ZONE
  `);

  await query(`
    ALTER TABLE chess_tables
    ADD COLUMN IF NOT EXISTS time_control_ms INTEGER NOT NULL DEFAULT 600000
  `);

  await query(`
    ALTER TABLE chess_tables
    ADD COLUMN IF NOT EXISTS white_time_left_ms INTEGER NOT NULL DEFAULT 600000
  `);

  await query(`
    ALTER TABLE chess_tables
    ADD COLUMN IF NOT EXISTS black_time_left_ms INTEGER NOT NULL DEFAULT 600000
  `);

  await query(`
    ALTER TABLE chess_tables
    ADD COLUMN IF NOT EXISTS turn_started_at TIMESTAMP WITH TIME ZONE
  `);

  await query(`
    ALTER TABLE chess_tables
    ADD COLUMN IF NOT EXISTS started_at TIMESTAMP WITH TIME ZONE
  `);

  await query(`
    ALTER TABLE chess_tables
    ADD COLUMN IF NOT EXISTS finished_at TIMESTAMP WITH TIME ZONE
  `);

  await query(`
    ALTER TABLE chess_tables
    ADD COLUMN IF NOT EXISTS last_move_at TIMESTAMP WITH TIME ZONE
  `);

  await query(`
    CREATE UNIQUE INDEX IF NOT EXISTS chess_tables_table_code_idx
    ON chess_tables (table_code)
    WHERE table_code IS NOT NULL
  `);

  await query(`
    DO $$
    DECLARE
      row_record RECORD;
      generated_code TEXT;
      code_exists BOOLEAN;
    BEGIN
      FOR row_record IN SELECT id FROM chess_tables WHERE table_code IS NULL LOOP
        LOOP
          generated_code := LPAD(FLOOR(RANDOM() * 1000000)::INT::TEXT, 6, '0');
          SELECT EXISTS(
            SELECT 1 FROM chess_tables WHERE table_code = generated_code
          ) INTO code_exists;

          EXIT WHEN NOT code_exists;
        END LOOP;

        UPDATE chess_tables
        SET table_code = generated_code
        WHERE id = row_record.id;
      END LOOP;
    END;
    $$;
  `);

  await query(`
    ALTER TABLE chess_tables
    ALTER COLUMN table_code SET NOT NULL
  `);

  await query(`
    CREATE OR REPLACE FUNCTION update_updated_at_column()
    RETURNS TRIGGER AS $$
    BEGIN
      NEW.updated_at = NOW();
      RETURN NEW;
    END;
    $$ language 'plpgsql';
  `);

  await query(`
    DO $$
    BEGIN
      IF NOT EXISTS (
        SELECT 1
        FROM pg_trigger
        WHERE tgname = 'set_users_updated_at'
      ) THEN
        CREATE TRIGGER set_users_updated_at
        BEFORE UPDATE ON users
        FOR EACH ROW
        EXECUTE FUNCTION update_updated_at_column();
      END IF;
    END;
    $$;
  `);

  await query(`
    DO $$
    BEGIN
      IF NOT EXISTS (
        SELECT 1
        FROM pg_trigger
        WHERE tgname = 'set_chess_tables_updated_at'
      ) THEN
        CREATE TRIGGER set_chess_tables_updated_at
        BEFORE UPDATE ON chess_tables
        FOR EACH ROW
        EXECUTE FUNCTION update_updated_at_column();
      END IF;
    END;
    $$;
  `);
}