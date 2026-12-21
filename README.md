# DukaanLog

A two-screen React Native app for field agents. Record a shop, outcome and optional note without a signal. Today's list shows the newest visits first and tracks each upload separately.

[Watch the demo (MP4, 23 MB)](https://raw.githubusercontent.com/Ayyappa30/DukaanLog/main/docs/demo.mp4)

<img src="docs/today.png" width="270" alt="Today on iPhone"> <img src="docs/visit.png" width="270" alt="Log visit form">

## What sets DukaanLog apart

Imagine an agent logs two visits just before closing time. Signal returns, the first upload fails, and the agent heads home. What happens to those two records?

- **The second visit can sync immediately.** Each visit has its own retry deadline. The agent can move on while the first visit waits for another attempt.
- **Pending visits carry over to the next day.** When the agent opens the app tomorrow, today’s list starts fresh. Yesterday’s pending visit is still eligible to sync.
- **A lost response is safe to retry.** If the local stub recorded the visit just before the app closed, the next attempt reuses the same ID. The stub keeps one receipt per visit.

I built [failure controls](#try-a-failure-in-under-a-minute) into the development app so reviewers can reproduce the first scenario without disconnecting Expo. The [SQLite tests](tests/queue.mjs) also cover midnight rollover, overlapping sync attempts and recovery after reopening the database.

## Run locally

Use Node 22.19 or later and npm. Install Expo Go compatible with Expo SDK 58 on your device or simulator.

```sh
npm ci
npx expo start
```

Press **i** for an iOS simulator on macOS, **a** for an Android emulator, or scan the QR code with Expo Go. Keep Metro running during development. A development session needs access to Metro for a cold launch. Use the simulation below to keep that connection intact.

## Try a failure in under a minute

1. Long-press **DukaanLog** in development and enable **Simulate offline**.
2. Tap **Log a visit**, enter a shop and outcome, then save. Check that the visit is pending. Add another.
3. Enable **Fail next upload**, then switch off **Simulate offline** while connected. The first upload fails while the second can succeed.
4. Watch the first visit retry automatically after about five seconds or tap **Retry now**. Long-press the title again to hide the switches.
5. Close and reopen the project in Expo Go. Both visits should remain. Simulation switches reset at launch, so pending visits may sync immediately.

## Why it works

- One SQLite insert saves the visit and puts it in the queue. The list uses local midnight boundaries. The queue covers all days, so yesterday's unfinished work still syncs.
- Expo Router keeps the worker mounted across both screens. NetInfo changes, foreground events and saves trigger checks. A two-second foreground timer picks up due retries. One worker processes up to 20 rows per pass.
- Only a successful acknowledgement marks a visit synced. Failure counts and retry deadlines persist. Delay doubles from 5 seconds to a 60-second cap. Manual retry skips the delay.
- The local stub writes a receipt keyed by the visit ID after a simulated delay. Replaying an interrupted request cannot insert a second receipt. In-flight status stays in memory so a crash cannot strand a row. No data leaves the phone. Synced here means acknowledged by the stub, with no remote backup.

## Checks

```sh
npm test
npx tsc --noEmit
npx expo lint
npx expo export --platform ios --platform android
```

The tests use Node SQLite to exercise the same queue SQL as the app, including a file close and reopen. They do not exercise the native network listener or mobile UI.

## Scope and next steps

Built with Codex using Expo, TypeScript and SQLite. The assessment prioritizes offline recovery, so the extra work went into repeatable failure simulation and queue tests.

Next I would replace the stub with an authenticated, idempotent endpoint, distinguish permanent errors from transient ones, and test process termination on physical devices. Sync currently requires the app to be open. For larger datasets I would move queries off the UI thread and schedule checks at the next retry deadline.

## Photos and video

On **Log a visit**, take a shop photo and record a short video, or use **Choose photo** and **Choose video** to attach existing files. Allow camera and microphone access when prompted. Use a physical phone for capture and the library for simulator testing. Preview or remove attachments before saving. Tap **View video** on a saved visit for playback.

The app copies each attachment into its documents directory before saving the visit. SQLite stores filenames so files remain accessible after a restart. Existing visits migrate automatically. The local mock acknowledges the filenames only. Media stays on the device and is lost if the app data is cleared.
