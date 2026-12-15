import {difficultyFor} from './difficulty.js';
import {CHARACTERS} from './game.js';
import {SKINS,skinFor} from './skins.js';
import {ENEMIES,BOSSES} from './enemies.js';

export const rooms = ['Hushwater', 'The Spillway', 'Ember Gallery', 'Cinder Steps', 'The Belfry', 'Crown of Bells'];
export const relics = [
  ['Iron reed','Strike for 6 more damage.'],
  ['Wind chime','Attack 20% faster.'],
  ['Hearth seed','Gain 24 maximum HP and heal 30.'],
  ['Thirsting ivy','Recover 5 HP per kill.'],
  ['Storm glass','Send a spark through foes with each strike.'],
  ['Silk boots','Roll 25% more often.'],
  ['Sun flask','Refill your flask and add one charge.'],
  ['Echo string','Extend your reach by 13.']
];
export const adventureBoss=BOSSES.ryuma;

const encounters=[
  {guard:['gravezombie','coffincrawler'],brute:['shadowstitch'],wisp:['lanternwisp','hollowghost']},
  {guard:['possessedknight','apostlehound'],brute:['shadowstitch','vulcan'],wisp:['wingedapostle']},
  {guard:['tombsentinel','possessedknight'],brute:['shadowstitch'],wisp:['lanternwisp','hollowghost']}
];

export function adventureHero(heroId,skin){
  const hero=CHARACTERS.find(candidate=>candidate.id===heroId)||CHARACTERS[0];
  const outfit=skinFor(hero.id,skin);
  return {hero,outfit};
}

const clamp=(n,min,max)=>Math.max(min,Math.min(max,n));
const checkpoint='survivors-bellfall-v1';
const random=(min,max)=>Math.floor(Math.random()*(max-min+1))+min;

export function newRun(difficulty,heroId,skin){
  const {hero,outfit}=adventureHero(heroId,skin);
  return {seed:random(1,2147483646),difficulty:difficultyFor(difficulty).id,
    heroId:hero.id,skin:outfit.id,room:0,hp:100,charges:1,kills:0,items:[]};
}

export function readAdventure(selectedHero,selectedSkin){
  try{
    const run=JSON.parse(localStorage.getItem(checkpoint));
    if(!run || !Number.isSafeInteger(run.seed) || run.seed<1 || run.seed>2147483646 || !Number.isInteger(run.room) || !rooms[run.room] || !Array.isArray(run.items) ||
      run.items.length!==run.room || !run.items.every(i=>Number.isInteger(i)&&relics[i]) ||
      ![run.hp,run.charges,run.kills].every(n=>Number.isSafeInteger(n)&&n>=0) || !run.hp ||
      difficultyFor(run.difficulty).id!==run.difficulty)return null;
    // Versions with the courier had no hero preference. Adopt the active
    // selection on resume without losing the route, relics or current room.
    const heroId=Object.hasOwn(SKINS,run.heroId)?run.heroId:selectedHero;
    const {hero,outfit}=adventureHero(heroId,heroId===run.heroId?run.skin:selectedSkin);
    return {...run,heroId:hero.id,skin:outfit.id};
  }catch{return null;}
}

export function saveAdventure(run){
  try{
    if(run)localStorage.setItem(checkpoint,JSON.stringify(run));
    else localStorage.removeItem(checkpoint);
    return true;
  }catch{return false;}
}

export function choices(){
  const pool=relics.map((_,i)=>i);
  return Array.from({length:3},()=>pool.splice(random(0,pool.length-1),1)[0]);
}

export function nextRoom(run,item){
  const next={...run,room:run.room+1,items:[...run.items,item]};
  const max=100+24*next.items.filter(i=>i===2).length;
  next.hp=Math.min(max,next.hp+(item===2?30:12));
  if(item===6)next.charges=1+next.items.filter(i=>i===6).length;
  return next;
}

export function enterRoom(run){
  const boss=run.room===rooms.length-1;
  const difficulty=difficultyFor(run.difficulty);
  const count=id=>run.items.filter(i=>i===id).length;
  const player={x:58,y:211,vx:0,vy:0,dir:1,ground:true,jumps:2,safe:0,roll:0,
    recovery:0,attack:0,cooldown:0,combo:0,coyote:.1,buffer:0,walk:0,
    max:100+count(2)*24,damage:17+count(0)*6,range:42+count(7)*13,
    interval:.32*.8**count(1),drain:5*count(3),spark:count(4),rollTime:.88*.75**count(5)};
  // A checkpoint reconstructs the same route and opponents on resume.
  let seed=run.seed+run.room*11939;
  function roll(min,max){
    seed=(Math.imul(seed,1664525)+1013904223)>>>0;
    return min+Math.floor(seed/4294967296*(max-min+1));
  }
  const ledges=[],foes=[],loot=[],vents=[];
  function platform(x,y,w,base=false){
    const ledge={x,y,w,base};
    ledges.push(ledge);
    return ledge;
  }
  const roster=encounters[Math.floor(run.room/2)];
  let enemyIndex=0;
  function spawn(ledge,kind,offset){
    const options=roster[kind];
    const archetype=kind==='boss'?'ryuma':options[(run.seed+enemyIndex++)%options.length];
    const {color,name}=ENEMIES[archetype]||BOSSES[archetype];
    const hp=Math.round(({wisp:21,guard:37,brute:64,boss:390}[kind]+run.room*5)*difficulty.hp);
    foes.push({kind,archetype,name,color,x:ledge.x+offset,y:ledge.y-(kind==='wisp'?23:0),ledge,hp,max:hp,dir:-1,
      recovery:roll(6,14)/10,wind:0,flash:0,phase:roll(0,6),turn:0});
  }
  let last=platform(0,211,230,true);
  if(boss){
    last.w=570;
    platform(88,151,100);
    platform(363,151,104);
    platform(231,96,89);
    spawn(last,'boss',395);
  }else{
    spawn(last,'guard',181);
    platform(120,152,78);
    for(let i=1;i<=4;i++){
      const wide=run.room>0&&i%2===0;
      const gap=wide?roll(102,137):roll(34,68);
      if(wide)platform(last.x+last.w+gap/2-21,last.y-36,45);
      const x=last.x+last.w+gap;
      const y=clamp(last.y+roll(-34,32),173,219);
      last=platform(x,y,roll(139,211),true);
      const high=platform(x+roll(5,40),y-roll(54,70),roll(75,108));
      if(run.room>=2 && (i%2===1||run.room===4)){
        vents.push({x:x+last.w*.39,y,offset:roll(0,20)/10});
      }
      if(i===2||i===4)loot.push({x:high.x+high.w/2,y:high.y-10});
      spawn(last,run.room>0&&roll(1,100)<=38?'brute':'guard',last.w*.6);
      if(i<=run.room || i===2)spawn(high,'wisp',high.w/2);
    }
    last=platform(last.x+last.w+42,207,142,true);
  }
  const appearance=adventureHero(run.heroId,run.skin);
  return {run,appearance,boss,difficulty,player,ledges,foes,loot,vents,bullets:[],dust:[],time:0,
    respawn:ledges[0],width:last.x+last.w,gate:last.x+last.w-53,gateY:last.y,phase:'play'};
}

function burst(g,x,y,color,n=10){
  for(let i=0;i<n;i++)g.dust.push({x,y,color,vx:random(-65,65),vy:random(-90,15),life:random(12,39)/100});
}
function hurt(g,amount,sound){
  const p=g.player;
  if(p.safe>0||g.phase!=='play')return;
  g.run.hp=Math.max(0,g.run.hp-Math.round(amount*g.difficulty.damage));
  p.safe=.85;
  sound('hit');
  burst(g,p.x,p.y-14,'#ff6958');
  if(!g.run.hp)g.phase='dead';
}
function damage(g,enemy,amount,sound){
  if(enemy.hp<=0||g.phase!=='play')return;
  enemy.hp-=amount;
  enemy.flash=.12;
  burst(g,enemy.x,enemy.y-13,'#ffe2a5',6);
  if(enemy.hp>0)return;
  g.run.kills++;
  g.run.hp=Math.min(g.player.max,g.run.hp+g.player.drain);
  sound('kill');
  burst(g,enemy.x,enemy.y-10,'#71ffe3',19);
}

function move(g,keys,tap,dt,sound){
  const p=g.player;
  for(const k of ['safe','roll','recovery','attack','cooldown','buffer','coyote'])p[k]=Math.max(0,p[k]-dt);
  const dir=Number(keys.has('right'))-Number(keys.has('left'));
  if(dir&&!p.roll&&!p.attack)p.dir=dir;
  if(tap.has('roll')&&!p.recovery){
    p.roll=.21;p.recovery=p.rollTime;p.safe=Math.max(p.safe,.3);p.vy=0;
    sound('dash');
  }
  if(tap.has('heal')&&g.run.charges&&g.run.hp<p.max){
    g.run.charges--;
    g.run.hp=Math.min(p.max,g.run.hp+45);
    burst(g,p.x,p.y-12,'#91ffb6');sound('pickup');
  }
  if(tap.has('jump'))p.buffer=.13;
  if(p.ground)p.coyote=.09;
  if(!p.coyote&&p.jumps===2)p.jumps=1;
  if(p.buffer&&p.jumps&&!p.roll){
    p.vy=-284;p.jumps--;p.buffer=0;p.coyote=0;
    burst(g,p.x,p.y,'#c7faff',4);sound('ui');
  }
  p.vx=p.roll?p.dir*345:dir*135;
  p.x=clamp(p.x+p.vx*dt,9,g.width-9);
  p.walk+=dt*Math.abs(p.vx);
  const old=p.y;
  p.vy=p.roll?0:Math.min(410,p.vy+666*dt);
  p.y+=p.vy*dt;p.ground=false;
  for(const ledge of g.ledges){
    if(p.x<ledge.x-3||p.x>ledge.x+ledge.w+3||old>ledge.y||p.y<ledge.y||p.vy<0)continue;
    p.y=ledge.y;p.vy=0;p.ground=true;p.jumps=2;
    if(ledge.base)g.respawn=ledge;
  }
  if(p.y>268){
    p.x=g.respawn.x+22;p.y=g.respawn.y;p.vy=0;p.roll=0;p.safe=0;
    hurt(g,12,sound);
  }
  if(g.phase!=='play')return;
  for(const drop of g.loot){
    if(!drop.used&&Math.hypot(drop.x-p.x,drop.y-p.y+12)<19&&g.run.hp<p.max){
      drop.used=true;g.run.hp=Math.min(p.max,g.run.hp+18);
      burst(g,drop.x,drop.y,'#77ffb0');sound('pickup');
    }
  }
  if((keys.has('strike')||tap.has('strike'))&&!p.cooldown&&!p.roll){
    p.combo=g.time-(p.lastHit??-1)<.68?(p.combo+1)%3:0;
    p.lastHit=g.time;p.cooldown=p.interval;p.attack=Math.min(.16,p.interval);
    const hit=Math.round(p.damage*(p.combo===2?1.65:1));
    sound('dash');
    for(const e of g.foes){
      const dx=(e.x-p.x)*p.dir;
      const dy=e.y-p.y;
      if(dx>=-12 && dx<=p.range+(e.kind==='boss'?16:6)&&dy>=-38&&dy<=(e.kind==='boss'?66:34))damage(g,e,hit,sound);
    }
    if(p.spark)g.bullets.push({x:p.x,y:p.y-14,vx:285*p.dir,vy:0,ally:true,amount:9*p.spark,life:1.1});
  }
}

function enemyTurn(g,e,dt,sound){
  const {player:p,difficulty:d}=g;
  const boss=e.kind==='boss',flying=e.kind==='wisp',heavy=e.kind==='brute';
  const dx=p.x-e.x;
  const distance=Math.abs(dx);
  const range=boss?66:heavy?44:32;
  const enraged=boss&&e.hp<=e.max/2;
  e.flash=Math.max(0,e.flash-dt);
  e.attack=Math.max(0,(e.attack||0)-dt);
  e.moving=false;
  if(flying)e.y=e.ledge.y-21+Math.sin(g.time*3+e.phase)*10;
  if(e.wind>0){
    e.wind=Math.max(0,e.wind-dt);
    if(e.wind)return;
    e.attack=.22;
    if(e.ranged){
      const speed=(boss?126:98)*d.projectileSpeed;
      const y=e.y-(boss?29:10);
      const angle=Math.atan2(p.y-14-y,dx);
      const spread=boss?(enraged?3:2):0;
      for(let i=-spread;i<=spread;i++){
        const a=angle+i*.29;
        g.bullets.push({x:e.x,y,vx:Math.cos(a)*speed,vy:Math.sin(a)*speed,life:3.3,amount:boss?14:9});
      }
    }else{
      if(dx*e.dir>=-10&&distance<range+5&&Math.abs(e.y-p.y)<(boss?52:29))hurt(g,boss?24:heavy?17:11,sound);
      burst(g,e.x+e.dir*range*.65,e.y-5,'#ff7852');
    }
    e.recovery=(flying ? 1.7 : enraged ? .46 : .93)/d.attackRate;
    return;
  }
  e.recovery-=dt;
  e.dir=dx<0?-1:1;
  if(distance>(boss?540:234))return;
  if(!flying&&distance>range*.7){
    const speed=(boss?62:heavy?26:40)*d.speed;
    const x=clamp(e.x+e.dir*speed*dt,e.ledge.x+12,e.ledge.x+e.ledge.w-12);
    e.moving=x!==e.x;
    e.x=x;
  }
  if(e.recovery>0)return;
  e.ranged=flying||boss&&(distance>range||Math.abs(e.y-p.y)>48||e.turn%3===2);
  if(!e.ranged&&(distance>range||Math.abs(e.y-p.y)>32))return;
  e.turn++;
  e.wind=enraged ? .43 : (heavy||boss ? .68 : .52);
}

export function advance(g,keys,tap,dt,sound=()=>{}){
  if(g.phase!=='play')return;
  g.time+=dt;
  move(g,keys,tap,dt,sound);
  if(g.phase!=='play')return;
  for(const vent of g.vents){
    vent.cycle=(g.time+vent.offset)%3;
    const p=g.player;
    if(vent.cycle>2.35&&Math.abs(p.x-vent.x)<12&&p.y>vent.y-45&&p.y<=vent.y+2)
      hurt(g,14,sound);
  }
  for(const e of g.foes)if(e.hp>0)enemyTurn(g,e,dt,sound);
  for(const b of g.bullets){
    b.x+=b.vx*dt;b.y+=b.vy*dt;b.life-=dt;
    if(b.ally){
      const target=g.foes.find(e=>e.hp>0&&Math.abs(b.x-e.x)<14&&Math.abs(b.y-e.y+13)<19);
      if(target){damage(g,target,b.amount,sound);b.life=0;}
    }else if(Math.hypot(g.player.x-b.x,g.player.y-14-b.y)<14){
      hurt(g,b.amount,sound);b.life=0;
    }
  }
  g.dust=g.dust.filter(d=>{
    d.x+=d.vx*dt;d.y+=d.vy*dt;d.vy+=210*dt;d.life-=dt;
    return d.life>0;
  });
  g.bullets=g.bullets.filter(b=>b.life>0);
  g.foes=g.foes.filter(e=>e.hp>0);
  if(!g.foes.length&&g.phase==='play'){
    g.bullets=[];
    if(g.boss)g.phase='won';
    else if(Math.abs(g.player.x-g.gate)<22&&Math.abs(g.player.y-g.gateY)<32)g.phase='reward';
  }
}
