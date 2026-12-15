# Wonderland Hustle • Build Your First Wonderland

[Play Wonderland](https://vibecodearcade.com/wonderland) · [Edit the city in Creator 0.2](https://vibecodearcade.com/games/wonderland/creator/index.html) · [19-page Meshy field guide](docs/Field-Guide.pdf) · [Generation references and original models](source-art/manifest.json)

![The Meshy roadster entering Chaos Lane](docs/city.jpg)

**Alpha 1.3.3** includes the full drivable city, the Queen’s Tea Tax campaign, the woodland approach, the Meshy hovercar and Creator. In Chaos Lane, smash the peppermint fence, stall and Graham Cracker Jail gate to escape. Destruction is authored. Roads, quest actors and many buildings stay intact.

## Run locally

Use Node 20+, npm and a WebGL 2 browser. Allow about 1 GB for the checkout and Git history. The original art stays out of the runtime build.

```sh
git clone --depth 1 https://github.com/mypurpletimemachine2023/vca-wonderland-starter-kit.git
cd vca-wonderland-starter-kit
npm ci
npm run dev
```

Open [the city editor](http://127.0.0.1:4173/city/creator/index.html) or [play the story](http://127.0.0.1:4173/city/index.html). Run `npm test`, `npm run build` and `npm run preview` to check the static distribution. Serve dist over HTTPS with .mjs as JavaScript.

## First edit

1. Open Scene and select the Tea Cart or tap Keep in the location bar. Focus with F. On touch, drag to orbit, pinch to zoom and pan with two fingers.
2. Open Inspect and change Lighting. Undo and redo, then Save to keep the local project. Test changes on a copy before moving landmarks. Quest pins and batched collision geometry may retain authored locations.
3. Press Drive. Steer with WASD or the joystick, drift with C, boost with Shift and toggle hover with Space. Drive straight through the three barricades. Stop returns to the edit document. Story begins separately in the woods.
4. Bring self-contained GLBs into Assets. Models stay in this browser. Project JSON does not embed the binaries.

## Find the systems

| System | Source |
|---|---|
| Full game and creator view | [Game](city/wonderland-mission01-game.mjs), [Creator version](city/city-editor.mjs), [scene bindings](city/creator/adapter.mjs) |
| Driving and Alice | [Handling](city/handling.mjs), [controller](city/player-controller.mjs), [animation differences](city/README.md) |
| Story | [Dialogue](city/ult-dialogue.mjs), [Tea Tax](city/tax.mjs) |
| Damage and escape | [Damage](city/ult-damage.mjs), [structures](city/structures.mjs), [patrol](city/cheshire-police.mjs) |
| Meshy workflow | [Runtime models](city/assets/wonderland/mission01), [sources](source-art), [illustrations](docs/showcase) |

The city and editor use separate entry modules. Mirror gameplay changes in both when modifying them. The earlier Bell Gate tutorial remains at /sample/ and /creator/ locally. Its reference modules in game/ and tests are separate from city/.

## Permissions

The [MIT license](LICENSE) covers VCA code. Read the [asset register](ASSET_LICENSES.md) and [third-party notices](THIRD_PARTY_NOTICES.md) before sharing art or publishing a remix.
