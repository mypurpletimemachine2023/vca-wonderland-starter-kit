# Wonderland Workshop

**VCA Game Engine · Creator 0.2 • Wonderland Hustle 1.3.1**

Build a road through a snowy market. Take a courier job or smash the striped walls on the way to the heart arch. Change the same street in a browser editor, press Play and inspect the result.

[Play Wonderland Hustle](https://vibecodearcade.com/wonderland) · [Try Creator](https://vibecodearcade.com/games/wonderland/starter/creator/index.html) · [Read the 19-page field guide](docs/Field-Guide.pdf) · [See eight system cards](docs/showcase)

![Bell Gate in Creator](docs/showcase/01-creator.png)

## Run locally

Use Node 20 or newer, npm and a browser with WebGL 2. The runtime uses the vendored Three.js distribution. No accounts, build service, model provider or API keys are needed.

```sh
git clone https://github.com/mypurpletimemachine2023/vca-wonderland-starter-kit.git
cd vca-wonderland-starter-kit
npm ci
npm run dev
```

Open [your local workshop](http://127.0.0.1:4173/). Stop the server with Ctrl+C. Run `npm test`, then `npm run build` and `npm run preview` for the packaged version. A static host can serve the contents of `dist/` at a subpath. Use HTTPS and serve .mjs as JavaScript. Use a fresh build directory for release. Do not open the HTML with a file URL.

## First experiment

1. Open Creator. Select **Peppermint wall** in Scene. Change the tint and toggle Breakable in the inspector. Play to compare both settings.
2. Press E beside Pip. Choose 1 for delivery or 2 to clear three walls. Press E to enter the car. W accelerates. S brakes or reverses. A and D steer. Hold Shift in a turn for a slide.
3. In the delivery job, collect three notes and head for the arch. Avoiding walls protects your bonus. In the other job, break three walls before the arch. Try F on foot next to a striped wall. R restarts the sample.
4. Stop restores the document. Undo or redo to compare. Save stores the project in this browser. Export a JSON file before switching machines. Reimport your own GLBs in Assets on the destination device before importing the project.

Use the touch buttons on the sample or open Scene and Inspect in the tablet editor. Desktop is recommended for precise edits. In the standalone sample, Comic turns the screen shader on and off. Wonderland's commercial controls differ. In that game C drifts, Shift boosts and Space toggles hover.

## Find the code

| Change | Start here |
|---|---|
| Dialogue, quest choices, scoring, fragment pool | [sample/sample.mjs](sample/sample.mjs) |
| Roads, character and vehicle shapes | [sample/village.mjs](sample/village.mjs) |
| Walk, steering, drift and collisions | [sample/drive.mjs](sample/drive.mjs), [controller](game/player-controller.mjs), [handling](game/handling.mjs) |
| Gizmos, play isolation and document history | [creator/editor.mjs](creator/editor.mjs), [scene](creator/scene.mjs), [project format](docs/PROJECT.md) |
| Import and inspect a self-contained model | [creator/local.mjs](creator/local.mjs), [test GLB](sample/example.glb) |
| Staged breakage and pursuit | [game/structures.mjs](game/structures.mjs), [police](game/cheshire-police.mjs), [tests](tests/district.test.mjs) |
| Full campaign logic | [dialogue](game/ult-dialogue.mjs), [kingdom](game/ult-kingdom.mjs), [Tea Tax](game/tax.mjs) |
| Comic rendering | [game/comic-filter.mjs](game/comic-filter.mjs) |

**What runs in this clone.** Bell Gate is the playable replacement scene. Creator and Play sample use the same scene factory. The game directory also includes the cleared Wonderland campaign source for study. The full-city entry module expects the [campaign shell](game/campaign.html.txt) and commercial assets. Its asset paths document the production layout. There is no automatic fetch of commercial content when playing the kit. A complete commercial-game rebuild requires separately supplied art, sound, motion clips and model partitions. See [asset rights](ASSET_LICENSES.md).

## Browser checks

The Node tests run with no browser dependencies. Optional browser harnesses use Playwright and Chrome installed separately. Run the dev server first. For example in PowerShell with Chrome available:

```powershell
npm install --no-save --package-lock=false playwright
$env:BROWSER_CHANNEL = 'chrome'
$env:BASE_URL = 'http://127.0.0.1:4173/'
$env:EVIDENCE_DIR = '../qa-captures'
node tests/sample-browser.cjs $env:BASE_URL $env:EVIDENCE_DIR
node tests/creator-browser.cjs
$env:TOUCH = '1'
node tests/creator-browser.cjs
```

Use a disposable browser profile for these tests. The sample harness uses virtual time. Touch emulation does not certify an iPad. Imported projects are data only. Save a copy before clearing browser storage. A lost graphics context requires a viewport reload.

## Reuse

[MIT](LICENSE) covers the cleared VCA code and documentation. [Third-party notices](THIRD_PARTY_NOTICES.md) and [asset terms](ASSET_LICENSES.md) travel with distributions. Build your own identity and check the rights of new files before shipping.
