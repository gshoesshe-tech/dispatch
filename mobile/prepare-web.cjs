const fs = require('node:fs');
const path = require('node:path');
const esbuild = require('esbuild');
const root = path.resolve(__dirname, '..');
const out = path.join(__dirname, 'www');
const files = ['index.html','style.css','config.js','compression.js','app.js','orders.js','favicon.svg'];
const config = fs.readFileSync(path.join(root, 'config.js'), 'utf8');
if (!config.includes('https://twofly-dispatch-photos.gshoeswho.workers.dev') || /service_role|sb_secret_/i.test(config)) throw Error('Unexpected backend configuration');
fs.rmSync(out, { recursive: true, force: true });
fs.mkdirSync(out, { recursive: true });
for (const file of files) fs.copyFileSync(path.join(root, file), path.join(out, file));
let html = fs.readFileSync(path.join(out, 'index.html'), 'utf8');
html = html.replace('initial-scale=1', 'initial-scale=1,viewport-fit=cover')
  .replace('<script defer src="app.js">', '<link rel="stylesheet" href="native.css"><script defer src="native.js"></script><script defer src="app.js">')
  .replace('<body>', '<body><p id="nativeOffline" class="native-offline" role="status" hidden>No internet connection. Reconnect to search or upload. Your draft stays on this device.</p>')
  .replace('<script defer src="orders.js"></script>', '<script defer src="orders.js"></script><script defer src="native-ui.js"></script>')
  .replace('</body>', '<p class="native-version">2FLY Dispatch · Android · v1.0.0</p></body>');
if (!html.includes('src="native.js"')) throw Error('Native entry point missing');
fs.writeFileSync(path.join(out, 'index.html'), html);
fs.copyFileSync(path.join(__dirname, 'native.css'), path.join(out, 'native.css'));
fs.copyFileSync(path.join(__dirname, 'native-ui.js'), path.join(out, 'native-ui.js'));
esbuild.buildSync({ entryPoints: [path.join(__dirname, 'native-entry.js')], bundle: true, platform: 'browser', format: 'iife', target: 'chrome89', outfile: path.join(out, 'native.js'), minify: true });
console.log('Packaged Dispatch assets, native camera, and encrypted session adapter.');
