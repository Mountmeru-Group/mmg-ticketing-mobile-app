# Release guide — Setu (Android)

Written in Phase 5 (2026-10-16). Covers building each EAS profile, getting the Android signing hash for IT (ask A2),
handing an APK to testers, and the checklist that must be complete before any production build.
Updated 2026-10-29 for the first production build (Google Play internal testing): developer-token screen deleted,
PROD URL set, version 1.0.0, release-bundle check fixed.
Updated 2026-11-03 for the second production build, after UAT testing passed: versionCode 3, the production target,
bundle, permissions and readiness re-verified (§5a). Not built.
Updated 2026-11-06 for the third production build, after UAT testing of G9 completed: versionCode 4, the release-bundle
check made to pass again (it had failed since G9 on an example email address, §6), and what a production build does
differently from the UAT build that was tested (§5b). Not built.
Updated 2026-11-06 (later) for the fourth production build: versionCode 5, email sign-in opened to PRODUCTION, push
enabled for production, and the table of every remaining UAT/PROD difference (§5c). Not built.
Updated 2026-11-17 for the fifth production build: versionCode 6. The API environment became a RUNTIME choice (Login's
gear): no profile fixes it, every release build starts on Production, and the build guard, the bundle check and their
tests were rewritten for that (§1, §5d, §6). Saved filters on the phone and search on long dropdowns ship in it too. Not built.
Updated 2026-11-17 (second and third briefs) for the sixth production build: versionCode 7. Saved filters sync with the
web portal (the Service Desk's saved views), Status is a multi-select, and the environment switch moved into the drawer,
for everyone, behind a password (the second brief's ADMIN-only rule was withdrawn by the third) (§5e). versionCode 6 is on
Google Play. Not built.
Updated 2026-11-18, still versionCode 7 (never uploaded): every ticket filter is a multi-select, sent as comma lists in
the live portal's format; the environment switch is **ADMIN only, with no password** (the gate is removed); the drawer's
account card and the switch sheet are redesigned (§5f). Not built.
Updated 2026-11-26 for the next production build: **versionCode 9** (versionCode 8 is on Google Play). An ADMIN-only
Analytics section, three screens, built against a contract the backend has **not deployed**: on today's servers it shows
"Analytics isn't available yet" (§5g). Not built.
Updated 2026-11-27, still versionCode 9 (not yet uploaded): Analytics screen two gets a search field, "Name or email",
that filters on the phone over every page loaded first, capped at 10 pages, and says when it cannot cover everyone
(§5g, addendum). Not built.
Updated 2026-12-03 for the next production build: **versionCode 10** (versionCode 9 was never uploaded; 8 is on Google
Play). The **Analytics section is removed** from the app. The audit log gains a **People** tab and **one person's
activity**, both built from AUD-1 alone (§5h). Not built.

**Where things stand**

| Item | State |
|---|---|
| App identity | `Setu` (renamed 2026-10-23; `Mount Meru Service Desk` from Phase B, 2026-10-20, and `MMG Service Desk` before that), package `com.mountmeru.servicedesk`, version **`1.0.0`**, versionCode **`10`** (`app.json`, set 2026-12-03; `9`, set 2026-11-26, was never uploaded). versionCode `8` is the latest AAB on Google Play, and `2` (set 2026-10-29) was the first; every build before them was `0.1.0` / `1` |
| Android SDK | targetSdk **36**, compileSdk 36, minSdk 24 (re-checked 2026-10-29, 2026-11-03 and 2026-11-06). Not set in this repo: the Expo SDK 57 template reads them from React Native 0.86's version catalog (`node_modules/react-native/gradle/libs.versions.toml`) through the `expo-root-project` Gradle plugin (`ExpoRootProjectPlugin.kt`, which falls back to **35** if the catalog has no `targetSdk`). Re-check after any Expo or React Native upgrade |
| Icons | Built from the official Meru logo (`assets/brand/meru-logo.png`, the web portal's own file) and wired in `app.json` (see §7). Re-audited in Phase C: no placeholder file remains. The blue "MMG" ticket icon seen on a phone is an APK built before Phase B (commit `8ffe265`); uninstall it before installing the next build, because some launchers keep the old icon. Source is only 689 × 478, so get a vector or ≥ 2048 px master before a store release |
| Splash | **Wired (Phase C, 2026-10-20).** `expo-splash-screen` ~57.0.10 is installed and configured in `app.json`. It shows the Meru logo with "Setu" on white (image regenerated 2026-10-23, §7), and stays up until the first screen is ready (`src/navigation/splash.ts`), so no blank frame shows between the splash and the app. Takes effect from the next build |
| `preview` APK | Ready to build with your Expo account (§2). Since 2026-11-17 it starts on **Production**, like every release build. Since 2026-11-18 only an **ADMIN** can switch, from the drawer's Environment row (no password); any role may then sign in on UAT and stays there (§5f) |
| Signing in | **Microsoft sign-in and email and password sign-in, on every build (UAT and PROD)** since 2026-11-06: the backend confirmed the email endpoint on PRODUCTION (⚠ contract still assumed, 02-AUTH §8). The `__DEV__` developer-token screen was **deleted on 2026-10-29** (§5). AUTH-P2 is live on UAT (02-AUTH §7); production is still unconfirmed (§5) |
| `production` AAB | **versionCode 10: ready to build, not built** (§5h). versionCode 8 is already on Google Play. (Earlier: versionCode 9, §5g, never built; versionCode 7, §5f.) It starts on **PRODUCTION**; an ADMIN can switch to UAT from the drawer (§5f). Email sign-in and, with `GOOGLE_SERVICES_JSON` set in the production EAS environment (Ronit, 2026-11-06), push. Open items outside this repo are in §5 |

---

## 1. Build profiles (`eas.json`)

| Profile | Output | Distribution | Backend | Notes |
|---|---|---|---|---|
| `development` | Dev-client APK | internal | UAT only | Not in `eas.json`. Needs `expo-dev-client`, which is not installed (§8). A `__DEV__` build is UAT only, whatever is stored, and has no switch |
| `preview` | APK | internal | Person's choice; **Production** on a fresh install | Release-mode build for testers. Testers switch to UAT once (Login → gear) |
| `production` | AAB | store | Person's choice; **Production** on a fresh install | Google Play. PROD URL `https://servicedesk.mountmerugroup.com/api/v1` set in `src/config/env.ts` on 2026-10-29 |

How the backend is chosen (since 2026-11-17; before that, each profile set `EXPO_PUBLIC_APP_ENV`):
- **The person chooses**, on Login: the gear at the top right of the red panel opens a sheet with Production and UAT and
  their host names. "Switch and sign out" signs out and clears everything first (02-AUTH §9).
- A fresh install is on **Production**, in every release build. The choice is stored on the phone
  (`src/store/environment.store.ts`, SecureStore key `mmg.app.environment`) and kept until the person changes it back.
- A `__DEV__` build is **UAT only**: it has no gear, ignores a stored PROD, and `apiBaseUrlFor('PROD')` throws
  (CLAUDE.md rule 4). This is the development-build guard, unchanged in strength; it now lives only in the app.
- **No URL and no environment is in `eas.json`.** `EXPO_PUBLIC_APP_ENV` is no longer read by anything.
- Upgrading from versionCode 5 or earlier: the old session named no environment, so it is not restored; the person signs
  in once more (02-AUTH §9.4). A `preview` tester lands on Production and switches to UAT once.

**Build guard.** `scripts/eas-build-guard.js` runs on the EAS server before `npm install` (`eas-build-pre-install` hook in `package.json`). Since 2026-11-17 it fails the build within seconds, on **every** profile, when:
- the PROD or the UAT URL in `src/config/env.ts` is missing or empty (every release build starts on PROD and offers UAT), or `env.ts` cannot be read (fails closed); or
- `EXPO_PUBLIC_APP_ENV` is set at all, in `eas.json` or as an EAS environment variable (the app ignores it, and it would mislead).

Its old rules (PROD refused on any profile but `production`; `production` refused without PROD) assumed the URL was
fixed per profile, and are gone with that premise.

Preview the guard's verdict locally (Git Bash):

```sh
EAS_BUILD_PROFILE=production node scripts/eas-build-guard.js                              # OK
EAS_BUILD_PROFILE=preview    node scripts/eas-build-guard.js                              # OK
EAS_BUILD_PROFILE=production EXPO_PUBLIC_APP_ENV=PROD node scripts/eas-build-guard.js     # refused: no longer used
```

`npm test` runs the same verdicts (`tests/release/production-readiness.test.mjs`), including a copy of the guard pointed
at an `env.ts` with an empty PROD URL, one with an empty UAT URL, and none at all: each refused for both profiles.

**Versioning.** `cli.appVersionSource` is `local`, so `app.json` is the only source of `version` and `android.versionCode`.
- Bump `android.versionCode` by 1 for every build you hand out or upload. Never reuse a number: Android refuses to install a lower versionCode over a higher one, and Play rejects duplicates.
- Change `version` (the name users see) when the release content changes.

**eas-cli** is **not** a project dependency: it was removed on 2026-10-16 (`6c67728`). `eas.json` requires `>= 24.8.0`.
- Run it as `eas …` from a global install, or as `npx eas-cli@24.8.0 …`.
- Don't type `npx eas …` (as this guide used to say). Without a local eas-cli, npx fetches the npm package named `eas`,
  which is a different package.

## 2. First build — commands, in order

Run these yourself: they need your Expo account. Use PowerShell or Git Bash, in `mmg-ticketing-mobile-app`.

1. Review the Phase 5 changes, then commit them on `dev`.
   - EAS uploads the working tree (respecting `.gitignore`, so no `.env` and no `android/`), and records the commit.
   - Building from a commit lets you trace each APK to its source.
2. `npm ci`. Only needed on a fresh clone. eas-cli is not in `package-lock.json` (§1).
3. `eas login`
4. `eas init` (done: `app.json` has `owner` and `extra.eas.projectId`)
   - It creates or links the Expo project `meru-servicedesk`.
   - It writes `owner` and `extra.eas.projectId` into `app.json`. Commit that change.
5. `eas build --platform android --profile preview`
   - When asked "Generate a new Android Keystore?", answer **Yes**.
   - EAS creates and stores the release signing key. This is the key whose SHA-1 IT needs.
6. `eas credentials --platform android`
   - Choose the `preview` profile.
   - Copy the **SHA1 Fingerprint** for §3.
   - Do not choose `production` here.

When step 5 finishes, EAS prints a build page URL and a QR code. That page has the APK (§4).

Later builds: bump `android.versionCode`, commit, then repeat step 5.

## 2a. Production build (Google Play internal testing)

Prepared on 2026-10-29 and **not built**: Ronit runs it after review. Use PowerShell or Git Bash, in `mmg-ticketing-mobile-app`.

**versionCode 5 (prepared 2026-11-06, not built).** Same steps. versionCode 4 is already on Play. Commit the changes of §5c, then run the build command in §5c. Read §5c first: it lists every remaining difference from the UAT build.

**versionCode 4 (prepared 2026-11-06, uploaded to Play).** Same steps as versionCode 3 below. In step 1, commit the 2026-11-06
changes (§5b): `app.json`, `scripts/verify-release-bundle.js`, `tests/release/production-readiness.test.mjs` and this
file. versionCode 3 is the latest on Play. Read §5b first: this build differs from the UAT build that was tested (no
email sign-in, no push, no environment chip).

**versionCode 3 (prepared 2026-11-03, not built).** Same steps. In step 1, commit the 2026-11-03 changes (§5a). The
differences:
- versionCode 2 is already on Play, so Play App Signing already has its key. That makes §3.4 possible now, if it isn't done.
- Step 5 can still be a manual upload. `eas submit` would also work now that a first release exists, but it needs a
  Google Play service-account key set up in EAS, and `eas.json` has no `submit` profile.

1. Review the 2026-10-29 changes on `dev`, then commit them. EAS records the commit.
2. Go through §5. Do not build while an item marked **BLOCKS** is open.
3. `npm run verify:release-bundle -- --prod` must end with `PASS (PROD)` (§6).
4. `eas build --platform android --profile production`
   - The build guard should print `profile "production", EXPO_PUBLIC_APP_ENV=PROD — OK`.
   - EAS signs the AAB with the project's existing Android keystore from §2 step 5. For Google Play, that key becomes the **upload key**.
5. Download the `.aab` from the build page. Upload it **by hand**: Play Console → the app → Internal testing → Create release.
   - Google Play's API can't create an app's first release, so `eas submit` works only after this first manual upload.
   - Keep **Play App Signing** on, with a Google-generated app signing key (the default).
6. Before any tester signs in, do §3.4: Google's signing key needs its own redirect URI.
7. Install from the internal-testing link.
   - A phone with a `preview` APK installed must uninstall it first. The two are signed with different keys, so Android refuses to update one with the other.
   - Sign in with Microsoft, then check that Profile shows **PROD · servicedesk.mountmerugroup.com**. Since 2026-10-30, Login shows no environment chip on a PROD build (`SHOW_ENVIRONMENT_CHIP` in `src/config/env.ts`).

For every later upload, raise `android.versionCode` by 1. Play rejects a versionCode that isn't higher than the last one it received.

## 2b. Push notifications (G7, 2026-11-02): what the next build needs

**The next build must be a full EAS build** (`preview` or `production`), because G7 added a native module.
- `expo-notifications` ~57.0.24 was installed with `npx expo install`, and its config plugin was added to `app.json`:
  - icon `assets/adaptive-icon.png`;
  - colour `#D21121`;
  - default channel `setu_tickets`.
- An over-the-air JavaScript update cannot add native code. Setu has no OTA channel anyway (no `expo-updates`).
- A build made before G7 has no push code at all.

**Firebase configuration (decided 2026-11-05)**

Ronit has `google-services.json` from the Firebase project **`mmg-setu`**, Android app **`com.mountmeru.servicedesk`**. The backend sends with the same project's service account (`FIREBASE_SERVICE_ACCOUNT_JSON`, `fcm.service.ts`).

1. **Put the file at the repo root:** `mmg-ticketing-mobile-app/google-services.json`, next to `app.json`. It stays git-ignored (`.gitignore`, with the signing material). The rule is `google-services*.json` since 2026-11-05: a second download saved as `google-services (1).json` sat in the root, outside the old exact-name rule. Delete such copies; only `google-services.json` is used.
2. **Give it to EAS as a secret file variable, for the `preview` environment only.** From the repo root:
   ```
   eas env:set --name GOOGLE_SERVICES_JSON --type file --value ./google-services.json --visibility secret --environment preview
   ```
   - `eas env:set` is the current name; older EAS CLIs call it `eas env:create` with the same flags. `eas env:set --help` shows which.
   - The `preview` profile builds in the `preview` environment: EAS picks the environment from the profile when `environment` is not set (store distribution → `production`, internal → `preview`). `eas.json` is unchanged.
   - Check it with `eas env:list --environment preview`: `GOOGLE_SERVICES_JSON`, type file, secret.
3. **The config is already wired: nothing to add to `app.json`.** `app.config.js` (new, 2026-11-05) takes `app.json` as it is and adds `android.googleServicesFile` from `GOOGLE_SERVICES_JSON` when the build has it. On the EAS server the variable holds the path of the written file, so prebuild copies it into `android/app/` and applies the Google Services plugin.
   - Without the variable, `googleServicesFile` is not set at all, so prebuild never looks for a file that is not there (it would stop with "Cannot copy google-services.json").
   - A local native build uses the file only when asked: `GOOGLE_SERVICES_JSON=./google-services.json npx expo run:android`.
4. **Production is unchanged.** The `production` environment has no `GOOGLE_SERVICES_JSON`, so a production build is exactly as before: no Firebase, push `unavailable`. When push should reach production, run step 2 again with `--environment production` (and check §5).
   - The exact command (not run; re-checked 2026-11-06, §5b), from the repo root, **before** the production build:
     ```
     eas env:set --name GOOGLE_SERVICES_JSON --type file --value ./google-services.json --visibility secret --environment production
     ```
   - Check it with `eas env:list --environment production`. The variable only takes effect on the next full build.
   - On a Play install, Google's **app signing key** signs the app, not the EAS key (§3.4). If the Firebase Android API
     key is restricted to Android apps, its allow-list needs that key's SHA-1 too, or Firebase gives a Play install no token.
   - NTF-5/NTF-6 must also be deployed on production. Without them the app stays silent (`not-deployed`, a 404).

**Why a secret file variable, not a commit** (the repo is private either way):
- The repo already keeps this file out of git on purpose (`.gitignore`), and **EAS uploads only what git tracks**: a file placed at the root but ignored never reaches an EAS build by itself. Committing it means reversing that rule.
- Scoping: an EAS variable can be given to `preview` and not `production`. A committed file would put Firebase into production builds too, which this round (UAT only) must not change.
- Not secrecy. Google treats this file as configuration: its API key ships inside every APK, where anyone can read it. Restrict that key in Google Cloud (Credentials → the Android key → Android apps: `com.mountmeru.servicedesk` and the EAS keystore's SHA-1, §3.1).
- Committing would also work for EAS. The variable keeps the rule and the scope.

**Without the file (or the variable), the build still succeeds, but push stays off, silently.** Firebase gives no token, and the Alerts notice says "This version of Setu can't receive notifications". Nothing else changes (`tests/push/push.test.mjs`, "no Firebase config in the build").

**With it, and the permission granted,** the app registers the phone (NTF-5) and the notice reads "Alerts also arrive on this phone as notifications, even when Setu is closed." It no longer says the app cannot receive them (tested).

**The server half** (01 NTF-5/NTF-6): confirmed in writing by the backend team on 2026-11-05, and in the source at `7df97c8`.
- POST and DELETE `/api/v1/notifications/device-token`, body `{ "token": "<fcm-token>", "platform": "android" }`, `Authorization: Bearer <token>`. The app matches it exactly (the DELETE gained `platform` on 2026-11-05).
- A tap opens the ticket in `data.ticketId` (the server sends `type`, `notificationId`, `ticketId`, `ticketNumber`, all strings).
- If a server answers 404 (one without the routes), the Alerts notice says notifications "aren't switched on at the Service Desk yet", and logcat shows `[push] register: 404, NTF-5 not deployed yet`.
- No banner, no dialog. The app retries on each sign-in and app start, and when Firebase rotates the token: no polling.
- The permission dialog appears **only on the first visit to Alerts**, and only on Android 13+ (older versions grant it at install).
- Expo Go never receives push on Android (SDK 53 and later). Test push on an installed APK.

**For the backend team** (from the payload suggested in MOBILE-BACKEND-REQUIREMENTS.md §1.6)
- `android.notification.icon: "ic_notification"` names a drawable the app does not have. The plugin's drawable is `notification_icon`, and it is also the manifest default that FCM falls back to. Either omit `icon` or send `notification_icon`.
- `color: "#C4161F"` differs from the brand red `#D21121` in `app.json`. The payload wins per notification, so send `#D21121` or omit it.

**Checks before that build:** `npx tsc --noEmit`, `npm test`, and `npm run verify:release-bundle` in both modes (§6). The bundle check was not run for G7.

## 3. Signing hash for IT (Entra ID app registration, ask A2)

IT needs the release signing certificate's fingerprint to register the Android app. EAS generated the keystore in §2 step 5 and keeps it.
- All profiles use the project's default Android build credentials, so `development` and `preview` builds are signed with this same key.
- Local `npx expo run:android` builds use the Android debug key instead. Its hash is different, and it must not be sent.

### 3.1 Get the SHA-1

1. Run `eas credentials --platform android` and pick the `preview` profile.
2. Under **Android Credentials → Configuration: Build Credentials (Default) → Keystore**, copy **SHA1 Fingerprint**. It looks like `AB:CD:…` (20 hex pairs).
   - The same value is on expo.dev: Project `meru-servicedesk` → Credentials → Android → `com.mountmeru.servicedesk` → Build credentials.
3. Leave the menu with **Exit**. Nothing needs changing.

### 3.2 Convert it to the Base64 form Entra asks for

Entra's **Android** platform asks for the *signature hash*: the same 20 bytes, Base64-encoded, not hex. Either command works (verified to give identical output):

```powershell
# PowerShell
$sha1 = 'AB:CD:...'   # paste the SHA1 Fingerprint
[Convert]::ToBase64String(($sha1 -split ':' | ForEach-Object { [Convert]::ToByte($_, 16) }))
```

```sh
# Node, any shell
node -e "console.log(Buffer.from(process.argv[1].replace(/:/g,''),'hex').toString('base64'))" AB:CD:...
```

The result is 28 characters ending in `=`.

The fingerprint is not secret: it comes from the public certificate. Still, send it to IT only. The keystore and its passwords stay in EAS. Never download them into this repo; `*.jks` and `*.keystore` are git-ignored.

### 3.3 Message to IT (copy, fill the two hashes, send)

> **Subject:** MMG Service Desk mobile app — Android details for the Entra ID app registration (A2)
>
> Hi,
>
> For the new public-client app registration for the MMG Service Desk mobile app (backend ask A2), here are the Android details:
>
> - **Package name:** `com.mountmeru.servicedesk`
> - **Signature hash** (for the Entra "Android" platform; Base64 of the signing certificate's SHA-1): `<BASE64 HASH>`
>   - The same certificate in hex: SHA-1 `<AB:CD:… FINGERPRINT>`.
> - **Redirect URI** (custom URI under "Mobile and desktop applications"): `com.mountmeru.servicedesk://auth`
>
> Settings we need on the registration:
> - Public client ("Allow public client flows" = Yes), PKCE, no client secret.
> - Single tenant (MMG).
> - Delegated permissions `openid`, `profile`, `email` and `User.Read`, with admin consent.
>
> Please send back the **Application (client) ID** and **Directory (tenant) ID**. Neither is a secret.
>
> This hash belongs to the release key our build service uses for internal test builds. If we later publish through Google Play with Play App Signing, Google signs the store copy with a different key, and we will send you a second signature hash to add to the same registration.
>
> Thanks

**For the A2 work (Phase 8, not done now):**
- The app's only URL scheme today is `mmgservicedesk` (used for in-app ticket links).
- Before `com.mountmeru.servicedesk://auth` can return to the app, `com.mountmeru.servicedesk` must be added to `scheme` in `app.json`.
- That change belongs to the SSO work. The auth flow was deliberately left untouched in Phase 5.
- *Since then (seen 2026-10-29):* `scheme` is `["mmgservicedesk", "com.mountmeru.servicedesk", "msauth"]`. `getAuthRedirectUri()` in `src/config/auth.config.ts` returns the Entra **Android-platform** form, `msauth://com.mountmeru.servicedesk/<URL-encoded Base64 SHA-1 of the EAS key>`. The comments in that file still name `com.mountmeru.servicedesk://auth`. That file was out of scope on 2026-10-29 and was not changed.

### 3.4 Google Play signing key: register a SECOND redirect URI before sign-in on a Play build

**Why.**
- With Play App Signing, the AAB from EAS is signed with the EAS key, which Play treats as the **upload key**.
- Google re-signs the app it delivers with its own **app signing key**. So a phone that installs from Play runs an app whose SHA-1 is **not** the EAS key's SHA-1 from §3.1.
- The Entra Android redirect URI embeds the signing key's hash. The one registered today belongs to the EAS key.
- A **second** redirect URI, for Google's key, must be registered on the **same** app registration before sign-in works on a Play build.

**Steps** (after the first AAB is uploaded, §2a step 5; Play has no app signing key before that):
1. In Play Console, open the app → **App integrity** → **App signing**. Labels move between Play Console versions.
2. Under **App signing key certificate**, copy the **SHA-1**.
   - Do **not** copy the *Upload key certificate*. That is the EAS key, already registered.
3. Convert it to Base64 with §3.2.
4. Send IT the package name `com.mountmeru.servicedesk` and that hash, to add to the same Entra registration's **Android** platform. This is the second hash the §3.3 message promised.
   - Entra shows the result as `msauth://com.mountmeru.servicedesk/<hash>`, URL-encoded (`/` → `%2F`, `+` → `%2B`, `=` → `%3D`).
5. Keep the EAS-key URI. `preview` APKs still need it.
6. Test sign-in on a phone that installed from the internal-testing link.

**Note: what the app sends today (not changed on 2026-10-29).**
- `getAuthRedirectUri()` returns one **fixed** string, the EAS-key URI, whatever key signed the build.
- Sign-in runs in the browser (`expo-auth-session`), not through MSAL or the Authenticator broker. In that flow Entra matches the redirect URI as text and does not check the app's signature. So a Play build may sign in even before step 4.
- Register the second URI anyway: it is the correct registration for Google's key, and a broker or a key-derived redirect URI would need it. The first internal-testing install settles the question.
- If Microsoft shows **AADSTS50011** (redirect URI mismatch) on a Play build, the registration is the cause.
- Making the app send the Play-key URI would mean changing `auth.config.ts`, which this release left untouched.

## 4. Getting an APK to testers

- The `preview` build page on expo.dev has an **Install** button and a QR code. Open it on the Android phone to download the APK.
  - Internal-distribution links can be opened by anyone who has them. Share them only with named testers, through a company channel.
  - Or download the `.apk` from that page and share it through a company-managed location (SharePoint or Intune). Don't attach it to public email lists.
- On the phone: allow "Install unknown apps" for the browser or file app when Android asks, then install.
  - Some managed devices block sideloading. If so, IT has to push the APK through Intune.
- Updating: a new APK installs over the old one only if its `android.versionCode` is higher and it is signed with the same EAS key.
- What testers can check today:
  - install;
  - icon and name;
  - launch;
  - the Login screen shows **UAT · uat-servicedesk.mountmerugroup.com**;
  - sign in with Microsoft. It is the only way in: the developer-token screen was deleted on 2026-10-29.
- Every build of `preview` talks to **UAT**. UAT runs on production hardware (00-OVERVIEW §3), so no load testing.

## 5. Pre-release checklist (before any `production` build)

State on **2026-11-06** (versionCode 4, after UAT testing completed). Items marked **BLOCKS** stop a useful production build; the rest are on the person releasing. The build guard enforces the PROD URL item.

**Done in this repo (2026-11-06)**: details and evidence in §5b
- [x] **versionCode** `3` → **`4`** (`app.json`). versionCode 3 is the latest AAB on Google Play (Ronit, 2026-11-06). `version` stays `1.0.0`. Package, slug, schemes and EAS projectId are unchanged.
- [x] `tests/release/production-readiness.test.mjs` now requires versionCode **> 3**. Before, it required > 2.
- [x] **Release-bundle check passing again.** It had **failed in both modes since G9** (2026-11-05): the email form's example address `name@mountmerugroup.com` read as an unapproved host. On Ronit's decision (2026-11-06) the check sets aside that one address, by exact value and as a whole token; the bare domain and every other host still fail, which a canary run proved (§6). `npm run verify:release-bundle` **PASS** in both modes.
- [x] Production target re-verified: the PROD URL, the `production` profile (store, `app-bundle`), `preview` still on UAT, and the build guard's verdicts.
- [x] Wider secret scan of the PROD bundle repeated, because G9 added password handling: no credential or token value (§5b).
- [x] Permissions: no dependency or plugin changed since §5a, and the generated manifest is the same. The list in §5a stands.
- [x] `npx tsc --noEmit` clean. `npm test`: 1265 pass, 0 fail.
- Not done: no EAS build, no `eas env:set`, no commit. UAT configuration, `auth.config.ts` and the Entra redirect URI are untouched. Email sign-in stays UAT-only.

**Done in this repo (2026-11-03)**: details and evidence in §5a
- [x] **versionCode** `2` → **`3`** (`app.json`). versionCode 2 is on Google Play, and Play rejects an upload that isn't above it. `version` stays `1.0.0`. Package, slug, schemes and EAS projectId are unchanged.
- [x] `tests/release/production-readiness.test.mjs` now requires versionCode **> 2**. Before, it only required ≥ 2.
- [x] Production target re-verified: the PROD URL, the `production` profile (store, `app-bundle`), `preview` still on UAT, and the build guard's verdicts.
- [x] `npm run verify:release-bundle` **PASS** in both modes (§6), plus a wider secret scan of the PROD bundle.
- [x] Permissions audited from every manifest that merges into the build. Two groups were flagged (§5a).
- [x] **ShortcutBadger's 16 launcher-badge permissions blocked** in `app.json` `android.blockedPermissions`, beside `SYSTEM_ALERT_WINDOW` (Ronit, 2026-11-03). The merged list goes from 28 permissions to 12 (§5a flag 1).
- [x] `npx tsc --noEmit` clean. `npm test`: 1086 pass, 0 fail.
- Not done: no EAS build, no commit. `auth.config.ts`, the Entra redirect URI and the UAT configuration are untouched.

**Done in this repo (2026-10-29)**
- [x] **PROD URL set**: `https://servicedesk.mountmerugroup.com/api/v1`, in the `PROD` entry of `src/config/env.ts` and nowhere else. Set on Ronit's written instruction.
  - Checked against the web repo, read-only, at `d7f3887`: `Production-Build/docs/DEPLOYMENT-GUIDE.md` §2, `.env.production` `APP_URL`, the `/api/v1` mount in `backend/src/app.ts`, and the PROD `web.config` rewrite to `:4000`. UAT is unchanged, and `preview` still sets UAT.
- [x] **Developer-token screen removed** (2026-10-29):
  - [x] deleted `src/screens/auth/DevTokenScreen.tsx`;
  - [x] deleted its `require` and registration in `src/navigation/AuthStack.tsx`;
  - [x] deleted the `DevToken` route type (`src/types/navigation.ts`);
  - [x] deleted the `__DEV__` button and its "fallback" text in `src/screens/auth/LoginScreen.tsx`. The `__DEV__` redirect-URI hint stays: it shows the URI to send to Entra (02-AUTH §7.2) and is not a way in;
  - [x] also deleted what existed only for it:
    - `src/screens/PlaceholderScreen.tsx`, the screen's layout;
    - `src/utils/session.ts`, the guards for the fake user the screen stored before 2026-10-15. Their uses in `permissions.ts`, `writeGuards.ts`, `useProfile.ts`, `ProfileScreen`, `TaskEditorScreen`, `AssignPickerScreen` and `ReplyComposerScreen` went with it;
    - the `__DEV__` sign-out text about the developer token;
  - [x] `npm run verify:release-bundle` PASSES (§6): 0 dev-token strings in release and in the control.
  - **Only way in:** Microsoft sign-in. The auth stack has one screen (Login), and the only code that creates a session is the Microsoft flow (`signInAttempt.ts`). `tests/release/production-readiness.test.mjs` checks both.
- [x] **Version bumped**: `version` `0.1.0` → **`1.0.0`**; `android.versionCode` `1` → **`2`**. Every build ever committed used versionCode 1, and nothing has been uploaded to Play.
  - EAS build history needs your Expo login, so it was not checked. If any EAS build ever used a higher versionCode, raise this above it.
- [x] **Splash wired** (`expo-splash-screen` installed and configured in Phase C, §7).
- [x] `npx tsc --noEmit` passes. `npm test` passes. `npm run verify:release-bundle` passes in both modes (UAT and `--prod`), with the production host in its allow-list (§6).
- [x] `eas.json` `production`: `distribution: "store"`, `android.buildType: "app-bundle"`, `EXPO_PUBLIC_APP_ENV=PROD`. targetSdk **36** (top table).

**Open: outside this repo** (state on 2026-11-06. "No record" means this repo's docs don't show it done. It may be done; Ronit to confirm)
- [ ] **BLOCKS Play review — a way in for Google's reviewer (A32, 06-BACKEND-ASKS).** A production build offers Microsoft sign-in only (§5b). Either the reviewer gets a Microsoft account that signs in without an MFA prompt, entered under Play Console → App content → **App access**, or A32 ships on PROD and Ronit opens the email option to production (`EMAIL_SIGN_IN_ENABLED`, a code change and a new build). No record of either.
- [ ] **Push on production** (not blocking): `eas env:set … --environment production` (§2b step 4, not run), the Play app signing key's SHA-1 on the Firebase API key if it is restricted, and NTF-5/NTF-6 on production. Until all are done, push stays off on production, silently. (The Firebase project and `google-services.json` exist since 2026-11-05, for `preview`.)
- [ ] **BLOCKS — AUTH-P2 on production.** `POST /api/v1/auth/microsoft/mobile` is confirmed on UAT only (02-AUTH §7.6 item 1; no record since). Until the backend team deploys and confirms it on production, a Play build shows **"App sign-in isn't available yet"** (`endpoint-missing`) after Microsoft sign-in, and nobody can get in.
- [ ] **BLOCKS — security asks fixed and confirmed on production by the backend team** (06-BACKEND-ASKS, all "BLOCKING — launch"; still no record they shipped on 2026-11-03):
  - [ ] **A7**: authorization gaps, the AI-summary private-note leak first;
  - [ ] **A13**: session cache re-checks `isActive` and role;
  - [ ] **A14**: rate limit keyed on the Bearer token, not the IP.
  - Ronit decides whether an internal-testing track with named testers may go ahead before these ship.
  - The values in the bundle are public by design (§5a). That leaves these server-side checks as all that protects production.
- [x] **SSO end to end on an installed UAT build**: UAT testing passed (Ronit, 2026-11-03).
- [ ] **Google Play:**
  - [x] first AAB uploaded: versionCode 2 (Ronit, 2026-11-03). Confirm that Play App Signing is on, with a Google-generated key (§2a step 5);
  - [x] versionCode 3 uploaded (Ronit, 2026-11-06);
  - [ ] **BLOCKS sign-in on Play builds:** Play app signing key SHA-1 → a second Entra redirect URI (§3.4), then sign-in tested on a Play install. No record yet;
  - [ ] Play Console data-safety form and privacy policy. §5a lists every permission. For Play's advertising-ID question, the answer is **No**: there is no ads or analytics SDK and no `AD_ID` permission;
  - [ ] store listing: icon, the app name "Setu" and the splash approved by brand, rebuilt from a high-resolution master (§7 Resolution).
- [x] **Decided:** ShortcutBadger's 16 launcher-badge permissions are blocked (Ronit, 2026-11-03). The three inherited normal permissions (§5a flag 2) stay.
- [ ] `eas build --platform android --profile production`. Ronit runs it; it was not run on 2026-10-29, 2026-11-03 or 2026-11-06.

**Notes for Ronit (not blockers, nothing changed)**
- The UAT URL string is in the production **JS** bundle once, as the unused UAT entry of the URL table in `src/config/env.ts`. A PROD build never selects it: `npm test` loads `env.ts` as a production release build and gets the PROD URL. Removing the string would mean restructuring `env.ts`, which this release did not do.
  - *2026-11-03:* the string is **absent** from the Hermes bytecode. The check compiles that bytecode with `-O`, which is the release Gradle task's default flag (`hermesFlags`, `@react-native/gradle-plugin` `ReactExtension.kt`), and the optimiser drops the unused entry.
  - The AAB ships the bytecode, so it should not contain the string either. That was not checked on an AAB.
- The environment label (04 M1, M10): since 2026-10-30, Login shows no chip on a PROD build. Profile still shows **PROD · servicedesk.mountmerugroup.com**, and end users will see it there. Decide whether it stays.

## 5a. Verification for the versionCode 3 build (2026-11-03)

Prepared on Ronit's written instruction after UAT testing passed. Branch `dev` at `69a38ab` (equal to `origin/dev`,
tree clean at the start), plus the changes in §5. **No EAS build was run, and nothing was committed.**

### Version

- `android.versionCode`: `2` → **`3`**. Play's last upload is versionCode 2, and Play rejects an upload that isn't above the last one.
- `version` stays **`1.0.0`**. Play does not require a new version name for a new versionCode.
  - §1 suggests changing the name when the release content changes, and it has since versionCode 2 (G6–G8 and the polish rounds).
  - Whether users should see e.g. `1.0.1` is Ronit's call. The test pins `1.0.0`, so a new name means changing that line too.
- Unchanged, and pinned by `npm test`: package `com.mountmeru.servicedesk`, slug `meru-servicedesk`, the three schemes,
  and EAS projectId `86788b11-…325e`.

### Build profiles

| Profile | Environment | API base URL | Distribution | Build type |
|---|---|---|---|---|
| `preview` | UAT | `https://uat-servicedesk.mountmerugroup.com/api/v1` | `internal` | `apk` |
| `production` | PROD | `https://servicedesk.mountmerugroup.com/api/v1` | `store` | `app-bundle` |

- `eas.json` sets only `EXPO_PUBLIC_APP_ENV`. No URL is in it; `src/config/env.ts` maps the name to the URL.
- `preview` has not drifted: it is still `UAT`, `internal` and `apk`.
- Build guard verdicts, run locally:
  - permitted: `production` + `PROD`, and `preview` + `UAT`;
  - refused (exit 1): `preview` + `PROD`, `development` + `PROD`, no profile + `PROD`, `production` + `UAT`, and `production` with nothing set.

### What ships in the release bundle, and why none of it is a secret

`npm run verify:release-bundle -- --prod`: **PASS (PROD)**. The UAT mode also passes. Figures are in §6.

These values are in the bundle **by design**:

| Value | From | Why it is not a secret |
|---|---|---|
| PROD API base URL `https://servicedesk.mountmerugroup.com/api/v1` | `src/config/env.ts` | It is the address the app calls. The phone's own traffic shows it, and it is the web portal's public host |
| Entra **client ID** `76c6edf5-…678b`, **tenant ID** `24067079-…f4d8`, and the `login.microsoftonline.com` authority | `src/config/auth.config.ts` | They identify a public-client registration (PKCE, no client secret). Every Microsoft sign-in sends them in the clear, in the authorize URL |
| EAS **project ID** `86788b11-…325e` | `app.json`, through `env.ts` | It names the Expo project, and grants nothing without an Expo login |

These identifiers ship in **every** mobile app that calls an API or signs in with Microsoft. Anyone can extract them
from any APK or AAB, so hiding them would not protect anything.
- **Access is controlled server-side.** Every API call needs a session token. The backend issues one only after a
  valid Microsoft sign-in (AUTH-P2), and then decides what each role may do.
- Knowing the URL and IDs gets nobody past that.
- This is also why the backend gaps A7, A13 and A14 (§5) block launch: the app can't hide them, and only the server can close them.

**Not in the bundle** (a wider scan of the PROD JS and Hermes bundle; the script printed counts only):
- 0 JWTs, PEM private keys, AWS keys, Google API keys, Slack, GitHub or OpenAI-style keys;
- 0 `Basic` credentials, `Bearer <value>` literals, Azure connection strings or service-account keys;
- 0 `.env`-style `*_SECRET=` / `*_TOKEN=` assignments, `sd_session`, `test-login` or test secrets.

What the scan did find, all expected:
- 2 `password` hits, both React Native's `TextInput` autofill map (`'current-password': 'password'`, `'new-password': 'password-new'`, `TextInput.js:849`);
- 28 `client_secret` / `clientSecret` names, all inside `expo-auth-session`, none with a value (§6).

No `.env` file exists in the repo, and EAS uploads none.

**Sign-in, logging and token storage**
- **Microsoft SSO is the only way in.**
  - The bundle has 0 of the 12 developer-token strings, in the JS and the bytecode.
  - The auth stack has one screen, Login.
  - Only `src/screens/auth/signInAttempt.ts` creates a session. `useProfile.ts` re-stores the same one.
  - `tests/release/production-readiness.test.mjs` checks all three.
- **Nothing logs a token, an ID token or an authorization code.** `src/` has 7 `console` calls.
  - 6 run only in `__DEV__`: 5 behind `if (__DEV__)`, and `drift.ts` `report()`, which only `checkFields()` reaches after its `if (!__DEV__) return`.
  - The one that runs in release is `pushLog()` (`src/push/registration.ts`). Its callers pass fixed text and an HTTP status only.
  - Microsoft sign-in errors carry only the OAuth error code and the AADSTS number. `auth.api.ts` never logs or shows `result.url` or `result.params`, which hold the code.
- **Tokens are stored in `expo-secure-store` only** (`src/store/auth.store.ts`): the session token, its issue time, the user and the 15-day date.
  - AsyncStorage is not installed.
  - Microsoft's ID token is held in memory only for the AUTH-P2 exchange. Its access and refresh tokens are not kept.
  - `allowBackup` is `false`.

### Release readiness

| Check | Result | Evidence |
|---|---|---|
| targetSdkVersion ≥ 36 | **PASS**: 36 | React Native 0.86's version catalog: `targetSdk = "36"`, `compileSdk = "36"` (`node_modules/react-native/gradle/libs.versions.toml`). Expo's root-project plugin reads it, and falls back to 35 only if the entry is missing |
| minSdkVersion unchanged at 24 | **PASS**: 24 | The same catalog: `minSdk = "24"` |
| No UAT reference reachable from a production build | **PASS** | `env.ts` picks UAT only when `EXPO_PUBLIC_APP_ENV` isn't `PROD`, and `production` inlines `PROD`. Deep-link origins come from `API_BASE_URL`. The `[MOBILE TEST]` title prefix is `__DEV__`-only. `npm test` loads `env.ts` as a PROD release build and gets the PROD URL and health URL. The UAT string sits once in the JS as the unused table entry, and is absent from the `-O` Hermes bytecode (§5 notes) |
| Permissions | **PASS** | Table below: 12 after the badge block, 3 of them inherited and unused (flag 2) |
| 15-day re-authentication active | **PASS** | `REAUTH_INTERVAL_MS` = 15 days (`src/store/auth.store.ts`). It is checked on cold start (`restoreSession`) and on every return to the foreground (`endSessionIfReauthDue`, `RootNavigator`). When it is due, the next sign-in sends `prompt=login`. 47 cases in `tests/auth/reauth.test.mjs`, all passing |
| Push silent when the backend endpoint is missing | **PASS** | A 404 from NTF-5 or NTF-6 sets status `not-deployed` and writes one `[push]` log line, with no banner, dialog or toast (`src/push/registration.ts`). Tests: "a 404 from the device-token endpoint is silent" and "a 404 on sign-out is silent too" |
| `google-services.json` | **Absent**: the build succeeds with push off | Not in the repo, and no `googleServicesFile` in `app.json` (§2b). Firebase gives no token, the app records `unavailable`, and Alerts says "This version of Setu can't receive notifications". **Since 2026-11-05** `app.config.js` adds the file from the EAS file variable `GOOGLE_SERVICES_JSON`, which only the `preview` environment has: production builds stay as described here |
| Dev-token screen absent | **PASS** | Above |
| `npx tsc --noEmit` / `npm test` | **PASS** | Clean / 1086 pass, 0 fail |

### Every permission the build declares

**Sources, read on 2026-11-03:**
- the app manifest that prebuild generates (`npx expo config --type introspect`, the template plus config plugins);
- every library manifest under `node_modules`;
- the manifests of the Maven AARs that `expo-notifications` pulls in: `firebase-messaging` 25.0.1 with its 16
  Android dependencies, `ShortcutBadger` 1.1.22, and `androidx.core` 1.17.0.

Gradle may resolve a newer version of a transitive library. Confirm the final list on the built AAB: Play Console →
App bundle explorer → the bundle → Permissions.

| Permission | Kind | Declared by | Why Setu needs it | Verdict |
|---|---|---|---|---|
| `INTERNET` | normal | template, expo-file-system, expo-image, Firebase | Every API call and the Microsoft sign-in | Justified |
| `ACCESS_NETWORK_STATE` | normal | NetInfo, expo-image, Firebase | The offline banner, and pausing queries while offline (`src/api/network.ts`); FCM | Justified |
| `CAMERA` | runtime | expo-image-picker | "Take photo" for an attachment (`AttachmentPicker.tsx`). Asked only when tapped | Justified |
| `READ_EXTERNAL_STORAGE` (max SDK 32) | runtime, Android 6–12 | template, expo-file-system, expo-image, expo-image-picker | Choosing a gallery photo on Android 7–12. Not declared on 13+ | Justified |
| `POST_NOTIFICATIONS` | runtime, Android 13+ | expo-notifications, firebase-messaging | Push alerts. Asked only on the first visit to Alerts, or by "Turn on notifications" | Justified |
| `WAKE_LOCK`, `com.google.android.c2dm.permission.RECEIVE` | normal | firebase-messaging, play-services-cloud-messaging | Receiving FCM messages | Justified (push) |
| `VIBRATE` | normal | expo-haptics, template | Kept by Ronit's decision, 2026-11-03 (UI-STANDARDS §14.5). The app's haptic calls don't need it | Justified by decision |
| `com.mountmeru.servicedesk.DYNAMIC_RECEIVER_NOT_EXPORTED_PERMISSION` | signature, the app's own | androidx.core | Guards the app's own non-exported broadcast receivers | Justified (internal) |
| `WRITE_EXTERNAL_STORAGE` (max SDK 32) | runtime; no effect from Android 10 | template, expo-file-system, expo-image-picker | None: the app writes only to its own cache, and shares downloads from there. App code never requests it | Inherited; low risk |
| `ACCESS_WIFI_STATE` | normal | NetInfo | None: the app reads only connected / not connected | Inherited; low risk |
| `RECEIVE_BOOT_COMPLETED` | normal | expo-notifications | None: it reschedules local notifications after a reboot, and Setu schedules none | Inherited; low risk |
| **16 launcher-badge permissions**: `com.sec.android.provider.badge.permission.{READ, WRITE}` (Samsung), `com.htc.launcher.permission.{READ_SETTINGS, UPDATE_SHORTCUT}`, `com.sonyericsson.home.permission.BROADCAST_BADGE`, `com.sonymobile.home.permission.PROVIDER_INSERT_BADGE`, `com.anddoes.launcher.permission.UPDATE_COUNT` (Apex), `com.majeur.launcher.permission.UPDATE_BADGE` (Solid), `com.huawei.android.launcher.permission.{CHANGE_BADGE, READ_SETTINGS, WRITE_SETTINGS}`, `android.permission.READ_APP_BADGE` (ZUK), `com.oppo.launcher.permission.{READ_SETTINGS, WRITE_SETTINGS}`, `me.everything.badger.permission.{BADGE_COUNT_READ, BADGE_COUNT_WRITE}` | normal / vendor | ShortcutBadger 1.1.22, through expo-notifications | None: they set icon badge counts on some launchers, and Setu never sets one | **Removed** (`blockedPermissions`, 2026-11-03; flag 1) |
| `SYSTEM_ALERT_WINDOW` | — | template | — | Removed (`blockedPermissions`) |
| `RECORD_AUDIO` | — | expo-image-picker | — | Removed (`microphonePermission: false`) |

- **Flag 1, the launcher-badge permissions: blocked on 2026-11-03** (Ronit). None was on Play's restricted or
  sensitive lists, and none prompted the user. But they showed in the listing's permission details, and nothing in Setu uses them.
  - **There are 16, not 20.** The four `com.android.launcher.permission.*` entries (`READ_SETTINGS`, `WRITE_SETTINGS`,
    `INSTALL_SHORTCUT`, `UNINSTALL_SHORTCUT`) are commented out in ShortcutBadger's manifest. The first version of this
    section read the AAR without stripping comments, counted them, and said 20.
  - All 16 are in `android.blockedPermissions` in `app.json`, beside `SYSTEM_ALERT_WINDOW`. Prebuild writes each one
    as `<uses-permission … tools:node="remove"/>` (checked with `npx expo config --type introspect`), and the
    manifest merger then drops it from the library.
  - Simulated merge of every manifest listed above, with that rule: **28 permissions before, 12 after**. Every
    permission this table marks justified is still there.
  - **Nothing breaks.** Setu sets no badge: `shouldSetBadge: false` in `src/push/PushBridge.tsx`, no
    `setBadgeCountAsync`, and on Android a notification's `badge` field is only passed back to JS.
    - If a badge were ever set, ShortcutBadger wraps any exception, a `SecurityException` included, as
      `ShortcutBadgeException` (`applyCountOrThrow`). expo-notifications' `BadgeHelper` catches that and logs it at debug level.
    - Android 8+ notification dots need no permission, so they are unaffected.
  - `tests/release/production-readiness.test.mjs` pins the 16. It also fails if a permission the app needs is
    blocked: `INTERNET`, `ACCESS_NETWORK_STATE`, `POST_NOTIFICATIONS`, `WAKE_LOCK`, c2dm `RECEIVE`, `CAMERA`,
    `READ_EXTERNAL_STORAGE` or `VIBRATE`.
- **Flag 2, the three inherited normal permissions** (`WRITE_EXTERNAL_STORAGE` capped at 32, `ACCESS_WIFI_STATE`,
  `RECEIVE_BOOT_COMPLETED`). They are unused but harmless, and are in almost every Expo app with these libraries. They can be blocked the same way.
- **Not declared:**
  - no `READ_MEDIA_IMAGES` or `READ_MEDIA_VIDEO`, so Play's photo-and-video permissions declaration doesn't apply;
  - no location, contacts, microphone, `AD_ID`, `QUERY_ALL_PACKAGES` or `MANAGE_EXTERNAL_STORAGE`.

## 5b. Verification for the versionCode 4 build (2026-11-06)

Prepared on Ronit's written instruction after UAT testing completed (R4 and R5 relaxed for this repo only; R1, R2, R3
and R6 not). Branch `dev` at `d8626bc` (equal to `origin/dev`, tree clean at the start), plus the changes in §5.
**No EAS build and no `eas env:set` were run, and nothing was committed.** §5a still holds wherever this section does
not repeat it.

### Version

- `android.versionCode`: `3` → **`4`**. versionCode 3 is the latest AAB on Play (Ronit, 2026-11-06), and Play rejects
  an upload that isn't above the last one.
- `version` stays **`1.0.0`**. No reason was found to change it: Play needs only a higher versionCode, and the test
  pins `1.0.0`. Whether users should see a new name is still Ronit's call (§5a).
- Unchanged, and pinned by `npm test`: package `com.mountmeru.servicedesk`, slug `meru-servicedesk`, the three
  schemes, and EAS projectId `86788b11-…325e`.
- `npx expo config --type introspect` with `EXPO_PUBLIC_APP_ENV=PROD`: versionCode 4, version 1.0.0, no
  `googleServicesFile`.

### Build profiles

| Profile | EAS environment | App environment | API base URL | Distribution | Build type | Push (Firebase) | Email sign-in | Environment chip |
|---|---|---|---|---|---|---|---|---|
| `preview` | `preview` | UAT | `https://uat-servicedesk.mountmerugroup.com/api/v1` | `internal` | `apk` | Yes (`GOOGLE_SERVICES_JSON`) | Shown | Shown |
| `production` | `production` | PROD | `https://servicedesk.mountmerugroup.com/api/v1` | `store` | `app-bundle` | **No** | **Not rendered** | **Not rendered** |

- `eas.json` is unchanged and sets only `EXPO_PUBLIC_APP_ENV`. `src/config/env.ts` maps it to the URL.
- Build guard verdicts, run locally:
  - permitted: `production` + `PROD`, and `preview` + `UAT`;
  - refused (exit 1): `preview` + `PROD`, `development` + `PROD`, no profile + `PROD`, `production` + `UAT`, and
    `production` with nothing set.

### What a production build does differently from the UAT build that was tested

> **Superseded 2026-11-06 (later) by §5c.** Points 1 (email sign-in) and 2 (push) below describe the versionCode 4 build and are no longer true: email sign-in is on production, and push follows `GOOGLE_SERVICES_JSON` in the production EAS environment. Point 3 (the chip) still holds.

1. **Email sign-in: not on production. A production build shows Microsoft sign-in only.**
   - `EMAIL_SIGN_IN_ENABLED` is `APP_ENV === 'UAT'`, and Login renders the email form only inside that branch. On PROD
     the option is not drawn at all. Tests: `tests/motion/start-up-and-login.test.mjs` (PROD → `false`) and
     `tests/auth/password-sign-in.test.mjs`.
   - ⚠ **Google's reviewer reviews the production build, so the reviewer cannot use email sign-in.** Before Play
     review, either give the reviewer a Microsoft account that signs in without an MFA prompt (Play Console → App
     content → App access), or ship A32 on PROD and then open the email option to production. That second route is
     a code change to `EMAIL_SIGN_IN_ENABLED` and a new build, and needs Ronit's say-so. Neither was done here.
   - The form's code is still inside the PROD bundle, because the gate is decided at run time. Nothing can reach it:
     Login is the only place that renders it.
2. **Push: off on production, silently.** The `production` EAS environment has no `GOOGLE_SERVICES_JSON`, so the
   build has no Firebase. Firebase gives no token, the app records `unavailable`, and Alerts says "This version of
   Setu can't receive notifications". Nothing else changes. To turn it on (not run), see §2b step 4:
   `eas env:set --name GOOGLE_SERVICES_JSON --type file --value ./google-services.json --visibility secret --environment production`.
   This needs a new build afterwards, NTF-5/NTF-6 on production, and the Play signing key's SHA-1 on the Firebase API
   key if that key is restricted.
3. **The environment chip: not rendered.** `SHOW_ENVIRONMENT_CHIP` is `APP_ENV !== 'PROD'`, and Login renders the
   chip only inside that branch (`tests/motion/start-up-and-login.test.mjs`). Profile (M10) still shows
   **PROD · servicedesk.mountmerugroup.com** (§5 notes).

### What ships in the release bundle

`npm run verify:release-bundle -- --prod`: **PASS (PROD)**. The UAT mode also passes. Both had failed since G9 until
the 2026-11-06 fix (§6).

These values are in the bundle **by design**. None is a secret; the reasons are in §5a:
- the PROD API base URL `https://servicedesk.mountmerugroup.com/api/v1`;
- the Entra **client ID** `76c6edf5-…678b`, the **tenant ID** `24067079-…f4d8`, and the `login.microsoftonline.com`
  authority;
- the Entra redirect URI `msauth://com.mountmeru.servicedesk/<URL-encoded Base64 SHA-1>`. That hash comes from the EAS
  key's public certificate (§3.2);
- the EAS **project ID** `86788b11-…325e`;
- the email form's example address `name@mountmerugroup.com` (§6), which is UI text.

The UAT URL appears once in the JS, as the unused entry of the URL table. It is absent from the Hermes bytecode
(re-checked 2026-11-06).

**Not in the bundle.** A wider scan of the PROD JS and Hermes bundle was repeated on 2026-11-06, because G9 added
password handling. The script is not in the repo; it printed counts and source file names only. It found:
- 0 JWTs, PEM private keys, AWS keys, Google API keys, and Slack, GitHub or OpenAI-style keys;
- 0 `Basic` credentials, `Bearer <value>` literals, Azure connection strings or service-account keys;
- 0 `sd_session`, `test-login` or test secrets, and 0 Firebase config values (`mobilesdk_app_id`, sender ID);
- 0 passwords, credentials or tokens with a value.

What the scan did find, all expected. Each hit was traced through the source map and read in the source:
- 4 "password = literal" hits. They are React Native's `TextInput` autofill map, the validation text "Enter your
  password." (`signInAttempt.ts:163`) and the "Show password" / "Hide password" labels (`EmailSignInForm.tsx:214`).
- 2 "token = literal" hits. They are the SecureStore **key name** `'mmg.session.token'` (`auth.store.ts:19`) and the
  failure code `'no-token'` (`auth.api.ts:787`).
- 1 `*_KEY =` hit, react-native-worklets' marker `MAGIC_KEY = 'REANIMATED_MAGIC_KEY'`.
- 28 `client_secret` / `clientSecret` names, all inside `expo-auth-session`, none with a value (§6).

No `.env` file exists in the repo (only `.env.example`, which holds names only), and EAS uploads none.

**Sign-in, logging and token storage**
- **Microsoft SSO is the only way in on a production build.**
  - The auth stack has one screen, Login.
  - Two flows create a session, both in `src/screens/auth/signInAttempt.ts`: Microsoft and email. Email cannot be
    reached on PROD (above).
  - The bundle has 0 of the 12 developer-token strings. `tests/release/production-readiness.test.mjs` checks all of this.
- **Nothing logs a token, an ID token, an authorization code or a password.** `src/` has 9 `console` calls.
  - 7 run only in `__DEV__`.
  - 2 run in release:
    - `pushLog()` (`src/push/registration.ts`) logs fixed text and HTTP statuses;
    - G9's `logAuth()` (`src/api/auth.api.ts`) logs paths, HTTP statuses, failure codes and the *names* of response
      keys. It never logs the email, the password, a token or the server's message, and only the email form reaches it,
      so it never runs on PROD.
  - Microsoft sign-in errors carry only the OAuth error code and the AADSTS number.
- **Storage** is as in §5a: tokens are in `expo-secure-store` only, and `allowBackup` is `false`. The password is never
  written to storage: it goes from the form's state into the request body only.

### Release readiness

| Check | Result | Evidence |
|---|---|---|
| targetSdkVersion ≥ 36 | **PASS**: 36 | React Native 0.86.3's catalog: `targetSdk = "36"`, `compileSdk = "36"` (`node_modules/react-native/gradle/libs.versions.toml`). Expo 57.0.31's `ExpoRootProjectPlugin.kt` reads it, and falls back to 35 only if it is missing. No `expo-build-properties` override |
| minSdkVersion unchanged at 24 | **PASS**: 24 | The same catalog: `minSdk = "24"` |
| No UAT reference reachable from a production build | **PASS** | `env.ts` picks UAT only when `EXPO_PUBLIC_APP_ENV` isn't `PROD`, and `production` inlines `PROD`. The UAT-only email form and the chip are not rendered on PROD. Deep links and both audit-log paths are built from `API_BASE_URL`. `npm test` loads `env.ts` as a PROD release build and gets the PROD URL and health URL. The UAT string sits once in the JS as the unused table entry, and is absent from the Hermes bytecode |
| Every declared permission, and why | **PASS** | Unchanged since §5a, whose table gives each one's reason. No dependency or config plugin changed since then (`package.json` unchanged since `0c0bbac`). Re-checked 2026-11-06: the generated app manifest declares `INTERNET`, `VIBRATE`, `READ_EXTERNAL_STORAGE` and `WRITE_EXTERNAL_STORAGE` (both max SDK 32), and removes 18: `SYSTEM_ALERT_WINDOW`, the 16 badge permissions and `RECORD_AUDIO`. Library manifests add `CAMERA` (image picker), `ACCESS_NETWORK_STATE` and `ACCESS_WIFI_STATE` (NetInfo, expo-image), and `POST_NOTIFICATIONS` and `RECEIVE_BOOT_COMPLETED` (expo-notifications). Firebase adds `WAKE_LOCK` and c2dm `RECEIVE`, and androidx.core its signature permission: 12 in all. Firebase's permissions are declared even with push off, because `firebase-messaging` comes in with expo-notifications. Confirm the list on the built AAB (Play Console → App bundle explorer) |
| 15-day re-authentication active | **PASS** | `REAUTH_INTERVAL_MS` = 15 days (`src/store/auth.store.ts`), checked on cold start and on every return to the foreground, with `prompt=login` when due. An email sign-in starts a new 15 days (`fullAuthAt: Date.now()`). `tests/auth/reauth.test.mjs`: 47 pass |
| Audit log path fallback works | **PASS** (in tests) | `src/api/auditLog.api.ts` tries the written `/audit-logs` first, and the source's `/audit-log` only when the server has no such route (an HTML answer: the 200 SPA fallback or Express's 404). The answering path is kept for the rest of the run. A 403, 500 or 429 never switches path. `tests/rbac/audit-log.test.mjs`: 6 path tests and 67 in the file, all pass. Which path PROD mounts is not known here; either works, at a cost of one extra request per run, for an ADMIN only |
| Push silent without Firebase or the endpoint | **PASS** | As §5a: no token → `unavailable`; a 404 → `not-deployed`, one `[push]` log line, no banner, dialog or toast |
| Release-bundle check | **PASS** both modes | After the 2026-11-06 fix (§6); a canary proved it still fails on a real leak |
| `npx tsc --noEmit` / `npm test` | **PASS** | Clean / 1265 pass, 0 fail |

## 5c. Fourth production build, versionCode 5 (2026-11-06): production made a replica of UAT

Not built. Ronit's instruction: production should match UAT except where a difference is genuinely required.

**Done in this repo**
- [x] **Email sign-in opened to PRODUCTION.** The backend team confirmed the endpoint on PROD and that the environments are in sync. `EMAIL_SIGN_IN_ENABLED` (`src/config/env.ts`) is deleted; `LoginScreen.tsx` renders `EmailSignInForm` unconditionally. Nothing else about it changed: validation, path discovery, response reading, messages, session storage, the 15-day clock, and the password never being logged or stored are the same code in both. ⚠ The contract is still the tolerant, ASSUMED one: the backend confirmed the endpoint is DEPLOYED on both, but its source and exact shape have not been sent (A32).
- [x] **Path-discovery order not changed.** `/auth/mobile/login`, `/auth/login/mobile`, `/auth/mobile`, `/auth/login`. The endpoint is known to exist on both, but nobody has told us which path, and the order costs one 404 at most. Reorder when A32's contract names the path.
- [x] **Push is no longer gated off for production.** `app.config.js` reads `GOOGLE_SERVICES_JSON` and never looks at the profile or `EXPO_PUBLIC_APP_ENV`, so a production build gets Firebase as soon as the variable exists in the production EAS environment. Ronit reports it is set there; this session could not check (`eas env:list --environment production` needs the Expo login). Still outside this repo: NTF-5/NTF-6 on production (else Alerts says `not-deployed`) and the Play signing key's SHA-1 on the Firebase API key if restricted.
- [x] **Tests changed, none deleted:** `tests/auth/password-sign-in.test.mjs` ("on for UAT builds only" became "available in both environments": no flag, form rendered unconditionally, the attempt code never reads the environment); `tests/motion/start-up-and-login.test.mjs` ("off on a production release build" became "no environment flag, available on PROD and UAT alike", plus the import-line assertion without the flag); `tests/release/production-readiness.test.mjs` (the sign-in `describe` title, and versionCode must be > 4).
- [x] **versionCode** `4` to **`5`** (`app.json`). `version` stays `1.0.0`. Package, slug, schemes and EAS projectId unchanged.
- [x] `npx tsc --noEmit` clean. `npm test`: 1265 pass, 0 fail. `npm run verify:release-bundle -- --prod`: **PASS (PROD)**. No secret, token, password or credential in the release bundle (no client-secret literal; only the three public UUIDs; only the two approved hosts).
- [x] **Logging checked.** Nothing logs a token, ID token, authorization code or password. The email path's only log is `[auth] email sign-in: ...` (paths, statuses, reason names). Push logs `[push] ...` without tokens. Drift warnings are `__DEV__` only.
- Not done: no EAS build, no commit, no `eas env:set`.

**Every remaining UAT/PROD difference**

| Difference | UAT (`preview`) | PROD (`production`) | Why it stays |
|---|---|---|---|
| API base URL | `uat-servicedesk.../api/v1` | `servicedesk.../api/v1` | The environment itself |
| EAS profile, artifact | APK, internal distribution | AAB, store distribution | Play takes an AAB; testers need an installable APK |
| `EXPO_PUBLIC_APP_ENV` | `UAT` | `PROD` | Selects the URL; `eas-build-guard.js` refuses PROD on any other profile and UAT on `production`. **Superseded 2026-11-17 (§5d): no profile sets it; the person chooses on Login** |
| Development builds | Allowed, UAT only | Refused (`__DEV__` + PROD throws) | CLAUDE.md rule 4 |
| Login environment chip | Shown (`SHOW_ENVIRONMENT_CHIP`) | Not rendered | Labels the environment for testers; users don't need it. Kept on purpose |
| Environment label on Profile and in the drawer | `UAT . host` | `PROD . host` | Not a gate: same code, different value |
| Web origin for ticket deep links | UAT origin | PROD origin | Derived from the base URL; links to the other environment are refused |

No other code path reads the environment. Gone as of this build: the email sign-in gate, and the push gap (a configuration difference, equal once the EAS variable is set in both). `__DEV__`-only code (error detail, drift warnings, redirect-URI box, `[MOBILE TEST]` prefix) differs between development and release builds, not between UAT and PROD, because `preview` is a release build.

**Build command (Ronit runs it, from the repo root, after review and commit):**
```
npm run verify:release-bundle -- --prod
eas build --platform android --profile production
```

## 5d. Fifth production build, versionCode 6 (2026-11-17): the environment is the person's choice

Not built. Ronit's written brief (2026-11-17): a runtime environment switch, saved filters on the phone, and a search
box on long dropdowns. R4 and R5 relaxed for this repo for that work; no EAS build was run.

**Done in this repo**
- [x] **Runtime environment switch** (02-AUTH §9, UI-STANDARDS §17). Production by default on a fresh install, kept until
  changed, switched from Login's gear. The switch removes this phone's push token from the CURRENT environment (NTF-6,
  while its session works), sends AUTH-3, signs out (session, 15-day clock, SecureStore), clears the whole query cache,
  resets the filter and period state, and only then stores the new environment.
- [x] **No token crosses environments.** A session is stored with its environment; the API client refuses to send it
  anywhere else (and ends it); a cold start drops one from the other environment; attachment views carry no header from
  another environment.
- [x] **Saved filters** on the phone only, per user and per environment, at most 20, cut to the role (UI-STANDARDS §17.2).
  No backend call; nothing syncs with the web portal.
- [x] **Search on long dropdowns**: one component (`OptionSheet`), more than 10 options (UI-STANDARDS §17.3).
- [x] **versionCode** `5` → **`6`** (`app.json`). `version` stays `1.0.0`. Package, slug, schemes and EAS projectId unchanged.
- [x] No library added. Persistence uses `expo-secure-store`, already installed.

**Every guard and test that assumed a URL fixed per profile, and what was done**

| Guard or test | Assumed | Now |
|---|---|---|
| `src/config/env.ts` | `EXPO_PUBLIC_APP_ENV` picks the URL at load; `APP_ENV`, `API_BASE_URL`, `HEALTH_URL`, `API_HOST`, `ENVIRONMENT_LABEL`, `SHOW_ENVIRONMENT_CHIP` constants | Rules only: `SELECTABLE_ENVIRONMENTS` (dev: UAT; release: PROD, UAT), `DEFAULT_ENVIRONMENT` (dev UAT, release PROD), `apiBaseUrlFor(env)` (dev refuses PROD), `showEnvironmentChip(env)`. The environment in use is in `src/store/environment.store.ts` |
| `src/api/client.ts` | `baseURL` fixed in `axios.create` | Set per request from the environment in use; a token from another environment is refused |
| `src/utils/deep-links.ts` | `APP_ORIGIN` constant | `appOrigin()`, read per call (also in `audit-log.ts`, `push.ts`, `TicketLinkScreen`) |
| `src/api/attachments.api.ts`, `src/api/auth.api.ts` | `API_BASE_URL`, `API_HOST`, `HEALTH_URL` constants | `apiBaseUrl()`, `apiHost()`, `healthUrl()` per call; attachments send only the active environment's token |
| `scripts/eas-build-guard.js` | PROD only on `production`; `production` must set PROD | Both URLs required on every profile; `EXPO_PUBLIC_APP_ENV` refused if set (§1) |
| `eas.json` | `env.EXPO_PUBLIC_APP_ENV` per profile | Removed from both profiles |
| `scripts/verify-release-bundle.js` | `--prod` bundles with `EXPO_PUBLIC_APP_ENV=PROD` | One bundle for every profile; the variable is removed from the bundler's environment; `--prod` only prints a note (§6) |
| `.env.example`, `app.config.js` comment | `EXPO_PUBLIC_APP_ENV` documented | Say it is no longer used |
| `tests/release/production-readiness.test.mjs` | "PROD only from a release build of `production`"; guard verdicts per profile; `eas.json` env per profile; versionCode > 4 | Release: PROD and UAT, PROD default, switch; the variable is ignored; dev: UAT only, PROD throws. Guard: every profile OK without the variable, refused with it, refused without either URL. `eas.json` has no env. versionCode > 5 |
| `tests/motion/start-up-and-login.test.mjs` | Chip on every build but a production release; gated on `SHOW_ENVIRONMENT_CHIP` | Chip on UAT in any build, never on PROD; gated on `showEnvironmentChip(environment)` from the store |
| `tests/auth/reauth.test.mjs`, `password-sign-in.test.mjs`, `push.test.mjs`, `rbac/audit-log.test.mjs` | A session is just token, issuedAt, user | The seeded or injected session names its environment (`UAT`, a dev build); the stored keys include `mmg.session.environment` |
| `tests/push/push.test.mjs`, `audit/audit-details.test.mjs`, `rbac/kb-announcements.test.mjs` | `APP_ORIGIN` constant | `appOrigin()` |

**New tests** (62): `tests/environment/switch-release.test.mjs` (runs as a release build), `tests/environment/dev-build.test.mjs`,
`tests/filters/saved-filters.test.mjs`, `tests/components/dropdown-search.test.mjs`.

**Checks**: `npx tsc --noEmit` clean. `npm test`: **1327 pass, 0 fail** (1265 before). `npm run verify:release-bundle`: **PASS** (one bundle; only the two approved hosts; the development build's PROD-refusal message found in the control and absent from release, so the dev-only guard is stripped as before). Local Metro bundling only: no EAS build.

**Build command (Ronit runs it, from the repo root, after review and commit):**
```
npm run verify:release-bundle
eas build --platform android --profile production
```

## 5e. Sixth production build, versionCode 7 (2026-11-17, second and third briefs): synced saved filters, multi-select, a password-gated switch

Not built. Ronit's written briefs of 2026-11-17 (the second and third of the day). R4 and R5 relaxed for this repo for
that work. No EAS build was run, nothing was committed, the live UAT and PROD APIs were not called.

> **Superseded in part on 2026-11-18 (§5f):** the password gate and the every-role row below are **removed** (the switch
> is ADMIN only, no password), and every ticket filter is now a multi-select. versionCode 7 was never uploaded, so the
> next build is still versionCode 7, as §5f describes. This section is kept as the record of what was committed.

**Done in this repo**
- [x] **Saved filters sync with the web portal.** They are the Service Desk's saved views (SVW-1..4,
  `docs/web-system/16-SAVED-VIEWS.md`, UI-STANDARDS §17.2): listed, created, renamed and deleted through the API, never
  optimistic, refused offline.
  - The app writes exactly the web's eight filter keys.
  - Search and country are not part of a view (as on the web).
  - The SLA quick filters cannot be held, so saving them is refused.
  - A view's parts the app cannot apply are named, never dropped; rename sends the name only.
  - staleTime 60 s.
- [x] **The phone-only filters of versionCode 6 are not uploaded.** They are listed once in the Filters sheet with what
  they held, and removed from the phone only on Dismiss (16 §9).
- [x] **Status is a multi-select**, the only one: TKT-1 reads several statuses as one comma list. Category, technician,
  group and priority stay single, because the server reads one value each; the web's multi-category control is not in
  any pushed source (16 §7). `OptionSheet` gained `multiple` (UI-STANDARDS §17.4).
- [x] **The environment switch is the drawer's "Service Desk environment" row**, beside Sign out, **for every role**,
  behind the **switch password** (02-AUTH §9.6, UI-STANDARDS §17.1). Login has no gear; on UAT it has a one-way "Use
  Production" link.
  - Only a SHA-256 hash is in the source (`src/utils/switch-password.ts`), checked with `expo-crypto` (already a
    dependency).
  - 5 wrong tries lock it for 60 s. The count is in memory only.
  - A correct entry is good for one switch.
  - It is a speed bump, not a control: the work-account sign-in is the control.
- [x] **The second brief's ADMIN rule is gone** (third brief):
  - the row is no longer ADMIN-only;
  - a non-ADMIN's UAT sign-in is no longer refused;
  - a UAT session survives a restart for any role;
  - a cold start keeps the chosen environment;
  - the "Setu is on Production" notice, `canSwitchEnvironment`, `canUseEnvironment` and `src/api/environmentPolicy.ts` are removed.
  - The nine source and test files it had changed are back to their committed versions.
- [x] **versionCode** `6` → **`7`** (`app.json`). `version` stays `1.0.0`. Package, slug, schemes and EAS projectId unchanged.
- [x] No library added or installed.

**What a tester on versionCode 6 sees after updating**

| Before the update | After |
|---|---|
| Switched to UAT and signed in (any role) | Still on UAT, still signed in |
| On UAT's Login | Still on UAT; "Use Production" under the chip |
| On Production | Still on Production. Switching now needs the switch password, from the drawer |
| Saved filters on the phone | Listed under "Saved on this phone by the previous version" until dismissed; no longer applied |

**Tests**
- New:
  - `tests/filters/saved-views.test.mjs`: the contract round-trips both ways, roles, refusals, left-out parts, failures, offline, the old list;
  - `tests/filters/multi-select.test.mjs`: the Status query on the wire, single filters unchanged, the OptionSheet rules;
  - `tests/environment/switch-password.test.mjs`, a release build:
    - the row for all five roles, and no role rule left;
    - a wrong password gives no pass and changes nothing; the right one opens the sheet;
    - the lockout and its expiry; the count resets on success and on a restart;
    - nothing typed is logged, stored or sent;
    - a correct entry is not remembered;
    - every non-ADMIN role signs in on UAT and stays there after a restart;
    - the plaintext password is absent from every file in the repository.
    - It uses a test password; the real one is searched for by its hash only.
- Rewritten:
  - `tests/environment/switch-release.test.mjs`: back to its committed version, plus a test password's pass for each switch to UAT;
  - `dev-build.test.mjs`: Login has no gear; the sheet passes the pass;
  - `tests/rbac/list-filters.test.mjs`: Status for every role;
  - `tests/components/dropdown-search.test.mjs`: close hands the ticks over;
  - `tests/motion/start-up-and-login.test.mjs`: the import line;
  - `tests/release/production-readiness.test.mjs`: versionCode above 6.
- Removed:
  - `tests/filters/saved-filters.test.mjs` (the phone-only store is gone);
  - `tests/environment/admin-only-uat.test.mjs` (the ADMIN rule is gone; replaced by `switch-password.test.mjs`).

**Checks**
- `npx tsc --noEmit`: clean.
- `npm test`: **1380 pass, 0 fail**.
- `npm run verify:release-bundle`: **PASS**.
  - Only the two approved hosts.
  - The switch password in plain text: 0 in release JS and Hermes; its hash: present.
  - The development build's PROD-refusal string is found in the control and absent from release.
- Local Metro bundling only: no EAS build.

**For Ronit to decide**
- The web's multi-category source: ask the web team to push it before the app sends several categories (16 §7).
  (Answered 2026-11-18: build to the live format, §5f.)

**Build command (Ronit runs it, from the repo root, after review and commit):**
```
npm run verify:release-bundle
eas build --platform android --profile production
```

## 5f. versionCode 7, still not built (2026-11-18): every filter a multi-select; the switch ADMIN only, no password

Not built. Ronit's written brief of 2026-11-18. R4 and R5 relaxed for this repo; R1, R2, R3 and R6 not. No EAS build was
run, nothing was committed, the live UAT and PROD APIs were not called, the web clone was only read (its content
fingerprint was the same before and after).

**versionCode: kept at 7.** Play has 6 (`tests/release/production-readiness.test.mjs` pins "above 6"). 7 was never
uploaded, so there is no reason to skip a number. `version` stays `1.0.0`.

**Done in this repo**
- [x] **Multi-select on every ticket filter**: status, priority, category, technician, group (UI-STANDARDS §18.1).
  - Each sends ONE parameter, its values joined by commas (`categoryId=a,b,c`), as the live UAT portal does. One value
    is sent exactly as before; none, not at all; never an empty value or a trailing comma. axios encodes the query.
  - The format is from a URL Ronit copied from the UAT portal, **not from source**: the web clone still reads priority,
    category, technician and group as one value on all 16 refs, so the deployed server differs from the source
    (01-API-CONTRACT TKT-1). If several-value lists come back empty on UAT, check that first.
  - One `OptionSheet`, extended: checkboxes, "Select all" with the web's count ("1/38"), applying to what the search
    shows, a "Clear", the "All categories" row that clears, the closed field "Afrikomart +2".
  - Technician is searched (USR-3), because the web's full list comes from `GET /users`, which is not in the mobile
    contract. Its count reads "2 selected".
  - Saved views carry several values per filter as one comma string per key, and restore them (16 §7a).
- [x] **The environment switch is ADMIN only, with no password** (UI-STANDARDS §18.2–18.4, 02-AUTH §9.6).
  - `canSwitchEnvironment` (`permissions.ts`), true for ADMIN only. For every other role the drawer row is absent and
    the sheet is not mounted; it is not a route, and no navigation state is saved, so nothing reaches it.
    `switchEnvironment()` also refuses a move off Production for anyone but a signed-in ADMIN.
  - The drawer's account card: Environment (a circle icon, "Environment", a PRODUCTION / UAT chip, a chevron), the
    account, Sign out. The "v1.0.0 · PROD" line under it is gone; the version was already on Profile ("Version").
  - The sheet: "Environment", two one-line rows with IN USE / TESTING chips, one foot line, "Switch and sign out" and
    Cancel. Switching does exactly what it did.
  - Chip colours in `src/theme/colors.ts` (`colors.environment`): PRODUCTION brand red on its tint (5.0:1), UAT
    amber-950 on amber-400 (9.0:1); fills 16 L* apart, words 29 L* apart. `amber-950` added to the palette.
- [x] **Removed** (the password gate of §5e):
  - `src/utils/switch-password.ts` (the SHA-256 hash, the 5-try / 60-second lockout, the single-use pass);
  - `src/navigation/EnvironmentPasswordSheet.tsx` (the prompt);
  - `offersEnvironmentSwitch` (`permissions.ts`), `PASSWORD_REQUIRED` and the pass parameter of `switchEnvironment()`;
  - `scripts/password-scan.js`, replaced by `scripts/removed-gate-scan.js`, which holds only a fingerprint of the old
    hash (SHA-256 of it) and proves the gate is gone;
  - `tests/environment/switch-password.test.mjs`, `tests/support/stubs/expo-crypto.mjs` and its loader entry.
  - **`expo-crypto` stays in `package.json`:** it predates the gate (Phase 2 SSO, 2026-10-19) and `expo-auth-session`
    depends on it. No app file imports it now.
- [x] **Not brought back** (the second brief's UAT rules): no sign-in refusal on UAT for a non-ADMIN, no end of a stored
  UAT session at cold start, no return of a signed-out cold start on UAT to Production. A non-ADMIN with a UAT session
  keeps it and simply cannot switch. Login's one-way "Use Production" link on UAT is kept, for anyone signed out.
- [x] No library added or installed.

**What a tester sees after updating from versionCode 6**

| Before the update | After |
|---|---|
| Switched to UAT and signed in (any role) | Still on UAT, still signed in. Only an ADMIN sees the Environment row |
| On UAT's Login | Still on UAT; "Use Production" under the chip |
| On Production, not an ADMIN | No Environment row: the switch is not offered |

**Tests** (1407, was 1380)
- New: `tests/environment/admin-switch.test.mjs` (a release build): the row for ADMIN and for none of the other four;
  no route, link or saved state reaches the sheet; `switchEnvironment()` refuses every non-ADMIN; the UAT rules are not
  back; the gate is gone from `src/` (no hash, no password, none of its names), and the hash from the whole tree; the
  approved card and sheet; the chip contrast and lightness.
- Rewritten: `tests/filters/multi-select.test.mjs` (each of the five: comma-joined for several, unchanged for one, no
  key for none, read back from the URL axios builds and compared with Ronit's portal URL; no trailing comma or empty
  value; saved views round-trip several values per filter; the OptionSheet rules).
- Updated to the list shape, with one value each so their exact parameters prove the single-value form is unchanged:
  `tests/rbac/list-filters.test.mjs`, `tests/filters/saved-views.test.mjs`, `tests/home/period-list.test.mjs`.
- Updated: `tests/environment/switch-release.test.mjs` (an ADMIN signs in before each switch to UAT),
  `dev-build.test.mjs`, `tests/components/dropdown-search.test.mjs`.
- Removed: `tests/environment/switch-password.test.mjs`.

**Checks (2026-11-18)**
- `npx tsc --noEmit`: clean.
- `npm test`: **1407 pass, 0 fail**.
- `npm run verify:release-bundle`: **PASS**. The removed gate in release JS and Hermes: hash 0, password 0, names 0.
- Local Metro bundling only: no EAS build.

**For Ronit to decide or confirm**
- On UAT, before release: tick two categories on the phone and check the list is not empty. The clone's code would
  return an empty list for a comma list; the live portal's URL says the deployed server reads it.
- On UAT: save a web view with two categories and look at its `filters.categoryId` (16 §7a): a string means the web and
  the app agree; an array means the app's reader needs a change.
- Technicians: the sheet searches (2+ letters). A full list like the web's needs `GET /users` added to 01 first.

**Build command (Ronit runs it, from the repo root, after review and commit):**
```
npm run verify:release-bundle
eas build --platform android --profile production
```

## 5g. versionCode 9 (2026-11-26): Analytics, ADMIN only, against a contract not yet deployed — REMOVED 2026-12-03

> **Superseded on 2026-12-03 by §5h.** versionCode 9 was never built or uploaded, and the Analytics screens described
> below were **removed from the app** (Ronit's written brief: they are not shipping). Kept as the record of what was
> built and why. The spec, `docs/ANALYTICS-BACKEND.md`, is still with the backend team and still wanted.

Not built. Ronit's written brief of 2026-11-26. R4 and R5 relaxed for this repo; R1, R2, R3 and R6 not. No EAS build was
run, nothing was committed, the live UAT and PROD APIs were not called, and the web clone was not written to.

**versionCode: 9.** versionCode 8 is on Google Play (`tests/release/production-readiness.test.mjs` now pins "above 8").
`version` stays `1.0.0`.

**The contract.** `docs/ANALYTICS-BACKEND.md` ("18 — Analytics Dashboard: Backend Specification", 2026-11-19). The brief
named it `docs/web-system/18-ANALYTICS-BACKEND.md`; it is at `docs/ANALYTICS-BACKEND.md`. **Nothing in it is deployed.**
Added to `01-API-CONTRACT.md` §10.7 as ANL-1..4, marked ⛔ NOT YET DEPLOYED, and its shapes to `03-DATA-MODEL.md` §C
(rule 2: types come from 03), every field optional.

**What a tester sees on today's servers (nothing deployed)**
- An ADMIN: the drawer's "Analytics" row, below "Audit log". It opens the header, the four period chips and one grey
  line: *"Analytics isn't available yet. The Service Desk hasn't switched it on."* No error box, no Retry, no repeated
  requests: two GETs per period, cached five minutes.
- Any other role: no row, no route, no request.

**Done in this repo**
- [x] **The drawer row and the gate**: `canViewAnalytics` (`permissions.ts`), ADMIN only. The row sits directly below
  Audit log; the route, a stack of all three screens, is registered for ADMIN only (`drawerRoutes`). Each query is gated
  in its hook: `enabled: allowed`, and `queryFn` is TanStack's `skipToken` when not allowed, so not even Retry or
  pull-to-refresh can send one. Each screen also refuses to render for anyone else.
- [x] **Screen one, Analytics** (ANL-1, ANL-4): The app (Google Play, always under "Google Play · as at <day>"), People
  (with the adoption line), Where, What they did, the row to screen two, the Play footnote (UI-STANDARDS §19.3).
- [x] **Screen two, Who is using Setu** (ANL-2): server-side sort chips, muted rows for nothing in the period, infinite
  scroll capped at 500 (UI-STANDARDS §19.4).
- [x] **Screen three, one person** (ANL-3): header and counts from the tapped row; the timeline drawn by **the audit
  log's own card**, extracted from the audit-log screen to `src/components/AuditEntryCard.tsx` and used by both
  (UI-STANDARDS §19.5).
- [x] **Undeployed routes** read as "not available yet" (`src/api/analytics.api.ts`, `{ deployed: false }`); JSON errors
  as errors; every field read tolerantly, drift logged in `__DEV__`.
- [x] **Cost:** staleTime 5 minutes; no polling, timers or refetch on focus, reconnect or mount; pull-to-refresh only;
  the period in memory only (`ui.store`).
- [x] Pagination shape (e) in the one adapter (`normaliseLoosePage`, `src/api/pagination.ts`).
- [x] No library added. The bars are Views.

**Tests** (1506, was 1407)
- New: `tests/rbac/analytics.test.mjs` (99):
  - the row for ADMIN and none of the other four;
  - React Navigation's drawer router refusing every way into any of the three screens, nested and stale state included;
  - the hooks' own options run through TanStack's observers, so no request for the other four (not even on refetch),
    one for ADMIN;
  - an HTML 404 and an index.html 200 on each endpoint give "not deployed", while JSON errors throw;
  - tolerant reading: missing sections, wrong types, zeros;
  - tiles left out vs zeros; the adoption percentage; the Play heading with every Play figure;
  - the audit log's labels; the reused renderer; versionCode 9.
- Updated: the ADMIN drawer pins in `tests/rbac/audit-log.test.mjs`, `kb-announcements.test.mjs` and
  `role-gating.test.mjs`; the Play floor in `tests/release/production-readiness.test.mjs`.

**Checks (2026-11-26)**
- `npx tsc --noEmit`: clean.
- `npm test`: **1506 pass, 0 fail**.
- `npm run verify:release-bundle`: **PASS** (local Metro and Hermes only; no EAS build).

**For Ronit to decide**
- ~~**Search on screen two.**~~ Decided 2026-11-27: ANL-2 will not gain `search`; the search runs on the phone over
  every page loaded first. Built (addendum below).
- **ANL-3's shape.** The spec does not give one; the app reads AUD-1's (the spec's own suggestion). Confirm it with the
  backend team, or update 01 §10.7 and 03 with what they choose.
- **"Changed status on #10482".** The brief's example wording differs from the audit log's label for the same enum
  ("Status Changed"). The brief also says to use the audit log's labels, so the app says "Status Changed on #10482".
- **The contract's location.** `docs/ANALYTICS-BACKEND.md` is untracked and outside `docs/web-system/`. Move it, or
  keep the references as they are.
- **Employee monitoring** (18 §7): screens two and three show what each named person did and when. The spec suggests
  a word with HR before release.

**Addendum, 2026-11-27 (still versionCode 9, not yet uploaded): search on screen two, on the phone**

Ronit's written decision: ANL-2 has no `search` parameter and will not gain one. Contract note: 01 §10.7 (ANL-2);
look: UI-STANDARDS §19.4.
- [x] **Everyone loaded first.** On opening, `useAnalyticsUsers` asks for pages 1, 2, 3 … **one at a time**
  (`loadNextPageIfDue`; across sorts and refreshes too, no two ANL-2 requests ever overlap) until the rows reach
  `total`, the last page, or the cap: **`ANALYTICS_MAX_PAGES` = 10** (500 people at 50). Rows show as they arrive.
- [x] **Never silent about a gap** (`peopleCoverage`): "More people are coming …" while loading; "Search covers the
  first 500 of 1,631 people." at the cap; "The list is incomplete: … Search covers only those." after a failed page
  (kept rows, stopped, Retry); the same when offline mid-load. A list known to be whole has no line.
- [x] **One search rule.** `utils/option-search.ts` gained `filterByText` (several texts per item);
  `filterOptionsByLabel` is now that rule on one text, its behaviour unchanged. Screen two's `filterPeople` uses it:
  name (as shown and as sent) or email, anywhere, any case, trimmed.
- [x] **Cost.** Typing sends nothing (the search is in no key). The pages are one infinite query per period and sort,
  staleTime 5 min: reopening asks for nothing; an interrupted load carries on from its page. Pull-to-refresh: page 1,
  then the rest in order. No refetch on focus; the one focus effect clears the field.
- [x] Field: "Name or email", TalkBack label "Search people by name or email", the match count read out once typing
  pauses; no match is a plain line; clears on leaving the screen.

**Tests (1529, was 1506):** `tests/rbac/analytics.test.mjs` 122 (was 99). New: the load through TanStack's own
observer and the hook's own step (pages 1–10 in order, never two in flight, also across a sort chip and a refresh);
someone on page 7 found by name and by email; the cap line at 1,631 and none at 500, 120, 37; no `total` sent; a failed
page keeping 150 rows and saying so, then Retry; typing, reopening and an interrupted load asking for nothing extra;
`filterByText`. Two old pins changed: "no search field" is now the search's own checks, and "no focus listener" allows
the one effect that clears the field. Mutation-checked: removing the one-at-a-time queue, or the stop on failure, fails
the tests.

**For Ronit to decide (new)**
- **Who ANL-2 lists.** 18 §4b's example `total` is 212 (the month's active people): under the cap, search covers
  everyone. If it lists all 1,631 with access, the cap line shows on every load and search covers the first 500 in the
  chosen sort (by default the 500 most recently seen). Each sort chip loads its own pages (up to 10 more requests).

**Build command (Ronit runs it, from the repo root, after review and commit):**
```
npm run verify:release-bundle
eas build --platform android --profile production
```

## 5h. versionCode 10 (2026-12-03): Analytics removed; the audit log's People tab and one person's activity

Not built. Ronit's written brief of 2026-12-03. R4 and R5 relaxed for this repo; R1, R2, R3 and R6 not. No EAS build was
run, nothing was committed, the live UAT and PROD APIs were not called, and the web clone was not written to
(byte-for-byte unchanged: a SHA-1 of every file before and after).

**versionCode: 10.** versionCode 9 was never uploaded; 8 is on Google Play (`tests/release/production-readiness.test.mjs`
still pins "above 8"; `tests/rbac/audit-people.test.mjs` pins 10). `version` stays `1.0.0`.

**What AUD-1 can filter (established before any change, from the clone at `7df97c8`; 01 §10.5)**
- **Per person: yes, `actorId`** (`auditLog.controller.ts:7` reads it, `:37` applies it exactly; indexed). In the
  source, not in the backend team's written contract. **No live observation is recorded** in 01 or anywhere else.
- **Who:** every entry carries `actorId` and `actor { id, displayName, email }`; null for the auto-close job and for a
  deleted user.
- **What:** ticket, comment and attachment actions only. **No sign-ins** (the auth module writes no audit entry), no
  devices, no installs.
- **Chosen:** the person screen asks the server (`actorId`), paginated. Because `actorId` was never seen working live,
  every entry that comes back is checked: one by anyone else means the server ignored it, and the screen then counts on
  the phone only, loads no more, and says so (never shown as their full history).

**Removed (every file deleted)**
- `src/screens/analytics/` (the folder): `AnalyticsScreen.tsx`, `AnalyticsUsersScreen.tsx`, `AnalyticsPersonScreen.tsx`,
  `AnalyticsParts.tsx`
- `src/hooks/useAnalytics.ts`
- `src/api/analytics.api.ts`
- `src/utils/analytics.ts`
- `src/types/analytics.ts` (the Analytics types)
- `tests/rbac/analytics.test.mjs`

**Removed from files that stay:** `canViewAnalytics` and the `analytics` drawer item and `Analytics` route
(`permissions.ts`); the Analytics row and its case (`DrawerContent.tsx`); `AnalyticsStack` (`ModuleStacks.tsx`,
`AppDrawer.tsx`); `AnalyticsStackParamList` and its props type (`types/navigation.ts`); the re-exports
(`hooks/index.ts`, `types/index.ts`); the `['analytics', …]` query keys (`queryKeys.ts`); the Analytics period
(`ui.store.ts` `analyticsRange`); `colors.analytics`; pagination shape (e) (`LoosePage`, `normaliseLoosePage`). Nothing
outside Analytics imported any of it.

**Kept, as the brief says:** `docs/ANALYTICS-BACKEND.md` (the brief named it `docs/web-system/18-ANALYTICS-BACKEND.md`;
it is at `docs/ANALYTICS-BACKEND.md`), untouched. `option-search.ts`'s `filterByText` and its two tests, **moved** from
`tests/rbac/analytics.test.mjs` to `tests/components/dropdown-search.test.mjs`. Marked, not deleted: 01 §10.7, UI-STANDARDS
§19, §5g above.

**Built**
- [x] **People tab** on the audit log, beside **Entries** (unchanged). The entries the log already holds, grouped by
  person: initials, name, what they last did and when, actions; most recent first (`src/utils/audit-people.ts`,
  `src/screens/audit/AuditPeopleList.tsx`). The line at the top, always: "From the last N log entries. Someone who has
  done nothing recently will not appear." Footer "N people in these entries". Nothing loads by itself: one button,
  "Load the next 50 entries". The Dates chip is the period; no second date filter. UI-STANDARDS §20.2.
- [x] **One person** (`src/screens/audit/AuditPersonScreen.tsx`): initials, name, last active; Actions (AUD-1's total)
  and Days active (distinct local days among the entries held), with a line when they are partial; the timeline drawn
  by the audit log's own card. UI-STANDARDS §20.3.
- [x] **ADMIN only, no new permission:** the AuditLog drawer route is now a stack (the log, `AuditLogHome`, and
  `AuditPerson`), registered for ADMIN alone; both screens refuse to render for anyone else; AUD-1 only through
  `useAuditLog`.
- [x] Shared, not duplicated: the entry card (`AuditEntryCard`), the list footer (moved unchanged to
  `src/screens/audit/AuditListFooter.tsx`), the action labels (`auditActionLabel`), the day key (`auditDayKey`).

**Tests (1465, was 1529):** removed `tests/rbac/analytics.test.mjs` (122). Moved 2 (`filterByText`). New
`tests/rbac/audit-people.test.mjs` (56): the five roles against React Navigation's routers (nested target, reset,
preload, stale state; no linking or state persistence); both screens' gates; Analytics gone (files, imports, row, route,
key, colour, store field); grouping; the coverage line with the real N; days active as distinct local days; the audit
log's labels for every action; the `actorId` check and the counts' lines; nothing about sign-ins or devices; versionCode
10. Updated: the ADMIN drawer pins in `audit-log.test.mjs`, `kb-announcements.test.mjs`, `role-gating.test.mjs`, and
`audit-log.test.mjs`'s route checks (the stack, and the drawer row's explicit `AuditLogHome`). Mutation-checked:
counting entries as days, dropping the sort, and hiding the coverage line each fail the tests.

**Checks (2026-12-03)**
- `npx tsc --noEmit`: clean.
- `npm test`: **1465 pass, 0 fail**.

**For Ronit to decide**
- **"7 / 30 / 90 days".** The brief names these chips as the audit log's existing date filter. The log's filter has
  Any date, Today, Yesterday, Last 7 days, Last 30 days and picked days; no 90 days (that was the Analytics period). It
  was reused as it is, not extended. Say if "Last 90 days" should be added to the log's Dates sheet (it would apply to
  both tabs).
- **Confirm `actorId` on UAT.** Opening a person on UAT shows at once whether the server filters (no line under the
  counts) or not ("Counted on this phone …"). If it does not, ask the backend team to keep `actorId` (in their source
  since G8) in the deployed build.
- **The person screen carries the log's other filters** (action, entity type, ticket) as they were when the person was
  tapped, and says which under the name. If it should always show everything they did in the period, it is one line
  (`auditPersonFilters`).

**Build command (Ronit runs it, from the repo root, after review and commit):**
```
npm run verify:release-bundle
eas build --platform android --profile production
```

## 6. Release bundle check (`npm run verify:release-bundle`)

Until 2026-10-29 this section was "Proof the developer-token screen is not in a release bundle".
- The screen is now deleted. The check still searches for its strings, as a regression test.
- The check was fixed so that known false positives no longer bury a real finding. It had failed on them since the SSO work of 2026-10-19 (02-AUTH §7.6 item 8).

**Method** (`scripts/verify-release-bundle.js`):
1. Builds the JS bundle exactly as a release build's Gradle task does: `expo export:embed --platform android --dev false --minify true`, plus a source map.
   - Since 2026-11-17 there is **one** bundle for every profile: the environment is chosen in the app, so `preview` and
     `production` bundle the same JavaScript (both URLs, as before). `EXPO_PUBLIC_APP_ENV` is removed from the
     bundler's environment. `-- --prod` is no longer a mode (it prints a note). **Run it before every production build.**
   - Before 2026-11-17: `npm run verify:release-bundle` bundled with `EXPO_PUBLIC_APP_ENV=UAT`, and `-- --prod` with `PROD`.
2. Compiles it to Hermes bytecode with the project's `hermesc`, as the release build does.
3. Builds a **development** bundle as a control. A `__DEV__`-only string from `src/config/env.ts` must be in the control and absent from release. That proves the search works and that `__DEV__` code is stripped.
4. Fails on any of these:
   - the 12 strings of the deleted developer-token screen;
   - forbidden auth markers: `/auth/test-login`, `x-test-secret`, `TEST_AUTH_SECRET`, `AZURE_AD`, `sd_session=` (in the JS and the bytecode);
   - a client-secret name that is not allowed below, or one given a literal value;
   - a UUID-v4 literal (the shape of a session token) that is not allowed below;
   - a `Bearer <uuid>` literal;
   - a `mountmerugroup.com` host other than the two in `src/config/env.ts`;
   - any trace of the environment switch's **removed password gate** (2026-11-18): its hash (found by a fingerprint of
     it), the password in plain text (every 12-character window, hashed twice), or its names and words
     (`scripts/removed-gate-scan.js`). Neither the script nor the tests hold the hash or the password;
   - a missing control string (wrong file searched), or `__DEV__`-only code in release.
5. Prints counts and file names only, never a matched value. Bundles go to the OS temp folder, never the repo.

**What is allowed, and why each is safe** (2026-10-29). These are the four known false positives, plus two side effects of this release: the PROD host and Metro's trailer.

| Allowed | Exactly what | Why it is safe | What still fails |
|---|---|---|---|
| `client_secret`, `clientSecret` (any case; `_`, `-` or nothing between) | Occurrences that the source map traces to `node_modules/expo-auth-session/` | They are the auth library's option and form-field **names** (`AuthRequest`, `TokenRequest`, `RevokeTokenRequest`, the hooks). The app is a public client with PKCE and passes no secret (02-AUTH §7.1). All 28 are property reads and copies such as `this.clientSecret=e.clientSecret`; none has a value | The name anywhere else: app code, `app.json`, any other package. The name given a literal value anywhere, the library included: `clientSecret:"…"`, `client_secret='…'`, `?client_secret=…`. A missing or unreadable source map, which fails closed. Each run also proves the tracing works: an app string must trace to `src/api/client.ts` |
| Entra client ID | `76c6edf5-…678b`, exact value | Application (client) ID of a public-client registration. It is sent in every authorize request; not a secret (02-AUTH §7.1) | Any other UUID-v4 |
| Entra tenant ID | `24067079-…f4d8`, exact value | Directory (tenant) ID. It is part of the public authority URL `login.microsoftonline.com/<tenant>` | Any other UUID-v4 |
| EAS project ID | `86788b11-…325e`, exact value | `app.json` `extra.eas.projectId`, bundled because `src/config/env.ts` imports `app.json`. It names the Expo project and grants nothing without an Expo login | Any other UUID-v4 |
| `servicedesk.mountmerugroup.com` | Host | The PROD API host, set 2026-10-29. `env.ts` bundles its URL table whole, so every bundle names both hosts | Any other `mountmerugroup.com` host, e.g. QA |
| Metro's `//# debugId=<uuid>` | The trailer at the very end of the bundle, only when its id equals the `debugId` in the source map Metro just wrote | Appears because the check now builds a source map. Metro generates a fresh id per build to pair a bundle with its map | A UUID anywhere else |
| `name@mountmerugroup.com` (added 2026-11-06, Ronit's decision) | `EXAMPLE_EMAILS`: this exact address, case-sensitive, as a whole token: no email, host or URL character (`\w . % + @ : / -`) right before it, and no domain label after it. It is set aside before the host search, and the run prints how many times (2 today) | Example text, not a host: the email sign-in form's placeholder (`EmailSignInForm.tsx`) and its "Enter a valid email address, like …" message (`signInAttempt.ts`), G9. The form renders on UAT only, but its code ships in every bundle | The bare `mountmerugroup.com` anywhere else, any other address at the domain (`other@…`, `xname@…`), `https://name@mountmerugroup.com/…`, `name@mountmerugroup.com.<more>`, a different case, and every other host |

- In the Hermes bytecode, the two client-secret names are not searched. Bytecode keeps no source positions to trace them by. It is compiled from the release JS checked above, and every other marker is still searched in it.
- The old dev placeholder user ID is **no longer allowed**: its source (`src/utils/session.ts`) was deleted.

**Proof that the check catches a real leak (2026-10-29).**
- For one run, a canary was appended to `src/utils/greeting.ts`, then the file was restored byte for byte. The canary held a literal `clientSecret`, a made-up UUID-v4 and the QA host.
- Result: **FAIL**, with exactly 4 problems:
  - the secret name, traced to `src/utils/greeting.ts`;
  - its literal value;
  - the QA host;
  - the unknown UUID.

**Result on 2026-11-06 (versionCode 4): PASS in both modes, after a fix.**
- **The check had failed in both modes since G9** (`999943e`, 2026-11-05) on one problem: "release JS names hosts
  that are not allowed: `mountmerugroup.com`".
  - The cause was the email form's example address `name@mountmerugroup.com`, in its placeholder and its validation
    message: 2 occurrences, and the only ones in the bundle. The host pattern stops at `@`, so it read the domain as a host.
  - It is not a host and not a secret. The G9 commits record no run of this check, so the failure went unnoticed.
- **Fix (Ronit's decision, 2026-11-06):** the check sets aside that one address, by exact value and as a whole token
  (`EXAMPLE_EMAILS` in the script, row in the table above). Nothing else was loosened.
- **Canary (2026-11-06).** For one `--prod` run, a line was appended to `src/utils/greeting.ts`, then the file was
  restored from a copy (`git diff` empty after). The line held the bare domain, `other@mountmerugroup.com`,
  `https://name@mountmerugroup.com/x` and the QA host.
  - Result: **FAIL**, naming `mountmerugroup.com` and `qa-servicedesk.mountmerugroup.com`.
  - The set-aside count stayed at 2, so none of the canary strings was set aside.
- Every other figure is unchanged from 2026-11-03:
  - dev-token strings 0 / 0 / 0;
  - forbidden markers 0;
  - 28 client-secret names, all from `expo-auth-session`, none with a value;
  - the 3 public UUIDs and 0 others;
  - the two hosts;
  - the `__DEV__`-only string 1 in the control and 0 in release.

**Result on 2026-11-03 (versionCode 3): PASS in both modes.** The `--prod` run was repeated after the versionCode
change, because `app.json` is bundled. Every figure equals the 2026-10-29 table below: dev-token strings 0 / 0 / 0;
forbidden markers 0; 28 client-secret names, all from `expo-auth-session`, none with a value; the 3 public UUIDs and 0
others; the two hosts; `__DEV__`-only string 1 in the control and 0 in release. The wider scan is in §5a.

**Result on 2026-10-29 (this release's code): PASS in both modes**

| Check | `preview` mode (UAT) | `--prod` mode (PROD) |
|---|---|---|
| Dev-token strings (of 12): release JS / Hermes / control | 0 / 0 / 0 (screen deleted) | 0 / 0 / 0 |
| Forbidden auth markers | 0 | 0 |
| Client-secret names | 28, all traced to `expo-auth-session`; 0 with a value | the same |
| UUID-v4 literals | the 3 public IDs; 0 others (Metro trailer set aside) | the same |
| Hosts | `uat-servicedesk`, `servicedesk` | the same |
| `__DEV__`-only string: control / release | 1 / 0 | 1 / 0 |
| Control strings (non-JSON guard, error boundary, "Sign in with Microsoft") | present | present |

A one-off wider scan of the PROD bundle on the same day (not part of the script) found:
- no JWT, private key, AWS, Google or Slack/GitHub/OpenAI-style key, `Basic` credential, or session-token value;
- three `password` / `AccessToken` hits, all enum values: React Native `TextInput` autofill names and `expo-auth-session` `TokenTypeHint.AccessToken = "access_token"`.

No `.env` file exists in the repo, and EAS uploads none. The app reads `EXPO_PUBLIC_APP_ENV`, inlined at build time; an EAS build uses the Entra ID defaults in `auth.config.ts`.

History:
- 2026-10-16 (Phase 5): PASS.
- 2026-10-19 to 2026-10-29: FAIL, on the false positives listed above.
- 2026-10-29: PASS, both modes (versionCode 2).
- 2026-11-03: PASS, both modes (versionCode 3).
- 2026-11-05 to 2026-11-06: FAIL, both modes, on the G9 example email address (above).
- 2026-11-06: PASS, both modes (versionCode 4), with that one address set aside.
- 2026-11-17: PASS (versionCode 7, with the password gate: its plain text 0, its hash present).
- 2026-11-18: PASS (versionCode 7, the gate removed: hash 0, password 0, names 0 in release JS and Hermes).

## 7. App identity assets (`assets/`)

Phase B (2026-10-20) replaced the Phase 5 placeholder artwork with the official Meru logo. Every file comes from
`assets/brand/meru-logo.png`, which is byte-identical to the web portal's `frontend/public/meru-logo.png`.

| File | Size | Content | Used for |
|---|---|---|---|
| `icon.png` | 1024×1024, opaque | Logo 640 px wide, centred on white | `expo.icon`: legacy launcher icon (Android 7.x) and store listing source |
| `adaptive-icon.png` | 1024×1024, transparent | Logo 512 px wide, centred | `android.adaptiveIcon.foregroundImage`, and `monochromeImage` (Android 13 themed icons use its alpha) |
| `adaptive-icon-background.png` | 1024×1024, flat white | — | `android.adaptiveIcon.backgroundImage` (`backgroundColor` is the same `#FFFFFF`) |
| `splash-icon.png` | 1024×1024, transparent | **Since 2026-10-30: only the yellow drop**, where it sits in a 640 px logo whose top is at y 160, raised 96 px (18 dp): the start-up intro's first frame. Phase C to 2026-10-29: the logo 640 px wide, then "Setu" on one line (Segoe UI Bold, 102 px, #111827) | `expo-splash-screen` image (`app.json` plugins: `imageWidth` 192, white background) |
| `brand/meru-mark.png` | 566×346, transparent background (the mark itself is 89 % opaque red, see below) | The logo trimmed to its content | In-app logo (`src/components/BrandLogo.tsx`): Login's logo card (contained in 92 × 60 dp), the drawer header (44 dp tall, 72 dp wide) and the start-up intro (120 × 73 dp) |
| `brand/meru-drop.png` | 566×346, transparent | `meru-mark.png` with every pixel cleared except the drop's (the drop's pixels are byte-identical to the mark's). Added 2026-10-30 | The start-up intro (`src/navigation/SplashIntro.tsx`): the drop falls on its own, then the mark fades in over it in the same box |
| `brand/meru-logo.png` | 689×478, RGB | The source, untouched | — |

Splash geometry (Phase C):
- The plugin fits the square image into `imageWidth` (192 dp), centred in its 288 dp canvas.
- Android 12+ shows only the centred 192 dp circle of that canvas. Core-splashscreen uses the same composition on Android 11 and older.
- So everything drawn must fit in the circle inscribed in the 1024 px square. The logo-and-text block is 640 × 559 px, a diagonal of 850 px (17 % margin); the farthest drawn pixel is 379 px from the centre, inside the 512 px radius. With the old two-line name it was 640 × 679 px.
- On screen this is a logo of 120 × 73 dp and text of 19 dp.
- The splash stays until `RootNavigator` has read the stored session and navigation is ready (`src/navigation/splash.ts`); the crash screen also hides it.
- The text is part of the image because the native splash can only show an image.
- Segoe UI was used because no Roboto file was available to render it. Brand may want it redrawn in their own typeface together with the high-resolution logo.

Splash since 2026-10-30 (start-up intro, `docs/PERFORMANCE.md` §12.2):
- The image shows **only the drop**: the intro's first frame. The intro draws that same frame in the same place (a
  192 dp box centred on the screen, `splashArt` in `src/theme/brand.ts`), and the native splash is hidden as soon as
  it can, so the hand-over shows no change. The intro then drops it 18 dp into place, brings in the logo, then "Setu"
  over a short yellow rule (drawn by the app in Roboto: there is no text in the image any more).
- The drop sits where it ends up in a 120 × 73 dp logo whose top is 30 dp from the box's top, raised 18 dp. That is
  left of and above the screen's centre: on a slow cold start, the lone drop is what shows until the app is loaded.
- Its farthest drawn pixel is 493 px from the image's centre (bounding-box corner), inside the 512 px circle that
  Android 12+ shows.
- With "Remove animations" on, there is no intro: this image hides when the first screen is ready, as before.
- Android always fades the native splash out as it hides (expo-splash-screen's `SplashScreenManager.kt`; `fade` is an
  iOS option). The fade is set to 120 ms (`motion.intro.nativeFade`, through `SplashScreen.setOptions`); it was the
  default 400 ms.
- **To go back to the old splash** (logo and "Setu" in the image): restore `assets/splash-icon.png` from commit
  `4063df3` and remove `<SplashIntro />` from `App.tsx`. Both together: the old image with the intro would show the logo
  twice.
- The native image only changes with a new build: EAS runs prebuild, which turns it into the splash drawables.

How they were made (Pillow; the script is not in the repo, the steps are):
1. Trim the source to the bounding box of its non-white pixels (x 120–685, y 8–353 → 566 × 346).
2. Make a transparent copy by "colour to alpha" against white. The source has no alpha channel, so this keeps the
   anti-aliased edges clean on any background. The drop's white highlight and the white gap between drop and "m"
   become transparent.
3. Scale with one factor (aspect ratio 1.636 kept, LANCZOS) and centre on each canvas.

The rename to "Setu" (2026-10-23) changed only the splash text; the script is again not in the repo:
1. The logo is not redrawn. Its rows (168–558) are copied byte for byte from the Phase C splash, shifted 64 px down.
2. The text uses the Phase C recipe, recovered from the image: Pillow's basic layout (no kerning), Segoe UI Bold
   102 px, #111827, `anchor='ma'` at x = 512, the line's origin 447 px below the logo's top. Proof: drawn this way,
   "Mount Meru" / "Service Desk" reproduce the Phase C text area byte for byte.
3. The block, 559 px tall (logo top to the text's last row), is re-centred: rows 232–790 of 1024.
4. Checked: Windows OCR (`Windows.Media.Ocr`) reads the image, flattened on white, as "meru" / "Setu", and reads the
   Phase C image as "meru" / "Mount Meru" / "Service Desk" (the control). The logo rows compare identical to the
   Phase C image, and the text is the single colour #111827.

The drop-only splash and `brand/meru-drop.png` (2026-10-30) are drawn by a script in the repo,
`scripts/make-splash-assets.py` (Pillow; run from the repo root):
1. The drop is the mark's connected shape that holds its yellowest pixel (8-connected over alpha > 0). The "m" and
   "meru" are separate shapes. Every other pixel is cleared: that is `meru-drop.png`.
2. That image is scaled to 640 × 391 px (LANCZOS, as Phase C scaled the logo) and placed at (192, 160 − 96).
3. `tests/motion/start-up-and-login.test.mjs` decodes both files and fails if they drift from the app's geometry: the
   drop's pixels must equal the mark's, the splash must hold only the drop, and its edges must sit within 3 px
   (0.6 dp) of where the intro draws them.

The mark's transparency (measured 2026-10-30): the background is fully transparent, but because the mark was made by
"colour to alpha" against white, no pixel is fully opaque. The red is (208, 0, 15) at alpha 228 and the yellow
(254, 202, 0) at alpha 252. On white that composites to the brand colours; on any other colour, the red takes some of it.
So the mark belongs on white (as on Login's white logo card). An opaque vector mark from brand would remove the limit.

Why white behind the logo:
- The mark is red `#D51B28` and yellow `#FECB03`. On a red background the "m" disappears, and on a yellow one the
  drop does.
- White is the logo's own field, and it is what the web shows it on (favicon, sidebar, login card).

Safe zones:
- Adaptive icon: the logo's bounding-box diagonal is 600 px. Android's always-visible 66/108 circle is 626 px. So
  nothing is cropped by any launcher mask (circle, squircle, rounded square). This was checked against rendered masks.
- Splash: see "Splash geometry" above.

Resolution:
- The source logo is only 566 px wide.
- `icon.png` is therefore upscaled ×1.13; the other files are downscaled or unscaled.
- At launcher and store sizes (≤ 512 px) the upscale is invisible.
- For the store release, ask brand or marketing for a **vector (SVG/EPS/AI) or ≥ 2048 px PNG** of the mark, then
  rebuild the four PNGs with the same names, sizes and placement. No code changes are needed.
- Phase C re-audited the three launcher files and did not replace them:
  - all three are the Meru logo, with 0 % placeholder-blue pixels (the Phase 5 `icon.png` was 90 % blue);
  - the adaptive foreground is 512 px wide, inside the inner 66 %;
  - there is no `android/` folder or image cache in the repo that could still hold the old icon.

`android.blockedPermissions` removes `SYSTEM_ALERT_WINDOW` (draw over other apps). The Expo template adds it, but the app never uses it, and Play reviews flag it. Since 2026-11-03 it also removes ShortcutBadger's 16 launcher-badge permissions (§5a flag 1). `allowBackup` stays `false`, so the SecureStore token is never restored onto another device.

## 8. Packages waiting for approval

`expo-splash-screen` was approved and installed in Phase C (~57.0.10, via `npx expo install`); its configuration is in §7.
`expo-notifications` was approved and installed in G7 (~57.0.24, via `npx expo install`) for push; its configuration is in §2b. `expo-device` was not needed: a phone without push support simply gets no token, which the app already handles silently.

| Package | Why | After approval |
|---|---|---|
| `expo-dev-client` (SDK 57 line) | Required by a `development` profile (a dev-client build against UAT). The developer-token screen it was first wanted for was deleted on 2026-10-29 | `npx expo install expo-dev-client`, add a `development` profile to `eas.json`, then `eas build --platform android --profile development` |

## 9. Phase 5 state audit (all 16 MVP screens)

- ✓ = was already present. **+** = added or fixed in Phase 5. n/a = the state can't occur on that screen.
- A 401 is handled once for every screen in `src/api/client.ts`: the session is cleared and the app returns to Login.
- Errors show `describeError()` text, never a raw Axios error.
- Offline = the shared `OfflineBanner`, plus `OfflineState` for a first load waiting for the network.

| Screen | Loading (skeleton) | Empty | Error (message + Retry) | Offline |
|---|---|---|---|---|
| M1 Login | n/a (no request until A2) | n/a | ✓ (sign-out reasons) | **+** banner |
| M2 Home | **+** count placeholders in tiles, ticket-row skeleton (were spinners) | ✓ | ✓ | ✓ |
| M3 Ticket list | ✓ | ✓ | ✓ | ✓ |
| M4 Ticket detail | ✓ | ✓ per tab | ✓ | ✓ |
| M5 Reply composer | **+** form skeleton (was ticket-detail layout) | n/a (form) | ✓; **+** failed reply-all recipients now shown with retry (silently fell back to requester only) | **+** banner, **+** offline first load (was an endless skeleton) |
| M6 Status & closure | **+** form skeleton | ✓ (role, locked) | ✓ | **+** banner, **+** offline first load |
| M7 Assign picker | **+** form skeleton, recommendations skeleton | ✓ | ✓; **+** groups/recommendations reason + retry (bulk showed nothing) | **+** banner, **+** offline first load |
| M8 Create ticket | **+** form skeleton | n/a (form) | ✓; **+** groups lookup reason + retry (failed silently, leaving only "Auto") | **+** banner, **+** offline first load (was an endless skeleton) |
| M9 Notifications | ✓ | ✓ | ✓; **+** failed mark-read on tap now reported | ✓ |
| M10 Profile | **+** form skeleton (was spinner) | n/a | ✓ | ✓ |
| M11 Task editor | **+** form skeleton | ✓ (task removed) | ✓ | **+** banner (offline first load ✓) |
| M12 Approvals inbox | ✓ | ✓ | ✓ | ✓ |
| M13 Approval detail | **+** ticket-card skeleton (was spinner) | ✓ | ✓ | ✓ |
| M14 Knowledge base | ✓; **+** category chip skeleton | ✓ | ✓; **+** category reason + retry (chips vanished silently) | ✓ |
| M15 KB article | ✓ | ✓ (not available) | ✓ | ✓ |
| M16 Announcements | ✓ | ✓ | ✓ | ✓ |

Also fixed:
- Shared people picker: a failed search showed "No one matches". It now shows the reason and Retry.
- Ticket-link resolver: offline banner added.
- Task list and task detail already had all four states.

**Writes.** Every mutation reports failure through `reportWriteError()` (alert) or `InlineError`, and none retries automatically.
- One silent write was found and fixed: tapping a notification marked it read with `mutate()` and no error path. A failure now raises a toast, and the ticket still opens.
- Deliberately quiet, unchanged: sign-out ignores the AUTH-3 result (02 §5.5; the local session always ends), and the KB "voted on this device" flag is a local cache.

**Crashes.** One `ErrorBoundary` (`src/components/ErrorBoundary.tsx`) wraps `RootNavigator` in `App.tsx`.
- A render crash shows "Something went wrong" with **Try again**, which remounts navigation with the cache and session intact and re-sends nothing.
- When signed in, it also offers **Sign out**.
- Error text is shown only in development builds.

**Non-JSON guard.** It still fires: the response interceptor in `src/api/client.ts` rejects any non-JSON response (including the 200 `text/html` SPA fallback) and any body that is not an object or array. Its strings are in the release bundle (§6).
