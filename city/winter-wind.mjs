/** One fixed, seeded point buffer for the forest, highway and city.
 * Camera-relative wrapping, world-anchored drift. No per-flake CPU work. */
export function winterWind(T,scene,mobile,still) {
  const count=still?220:mobile?(navigator.deviceMemory<=4?750:1080):1850;
  let seed=1977;
  const rnd=()=>((seed=Math.imul(1664525,seed)+1013904223>>>0)/4294967296);
  const geometry=new T.BufferGeometry();
  geometry.setAttribute('position',new T.BufferAttribute(Float32Array.from({length:count*3},rnd),3));
  const t={value:0},gust={value:0},drift={value:0};
  const material=new T.ShaderMaterial({
    uniforms:{t,gust,drift},transparent:true,depthWrite:false,
    vertexShader:`
      uniform float t,gust,drift;
      varying float strength;
      varying vec2 direction;
      void main(){
        float seed=position.y;
        vec3 span=vec3(38.,18.,38.);
        vec3 p=position*span;
        p.x+=drift*(.75+.48*seed)+.52*sin(t*1.65+p.z);
        p.y-=t*(.84+seed*1.13);
        p.z+=.4*sin(t*1.3+p.x*.24)+.19*t;
        vec3 local=mod(p-cameraPosition+span*.5,span)-span*.5;
        vec4 eye=viewMatrix*vec4(cameraPosition+local,1.);
        float z=-eye.z;
        gl_Position=projectionMatrix*eye;
        gl_PointSize=clamp((28.+seed*23.+gust*36.)/max(z,.5),1.7,10.);
        float density=fract(position.z*97.+position.y*45.);
        strength=(1.-smoothstep(13.,18.,length(local.xz)))*smoothstep(.7,3.5,z)
          *(.60+.39*gust)*(.32+.68*smoothstep(density-.08,density+.08,.6+.4*gust));
        direction=normalize(vec2((.35+gust*4.)*viewMatrix[0][0],1.2));
      }`,
    fragmentShader:`
      uniform float gust;
      varying float strength;
      varying vec2 direction;
      void main(){
        vec2 uv=gl_PointCoord-.5;
        float r=length(vec2(dot(uv,direction),dot(uv,vec2(-direction.y,direction.x))*(1.+gust*2.1)));
        float a=strength*(1.-smoothstep(.095,.5,r));
        if(a<.02)discard;
        gl_FragColor=vec4(.90,.95,1.,a);
      }`
  });
  const snow=new T.Points(geometry,material);
  snow.frustumCulled=false;snow.renderOrder=4;snow.name='Lantern snow';
  scene.add(snow);
  const testing=new URLSearchParams(location.search).has('qa');
  snow.visible=!(testing&&location.search.includes('wind=off'));
  function update(time){
    if(still||!snow.visible)return;
    // Analytic gust envelope and integral keep particles continuous as wind rises.
    t.value=time;
    const phase=time*.49-1.85;
    const wave=.5+.5*Math.cos(phase);
    gust.value=wave*wave*wave;
    drift.value=.62*time+5.6*(.3125*time+(.46875*Math.sin(phase)+.09375*Math.sin(2*phase)+Math.sin(3*phase)/96)/.49);
  }
  return {count,update,snow};
}
