# Legacy Review Studio for Android

The Android package `app.legacyreviewstudio.android` opens the primary AWS site
in a browser Custom Tab. It keeps an **Open workspace** screen available
when the browser is closed. Sign-in and live analysis need an internet
connection. The Android release is
distributed at `/downloads/Legacy-Review-Studio.apk` on the website.

## Build and sign on Windows

Use PowerShell 7, JDK 21, Gradle 8.13, Android SDK Platform 36 and Android
Build Tools 36.0.0. The build script expects Gradle and the SDK under
`%LOCALAPPDATA%\LegacyReviewStudio\AndroidBuildTools` by default. Override
that location with `-ToolsDirectory` if needed.

```powershell
pwsh -File android/build-apk.ps1
npm run build
```

The script verifies the signed APK, copies it to `public/downloads/`, and
updates the website’s public certificate association in
`public/.well-known/assetlinks.json`. APK updates need the same application
ID and signing key, plus a higher `versionCode` in `app/build.gradle`.

The generated PKCS#12 signing key and DPAPI-protected password are kept in
`%LOCALAPPDATA%\LegacyReviewStudio\AndroidSigning` under the Windows user
that built the app. Preserve access to both files for future updates. Share
the signed APK. Keep the signing files private.
