// Reusable, collision-free art dressing for the existing Keyhole Getaway corridor.
// All forms sit around the existing x/z trigger; gameplay/road colliders are untouched.
export const ROUTE_SHOWPIECE = Object.freeze({
  gate: Object.freeze({ width: 20, height: 16.5, depth: .9, amberLights: 2 }),
  road: Object.freeze({ laneGuideWidth: .075, laneGuideY: .105, puddleOpacity: .16 })
});

function makeHeartShape(T) {
  const shape = new T.Shape();
  shape.moveTo(0, -.72);
  shape.bezierCurveTo(-.28, -.34, -1.05, .3, -1.05, .78);
  shape.bezierCurveTo(-1.05, 1.56, -.06, 1.62, 0, .94);
  shape.bezierCurveTo(.06, 1.62, 1.05, 1.56, 1.05, .78);
  shape.bezierCurveTo(1.05, .3, .28, -.34, 0, -.72);
  return shape;
}

function makeSmokeTexture(T) {
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = 192;
  const ctx = canvas.getContext('2d');
  const layer = (x, y, rx, ry, color, alpha) => {
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(rx, ry);
    const gradient = ctx.createRadialGradient(0, 0, .04, 0, 0, 1);
    gradient.addColorStop(0, `rgba(${color},${alpha})`);
    gradient.addColorStop(.54, `rgba(${color},${alpha * .66})`);
    gradient.addColorStop(1, `rgba(${color},0)`);
    ctx.fillStyle = gradient;
    ctx.beginPath(); ctx.arc(0, 0, 1, 0, Math.PI * 2); ctx.fill();
    ctx.restore();
  };
  // Curled violet plumes with a brighter fuchsia core, transparent at every edge.
  for (const plume of [[.42,.67,.31,.22,'82,45,174',.37],[.58,.5,.29,.25,'119,55,204',.34],[.36,.35,.24,.3,'94,45,166',.31],[.68,.27,.2,.27,'174,66,218',.24],[.5,.76,.27,.12,'239,55,185',.25]]) layer(...plume);
  const texture = new T.CanvasTexture(canvas);
  texture.colorSpace = T.SRGBColorSpace;
  texture.generateMipmaps = true;
  return texture;
}

function setAtlasFrame(sprite, atlas, column, row) {
  const width = 1 / atlas.columns, height = 1 / atlas.rows;
  sprite.texture.repeat.set(width - .003, height - .003);
  sprite.texture.offset.set(column * width + .0015, 1 - (row + 1) * height + .0015);
}

export function createRouteBureau({ T, scene, camera, officerTexture, officerAtlas, smileTexture, smileAtlas, makeAtlasSprite, reducedMotion }) {
  // Set the Bureau on the left shoulder of the Keep approach, inside the real chase view.
  const x = 27, z = -45.2;
  const smoke = new T.Mesh(new T.PlaneGeometry(12, 10), new T.MeshBasicMaterial({
    map: makeSmokeTexture(T), color: '#dba4ff', transparent: true, opacity: .9,
    depthTest: true, depthWrite: false, side: T.DoubleSide, toneMapped: false
  }));
  smoke.name = 'Cheshire Bureau · depth-layered violet smoke';
  smoke.position.set(x, 4.0, z + .12);
  smoke.renderOrder = 1;
  scene.add(smoke);
  const officerHeight = 9.0;
  const officerGround = officerHeight * (1 - (officerAtlas.anchor?.[1] || 0) / 256);
  const officer = makeAtlasSprite(officerTexture, officerAtlas, 8.0, officerHeight, x, officerGround, z);
  // Row zero of this supplied atlas is grin-only art; select the actual full-body officer row.
  setAtlasFrame(officer, officerAtlas, 0, 1);
  officer.mesh.name = 'Cheshire Bureau · roadside spectral officer';
  officer.mesh.renderOrder = 2;
  officer.material.opacity = 0;
  const grin = makeAtlasSprite(smileTexture, smileAtlas, 7.5, 3.8, x, 6.4, z - .06);
  grin.mesh.name = 'Cheshire Bureau · readable floating grin';
  grin.mesh.renderOrder = 3;
  grin.material.opacity = 0;
  smoke.material.opacity = 0;
  let elapsed = 0;
  function update(dt, approach = {}) {
    elapsed += reducedMotion ? 0 : dt;
    const distance = Math.hypot((approach.x ?? x) - x, (approach.z ?? z) - z);
    const focus = approach.active ? T.MathUtils.clamp(1 - distance / 34, 0, 1) : 0;
    grin.material.opacity = T.MathUtils.damp(grin.material.opacity, approach.active ? .3 + focus * .7 : 0, 1.6, dt);
    officer.material.opacity = T.MathUtils.damp(officer.material.opacity, approach.active ? T.MathUtils.clamp((focus - .08) / .5, 0, .95) : 0, .92, dt);
    smoke.material.opacity = T.MathUtils.damp(smoke.material.opacity, approach.active ? .3 + focus * .45 : 0, 1.05, dt);
    smoke.position.y = 4.0 + (reducedMotion ? 0 : Math.sin(elapsed * 1.15) * .12);
    smoke.rotation.z = reducedMotion ? 0 : Math.sin(elapsed * .7) * .035;
    smoke.lookAt(camera.position.x, smoke.position.y, camera.position.z);
    grin.mesh.position.y = 6.4 + (reducedMotion ? 0 : Math.sin(elapsed * 1.6) * .08);
    grin.mesh.lookAt(camera.position.x, grin.mesh.position.y, camera.position.z);
  }
  update(0);
  return { update, snapshot: () => ({ officer: [x, z], scale: [8.0, 9.0], grin: [7.5, 3.8], smoke: true, depthTest: true, opacity: { grin: Number(grin.material.opacity.toFixed(2)), officer: Number(officer.material.opacity.toFixed(2)), smoke: Number(smoke.material.opacity.toFixed(2)) }, order: 'grin precedes officer fade' }) };
}

// Shared jewelry and festoon lights. No per-bulb point lights or animation work.
function jewelLights(T, parent, points, radius, name) {
  const lamps = new T.InstancedMesh(new T.SphereGeometry(radius, 8, 5),
    new T.MeshBasicMaterial({color:'#ffdc8d', toneMapped:false}), points.length);
  lamps.name = name;
  const pose = new T.Matrix4();
  points.forEach((p,i) => {
    lamps.setMatrixAt(i, pose.makeTranslation(p.x,p.y,p.z));
    lamps.setColorAt(i, new T.Color(i%4===0 ? '#ff995d' : '#ffffff'));
  });
  parent.add(lamps);
}

function enamel(T) {
  const tile = document.createElement('canvas');
  tile.width = tile.height = 256;
  const c = tile.getContext('2d');
  c.fillStyle='#fff6e6'; c.fillRect(0,0,256,256);
  c.beginPath(); c.moveTo(128,0); c.lineTo(256,128);
  c.lineTo(128,256); c.lineTo(0,128); c.closePath();
  c.fillStyle='#efdfce'; c.fill();
  c.lineWidth=4; c.strokeStyle='#ba894b'; c.stroke();
  c.save(); c.translate(128,128); c.rotate(Math.PI/4);
  c.fillStyle='#c29362'; c.fillRect(-13,-13,26,26); c.restore();
  const tex = new T.CanvasTexture(tile);
  tex.wrapS=tex.wrapT=T.RepeatWrapping;
  tex.repeat.set(.52,.4); tex.colorSpace=T.SRGBColorSpace;
  return tex;
}

export function createKeyholeShowpiece({ T, scene, center, sign }) {
  const root = new T.Group();
  root.name = 'DRINK ME · ivory-and-burgundy keyhole monument';
  root.position.set(center.x, 0, center.z);
  // Keep the crest, sign, and opening in the low chase-camera frame on approach.
  // This scales presentation only; the existing road and mission trigger stay fixed.
  root.scale.set(.9, .65, .58);
  scene.add(root);

  const porcelain = new T.MeshStandardMaterial({ map: enamel(T), roughness: .37, metalness: .12, side: T.DoubleSide });
  const burgundy = new T.MeshStandardMaterial({ color: '#651c39', roughness: .34, metalness: .2, side: T.DoubleSide });
  const gold = new T.MeshStandardMaterial({ color: '#f0bd64', roughness: .27, metalness: .72, emissive: '#673611', emissiveIntensity: .22 });
  const ruby = new T.MeshPhysicalMaterial({ color: '#9c183f', roughness: .2, metalness: .2, clearcoat: .72, clearcoatRoughness: .18, emissive: '#4c0920', emissiveIntensity: .18 });

  const silhouette = new T.Shape();
  silhouette.moveTo(-10, 0); silhouette.lineTo(-10, 11.5);
  silhouette.bezierCurveTo(-10, 18, 10, 18, 10, 11.5);
  silhouette.lineTo(10, 0); silhouette.closePath();
  const opening = new T.Path();
  // A real keyhole aperture: tight lower neck for the shrunken roadster, broad round head above.
  opening.moveTo(3.96, 0); opening.lineTo(3.96, 6.2);
  opening.bezierCurveTo(3.96, 8.25, 5.25, 8.25, 5.25, 10.35);
  opening.bezierCurveTo(5.25, 12.65, 2.35, 14.05, 0, 14.05);
  opening.bezierCurveTo(-2.35, 14.05, -5.25, 12.65, -5.25, 10.35);
  opening.bezierCurveTo(-5.25, 8.25, -3.96, 8.25, -3.96, 6.2);
  opening.lineTo(-3.96, 0); opening.closePath();
  silhouette.holes.push(opening);
  const plateGeometry = new T.ExtrudeGeometry(silhouette, {
    depth: ROUTE_SHOWPIECE.gate.depth, bevelEnabled: true,
    bevelSegments: 3, steps: 1, bevelSize: .17, bevelThickness: .12, curveSegments: 20
  });
  const plate = new T.Mesh(plateGeometry, [porcelain, gold]);
  plate.rotation.y = Math.PI / 2;
  plate.position.x = -.44;
  plate.castShadow = true;
  plate.receiveShadow = true;
  plate.name = 'Carved playing-card silhouette with a real drive-through opening';
  root.add(plate);

  const addBlock = (x, y, z, sx, sy, sz, material, name) => {
    const mesh = new T.Mesh(new T.BoxGeometry(sx, sy, sz), material);
    mesh.position.set(x, y, z); mesh.name = name; mesh.castShadow = true; mesh.receiveShadow = true; root.add(mesh); return mesh;
  };
  // Burgundy side insets and warm layered plinths make the monument legible at speed.
  for (const side of [-1, 1]) {
    addBlock(-.79, 5.35, side * 7.35, .42, 7.2, 1.54, gold, 'Brass inlay frame');
    addBlock(-.95, 5.35, side * 7.35, .18, 7.0, 1.25, burgundy, 'Burgundy gate inset');
    addBlock(-1.06, .38, side * 7.25, .46, .76, 2.25, gold, 'Gilt gate foot');
    addBlock(-1.04, .88, side * 7.25, .5, .16, 2.4, ruby, 'Heart enamel plinth');
    addBlock(-.99, 11.55, side * 8.65, .74, .18, .3, gold, 'Crown molding');
  }

  const addTrim = (points, radius = .085) => {
    const path = new T.CatmullRomCurve3(points.map(point => new T.Vector3(-1.0, point[0], point[1])));
    const mesh = new T.Mesh(new T.TubeGeometry(path, 32, radius, 7, false), gold);
    mesh.name = 'Raised brass scrollwork'; root.add(mesh); return mesh;
  };
  addTrim([[.25,-8.9],[6,-8.9],[10,-8.9],[13.5,-6.5],[15.4,0],[13.5,6.5],[10,8.9],[6,8.9],[.25,8.9]], .075);
  // Gold tracing distinguishes the keyhole bulb from its narrow drive-through stem.
  // Follow the aperture's actual curves, omitting the closing line across the road.
  const arch = new T.CurvePath();
  arch.curves = opening.curves.slice(0,-1);
  const lip = new T.CatmullRomCurve3(arch.getSpacedPoints(72).map(p =>
    new T.Vector3(-.72,p.y,-p.x*1.075)));
  const rim = new T.Mesh(new T.TubeGeometry(lip,80,.32,10,false),gold);
  rim.name='Rolled brass keyway'; root.add(rim);
  const pearls = lip.getSpacedPoints(50).filter(p => p.y>.2 && p.y<11.9);
  pearls.forEach(p => p.x=-1.04);
  jewelLights(T,root,pearls,.115,'Illuminated keyway beading');
  for (const side of [-1, 1]) {
    // Small engraved flourishes make the broad ivory side panels feel like card stock, not blank walls.
    addTrim([[2.0,side*5.15],[2.45,side*5.7],[3.25,side*6.0],[4.15,side*5.75],[4.75,side*5.05]], .04);
    addTrim([[2.0,side*5.15],[2.55,side*4.85],[3.25,side*4.72],[3.95,side*4.95],[4.6,side*5.35]], .032);
  }

  for (const side of [-1, 1]) {
    const diamond = new T.Shape();
    diamond.moveTo(0, .83); diamond.lineTo(.62, 0); diamond.lineTo(0, -.83); diamond.lineTo(-.62, 0); diamond.closePath();
    const gem = new T.Mesh(new T.ExtrudeGeometry(diamond, { depth: .12, bevelEnabled: true, bevelSegments: 2, bevelSize: .06, bevelThickness: .05 }), ruby);
    gem.rotation.y = Math.PI / 2; gem.position.set(-1.12, 9.1, side * 6.6); gem.name = 'Ruby diamond card-suit inset'; root.add(gem);
    addBlock(-1.02, 9.1, side * 6.6, .11, 1.65, .035, gold, 'Gilt diamond centerline');
  }

  const crest = new T.Mesh(new T.ExtrudeGeometry(makeHeartShape(T), { depth: .34, bevelEnabled: true, bevelSegments: 3, bevelSize: .12, bevelThickness: .09, curveSegments: 12 }), ruby);
  crest.rotation.y = Math.PI / 2; crest.position.set(-1.25, 15.6, 0); crest.scale.setScalar(1.2); crest.name = 'Raised ruby heart crest'; root.add(crest);
  const crestRim = new T.Mesh(new T.TorusGeometry(1.48, .065, 8, 44), gold);
  crestRim.position.set(-1.18, 16.15, 0); crestRim.scale.set(1, 1.05, 1); crestRim.rotation.y = Math.PI / 2; crestRim.name = 'Gold heart halo'; root.add(crestRim);

  for (const side of [-1, 1]) {
    const sideHeart = new T.Mesh(new T.ExtrudeGeometry(makeHeartShape(T), { depth: .12, bevelEnabled: true, bevelSegments: 2, bevelSize: .045, bevelThickness: .035, curveSegments: 12 }), ruby);
    sideHeart.rotation.y = Math.PI / 2;
    sideHeart.position.set(-1.15, 6.1, side * 5.6);
    sideHeart.scale.setScalar(.36);
    sideHeart.name = 'Ruby heart card-panel ornament';
    root.add(sideHeart);
    const heartHalo = new T.Mesh(new T.TorusGeometry(.48, .035, 7, 28), gold);
    heartHalo.position.set(-1.18, 6.1, side * 5.6);
    heartHalo.rotation.y = Math.PI / 2;
    heartHalo.name = 'Fine gold heart-panel outline';
    root.add(heartHalo);
  }

  const signPanel = addBlock(-1.0, 13.05, 0, .3, 1.7, 10.4, burgundy, 'Burgundy DRINK ME sign panel');
  signPanel.scale.z = 1;
  for (const side of [-1, 1]) addBlock(-1.2, 13.05, side * 5.04, .26, 1.92, .2, gold, 'Sign scroll end cap');
  const drinkSign = sign('DRINK ME', center.x, 0, center.z, 12.6);
  drinkSign.removeFromParent(); root.add(drinkSign);
  drinkSign.position.set(-1.4, 13.32, 0); drinkSign.rotation.y = -Math.PI / 2;
  drinkSign.scale.y = 1.38;

  // Tiny glass potion sits above the clear lane and belongs to the gate, not the HUD.
  // Opaque luminous enamel avoids a full-scene transmission pass for a tiny vial.
  const bottleMaterial = new T.MeshStandardMaterial({color:'#8ffffb', roughness:.15, metalness:.28, emissive:'#20cabe', emissiveIntensity:.78});
  const bottleProfile = [new T.Vector2(.11,0),new T.Vector2(.22,.14),new T.Vector2(.24,.62),new T.Vector2(.13,.75),new T.Vector2(.11,.98),new T.Vector2(.16,1.02),new T.Vector2(.16,1.17),new T.Vector2(.12,1.2),new T.Vector2(.12,1.03)];
  const bottle = new T.Mesh(new T.LatheGeometry(bottleProfile, 12), bottleMaterial);
  bottle.position.set(-1.36, 10.68, .2); bottle.rotation.z = -.1; bottle.name = 'Drink Me potion'; root.add(bottle);
  const cork = new T.Mesh(new T.CylinderGeometry(.13, .13, .18, 10), gold); cork.position.set(-1.36, 11.9, .2); root.add(cork);

  const amber = new T.MeshStandardMaterial({ color: '#ffc568', roughness: .22, metalness: .25, emissive: '#ff9e36', emissiveIntensity: 2.1 });
  const lampHoods = [];
  for (const side of [-1, 1]) {
    const z = side * 9.9;
    addBlock(-.38, 5.3, z, .4, 4.4, .4, burgundy, 'Amber gate-lamp stem');
    addBlock(-.38, 7.58, z, 1.1, .14, .72, gold, 'Amber gate-lamp cap');
    const hood = new T.Mesh(new T.SphereGeometry(.36, 12, 8), amber);
    hood.position.set(-.38, 7.13, z); hood.name = 'Warm amber gate lamp'; root.add(hood); lampHoods.push(hood);
    const light = new T.PointLight('#ffb75f', 8.5, 14, 2);
    light.position.set(-2.6, 6.6, z); root.add(light);
  }
  return {
    root,
    snapshot: () => ({ center: { ...center }, dimensions: ROUTE_SHOWPIECE.gate, collision: 'none; original gameplay trigger and roadway remain authoritative', lamps: lampHoods.length }),
    dispose() {
      porcelain.map.dispose();
      root.traverse(node => {
        if(node.isInstancedMesh) node.dispose();
        node.geometry?.dispose?.();
        if(node !== drinkSign && node.parent !== drinkSign)
          for(const material of [].concat(node.material || [])) material.dispose();
      });
      scene.remove(root);
    }
  };
}

export function createRouteLaneGuides({ T, scene }) {
  // Graham Cracker Keep's existing west fence, on the land side of the highway.
  const bulbs = [];
  const rail = new T.MeshStandardMaterial({color:'#ae692b',metalness:.55,roughness:.38,emissive:'#632908'});
  const posts = new T.InstancedMesh(new T.CylinderGeometry(.1,.18,5.4,8),rail,4);
  const cables = [];
  for(let i=0;i<4;i++){
    const z=-34+i*8;
    posts.setMatrixAt(i,new T.Matrix4().makeTranslation(41,2.7,z));
    bulbs.push(new T.Vector3(41,5.48,z));
    if(i===3) break;
    for(let j=0;j<12;j++){
      const t=j/12;
      const p=new T.Vector3(41,5.15-4.4*t*(1-t),z+t*8);
      cables.push(p);
      if(j) bulbs.push(p.clone().add(new T.Vector3(0,-.125,0)));
    }
  }
  cables.push(new T.Vector3(41,5.15,-10));
  const string = new T.Mesh(new T.TubeGeometry(new T.CatmullRomCurve3(cables),48,.037,4,false),rail);
  scene.add(posts,string);
  jewelLights(T,scene,bulbs,.145,'Graham Cracker Keep · sugared lamp garlands');
  const material = new T.MeshStandardMaterial({ color: '#d4a55b', emissive: '#61401e', emissiveIntensity: .32, roughness: .34, metalness: .68 });
  const geometry = new T.BoxGeometry(1, ROUTE_SHOWPIECE.road.laneGuideWidth, .055);
  const instances = new T.InstancedMesh(geometry, material, 12);
  instances.name = 'Gold inlaid route edges · one instanced draw';
  const pose = new T.Object3D(); let index = 0;
  for (const lane of [-35, 0, 35]) {
    for (const edge of [-3.72, 3.72]) {
      pose.rotation.y = 0;
      pose.position.set(0, ROUTE_SHOWPIECE.road.laneGuideY, lane + edge); pose.scale.set(112, 1, 1); pose.updateMatrix(); instances.setMatrixAt(index++, pose.matrix);
      pose.position.set(lane + edge, ROUTE_SHOWPIECE.road.laneGuideY, 0); pose.rotation.y = Math.PI / 2; pose.scale.set(112, 1, 1); pose.updateMatrix(); instances.setMatrixAt(index++, pose.matrix);
    }
  }
  instances.instanceMatrix.needsUpdate = true;
  scene.add(instances);

  // Inlaid curves make the boulevard turn readable as the Keep slides to the right.
  const curveMaterial = new T.MeshStandardMaterial({ color: '#b98642', emissive: '#4a2c17', emissiveIntensity: .25, roughness: .4, metalness: .58 });
  const curves = [
    [[19,.115,-38.68],[26,.115,-38.68],[32,.115,-38.35],[35,.115,-36.7],[35,.115,-31.25],[35,.115,-24]],
    [[19,.115,-31.32],[27,.115,-31.32],[32,.115,-31.6],[35,.115,-33.2],[35,.115,-38.7],[35,.115,-45]]
  ];
  for (const points of curves) {
    const path = new T.CatmullRomCurve3(points.map(p => new T.Vector3(...p)));
    const mesh = new T.Mesh(new T.TubeGeometry(path, 44, .038, 5, false), curveMaterial);
    mesh.name = 'Soft gold boulevard turning guide'; scene.add(mesh);
  }
  return { instances, snapshot: () => ({ drawCalls: 1, instancedGuides: instances.count, curvedTurnGuides: 2 }) };
}
