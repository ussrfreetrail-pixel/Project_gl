# Campus Guide — PROJECT_MAP

Status: **Frontend complete — Supabase DB link wired through the data façade**  
System date used for version/dependency check: **2026-11-29**  
Scope rule: screens still depend only on `campusDataSource`; Supabase is confined to `src/data`. RLS, server aggregation and safe mutations are owned by SQL policies/RPCs, not by routes. Teacher absence confirmation, notification delivery, timetable import, teacher-account linking and push credentials remain deferred.  
Part 1 rule: student Attendance is deleted from routes, navigation, Home, mock models, mock data and both locales. Teacher “Mark absence” remains. The attendance table was dropped by the approved migration.  
Source precedence: **user description → wireframes → non-conflicting `F-…`, `RG-…`, `T-…` from the cahier**. The cahier v3.0 is not used where it conflicts (for example “Documents” vs “Resources”, or missing teacher/Board concepts).

---

## [TECH_STACK]

### Confirmed scaffold (kept, reorganized in place)

| Area | Choice | Version | Status |
| --- | --- | --- | --- |
| Language | TypeScript | `~6.0.3` | Scaffold pin; npm latest at check time was `7.0.2`. Kept to avoid an unnecessary migration. |
| SDK | Expo | `~58.1.0` | Kept. |
| Router | `expo-router` | `~58.0.33` | File-based routes in `src/app/`. |
| Native | `react-native` | `0.88.1` | Expo SDK 58 pairing. |
| Web | `react-native-web` | `~0.21.4` | One codebase, web target enabled in `app.json`. |
| UI runtime | React / React DOM | `19.3.0` | Expo SDK 58 pairing. |
| Native picker | `@react-native-picker/picker` | `2.11.4` | Installed with `npx expo install` (SDK 58 compatible). Used only for cascading selects. |
| Safe area | `react-native-safe-area-context` | `~5.11.1` | Layout shell. |
| Status bar | `expo-status-bar` | `~58.0.5` | Available; not required by the current UI. Avoid removed old props. |
| Navigation | `@react-navigation/native` | `7.5.2` | Transitive via Expo Router; not imported directly. |
| Config alias | `@/* → src/*` | — | Already present in `tsconfig.json`. |
| Supabase client | `@supabase/supabase-js` | `^2.119.2` | Installed with `npx expo install`; publishable key only. |
| Session storage | `expo-sqlite` | `~58.0.18` | `localStorage` auth adapter + config plugin; web WASM headers configured. |

### Reserved for later phases (not installed / not used in Frontend)

| Area | Intended package | Latest stable checked 2026-11-29 | Phase |
| --- | --- | --- | --- |
| Push notifications | `expo-notifications` | `58.1.10` | Backend |
| Auth/session guard | Supabase Auth + RLS | — | Done for DB link; gating remains in `SessionContext`. |
| Import script | Team-side service-key script | — | Backend |

### Constraints and checks

- Budget: **0 TND**, free tiers only.
- Team: 6 people; feature folders must be safe for parallel frontend/backend work.
- Targets: Android, iOS, web (`react-native-web`). One codebase, three width tiers: **phone `<640`** (burger/top bar/bell/back arrows), **tablet `640–1023`** (drawer + two columns), **desktop `≥1024`** (always-visible 240 px sidebar, no burger). Content max ≈1160 px; forms max ≈440 px.
- Expo Go for SDK 58 was reported as not released at the time of the SDK 58 changelog check. Android/emulator testing will need a development build or EAS; written FSM permission and Expo push credentials remain unconfirmed (see `[ORPHANS & PENDING]`).
- Avoid APIs removed in RN 0.88: `InteractionManager`, root `Touchable`, `Modal.animated`, old `StatusBar` props.
- No secrets, tokens, emails, phone numbers, or passwords in client code, repository, or logs.

---

## [SYSTEM_FLOW]

### Verifiable goals

| ID | Goal | Current Frontend proof |
| --- | --- | --- |
| G1 | New visitor understands the app, sees the unofficial notice, switches FR/EN on Welcome, and reaches Login or Register. | `(public)/index.tsx` renders description, six named team members with roles, contact placeholders, FR/EN segmented control, and both CTA links. |
| G2 | New student can enter account fields and choose `specialty → group → TD → TP` from lists filtered by the previous choice. | `(public)/register.tsx` + `ClassHierarchyPickers.tsx`; options come from `CampusDataSource`; dependent choices reset on parent change. Enter submits the form. |
| G3 | Returning student sees next session, 5 shortcuts, last update banner, and unread bell count. | `(app)/home.tsx` reads mock snapshots and the shared notifications context. |
| G4 | Student can inspect map, timetable, resources, points, notifications, profile/settings. | 13 routes; student sections are in the drawer/sidebar, teacher section stays separate. |
| G5 | Teacher can preview the “Mark absence” workflow without confirming anything. | `(app)/mark-absence.tsx` shows date range/session list; confirm is disabled. Teacher detection/gating stays in Backend phase. |
| G6 | App data can be swapped from mock to a backend implementation without editing screens. | Screens import only `@/data`; `src/data/index.ts` exports the single active `campusDataSource`. |
| G7 | Mock session protects app routes and signed-in users cannot open Welcome. | `(public)/_layout.tsx` and `(app)/_layout.tsx` redirect using `SessionContext`; logout returns to `/login`. |

### Screen map (exactly 13 screens)

| # | Route file | Screen | Primary content | Backend-deferred behavior shown as read-only/disabled |
| --- | --- | --- | --- | --- |
| 1 | `src/app/(public)/index.tsx` | Welcome | Description, six named team members with roles, contact placeholders, unofficial notice, FR/EN, Log in / Create account | Real contact values, real auth |
| 2 | `src/app/(public)/login.tsx` | Login | Centered card, email + password, Enter submit, local validation, mock session sign-in | Real authentication |
| 3 | `src/app/(public)/register.tsx` | Register | Inputs left / cascading lists right on web, 8-digit phone, `specialty → group → TD → TP` | Real account creation, persistence |
| 4 | `src/app/(app)/home.tsx` | Home | Greeting, next session, 5 responsive tiles, last update banner, unread bell count | Live session/notification data |
| 5 | `src/app/(app)/profile.tsx` | Profile | Read-only info, role, Edit profile / Settings / Points / Log out | Teacher linking, persistent session |
| 6 | `src/app/(app)/edit-profile.tsx` | Edit profile | Two-column web form, name/phone/read-only email, cascading selectors, mock schedule refresh | Persistence, teacher linking |
| 7 | `src/app/(app)/map.tsx` | Map | Illustrative drawing left, building card right on web; % pins, typed search, internal zoom | Official survey/map image, pin writes |
| 8 | `src/app/(app)/schedule.tsx` | Schedule | Full-width responsive grid, Week A/B from saved anchor, desktop side panel / phone-tablet modal, room → Map, “Teacher absent” | EduPage import, absence writes |
| 9 | `src/app/(app)/resources.tsx` | Resources | Responsive card grid, Top/New sort, local mock add/vote/report/copy, visibility labels | Server vote/report counting, visibility RLS, moderation |
| 10 | `src/app/(app)/points.tsx` | Points | Desktop two columns / phone-tablet tabs, mock events, board with local hide toggle, rules | Server point calculation, daily cap, persisted board visibility |
| 11 | `src/app/(app)/notifications.tsx` | Notifications | Centered column, mock list, unread state, mark one/all read in local mock | Delivery, persisted read state |
| 12 | `src/app/(app)/settings.tsx` | Settings | Centered column, FR/EN, About/version/unofficial/source/team/contact sheet, local hide toggle | Permission status, password reset, real contact values |
| 13 | `src/app/(app)/mark-absence.tsx` | Mark absence (teacher) | Centered column, From/To validation, matched sessions, confirm placeholder | Teacher detection/gating, confirm absence, class notifications |

Root and route-group `_layout.tsx` files are infrastructure, not screens. No `+not-found` route is added so the app has exactly 13 screens. Student Attendance has no route, nav entry, Home tile, model, mock dataset, facade method or FR/EN string.

### GUI flow

```text
Welcome ──Login──▶ Login ──valid mock sign-in──▶ Home
   └──Create account──▶ Register ──(cascading class selects)──▶ Home

Home ─┬─ Schedule ──room tap──▶ Map
      ├─ Map
      ├─ Resources ──Add / vote / report / copy (local mock state)
      ├─ Points ──Board hide toggle (local mock state)
      ├─ Notifications ──mark one/all read (local mock state)
      └─ Profile ─┬─ Edit profile ──class change──▶ refreshed Schedule snapshot
                  ├─ Settings ──About / language / Team-contact sheet
                  ├─ Points
                  └─ Log out ──▶ Login

App layout guard: guest → /login; public layout guard: signed-in → /home.
Drawer sections: Student (9 screens) and Teacher (Mark absence) + Log out.
Phone/tablet: burger drawer in top bar. Desktop ≥1024px: 240px sidebar, no burger.
```

### Data/API flow

```text
Screen
  └─ useAsyncData / local state
       └─ campusDataSource (src/data/index.ts)
            └─ supabaseCampusDataSource
                 ├─ supabaseClient (publishable key only)
                 └─ Supabase Auth / PostgREST / approved RPCs
```

Frontend-only contract surface (names frozen conceptually on **30 Nov**; payload field names must not be invented as final DB columns):

| Contract method | Read model / local effect | Later backend owner |
| --- | --- | --- |
| `getClassHierarchy()` | `{ specialties, groups, tds, tps }` | Backend read for cascading selects |
| `getSpecialties()` / `getGroups(id)` / `getTds(id)` / `getTps(id)` | hierarchy slices | Backend read |
| `getProfile()` / `updateProfile(patch)` | `StudentProfile`, local in-memory patch | Auth + profiles write |
| `getWeekState()` / `setWeekSelection(value)` | saved A/B anchor + computed current week | `profiles.week_anchor_value` / `week_anchor_date` |
| `getSchedule(classKey)` | `ScheduleSession[]` | Imported sessions + absences read |
| `getBuildings()` / `getRooms(buildingId)` | map read models | Manual admin config / DB |
| `getResources()` | `Resource[]` | Resources + visibility RLS |
| `voteResource(id, direction)` / `reportResource(id)` / `addResource(draft)` | local-only score/report/list mutation | Server vote/report counting and moderation |
| `getPointSnapshot()` / `getBoardSnapshot()` | static snapshots | Server-computed points / Board view |
| `getBoardVisibility()` / `setBoardVisibility(hidden)` | local-only board hide state | Persisted user preference |
| `getNotifications()` / `markNotificationRead(id)` / `markAllNotificationsRead()` | local-only read flags | Server-generated notifications + persisted read state |
| `getPhrases()` | `Phrase[]` | Optional backend copy source |
| `getSession()` / `signIn(email, password)` / `signUp(input)` / `signOut()` / `subscribeAuth()` | Supabase Auth session used by route guards | Supabase Auth + `profiles` row created by `handle_new_user` |
| `getTeacherAbsencePreview(from, to)` | `ScheduleSession[]` | Teacher absence query (confirm deferred) |

Rule: the DB link replaced only `src/data/index.ts` by selecting `supabaseCampusDataSource`. Screens still must not import a backend client. There is no `getAttendance()` and no `AttendanceEntry` model.

### Non-functional states

Every screen uses the shared shell. `AppShell` renders the structural offline banner from `useNetworkStatus()`; `AsyncView` renders loading/error/empty for async reads; form screens keep local input when validation or a mock save fails. Touch targets are ≥44 px (`hit` = 48), `SafeAreaView` wraps the shell, web `:focus-visible` is styled, hover states are on interactive elements, forms submit with Enter, and `generateMetadata()` sets a per-route page title. Static Welcome/Login/Register/Settings screens have no data-list empty state because they own no dataset; their error/offline paths are still present.

---

## [ARCHITECTURE]

### Directory layout

```text
PROJECT_MAP.md                         # this source of truth
CampusGuide/
  app.json, package.json, tsconfig.json # kept scaffold config
  src/
    app/                               # exactly 13 screen routes + 3 layout files
      _layout.tsx                       # Locale + Session + Notifications providers
      (public)/_layout.tsx              # signed-in users redirect to /home
      (public)/index.tsx login.tsx register.tsx
      (app)/_layout.tsx                 # guests redirect to /login
      (app)/home.tsx profile.tsx edit-profile.tsx map.tsx schedule.tsx
      (app)/resources.tsx points.tsx notifications.tsx settings.tsx mark-absence.tsx
    components/
      AppShell.tsx                      # phone/tablet drawer + desktop sidebar, header, bell, offline
      ui.tsx                            # Card, buttons, FormInput, ModalSheet, AsyncView, team content
      ClassHierarchyPickers.tsx         # cascading specialty/group/TD/TP selects
      SessionGate.tsx                   # brief loading gate while mock session resolves
    config/app.ts                       # version, six team members/roles, contact placeholders
    constants/theme.ts                  # colors, spacing, radius, hit size
    context/
      SessionContext.tsx                # mock route guard session
      NotificationsContext.tsx          # shared unread count + local read mutations
    data/
      types.ts                          # frontend read models + auth/resource-draft types
      mockData.ts                       # illustrative fallback values + phrases
      CampusDataSource.ts               # interface + in-memory mock implementation
      supabaseClient.ts                 # publishable-key Supabase client (data layer only)
      supabaseCampusDataSource.ts       # Supabase implementation of the façade
      index.ts                          # single swap point
    hooks/
      use-async-data.ts                 # generic async read state
      use-cascading-classes.ts          # parent-driven option loading + reset
      use-breakpoint.ts                 # phone <640 / tablet 640-1023 / desktop >=1024
      use-network-status.ts             # web online/offline flag
    i18n/
      strings.ts                        # FR + EN dictionaries with parity
      LocaleContext.tsx                 # in-memory locale state
    utils/
      clipboard.ts                      # best-effort web copy
      log.ts                            # async, fixed-event-only logging
      validation.ts                     # nonblank / email / 8-digit phone / ISO date
      week.ts                           # local Monday math for the A/B week anchor
    global.css                          # web reset, safe overflow, focus ring, reduced motion
```

### Rules

1. **Feature-folder discipline**: route files are thin; domain data lives in `src/data`; shared UI is only for genuinely repeated patterns.
2. **One data façade**: no screen reads `mockData.ts` directly. All reads go through `campusDataSource`.
3. **No backend in screens**: no screen imports `@supabase/supabase-js`, `supabaseClient`, a service key, RLS logic, or an import script. Backend access lives only in `src/data`.
4. **Correct class hierarchy**: `specialty > group > TD > TP`. Each mock specialty has groups A/B; each group has TDs; each TD has exactly 2 TPs. Child options are loaded only after a parent is chosen.
5. **i18n**: every visible label comes from `strings.ts`; locale toggle is in-memory (no persistence).
6. **Unofficial labeling**: the app-level unofficial notice is on Welcome and Settings → About only; the map keeps its required “illustrative plan” label.
7. **Safe logging**: `logEvent(name)` schedules a microtask and accepts only fixed event names. It never receives user input; no password, token, phone, or email is logged.
8. **No feature creep**: the v0 “Documents” concept is not reintroduced; Resources is the label. Out-of-V1 items (moderator roles, rattrapage, attendance points, per-session change details, admin UI, GPS/routes, uploads) stay out.

### Work order and milestones

| Date | Phase | Verifiable goal |
| --- | --- | --- |
| 29 Nov | Parts 1–3 frontend | Attendance removed; 13 routes compile; responsive phone/tablet/desktop layouts; mock session/route guards and local mock UI states in place. |
| 30 Nov | Contract freeze | Names/signatures in `CampusDataSource.ts` frozen; deferred questions stay open. |
| 3 Dec | Frontend acceptance + DB link start | 13 routes compile; mock layer swap point exists; DB link begins by replacing only the data source. |
| 6 Dec | P1 flows | Auth-ready form screens, navigation, map, schedule, resources, points and mark-absence preview work end-to-end against the mock; no new features after this date. |
| 7–11 Dec | Tests/fixes | FR/EN coverage, class cascade, browser width sweep, Android/emulator run, two-account security test once backend exists. |
| 12–15 Dec | Docs/delivery | Final map, setup docs, source/date labels, handoff. |

Backend work starts only after the frontend is accepted, then: DB link → server functions (points, votes, absence confirm, notifications) → import script.

---

## [ORPHANS & PENDING]

### Backend phase

The following questions were explicitly asked and explicitly deferred by the user. **No answer has been chosen. Earlier suggested values are not decisions and must not be used as defaults.**

1. `ما المقصود بـ "My group" في Resources (Visibility/RLS)؟` — **Answered by approved default:** student `GROUP` (`profiles.group_id`).
2. `كيف تُعرض الأسماء في Board؟`
3. `ما تاريخ بداية الأسبوع A (مرجع حساب A/B)؟` — **Answered:** no fixed reference date. The student chooses A or B once; the app stores the choice plus that Monday and flips every Monday. Settings owns the control; Schedule uses the same saved value.
4. `كيف تُربط حسابات الأساتذة بالبريد؟`
5. `عند وصول مورد إلى 3 بلاغات، هل يُخفى تلقائياً؟`
6. `بيانات التواصل في Welcome/About: قيم حقيقية أم placeholders في config؟`
7. `قائمة المباني/القاعات وصورة الخريطة الأصلية: من يوفرها؟`
8. `ما الذي تحقق بالفعل من التبعيات/الموافقات؟ (اختر ما ينطبق)`
9. `ما قيمة الـ daily cap للنقاط بالضبط؟`

Additional backend-phase confirmations:

- The attendance table and any rule about it are no longer needed. **Resolved:** `public.attendance` was dropped by the approved migration.
- Written FSM permission for EduPage import: not supplied.
- Android device/emulator availability and Expo development build/EAS path: unconfirmed.
- Expo push credentials and notification permission flow: unconfirmed; push is the first feature to cut if blocked.
- Corrected `specialty > group > TD > TP` chain: **resolved in the DB phase** by allowing `groups.type = GROUP`, keeping `parent_td_id` as the generic parent, and adding `profiles.group_id`. Test rows confirm `GROUP → TD → TP`.
- Timetable source/import date: source is `FSM EduPage`; `src/config/app.ts` keeps `timetableSourceDate: ''`, and the UI shows “Non disponible” / “Unavailable”. No `[date]` placeholder.
- Contact details: `src/config/app.ts` uses `[team email]` / `[project link]` placeholders only.
- Map image and authoritative building/room list: not supplied; `map.tsx` is explicitly labeled illustrative and uses schematic mock data.

### v0 inventory (`the project identefication/campus-guide-version-0.0`) — historical source only

Shorthand: `v0/…` = `the project identefication/campus-guide-version-0.0/…`.

The tables below describe the original static prototype only. Attendance appears here as historical v0 evidence; it is **not** a current route, screen, component, mock model, mock dataset, facade method, navigation item, Home tile, or translation key in `CampusGuide/src`. Current scope is recorded in `[SYSTEM_FLOW] → Screen map`.

Confirmed global facts: 14 HTML files + 14 CSS files + `README.md`; **no JavaScript files**, **no `<script>` tags**, **no inline handlers**, **no `localStorage`/`sessionStorage`/`fetch`**. `README.md` confirms “No JavaScript. Nothing is saved.” Every page loads Bootstrap 5.3.2 from jsDelivr, then one page-specific CSS file, then a `data:,` favicon. All 6 forms use `method="get"`; text fields have no `name` attributes, so submissions only navigate to another `.html` file and carry no data. All dynamic behavior is CSS-only (`:has()`, `:target`, `:user-invalid`, `popover`/`popovertarget`, `details/summary`, hidden radios/checkboxes, native constraints). This requires a recent browser and cannot be ported to React Native.

#### v0 HTML pages

| File | Screen / role | Forms & fields | Links / navigation | CSS-only interactions | Placeholders / fake content |
| --- | --- | --- | --- | --- | --- |
| `v0/index.html` | Public welcome/landing | None; language radios `top-fr`/`top-en` (L28–31) | Brand→self; Log in→`login.html`; Create account→`register.html`; `#team`, `#contact` | `.lang-links:has(#top-*:checked)` highlight (`index.css:92`); redundant `body:has(...)` (`:109`); **no translation** | `[team email]`, `[project link]`; unofficial disclaimer |
| `v0/login.html` | Login | Form→`home.html` GET: email `required`, password `required`, `.field-error` | Brand→index; back→index; register; lang radios | `:user-invalid` error reveal (`login.css:73–75`); `:has` lang highlight | Any valid-looking email + any password accepted |
| `v0/register.html` | Registration | Form→`home.html` GET: email, phone `pattern="[0-9]{8}" maxlength=8`, password, specialty `required`, TD, TP | Brand/back/login; lang radios | `:user-invalid`; `:has` lang | `[Other specialty]`; fabricated TD1/2, TP1/2 |
| `v0/home.html` | Post-login dashboard | None | Sidebar 11 items (hardcoded “3 unread”, Log out→index); bell→notifications; Next session→`schedule.html#next`; 6 shortcuts; notice card | Sidebar `popover` + `:popover-open` + `body:has(...)` (`home.css:104–141`); badge `3` | `Hello, [Name]`; `Subject · 10:15 · Room`; timetable update `28/11` |
| `v0/schedule.html` | Timetable A/B | None | Sidebar; week radios; 15 session radios; 15 detail cards link room→`map.html#building-3`; `#next` anchor | `.schedule:has(#week-*:checked)` week switch; 15 `:has(#s-…:checked) .d-…` detail rules; hint hide; `#next:target` | `[Class name]`, `[Subject]`, `[Type]`, `[date]`, `[Room]`, `[Building]`, `[Teacher]` ×15; fabricated Week B; “FSM EduPage” source label |
| `v0/map.html` | Campus map | None | Sidebar; `details/summary` picker with 9 `?pick=N#building-X` links; 6 anchors; 6 SVG `<a class="pin">`; 6 building cards; zoom radios | `:target` card + pin highlight; default Building 3; `:has(#zoom-2/3:checked)` SVG scale; `details[open]` arrow; **no typed search, no drag** | `[name]`, `[room list]` for buildings 1/2/4/5/6; only B3 rooms present; “Illustrative plan, not an official survey” |
| `v0/resources.html` | Resource board | Add-resource sheet: title `maxlength=100 required`, code/link `maxlength=500 required`, note `maxlength=300`, visibility select | Sidebar; 2 articles with vote radios, report checkboxes, Copy buttons; Add button; 3 popover sheets | Scope filter `:has(#scope-*:checked)`; sort `order:-1` via `:has(#sort-new:checked)`; vote score swap `:has(.v-up/.v-down:checked)`; report text swap; `:user-invalid`; sheet popover | `[name]`, `[link]`; hard-coded codes/scores; manual copy instruction; new resource never added |
| `v0/attendance.html` | Personal attendance log | Add sheet: date `required` (not prefilled), subject select (3 fixed), Present/Absent radios, Save | Sidebar; Add button; sheet | Sheet popover; `:user-invalid`; segmented radios | 3 static rows; nothing saved |
| `v0/points.html` | Points + leaderboard | None | Sidebar; `#my-points`/`#board` tabs; board scope radios | `:target` tab highlight; radio styling; `scroll-margin-top` | Balance `120 pts`, `+5/+1`, `340/310 pts`, `[Name]`, “top 10” claim vs 3 rows, `… Your rank`; hide-me has no effect |
| `v0/notifications.html` | Notification list | None | Sidebar; bell points to self | `.is-read` style; `.notification-list:not(:has(li)) + .notification-empty` (unreachable: 3 `<li>` hardcoded) | `TEACHER ABSENT · 29/11`, `Teacher [Name] … [Subject], 3 and 5 Dec.`, `28/11`, `21/11`, static “3 unread” |
| `v0/profile.html` | Profile view | None (text only) | Sidebar; Edit profile, Settings, Points, Log out | `.is-me` row rule unused here | `[Name]`; generic email · phone · class/TD/TP string |
| `v0/edit-profile.html` | Edit profile | Form→`profile.html` GET: name `pattern=".*\S.*" required`, phone 8 digits, specialty required, TD, TP, email `readonly` | Brand, back, Cancel, login, lang radios | `:user-invalid`; `:has` lang; no save | `[Other specialty]`; no prefill |
| `v0/settings.html` | Settings + About | 3 switches: notifications (checked), hide-from-board, language; no form | Sidebar; Change password→sheet; Team/contact→`index.html#team` | `.row-item:has(input:checked) .when-on` label swap; sheet popover | `Allowed` permission; “Demo: no email is sent”; `App version 1.0`; `FSM EduPage · [date]`; language does not translate; hide does not affect Points |
| `v0/mark-absence.html` | Teacher: mark absence | Form: from/to date `min="2026-11-29"`, 3 session checkboxes, confirm-on (popover trigger), confirm-off `disabled` | Sidebar; Done/Cancel close sheet | `:has(input:checked)` swaps confirm buttons + “Select at least one session.”; sheet popover; inline `text-transform:none` | `Subject · Class` ×3; no date filtering, no end≥start check; “Demo: nothing is saved and no notification is sent.” |

#### v0 CSS files

All 14 CSS files define the same 13 custom properties at L2–16 (`--cg-navy`, `--cg-navy-dark`, `--cg-ink`, `--cg-muted`, `--cg-card`, `--cg-border`, `--cg-line`, `--cg-side`, `--cg-session`, `--cg-map`, `--cg-error`, `--cg-sidebar-width`, `--cg-topbar-height`), the same base/reset at L19–41, and `:focus-visible` at L34.

| File | Selectors / features | Keyframes / media | Unique logic | Notable unused rules |
| --- | --- | --- | --- | --- |
| `v0/index.css` | `:root`, base, `.btn-cg*`, `.segmented`, `.cg-card*`, `.public-topbar/.lang-links/.public-main/.w-*`, `@media ≥768`, `body:has(#top-*)` | none | `:has` language highlight + duplicate rule | `.section-label`, `.mt-cg`, `.mobile-only-bar`, `.w-form/.w-login`, `.card-heading/.card-text-sm` |
| `v0/login.css` | Forms + `:user-invalid`, public, topbar/bell, `@media ≥768` | none | Form error reveal; lang highlight | `.muted`, `.stack`, `.form-select.cg-input`, `.w-landing/.w-form`, `.icon-end`, `.bell-badge` |
| `v0/register.css` | Same shared groups as `login.css` | none | Same validation pattern | `.muted`, `.section-label`, `.mt-cg`, `.w-landing/.w-login`, `.icon-end`, `.bell-badge` |
| `v0/home.css` | Cards, `.tile`, topbar, app shell/nav, 4 responsive blocks | `drawer-in`; `prefers-reduced-motion` | Popover drawer + backdrop + `body:has(.sidebar:popover-open)` lock | `.muted`, `.section-label`, `.mt-cg`, `.row.form-columns`, `.topbar-title` |
| `v0/schedule.css` | Segmented, cards, `.timetable/.slot/.anchor`, week switch, shell, 15 `:has` detail rules, `#next:target` | `drawer-in`; media 128/140/147/144 | Week switch, per-slot detail, deep-link preselection | `.section-label`, `.mt-cg`, `.card-heading/.card-text-sm`, `.topbar-title` |
| `v0/map.css` | `.anchor`, `.picker`, `.map-frame/.map-scroll`, `.map-zoom/.pin`, `.building-card`, `:target` | `drawer-in`; 5 media blocks | Building selection via `:target`, default B3, zoom via `:has` | `.page-title`, `.section-label`, `.row.form-columns`, `.card-heading/.card-text-sm`, `.topbar-title` |
| `v0/resources.css` | Buttons, segmented, cards, forms, `.votes`, report, filter/sort, `.copy-value`, `.sheet`, shell | `sheet-in`, `drawer-in`; media 150/192/204/208/211 | Votes, report toggle, scope/sort, sheet, manual-copy styling | `.section-label`, `.mt-cg`, `.row.form-columns`, `.btn-cg-outline`, `.card-heading/.card-text-sm`, `.topbar-title` |
| `v0/attendance.css` | Buttons/segmented/cards/forms, row-list, sheet, shell | `sheet-in`, `drawer-in`; media 129/171/183/187/190 | Add-attendance sheet | `.page-title`, `.muted`, `.section-label`, `.row.form-columns`, `.btn-cg-outline`, `.card-heading/.card-text-sm`, `.row-item.is-me`, `.topbar-title` |
| `v0/points.css` | Segmented/cards/row-list, `scroll-margin`, `:target` tabs, `.board-switch`, shell | `drawer-in`; media 132/144/148/151 | Tab highlight via `:target`; board radio styling | `.page-title`, `.muted`, `.stack`, `.row.form-columns`, `.card-heading/.card-text-sm`, `.topbar-title` |
| `v0/notifications.css` | Cards, row-list, `.is-read`, unreachable `.notification-empty`, shell | `drawer-in`; media 114/126/130/133 | `:not(:has(li))` empty-state rule (cannot fire) | `.page-title`, `.section-label`, `.mt-cg`, `.row.form-columns`, all `.row-item*` rules |
| `v0/profile.css` | Buttons/cards/row-list, shell | `drawer-in`; media 125/137/141/144 | Static row links | `.page-title`, `.muted`, `.section-label`, `.stack`, `.row.form-columns`, most `.btn-cg*`, `.card-heading/.card-text-sm`, `.row-item.is-me`, `.topbar-title` |
| `v0/edit-profile.css` | Forms, public, topbar, `@media ≥768` | none | Readonly email style; validation | `.page-title`, `.muted`, `.section-label`, `.mt-cg`, `.w-landing/.w-login`, `.icon-end`, `.bell-badge` |
| `v0/settings.css` | Buttons, row-list, switches, sheet, shell | `sheet-in`, `drawer-in`; media 93/135/147/151/154 | ON/OFF + language label swap | `.page-title`, `.muted`, `.section-label`, `.stack`, `.mt-cg`, `.row.form-columns`, `.btn-cg-outline`, `.row-item.is-me`, `.topbar-title` |
| `v0/mark-absence.css` | Buttons, **dead forms block L60–75**, row-list, session/date, sheet, shell | `sheet-in`, `drawer-in`; media 115/157/169/173/176 | Confirm-on/off swap; none-selected message | Whole forms block L60–75; `.form-error` has no rule; `.page-title`, `.stack`, `.row.form-columns`, `.row-value/.is-me`, `.topbar-title` |

Cross-file duplication: 168 exact declaration lines are identical in ≥2 CSS files; 14 are identical in all 14. The repeated groups are `:root` tokens + base/reset + helpers (14/14), topbar (13/14), `.btn-cg*` (9/14), `.cg-card*` (9/14), forms/`:user-invalid` (6/14), `.row-list` (6/14), `.segmented` (5/14), public page styles (4/14), sheets (4/14), app shell + `drawer-in` (10/14), and `.page-width` with different max widths (10/14). `README.md` explicitly warns that every token change must be repeated in every file.

#### v0 function/logic decision table

`KEEP` = keep the behavior/content as a requirement; `CHANGE` = reimplement with RN state/components; `DELETE` = drop the v0 mechanism or fabricated value.

| File(s) | Function / logic | What it does | Where used | Decision & reason |
| --- | --- | --- | --- | --- |
| All HTML L8–10; all CSS | Bootstrap CDN CSS + per-page CSS + `data:,` favicon | Styles static prototype; needs internet | Every page | **CHANGE** — no CDN CSS in RN; port token values into one `theme.ts`; use RN primitives. |
| 14 CSS `:root` L2–16 | 13 design tokens | Shared palette/dimensions duplicated 14× | Every CSS file | **CHANGE** (values **KEEP**) — single theme module. |
| 14 CSS L19–41 | Base reset, `.stack`, `.mt-cg`, `.muted`, `.section-label` | Common layout rhythm | Every CSS file | **CHANGE** — RN global styles; several helpers unused locally. |
| 9 CSS `.btn-cg*` L43–58 | Primary/outline buttons, disabled overrides | Full-width 48 px navy buttons | index, login, register, edit-profile, attendance, resources, profile, settings, mark-absence | **CHANGE** — `Pressable` + shared `PrimaryButton`; keep size/color/intent. |
| 6 CSS forms L60–75 | `.cg-input`, focus ring, `[readonly]`, `:user-invalid` | CSS-only validation display | login, register, edit-profile, resources, attendance (+ dead copy in mark-absence) | **CHANGE** — validate in TS and render explicit error text. |
| 5 CSS `.segmented` L60–72 | Hidden radio + `label` selection | Tab-like choice control | index (lang), attendance (status), resources (scope/sort), schedule (week), points (tabs) | **CHANGE** — state-driven `Pressable` segments. |
| 9 CSS `.cg-card*` | Card container/heading/text | Reusable card surface | 9 pages | **KEEP** look / **CHANGE** implementation to shared `Card`. |
| 6 CSS `.row-list/.row-item` | List rows with `.row-value`, `.is-me` | Settings/list rows, leaderboard, attendance | attendance, points, notifications, profile, settings, mark-absence | **CHANGE** — mapped RN rows. |
| 13 CSS `.topbar`, `.bell-badge` | Sticky header + unread badge | App chrome | 10 sidebar pages + login/register/edit-profile | **CHANGE** — `AppShell`; hardcoded `3` → mock unread count. |
| 10 HTML sidebars + 10 CSS L104–141 | `popover`, `popovertarget`, backdrop, `drawer-in`, `body:has(...)`, desktop sidebar | Responsive drawer with 11 links | All authenticated pages | **CHANGE** — RN drawer state; **KEEP** destinations/aria intent. |
| 10 CSS `.app-main/.app-content/.page-width` | Main column offset by 264 px; max widths 640–1280 | Desktop/phone layout | Same 10 pages | **CHANGE** — RN flex layout and `useWindowDimensions` ≥1024. |
| 4 HTML sheets + 4 CSS `.sheet` | Bottom-sheet popovers | Dialog overlays | resources, attendance, settings, mark-absence | **CHANGE** — RN overlay state; `popovertarget` has no RN analogue. |
| Lang radios + 4 CSS `:has` rules | FR/EN highlight | Changes which label is navy/bold | index/login/register/edit-profile | **CHANGE** — real i18n context; **DELETE** assumption that highlight equals translation; `index.css:109` duplicates `:92`. |
| `login.html`, `register.html`, `edit-profile.html` forms | GET navigation to home/profile | No `name`, no storage | Auth/public pages | **CHANGE** — local validation + mock handlers; real field names only with backend. |
| `index.html` L21–49 | Landing cards, team/contact, CTAs | Explains app, credits team, links auth | Welcome | **KEEP** flow / **CHANGE** placeholders to `config/app.ts`. |
| `index.html:39,43`; `settings.html:53` | `#team` / `#contact` anchors | `#team` jump from Settings; `#contact` never referenced | 2 files | **CHANGE** `#team` to About/Team section; **DELETE** `#contact` as orphan. |
| `home.html` L42–58 | Greeting, next session, 6 tiles, notice | Dashboard shortcuts + fabricated notification | Home | **CHANGE** — derive from mock user/sessions/notifications; keep tile set. |
| `schedule.html:44–50` + `schedule.css:85` | Week A/B via `:has(#week-a/b:checked)` | Shows one `.week-panel` | Schedule | **CHANGE** — `useState<'A' | 'B'>`; Week B fabricated in v0. |
| `schedule.html:58–80,129–149` + CSS `:75–80` | Timetable slots, radio + `.slot-busy/.slot-empty` | 5×3 grid, selection border | Schedule | **CHANGE** — RN grid from mock sessions; `<table>`/adjacent-label cannot port. |
| `schedule.html:85–120,156–187` + CSS `:171–186` | 15 `:has(#s-…:checked) .d-…` rules | Tap slot → matching detail card; hide hint | Schedule | **CHANGE** — conditional render from selected session id. |
| `schedule.css:189–191`; `home.html:43` | `#next:target` deep link | From Home “Next session”, preselect first card | 2 files | **CHANGE** — pass route state/params instead of URL fragment. |
| `map.html:45–58` + `map.css:57–67` | `details/summary` picker, `?pick=N` | Native dropdown of 9 options | Map | **CHANGE** — RN searchable list/state; **`?pick=` params are dead**. |
| `map.html:61–72` + `map.css:85–89` | Inline SVG campus plan with 6 `<a class="pin">` | Illustrated map; pins navigate via fragment | Map | **CHANGE** — schematic RN view; keep disclaimer; replace fake rooms. |
| `map.css:102–113`; `map.html:42,78–101` | `:target` card + pin highlight, default B3 | Show one building card | Map | **CHANGE** — selected-building state + conditional card. |
| `map.html:74` + `map.css:76–77` | Zoom 1×/2×/3× via `:has` | Enlarge SVG, scroll/swipe; no drag | Map | **CHANGE** — zoom buttons + scrollable canvas. |
| `resources.html:42–57` + CSS `:131–134` | Scope filter + sort | Hides items, reorders `.newest` | Resources | **CHANGE** — filter/sort state over mock array. |
| `resources.html:61–68` + CSS `:116–121` | Vote radios + score swap | Score 24→25/23, 11→12/10 visually only | Resources | **CHANGE** — visual-only mock snapshot; **DELETE** fake fixed score spans; no vote counting. |
| `resources.html:76,96` + CSS `:124–127` | Report checkbox text swap | “Report”→“Reported”, no moderation | Resources | **CHANGE** — explicitly disabled placeholder; no report behavior. |
| `resources.html:73,93,120–139` + CSS `:135` | Copy popovers + `user-select:all` | Manual copy workaround | Resources | **CHANGE** — show code; **DELETE** workaround text; clipboard reserved for backend phase. |
| `resources.html:100,104–119` | Add-resource sheet form | GET to same page; nothing added | Resources | **CHANGE** — screen placeholder only; no persistence. |
| `attendance.html:42–46,47–68` | Static log + Add form | 3 fabricated rows; date not prefilled | Attendance | **CHANGE** — mock records; add action disabled until backend. |
| `points.html:43` + CSS `:83–90` | Tabs + board radio via `:target`/`:checked` | Highlights My points/Board and scope | Points | **CHANGE** — tab state; visual-only rule dropped. |
| `points.html:44–65` | Balance 120, history, leaderboard rows | Fabricated points, “top 10” vs 3 rows, `[Name]` | Points | **CHANGE** — static mock snapshots; **KEEP** game/not-official disclaimer. |
| `notifications.html:41–55` + CSS `:69–72` | 3 static items, `.is-read`, empty-state rule | Read/unread appearance; empty state never shown | Notifications | **CHANGE** — mock list + conditional empty state; **DELETE** unreachable CSS rule. |
| `profile.html:41–50` | Profile card + links | Static `[Name]`, generic contact text | Profile | **CHANGE** — mock user object; logout deferred. |
| `edit-profile.html:29–71` | Edit profile form | Nonblank name, 8-digit phone, specialty/TD/TP, readonly email | Edit profile | **CHANGE** — local mock save; **DELETE** assumption that data is stored. |
| `settings.html:42–45` + CSS `:73–78` | Three switches | ON/OFF labels swap only; no side effects | Settings | **CHANGE** — disabled placeholders; **DELETE** claim that hide affects Points or language translates. |
| `settings.html:43,46,57–66` | “Allowed” permission + password-reset demo sheet | Static status; “no email is sent” | Settings | **CHANGE** to backend-phase placeholders; **DELETE** demo-only claims. |
| `settings.html:48–53` | About rows | Version 1.0, `[date]`, team link | Settings | **CHANGE** — align with `appConfig`, keep team link in-app. |
| `mark-absence.html:43,47` | Date fields `min="2026-11-29"` | Hard-coded “today”; no `required`, no range check | Mark absence | **CHANGE** — validate ISO range; **DELETE** frozen literal. |
| `mark-absence.html:51–58` + CSS `:97–100` | Session checkboxes + confirm swap | Gating with no filtering | Mark absence | **CHANGE** — read-only preview; **DELETE** CSS-only gating. |
| `mark-absence.html:63–71` | “Absence recorded” sheet | Explicit demo disclaimer | Mark absence | **CHANGE** — disabled confirm placeholder; **DELETE** demo disclaimer in shipped UI. |
| All HTML constraints | `required`, `pattern`, `maxlength`, `min`, `readonly`, `disabled` | Browser-only validation | 6 pages | **CHANGE** — TS validation (`[0-9]{8}`, nonblank, max lengths, date order). |
| All accessibility scaffolding | `aria-*`, `role=`, `.visually-hidden`, `:focus-visible` | Screen-reader/focus support | Every page | **KEEP intent / CHANGE implementation** — RN `accessibilityLabel/Role/State`. |
| CSS-only visual machinery | `dvh`, `clamp()`, `env(safe-area-inset-*)`, keyframes, `prefers-reduced-motion`, `::backdrop`, details marker | Safe areas, animations, drawer chevrons | Subset of 14 files | **CHANGE** — `SafeAreaView`, RN layout; no CSS pseudo-elements. |

#### Additional v0 orphans and rejected items

- **No JS, no persistence:** no scripts, handlers, storage, API calls, backend, auth, email, clipboard, gestures, i18n engine, or notification delivery. All 6 form submissions are cosmetic GET navigations; no text field has `name`.
- **Dead/unlinked CSS:** `.card-heading`/`.card-text-sm` defined in 8 files but used only in `home.html`; `.row-item.is-me` defined in 5 files but used only in `points.html`; `.topbar-title` defined in 10 sidebar CSS files but present only in public HTML; `.btn-cg-outline` dead in attendance/resources/settings while `profile.css` button rules are dead; `.form-select.cg-input`, `:user-invalid`, `.field-error` dead in `login.css`; whole forms block `mark-absence.css:60–75` dead; `.form-error` in `mark-absence.html:56` has no rule; `.mobile-only-bar` absent from HTML; `.w-landing/.w-login/.w-form` variants dead where unused; `.bell-badge`/`.icon-end` dead in public CSS; `.row-list/.row-item*` dead in `notifications.css`; `.page-title`, `.muted`, `.section-label`, `.stack`, `.mt-cg`, `.row.form-columns` unused on many pages; `--cg-map` and `--cg-session` defined in all 14 but used once each; `id="contact"` never targeted; `#team` targeted only by Settings.
- **Fake interactions:** map `?pick=0…8` params never read; no typed map search and no drag; only Building 3 has rooms; votes change a number but never re-sort; report/copy/add-resource/add-attendance/save-profile/login/register/switches have no effect; hide-me does not change Points; language switch does not translate; password sheet sends no email; absence dates do not filter and are not compared; attendance date not prefilled; notification empty state cannot appear because 3 `<li>` are hard-coded.
- **Fabricated/static values:** `3 unread` in 11 sidebars and 10 bells; `Hello, [Name]`; `Subject · 10:15 · Room`; `28/11`; `120 pts`, `+5/+1`, `340/310`, “top 10”, `… Your rank`; `Allowed`; `App version 1.0` (folder says v0.0); `FSM EduPage · [date]`; `min="2026-11-29"`; absence dates `30/11`, `02/12`, `04/12`; `TEACHER ABSENT · 29/11`.
- **Bracket placeholders:** `[team email]`, `[project link]`, `[Other specialty]` ×2, `[Class name]`, `[Subject]` ×15, `[Type]`, `[date]`, `[Room]`, `[Building]`, `[Teacher]`, `[name]` ×7, `[room list]` ×5, `[link]`, `[Name]` ×4.
- **Fabricated datasets** explicitly listed in `README.md:38–41`: map drawing, rooms for buildings other than 3, Week B timetable, TD/TP groups, second specialty.
- **Patterns not portable to RN:** `popover`/`popovertarget`/`:popover-open`/`::backdrop`; `details/summary`; `:has`, `:target`, `:user-invalid`, `:checked + label`, `:focus-visible`; `role=`/`aria-*`; hidden radios as state; `<table>`, inline `<svg>` with nested `<a>`, inline `style="text-transform:none"`; CSS `content:` arrows and `-webkit-details-marker`; `dvh/vh`, `clamp()`, `env(safe-area-inset-*)`, `position:fixed`, `z-index`, media queries, `order:-1`, keyframes, `prefers-reduced-motion`; Bootstrap CDN-only classes (`.btn-close`, `.visually-hidden`, `.form-floating`, `.form-control`, `.form-select`, grid utilities).

---

## [DB LINK]

### Applied database changes

The approved SQL migration was run in Supabase SQL Editor for project `linuoswnroxtjfshuija`:

- `handle_new_user` now copies `full_name`, `phone`, `specialty_id`, `group_id`, `td_group_id`, `tp_group_id` and `language` from Auth metadata into `profiles`.
- Constraints/defaults: profile role/language, session type/week, resource visibility, notification type, `sessions.import_key` default, and `NULL week = every week`.
- Optional English columns added to `specialties`, `buildings`, `sessions`, `resources` and `notifications`.
- `public.attendance` dropped; `handle_new_user`, RLS policies, helper/RPC functions (`can_view_resource`, `get_board`, `get_resources`, `vote_resource`, `report_resource`) and read/aggregate grants are in place.
- No secret/service-role key is present in the app or repository; only `EXPO_PUBLIC_SUPABASE_URL` and `EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY` are read.
- Follow-up required for guest registration: `anon` needs `SELECT` on `specialties` and `groups` so the cascading class pickers can render before sign-up. All other tables remain authenticated-only.

### App wiring

- `.env.local` is ignored by Git and holds only the two public Supabase values.
- `src/data/supabaseClient.ts` creates one publishable-key client with `expo-sqlite/localStorage/install` and AppState-driven token refresh.
- `src/data/supabaseCampusDataSource.ts` implements every `CampusDataSource` method using Auth, direct reads and the approved RPCs.
- `src/data/index.ts` exports `supabaseCampusDataSource`; screens were not changed to import Supabase.
- `SessionContext` uses real `signIn`/`signUp`/`signOut` plus `subscribeAuth`; `NotificationsContext` waits for an authenticated session before reading DB notifications.
- `metro.config.js` and the `expo-router` web headers supply the WASM/SharedArrayBuffer setup required by `expo-sqlite` on web.

### Deferred backend work

Teacher absence confirmation, real notification delivery, EduPage import, teacher-profile linking, push credentials, final contact values, official map/rooms, daily cap and auto-hide after three reports still need product decisions and separate work. The mock implementation remains only as an in-memory fallback/reference.

---

## Verification (Frontend phase)

### Commands and static checks

- `cmd /c "npx tsc --noEmit"` — passed, no errors.
- `cmd /c "npx expo lint"` — passed, no errors or warnings.
- `cmd /c "npx expo-doctor"` — 20/20 checks passed, no issues detected.
- `src/app/` contains exactly **13 screen routes** plus three `_layout.tsx` files; no `+not-found` route was added.
- Case-insensitive scan for `attendance` inside `CampusGuide/src`: **0 matches**. The only current Attendance statements record that the DB table was dropped; v0 tables above are historical source evidence only.
- No `// TODO`, no `[date]`, no backend-client import outside `src/data`, no DB table/column creation, no RLS, no import script, and no persistence code in screens/routes.
- Every `logEvent(...)` call uses a fixed string literal; no event call receives input, email, phone, password, or token.
- FR/EN dictionaries: **212 keys each**, no duplicates, no missing counterpart, no missing `t(...)` key. Dynamic keys (titles, nav labels, visibility labels, weekday labels) are included.
- DB-link checks: `npx tsc --noEmit`, `npx expo lint` and `npx expo-doctor` passed; `npx expo export --platform web` produced all 13 route bundles successfully.
- Backend import scan: `@supabase/supabase-js` appears only in `src/data/supabaseClient.ts`; no route/component/context imports the client directly.
- No QA state-preview toggle was added. Placeholders remain only where allowed: `[team email]`, `[project link]`, and the illustrative map drawing pending the official image/room list.

### Browser width sweep

Checked in Microsoft Edge through the real login form. Per screen per width: page title after client-side navigation, no horizontal page scroll, and visible interactive targets ≥44 px. Burger is visible at 360/390/768 and absent at ≥1024; the 240 px sidebar is visible at ≥1024.

| Screen | 360 | 390 | 768 | 1024 | 1280 | 1440 | 1920 |
| --- | --- | --- | --- | --- | --- | --- | --- |
| Welcome | PASS | PASS | PASS | PASS | PASS | PASS | PASS |
| Login | PASS | PASS | PASS | PASS | PASS | PASS | PASS |
| Register | PASS | PASS | PASS | PASS | PASS | PASS | PASS |
| Home | PASS | PASS | PASS | PASS | PASS | PASS | PASS |
| Profile | PASS | PASS | PASS | PASS | PASS | PASS | PASS |
| Edit profile | PASS | PASS | PASS | PASS | PASS | PASS | PASS |
| Map | PASS | PASS | PASS | PASS | PASS | PASS | PASS |
| Schedule | PASS | PASS | PASS | PASS | PASS | PASS | PASS |
| Resources | PASS | PASS | PASS | PASS | PASS | PASS | PASS |
| Points | PASS | PASS | PASS | PASS | PASS | PASS | PASS |
| Notifications | PASS | PASS | PASS | PASS | PASS | PASS | PASS |
| Settings | PASS | PASS | PASS | PASS | PASS | PASS | PASS |
| Mark absence | PASS | PASS | PASS | PASS | PASS | PASS | PASS |

Result: **91/91 checks passed**. Fix applied during verification: client-side navigation initially kept the previous `document.title`; `AppShell` now mirrors each route's `generateMetadata()` title. The Expo Router `canGoBack()` render warning was also replaced with `useCanGoBack()`. No remaining fix from the width sweep.

### Map and timetable layout/copy follow-up

The full 91/91 sweep was repeated after these fixes and still passed. A targeted panel check at 768/1024/1280/1440/1920 also confirmed:

- The map building/rooms card and the desktop timetable details card sit completely inside the viewport; their selected-building name, room codes, and session fields are visible rather than clipped.
- The two-column cards use flex children with `minWidth: 0`, so the `Card` base `width: '100%'` no longer pushes a panel off-screen.
- The map canvas is sized from its own host width, removing the large blank area inside the map card; zoom `3×` still produces no page-level horizontal scroll.
- Map copy now uses the singular `Bâtiment` label, one illustrative-plan banner, a user-facing pin hint, distinct search label/placeholder, and room rows that show the room code under the `Salles` heading without repeating `Salle` on every row.
- The extra `Données illustratives` banner was removed from Map, Timetable, and Settings → About; the app-level unofficial notice remains only on Welcome and Settings → About.

### Part 3 decision checklist

| Part 3 item | Status | Evidence / reason |
| --- | --- | --- |
| FR/EN switchable on Welcome and Settings | **Done** | Segmented controls in `(public)/index.tsx` and `(app)/settings.tsx`; locale also available in every AppShell header. |
| Every string translated | **Done** | 212/212 FR/EN key parity; weekday labels moved into `strings.ts`; team roles are `LocalizedText`. |
| Mock session protects routes | **Done** | `(app)/_layout.tsx` redirects guests to `/login`; `(public)/_layout.tsx` redirects signed-in users to `/home`; logout returns to `/login`. |
| Loading state structurally present | **Done** | `AsyncView` for data reads, `SessionGate` while the mock session resolves. |
| Empty state structurally present | **Done** | `AsyncView empty` on every dataset screen; static Welcome/Login/Register/Settings own no dataset. |
| Error state structurally present | **Done** | `AsyncView error` on data screens plus explicit form-error banners. |
| Offline state structurally present | **Done** | `AppShell` renders the offline banner from `useNetworkStatus()` on web. |
| Failed save keeps input | **Done** | Edit-profile, resource-add, login and register handlers keep local draft state on validation or mock failure. |
| Confirm before delete | **Moved to Backend phase** | No delete action exists in current scope; the only delete flow belonged to student Attendance and was removed in Part 1. |
| Local mock vote/report/add/read/hide state | **Done** | `CampusDataSource` in-memory mutations; resources, notifications, board and settings screens reflect them. |
| Student and teacher roles in interface | **Done** | Welcome role list, separate drawer sections, Profile account role; no mock role switch. |
| Mark absence teacher-only enforcement | **Moved to Backend phase** | Teacher area label and warning are visible; real teacher-account detection/gating is deferred. |
| Unofficial notice limited to Welcome and Settings → About | **Done** | App-level notice is on those two screens; the map keeps its required illustrative-plan label. |
| QA state-preview switcher | **Done (omitted)** | No debug/state-preview control was added. |
| Deferred rules and values stay unanswered | **Done** | The week-anchor and class-chain questions are now answered above; the remaining verbatim questions plus attendance-table note stay under `[ORPHANS & PENDING] → Backend phase`. |
