# Offline town maps

The initial walking area surrounds Nakazakicho Station, Osaka,
135.499–135.511° E and 34.703–34.712° N. The three seed restaurants have
illustrative pins and explicitly fictional addresses. Other published shops
without coordinates can still appear in the local directory by area.

## Build and verify

From the repository root on Node 24 or later run `npm ci`, `npm run build:all`, then `npm run dev:town`. Open [the town guide](http://localhost:8090/). Choose **中崎町をダウンロード**, review the size, then select **ダウンロードを開始**. When connected, choose **保存した街を開く** to see the saved version. Select **更新を確認** to refresh it. The live homepage also opens the saved guide when the server is unreachable.

A saved copy contains public shop information and map tiles. It excludes credentials, chat history, customer information and bookings. Reservations require an internet connection. The service worker requires HTTPS or localhost.

From the repository root run `npm run test:offline -w town` and `npm run test:saved-device -w town`. Set `FINDER_URL` or `CHROMIUM_PATH` to override the local server or browser. These checks use a disposable Chromium profile and a simulated device model.

## Publish a walking area

Open [the operator console](http://127.0.0.1:8091/) and sign in with an allowlisted operator Google account. The guide and the operator console share a single catalog. Use **街案内の管理** to publish walking areas. The demo login cannot publish towns.

1. Prepare a local, 256 px raster PMTiles v3 file with street and place labels from redistributable OpenStreetMap data. Use the renderer below with the new extract, a new output file, and the town name as its fourth argument. It reads the bounds from the XML.
2. Under **Town guides**, choose **Add a new town**. Enter a name and a permanent URL ID, upload the map and select shops from the public directory. Register any missing shops first. Their optional latitude and longitude enable pins inside the map bounds. Shops without a pin stay searchable.
3. Select **Publish town guide** and follow **Open public guide**. Visitors can bookmark `/?town=<id>` or download the guide and open `/saved/<id>/`. Repeat for another town. Editing a town can reuse its current map. The pack includes only the currently published shops in its selection and must fit within 10 MB. All supported towns use Japan time.
4. Back up `admin/offline-towns/` in the server data volume along with the public shop registry. It contains the town definitions and uploaded maps. The running Node server reads new publications immediately. A standalone static file export includes only the built-in walking area.

From the repository root, `npm run test:areas -w town` exercises publication, independent downloads, offline navigation, an update, and deletion with a disposable catalog. Set `CHROMIUM_PATH` to use an installed Chromium.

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
