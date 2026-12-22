# UrbanVPN — working file

This file is the conversation. Paste your prompt at the very bottom, under the
last marker, and save it. I read it there, answer under it, and leave a fresh
marker for the next one. Everything above the marker is history and can be
deleted whenever it gets long.

---

## status

Continues the Claude Code chat in `FreeVPNForChrome.txt` (Urban VPN Chrome
extension → mihomo nodes, on a line where only http+TLS gets through).

Settled:

- the extension is Urban VPN behind the `falais` backend; API on `stats.falais.com`
- every entrypoint has a plain `primary` (port 8081, dead in mihomo) and an `ssl`
  twin (port 443, works): `type: http`, `tls: true`, `skip-cert-verify: true`,
  `sni: <ssl host>`, password `"1"`
- the proxy login is minted per connect and bound to one server: the Russia login
  answered 200 on `sp-ru1` and 407 on `sp-ae1`
- `signatureExpirationTime` and the bearer token both land ~20 and ~35 minutes
  after a connect, yet the extension keeps browsing for hours

Open, and it decides the whole design: **how long does a harvested login survive
on its own server?** Days → a static `config.yaml`, no refresher, done. ~20 min →
nothing static is possible and a small step per reconnect is the floor.

---

## 1 · you

> Let's pick up where we left. Testing user/pass on other nodes right?

## 1 · answer

Not on other nodes — on its own node, hours apart. The cross-server question is
already answered by the 200/407 pair above, and the per-entrypoint `signature` is
the mechanism behind it. The test that decides whether this project needs any
automation at all is the same login against the server it was minted for, read
again later.

The order that wastes the least of your time:

1. **Start the clock.** Connect, paste `harvest.js` into the service worker
   console, then `probe.js`. The probe prints the exact curl for that node with
   the real username already in it, and the login the extension holds right now.
   Run it once: `200` plus `ip=`/`loc=` means the node is good and the clock is
   running.
2. **Harvest a second country** — proves the recipe isn't Russia-only and gives a
   fallback for when a server dies.
3. **+30 minutes:** same probe line. If it 407s, check whether `probe.js` now shows
   a *different* live login. Different means the extension rotates silently and
   static nodes are impossible; unchanged means time killed it, which would also
   break the extension, so something else is wrong.
4. **+24 hours:** same curl, same node. `200` on day two means you paste one config
   into Karing and never think about this again. `407` means we design the
   reconnect step instead.

Run it from a machine that isn't behind another VPN, or the result means nothing —
two of your earlier nodes passed that way and then failed clean.

---

## 2 · you

> There is no prompt.md in FreeVpnForChrome github repo

## 2 · answer

Right — I had written it into the new local project, which never left the phone.
It is in that repo now, at the root, and this file is it. I also moved the two
snippets in beside it, so the whole thing is reachable from the PC:

- `prompt.md` — this file
- `harvest.js` — paste into the extension's service worker console
- `probe.js` — paste after it; prints curls with the username filled in
- `config.example.yaml` — the shape of what `harvest.js` prints
- `README.md` — the mechanism, for when this file is too long to reread

One thing to decide, since this repo is public: `harvest.js` prints the working
config inside Chrome, so the usernames never have to touch GitHub — copy the
printed YAML straight from the console into Karing or the modem's `config.yaml`.
For the test above, all I need back is the http code at each point, not the
credentials. If you would rather paste freely, make the repo private; I would.

Nothing in the snippets has been executed — Chrome isn't reachable from the
phone — so their first run is yours. If `harvest.js` says it can't match an
entrypoint, the countries API no longer lists the server you are on; reconnect
and paste again.

---

## ▶ paste your next prompt under this line
