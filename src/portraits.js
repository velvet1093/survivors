import {paperSvg} from './paper-art.js';
import {characterPixels,pilotPixels} from './pixel-characters.js';
import {bowPixels} from './bow.js';
const cache=new Map();
function portraitBody(hero,skin,form,options={}){
  const state={skin,form,...options};
  if(hero.id==='lelouch'){
    return `<g transform="translate(-14 8) scale(.86)">${paperSvg(characterPixels('cc',state))}</g>
      <g transform="translate(11 3) scale(.9)">${paperSvg(characterPixels(hero.id,state))}</g>`;
  }
  if(hero.id==='shinji'){
    return `<g transform="translate(13 -1) scale(.95)">${paperSvg(characterPixels(hero.id,state))}</g>
      <g transform="translate(-8 25) scale(.62)">${paperSvg(pilotPixels(state))}</g>`;
  }
  if(hero.id==='gojo'&&!state.moving&&!state.attack)state.pose='domain';
  return paperSvg(characterPixels(hero.id,state));
}

export function profilePortrait(hero,skin){
  return portrait(hero,skin,undefined,{animated:true});
}

export function portrait(c,skin='default',form=c.id==='erza'?3:0,{animated=false}={}){
  const key=[c.id,skin,form,animated].join(':');if(cache.has(key))return cache.get(key);
  const character=portraitBody(c,skin,form);
  const weapon=c.id==='madoka'?`<g transform="translate(44 45) scale(.72) translate(-34 -38)">${paperSvg(bowPixels())}</g>`:'';
  let sprite=character+weapon;
  if(animated){
    const poses=[{blink:true},...[0,1,2,3].map(frame=>({moving:true,frame})),{attack:true,expression:'focused'}];
    const frames=[sprite,...poses.map(pose=>portraitBody(c,skin,form,pose)+weapon)];
    const strip=frames.map((body,index)=>`<g transform="translate(${index*96} 0)">${body}</g>`).join('');
    sprite=`<g class="profile-frames">${strip}</g>`;
  }
  const art=`<svg class="anime-portrait pixel-portrait" viewBox="0 0 76 88" shape-rendering="crispEdges" aria-hidden="true"><g fill="${c.color}" opacity=".08"><path d="M8 9h8v8H8zM62 21h6v6h-6zM6 58h5v5H6zM60 66h9v9h-9z"/></g><g fill="${c.color}" opacity=".16"><path d="M16 76h44v2H16zM21 78h34v2H21z"/></g><g transform="translate(10 5)">${sprite}</g></svg>`;
  if(!animated)cache.set(key,art);
  return art;
}

export function pilotPortrait(skin='default'){return `<svg class="pilot-avatar" viewBox="10 8 38 40" shape-rendering="crispEdges" aria-hidden="true">${paperSvg(pilotPixels({skin}))}</svg>`;}
