// Midnight courier. 48 bars in 4/4 at 128 BPM, 90 seconds before the repeat.
const step = 60 / 128 / 2;
const roots = [
  45,41,38,40,45,48,43,40, 45,43,41,40,38,41,47,40,
  41,43,45,48,41,38,40,40, 45,38,43,48,41,47,40,40,
  38,45,41,40,38,41,47,40, 45,43,41,48,38,40,45,40
];
const motifs = [
  [0,2,3,null,2,1,0,null], [3,null,4,3,2,null,1,2],
  [1,2,null,4,3,2,1,0], [2,null,0,1,3,2,4,null],
  [4,3,2,1,0,null,1,2], [2,1,0,2,3,null,4,3]
];
const cues = {
  drinkMe:[76,83,88,95], restoreSize:[88,81,76,69], finish:[69,73,76,81,85,88],
  tart:[72,79], crash:[43,37], start:[69,76,81], boulevard:[64,69],
  corner:[64,71], checkpoint:[81]
};
const defaults = {Music:75, Vehicle:85, Ambience:65, Effects:80, UI:75};
const storage = 'wonderland-mix-v1';

function makeMixer(context, destination) {
  const levels = {...defaults}, buses = {};
  let saved;
  try { saved = JSON.parse(localStorage.getItem(storage)); } catch {}
  const panel = typeof document !== 'undefined' && document.createElement('section');
  if (panel) {
    panel.id = 'audio-mixer';
    panel.hidden = true;
    panel.style.cssText = 'position:fixed;z-index:45;left:50%;top:50%;transform:translate(-50%,-50%);width:min(76vw,290px);max-height:54dvh;overflow:auto;padding:14px 18px;color:#ffe6a8;background:#240f23f7;border:1px solid #c69752;border-radius:14px;font:15px Georgia,serif;pointer-events:auto;touch-action:pan-y';
    panel.textContent = '♛  Sound mix';
    panel.addEventListener('keydown',e => { if (e.key.startsWith('Arrow')) e.stopPropagation(); });
    document.body.append(panel);
  }
  for (const key of Object.keys(levels)) {
    const bus = buses[key] = context.createGain();
    if (Number.isFinite(saved?.[key])) levels[key] = Math.min(100,Math.max(0,saved[key]));
    bus.gain.value = levels[key]/100;
    bus.connect(destination);
    if (!panel) continue;
    const label = document.createElement('label');
    label.style.cssText = 'display:grid;grid-template-columns:82px 1fr;align-items:center;min-height:36px';
    label.textContent = key;
    const slider = document.createElement('input');
    slider.type = 'range';
    slider.value = levels[key];
    slider.style.cssText = 'width:100%;height:32px;accent-color:#f5bf62;touch-action:none';
    slider.oninput = () => {
      levels[key] = Number(slider.value);
      bus.gain.setTargetAtTime(levels[key]/100,context.currentTime,.015);
      try { localStorage.setItem(storage,JSON.stringify(levels)); } catch {}
    };
    label.append(slider);
    panel.append(label);
  }
  return {panel,buses};
}

export function createAlphaAudio(context, destination) {
  const {panel,buses} = makeMixer(context,destination);
  let nextBeat = 0, beat = 0, playing = false, lastCrash = -1;
  const notes = new Set();
  function stopScore() {
    for (const source of notes) source.stop();
    notes.clear();
  }
  function note(midi, at, length, volume, type='sine', bus=buses.Music, attack=.008, slide=0) {
    const osc = context.createOscillator(), gain = context.createGain();
    osc.type = type;
    const hz = 440 * 2 ** ((midi - 69)/12);
    osc.frequency.setValueAtTime(hz,at);
    if (slide) osc.frequency.exponentialRampToValueAtTime(hz * 2 ** (slide/12),at+length);
    gain.gain.setValueAtTime(0, at);
    gain.gain.linearRampToValueAtTime(volume,at+attack);
    gain.gain.exponentialRampToValueAtTime(.0001,at+length);
    osc.connect(gain).connect(bus);
    if (bus===buses.Music || bus===buses.Ambience) notes.add(osc);
    osc.onended = () => { notes.delete(osc); osc.disconnect(); gain.disconnect(); };
    osc.start(at);
    osc.stop(at+length+.01);
  }
  function score(at, phase, index) {
    const bar = Math.floor(beat/8), pos = beat%8, root = roots[bar];
    const tiny = phase==='shrink'||phase==='shortcut';
    const keep = phase==='highway' && index>=10 && index<=12;
    const driving = phase!=='intro' && (phase!=='highway' || index>=1);
    const sprint = phase==='choice'||phase==='finishApproach'||phase==='boulevard'||tiny;
    const chord = [0,[45,38,47].includes(root)?3:4,root===47?6:7,12,14];
    const degree = motifs[(Math.floor(bar/8)+(bar%2)*2)%6][pos];
    if (degree!==null) {
      const pitch = root + (tiny ? 36 : 24) + chord[degree];
      note(pitch,at,.68,.054);
      note(pitch+12,at,.105,.009);
    }
    if (pos===0 || (driving && pos===4)) {
      note(root-12,at,.95,.065,'triangle');
      if (driving) note(47,at,.16,.08,'sine',buses.Music,.004,-19);
    }
    if (!pos) {
      // Swelling bowed fifths and a slow bell above the district.
      for (const interval of [chord[1],chord[2]]) {
        note(root+interval,at,2.4,keep?.052:.025,'triangle',buses.Music,.43);
      }
      if (bar%2===0) note(root+(keep?0:24),at,3,.033,'sine',buses.Ambience,.22,-.3);
    }
    if (pos%2===1 || sprint) note(pos===7?97:91,at,.057,.015,'triangle',buses.Music,.003,-8);
    if (sprint && pos%2===0) note(root+chord[pos/2],at,.26,.033,'triangle');
    beat = (beat+1)%384;
  }
  return {
    musicInput:buses.Music,
    routeVehicle(...nodes) {
      for (const node of nodes) {
        node.disconnect(destination);
        node.connect(buses.Vehicle);
      }
    },
    tick(active,phase='highway',index=0,paused=false) {
      if (panel && panel.hidden===paused) panel.hidden = !paused;
      if (!active) {
        if (playing) stopScore();
        playing = false;
        return;
      }
      const now = context.currentTime;
      if (!playing || nextBeat<now) nextBeat = now+.015;
      playing = true;
      while (nextBeat < now+.18) {
        score(nextBeat,phase,index);
        nextBeat += step;
      }
    },
    cue(kind) {
      const now = context.currentTime;
      if(kind==='cake'||kind==='clock'){
        const glass=kind==='clock';
        const tones=glass?[91,98,103,86]:[65,60,52];
        tones.forEach((key,i)=>note(key,now+.048*i,glass?.45:.17,.055,glass?'sine':'triangle',buses.Effects,.004,glass?-1:-9));
        return;
      }
      if (kind==='start') { stopScore(); beat=0; playing=false; }
      if (kind==='crash') {
        if (now-lastCrash<.22) return;
        lastCrash=now;
      }
      const ui = kind==='checkpoint'||kind==='start'||kind==='finish';
      const bus = ui ? buses.UI : buses.Effects;
      const volume = kind==='checkpoint'?.027:.095;
      cues[kind]?.forEach((midi,i) => note(midi,now+i*.095,kind==='finish'?.8:.32,volume,
        kind==='crash'?'sawtooth':'triangle',bus,.008,kind==='crash'?-14:0));
      if (kind==='drinkMe'||kind==='restoreSize') {
        const up = kind==='drinkMe';
        note(up?57:81,now,.65,.072,'sine',bus,.09,up?24:-24);
      }
    }
  };
}
