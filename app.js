(() => {
  'use strict';
  const $=id=>document.getElementById(id);
  const glyph={
    help:'<circle cx="12" cy="12" r="9.5"/><path d="M9.2 9a2.8 2.8 0 1 1 4.5 2.3c-1.1.8-1.7.9-1.7 2.3M12 17h.01"/>',
    pause:'<rect x="5" y="3" width="5" height="18" rx="1" fill="currentColor" stroke="none"/><rect x="14" y="3" width="5" height="18" rx="1" fill="currentColor" stroke="none"/>',
    reset:'<path d="M3.5 11a8.5 8.5 0 1 1 1.9 6M3 5v6h6"/>',
    mute:'<path d="M11 4 5.7 8H2.5v8h3.2l5.3 4zM16 10l5 5m0-5-5 5"/>',
    sound:'<path d="M11 4 5.7 8H2.5v8h3.2l5.3 4zM15.5 8a6 6 0 0 1 0 8M18.5 4.9a10 10 0 0 1 0 14.2"/>',
    expand:'<path d="M8 3H4a1 1 0 0 0-1 1v4m13-5h4a1 1 0 0 1 1 1v4M3 16v4a1 1 0 0 0 1 1h4m13-5v4a1 1 0 0 1-1 1h-4"/>',
    shrink:'<path d="M3 8h5V3m13 5h-5V3M3 16h5v5m13-5h-5v5"/>',
    speed:'<path d="M3.4 16a9 9 0 1 1 17.2 0M12 5v2M5 10l1.8.8M19 10l-1.8.8M12 14l3-5"/><circle cx="12" cy="14" r="1.3"/><path d="M7 19h10"/>',
    battery:'<rect x="1.5" y="6" width="18" height="12" rx="2.5"/><path d="M22.5 10v4"/><rect id="charge" x="4" y="8.5" width="13" height="7" rx="1" fill="currentColor" stroke="none"/>',
    sliders:'<path d="M3 6h4m4 0h10M3 12h11m4 0h3M3 18h5m4 0h9"/><circle cx="9" cy="6" r="2"/><circle cx="16" cy="12" r="2"/><circle cx="10" cy="18" r="2"/>',
    gamepad:'<path d="M8.3 5.5h7.4c3 0 4.5 2 5.1 5.1l1.1 5.5c.6 3.5-2.6 4.7-4.7 2L15 15.5H9L6.8 18c-2.1 2.7-5.3 1.5-4.7-2L3.2 10.6c.6-3.1 2.1-5.1 5.1-5.1Z"/><path d="M6 10.5h4M8 8.5v4m7-1.2h.01m2.5-1.8h.01"/>',
    bot:'<rect x="3.4" y="6.5" width="17.2" height="13.8" rx="4"/><path d="M12 6V3H9M1.4 12v3m21.2-3v3M8.5 12v2M15.5 12v2M10 17h4"/>',
    gauge:'<path d="M3.7 18.5a10 10 0 1 1 16.6 0H3.7ZM12 14l4.5-5.3M12 5.5V7M5 12h1.5M7.2 8l.9.9M19 12h-1.5"/><circle cx="12" cy="14" r="1.1"/>',
    belt:'<rect x="1.5" y="12" width="21" height="7" rx="3.5"/><rect x="7.5" y="4" width="9" height="8" rx="1"/><path d="M12 4v2.5M5.5 15.5h.1m6.4 0h.1m6.4 0h.1M5 19v2m14-2v2"/>',
    light:'<path d="M8.7 16.5c0-3-3.2-3-3.2-7.7a6.5 6.5 0 0 1 13 0c0 4.7-3.2 4.7-3.2 7.7zM9.5 19.5h5m-4 2.5h3"/>',
    bin:'<path d="M3.5 6h17M9 6V4a1 1 0 0 1 1-1h4a1 1 0 0 1 1 1v2M5.5 6l1 13a2 2 0 0 0 2 2h7a2 2 0 0 0 2-2l1-13M10 10v7m4-7v7"/>',
    stop:'<circle cx="12" cy="12" r="9.4"/><rect x="8.3" y="8.3" width="7.4" height="7.4" rx="1" stroke="none" fill="currentColor"/>',
    close:'<path d="m6 6 12 12M18 6 6 18"/>',
    check:'<circle cx="12" cy="12" r="10"/><path d="m7.5 12 3 3 6.5-6"/>'
  };
  const icon=id=>'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">'+glyph[id]+'</svg>';
  document.querySelectorAll('i[data-icon]').forEach(el=>{ el.innerHTML=icon(el.dataset.icon) });
  function changeIcon(id,glyph,title) {
    $(id).querySelector('i').innerHTML=icon(glyph);
    $(id).title=title;
    $(id).setAttribute('aria-label',title);
  }
  const sim=new Simulation(announce);
  const viewport=$('viewport');
  let river;
  try { river=webRiver(viewport) }
  catch(error){
    console.warn('Chuyển sang hiển thị 2D.',error);
    viewport.replaceChildren();
    river=flatRiver(viewport);
  }
  let lastSize='', dirty=true;
  function resize(){
    const w=viewport.clientWidth,h=viewport.clientHeight;
    if(!w||!h||lastSize===w+':'+h)return;
    lastSize=w+':'+h;
    const ratio=w/h;
    const halfWidth=Math.max(6.6,4.05*ratio);
    sim.resize(halfWidth,halfWidth/(ratio*.81));
    river.resize(sim);
    dirty=true;
  }
  resize();
  new ResizeObserver(resize).observe(viewport);
  const put=(id,value)=>{if($(id).textContent!==value)$(id).textContent=value};
  const set=(id,attr,value)=>{if($(id).getAttribute(attr)!==String(value))$(id).setAttribute(attr,value)};
  const minutes=t=>[Math.floor(t/60),Math.floor(t%60)].map(n=>String(n).padStart(2,'0')).join(':');
  let sound=null;
  function toggleAudio(){
    if(!sound) {
      const Audio=window.AudioContext || window.webkitAudioContext;
      if(!Audio){toast('Trình duyệt không hỗ trợ âm thanh');return}
      const ctx=new Audio(), src=ctx.createBufferSource(),buffer=ctx.createBuffer(1,ctx.sampleRate*3,ctx.sampleRate);
      const data=buffer.getChannelData(0);
      for(let i=0;i<data.length;i++)data[i]=(Math.random()-.5)*(.8+.2*Math.sin(i/6500));
      src.buffer=buffer;
      src.loop=true;
      const filter=ctx.createBiquadFilter();filter.type='lowpass';filter.frequency.value=530;
      const gain=ctx.createGain();
      gain.gain.value=0;
      src.connect(filter).connect(gain).connect(ctx.destination); src.start();
      sound={ctx,gain,filter,on:false};
    }
    sound.on=!sound.on;
    if(sound.on)sound.ctx.resume();else sound.ctx.suspend();
    changeIcon('sound',sound.on?'sound':'mute',sound.on?'Tắt âm thanh':'Bật âm thanh');
  }
  function audioFrame(frozen) {
    if(!sound?.on)return;
    const {ctx,filter,gain}=sound;
    const power=Math.max(Math.abs(sim.boat.left),Math.abs(sim.boat.right));
    gain.gain.setTargetAtTime(frozen?0:.04+.17*power+(sim.belt?.035:0),ctx.currentTime,.12);
    filter.frequency.setTargetAtTime(430+power*860,ctx.currentTime,.13);
  }
  function bubble(){
    if(!sound?.on)return;
    const {ctx}=sound,osc=ctx.createOscillator(),gain=ctx.createGain(),t=ctx.currentTime;
    osc.connect(gain).connect(ctx.destination);
    osc.frequency.setValueAtTime(360,t);osc.frequency.exponentialRampToValueAtTime(860,t+.125);
    gain.gain.setValueAtTime(.09,t);gain.gain.exponentialRampToValueAtTime(.001,t+.16);
    osc.start(t);osc.stop(t+.18);
  }
  let noticeTimer;
  function toast(message,duration=1800){
    clearTimeout(noticeTimer);
    $('notice').hidden=!message;
    put('notice',message);
    if(message)noticeTimer=setTimeout(()=>$('notice').hidden=true,duration);
  }

  const joy = $('joystick'), knob = $('joystickKnob');
const arrowKeys = ['ArrowLeft', 'ArrowRight', 'ArrowDown', 'ArrowUp'];
const arrows = new Set();
let pointer = null, steer = 0, throttle = 0;

function aim(horizontal, vertical) {
  const length = Math.hypot(horizontal, vertical);
  const scale = length > .12 ? (Math.min(length, 1) - .12) / (.88 * length) : 0;
  steer = horizontal * scale;
  throttle = vertical * scale;
  const travel = (joy.clientWidth || 0) * .32;
  knob.style.transform = `translate(${steer * travel}px, ${-throttle * travel}px)`;
}
function resetJoystick() {
  const captured = pointer;
  pointer = null;
  arrows.clear();
  aim(0, 0);
  if (captured !== null && joy.hasPointerCapture(captured)) joy.releasePointerCapture(captured);
}
function aimPointer(event) {
  const bounds = joy.getBoundingClientRect();
  const radius = bounds.width * .32;
  const horizontal = (event.clientX - bounds.left - bounds.width / 2) / radius;
  const vertical = (bounds.top + bounds.height / 2 - event.clientY) / radius;
  aim(Math.abs(horizontal) <= .5 * Math.abs(vertical) ? 0 : horizontal, vertical);
}
function aimKeys() {
  aim(Number(arrows.has('ArrowRight')) - Number(arrows.has('ArrowLeft')),
      Number(arrows.has('ArrowUp')) - Number(arrows.has('ArrowDown')));

}

  $('sound').onclick=toggleAudio;
  $('stop').onclick=stop;
  $('pause').onclick=()=>pause(true);
  $('resume').onclick=()=>sim.done?reset():pause(false);
  let binCount=-1, binUntil=-1, nextBinFrame=0;
  function binFrame(){
    const changed=binCount!==sim.count;
    const falling=sim.trash.some(item=>item.progress>=.76);
    if(falling || (changed && sim.count)){
      $('binPeek').classList.toggle('at-right',sim.boat.x < -.25*sim.w);
      binUntil=sim.time+2.3;
    }
    $('binPeek').hidden=sim.paused||sim.done||sim.time>=binUntil;
    if(!changed && (!falling || sim.time<nextBinFrame))return null;
    binCount=sim.count;
    nextBinFrame=sim.time+1/20;
    set('inspectBin','aria-label','Xem thùng rác, đã gom '+sim.count+' trên '+sim.capacity+' món');
    return $('binView');
  }
  const layerButtons=document.querySelectorAll('[data-layer]');
  function showLayer(layer){
    for(const button of layerButtons)button.setAttribute('aria-pressed',String(+button.dataset.layer===layer));
    river.draw(sim,{binCanvas:$('binDetail'),layer});
    const inventory=sim.cargo.filter(item=>sim.inLayer(item,layer));
    const cans=inventory.filter(item=>item.type==='can').length;
    const bags=inventory.filter(item=>item.type==='bag').length;
    const bottles=inventory.length-cans-bags;
    put('binSummary',sim.count ? bottles+' chai · '+cans+' lon · '+bags+' túi' :
      sim.trash.some(item=>item.progress>=.8) ? 'Rác đang rơi vào thùng.' : 'Thùng đang trống.');
  }
  for(const button of layerButtons)button.onclick=()=>showLayer(+button.dataset.layer);
  function inspectBin(){
    release();
    put('binTitle','Bên trong thùng · '+sim.count+' / '+sim.capacity);
    $('binLayers').hidden=sim.count<=6;
    showLayer(0);
    $('binDialog').showModal();
  }
  $('inspectBin').onclick=$('binPeek').onclick=$('inspectEnd').onclick=inspectBin;
  $('help').onclick=()=>{release();$('guide').showModal()};
  $('reset').onclick=()=>{release();$('restart').showModal()};
  $('confirmReset').onclick=()=>{$('restart').close();reset()};
  document.querySelectorAll('[data-dismiss]').forEach(el=>el.onclick=()=>el.closest('dialog').close());
  document.querySelectorAll('dialog').forEach(dialog=>dialog.onclick=e=>{
    if(e.target!==dialog)return;
    const r=dialog.getBoundingClientRect();
    if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)dialog.close();
  });
  function wide(active){
    document.body.classList.toggle('fullscreen',active);
    changeIcon('expand',active?'shrink':'expand',active?'Thoát toàn màn hình':'Toàn màn hình');
  }
  function exitWide(){
    wide(false);
    if(document.fullscreenElement)document.exitFullscreen().catch(()=>{});
  }
  document.addEventListener('fullscreenchange',()=>wide(!!document.fullscreenElement));
  $('expand').onclick=()=>{
    if(document.body.classList.contains('fullscreen'))exitWide();
    else {
      wide(true);
      document.documentElement.requestFullscreen?.().catch(()=>{});
    }
  };

  // Bind the KHKT dashboard directly to the simulated boat, without an ESP32 connection.
  const camera=bindCamera(sim,river,toast);
  const qa=selector=>[...document.querySelectorAll(selector)];
  const modal=()=>!!document.querySelector('dialog[open]');
  const routeLabel={straight:'Đang chạy thẳng',pause:'Tạm dừng trước khi xoay',turn:'Đang xoay phải'};
  const pressed=(id,active)=>set(id,'aria-pressed',active);
  const manual=()=>current==='manual'&&!sim.paused&&!sim.done;
  let current='manual',lastTarget=null,lockedAt=0,beep=false,vibrate=false,alertAudio;
  let ledCount=9;
  try{ledCount=Number(localStorage.getItem('riverbot.ledCount'))||9}catch{}
  ledCount=window.boatFittings.count(ledCount);
  sim.ledCount=ledCount;
  $('ledCount').value=ledCount;
  $('ledCount').max=3200;
  $('ledCount').disabled=$('saveLedCount').disabled=false;
  $('saveLedCount').onclick=()=>{
    if(!$('ledCount').reportValidity())return;
    ledCount=Number($('ledCount').value);
    sim.ledCount=ledCount;
    dirty=true;
    try{localStorage.setItem('riverbot.ledCount',ledCount)}catch{}
    put('ledCountInfo','Đã lưu '+ledCount+' bóng LED cho mô phỏng.');
  };
  put('redText','LED đỏ ngoài đã tắt trong cấu hình');
  put('mode','Đầu ra mô phỏng · Không kết nối ESP32');
  put('conveyorMode','Băng tải dùng jumper ENA: khi bật sẽ chạy toàn tốc.');
  put('detector','Nhận diện rác mô phỏng theo vị trí vật nổi trên sông.');
  function setLed(rgb){
    sim.rgb=rgb;
    sim.light=rgb!=='off';
    for(const el of qa('[data-rgb]'))el.setAttribute('aria-pressed',el.dataset.rgb===rgb);
    put('ledMessage','');
    dirty=true;
  }
  for(const el of qa('[data-rgb]'))el.onclick=()=>{
    setLed(el.dataset.rgb);
    put('ledMessage',sim.light?'Đã bật dải '+ledCount+' bóng LED · '+el.textContent:'Đã tắt LED.');
  };
  $('binVibration').onclick=()=>{
    if(!navigator.vibrate){put('message','Trình duyệt không hỗ trợ rung.');return}
    vibrate=!vibrate;
    if(vibrate)navigator.vibrate(80);
    pressed('binVibration',vibrate);
    put('binVibration',vibrate?'Tắt rung':'Bật rung');
  };
  function playAlert(){
    if(!beep||!alertAudio)return;
    const osc=alertAudio.createOscillator(),g=alertAudio.createGain(),t=alertAudio.currentTime;
    osc.frequency.value=740;
    g.gain.setValueAtTime(.09,t);g.gain.exponentialRampToValueAtTime(.001,t+.45);
    osc.connect(g).connect(alertAudio.destination);osc.start(t);osc.stop(t+.46);
  }
  $('binSound').onclick=()=>{
    const Audio=window.AudioContext||window.webkitAudioContext;
    if(!Audio){put('message','Trình duyệt không hỗ trợ âm báo.');return}
    beep=!beep;pressed('binSound',beep);
    put('binSound',beep?'Tắt âm báo':'Bật âm báo');
    if(beep){alertAudio ||= new Audio();alertAudio.resume();playAlert()}
  };
  function announce(type,value){
    if(type==='hint')toast(value);
    if(type==='pickup')bubble();
    if(type==='end'){
      if(sim.count===sim.capacity){
        playAlert();
        if(vibrate)navigator.vibrate?.([180,150,180]);
      }
      release();toast('');current='stop';setLed('off');sync();
    }
  }
  function sync(){
    dirty=true;
    const frozen=sim.paused||sim.done;
    for(const id of ['manual','auto','route']){
      pressed(id,current===id);
      $(id).disabled=frozen||current===id;
    }
    $('straightSeconds').disabled=$('turnSeconds').disabled=frozen||current==='route';
    $('speed').value=sim.speed;
    $('speed').disabled=frozen;
    put('speedText',sim.speed+'%');
    set('joystick','aria-disabled',!manual());
    qa('[data-drive],#conveyorOn,#conveyorOff,#neutral').forEach(el=>el.disabled=!manual());
    pressed('conveyorOn',sim.belt);
    $('conveyorOn').classList.toggle('running',sim.belt&&manual());
    qa('[data-rgb]').forEach(el=>el.disabled=frozen);
    const filled=sim.count===sim.capacity;
    $('clear').disabled=!sim.done;
    $('binAlert').hidden=!filled;
    $('binClear').hidden=$('binClear').disabled=!filled;
    $('clearNote').hidden=!sim.done;
    put('clearNote',filled?'Đã đầy rác cần được xử lí ! Xóa lỗi để bắt đầu lượt mới.':'Hết pin mô phỏng. Xóa lỗi để bắt đầu lượt mới.');
    $('simStatus').classList.toggle('idle',sim.paused||sim.power<=0||current==='stop');
    $('simStatus').querySelector('span').textContent=sim.done?(sim.power<=0?'Hết pin':'Hoàn thành'):sim.paused?'Đã tạm dừng':current==='stop'?'Đã dừng':'Đang hoạt động';
    $('overlay').hidden=!frozen;
    $('inspectEnd').hidden=!sim.count;
    if(frozen){
      $('overlayIcon').innerHTML=icon(filled?'check':sim.done?'battery':'pause');
      put('overlayTitle',filled?'Đã làm sạch dòng sông!':sim.done?'Thuyền đã hết pin':'Đã tạm dừng');
      $('overlayMessage').hidden=!sim.done;
      put('overlayMessage','Đã gom '+sim.count+'/'+sim.capacity+' món rác trong '+minutes(sim.time));
      put('resume',sim.done?'Chạy lại':'Tiếp tục');
    }
    $('autoNote').hidden=!!sim.route;
    put('autoNote',(sim.auto?'Thuyền tìm và thu liên tục. Giữ trang mở. ':'')+'Camera có thể bỏ sót bờ và vật cản. Luôn sẵn sàng nhấn Dừng tất cả.');
    put('conveyorState',sim.belt?(sim.auto?'Đã phát lệnh chạy':'Đang chạy'):'Đang tắt');
    put('message',current==='stop'?'Đã dừng. Chọn chế độ để chạy lại.':sim.auto?'Thuyền đang tự động thu gom.':current==='route'?'Đang chạy theo thời gian đã đặt.':'Đang điều khiển bằng tay.');
  }

  function reset(){
    release();toast('');sim.reset();current='manual';
    binCount=binUntil=-1;nextBinFrame=0;
    $('straightSeconds').value=10;$('turnSeconds').value=4;
    camera.reset();setLed('off');sync();
  }
  function pause(value){
    if(sim.done)return;
    release();sim.paused=value;sync();
  }
  function release(){resetJoystick()}
  function stop(){
    release();sim.stop();current='stop';setLed('off');
    if(!sim.done&&!sim.paused)toast('Đã dừng tất cả');
    sync();
  }
  function mode(value){
    if(value==='route'){
      for(const id of ['straightSeconds','turnSeconds']){
        if(!$(id).checkValidity()){
          $(id).closest('details').open=true;
          $(id).reportValidity();return;
        }
      }
    }
    release();sim.stop();setLed('off');
    current=value;
    if(value==='route')sim.runRoute(+$('straightSeconds').value,+$('turnSeconds').value);
    else sim.setAuto(value==='auto');
    sync();
  }
  function belt(on){
    if(!manual())return;
    sim.belt=on;sync();
  }
  $('manual').onclick=()=>mode('manual');
  $('auto').onclick=()=>mode('auto');
  $('route').onclick=()=>mode('route');
  $('clear').onclick=$('binClear').onclick=reset;
  $('neutral').onclick=release;
  $('conveyorOn').onclick=()=>belt(true);
  $('conveyorOff').onclick=()=>belt(false);
  $('speed').oninput=e=>{
    sim.speed=Number(e.target.value);put('speedText',sim.speed+'%');
  };
  $('speed').onpointerup=e=>e.target.blur();
  joy.onpointerdown=e=>{
    if(!manual()||e.button!==0)return;
    e.preventDefault();resetJoystick();pointer=e.pointerId;
    joy.focus({preventScroll:true});joy.setPointerCapture(pointer);aimPointer(e);
  };
  joy.onpointermove=e=>{if(e.pointerId===pointer)aimPointer(e)};
  joy.onpointerup=joy.onpointercancel=joy.onlostpointercapture=e=>{if(e.pointerId===pointer)release()};
  joy.oncontextmenu=e=>e.preventDefault();
  const directions={forward:'ArrowUp',left:'ArrowLeft',right:'ArrowRight',back:'ArrowDown'};
  for(const btn of qa('[data-drive]')){
    const dir=directions[btn.dataset.drive];
    btn.onpointerdown=e=>{
      if(!manual()||e.button!==0)return;
      e.preventDefault();if(pointer!==null)release();
      btn.setPointerCapture(e.pointerId);arrows.add(dir);aimKeys();
    };
    btn.onpointerup=btn.onpointercancel=btn.onlostpointercapture=()=>{if(arrows.delete(dir))aimKeys()};
    btn.oncontextmenu=e=>e.preventDefault();
  }
  const keymap={KeyW:'ArrowUp',KeyA:'ArrowLeft',KeyD:'ArrowRight',KeyS:'ArrowDown'};
  document.addEventListener('keydown',e=>{
    if(modal()||e.altKey||e.metaKey||e.ctrlKey)return;
    if(e.code==='Escape'&&document.body.classList.contains('fullscreen')){exitWide();return}
    if(e.code==='Space'&&e.target!==$('resume')){
      e.preventDefault();if(!e.repeat)stop();return;
    }
    if(e.target.matches('input,select,textarea'))return;
    if(e.code==='KeyP'&&!e.repeat) {pause(!sim.paused);return}
    if(!manual())return;
    if(e.code==='KeyB'&&!e.repeat)belt(!sim.belt);
    if(e.code==='KeyL'&&!e.repeat)setLed(sim.light?'off':'white');
    const code=keymap[e.code]||e.code;
    if(arrowKeys.includes(code)){
      e.preventDefault();
      if(!e.repeat){if(pointer!==null)release();arrows.add(code);aimKeys()}
    }
  });
  document.addEventListener('keyup',e=>{if(arrows.delete(keymap[e.code]||e.code))aimKeys()});
  window.addEventListener('blur',release);
  document.addEventListener('visibilitychange',()=>{
    release();
    if(document.hidden&&!sim.done&&!sim.paused&&(sim.auto||sim.route||sim.belt||sim.light||sim.boat.velocity>.01))stop();
    audioFrame(document.hidden||modal()||sim.paused||sim.done);prev=performance.now();
  });
  function hud(){
    const b=sim.boat;
    put('time',minutes(sim.time));put('velocity',b.velocity.toFixed(1));
    const percent=Math.ceil(sim.power)+'%';
    put('power',percent);
    put('battery','Pin · '+percent+' · '+(10.8+.018*sim.power).toFixed(2)+' V (mô phỏng)');
    set('battery','data-alert',sim.power<20);
    set('charge','width',(sim.power*.13).toFixed(1));
    $('powerIcon').style.color=sim.power<20?'#ffae6f':'';
    put('count',String(sim.count));
    put('cycles',String(sim.count+sim.trash.filter(obj=>obj.progress>=0).length));
    $('needle').style.transform='rotate('+(Math.PI-b.yaw)+'rad)';
    let note='Thuyền chạy một lượt rồi dừng, không tự tránh vật cản. Quãng đường và góc xoay ước tính theo thời gian.';
    if(sim.route){
      note=(sim.route.phase==='straight'&&sim.route.blocked?'Đã chạm bờ':routeLabel[sim.route.phase])+' · '+sim.route.remaining.toFixed(1)+' giây. Giữ trang mở. Thuyền tự dừng sau một vòng.';
    }else if(sim.routeFinished)note='Đã hoàn thành một lượt và dừng.';
    put('routeNote',note);
    const mark=sim.target;
    if(mark!==lastTarget){lastTarget=mark;lockedAt=sim.time+.25}
    const locked=mark&&sim.time>=lockedAt;
    $('target').hidden=!mark;
    $('aiStatus').hidden=!sim.auto;
    $('lockStatus').hidden=!sim.auto||!camera.active;
    $('aiArea').hidden=!sim.auto||!camera.active;
    let projected=null;
    let state=sim.route?routeLabel[sim.route.phase]:sim.auto?'Tự động thu gom':manual()?'Bằng tay':sim.paused?'Tạm dừng':'Đã dừng';
    if(mark){
      $('target').style.left=(50+mark.x/sim.w*50)+'%';
      $('target').style.top=(50+mark.z/sim.h*50)+'%';
      $('target').classList.toggle('locked',locked);
      projected=river.projectCamera(mark.x,mark.z);
      if(projected && camera.active){
        $('marker').style.left=projected.x*100+'%';
        $('marker').style.top=projected.y*100+'%';
        set('marker','data-locked',locked);
      }
    }
    $('marker').style.display=projected&&camera.active?'block':'none';
    if(sim.auto){
      const tracking=projected&&locked;
      set('lockStatus','data-state',tracking?'locked':'search');
      put('lockText',tracking?'Đã khóa mục tiêu':mark?'Đang căn hướng':'Đang thu gom');
      put('aiResult',tracking?'Đã khóa mục tiêu':mark?'Đang căn hướng vào cửa thu':'Đang thu gom');
      set('aiStatus','data-status',tracking?'found':'search');
      put('aiFrame','Mô phỏng · '+sim.count+' / '+sim.capacity);
      put('aiAction','Băng tải đang chạy.');
    }
    put('state',state);
    put('detail','Động cơ trái '+Math.round(b.left*100)+'% · Động cơ phải '+Math.round(b.right*100)+'% · Đã gom '+sim.count+' / '+sim.capacity);
  }

  let prev=performance.now(),audioTick=0;
  function frame(now){
    let dt=Math.min(.15,Math.max(0,(now-prev)*.001));
    prev=now;
    const frozen=modal()||sim.paused||sim.done||document.hidden;
    if(!frozen){
      while(dt>.00001){
        const step=Math.min(dt,1/60);
        sim.step(step,throttle,steer);
        dt-=step;
      }
      if(current==='route'&&!sim.route){current='stop';setLed('off');sync();toast('Đã hoàn thành một lượt và dừng.')}
      dirty=true;
    }
    if(now-audioTick>100){audioFrame(frozen);audioTick=now}
    if(dirty){
      river.draw(sim,{binCanvas:binFrame()});
      camera.tick();
      hud();
      dirty=false;
    }
    requestAnimationFrame(frame);
  }
  setLed('off');sync();
  requestAnimationFrame(frame);
})();
