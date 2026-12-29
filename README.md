# Tasbih Counter

A calm, offline-first Tasbih counter built with React Native and Expo (TypeScript), visually paired with [Qibla Direction](https://github.com/farooqashar/qibla-ios).

## Features

- **Counter**: Tap anywhere to count, large tabular readout, animated 33-bead progress ring filling toward 33, 99, or a custom target, screen stays awake while counting, quick undo and reset.
- **Counters**: Presets for **SubhanAllah**, **Alhamdulillah**, and **Allahu Akbar**, plus custom counters, daily 7-day history chart, and streak tracking.
- **Settings**: Default/active targets (33, 99, or custom), vibration (light haptic each tap, strong haptic at each target), optional soft tap & milestone chime sound, keep-awake toggle, and System / Light / Dark mode.
- **Private & Offline**: All counts, daily history, and streaks stay on your phone with AsyncStorage — no server, no sign-in.

## Run on your iPhone with Expo Go

1. Install **Expo Go** from the iOS App Store on your iPhone.
2. Make sure your Mac/computer and iPhone are on the same Wi-Fi network.
3. Clone the repo and install dependencies:
   ```bash
   git clone https://github.com/farooqashar/tasbih-counter.git
   cd tasbih-counter
   npm install
   ```
4. Start the Expo dev server:
   ```bash
   npx expo start
   ```
5. Open your iPhone **Camera** app, scan the QR code shown in the terminal, and tap the Expo Go banner to open the app.

> Tip: If your Wi-Fi blocks local connections, run `npx expo start --tunnel` instead.

## Development & Checks

```bash
npm run typecheck
npm test
```
