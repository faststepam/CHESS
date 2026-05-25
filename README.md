# Chess Platform

Shared-backend chess system where the React web app and the Flutter mobile app can authenticate with the same accounts, see shared online presence, and play realtime Socket.IO matches against each other.

## Stack

- Web: React, Vite, Tailwind CSS, Framer Motion
- Mobile: Flutter, Riverpod, Dio, Socket.IO client
- Backend: Node.js, Express, PostgreSQL, JWT, Socket.IO, chess.js

## Project Structure

```text
.
├── client/      # existing React web app
├── server/      # shared backend API + realtime game gateway
├── mobile/      # Flutter app using the same REST and Socket.IO backend
└── package.json
```

## Shared Backend Capabilities

- JWT register/login with bcrypt password hashing
- Shared `users` database with 200 starting coins
- Server-authoritative chess engine using `chess.js`
- Realtime multiplayer via Socket.IO across web and mobile
- Coin buy-in and payout handling
- Match tables, colors, clocks, resignations, reconnect-safe room joins

## REST API

- `POST /api/auth/register`
- `POST /api/auth/login`
- `GET /api/auth/me`
- `GET /api/user/profile`
- `GET /api/user/online`
- `GET /api/game/history`
- `GET /api/leaderboard`
- `GET /api/tables`
- `POST /api/tables/create`
- `POST /api/tables/join`
- `GET /api/tables/:id`

## Realtime Events

- Client emits: `table:join`, `game:move`, `game:resign`
- Server emits: `table:state`, `game:started`, `game:move`, `game:ended`, `game:resigned`, `game:error`

## Setup

1. Create `server/.env` with:
	`DATABASE_URL`, `JWT_SECRET`, `CLIENT_URL`, and optionally `CLIENT_URLS` as a comma-separated allowlist for multiple web origins.
2. Install JS dependencies:

	```bash
	npm install
	```

3. Start backend + web:

	```bash
	npm run dev
	```

4. Start Flutter mobile separately:

	```bash
	cd mobile
	flutter pub get
	flutter run --dart-define=API_BASE_URL=http://10.0.2.2:5000/api --dart-define=SOCKET_BASE_URL=http://10.0.2.2:5000
	```

For a physical phone, replace `10.0.2.2` with the LAN IP of the backend host.

## Integration Notes

- The React web app already uses the shared backend in `client/src/lib/api.js` and `client/src/lib/socket.js`.
- The Flutter app mirrors the same contract under `mobile/lib/src/core/network/`.
- Game validation happens only on the backend. Clients only send intent.
- `server/` remains the runtime backend folder and `client/` remains the runtime web folder; `mobile/` is the new Flutter surface.# CHESS
