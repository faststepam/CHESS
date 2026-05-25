# Chess Mobile

React Native / Expo mobile companion for the Chess workspace. It reuses the existing Express + Socket.IO backend and mirrors the main web flows:

- public home, login, register
- lobby table creation and joining
- realtime game screen with board, clocks, promotion, resign, move history
- profile editing and stats
- academy home, lessons, puzzles, and local bot practice

## Requirements

- Node.js 18+
- Expo CLI via `npx expo`
- Android Studio emulator or Xcode simulator for native testing
- running backend from the same repo

## Install

From the repo root:

```bash
npm install
```

If you only want mobile dependencies:

```bash
cd mobile
npm install
```

## Environment

Expo reads public vars from the shell.

```bash
export EXPO_PUBLIC_API_URL=http://10.0.2.2:5000/api
export EXPO_PUBLIC_SOCKET_URL=http://10.0.2.2:5000
```

Recommended values by target:

- Android emulator: `http://10.0.2.2:5000/api`
- iOS simulator: `http://localhost:5000/api`
- Physical device on LAN: `http://YOUR_LAN_IP:5000/api`

Socket URL should match the backend origin without `/api`.

## Run

Start the backend first:

```bash
npm run start --workspace server
```

Then start Expo:

```bash
npm run mobile:start
```

Platform shortcuts:

```bash
npm run mobile:android
npm run mobile:ios
```

You can also run directly inside `mobile/`:

```bash
npx expo start
```

## Notes

- Auth token storage uses `expo-secure-store`.
- Language choice and academy progress use async storage.
- Academy bot practice runs locally on-device with `chess.js`.
- Realtime games stay server-authoritative through the existing Socket.IO events.
