// Print ready-to-run curl commands for every harvested node, with the real
// username inlined — no copying, no placeholders.
//
// Paste into the extension's service worker console after harvest.js has run at
// least once. Run it again at each test point: it prints the login it is holding
// so you can see whether the extension rotated it while you waited.

(async () => {
  const get = keys => new Promise(r => chrome.storage.local.get(keys, r));
  const st = await get(['uv_nodes', 'proxy_auth']);
  const nodes = Object.values(st.uv_nodes || {});

  if (!nodes.length) {
    console.warn('Nothing harvested yet. Run harvest.js first.');
    return;
  }

  const age = ms => {
    const m = Math.round((Date.now() - ms) / 60000);
    return m < 90 ? m + ' min old' : Math.round(m / 60) + ' h old';
  };

  const target = 'https://www.cloudflare.com/cdn-cgi/trace';

  for (const n of nodes) {
    const proxy = '-x https://' + n.host + ':443 --proxy-insecure';
    const auth = '-U "' + n.username + ':1"';
    console.log('--- ' + n.name + '   (' + age(n.harvested) + ')');
    console.log('cmd: curl -s -o NUL -w "%{http_code}\\n" ' + proxy + ' ' + auth + ' ' + target);
    console.log('sh : curl -s -o /dev/null -w "%{http_code}\\n" ' + proxy + ' ' + auth + ' ' + target);
    console.log('vrb: curl -v -m 15 ' + proxy + ' ' + auth + ' ' + target);
  }

  const live = st.proxy_auth?.username;
  console.log('--- login the extension holds now: ' + (live || 'none'));
  console.log('    compare this string with the one above after the wait.');
  console.log('    same string = it did not rotate.');
})();
