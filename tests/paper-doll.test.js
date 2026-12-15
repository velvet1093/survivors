import test from 'node:test';
import assert from 'node:assert/strict';
import {CHARACTERS} from '../src/game.js';
import {SKINS} from '../src/skins.js';
import {paperHero,paperSvg} from '../src/paper-art.js';

test('every lobby outfit uses articulated pieces and distinct art',()=>{
  for(const hero of CHARACTERS){
    const seen=new Set();
    for(const skin of SKINS[hero.id]){
      const state={skin:skin.id,form:hero.id==='erza'?3:0};
      const frame=paperHero(hero.id,state);
      const label=hero.id+' '+skin.id;
      assert.ok(frame.pieces?.length,label);
      const art=paperSvg(frame);
      assert.doesNotMatch(art,/NaN|undefined/,label);
      // Pilots can wear different outfits alongside the same unit.
      if(hero.id!=='shinji')assert.ok(!seen.has(art),label);
      seen.add(art);
      const walking=paperHero(hero.id,{...state,frame:1,moving:true});
      assert.notEqual(paperSvg(walking),art,label);
    }
  }
});
