<div align="center">
<img width="1200" height="475" alt="GHBanner" src="https://ai.google.dev/static/site-assets/images/share-ais-513315318.png" />
</div>

# Easy Area

Easy Area is a land measurement web app (React + Vite + TypeScript + Firebase) that also ships as a native Android app via Capacitor.

Features include map-based measurement (Leaflet), image-based measurement, area/perimeter calculation, unit conversion, saved measurements, layers, and Google sign-in with Firestore sync.

View your app in AI Studio: https://ai.studio/apps/c1d21dee-4115-4a87-8884-e3ac31003b03

## Run Locally (Web)

**Prerequisites:** Node.js 22+

1. Install dependencies:
   `npm install`
2. (Optional) Set `GEMINI_API_KEY` in [.env.local](.env.local) if/when Gemini features are used. Do not commit secrets.
3. Run the app:
   `npm run dev`

## Build (Web)

```bash
npm run lint
npm run build
npm run preview
```

## Android App (Capacitor)

The native Android project lives in `android/` and is kept in sync with the web build (`dist/`).

### Local Android build

```bash
npm install
npm run build
npx cap sync android
```

Then open in Android Studio:

```bash
npx cap open android
```

Or build a debug APK from the command line:

```bash
cd android
./gradlew assembleDebug
```

Windows PowerShell: `cd android; .\gradlew.bat assembleDebug`

APK output: `android/app/build/outputs/apk/debug/app-debug.apk`

### GitHub Actions APK builds

A workflow at `.github/workflows/android-build.yml` builds a debug APK on pushes to `main` and on manual dispatch.

To download the APK:
1. GitHub repo → **Actions**
2. Open the latest **Easy Area Android APK Build** run
3. Download the **Easy-Area-Android-APK** artifact

### Firebase / Google Sign-In for Android

Android Google sign-in requires Firebase Android app registration (`com.easyarea.app`), SHA-1/SHA-256 fingerprints, and `android/app/google-services.json`. See [ANDROID_SETUP.md](ANDROID_SETUP.md) for the full checklist and troubleshooting.
