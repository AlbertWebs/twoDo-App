# TwoDo — You & Me, in Sync.

TwoDo is a dark, warm-toned couples planning app built with Expo and TypeScript. It now includes a native mobile app connected to a first Laravel API slice, plus a responsive web admin console based on the supplied UI reference.

## Run locally

Requirements: Node.js 20+, npm, and Expo Go or an iOS/Android simulator.

Install mobile dependencies from the project root and backend dependencies in `backend/` (PowerShell commands shown):

```sh
npm install
cd backend
composer install
copy .env.example .env
php artisan key:generate
php artisan migrate --seed
npm install
npm run build
php artisan serve --host=0.0.0.0
```

Set `EXPO_PUBLIC_API_URL` in a root `.env` before starting the app. For a physical phone, use your computer's LAN IP; Android emulator users can use `http://10.0.2.2:8000/api/v1`; iOS simulator users can use `http://127.0.0.1:8000/api/v1`. Keep backend `.env` secrets private.

In local mode, the seeder creates `admin@twodo.local` with password `ChangeMe!2026`, and a demo couple (`alex@example.test`, `jordan@example.test`; both use factory password `password`). Change or remove these accounts before exposing a local server to anyone else. Demo account seeding is disabled outside local/testing environments.

```sh
cd ..
npm start
```

Then scan the QR code with Expo Go, or press `a` / `i` to open an installed Android / iOS simulator. `npm run web` is available if Expo web dependencies are installed.

## Current implementation

- Native Expo/React Native TypeScript application.
- Premium dark palette, warm gold accents, compact status area, five-item bottom navigation, and exactly three tiles per row for the nine requested primary modules.
- Home week summary and progress derived from the current task list.
- Task completion toggles and quick task creation.
- Quick-create sheet with shortcuts for tasks, events, expenses, shopping, meals, and reminders.
- First-pass module views for Calendar, Budget with a Debt Tracker subsection, Shopping, Spiritual, Meal Planner, Wellness, Travel, and discreet partner pings.
- Goals, Messages, and Profile sections.
- Laravel 13 backend with SQLite local setup, Sanctum token authentication, private couple workspaces, and versioned shared-task CRUD API.
- Responsive Tailwind CSS 4 administrator console with protected sign-in, live database metrics, searchable member/task tables, and task moderation.
- Mobile sign-in/register, encrypted device token storage, account restoration, task loading/creation/completion against the API.
- UUIDs for public couple/member/task identifiers; internal relational IDs stay on the server.
- Local/test-only demo accounts and seeded workspace data.

## API slice

Base URL: `http://localhost:8000/api/v1`. Send authenticated requests with `Authorization: Bearer <token>`.

- `POST /auth/register`, `POST /auth/login`, `GET /auth/me`, `DELETE /auth/logout`
- `GET /tasks`, `POST /tasks`, `PATCH /tasks/{uuid}`, `DELETE /tasks/{uuid}`

Registration creates a private couple workspace for the new member. The task APIs only read and mutate tasks in that member's couple. Inviting and joining a partner is still on the checklist.

## Current limitations

This is an early product slice, not the production-ready full-stack system described in the supplied master prompt. Task/account data persists through the API for signed-in members; most other modules remain illustrative and are not persisted. Partner invitations and acceptance, live cross-device updates, messaging, push/in-app notifications, offline queueing, the remaining module APIs, privacy settings, and production signing/configuration are open below. Keep the demo credentials local-only.

The workspace was empty when implementation began. Backend implementation is now tracked in the checklist below. Do not use sample financial figures as real account data.

## Build checklist

- [x] Scaffold Laravel 13 and configure the local SQLite environment.
- [x] Add Sanctum registration/login/logout, seven-day token expiry, couple membership, and UUID-based public identifiers.
- [x] Add couple-scoped task list/create/update/delete APIs with member-assignment validation.
- [x] Add relational models, migrations, factories, local-only demo seeding, and developer setup instructions.
- [x] Build the Tailwind CSS 4 admin sign-in, dashboard, member directory, and task moderation views.
- [x] Make the admin navigation usable at desktop and phone widths; verify the sign-in/dashboard/task views in a browser.
- [x] Connect Expo sign-in/register, SecureStore token handling, session restore, and task list/create/complete to the API.
- [x] Verify backend suite: 15 tests passed; TypeScript `--noEmit` passed; Expo Android bundle export passed; Vite production asset build passed.
- [x] Apply the supplied TwoDo symbol and wordmark to Expo screens and the Tailwind admin; set the Expo app icon, Android launcher icon, and web favicon; retain the Play Store icon asset.
- [x] Match the Expo home dashboard to the supplied homepage reference with the romantic sunset hero photo, compact brand header, overlapping partner portraits, outline notification bell, supplied module icons, and crisp 3× assets for retina screens.
- [x] Match the Expo bottom navigation to the supplied dashboard with gold active Home state, outlined destinations, and a raised center Add action.
- [ ] Complete partner invitations, acceptance, disconnect, and couple lifecycle.
- [ ] Add real-time synchronization, conflict handling, offline queue/retry, and shared updates across devices.
- [ ] Build CRUD, validation, and persistence for Calendar, Budget/Debt/Savings, Shopping, Meals/Recipes, Spiritual, Wellness, Travel, Goals, and intimacy planning.
- [ ] Finish onboarding, email verification, password reset, profile/settings, privacy controls, and account export/deletion.
- [ ] Add secure messaging, discreet partner pings, in-app/push notifications, preferences, quiet hours, and scheduling.
- [ ] Add reminder scheduling, recurring records, attachments, comments, and richer task/calendar workflows.
- [ ] Add full two-couple authorization coverage, API contract docs, app end-to-end tests, and accessibility review.
- [ ] Configure MySQL/Redis/Reverb, production secrets, HTTPS, Expo push credentials, and Android/iOS release builds.
- [ ] Document production deployment and run the full release verification suite.

## Design note

The reference image guides the palette and layout. The home dashboard uses native, tappable components with the supplied sunset photo, partner avatar crop, and dedicated module icon assets; the full screenshot is not used as a background. Other module screens still use lightweight text glyphs pending a consistent vector icon set.
