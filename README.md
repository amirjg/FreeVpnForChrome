# UrbanVPN

Turning the Urban VPN Chrome extension's session into mihomo `http` + TLS nodes,
without a refresher, if the credentials turn out to live long enough.

`FreeVPNForChrome.txt` is the extraction chat this continues. `prompt.md` is the
conversation after it — paste prompts at the bottom of that file.

## What is established

The extension is Urban VPN, white-labelled under the "falais" backend
(`x-client-app: URBAN_VPN_BROWSER_EXTENSION`, API on `stats.falais.com`).

In `chrome.storage.local`:

| key | what it holds |
| --- | --- |
| `falais_access_token` | `{token, expAccessToken}` — Bearer for the API, lives ~1h |
| `evn_access_token`, `evn_client_key`, `evn_user` | account session |
| `proxy_auth` | `{username, password:"1"}` for the proxy |
| `vpn_connect` | `{country, config.rules.singleProxy:{host,port}}` — the live node |
| `vpn_connect_success_count` | how many times it has connected |

Server list: `GET https://stats.falais.com/api/rest/v2/entrypoints/countries`
with `authorization: Bearer <token>`. Each entrypoint carries two faces:

```json
"address": {
  "primary": { "host": "146.70.52.62",          "port": 8081, "ip": "146.70.52.62" },
  "ssl":     { "host": "sp-ru1.urban-vpn.com",  "port": 443,  "ip": "146.70.231.146" }
}
```

plus `signature` and `signatureExpirationTime` (~20 min after a connect).

Findings that shaped this repo:

- **Only the `ssl` face is usable.** The plain `primary` node gets a ping but no
  traffic in mihomo; the `ssl` one works. Verified in Karing.
- **The proxy login is bound to the server it was issued for.** The Russia
  username returns 200 on `sp-ru1` and 407 on `sp-ae1`.
- **The username changes on every connect**, even staying in the same country.
- **The `ssl` endpoint renegotiates TLS 2–3 times**, which killed other vendors'
  nodes in mihomo, but this one survives it.
- Working node shape: `type: http`, `tls: true`, `skip-cert-verify: true`,
  `sni: <ssl host>`, `password: "1"`.

Because the login is per-server and minted per connect, a full country list cannot
come from one credential — it needs one connect per country. That is what
`harvest.js` automates, manually and cheaply.

## The one open question

**How long does a harvested username survive on its own server?**

The `signature` expires in ~20 minutes, but that has never been tested against
`proxy_auth` itself, and the extension demonstrably browses for hours. It decides
everything:

- **Survives for days** → a static config. No refresher, no script, no daemon.
- **Dies in ~20 minutes** → nothing static is possible; the floor is one small
  step per reconnect.

The test procedure is in `prompt.md`.

## Harvesting

1. `chrome://extensions` → Developer mode on → the extension → service worker →
   Console.
2. Connect to a country in the extension.
3. Paste all of `harvest.js`, press Enter. It prints one complete config.
4. Switch country, paste again. Every country is kept in `chrome.storage.local`
   under `uv_nodes` and the printed config grows.
5. Copy the config into Karing (paste / local file) or `config.yaml` on the modem.

`probe.js` is the companion: paste it any time after `harvest.js` and it prints a
ready-to-run curl for every harvested node with the live username already in the
command, plus the login the extension is currently holding — which is what tells
you whether it rotates credentials while connected.

## Files

- `prompt.md` — the conversation; paste prompts at the bottom of it.
- `harvest.js` — records the connected country as a node, prints the config.
- `probe.js` — prints the curl for each harvested node, username inline.
- `config.example.yaml` — the shape of what `harvest.js` prints.
- `FreeVPNForChrome.txt` — the original extraction chat.

## Not done yet

- Harvest more than one country, so there is a fallback when one server dies.
- Decide whether the modem gets a static `config.yaml` (once the longevity
  question is answered) or keeps pointing at the extension's own output.
- Nothing here refreshes anything. That is deliberate, and stays true unless the
  longevity test says otherwise.
