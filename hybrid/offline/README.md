# Offline town maps

The initial walking area surrounds Nakazakicho Station, Osaka,
135.499–135.511° E and 34.703–34.712° N. The three seed restaurants have
illustrative pins and explicitly fictional addresses. Other published shops
without coordinates can still appear in the local directory by area.

## Build and verify

Use Node 24 and run `npm run build:finder`, then `npm run dev:hybrid`.
Choose **Download Nakazakicho** over Wi-Fi or mobile data, review the size, then select **Start download**. After saving, reopen the usual
town homepage. It opens the live guide when reachable and the saved guide at the same
URL when offline. If the server takes more than five seconds to respond, the homepage
also opens the saved guide. To use the saved guide while connected, select
**Open saved town** or visit `/saved/nakazaki/` directly. Its
header, navigation, hero artwork, shop cards and map come from local storage.
**← Back to town guide** opens the online homepage in the same tab. If the connection
fails, the visitor stays on the saved page.
First-party page artwork is included. Storefront photos and remote images are
excluded. Browsers require HTTPS or localhost for the service worker.
If a previously installed worker still replaces the homepage, visit `/?online=1`
once while connected to restore the online default without deleting the pack.
Only explicit actions check for a new manifest or open an online page. Map browsing and filtering run without AI.
Shop schedules and the snapshot timestamp are displayed in Asia/Tokyo.

### Check whether a saved copy is current

Select **Check for updates** while connected. The guide fetches the manifest and compares
its version with the copy on the device. **Your saved guide is up to date.** means the
versions match. **An update is available.** appears with the download size when they
differ. Selecting **Start download** then downloads and verifies the replacement
before switching to it. If the manifest cannot be reached, the guide reports the
connection problem and the saved copy remains usable.

An older Japanese copy keeps its original interface until it is updated. Use
**更新を確認** in that copy or **Check for updates** on the online homepage, then
confirm the download to get the English viewer.

`node --test tests/town-pack.test.mjs` checks public projection and time rules.
After `npm run build:finder`, start the hybrid server with
`PORT=8088 APP_ORIGIN=http://localhost:8088 npm run dev:hybrid` (not `npm start`,
which does not serve the storefront the reservation link opens). Then
`node tests/town-offline-browser-check.mjs` uses a disposable Chromium profile. Set `FINDER_URL` or `CHROMIUM_PATH`
to override the local server or browser. It restarts the browser offline,
checks rendered map pixels and pins, audits connected navigation and tests
install/update failure, deletion and eviction. iPhone Safari and Android
Chrome require separate physical-device testing.

## Publish a walking area

On the hybrid deployment, open `/judge/admin/` and sign in with the allowlisted operator Google account. After upgrading from a version without town management, sign out and back in once. The shared judge login cannot publish towns. The standalone Node guide (`npm start`) and its operator server (`npm run admin`) use the same catalog in the project root. For a standalone server with a custom shop registry, rebuild the pack with `node scripts/build-town-pack.mjs` after building the browser assets. The submission’s `build:finder` command reseeds the project’s demo shop registry.

1. Prepare a local, 256 px raster PMTiles v3 file with street and place labels from redistributable OpenStreetMap data. Use the renderer below with the new extract, a new output file, and the town name as its fourth argument. It reads the bounds from the XML.
2. Under **Town guides**, choose **Add a new town**. Enter a name and a permanent URL ID, upload the map and select shops from the public directory. Register any missing shops first. Their optional latitude and longitude enable pins inside the map bounds. Shops without a pin stay searchable.
3. Select **Publish town guide** and follow **Open public guide**. Visitors can bookmark `/?town=<id>` or download the guide and open `/saved/<id>/`. Repeat for another town. Editing a town can reuse its current map. The pack includes only the currently published shops in its selection and must fit within 10 MB. All supported towns use Japan time.
4. Back up `admin/offline-towns/` in the server data volume along with the public shop registry. It contains the town definitions and uploaded maps. The running Node server reads new publications immediately. A standalone static file export includes only the built-in walking area.

After a finder build, `node tests/town-areas-browser-check.mjs` exercises publication, independent downloads, offline navigation, an update, and deletion with a disposable catalog. Set `CHROMIUM_PATH` to use an installed Chromium.

## Rebuild the map when its geography changes

The checked-in PMTiles contains self-rendered raster tiles (z14–18, 256 px).
The XML extract used for the initial archive has SHA-256
`bcfc214db84eaaa823b40e569a8fa5c6237b2214de591b77a7be196888bd743d`.
Street geometry, Japanese place-name glyphs and station labels are in the
tiles. The MapLibre style, controls and shop-pin layer are bundled locally.
The viewer reads ranges of a complete cached File. It has no hosted tile URL.
The first build reads only the checked-in archive; it does not call a map API.

To replace the archive, use Python 3, Pillow, pmtiles 3.4.1 and Noto Sans CJK
JP. Download the bounded OSM XML **data** once, then render it locally:

```sh
curl -fL -A 'Gemihub-Hybrid/offline-town' \
  'https://api.openstreetmap.org/api/0.6/map?bbox=135.499,34.703,135.511,34.712' \
  -o /tmp/nakazaki-map.osm
python3 scripts/render-town-map.py /tmp/nakazaki-map.osm offline/nakazaki.pmtiles \
  /usr/share/fonts/opentype/noto/NotoSansCJK-Regular.ttc
npm run build:finder
```

The basemap is derived from [OpenStreetMap](https://www.openstreetmap.org/copyright)
under [ODbL 1.0](https://opendatacommons.org/licenses/odbl/1-0/).
The saved pack includes map attribution and software notices. The download
dialog reports the sum of all required file bodies, excluding HTTP framing,
the manifest, and browser service-worker registration. The live town server
builds its shop file from the public directory and the existing public facts
reader. Static hosting serves the snapshot from the most recent finder build.

## Mobile acceptance on a physical phone

On iPhone Safari and Android Chrome, open the HTTPS town guide over Wi-Fi,
check the size, and save without preparing the AI model. Bookmark the town
homepage, close the browser, turn on airplane mode (including Wi-Fi off) and open
that bookmark. Inspect a place label, tap a pin, search for a category, and
open the published hours and check the snapshot timestamp. Restore connectivity,
inspect the device's network log while repeating the same actions, then
select a live shop link. Delete the pack and repeat the download.

### Desktop verification, 2026-11-30

Windows Chrome 158 and Linux Chromium 149, driven by Playwright against the
local Hybrid server, reopened the installed guide after a full browser restart
with browser networking disabled. Raster labels, base geometry and shop pins
were checked from the rendered map, and a pin opened its shop. With networking
enabled, the document, stylesheet and script came from the service worker;
navigation, zoom, pin selection and filtering produced zero network requests
in the audit. Each run writes its browser version, operations and response
sources to `test-results/offline-town-network-<platform>.json`.

Corrupt responses, the cellular connection hint, quota failure, interrupted
updates and a withdrawn shop were injected test cases. Physical mobile
airplane-mode and Wi-Fi tests remain outstanding.

### Saved shop questions

The online town chat also reads the active snapshot for standalone saved shop
questions when Nano is ready. It labels those answers with the snapshot time.
Bookings, live information and requests outside the pack use the online guide’s
usual routing. The offline viewer never calls a cloud model.

With Gemini Nano prepared in desktop Chrome on a supported computer, open the saved
town and ask “Which shops are open on Sunday at 5 pm?” The first question initializes Firebase AI Logic in a document with
`connect-src 'none'`. Each question uses `ONLY_ON_DEVICE` and checks the SDK
response's actual inference source. The directory comes from this saved
version. Nano reads categories, dates and times from the question. Code evaluates weekly
hours, date exceptions and unknown schedules in Japan time. Single-shop descriptions use only the selected shop's saved facts.
Questions are standalone; on failure the ordinary directory stays available.

Run `node tests/town-saved-nano-browser-check.mjs` for injected readiness,
device failure, offline success and zero-network assertions using the actual
Firebase SDK. To exercise the physical model, set `NANO_TEST_PROFILE` to a
prepared **disposable** desktop Chrome profile and run the same script with
`--real`. This test restarts Chrome offline and writes separate real-device
evidence to `test-results/saved-nano-real-device.json`.

On 2026-11-30 JST, Windows Chrome 158.0.8127.37 with the prepared Nano v3
model answered an address question in the online town chat with the saved shop's address,
snapshot timestamp and verified on-device source. The same profile reopened the
saved town with browser networking disabled. The Firebase
SDK reported on-device inference. Robata Akari's published hours were
17:00–23:30, the Japanese reply about Trattoria Sole mentioned its wood-fired
pizza and handmade pasta, and the Sunday 17:00 search returned only Robata
Akari for December 6. A standalone question asking for an Italian restaurant
open on Sunday at 19:00 returned only Trattoria Sole. The saved-page network audit recorded zero requests to
the network during those questions. In a separate mocked run, inference
failure and all three non-ready states left the local search usable online
without contacting a service.
