(() => {
  const card = document.querySelector('#rc-card');
  const host = document.createElement('div');
  host.id = 'rc-release';
  if (card) card.append(host);
  else {
    document.body.append(host);
    const css = document.createElement('style');
    css.textContent = `
      #rc-release{position:fixed;left:max(12px,env(safe-area-inset-left));bottom:max(12px,env(safe-area-inset-bottom));z-index:110;pointer-events:auto}
      body:not(.game-paused) #rc-release{display:none}
      @media(max-width:640px){#rc-release{bottom:max(3px,env(safe-area-inset-bottom))}}
      @media(max-width:640px) and (min-height:550px){body:not(.game-paused) #rc-release{bottom:calc(136px + env(safe-area-inset-bottom))}}
    `;
    document.head.append(css);
  }
  const root = host.attachShadow({mode:'open'});
  root.innerHTML = `
    <style>
      :host{font:14px/1.35 system-ui;color:#ffedca;letter-spacing:normal;text-shadow:none;text-align:left}
      .strip{display:flex;align-items:center;justify-content:center;gap:8px;background:#211323ef;border-radius:14px;padding:6px 10px;border:1px solid #97603d}
      small{font-size:12px;display:block;color:#f7ca8b}
      button,a{display:inline-flex;align-items:center;justify-content:center;color:#ffdc95;min-height:40px;font:600 14px system-ui;border:0;background:transparent;cursor:pointer;text-decoration:underline;padding:0 6px}
      button:focus-visible,a:focus-visible{outline:2px solid #ffdc95;outline-offset:1px}
      dialog{box-sizing:border-box;width:min(95vw,480px);max-height:92dvh;overscroll-behavior:contain;touch-action:pan-y;border:1px solid #d7a15b;background:#241425;color:#ffe5b8;border-radius:16px;padding:18px}
      dialog::backdrop{background:#0b0513c9}
      h2{font:700 25px Georgia,serif;margin:0}
      form{display:grid;gap:10px}label{display:block;font-weight:600}
      input,textarea{display:block;user-select:text;width:100%;font:16px system-ui;border:1px solid #aa7554;background:#140e1a;color:#fff5e6;border-radius:6px;box-sizing:border-box;padding:6px;margin-top:3px}
      .row{display:flex;align-items:center;justify-content:space-between;gap:8px}
      [type=submit]{background:#ffda8c;border-radius:8px;padding:0 16px;color:#301826;text-decoration:none}
      button:disabled{opacity:.55;cursor:default}
      @media(max-width:760px),(max-height:500px){.strip{font-size:12px;gap:4px;padding:2px 6px}.strip button,.strip a{font-size:12px;padding:0 3px}.strip small{font-size:11px}}
    </style>
    <div class="strip"><div>Bronze Slop · Alpha Prototype<small>WH-1.0-RC1</small></div>
    <button id="report" aria-haspopup="dialog">Report a bug</button>
    ${card || location.protocol==='file:' ? '' : '<a href="/" target="_top">Arcade</a>'}</div>
    <dialog aria-labelledby="bugTitle"><form>
      <div class="row"><h2 id="bugTitle">Report a bug</h2><button type="button" id="close">Close</button></div>
      <div>Wonderland Hustle · WH-1.0-RC1</div>
      <label>Platform<input name="platform" required maxlength="100"></label>
      <label>What happened?<textarea name="happened" required maxlength="1500"></textarea></label>
      <label>How can we reproduce it?<textarea name="steps" required maxlength="1500"></textarea></label>
      <label>What did you expect?<textarea name="expected" required maxlength="1500"></textarea></label>
      <small>Save a copy on your device. Nothing is sent to the developer.</small>
      <div class="row"><span role="status"></span><button type="submit" disabled>Download report</button></div>
    </form></dialog>`;
  const get = selector => root.querySelector(selector);
  const dialog=get('dialog'), form=get('form'), submit=get('[type=submit]'), status=get('[role=status]');
  const game='Wonderland Hustle', build='WH-1.0-RC1';
  const platform = () => {form.elements.platform.value = navigator.userAgentData?.platform || navigator.platform || 'Unknown';};
  platform();
  let pending=false;
  function isolate(event) {
    if (dialog.open || event.composedPath().includes(host)) event.stopImmediatePropagation();
  }
  // Don't let gameplay shortcuts consume typed text or trigger an action behind the modal.
  for (const type of ['keydown','keyup']) window.addEventListener(type,isolate,true);
  get('#close').onclick=()=>dialog.close();
  get('#report').onclick=()=>{dialog.showModal();submit.disabled=false;};
  form.onsubmit=event=>{
    event.preventDefault();
    const fields=Object.fromEntries(new FormData(form));
    if(['platform','happened','steps','expected'].some(k=>!fields[k].trim())){
      status.textContent='Please complete the required fields.';return;
    }
    const a=document.createElement('a');
    a.download=build+'-bug.txt';
    a.href=URL.createObjectURL(new Blob([JSON.stringify({game,build,...fields},null,2)],{type:'text/plain'}));
    a.click();setTimeout(()=>URL.revokeObjectURL(a.href),5000);
    status.textContent='Download requested. Nothing was sent.';
  };
})();
