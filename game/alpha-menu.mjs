// Reuse the live mix and graphics buttons so changes never need a second settings store.
export function installMenu({graphics,ensureAudio,startRoam,returnHome=()=>location.reload()}) {
  const get=id=>document.getElementById(id);
  const start=get('start'),panel=get('panel'),cabinet=get('cabinet'),explore=get('explore');
  const sound=get('audio-toggle'),buttons=get('option-buttons');
  const home=get('return-home'),actions=get('pause-actions');
  const updateReady=()=>{
    explore.disabled=start.disabled||/retry|unavailable/i.test(start.textContent);
    if(/retry|unavailable/i.test(start.textContent)){
      get('load-stage').textContent='Loading interrupted';
      get('story').disabled=false;
      get('story').textContent='Retry Play Story Demo';
      get('story').onclick=()=>location.reload();
    }
  };
  new MutationObserver(updateReady).observe(start,{attributes:true,attributeFilter:['disabled'],childList:true});
  updateReady();
  explore.onclick=startRoam;
  graphics.id='graphics-preset';
  const updatePause=()=>{
    const paused=!graphics.hidden&&panel.hidden;
    actions.hidden=!paused;
    document.body.classList.toggle('game-paused',paused);
  };
  new MutationObserver(updatePause).observe(graphics,{attributes:true,attributeFilter:['hidden']});
  get('resume').onclick=()=>get('touch-pause').click();
  home.onclick=returnHome;
  // Results replace the menu contents. Keep the same home action available there.
  new MutationObserver(()=>{
    if(!panel.hidden&&panel.querySelector('#again')){
      if(!panel.contains(home))panel.append(home);
    }else if(!actions.contains(home))actions.append(home);
    updatePause();
  }).observe(panel,{attributes:true,attributeFilter:['hidden'],childList:true});
  function show(options){
    get('cabinet-title').textContent=options?'Settings':'Controls';
    get('control-list').hidden=options;
    get('options-list').hidden=!options;
    if(options){
      ensureAudio();
      buttons.append(sound,graphics);
      const mixer=get('audio-mixer');
      get('no-mixer').hidden=!!mixer;
      if(mixer)get('options-list').append(mixer);
    }
    cabinet.showModal();
    cabinet.scrollTop=0;
  }
  get('settings').onclick=()=>show(true);
  get('controls').onclick=()=>show(false);
  cabinet.addEventListener('close',()=>{
    if(!buttons.contains(graphics))return;
    document.body.append(sound,graphics);
    const mixer=get('audio-mixer');
    if(mixer)document.body.append(mixer);
  });
  cabinet.addEventListener('keydown',event=>event.stopPropagation());
}
