import test from 'node:test';
import assert from 'node:assert/strict';
import {newRun,enterRoom,advance,choices,nextRoom,readAdventure,saveAdventure,rooms} from '../src/adventure.js';
import {ENEMIES,BOSSES} from '../src/enemies.js';
import {sanitizeProfile} from '../src/progression.js';

function play(g,seconds,held=[],press=[]){
  const keys=new Set(held);
  for(let i=0;i<Math.round(seconds*120);i++)advance(g,keys,new Set(i?[]:press),1/120);
}

test('Bellfall room checkpoints reconstruct the same platforms, guards and vents',()=>{
  const run={...newRun('hard'),room:4,items:[1,3,6,4]};
  const a=enterRoom(run);
  const b=enterRoom(JSON.parse(JSON.stringify(run)));
  assert.deepEqual(a,b);
  assert.ok(a.vents.length);
  assert.equal(sanitizeProfile({selection:{mode:'adventure'}}).selection.mode,'adventure');
  assert.equal(new Set(choices()).size,3);
});

test('double jump, roll cooldown, healing and fall recovery',()=>{
  const g=enterRoom(newRun('normal'));
  play(g,.25,[],['jump']);
  const y=g.player.y;
  play(g,.15,[],['jump']);
  assert.ok(g.player.y<y-20);
  assert.equal(g.player.jumps,0);
  play(g,.2,[],['roll']);
  assert.ok(g.player.safe>0);
  play(g,.1,[],['roll']);
  assert.equal(g.player.roll,0);
  g.player.y=270;
  play(g,.02);
  assert.equal(g.run.hp,88);
  assert.equal(g.player.y,211);
  play(g,.02,[],['heal']);
  assert.equal(g.run.hp,100);
  assert.equal(g.run.charges,0);
});

test('gates require a clear and relics carry through the six rooms',()=>{
  let run={...newRun('normal'),seed:451};
  for(let i=0;i<rooms.length;i++){
    const g=enterRoom(run);
    if(!g.boss){
      g.player.x=g.gate;g.player.y=g.gateY;
      play(g,.02);
      assert.equal(g.phase,'play');
    }
    for(const foe of [...g.foes]){
      g.player.x=foe.x-18;g.player.y=foe.y;
      g.player.vy=0;g.player.dir=1;
      for(let n=0;n<35&&foe.hp>0;n++){
        g.player.y=foe.y;g.player.vy=0;
        play(g,.15,['strike']);
      }
      assert.ok(foe.hp<=0);
    }
    if(g.boss){
      assert.equal(g.phase,'won');
    }else{
      g.player.x=g.gate;g.player.y=g.gateY;
      play(g,.02);
      assert.equal(g.phase,'reward');
      run=nextRoom(g.run,0);
      assert.equal(run.items.length,i+1);
    }
  }
});

test('death ends the room and a fresh run has no relics',()=>{
  const g=enterRoom(newRun('normal'));
  g.run.hp=1;
  g.player.y=270;
  play(g,.05);
  assert.equal(g.phase,'dead');
  assert.equal(g.run.hp,0);
  assert.deepEqual(newRun('normal').items,[]);
});


test('Bellfall uses roster enemies throughout the route',()=>{
  const run={...newRun('normal','madoka','goddess'),seed:451};
  for(let room=0;room<rooms.length;room++){
    const g=enterRoom({...run,room});
    assert.equal(g.appearance.hero.id,'madoka');
    assert.equal(g.appearance.outfit.id,'goddess');
    for(const foe of g.foes){
      const source=ENEMIES[foe.archetype]||BOSSES[foe.archetype];
      assert.ok(source,foe.archetype);
      assert.equal(source.name,foe.name);
    }
    if(g.boss)assert.equal(g.foes[0].archetype,'ryuma');
  }
});

test('legacy checkpoints pick up the equipped hero and later retain that selection',context=>{
  const data=new Map();
  const storage={getItem:key=>data.get(key),setItem:(key,value)=>data.set(key,value)};
  const previous=Object.getOwnPropertyDescriptor(globalThis,'localStorage');
  Object.defineProperty(globalThis,'localStorage',{value:storage,configurable:true});
  context.after(()=>{
    if(previous)Object.defineProperty(globalThis,'localStorage',previous);
    else delete globalThis.localStorage;
  });
  const legacy={seed:451,difficulty:'normal',room:1,hp:60,charges:1,kills:8,items:[1]};
  assert.ok(saveAdventure(legacy));
  const adopted=readAdventure('madoka','goddess');
  assert.deepEqual(adopted,{...legacy,heroId:'madoka',skin:'goddess'});
  assert.ok(saveAdventure(adopted));
  assert.deepEqual(readAdventure('erza','default'),adopted);
});
