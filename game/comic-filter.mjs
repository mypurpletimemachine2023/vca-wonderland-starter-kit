import * as T from 'three';

// Screen derivatives give the ink pass a single texture read. Keep all resources
// lazy so a player using normal lighting pays no post-process allocation.
export function comicFilter(renderer) {
  const size=new T.Vector2();
  let enabled=false, target, quad, camera, material;
  function allocate() {
    target=new T.WebGLRenderTarget(1,1,{depthBuffer:true});
    quad=new T.Scene();
    camera=new T.OrthographicCamera(-1,1,1,-1,0,1);
    material=new T.ShaderMaterial({
      uniforms:{image:{value:target.texture}},
      depthTest:false,depthWrite:false,
      vertexShader:`
        varying vec2 v;
        void main(){v=uv;gl_Position=vec4(position.xy,0.,1.);}`,
      fragmentShader:`
        uniform sampler2D image;
        varying vec2 v;
        void main(){
          vec3 raw=texture2D(image,v).rgb;
          vec3 paper=sqrt(max(raw,vec3(0.)));
          float lum=dot(paper,vec3(.299,.587,.114));
          float edge=smoothstep(.085,.34,fwidth(lum));
          float shade=1.-smoothstep(.26,.76,lum);
          vec2 uv=gl_FragCoord.xy;
          vec2 screen=mat2(.866,.5,-.5,.866)*uv/5.;
          vec2 dotPos=fract(screen)-.5;
          float ink=1.-smoothstep(.01,.13,dot(dotPos,dotPos));
          vec3 hash=fract(floor(uv.xyx*.5)*vec3(.1031,.1030,.0973));
          hash+=dot(hash,hash.yzx+33.33);
          float fleck=step(.94,fract((hash.x+hash.y)*hash.z));
          vec3 cel=floor(paper*8.+.5)*.125;
          vec3 color=mix(paper,cel,.8)*(1.-ink*shade*.29);
          color=mix(color,vec3(.022,.009,.036),edge*(.81+.19*fleck));
          gl_FragColor=vec4(color*color,1.);
          #include <colorspace_fragment>
        }`
    });
    quad.add(new T.Mesh(new T.PlaneGeometry(2,2),material));
  }
  function dispose(){
    if(!target)return;
    target.dispose();
    quad.children[0].geometry.dispose();
    material.dispose();
    target=quad=camera=material=null;
  }
  return {
    toggle(){
      enabled=!enabled;
      if(!enabled)dispose();
      return enabled;
    },
    render(scene,view){
      if(!enabled){renderer.render(scene,view);return}
      if(!target)allocate();
      renderer.getDrawingBufferSize(size);
      // The adaptive world renderer already lowers DPR on busy devices.
      const ratio=Math.min(.86,Math.sqrt(1050000/Math.max(1,size.x*size.y)));
      const w=Math.max(1,Math.floor(size.x*ratio)),h=Math.max(1,Math.floor(size.y*ratio));
      if(target.width!==w||target.height!==h)target.setSize(w,h);
      const previous=renderer.getRenderTarget();
      renderer.setRenderTarget(target);
      try{renderer.render(scene,view)}finally{renderer.setRenderTarget(previous)}
      renderer.render(quad,camera);
    },
    dispose,
    get enabled(){return enabled}
  };
}
