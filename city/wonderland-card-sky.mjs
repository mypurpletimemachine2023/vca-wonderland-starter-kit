const SPRITE_FILES = Object.freeze({
  'heart-idle': 'individual/heart-idle.png',
  'heart-stride': 'individual/heart-stride.png',
  'heart-profile': 'individual/heart-profile.png',
  'spade-idle': 'individual/spade-idle.png',
  'spade-stride': 'individual/spade-stride.png',
  'spade-profile': 'individual/spade-profile.png',
  'diamond-idle': 'individual/diamond-idle.png',
  'diamond-stride': 'individual/diamond-stride.png',
  'diamond-profile': 'individual/diamond-profile.png',
  'club-idle': 'individual/club-idle.png',
  'club-stride': 'individual/club-stride.png',
  'club-profile': 'individual/club-profile.png',
  'eye-open': 'individual/eye-open.png',
  'eye-half': 'individual/eye-half.png',
  'eye-shut': 'individual/eye-shut.png',
  'watcher-cloud': 'individual/watcher-cloud.png',
  'cheshire-grin': 'individual/cheshire-grin.png',
  'pocket-watch': 'individual/pocket-watch.png',
  'queen-of-hearts': 'Queen-of-Hearts.png'
});

const CARD_ACTORS = Object.freeze([
  Object.freeze({
    id: 'hearts-crossing', suit: 'heart', height: 2.7, pivotY: 0.02072538860103627,
    a: Object.freeze({ x: 44, z: -30.5 }), b: Object.freeze({ x: 44.6, z: -30 }),
    phase: 0.7, colliderRadius: 0.48
  }),
  Object.freeze({
    id: 'spades-jail', suit: 'spade', height: 2.9, pivotY: 0.02072538860103627,
    a: Object.freeze({ x: 43, z: -27 }), b: Object.freeze({ x: 43.6, z: -26.5 }),
    phase: 4.1, colliderRadius: 0.48
  }),
  Object.freeze({
    id: 'diamonds-tea-market', suit: 'diamond', height: 2.65, pivotY: 0.02072538860103627,
    a: Object.freeze({ x: -43, z: -15 }), b: Object.freeze({ x: -42.2, z: -14.6 }),
    phase: 2.5, colliderRadius: 0.48
  }),
  Object.freeze({
    id: 'clubs-croquet-verge', suit: 'club', height: 2.8, pivotY: 0.02072538860103627,
    a: Object.freeze({ x: 46, z: 14 }), b: Object.freeze({ x: 46.8, z: 14.7 }),
    phase: 6.2, colliderRadius: 0.48
  })
]);

export const CARD_SKY_TUNING = Object.freeze({
  eye: Object.freeze({ x: 20, y: 29, z: -35, width: 13.2, height: 12.65, blinkPeriod: 8.8, blinkOffset: 2.4, crossfade: 0.105 }),
  watcher: Object.freeze({ x: -9, y: 34, z: 39, width: 18.5, height: 17.7 }),
  grin: Object.freeze({ x: -53, y: 16, z: 5, width: 10.5, height: 10.05 }),
  watch: Object.freeze({ x: -43, y: 17, z: -23, width: 6.8, height: 6.5 }),
  // Keep the full Queen silhouette close enough to read from the boulevard.
  queen: Object.freeze({ x: -54, y: 0, z: 54, height: 24, pivotY: 0 })
});

export function eyeBlinkFrameAt(seconds, offset = CARD_SKY_TUNING.eye.blinkOffset) {
  const period = CARD_SKY_TUNING.eye.blinkPeriod;
  const phase = ((seconds + offset) % period + period) % period;
  if (phase < 6.6 || phase >= 7.11) return 'eye-open';
  if (phase < 6.77 || phase >= 6.94) return 'eye-half';
  return 'eye-shut';
}

export function isQueenRevealApproach(started, driving, vehicle) {
  return started && driving
    && vehicle.x > -50 && vehicle.x < 50
    && vehicle.z > -47 && vehicle.z < -23;
}

function clamp01(value) { return Math.max(0, Math.min(1, value)); }
function smoothstep(value) { const t = clamp01(value); return t * t * (3 - 2 * t); }

export function createCardSkyWorld({ THREE, scene, camera, renderer, focused = false, sampleGroundY = () => 0, isBlocked = () => false,contactShadow=()=>{} }) {
  const status = { loaded: [], errors: [] };
  const loader = new THREE.TextureLoader();
  const textures = Object.create(null);
  const cache = new Map();
  const cardActors = [];
  const gateGuards = [];
  const skyActors = Object.create(null);
  const scratchScreen = new THREE.Vector3();
  let eyeCurrent = 'eye-open';
  let eyeTransition = null;
  let queenTriggeredAt = null;
  let grinUntil = 0;
  let grinArmed = true;

  function loadTexture(key) {
    if (!SPRITE_FILES[key]) return Promise.reject(new Error(`Unknown card/sky sprite ${key}`));
    if (!cache.has(key)) {
      const inline = globalThis.__WONDERLAND_INLINE_CARD_SKY__?.[key];
      const url = inline
        ? `data:image/png;base64,${inline}`
        : new URL(`./assets/wonderland/card-and-sky/${SPRITE_FILES[key].replace(/\.png$/,'.webp')}`, document.baseURI).href;
      cache.set(key, loader.loadAsync(url).then(texture => {
        texture.colorSpace = THREE.SRGBColorSpace;
        texture.wrapS = THREE.ClampToEdgeWrapping;
        texture.wrapT = THREE.ClampToEdgeWrapping;
        texture.magFilter = THREE.LinearFilter;
        texture.minFilter = THREE.LinearMipmapLinearFilter;
        texture.generateMipmaps = true;
        texture.anisotropy = Math.min(4, renderer.capabilities.getMaxAnisotropy());
        status.loaded.push(key);
        return texture;
      }).catch(error => {
        status.errors.push({ key, message: String(error?.message || error) });
        cache.delete(key);
        return null;
      }));
    }
    return cache.get(key);
  }

  function alphaMaterial(map, alphaTest = 0.018, fog = true) {
    return new THREE.MeshBasicMaterial({
      map, color: '#ffffff', transparent: true, opacity: 1, alphaTest,
      side: THREE.DoubleSide, depthTest: true, depthWrite: false, toneMapped: false, fog
    });
  }

  function billboard(name, key, width, height, position, pivotY = 0.5, alphaTest = 0.018, fog = true) {
    const map = textures[key];
    if (!map) return null;
    const mesh = new THREE.Mesh(new THREE.PlaneGeometry(width, height), alphaMaterial(map, alphaTest, fog));
    mesh.name = name;
    mesh.position.set(position.x, position.y + height * (0.5 - pivotY), position.z);
    mesh.userData.spriteKey = key;
    mesh.renderOrder = 2;
    scene.add(mesh);
    return mesh;
  }

  function createActors() {
    for (const definition of CARD_ACTORS) {
      const keys = [`${definition.suit}-idle`, `${definition.suit}-stride`, `${definition.suit}-profile`];
      if (!keys.every(key => textures[key])) continue;
      const root = new THREE.Group();
      root.name = `Card NPC · ${definition.id}`;
      root.userData.actorId = definition.id;
      const collider = { x: definition.a.x, z: definition.a.z, radius: definition.colliderRadius };
      root.userData.collision = collider;
      contactShadow(root,{width:1.7,depth:1.2,opacity:.3});
      scene.add(root);
      const width = definition.height * (309 / 386);
      const art = new THREE.Mesh(new THREE.PlaneGeometry(width, definition.height), alphaMaterial(textures[keys[0]]));
      art.name = `Card art · ${definition.suit}`;
      art.position.y = definition.height * (0.5 - definition.pivotY);
      art.userData.actorId = definition.id;
      root.add(art);
      cardActors.push({
        definition, root, art, collider, keys,
        frame: keys[0], x: definition.a.x, z: definition.a.z, moveYaw: 0,
        moving: false, groundY: sampleGroundY(definition.a.x, definition.a.z)
      });
    }
    for (const [index, z] of [-46.2, -23.8].entries()) {
      const position = { x: -4.4, z };
      const height = 2.9;
      const root = new THREE.Group();
      root.name = `Keyhole gate Heart Guard ${index + 1} · safe sidewalk`;
      root.position.set(position.x, sampleGroundY(position.x, position.z), position.z);
      const width = height * (309 / 386);
      const art = new THREE.Mesh(new THREE.PlaneGeometry(width, height), alphaMaterial(textures['heart-idle']));
      art.name = `Heart card guard art ${index + 1}`;
      art.position.y = height * (0.5 - 0.02072538860103627);
      root.add(art); scene.add(root);
      gateGuards.push({ root, art, position, phase: index * Math.PI });
    }
  }

  function createSky() {
    const tuning = CARD_SKY_TUNING;
    if (!focused) {
    const eyePosition = { x: tuning.eye.x, y: tuning.eye.y, z: tuning.eye.z };
    const eye = billboard('Wonderland sky eye', 'eye-open', tuning.eye.width, tuning.eye.height, eyePosition, 0.5, 0.012);
    if (eye) {
      const overlay = new THREE.Mesh(new THREE.PlaneGeometry(tuning.eye.width, tuning.eye.height), alphaMaterial(textures['eye-half'], 0.012));
      overlay.name = 'Wonderland sky eye · blink crossfade';
      overlay.position.copy(eye.position);
      overlay.visible = false;
      overlay.material.opacity = 0;
      overlay.renderOrder = 3;
      scene.add(overlay);
      skyActors.eye = { mesh: eye, overlay, current: 'eye-open' };
    }

    skyActors.watcher = billboard('Turquoise watcher cloud', 'watcher-cloud', tuning.watcher.width, tuning.watcher.height,
      { x: tuning.watcher.x, y: tuning.watcher.y, z: tuning.watcher.z }, 0.5, 0.012);
    skyActors.grin = billboard('Cheshire grin · side route', 'cheshire-grin', tuning.grin.width, tuning.grin.height,
      { x: tuning.grin.x, y: tuning.grin.y, z: tuning.grin.z }, 0.5, 0.012);
    if (skyActors.grin) skyActors.grin.material.opacity = 0;
    skyActors.watch = billboard('Pocket watch · Tea District', 'pocket-watch', tuning.watch.width, tuning.watch.height,
      { x: tuning.watch.x, y: tuning.watch.y, z: tuning.watch.z }, 0.5, 0.012);
    }
    const queenWidth = tuning.queen.height * (1024 / 1536);
    // City fog at this distance erased the burgundy and gold into a dark silhouette.
    skyActors.queen = billboard('Queen of Hearts · highway skyline', 'queen-of-hearts', queenWidth, tuning.queen.height,
      { x: tuning.queen.x, y: tuning.queen.y, z: tuning.queen.z }, tuning.queen.pivotY, 0.02, false);
    if (skyActors.queen) skyActors.queen.material.opacity = 0;
  }

  const ready = Promise.all((focused ? ['queen-of-hearts'] : Object.keys(SPRITE_FILES)).map(async key => {
    textures[key] = await loadTexture(key);
  })).then(() => {
    if (!focused) createActors();
    createSky();
    return status;
  });

  function setEyeFrame(frame) {
    const eye = skyActors.eye;
    if (!eye || eye.current === frame || eyeTransition?.to === frame) return;
    eye.overlay.material.map = textures[frame];
    eye.overlay.material.opacity = 0;
    eye.overlay.visible = true;
    eyeTransition = { from: eye.current, to: frame, elapsed: 0, duration: CARD_SKY_TUNING.eye.crossfade };
  }

  function updateActors(time, dt, cameraPosition, reducedMotion) {
    for (const actor of cardActors) {
      const { definition } = actor;
      const cycle = (time + definition.phase) % 12;
      let u = 0;
      if (cycle >= 3.2 && cycle < 6.6) u = smoothstep((cycle - 3.2) / 3.4);
      else if (cycle >= 9.4) u = 1 - smoothstep((cycle - 9.4) / 2.6);
      const x = definition.a.x + (definition.b.x - definition.a.x) * u;
      const z = definition.a.z + (definition.b.z - definition.a.z) * u;
      const moved = Math.hypot(x - actor.x, z - actor.z) > 0.002;
      if (moved && isBlocked(x, z, definition.colliderRadius)) {
        actor.moving = false;
      } else {
        actor.moveYaw = moved ? Math.atan2(x - actor.x, z - actor.z) : actor.moveYaw;
        actor.x = x;
        actor.z = z;
        actor.groundY = sampleGroundY(x, z);
        actor.moving = cycle >= 3.2 && cycle < 6.6 || cycle >= 9.4;
      }
      actor.collider.x = actor.x;
      actor.collider.z = actor.z;
      actor.root.position.set(actor.x, actor.groundY, actor.z);
      actor.root.rotation.y = Math.atan2(cameraPosition.x - actor.x, cameraPosition.z - actor.z);
      const sideView = Math.abs(Math.sin(actor.moveYaw - actor.root.rotation.y)) > 0.74;
      const step = Math.sin((u * Math.PI * 4) + definition.phase);
      const glance = !reducedMotion && !actor.moving && cycle > 7.3 && cycle < 8.2;
      const nextFrame = actor.moving ? (sideView ? actor.keys[2] : !reducedMotion && step < -.25 ? actor.keys[0] : actor.keys[1]) : actor.keys[glance ? 2 : 0];
      if (actor.frame !== nextFrame) {
        actor.frame = nextFrame;
        actor.art.material.map = textures[nextFrame];
        // Both frames are sRGB maps using the same UV channel and program.
      }
      const nod = Math.sin(time * 2 + definition.phase);
      const lean = reducedMotion ? 0 : actor.moving ? step * .065 : nod * .019;
      const stretch = reducedMotion ? 1 : 1 + (actor.moving ? .018 * Math.abs(step) : .009 * nod);
      actor.art.rotation.z = lean;
      actor.art.scale.y = stretch;
      actor.art.position.x = -Math.sin(lean) * definition.height * .46;
      actor.art.position.y = definition.height * (0.5 - definition.pivotY) * stretch * Math.cos(lean);
    }
    for (const guard of gateGuards) {
      guard.root.position.y = sampleGroundY(guard.position.x, guard.position.z);
      guard.root.rotation.y = Math.atan2(cameraPosition.x - guard.position.x, cameraPosition.z - guard.position.z);
      guard.art.position.y = 2.9 * (0.5 - 0.02072538860103627)
        + (!reducedMotion ? Math.sin(time * 1.55 + guard.phase) * .014 : 0);
    }
  }

  function update({ time, dt, started, driving, vehicle, reducedMotion = false }) {
    if (!status.loaded.length) return;
    const cameraPosition = camera.position;
    updateActors(time, dt, cameraPosition, reducedMotion);

    const desiredEyeFrame = eyeBlinkFrameAt(time);
    setEyeFrame(desiredEyeFrame);
    if (eyeTransition && skyActors.eye) {
      eyeTransition.elapsed += dt;
      const alpha = clamp01(eyeTransition.elapsed / eyeTransition.duration);
      skyActors.eye.mesh.material.opacity = 1 - alpha;
      skyActors.eye.overlay.material.opacity = alpha;
      if (alpha >= 1) {
        skyActors.eye.mesh.material.map = textures[eyeTransition.to];
        skyActors.eye.mesh.material.opacity = 1;
        skyActors.eye.current = eyeTransition.to;
        skyActors.eye.overlay.material.opacity = 0;
        skyActors.eye.overlay.visible = false;
        eyeCurrent = eyeTransition.to;
        eyeTransition = null;
      }
    }

    if (skyActors.eye) {
      skyActors.eye.mesh.rotation.y = Math.atan2(cameraPosition.x - skyActors.eye.mesh.position.x, cameraPosition.z - skyActors.eye.mesh.position.z);
      skyActors.eye.overlay.rotation.y = skyActors.eye.mesh.rotation.y;
    }
    if (skyActors.watcher) {
      skyActors.watcher.position.x = CARD_SKY_TUNING.watcher.x + Math.sin(time * 0.07) * 0.5;
      skyActors.watcher.position.y = CARD_SKY_TUNING.watcher.y + (reducedMotion ? 0 : Math.sin(time * 0.19) * 0.22);
      skyActors.watcher.rotation.y = Math.atan2(cameraPosition.x - skyActors.watcher.position.x, cameraPosition.z - skyActors.watcher.position.z);
    }
    if (skyActors.watch) {
      skyActors.watch.rotation.y = Math.atan2(cameraPosition.x - skyActors.watch.position.x, cameraPosition.z - skyActors.watch.position.z);
      skyActors.watch.rotation.z = reducedMotion ? 0 : Math.sin(time * 0.23) * 0.035;
    }

    const sideDistance = driving ? Math.hypot(vehicle.x + 35, vehicle.z) : Infinity;
    if (sideDistance < 17 && grinArmed && Math.hypot(vehicle.vx, vehicle.vz) > 1.4) {
      grinUntil = time + 3.2;
      grinArmed = false;
    } else if (sideDistance > 23) grinArmed = true;
    if (skyActors.grin) {
      const target = started && time < grinUntil ? 1 : 0;
      skyActors.grin.material.opacity = THREE.MathUtils.damp(skyActors.grin.material.opacity, target, target ? 1.5 : 0.85, dt);
      skyActors.grin.rotation.y = Math.atan2(cameraPosition.x - skyActors.grin.position.x, cameraPosition.z - skyActors.grin.position.z);
    }

    const revealZone = isQueenRevealApproach(started, driving, vehicle);
    if (revealZone && queenTriggeredAt === null) queenTriggeredAt = time;
    if (skyActors.queen) {
      const target = queenTriggeredAt === null ? 0 : smoothstep((time - queenTriggeredAt) / 2.6);
      skyActors.queen.material.opacity = THREE.MathUtils.damp(skyActors.queen.material.opacity, target, 1.1, dt);
      skyActors.queen.rotation.y = Math.atan2(cameraPosition.x - skyActors.queen.position.x, cameraPosition.z - skyActors.queen.position.z);
    }
  }

  function project(mesh) {
    if (!mesh) return null;
    mesh.getWorldPosition(scratchScreen);
    scratchScreen.project(camera);
    return { x: Number(scratchScreen.x.toFixed(3)), y: Number(scratchScreen.y.toFixed(3)), z: Number(scratchScreen.z.toFixed(3)) };
  }

  function snapshot() {
    return {
      loaded: status.loaded,
      errors: status.errors,
      eyeFrame: skyActors.eye?.current || eyeCurrent,
      eyeTransition: eyeTransition ? { from: eyeTransition.from, to: eyeTransition.to, progress: clamp01(eyeTransition.elapsed / eyeTransition.duration) } : null,
      actors: cardActors.map(actor => ({
        id: actor.definition.id, suit: actor.definition.suit, pose: actor.frame,
        x: Number(actor.x.toFixed(2)), y: Number(actor.groundY.toFixed(2)), z: Number(actor.z.toFixed(2)),
        collider: { x: Number(actor.collider.x.toFixed(2)), z: Number(actor.collider.z.toFixed(2)), radius: actor.collider.radius },
        screen: project(actor.art)
      })),
      gateGuards: gateGuards.map((guard,index) => ({ id:index+1,x:guard.position.x,z:guard.position.z,y:Number(guard.root.position.y.toFixed(2)),collision:false })),
      sky: {
        eye: project(skyActors.eye?.mesh),
        watcher: project(skyActors.watcher),
        grin: skyActors.grin ? { screen: project(skyActors.grin), opacity: Number(skyActors.grin.material.opacity.toFixed(3)) } : null,
        watch: project(skyActors.watch),
        queen: skyActors.queen ? { screen: project(skyActors.queen), opacity: Number(skyActors.queen.material.opacity.toFixed(3)), triggered: queenTriggeredAt !== null } : null
      }
    };
  }

  return { ready, status, update, snapshot, frameMaps:()=>Object.values(textures) };
}

export const cardSkySpriteFiles = SPRITE_FILES;
export const cardSkyActorDefinitions = CARD_ACTORS;
