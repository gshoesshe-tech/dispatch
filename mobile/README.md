# 2FLY Dispatch for Android

Separate Android package `com.twofly.dispatch` (version 1.0.0 / code 1). It can be installed alongside the existing 2FLY Staff app. Android 7 or later is required by Capacitor 8. The app contains its own Dispatch UI and uses the existing Worker/D1/R2 backend. It does not create accounts, reset staff keys, or change stock/payment/order statuses.

## Staff workflow

Sign in with the existing Dispatch email and staff access key. Select **Add parcel**, search the Numbers order number or customer, select the actual order, then capture or select photos. The existing compression pipeline targets 250 KB, limits photos to 600 KB, and preserves a maximum 1800 px dimension. Inspect the preview for legible waybill text. Save, then reopen the same record later to append the waybill and optional tracking number. Linked proof appears on that Numbers order once the existing owner-authorized bridge is connected.

The APK bundles the UI; website UI changes require a new app build. Requests use `https://2flydispatch.netlify.app` as the local WebView origin to match the existing Worker allowlist. There is no live `server.url`. Browser functionality remains available at that domain.

## Device behavior

- Native Android Camera/Photo Picker. No gallery-save or broad storage permission.
- Valid 12-hour Dispatch sessions survive restarts, encrypted with an Android Keystore AES-GCM key. The original staff key is never saved by the app. Backend expiry/revocation still applies.
- One unfinished draft, including compressed photos, is kept in app-private IndexedDB. Only the same staff ID may restore it; drafts older than 24 hours are discarded when read. Saving, discarding or signing out clears it. Android backup is disabled.
- Camera process-death restoration, Android Back handling, and an in-app proof viewer.
- Internet is required to sign in, search and save. Draft recovery is not an offline order database.
- No new push-notification service is included in this Android release.

## Build and signing

```
cd mobile
npm ci
npm test
npm run android
bash android/gradlew -p android assembleRelease --no-daemon
```

Requires Node 22+, Java 21 and Android SDK 36. `.github/workflows/android-dispatch.yml` builds and checks an **unsigned** release APK. Only distribute the APK after signing with the owner's private Dispatch release key and verifying it with `apksigner verify`. Keep that same key for future updates; do not put it or its password in this repository. The owner's signing backup is delivered privately. Android generated folders are rebuilt by the scripts and excluded from Git.

Initial validation covers draft ownership/expiry/retry preservation, packaged UI behavior, Java compilation and APK signature/package checks. Camera hardware and manufacturer battery/process behavior still require a smoke test on the staff's actual phone. Use a dedicated test order, add a parcel photo, reopen the app, add waybill proof and confirm the original Numbers order shows both photos.
