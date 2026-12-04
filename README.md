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
- Dedicated Meal Planner with a Today timeline, weekly grid, baby-feeding notes, local persistence, and generated grocery/prep checklist; module views for Calendar, Budget, Shopping, Spiritual, Wellness, Travel, and discreet partner pings.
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

This is an early product slice, not the production-ready full-stack system described in the supplied master prompt. Task/account data persists through the API for signed-in members; the Meal Planner persists on-device and does not sync between partners or appear in the backend admin yet. Other modules remain illustrative or device-only. Partner invitations and acceptance, live cross-device updates, messaging, push/in-app notifications, offline queueing, the remaining module APIs, privacy settings, and production signing/configuration are open below. Keep the demo credentials local-only.

The workspace was empty when implementation began. Backend implementation is now tracked in the checklist below. Do not use sample financial figures as real account data.

## Build checklist

- [x] Scaffold Laravel 13 and configure the local SQLite environment.
- [x] Add Sanctum registration/login/logout, seven-day token expiry, couple membership, and UUID-based public identifiers.
- [x] Add couple-scoped task list/create/update/delete APIs with member-assignment validation.
- [x] Add relational models, migrations, factories, local-only demo seeding, and developer setup instructions.
- [x] Build the Tailwind CSS 4 admin sign-in, dashboard, member directory, and task moderation views.
- [x] Expand the admin console with a full-width app module directory, couple workspaces, shopping lists/sessions/future purchases, and a Budget expense ledger.
- [x] Clearly show which mobile modules have backend records and which remain device-only or frontend-only.
- [x] Make the admin navigation usable at desktop and phone widths; verify the sign-in/dashboard/task views in a browser.
- [x] Connect Expo sign-in/register, SecureStore token handling, session restore, and task list/create/complete to the API.
- [x] Verify backend suite: 15 tests passed; TypeScript `--noEmit` passed; Expo Android bundle export passed; Vite production asset build passed.
- [x] Apply the supplied TwoDo symbol and wordmark to Expo screens and the Tailwind admin; set the Expo app icon, Android launcher icon, and web favicon; retain the Play Store icon asset.
- [x] Match the Expo home dashboard to the supplied homepage reference with the romantic sunset hero photo, compact brand header, overlapping partner portraits, outline notification bell, supplied module icons, and crisp 3× assets for retina screens.
- [x] Add Investments, Assets, and Trusts to a second swipeable homepage tile page, with tappable page dots showing the active page.
- [x] Replace the temporary Investments, Assets, and Trusts symbols with glossy, scalable homepage artwork matching the existing tile palette and layout.
- [x] Reserve a clear label band in the Investments, Assets, and Trusts tiles so their names do not overlap the artwork.
- [x] Restyle the Sex Planner to match the supplied Play screen reference, with Play/Schedule/Ideas tabs, partner ping actions, explicit-content toggle, and editable safe-word control.
- [x] Refine the Sex Planner reference design with paired vector hearts, satin folds, gold gradient controls, matching outline icons, and saved local comfort preferences.
- [x] Build a dedicated Intimacy Settings page with mood cards, pause/check-in controls, discreet invitation previews, planning reminder cards, safe-word suggestions, private boundary notes, account-scoped local persistence, and save/discard/reset flows.
- [x] Polish the Sex Planner with an explicitly sized burgundy backdrop, mood shortcut, consistent action cards, comfort section, and rotating conversation prompts; review the mobile web layout and check prompt/settings interactions.
- [x] Match the Expo bottom navigation to the supplied dashboard with gold active Home state, outlined destinations, and a raised center Add action.
- [x] Redesign the Tasks page with real To do, Upcoming, and Completed views; grouped task cards, repeat labels, progress summary, empty states, and direct Add Task actions.

### Shopping Planner checklist

- [x] Add couple-scoped shopping lists, items, active trips, trip history, planned purchases, and Budget expense tables and API routes.
- [x] Build the Shopping Planner tabs, monthly totals, list and item forms, shopping mode, templates, and history view in Expo.
- [x] Save reusable lists independently of trip snapshots; support duplicate, archive, remove, and review before shopping again.
- [x] Add item and quantity changes from either partner to an active trip; refresh the shared trip automatically while online.
- [x] Calculate trip progress, actual spending, remaining budget, price suggestions, and the next weekly, two-week, monthly, or custom shopping date.
- [x] Confirm before creating one Budget expense per completed trip and show shopping spending on the Budget page.
- [x] Verify create, shop, finish, price reuse, partner access, recurring date advancement, and history retention with backend tests.
- [x] Upload shopping receipts as private photos or PDFs and authorize retrieval to members of the couple.
- [x] Show recurring shopping dates in Calendar and link them back to Shopping Planner.
- [x] Schedule permission-based local shopping reminders on each signed-in device and open the planner when the reminder is tapped.
- [ ] Display stored receipts in the app and add optional product images.

### Meal Planner checklist

- [x] Start with a clean meal plan and remove legacy sample entries while preserving meals added by the user.
- [x] Add Today timeline and weekly grid views with quick-add presets and Mix It Up suggestions.
- [x] Add meal editing, duplication, removal, chronological reordering, serving counts, notes, tags, and balanced-meal markers.
- [x] Add baby age/stage, texture/preparation notes, and new-food markers.
- [x] Separate the local plan into Together, Family, and Mine views.
- [x] Generate a categorized grocery and prep checklist from weekly ingredients and prep-ahead tags.
- [x] Persist plans and checklist state with AsyncStorage.
- [ ] Manually check empty first load, scope switching and isolation, add/edit/reorder/duplicate/delete, baby-food logging, grocery check-off, and persistence after app reload.

### Meal Planner manual run-through

Start Expo from the project root with `npm start`, then open the app in Expo Go or a simulator. Open **Meal Planner** from Home; it starts empty and clears legacy sample entries automatically while retaining user-added meals. Switch between **Together**, **Family**, and **Mine** to see separate plans, then switch between **Today** and **Week view**, tap a date, add/edit/copy/reorder/remove an item, and try a **Baby meal** with a stage and new-food marker. Open **Grocery + Prep** to check off generated ingredients, then reload the app to confirm each plan remains saved separately.
- [x] Track each partner's contributions toward planned purchases, show savings progress, and capture product links.
- [x] Assign shopping items to either partner in the mobile form.
- [ ] Add optional product images to future purchases.
- [ ] Add server-sent push reminders for both partners and a direct Start Shopping action from the notification.
- [ ] Add offline trip queue and conflict-safe synchronization when devices reconnect.
- [x] Show previous trip details, monthly spending totals, and recent item price increases in shopping history.
- [ ] Add accessible light-theme treatment and test contrast and touch targets on devices.
- [ ] Run device-level testing for shopping interactions and notification delivery.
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
