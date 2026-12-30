# 15-Day Implementation Roadmap (No Testing)

**Scope:** Mobile number signup (`profiles`), AI timetable upload & parsing with automatic deduplicated subject creation, and IST (`Asia/Kolkata`) lecture/lab notifications via Capacitor Android.  
**Pace:** 3–4 focused commits per day (55 commits total).  
**Convention:** Files marked `[new]` do not exist yet; all other paths refer to existing files in the repository.

---

## Phase 1: Foundation, Auth Hardening & Mobile Signup (Days 1–5)

### Day 1 — Env Config & Database Schema (4 commits)
1. `chore(client): move hardcoded API URL to VITE_API_URL env variable`
   - Replace the hardcoded Render URL in `client/src/pages/Dashboard.jsx` with `import.meta.env.VITE_API_URL`.
   - Add `client/.env.example` `[new]` documenting `VITE_SUPABASE_URL`, `VITE_SUPABASE_ANON_KEY`, and `VITE_API_URL`.
2. `chore(server): add start script and increase JSON payload limit`
   - Add `"start": "node index.js"` in `server/package.json`.
   - Configure `express.json({ limit: "10mb" })` in `server/index.js`.
3. `db: add profiles table and signup trigger to supabase_migration.sql`
   - Add `profiles` (`id`, `phone`, `timezone` default `'Asia/Kolkata'`, `notify_before_mins` default `10`, `notifications_enabled` default `true`, `created_at`) and auto-create trigger on `auth.users` insert in `supabase_migration.sql`.
4. `db: add timetable_slots table with IST time columns to supabase_migration.sql`
   - Add `timetable_slots` (`id`, `user_id`, `subject_id` FK → `subjects(id) ON DELETE CASCADE`, `day_of_week` `1..7`, `start_time` `TIME`, `end_time` `TIME`, `slot_type` `'lecture' | 'lab' | 'tutorial'`, `room`, `created_at`) in `supabase_migration.sql`.

### Day 2 — Backend JWT Auth & Profile Endpoints (4 commits)
1. `feat(server): add Supabase JWT verification middleware`
   - Create `server/middleware/auth.js` `[new]` to validate `Authorization: Bearer <token>` via Supabase and attach `req.user.id`.
2. `refactor(server): protect subject and attendance routes with auth middleware`
   - Update `server/routes/subjectRoutes.js` and `server/routes/attendanceRoutes.js` to derive `user_id` from `req.user.id`.
3. `refactor(server): protect marks, components, entries, and todo routes`
   - Apply auth middleware across `server/routes/marksRoutes.js`, `server/routes/markComponentRoutes.js`, `server/routes/markEntryRoutes.js`, and `server/routes/todoRoutes.js`.
4. `feat(server): add GET and PUT /api/profile routes for phone and IST preferences`
   - Create `server/routes/profileRoutes.js` `[new]` and mount at `/api/profile` in `server/index.js`.

### Day 3 — Client Authenticated API Layer (3 commits)
1. `feat(client): create centralized axios client with Supabase token interceptor`
   - Create `client/src/api/client.js` `[new]` reading `import.meta.env.VITE_API_URL` and attaching the current session's `access_token`.
2. `refactor(client): migrate Dashboard API calls to centralized api client`
   - Replace raw `axios` calls in `client/src/pages/Dashboard.jsx` with the new client.
3. `feat(client): fetch and store user profile on login session init`
   - Fetch `/api/profile` in `client/src/App.jsx` or `client/src/pages/Dashboard.jsx` and pass profile state down.

### Day 4 — Mobile Number on Signup (4 commits)
1. `feat(client): add phone normalization and +91 E.164 validation utility`
   - Create `client/src/utils/phone.js` `[new]` to validate 10-digit numbers and format as `+91XXXXXXXXXX`.
2. `feat(client): add mobile number field to AuthPage registration form`
   - Add a required mobile number input in `register` mode inside `client/src/pages/AuthPage.jsx`.
3. `feat(client): pass phone in supabase signUp metadata and sync profile`
   - Send normalized `phone` in `supabase.auth.signUp({ email, password, options: { data: { phone } } })` in `client/src/pages/AuthPage.jsx` and upsert `profiles` on first session.
4. `style(client): style mobile number input and validation error states`
   - Update `client/src/App.css` / `client/src/index.css` to match existing auth form styling.

### Day 5 — Notification Preferences & Profile Settings (3 commits)
1. `feat(client): create SettingsModal component for mobile and reminder settings`
   - Create `client/src/components/SettingsModal.jsx` `[new]` with mobile number edit, notification on/off toggle, and reminder lead-time selector (`5`, `10`, `15`, `30` mins before class).
2. `feat(client): wire SettingsModal to Dashboard header and profile API`
   - Add settings trigger in `client/src/pages/Dashboard.jsx` and persist changes via `PUT /api/profile`.
3. `feat(server): add phone format and lead-time validation in profileRoutes`
   - Enforce valid E.164 phone numbers and allowed `notify_before_mins` range in `server/routes/profileRoutes.js`.

---

## Phase 2: Timetable Upload, AI Parsing & Auto-Subjects (Days 6–11)

### Day 6 — File Upload & Vision AI Parser Service (4 commits)
1. `chore(server): install multer and Vision AI SDK dependencies`
   - Add `multer` and your chosen AI SDK (e.g., `@google/genai` or `openai`) to `server/package.json`.
2. `feat(server): add memory-storage multer middleware for timetable images and PDFs`
   - Create `server/middleware/upload.js` `[new]` accepting PNG, JPG, WEBP, and PDF up to 10 MB.
3. `feat(server): implement Vision LLM prompt and strict JSON schema extractor`
   - Create `server/services/timetableParser.js` `[new]` to extract `{ day_of_week, start_time, end_time, subject_name, slot_type, room }` from uploaded timetable files.
4. `feat(server): add slot sanitizer and 24-hour time normalizer`
   - Normalize day names/numbers (`1`–`7`), `HH:MM` times, and `"lecture"` / `"lab"` / `"tutorial"` values in `server/services/timetableParser.js`.

### Day 7 — Timetable Backend Endpoints & Subject Deduplication (4 commits)
1. `feat(server): add POST /api/timetable/parse endpoint`
   - Create `server/routes/timetableRoutes.js` `[new]` and mount `/api/timetable` in `server/index.js`.
2. `feat(server): add case-insensitive subject deduplication and auto-insert service`
   - Create `server/services/subjectSync.js` `[new]` that checks existing `subjects` for `req.user.id`, inserts only missing subjects, and returns a `subject_name -> subject_id` map.
3. `feat(server): add POST /api/timetable/confirm endpoint to save subjects and slots`
   - Accept user-reviewed slots (with `replaceExisting` option), run `subjectSync`, and insert `timetable_slots` in `server/routes/timetableRoutes.js`.
4. `feat(server): add GET, PUT /:id, and DELETE /:id endpoints for timetable slots`
   - Complete CRUD operations for `timetable_slots` in `server/routes/timetableRoutes.js` (joined with `subjects`).

### Day 8 — Timetable Tab & Upload UI (3 commits)
1. `feat(client): add Timetable tab to Dashboard navigation`
   - Add `"Timetable"` to `TABS` in `client/src/pages/Dashboard.jsx` and render the timetable view.
2. `feat(client): build TimetableUpload component with drag-drop and file preview`
   - Create `client/src/components/TimetableUpload.jsx` `[new]` supporting image/PDF selection and thumbnail preview.
3. `feat(client): connect TimetableUpload to POST /api/timetable/parse`
   - Send `FormData`, show analyzing spinner, handle errors, and pass parsed slots to preview state.

### Day 9 — Editable Parsed Timetable Preview (4 commits)
1. `feat(client): create TimetablePreview table component`
   - Create `client/src/components/TimetablePreview.jsx` `[new]` displaying all AI-extracted lectures and labs.
2. `feat(client): add inline editing for subject, day, start/end time, type, and room`
   - Allow editing every parsed cell before saving so batch splits or OCR quirks are easy to fix.
3. `feat(client): add row deletion, add-row button, and lecture/lab type selector`
   - Let users remove irrelevant batch rows or add missed classes in `client/src/components/TimetablePreview.jsx`.
4. `feat(client): wire Confirm & Save to /api/timetable/confirm and refresh subjects`
   - Save confirmed slots, auto-populate the Subjects list, and trigger `fetchSubjects()` in `client/src/pages/Dashboard.jsx`.

### Day 10 — Weekly Timetable View & Slot Editor (4 commits)
1. `feat(client): create WeeklyTimetable view grouped by Monday–Sunday`
   - Create `client/src/components/WeeklyTimetable.jsx` `[new]` displaying saved slots sorted by `start_time` in IST.
2. `feat(client): add lecture/lab visual badges, room tags, and time range formatting`
   - Render 12-hour IST display (`9:00 AM – 10:00 AM IST`) with distinct Lecture vs. Lab styling.
3. `feat(client): create SlotEditorModal for adding or editing individual slots`
   - Create `client/src/components/SlotEditorModal.jsx` `[new]` connected to `PUT` / `DELETE` `/api/timetable/:id` and subject picker.
4. `style(client): add responsive mobile styling for timetable cards and modals`
   - Add layout styles in `client/src/App.css` / `client/src/index.css`.

### Day 11 — Today's Classes & Attendance Integration (3 commits)
1. `feat(client): add Asia/Kolkata IST date, weekday, and time helpers`
   - Create `client/src/utils/istTime.js` `[new]` using `Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Kolkata" })` for reliable IST day/time calculations.
2. `feat(client): add Today's Classes section inside Attendance tab`
   - Filter `timetable_slots` for today's IST weekday and render them at the top of the Attendance tab in `client/src/pages/Dashboard.jsx`.
3. `feat(client): wire one-tap Present/Absent actions for today's scheduled classes`
   - Reuse `markAttendance(slot.subject_id, status)` with today's IST date in `client/src/pages/Dashboard.jsx`.

---

## Phase 3: IST Android Notifications & Release Sync (Days 12–15)

### Day 12 — Capacitor Local Notifications Setup (4 commits)
1. `chore(mobile): install @capacitor/local-notifications and sync android`
   - Install `@capacitor/local-notifications` in root `package.json` and `client/package.json` and sync Capacitor.
2. `chore(android): add notification and exact alarm permissions to AndroidManifest`
   - Add `POST_NOTIFICATIONS` and `SCHEDULE_EXACT_ALARM` permissions in `android/app/src/main/AndroidManifest.xml`.
3. `feat(client): create notification permission and Android channel helper`
   - Create `client/src/utils/notifications.js` `[new]` to request permissions on native Capacitor platforms and create a high-importance `"timetable-reminders"` channel.
4. `feat(client): handle notification tap to navigate to Attendance or Timetable tab`
   - Register `localNotificationActionPerformed` listener in `client/src/App.jsx` / `client/src/utils/notifications.js`.

### Day 13 — Weekly IST Notification Scheduler (4 commits)
1. `feat(client): add deterministic notification ID and IST weekly trigger mapper`
   - Map each `timetable_slots` row + `notify_before_mins` to a stable integer notification ID and `on: { weekday, hour, minute }` IST schedule in `client/src/utils/notifications.js`.
2. `feat(client): implement scheduleTimetableNotifications for lectures and labs`
   - Format clear messages (e.g., `"Lab in 10 mins: CN Lab (Room B-204) at 11:00 AM IST"`).
3. `feat(client): auto-reschedule notifications on timetable save, edit, delete, or logout`
   - Cancel pending reminders on logout and reschedule whenever `timetable_slots` updates in `client/src/pages/Dashboard.jsx` and `client/src/components/WeeklyTimetable.jsx`.
4. `feat(client): trigger notification reschedule when SettingsModal preferences change`
   - Re-run scheduler immediately when `notify_before_mins` or `notifications_enabled` is saved in `client/src/components/SettingsModal.jsx`.

### Day 14 — Live Next-Class Banner & Re-upload Flow (3 commits)
1. `feat(client): add NextClassBanner component showing upcoming lecture or lab in IST`
   - Create `client/src/components/NextClassBanner.jsx` `[new]` showing the next scheduled class today and minutes remaining in IST.
2. `feat(client): support replace vs append mode when re-uploading a timetable`
   - Add a mode toggle in `client/src/components/TimetablePreview.jsx` and handle replacement cleanly in `server/routes/timetableRoutes.js`.
3. `feat(client): add pending reminders count and Re-sync Alarms button in SettingsModal`
   - Read `LocalNotifications.getPending()` in `client/src/components/SettingsModal.jsx` so users can confirm alarms are active and manually re-sync.

### Day 15 — Production Config, Android Sync & Docs (4 commits)
1. `feat(server): add /health endpoint and finalize CORS/env config`
   - Add `/health` check in `server/index.js` and `server/.env.example` `[new]` listing `SUPABASE_URL`, `SUPABASE_KEY`, `PORT`, and the Vision AI API key.
2. `chore(client): finalize Vite build and production env documentation`
   - Verify `client/vite.config.js` and `client/.env.example` for production Render URL.
3. `build(android): build client dist and sync Capacitor Android project`
   - Run `npm run build` in `client/` and `npx cap sync android` so the Android project includes all notification plugins and web assets.
4. `docs: add setup guide for timetable parsing and IST notifications`
   - Document Supabase migration, env variables, Render deployment settings, and Android notification permissions in `README.md` `[new]`.
