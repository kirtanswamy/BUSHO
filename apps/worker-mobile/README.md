# BUSHO SHC Health Worker Mobile

An Expo Go-compatible React Native app for the SHC health-worker workflow. This app is isolated from the root BUSHO web application.

## Guardrails

- Run this package from this directory; do not add mobile dependencies to the repository root.
- Expo SDK 58 / React Native 0.88; no custom native prebuilds or custom native modules.
- Supabase is authoritative for identity, access, workflow state, and audit history.
- Auth sessions use chunked Expo SecureStore. Operational pending-submission payloads are also stored in SecureStore; auth tokens are never embedded in operational queue records.
- Do not run or add hosted/production database migrations from this app branch.
- No patient-identifiable data, diagnoses, or clinical encounter records.
- Do not infer CHO/ANM cadre from the app role.
- No medicine catalogue or EDL quick-picks until state mappings are verified and approved.
- Fixed unit chips are a UI convenience, not a medicine master.
- Interrupted writes are uncertain until reconciled against the server; never silently retry. A retry reuses the original case UUID. Duplicate-ID conflicts remain blocked when the case is not visible to the worker.
- Quantities are dated physical observations, never official/live inventory.
- Show Synthetic Pilot whenever synthetic records are active.

## Local setup

1. Use Node.js 22.13 or newer on the 22.x line, 24.3 or newer on the 24.x line, or Node.js 26 and later. Odd-numbered Node.js releases (23 and 25) are not supported by Expo SDK 58 tooling.
2. Copy `.env.example` to `.env`; set the Supabase URL and publishable key. Never use a service-role key in an Expo public variable.
3. From this directory run:

   ```sh
   npm install
   npx expo install --check
   npm run typecheck
   npm run doctor
   npm start
   ```

4. Open with a matching Expo Go SDK 58 client on Android or iOS.

Use `npx expo install` for future Expo-managed dependencies and commit the generated package-local lockfile.

## M1.1 status

Foundation: Expo entry, light-first/high-contrast tokens, A-/A/A+ type scale, reusable primitives, canonical shield, and chunked SecureStore-backed Supabase client.

## M1.2 status

Authentication and worker identity gate implemented:

- Password sign-in through Supabase Auth; no public sign-up.
- Session restoration and refresh using the package's SecureStore adapter.
- Access requires an active `profiles` row with role `worker`.
- Requires exactly one active worker row linked by `auth_user_id`, with worker role.
- Requires exactly one current active `user_facility_assignments` row for that worker's facility and role.
- Requires the linked facility to be active and verified.
- Access-denied and verification-unavailable states are distinct; sign-out is available.
- Synthetic facilities display a persistent `Synthetic Pilot` marker on the authenticated screen.

This milestone does not create or modify database schema, does not provision users, and does not yet expose stockout or field-update workflows. A missing verified SHC-to-PHC service link does not block sign-in; it will gate stockout workflow access separately.


## M1.3 status

Worker application shell added:

- Four-tab navigation: Home, Stockouts, Field Updates, Facility & Profile.
- Verified workers are routed into the authenticated shell.
- Home identifies the assigned facility and access-verification state.
- Stockouts and Field Updates currently show explicit not-yet-connected states; they do not fabricate cases, counts, stock levels, or submission success.
- Facility & Profile shows the verified worker/facility identity and provides sign-out.
- Synthetic Pilot remains visible for synthetic facility records.

M1.3 does not yet connect operational stockout or receipt-evidence queries. Those require schema/workflow verification before implementation.


## M1.4 read-only stockout integration

- Stockouts tab reads cases from `stockout_cases` scoped to the signed-in worker and assigned SHC; database RLS remains authoritative.
- The screen checks the current verified SHC-to-PHC service link and verifies the linked PHC record before displaying readiness.
- Case cards show the recorded medicine, strength/form, observed/requested quantities, observation date, status, and synthetic-data marker.
- Field Updates reads the immutable `stockout_case_events` timeline for the signed-in worker's cases.
- Pull-to-refresh and explicit retry are available. No local case counts or fabricated events are generated.
- M1.4 was read-only. M1.5 adds the separately reviewed demo-only write permission and guarded worker submission described below.


## M1.5 status — worker stockout submission

- Stockouts includes a guarded submission form for medicine name, strength/form, observed/requested quantities, fixed unit chips, observation source, local observation date, and a short non-patient note.
- Submissions are sent directly to the existing `stockout_cases` table with the verified SHC, PHC, worker, and matching operational/synthetic data mode. The database transition guard and RLS policies remain authoritative.
- The app does not use a medicine catalogue, infer medicine standards, collect patient information, or claim official procurement.
- Only explicit submission to PHC is offered. Draft editing is not represented as complete in this milestone.
- A worker-scoped pending submission is written to chunked SecureStore before the network request. Legacy AsyncStorage markers are migrated on read. If the request is interrupted, the app queries the server using the exact case UUID; an explicit retry reuses the same UUID and payload. Duplicate-ID conflicts that are not visible under worker access are blocked for administrator verification.
- The demo project's authenticated role has table-level `INSERT` and `UPDATE` on `stockout_cases`; RLS remains enabled and existing role/ownership policies and database transition/field-ownership triggers remain in force. No DELETE grant was added. This permission change was applied directly to BUSHO-Demo only; it was not applied to BUSHO production and is not yet represented by a checked-in migration.
- No schema, columns, workflow triggers, RLS policies, or production settings were changed.
- Before enabling writes in any other environment, review and promote the exact grants through a version-controlled migration.


## M1.6 — worker experience and reliability pass

- Home uses a clearer facility-focused workspace layout and direct navigation to Stockouts and Field Updates.
- Shared UI surfaces, buttons, form fields, and the safe-area-aware floating tab dock have been refined.
- Facility & Profile exposes persisted A-/A/A+ text sizing and Standard / High Contrast display preferences. These are local display preferences, not permissions or role settings.
- Connectivity banners appear across worker tabs. Stockout submission is disabled while the device reports offline, without discarding the open form.
- Stockouts supports All / Active / Completed filters and search across medicine, strength/form, and status. Only explicit `closed` and `cancelled` states are counted as completed; reaching SHC is not by itself treated as case closure.
- Each case links to a focused Field Updates timeline. The timeline displays the event action and the recorded status transition, including PHC availability observations and generic case updates.
- The case list currently loads the latest 50 cases for the signed-in worker and assigned SHC; it does not claim to be an unlimited history.
- Pending submissions are persisted in SecureStore, validated on recovery, reconciled against the server, and prevented from being silently duplicated. A duplicate-ID conflict that is not visible to the worker remains blocked for administrator verification.
- This milestone is an app-side implementation pass. It does not authorize new production database grants, change the official workflow, or establish production readiness.


## EAS build and release setup

The EAS profiles are defined in `eas.json`:

- `preview`: internal Android APK, using the EAS `preview` environment. Configure this environment with the BUSHO-Demo Supabase URL and publishable key.
- `production`: store distribution build, using the EAS `production` environment and remote auto-incremented build numbers.

### One-time EAS project link

From `apps/worker-mobile`, sign in with the Expo account that owns this app and link the project:

```sh
npx eas-cli login
npx eas-cli init
```

Commit the `extra.eas.projectId` that EAS adds to `app.json`. Do not invent or share the project ID between unrelated Expo accounts.

### Configure build-time Supabase variables

Create these two variables in the EAS **preview** environment using the Expo dashboard or `eas env:set`:

- `EXPO_PUBLIC_SUPABASE_URL`: BUSHO-Demo project URL (plaintext).
- `EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY`: BUSHO-Demo publishable key (sensitive visibility).

The `EXPO_PUBLIC_` prefix means these values are included in the client app bundle. A publishable key is intended for client use; never configure a service-role or secret key in the mobile app. Keep the preview environment pointed at synthetic/demo data.

The production EAS environment should only be configured with the production URL and publishable key when the production app rollout is approved. **Do not enable stockout writes in production** until the required database grants are reviewed, recorded in a version-controlled migration, and deliberately deployed. The existing worker INSERT/UPDATE grant was applied to BUSHO-Demo only.

### Build commands

```sh
# Internal Android APK for controlled pilot testing
npx eas-cli build --platform android --profile preview

# Store builds (Android AAB and iOS archive)
npx eas-cli build --platform all --profile production
```

EAS will prompt for Android/iOS signing credentials when needed. Keep those credentials in Expo's credential manager; never commit keystores, provisioning profiles, certificates, or service secrets.

Before a public release, complete the synthetic acceptance test, verify sign-in and role/facility scoping on real devices, review privacy and accessibility, and confirm that the selected Supabase environment matches the intended rollout.

## Verification and release boundary

- The last user-reported local verification before M1.6 changes passed `npm run typecheck` and `npx expo-doctor` (20/20). M1.6 changes still require a fresh local typecheck, Expo Doctor run, and device test.
- Supabase Demo and production project availability must be checked before live integration tests. An inactive or restoring project cannot be used to verify a live workflow.
- Expo Go is the current development/testing target. Before distribution, move to an Expo development/production build, configure EAS credentials and app identifiers, verify Android/iOS release builds, and run a controlled synthetic acceptance test. Do not promote the mobile write permission to production as part of this UI milestone.


### CI dependency verification — 2026-12-07

- Aligned the Expo SDK 58 package set with the SDK's bundled compatibility map. The committed versions are `expo@~58.1.1`, `expo-network@~58.0.6`, and `expo-router@~58.0.34`; the package-local lockfile resolves the matching versions.
- The validated dependency refresh run [47741119292](https://github.com/kirtanswamy/BUSHO/actions/runs/47741119292) completed successfully on GitHub Actions. It performed a clean `npm ci`, `npx expo install --fix`, `npx expo install --check`, `npm run typecheck`, `npx expo-doctor@1.21.9`, and `npx expo export --platform android`. Every step passed.
- The generated `package.json` and `package-lock.json` were committed together as `04ea613a7eed35eb9eb1745301fd6e4ae8be92d6`. The temporary dependency-refresh workflow was subsequently removed; the regular Worker Mobile CI remains the ongoing validation path.
- These results are cloud CI evidence. They do not establish a physical-device test, Expo Go client compatibility on the target handset, demo-account sign-in, offline/interrupted-write acceptance, or a native EAS APK/AAB/iOS release build. Those remain separate verification steps.
