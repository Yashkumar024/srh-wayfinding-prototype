# Campus Berlin Wayfinding

A wayfinding prototype for the SRH University Berlin entrance. A portrait touchscreen kiosk stands outside the main entrance. A student picks one of four destinations, scans the QR code with their phone camera, and follows step-by-step walking directions in their phone's web browser.

> **Student design prototype.** All four routes (**The Cube**, **Library**, **Event Space**, **Service Hub**) are real, walked routes with a photo for every step. The Service Hub route and photos were shared by classmates in the course group chat. Maps are schematic and times are estimates. This is not an official SRH service.

**Live (with study data):** https://srh-wayfinding-prototype.netlify.app/ · mirror without data collection: https://yashkumar024.github.io/srh-wayfinding-prototype/

| Page | What it is |
|---|---|
| [`kiosk.html`](https://yashkumar024.github.io/srh-wayfinding-prototype/kiosk.html) | Full-screen 9:16 kiosk app. Four destination buttons in the seated-reach zone, EN/DE, help, and a **real QR code** for each destination. Resets to the welcome screen after 60 seconds without a touch. |
| [`route.html`](https://yashkumar024.github.io/srh-wayfinding-prototype/route.html) | Phone route opened by the QR code (`route.html#cube`, `#lib`, `#event`, `#service`). Route overview, one step at a time with a progress bar, then arrival. Routes that use stairs (Event Space, Service Hub) first ask whether you need a **step-free route** with the lift (`#event/lift`) or are fine with stairs (`#event/stairs`). The browser Back button works. |
| [`index.html`](https://yashkumar024.github.io/srh-wayfinding-prototype/) | Design review page: user flow, low-fi wireframes, hi-fi screens, click-through, and accessibility notes. |

## Try it

1. Open the kiosk page on a laptop or tablet.
2. Tap a destination.
3. Scan the QR code with your phone camera. The route opens in your phone's browser.

There is no GPS, camera access, backend or route calculation. The student moves forward through the steps with **Next step**.

## Run locally

```bash
python3 -m http.server 4321
```

Then open http://localhost:4321. The QR codes always point to the live site, because a phone can't reach `localhost` on your computer.

## Files

| File | Purpose |
|---|---|
| `routes.js` | **All route content**: destinations, steps, times, distances, map paths, step-free (lift) alternatives, and the floors not used by the university (`NOT_SRH_FLOORS`, shown greyed out). Walked photo routes; edit here when the building changes. |
| `qr-codes.js` | Real QR codes for the four route URLs (generated, don't edit by hand) |
| `screens.js` | Shared screen renderers used by all three pages |
| `kiosk.js`, `route.js`, `app.js` | Page logic for the kiosk, the phone route and the review page |
| `styles.css` | Visual tokens (orange `#F26A21`, charcoal, warm white, stone) and layouts |
| `photos/` | Your own step photos (optional). See [`photos/README.md`](photos/README.md) for naming and how to link them. |
| `tools/make-qr.swift` | Regenerates `qr-codes.js` on macOS using the built-in CoreImage QR encoder |

If the site moves to another address, regenerate the QR codes:

```bash
swift tools/make-qr.swift https://NEW-ADDRESS/route.html > qr-codes.js
```

## Before real use

- Add photos of the stairs so the Event Space and Library can offer a stairs option too.
- Check the kiosk mounting height and reachable touch area on site with wheelchair users. The seated-reach zone in this design is a design intent, not a measured specification.
- Confirm the Reception location and contact details for the Help screen.

## Study data (Netlify)

The Netlify site records anonymous usage for the study. Nothing is collected on the GitHub Pages mirror (it keeps a copy only in that browser).

- **Session id:** each kiosk visit gets an id (`k-…`). The kiosk QR code carries it to the phone (`route.html?sid=…&t0=…&lang=…#dest`), so the kiosk and the phone share one session.
- **Recorded:** every tap with its position (for the heat map) and the button tapped, every screen and route step, the language, the UTC time in milliseconds (`t_utc`) and the time elapsed since the session began (`elapsed_ms`).
- **Not recorded:** names, IP addresses or device identifiers.
- **Database:** Netlify Blobs via the function `netlify/functions/events.mjs` (`POST`/`GET /api/events`).
- **Dashboard:** [`analytics.html`](https://srh-wayfinding-prototype.netlify.app/analytics.html): one page with the headline numbers, the kiosk → phone → arrival funnel, navigation metrics (arrival success, navigation time, steps completed, going back, missed taps), a by-destination table, median time per step, activity per day, a tap heat map (heat or dots) over the real screens, buttons tapped, every session with its event log, and Events/Sessions CSV and JSON export. Filter by 24 h, 7 days, 30 days or all time.

Deploy: `npx netlify-cli deploy --prod --dir . --functions netlify/functions --no-build`
