import {paperHero,paperSvg} from './paper-art.js';
import {pilotPixels} from './pixel-characters.js';
import {paperBow} from './paper-doll.js';
const cache=new Map();
function portraitBody(hero,skin,form,options={}){
  const state={skin,form,...options};
  if(hero.id==='lelouch'){
    return `<g transform="translate(-14 8) scale(.86)">${paperSvg(paperHero('cc',state))}</g>
      <g transform="translate(11 3) scale(.9)">${paperSvg(paperHero(hero.id,state))}</g>`;
  }
  if(hero.id==='shinji'){
    return `<g transform="translate(13 -1) scale(.95)">${paperSvg(paperHero(hero.id,state))}</g>
      <g transform="translate(-8 25) scale(.62)">${paperSvg(pilotPixels(state))}</g>`;
  }
  if(hero.id==='gojo'&&!state.moving&&!state.attack)state.pose='domain';
  return paperSvg(paperHero(hero.id,state));
}

export function profilePortrait(hero,skin){
  return portrait(hero,skin,undefined,{animated:true});
}

export function portrait(c,skin='default',form=c.id==='erza'?3:0,{animated=false}={}){
  const key=[c.id,skin,form,animated].join(':');if(cache.has(key))return cache.get(key);
  const character=portraitBody(c,skin,form);
  const weapon=c.id==='madoka'?`<g transform="translate(46 41) rotate(5) scale(-1.05 1.1) translate(-34 -38)">${paperSvg(paperBow(0,true))}</g>`:'';
  const grip=weapon?'<ellipse cx="43.4" cy="41.3" rx="1.9" ry="1.7" fill="#fff4e6"/>':'';
  let sprite=character+weapon+grip;
  if(animated){
    const poses=[{blink:true},...[0,1,2,3].map(frame=>({moving:true,frame})),{attack:true,expression:'focused'}];
    const frames=[sprite,...poses.map(pose=>portraitBody(c,skin,form,pose)+weapon+grip)];
    const strip=frames.map((body,index)=>`<g transform="translate(${index*96} 0)">${body}</g>`).join('');
    sprite=`<g class="profile-frames">${strip}</g>`;
  }
  const art=`<svg class="anime-portrait pixel-portrait" viewBox="0 0 76 88" shape-rendering="crispEdges" aria-hidden="true"><ellipse cx="38" cy="77" rx="16" ry="2" fill="#150e22" opacity=".28"/><g transform="translate(10 5)">${sprite}</g></svg>`;
  if(!animated)cache.set(key,art);
  return art;
}

export function pilotPortrait(skin='default'){return `<svg class="pilot-avatar" viewBox="10 8 38 40" shape-rendering="crispEdges" aria-hidden="true">${paperSvg(pilotPixels({skin}))}</svg>`;}
