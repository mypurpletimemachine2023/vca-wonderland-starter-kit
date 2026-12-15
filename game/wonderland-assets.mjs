import {districtLoad} from './district-queue.mjs';
import { GLTFLoader } from '../vendor/loaders/GLTFLoader.js';

const PATHS = Object.freeze({
  alice: 'alice-patchwork.glb',
  queen: 'queen-of-hearts.glb',
  roadster: 'queen-roadster.glb',
  teaCart: 'teapot-tea-cart.glb',
  hare: 'clockwork-hare.glb',
  castle: 'house-of-cards-castle.glb',
  teaGarden: 'queens-tea-garden.glb',
  mosswoodArch: 'mosswood-arch.glb',
  teaGardenArch: 'queens-tea-garden-arch.glb',
  spadeSentinel: 'spade-sentinel.glb',
  queenFar: 'queen-far.glb',
  dragonCastle: 'gingerbread-dragon-castle.glb',
  kenneyRoadStraight: 'kenneyRoadStraight-embedded.glb',
  kenneyRoadCrossroad: 'kenneyRoadCrossroad-embedded.glb',
  kenneyRoadRoundabout: 'kenneyRoadRoundabout-embedded.glb',
  kenneyRoadBend: 'kenneyRoadBend-embedded.glb',
  kenneyRoadBridge: 'kenneyRoadBridge-embedded.glb',
  kenneyRoadSideExit: 'kenneyRoadSideExit-embedded.glb',
  kenneyRoadSplit: 'kenneyRoadSplit-embedded.glb',
  kenneyRoadSlantHigh: 'kenneyRoadSlantHigh-embedded.glb',
  kenneyRoadHighwaySign: 'kenneyRoadHighwaySign-embedded.glb',
  kenneyRoadBarrier: 'kenneyRoadBarrier-embedded.glb',
  kenneyRoadCone: 'kenneyRoadCone-embedded.glb',
  kenneyRoadStraightBarrier: 'kenneyRoadStraightBarrier-embedded.glb',
  kenneyRoadTrafficLight: 'kenneyRoadTrafficLight-embedded.glb',
  kenneyBuildingA: 'kenneyBuildingA-embedded.glb',
  kenneyBuildingB: 'kenneyBuildingB-embedded.glb',
  kenneyBuildingC: 'kenneyBuildingC-embedded.glb',
  kenneyBuildingD: 'kenneyBuildingD-embedded.glb',
  kenneyBuildingE: 'kenneyBuildingE-embedded.glb',
  kenneyBuildingF: 'kenneyBuildingF-embedded.glb',
  kenneyBuildingLowDetailA: 'kenneyBuildingLowDetailA-embedded.glb',
  kenneyBuildingLowDetailB: 'kenneyBuildingLowDetailB-embedded.glb',
  kenneyBuildingLowDetailC: 'kenneyBuildingLowDetailC-embedded.glb',
  kenneyBuildingLowDetailD: 'kenneyBuildingLowDetailD-embedded.glb',
  kenneyBuildingLowDetailE: 'kenneyBuildingLowDetailE-embedded.glb',
  kenneyBuildingLowDetailF: 'kenneyBuildingLowDetailF-embedded.glb',
  candyCaneFence: 'candy-cane-fence.glb',
  gingerbreadLighthouse: 'gingerbread-candy-lighthouse.glb'
});

const loader = new GLTFLoader();
const cache = new Map();
const compact=new Set(['castle','teaGarden','gingerbreadLighthouse','candyCaneFence','dragonCastle','queenFar','spadeSentinel','teaCart','hare']);
const mobileTextures = matchMedia('(pointer: coarse)').matches;
const MOBILE_KEYS = new Set(['alice','hare','roadster','castle','teaCart','teaGarden','teaGardenArch','spadeSentinel','queenFar','candyCaneFence','gingerbreadLighthouse','dragonCastle']);
export const wonderlandAssetStatus = { loaded: [], errors: [], textureProfile:mobileTextures?'mobile':'desktop', fallbacks:[] };

function parseInline(base64) {
  const raw = atob(base64);
  const bytes = new Uint8Array(raw.length);
  for (let i = 0; i < raw.length; i++) bytes[i] = raw.charCodeAt(i);
  return loader.parseAsync(bytes.buffer, '');
}

export function loadWonderlandAsset(key) {
  if (!PATHS[key]) return Promise.reject(new Error(`Unknown Wonderland asset: ${key}`));
  // These two supplied files are byte-identical. Mounts already clone scenes,
  // so share the parsed geometry/materials instead of decoding the same maps twice.
  const resourceKey=key==='teaGardenArch'?'teaGarden':key;
  if (!cache.has(resourceKey)) {
    const desktop = () => globalThis.__WONDERLAND_INLINE_ASSETS__?.[resourceKey]
      ? parseInline(globalThis.__WONDERLAND_INLINE_ASSETS__[resourceKey])
      : loader.loadAsync(new URL(`./assets/wonderland/mission01/${PATHS[resourceKey]}`, document.baseURI).href);
    const task=districtLoad(resourceKey,()=>{
      if(globalThis.__WONDERLAND_INLINE_ASSETS__?.[resourceKey])return desktop();
      const profile=compact.has(resourceKey)?'alpha12':mobileTextures&&MOBILE_KEYS.has(resourceKey)?'mobile':'';
      if(!profile)return desktop();
      const url=new URL(`./assets/wonderland/mission01/${profile}/${PATHS[resourceKey]}`,document.baseURI);
      return loader.loadAsync(url.href).catch(error=>{
        wonderlandAssetStatus.fallbacks.push({key:resourceKey,message:String(error)});
        return desktop();
      });
    });
    // Keep shared live render resources but release GLTFParser and its
    // binary chunks, buffer views and dependency maps after decoding.
    cache.set(resourceKey, task.then(({scene,animations})=>({scene,animations})).catch(error => {
      wonderlandAssetStatus.errors.push({ key:resourceKey, message: String(error?.message || error) });
      cache.delete(resourceKey);
      throw error;
    }));
  }
  return cache.get(resourceKey).then(gltf=>{if(!wonderlandAssetStatus.loaded.includes(key))wonderlandAssetStatus.loaded.push(key);return gltf;});
}

export const wonderlandAssetFiles = PATHS;
