const curves = null, jointNames = []; // Supply licensed, normalized motion data here.

// The compact stream stores only normalized local rotations and in-place hips.
// Bind to Alice's actual GLTFLoader track spelling (colon removal varies).
export function aliceClips(T,source){
  if(!curves) return null;
  const names=jointNames.map(name=>source.tracks.find(t=>t.name.replace(':','').endsWith('mixamorig'+name+'.quaternion'))?.name);
  if(names.some(n=>!n))return null;
  const clips={};
  const stride=names.length*4+3;
  for(const [key,[duration,blob]] of Object.entries(curves)){
    const binary=atob(blob);
    const view=new DataView(Uint8Array.from(binary,c=>c.charCodeAt(0)).buffer);
    const count=view.byteLength/2/stride;
    if(!Number.isInteger(count)||count<2)return null;
    const times=Float32Array.from({length:count},(_,i)=>duration*i/(count-1));
    const tracks=[];
    const q=new T.Quaternion();
    for(let j=0;j<=names.length;j++){
      const hips=j===names.length;
      const size=hips?3:4;
      const values=new Float32Array(count*size);
      for(let i=0;i<count;i++){
        const k=i*size;
        for(let a=0;a<size;a++)values[k+a]=view.getInt16((i*stride+j*4+a)*2,true)/16384;
        if(!hips)q.fromArray(values,k).normalize().toArray(values,k);
      }
      tracks.push(hips?new T.VectorKeyframeTrack(names[0].replace('.quaternion','.position'),times,values):
        new T.QuaternionKeyframeTrack(names[j],times,values));
    }
    clips[key]=new T.AnimationClip('Alice • Mixamo '+key,duration,tracks);
  }
  return clips;
}
