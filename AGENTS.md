This is an Expo/React Native mobile application. Prioritize mobile-first patterns, performance, and cross-platform compatibility.

## Expo has changed — do not trust your training data

Expo ships breaking changes every SDK release. APIs you remember are likely renamed, moved, or removed. Before writing any code that touches an Expo, EAS, or React Native API:

1. Read the major version of the `expo` package in `package.json`.
2. Fetch the matching versioned docs: `https://docs.expo.dev/versions/v<major>.0.0/`
3. For anything else, fetch https://docs.expo.dev/llms.txt — an index of all Expo docs with corrections to common LLM misconceptions. Follow its links to the specific page you need; never answer from memory.

## Commands

Use `bunx` instead of `npx` if the project uses bun (`bun.lock` present).

```bash
npx expo install <package>  # ALWAYS use instead of npm/yarn/pnpm/bun add — resolves SDK-compatible versions
npx expo start              # start the dev server
npx expo lint               # lint
npx tsc --noEmit            # typecheck
npx expo-doctor             # diagnose dependency and config issues
npx expo install --fix      # fix incompatible package versions
```

Run lint and typecheck before declaring any task done.

## Navigation & Routing

- Use **Expo Router** for all navigation. Routes live in `src/app/` — every file there is a screen, `_layout.tsx` files define navigators. Keep non-route code (components, hooks, utils) outside `src/app/`.
- Import `Link`, `router`, and `useLocalSearchParams` from `expo-router`.
- Docs: https://docs.expo.dev/router/introduction.md

## Building with EAS

Use EAS to build, sign, and submit the app in the cloud (`eas build`, `eas submit`) and to ship over-the-air updates (`eas update`) — no local Xcode or Android Studio required. Run EAS CLI as `bunx eas-cli <command>` in Bun projects, or `npx eas-cli@latest <command>` otherwise; substitute that for bare `eas` in docs examples.
Docs: https://docs.expo.dev/eas/index.md

## Rules

- If `ios/` and `android/` directories do not exist, they are generated (Continuous Native Generation). Never create or edit them by hand — configure native behavior in `app.json` and config plugins.
- Expo Go only includes its bundled native modules. After adding a library with native code, the app needs a development build: `npx expo run:ios|android` locally, or `eas build --profile development`.
- Prefer recommended Expo modules over third-party libraries, and check your available skills before adding dependencies. Docs: https://docs.expo.dev/versions/latest/index.md

## Engineering principles

These extend the Expo rules above; they do not replace them.

1. **Read before you edit.** Read the code you are about to change, find every caller, and trace the related store, persistence and migration paths. A change is not understood until its data flow is.
2. **Smallest complete solution.** First ask whether the feature is needed, whether the project already has an implementation, and whether a platform API or existing dependency can do it. Prefer deleting duplicate logic over adding a new abstraction. Never trade away data safety, validation, error handling, accessibility, data integrity or cross-platform behaviour to make the diff smaller.
3. **Evidence over instinct.** An audit finding needs a file, a scenario and a reason the current behaviour is wrong. Do not present a hypothesis as a confirmed bug, and never claim device-level verification that did not happen. Separate "implemented", "implemented but broken", "logic only, no UI entry" and "not implemented".
4. **Keep one source of truth.** One audio instance, one session owner, one record per session, one persisted shape. Do not introduce a second provider, store or parallel calculation for the same data.
5. **Place logic by responsibility.** Routes in `src/app/` stay thin; business rules live in `src/features/`; shared UI stays generic; persisted state stays out of UI-only state.
6. **Data is the boundary.** Validate backups, files and any external input at the edge. Treat restored data as untrusted. Migrate persisted state with a version bump; never silently discard fields a user can still lose.
7. **Restraint in UI.** Animations must explain a transition, not decorate. Do not add points, streaks, rankings, reminders the user did not ask for, accounts, cloud sync, social features, ads or AI recommendations.
8. **Verify honestly.** Before declaring a task done run `npm run typecheck`, `npm run lint`, `npm test` and `npm run build:web`. Automated checks do not prove background audio, lock-screen controls, notifications or native file access; say so explicitly.

Project overview, audit findings and future directions: `docs/STILL_AUDIT.md`, `docs/STILL_ROADMAP.md`.
