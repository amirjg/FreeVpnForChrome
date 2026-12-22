// Urban VPN -> mihomo node harvester.
//
// Paste this whole file into the extension's service worker console
// (chrome://extensions -> Developer mode -> Details -> service worker -> Console)
// while the VPN is connected, and press Enter.
//
// It records the node for the country you are connected to, keeps every country
// you have recorded in chrome.storage.local (key: uv_nodes), and prints one
// complete mihomo config at the end. Switch country in the extension, paste it
// again, and the config grows. Nothing else has to run.

function uvRender(nodes) {
  const list = Object.values(nodes).sort((a, b) => a.name.localeCompare(b.name));
  const q = s => '"' + String(s).replace(/"/g, '\\"') + '"';
  const out = [
    '# Urban VPN nodes, harvested from the extension session',
    '# newest: ' + new Date(Math.max(...list.map(n => n.harvested))).toISOString(),
    '',
    'mixed-port: 7890',
    'allow-lan: false',
    'mode: rule',
    'log-level: info',
    '',
    'dns:',
    '  enable: true',
    '  nameserver:',
    '    - 1.1.1.1',
    '    - 1.0.0.1',
    '',
    'proxies:'
  ];

  for (const n of list) {
    out.push('  - name: ' + q(n.name));
    out.push('    type: http');
    out.push('    server: ' + n.host);
    out.push('    port: 443');
    out.push('    username: ' + q(n.username));
    out.push('    password: ' + q(n.password));
    out.push('    tls: true');
    out.push('    skip-cert-verify: true');
    out.push('    sni: ' + n.host);
    // If the hostname stops resolving, swap server: for this address; keep sni:.
    if (n.ip) out.push('    # server: ' + n.ip);
  }

  out.push('', 'proxy-groups:', '  - name: PROXY', '    type: select', '    proxies:');
  for (const n of list) out.push('      - ' + q(n.name));
  out.push('', 'rules:', '  - MATCH,PROXY', '');

  return out.join('\n');
}

(async () => {
  const get = keys => new Promise(r => chrome.storage.local.get(keys, r));
  const set = obj => new Promise(r => chrome.storage.local.set(obj, r));

  const st = await get(['vpn_connect', 'proxy_auth', 'falais_access_token', 'uv_nodes']);
  if (!st.vpn_connect || !st.proxy_auth) {
    console.warn('Not connected. Connect the VPN in the extension, then run this again.');
    return;
  }

  const live = st.vpn_connect.config?.value?.rules?.singleProxy;
  const country = st.vpn_connect.country || {};
  const code = (country.country_code || '??').toUpperCase();

  const token = st.falais_access_token?.token;
  const res = await fetch('https://stats.falais.com/api/rest/v2/entrypoints/countries', {
    headers: {
      authorization: 'Bearer ' + token,
      'x-client-app': 'URBAN_VPN_BROWSER_EXTENSION'
    }
  });
  if (!res.ok) {
    console.warn('countries API returned ' + res.status + ' (the bearer token may have expired)');
    return;
  }
  const data = await res.json();

  // The entrypoint shape moves between builds, so find them by their address
  // block rather than by a fixed path, then pick the one we are connected to.
  const endpoints = [];
  (function walk(v) {
    if (!v || typeof v !== 'object') return;
    if (v.address?.ssl?.host) { endpoints.push(v); return; }
    Object.values(v).forEach(walk);
  })(data);

  const endpoint = endpoints.find(e =>
    e.address.primary?.ip === live?.host || e.address.primary?.host === live?.host);
  if (!endpoint) {
    console.warn('No entrypoint matches ' + live?.host + ' (' + endpoints.length + ' seen)');
    return;
  }

  const nodes = st.uv_nodes || {};
  nodes[code] = {
    name: 'UV-' + code + (endpoint.city ? ' ' + endpoint.city : ''),
    host: endpoint.address.ssl.host,
    ip: endpoint.address.ssl.ip,
    username: st.proxy_auth.username,
    password: st.proxy_auth.password || '1',
    harvested: Date.now()
  };
  await set({ uv_nodes: nodes });

  console.log('recorded ' + nodes[code].name + ' from ' + endpoints.length + ' entrypoints');
  console.log(uvRender(nodes));
})();
