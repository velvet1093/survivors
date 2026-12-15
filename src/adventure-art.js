import {propSprite,WORLD_PALETTES} from './pixel-world.js';
import {hash} from './world.js';
import {drawHero,drawEnemy} from './sprites.js';

const ink='#10142c';
const stages=[
  {id:'graveyard',sky:'#1e2438',horizon:'#485768',moon:'#b6c6c9',shadow:'#2d3b4d',cover:'#1e2939'},
  {id:'eclipse',sky:'#342435',horizon:'#62454c',moon:'#da9a86',shadow:'#49313f',cover:'#302534'},
  {id:'castle',sky:'#252139',horizon:'#514359',moon:'#d4aec5',shadow:'#3c324b',cover:'#28253a'}
];
const tintByStage=new Map();

function rect(c,x,y,w,h,color){
  c.fillStyle=color;c.fillRect(Math.round(x),Math.round(y),w,h);
}
function glow(c,x,y,r,color){
  const gradient=c.createRadialGradient(x,y,0,x,y,r);
  gradient.addColorStop(0,color);gradient.addColorStop(1,'transparent');
  rect(c,x-r,y-r,r*2,r*2,gradient);
}
function prop(c,stage,type,x,y,scale,seed=0){
  const art=propSprite(stage,type,seed);
  c.drawImage(art,Math.round(x-48*scale),Math.round(y-95*scale),96*scale,115*scale);
}

function backdrop(c,stage,w,h,camera,vertical){
  // Cache the sky strips by stage. Props and silhouettes scroll at different
  // speeds, leaving the high-contrast platform edges easy to track.
  const key=stage.id+':'+h;
  let bands=tintByStage.get(key);
  if(!bands){
    const shading=document.createElement('canvas');
    shading.width=1;
    shading.height=h;
    const pixel=shading.getContext('2d');
    const ramp=pixel.createLinearGradient(0,0,0,h);
    ramp.addColorStop(0,stage.sky);
    ramp.addColorStop(.65,stage.horizon);
    ramp.addColorStop(1,stage.cover);
    rect(pixel,0,0,1,h,ramp);
    bands=shading;
    if(tintByStage.size>8)tintByStage.clear();
    tintByStage.set(key,bands);
  }
  c.drawImage(bands,0,0,w,h);
  const moonX=Math.round(w*.72-camera*.045);
  const moonY=Math.round(vertical+67);
  for(let y=-19;y<=19;y++){
    const half=Math.floor(Math.sqrt(400-y*y));
    rect(c,moonX-half,moonY+y,half*2,1,stage.moon);
    if(y%3===0)rect(c,moonX-half,moonY+y,half*.65,1,stage.horizon+'58');
  }
  for(let i=0;i<42;i++){
    const x=(i*101+w*2-Math.round(camera*.07))%w;
    const y=12+(i*23)%Math.max(35,moonY+18);
    if(hash(i,4)>.35)rect(c,x,y,i%4===0?2:1,1,stage.moon+'75');
  }
  for(let i=0;i<Math.ceil((w+camera*.16)/24)+1;i++){
    const x=i*24-Math.round(camera*.16);
    const ridge=vertical+154+Math.round(hash(i,21)*23+Math.sin(i*.41)*19);
    rect(c,x,ridge,25,h-ridge,stage.shadow);
  }
  const distance=camera*.32;
  c.save();
  c.globalAlpha=.52;
  for(let i=Math.floor(distance/113)-1;i<=Math.ceil((distance+w)/113);i++){
    const x=i*113-distance+Math.round(hash(i,8)*38);
    const y=vertical+189+Math.round(hash(i,17)*26);
    const type=['gate','tree','rock'][((i%3)+3)%3];
    const size=.87+hash(i,77)*.57;
    prop(c,stage,type,x,y,size,type==='rock'?.95:.45);
  }
  c.restore();
}

function platform(c,l,stage,floor){
  const {x,y,w,base}=l;
  const palette=WORLD_PALETTES[stage.id];
  const depth=base?Math.max(12,floor-y):12;
  rect(c,x,y,w,depth,ink);
  for(let j=4;j<depth;j+=9){
    for(let i=j%2?0:-8;i<w;i+=17){
      const left=Math.max(i,0);
      const right=Math.min(i+16,w-1);
      const blockWidth=right-left;
      if(blockWidth<1)continue;
      const tone=hash(x+i,y+j);
      rect(c,x+left,y+j,blockWidth,Math.min(8,depth-j),tone>.58?palette.deep:stage.cover);
      rect(c,x+left,y+j,blockWidth,1,palette.edge+'66');
      if(tone>.72&&blockWidth>3)rect(c,x+left+2,y+j+3,Math.min(7,blockWidth-2),1,palette.ground);
    }
  }
  rect(c,x,y,w,4,palette.edge);
  rect(c,x,y,w,1,palette.stone);
  for(let i=2;i<w-5;i+=5){
    const detail=hash(x+i,y);
    if(detail>.48)rect(c,x+i,y-1,3+(i%3),2,palette.leaf[1]);
    if(detail>.8)rect(c,x+i+1,y-3,2,2,palette.leaf[2]);
  }
  if(base){
    prop(c,stage,'lantern',x+19,y,.63,.25);
    if(w>150)prop(c,stage,'rock',x+w-17,y,.64,.45);
  }
}

function hero(c,g,reduced){
  const {player:p,appearance:{hero:character,outfit},time}=g;
  const alpha=p.safe>0&&!reduced&&Math.floor(time*16)%2?.58:1;
  c.save();
  if(p.roll){
    c.translate(p.x,p.y);
    if(!reduced)c.rotate((p.roll/.21-.5)*p.dir*.65);
    c.scale(1.12,.65);
    c.translate(-p.x,-p.y);
  }
  drawHero(c,{
    id:character.id,skin:outfit.id,form:character.id==='erza'?3:0,
    facing:p.dir,aimAngle:p.dir===1?0:Math.PI,walk:p.walk*.24,moving:!!p.vx,
    attackTimer:p.attack,hurtTimer:p.safe>.45?p.safe:0,reducedMotion:reduced
  },p.x,p.y,time,alpha,.82);
  c.restore();
  if(!p.attack)return;
  c.save();
  c.translate(p.x+5*p.dir,p.y-15);
  c.scale(p.dir,1);
  const angle=(.08-p.attack)*7;
  if(!reduced)c.rotate(p.combo===1?-angle:angle);
  c.beginPath();c.arc(0,0,p.range-5,-.68,.68);
  c.arc(0,0,p.range-11,.68,-.68,true);c.fillStyle=p.combo===2?'#ffdf79':character.color;c.fill();
  c.restore();
}

function foe(c,e,time,reduced){
  const boss=e.kind==='boss',heavy=e.kind==='brute',flying=e.kind==='wisp';
  const radius=boss?25:heavy?15:flying?10:12;
  if(e.wind){
    if(!e.ranged){
      const range=boss?66:heavy?44:32;
      const x=e.dir===1?e.x:e.x-range;
      rect(c,x,e.y-13,range,13,'#ec545446');
      rect(c,x,e.y-1,range,1,'#ff9f80');
    }
    rect(c,e.x-1,e.y-radius*2.8-9,2,4,'#ffdf79');
    rect(c,e.x-1,e.y-radius*2.8-3,2,2,'#ffdf79');
  }
  drawEnemy(c,{
    ...e,r:radius,hit:e.flash,facing:e.dir,windup:e.wind,
    attackAnim:e.attack>0?.85:e.wind>0?.25:0,
    enraged:boss&&e.hp<=e.max/2,maxHp:e.max,boss
  },time,reduced);
}
function gate(c,g){
  const x=g.gate,y=g.gateY,open=!g.foes.length;
  const color=open?'#8effde':'#db8756';
  rect(c,x-17,y-43,34,43,ink);rect(c,x-11,y-49,22,8,ink);
  for(const side of [-1,1]){
    rect(c,x+side*14-2,y-41,4,41,'#47597e');
    rect(c,x+side*14-1,y-38,2,37,color);
  }
  glow(c,x,y-20,28,open?'#4affc8ad':'#ff7e4333');
  if(open){
    for(let i=-5;i<=5;i++)rect(c,x+4-Math.abs(i),y-20+i,3,1,color);
  }else{
    rect(c,x-4,y-23,8,7,color);rect(c,x-2,y-26,5,3,color);
  }
}

export function drawAdventure(canvas,g,reduced){
  const c=canvas.getContext('2d'),w=canvas.width,h=canvas.height;
  const camera=Math.max(0,Math.min(g.width-w,Math.round(g.player.x-w*.39)));
  c.imageSmoothingEnabled=false;
  const stage=stages[Math.floor(g.run.room/2)];
  const vertical=Math.max(Math.round((h-270)*.48),Math.round(82-g.player.y));
  backdrop(c,stage,w,h,camera,vertical);
  c.save();
  c.translate(-camera,vertical);
  for(let i=0;i<70;i++){
    const x=(i*97+(reduced?0:g.time*4))%g.width;
    const y=(i*53-(reduced?0:g.time*9)%254+254)%254;
    rect(c,x,y,1,1,'#ffefacbd');
  }
  for(const l of g.ledges)if(l.x+l.w>=camera&&l.x<=camera+w)platform(c,l,stage,h-vertical+5);
  for(const v of g.vents){
    rect(c,v.x-11,v.y-2,22,5,'#763947');
    for(let i=-8;i<=8;i+=4){
      rect(c,v.x+i,v.y-2,2,4,'#ffb257');
      if(v.cycle>2.35){
        const height=40+Math.sin(g.time*20+i)*5;
        rect(c,v.x+i-1,v.y-height,4,height,'#ff623b');
        rect(c,v.x+i,v.y-height*.72,2,height*.72,'#ffe171');
      }else if(v.cycle>1.55){
        glow(c,v.x+i,v.y-6,12,'#ff603b99');
        rect(c,v.x+i,v.y-6-Math.floor((v.cycle*15+i)%10),1,4,'#ffc554');
      }
    }
  }
  if(!g.boss)gate(c,g);
  for(const item of g.loot)if(!item.used){
    glow(c,item.x,item.y,14,'#68ffc499');
    rect(c,item.x-4,item.y-1,9,3,'#97ffb4');rect(c,item.x-1,item.y-4,3,9,'#97ffb4');
  }
  for(const e of g.foes)if(Math.abs(e.x-camera-w/2)<w/2+80)foe(c,e,g.time,reduced);
  hero(c,g,reduced);
  for(const b of g.bullets){
    const color=b.ally?'#7dffff':'#ff4939';
    glow(c,b.x,b.y,11,color);rect(c,b.x-3,b.y-3,7,7,color);rect(c,b.x-1,b.y-1,3,3,'#ffffbe');
  }
  if(!reduced)for(const d of g.dust)rect(c,d.x,d.y,2,2,d.color);
  c.restore();
}
