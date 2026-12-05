# Android Setup (Easy Area)

This project is a React + Vite + TypeScript web app packaged as a native Android app using Capacitor.

## Project architecture

- Web app: `src/` (React 19, Vite 6, Tailwind CSS 4)
- Firebase: `src/lib/firebase.ts` (Auth + Firestore)
- Capacitor config: `capacitor.config.ts`
- Native Android project: `android/` (Capacitor Android)
- CI: `.github/workflows/android-build.yml` (debug APK artifact)

Key features preserved: map measurement (Leaflet), image measurement, area/perimeter, unit conversion, history, layers, settings, Firebase Auth (Google), Firestore sync.

## Prerequisites

- Node.js 22+
- npm
- Java JDK 21 (for Android Gradle Plugin 8.7.x / Gradle 8.11.x)
- Android SDK (Android Studio recommended). For local CLI builds set `ANDROID_HOME` / `ANDROID_SDK_ROOT`.

## Local development (web)

```bash
npm install
npm run dev
```

## Build web assets

```bash
npm run lint
npm run build
```

The production build outputs to `dist/`.

## Capacitor / Android

### Sync web assets to Android

```bash
npx cap sync android
```

This copies `dist/` into `android/app/src/main/assets/public` and updates native plugins.

### Open in Android Studio (recommended)

```bash
npx cap open android
```

Then build/run from Android Studio on an emulator or device.

### Build debug APK (CLI)

```bash
npm run build
npx cap sync android
cd android
./gradlew assembleDebug
```

On Windows PowerShell:

```powershell
npm run build
npx cap sync android
cd android
.\gradlew.bat assembleDebug
```

APK output:

`android/app/build/outputs/apk/debug/app-debug.apk`

## GitHub Actions (automatic APK build)

Workflow: `.github/workflows/android-build.yml`

Triggers:
- Push to `main`
- Manual run via **Actions → Easy Area Android APK Build → Run workflow** (`workflow_dispatch`)

The workflow:
1. Checks out the repo
2. Sets up Node.js 22 and Java 21 (Temurin)
3. Installs Android SDK
4. Runs `npm ci`, `npm run lint`, `npm run build`
5. Runs `npx cap sync android`
6. Builds `./gradlew assembleDebug`
7. Uploads `app-debug.apk` as an artifact named **Easy-Area-Android-APK**

### Downloading the APK

1. Open the repository on GitHub
2. Go to **Actions**
3. Open the latest successful **Easy Area Android APK Build** run
4. Download the **Easy-Area-Android-APK** artifact (a zip containing `app-debug.apk`)
5. Transfer to your Android device and install (enable "Install unknown apps" if prompted)

## Firebase / Google Sign-In configuration (required for Android login)

The app uses Firebase Auth. Web uses popup sign-in; Android uses native Google Sign-In via `@capacitor-firebase/authentication` and then signs into Firebase with the returned credential.

### 1. Firebase Console

- Project: `easy-area-4a662` (see `firebase-applet-config.json`)
- Enable **Authentication → Sign-in method → Google**

### 2. Add/register the Android app

In Firebase Console → Project settings → Your apps → Add Android app:
- Package name: `com.easyarea.app`
- App nickname: Easy Area (optional)
- Add SHA-1 and SHA-256 fingerprints (required for Google Sign-In)

Get debug fingerprints (local):

```bash
cd android
./gradlew signingReport
```

(Windows: `.\gradlew.bat signingReport`) Use the `SHA1`/`SHA-256` from the `debug` variant. For a release build, also add the release keystore fingerprints.

### 3. google-services.json

Download `google-services.json` from the Firebase Android app settings and place it at:

`android/app/google-services.json`

> Note: The Gradle config applies the Google Services plugin only if this file exists. `google-services.json` contains project identifiers (not a private server secret) but you should still treat it according to your org policy. This repo currently does **not** include it; add it locally/CI as appropriate.

### 4. OAuth consent / Web client ID

`@capacitor-firebase/authentication` uses Google Sign-In on Android. Ensure a Web OAuth client exists in the Google Cloud project linked to Firebase (Firebase usually creates it). If sign-in fails with configuration errors, verify the OAuth client and SHA fingerprints in Firebase/Google Cloud Console.

### 5. Authorized domains (web)

For web popup sign-in, add your hosting domain in Firebase Console → Authentication → Settings → Authorized domains.

## Android permissions & notes

- `INTERNET` (required for Firebase and map tiles)
- `ACCESS_COARSE_LOCATION` / `ACCESS_FINE_LOCATION` (used only when the user taps "My Location"; permission is requested at runtime by the browser/WebView geolocation flow)

The app uses HTTPS for network calls and does not enable cleartext traffic.

## Environment variables / secrets

- `.env.local` is **not** committed (see `.gitignore`).
- `.env.example` documents expected variables.
- `GEMINI_API_KEY` is referenced by the template but is **not used by the current app code**. Do **not** embed private API keys into the Android APK. If Gemini features are added, route calls through a secure backend/proxy.
- Firebase web config is in `firebase-applet-config.json` (client-side identifiers; not a server secret).

## Signed release build (optional)

Do not commit keystores or passwords. A manual workflow is provided at `.github/workflows/android-release.yml`.

Configure GitHub repository secrets:
- `ANDROID_KEYSTORE_BASE64` (base64-encoded keystore)
- `ANDROID_KEYSTORE_PASSWORD`
- `ANDROID_KEY_ALIAS`
- `ANDROID_KEY_PASSWORD`

Then run **Actions → Easy Area Android Release (Manual)**. The debug workflow does not require these.

## Troubleshooting

- **Build fails with Java version error**: use JDK 21 (AGP 8.7.x requires Java 17+; CI uses 21).
- **Google sign-in fails on Android**: confirm `google-services.json` is present, package name is `com.easyarea.app`, SHA-1/SHA-256 added in Firebase, and Google provider enabled.
- **Google sign-in fails on web**: check Authorized domains and that popups are allowed.
- **Map tiles not loading**: verify device/emulator has internet access; tiles load from OpenStreetMap/Google tile URLs over HTTPS.
- **Location not working**: grant location permission on the device; ensure device location is enabled.
- **Capacitor sync issues**: run `npm run build` before `npx cap sync android` so `dist/` exists.
- **Gradle plugin download issues**: ensure network access to Google/Maven Central.

## Native project notes

- App ID: `com.easyarea.app`
- App name: `Easy Area`
- Web dir: `dist`
- Android scheme: `https`
