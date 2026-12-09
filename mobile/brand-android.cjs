const fs = require('node:fs');
const path = require('node:path');
const app = path.join(__dirname, 'android', 'app');
const main = path.join(app, 'src', 'main');
const change = (file, fn) => fs.writeFileSync(file, fn(fs.readFileSync(file, 'utf8')));
const drawable = path.join(main, 'res', 'drawable');
fs.mkdirSync(drawable, { recursive: true });
fs.writeFileSync(path.join(drawable, 'dispatch_icon.xml'), `<?xml version="1.0" encoding="utf-8"?>
<vector xmlns:android="http://schemas.android.com/apk/res/android" android:width="108dp" android:height="108dp" android:viewportWidth="108" android:viewportHeight="108">
  <path android:fillColor="#c9f46b" android:pathData="M0,0H108V108H0Z"/>
  <path android:fillColor="#172528" android:pathData="M28,30H49V42L35,52H49V59H27V48L41,38H28Z M56,30H80V38H64V44H77V52H64V59H56Z"/>
  <path android:strokeColor="#172528" android:strokeWidth="3.5" android:strokeLineJoin="round" android:fillColor="#00000000" android:pathData="M31,69H77V82H31Z M49,69V76H59V69"/>
</vector>`);
change(path.join(main, 'AndroidManifest.xml'), s => s
  .replace(/android:icon="[^"]+"/, 'android:icon="@drawable/dispatch_icon"')
  .replace(/android:roundIcon="[^"]+"/, 'android:roundIcon="@drawable/dispatch_icon"')
  .replace('android:allowBackup="true"', 'android:allowBackup="false"')
  .replace(/<application(?: android:usesCleartextTraffic="[^"]+")?/, '<application android:usesCleartextTraffic="false"'));
change(path.join(main, 'res', 'values', 'styles.xml'), s => s.replace('<item name="android:background">@drawable/splash</item>', '<item name="windowSplashScreenBackground">#c9f46b</item><item name="windowSplashScreenAnimatedIcon">@drawable/dispatch_icon</item><item name="postSplashScreenTheme">@style/AppTheme.NoActionBar</item>'));
change(path.join(app, 'build.gradle'), s => s.replace(/versionCode\s+\d+/, 'versionCode 1').replace(/versionName\s+"[^"]+"/, 'versionName "1.0.0"'));
const java = path.join(main, 'java', 'com', 'twofly', 'dispatch');
fs.mkdirSync(java, { recursive: true });
for (const file of ['MainActivity.java', 'DispatchSessionPlugin.java']) fs.copyFileSync(path.join(__dirname, 'native', file), path.join(java, file));
console.log('Applied Dispatch package, icon, splash and Android Keystore session storage.');
