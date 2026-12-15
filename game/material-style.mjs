// Only code-authored surfaces use these profiles. Supplied Meshy materials stay intact.
export const MATERIAL_STYLE=Object.freeze({
  porcelain:Object.freeze({roughness:.48,metalness:.025}),
  painted:Object.freeze({roughness:.68,metalness:.025}),
  brass:Object.freeze({roughness:.4,metalness:.42}),
  paving:Object.freeze({roughness:.78,metalness:.035})
});

export function createMaterialStyle(T) {
  const cache=new WeakMap();
  let converted=0;
  function roleFor(color) {
    const hsl={};color.getHSL(hsl);
    if(hsl.l>.59&&hsl.s<.5)return 'porcelain';
    if(hsl.h>.07&&hsl.h<.17&&hsl.s>.35&&hsl.l>.5)return 'brass';
    return 'painted';
  }
  return {
    surface(material,role='painted') {
      Object.assign(material,MATERIAL_STYLE[role]||MATERIAL_STYLE.painted);
      return material;
    },
    primitive(material) {
      if(!material?.isMeshLambertMaterial)return material;
      if(cache.has(material))return cache.get(material);
      const profile=MATERIAL_STYLE[roleFor(material.color)];
      const result=new T.MeshStandardMaterial({
        color:material.color.clone(),map:material.map,alphaMap:material.alphaMap,
        emissive:material.emissive.clone(),emissiveMap:material.emissiveMap,
        emissiveIntensity:material.emissiveIntensity,opacity:material.opacity,
        transparent:material.transparent,alphaTest:material.alphaTest,side:material.side,
        depthWrite:material.depthWrite,depthTest:material.depthTest,...profile
      });
      result.name='Wonderland authored '+roleFor(material.color);
      cache.set(material,result);converted++;
      return result;
    },
    snapshot:()=>({convertedAuthoredMaterials:converted,importedMeshyMaterials:'preserved',profiles:MATERIAL_STYLE})
  };
}
