import {advance,adventureBoss,adventureHero,choices,enterRoom,newRun,nextRoom,readAdventure,relics,rooms,saveAdventure} from './adventure.js';
import {drawAdventure} from './adventure-art.js';
import './adventure.css';

export function adventureLobby(host,{heroId,skin,launch}){
  const saved=readAdventure(heroId,skin);
  const {hero,outfit}=adventureHero(heroId,skin);
  const savedLook=saved&&adventureHero(saved.heroId,saved.skin);
  host.querySelector('.shell').classList.add('bellfall-menu');
  host.querySelector('.difficulty-picker p').textContent='Sets enemy health, damage and speed for new adventures.';
  host.querySelector('.difficulty-picker').insertAdjacentHTML('afterend',`
    <section class="bellfall-banner">
      <div><span>ADVENTURE &nbsp; / &nbsp; ACTION PLATFORMER</span>
      <h2>Bellfall</h2>
      <p>Clear six shifting ruins with your chosen hero. Defeat every enemy, enter the gate, and choose a relic.</p>
      <p>Selected for a new run <strong>${hero.name} · ${outfit.name}</strong></p>
      ${saved?`<p>Checkpoint <strong>${savedLook.hero.name} · ${savedLook.outfit.name}</strong></p>`:''}
      <p>Progress saves on this device at the start of each room. Death ends the run.</p>
      <button id="bellfall-play" type="button">${saved?'Continue · '+rooms[saved.room]+' · '+saved.difficulty:'Start adventure'}</button>
      ${saved?'<button id="bellfall-new" type="button">New run</button>':''}
      <a href="#character-select">Choose hero or outfit</a></div>
    </section>`);
  host.querySelector('#bellfall-play').onclick=()=>launch(saved);
  const fresh=host.querySelector('#bellfall-new');
  if(fresh)fresh.onclick=()=>{
    if(window.confirm('Replace your Bellfall checkpoint with a new run?'))launch(null);
  };
}

const bindings={
  KeyA:'left',ArrowLeft:'left',KeyD:'right',ArrowRight:'right',
  Space:'jump',KeyW:'jump',ArrowUp:'jump',KeyJ:'strike',KeyX:'strike',
  KeyK:'roll',ShiftLeft:'roll',ShiftRight:'roll',KeyQ:'heal'
};

export function playAdventure(host,{saved,difficulty,heroId,skin,onExit,audioPlayer,reduced}){
  const audio=effect=>audioPlayer.effect(effect);
  const events=new AbortController();
  const listen=(target,type,handler)=>target.addEventListener(type,handler,{signal:events.signal});
  let g=enterRoom(saved||newRun(difficulty,heroId,skin));
  const heroName=g.appearance.hero.name;
  let durable=saveAdventure(g.run);
  let last=performance.now(),frame,elapsed=0;
  const controls=new Map(),tap=new Set();
  host.innerHTML=`<section class="bellfall-game" aria-label="Bellfall adventure">
    <canvas aria-label="Side-scrolling platform adventure"></canvas>
    <div class="bellfall-hud">
      <div class="bf-vitals"><span class="bf-hero">${heroName}</span><strong></strong><div><i></i></div><span class="bf-supplies"></span></div>
      <div class="bf-room"><strong></strong><span></span></div>
      <button class="bf-pause" aria-label="Pause adventure"></button>
    </div>
    <div class="bf-help">A D &nbsp; Move　 Space &nbsp; Double jump　 J &nbsp; Strike　 Shift &nbsp; Roll　 Q &nbsp; Heal　 Esc &nbsp; Pause</div>
    <div class="bf-touch"><button data-key="left" aria-label="Left"></button><button data-key="right" aria-label="Right"></button>
      <button data-key="heal">Heal</button><button data-key="roll">Roll</button><button data-key="jump">Jump</button><button data-key="strike">Strike</button></div>
    <div class="bf-overlay" hidden></div>
  </section>`;
  const find=selector=>host.querySelector(selector);
  const canvas=find('canvas'),overlay=find('.bf-overlay');
  function resize(){
    const ratio=innerWidth/innerHeight;
    canvas.width=Math.round(Math.min(570,Math.max(300,270*ratio)));
    canvas.height=Math.round(canvas.width/ratio);
    drawAdventure(canvas,g,reduced);
  }
  function updateHud(){
    const {player:p,run}=g;
    const hudKey=[run.hp,run.charges,run.room,p.recovery.toFixed(1),g.foes.length,g.foes.every(e=>e.x<p.x-40),g.foes.every(e=>e.x>p.x+40)].join(':');
    if(g.hudKey===hudKey)return;
    g.hudKey=hudKey;
    find('.bf-vitals strong').textContent=run.hp+' / '+p.max+' HP';
    find('.bf-vitals i').style.width=(run.hp/p.max*100)+'%';
    find('.bf-supplies').textContent='Flask × '+run.charges+'  ·  '+(p.recovery?'Roll '+p.recovery.toFixed(1)+'s':'Roll ready');
    find('.bf-room strong').textContent=(run.room+1)+' / '+rooms.length+'   '+rooms[run.room];
    let goal=g.boss?adventureBoss.name:g.foes.length+' left';
    if(!g.foes.length)goal='Enter the gate ›';
    else if(g.foes.every(e=>e.x<g.player.x-40))goal='‹ '+goal;
    else if(g.foes.every(e=>e.x>g.player.x+40))goal+=' ›';
    find('.bf-room span').textContent=goal;
  }
  function clear(){controls.clear();tap.clear();}
  function exit(){
    audioPlayer.stop();events.abort();cancelAnimationFrame(frame);onExit();
  }
  function resume(){
    clear();overlay.hidden=true;overlay.replaceChildren();g.phase='play';
    last=performance.now();elapsed=0;
  }
  function changeRoom(run){
    g=enterRoom(run);durable=saveAdventure(run);resume();updateHud();
    audio('level');
  }
  function dialog(title,description,actions){
    clear();
    audioPlayer.setScene({playing:false,paused:true});
    overlay.hidden=false;
    overlay.innerHTML=`<section role="dialog" aria-label="${title}" aria-modal="true"><small>BELLFALL &nbsp; / &nbsp; ${g.run.room+1} OF ${rooms.length}</small><h2>${title}</h2>
      <p>${description}</p><div class="bf-actions"></div></section>`;
    const group=find('.bf-actions');
    for(const [label,detail,action] of actions){
      const button=document.createElement('button');
      button.innerHTML='<strong>'+label+'</strong>'+(detail?'<span>'+detail+'</span>':'');
      button.onclick=action;
      group.append(button);
    }
    group.firstChild.focus({preventScroll:true});
  }
  function pause(){
    if(g.phase!=='play')return;
    g.phase='paused';
    const items=g.run.items.map(i=>relics[i][0]).join(' · ')||'No relics yet';
    dialog('Paused',`${items}<br>Jump twice to reach high ledges. Hold Strike to chain attacks. Roll through danger. A flask heals 45 HP.`,[
      ['Resume','',resume],
      ['Return to lobby',durable?'Resume from the start of this room.':'Storage unavailable. Leaving ends this run.',exit]
    ]);
  }
  function finish(){
    if(g.phase==='reward'){
      audio('chest');
      dialog('Choose a relic','Recover 12 HP and enter '+rooms[g.run.room+1]+'.',
        choices().map(i=>[...relics[i],()=>changeRoom(nextRoom(g.run,i))]));
      return;
    }
    const won=g.phase==='won';
    saveAdventure(null);
    audio(won?'ultimate':'hit');
    dialog(won?'The bells ring again':'Run ended',
      `${rooms[g.run.room]} · ${g.run.kills} defeated · ${g.run.items.length} relics<br>${won?'All six rooms cleared.':'A new route awaits.'}`,
      [['New run','',()=>changeRoom(newRun(g.run.difficulty,g.run.heroId,g.run.skin))],['Return to lobby','',exit]]);
  }
  function press(id,key){
    if(g.phase!=='play')return;
    controls.set(id,key);tap.add(key);
  }
  listen(window,'keydown',e=>{
    if(e.key==='Escape'||e.code==='KeyP'){
      if(!e.repeat)g.phase==='paused'?resume():pause();
      return;
    }
    if(!bindings[e.code]||g.phase!=='play')return;
    e.preventDefault();
    if(!e.repeat)press(e.code,bindings[e.code]);
  });
  listen(window,'keyup',e=>controls.delete(e.code));
  for(const button of host.querySelectorAll('[data-key]')){
    listen(button,'pointerdown',e=>{
      e.preventDefault();button.setPointerCapture(e.pointerId);
      press(e.pointerId,button.dataset.key);
    });
    for(const type of ['pointerup','pointercancel','lostpointercapture'])listen(button,type,e=>controls.delete(e.pointerId));
  }
  find('.bf-pause').onclick=pause;
  listen(window,'resize',resize);
  listen(window,'blur',pause);
  listen(document,'visibilitychange',()=>{if(document.hidden)pause();});
  function loop(now){
    if(g.phase==='play'){
      elapsed+=Math.min(.08,Math.max(0,(now-last)/1000));
      const keys=new Set(controls.values());
      while(elapsed>=1/120&&g.phase==='play'){
        advance(g,keys,tap,1/120,audio);
        tap.clear();elapsed-=1/120;
      }
      audioPlayer.setScene({playing:true,paused:false,boss:g.boss,rift:false,mapId:'bellfall'});
      audioPlayer.update(g);
      drawAdventure(canvas,g,reduced);updateHud();
      if(g.phase!=='play')finish();
    }
    last=now;
    frame=requestAnimationFrame(loop);
  }
  resize();updateHud();frame=requestAnimationFrame(loop);
}
