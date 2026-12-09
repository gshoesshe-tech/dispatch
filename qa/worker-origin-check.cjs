const assert = require('node:assert/strict');
(async () => {
 const origin = 'https://2flydispatch.netlify.app';
 const response = await fetch('https://twofly-dispatch-photos.gshoeswho.workers.dev/login', {
  method: 'OPTIONS', headers: { Origin: origin, 'Access-Control-Request-Method': 'POST', 'Access-Control-Request-Headers': 'content-type' }, signal: AbortSignal.timeout(20000)
 });
 assert.equal(response.status, 204, 'Live Worker must accept the native app origin');
 assert.equal(response.headers.get('Access-Control-Allow-Origin'), origin);
 console.log('Live Dispatch Worker accepts the Android app origin. No login or record changes performed.');
})().catch(error => { console.error(error); process.exit(1); });
