import * as T from 'three';

const FILES = Object.freeze({
  regalSigns: Object.freeze({ file: 'regal-sign-frames.png', mime: 'image/png' }),
  regalPorcelain: Object.freeze({ file: 'regal-porcelain.jpg', mime: 'image/jpeg' }),
  regalPaving: Object.freeze({ file: 'regal-paving.jpg', mime: 'image/jpeg' }),
  cardFacade: Object.freeze({ file: 'card-facade.jpg', mime: 'image/jpeg' }),
  moonlitGround: Object.freeze({ file: 'moonlit-paper-ground.jpg', mime: 'image/jpeg' }),
  midnightRoad: Object.freeze({ file: 'midnight-porcelain-road.jpg', mime: 'image/jpeg' }),
  teaMarket: Object.freeze({ file: 'teaparty-celadon-tile.jpg', mime: 'image/jpeg' }),
  starSky: Object.freeze({ file: 'star-sky-equirectangular.jpg', mime: 'image/jpeg' }),
  nightComposite: Object.freeze({ file: 'wonderland-night-composite.jpg', mime: 'image/jpeg' }),
  paintedRavine: Object.freeze({ file: '01-painted-ravine.png', mime: 'image/png' }),
  waterfallBridges: Object.freeze({ file: '02-waterfall-and-bridges.png', mime: 'image/png' }),
  branchesBellflowers: Object.freeze({ file: '03-branches-and-bellflowers.png', mime: 'image/png' }),
  cheshireSmile: Object.freeze({ file: 'cheshire-smile-atlas.png', mime: 'image/png' }),
  cheshireBridgeAmbush: Object.freeze({ file: 'cheshire-bridge-ambush.jpg', mime: 'image/jpeg' }),
  cheshireBridgePursuit: Object.freeze({ file: 'cheshire-bridge-pursuit.jpg', mime: 'image/jpeg' }),
  cheshireOfficer: Object.freeze({ file: 'cheshire-officer-atlas.png', mime: 'image/png' }),
  cheshireCruiser: Object.freeze({ file: 'cheshire-cruiser-atlas.png', mime: 'image/png' })
});

const loader = new T.TextureLoader();
const cache = new Map();
export const wonderlandTextureStatus = { loaded: [], errors: [] };

export function loadWonderlandTexture(key) {
  const entry = FILES[key];
  if (!entry) return Promise.reject(new Error(`Unknown Wonderland texture: ${key}`));
  if (!cache.has(key)) {
    const source = globalThis.__WONDERLAND_INLINE_TEXTURES__?.[key]
      ? `data:${entry.mime};base64,${globalThis.__WONDERLAND_INLINE_TEXTURES__[key]}`
      : new URL(`./assets/wonderland/textures/${entry.file}`, document.baseURI).href;
    cache.set(key, loader.loadAsync(source).then(texture => {
      texture.colorSpace = T.SRGBColorSpace;
      texture.generateMipmaps = true;
      texture.minFilter = T.LinearMipmapLinearFilter;
      texture.magFilter = T.LinearFilter;
      wonderlandTextureStatus.loaded.push(key);
      return texture;
    }).catch(error => {
      wonderlandTextureStatus.errors.push({ key, message: String(error?.message || error) });
      cache.delete(key);
      throw error;
    }));
  }
  return cache.get(key);
}

export const wonderlandTextureFiles = FILES;
