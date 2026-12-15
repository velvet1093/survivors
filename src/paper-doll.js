// Paper patterns use local coordinates around each joint. A piece is shared by
// the SVG and Canvas renderers so the same pose works at both scales.
import {mix} from './hero-kit.js';
import {skinFor} from './skins.js';

const cream = '#fff4e6';
const rose = '#d94763';
const skin = '#ffdbb6';
const ink = '#513042';
const shade = color => mix(color, '#36162c', .24);
const light = color => mix(color, '#fff4da', .24);

function swatches(pixels, top, bottom, left=0, right=56) {
  const area = new Map();
  for (let y=top; y<bottom; y++) {
    for (let x=left; x<right; x++) {
      const color = pixels[y*56+x];
      if (color && /^#[a-f0-9]{6}$/i.test(color)) area.set(color,(area.get(color)||0)+1);
    }
  }
  return [...area.keys()].sort((a,b)=>area.get(b)-area.get(a));
}

// Outfit colors come from the equipped frame. The pattern describes the cut
// of the garment, including the silhouette where it overlaps the arms.
const patterns = {
  shinji:['helmet','armor','#443169','#674989','#6ecc56'],
  goku:['crest','wrap','#253149','#f18d39','#345999'],
  gojo:['crest','collar','#edebf4','#312844','#795698'],
  naruto:['crop','zip','#ffd166','#303949','#ed8736'],
  madoka:['bunches','petals','#f49ab5','#ffe2b1','#ed789f'],
  maomao:['bun','robe','#367560','#76b476','#943d58'],
  esdeath:['long','coat','#99d6f3','#e8f2fa','#38415d'],
  kurumi:['falls','petals','#392c40','#b03942','#282235'],
  frieren:['falls','coat','#e5e6ed','#fff1dc','#c6984e'],
  samus:['tail','zip','#f2bf54','#4173a6','#5cb4df'],
  megumi:['crest','collar','#263446','#37425c','#b79863'],
  eren:['crop','coat','#553a2d','#9a633c','#e9e4d4'],
  yuki:['long','wrap','#e9cd83','#363a50','#b95164'],
  diavolo:['long','wrap','#dd85a8','#573659','#844b73'],
  rimuru:['bob','coat','#9ed6e9','#4d779d','#efdfc3'],
  featherine:['long','robe','#644580','#faafca','#a72d52'],
  erza:['long','pleats','#ce3b4c','#bdc6da','#47599b'],
  guts:['crop','armor','#253041','#3b4552','#8d6456'],
  denji:['crop','tie','#f2bc55','#f9f3e7','#35374b'],
  shiraori:['long','robe','#f5e8f2','#fff7f0','#d8adc8'],
  jinwoo:['sweep','coat','#29293e','#30385b','#7264e2'],
  jacket:['crop','zip','#cab790','#943749','#edd5a3'],
  lelouch:['sweep','coat','#392853','#392958','#c93555'],
  cc:['long','coat','#a6d75b','#fff7df','#c99c50']
};

function styleFor(id, pixels, look) {
  let [haircut,cut,hair,cloth,trim] = patterns[id];
  const top = swatches(pixels,38,49,20,37);
  const hem = swatches(pixels,51,59,20,37);
  const boots = swatches(pixels,66,72);
  if (look !== 'default') {
    cloth = top[0] || cloth;
    trim = hem.find(color=>color!==cloth) || top[1] || trim;
    if (look==='school') cut='pleats';
    if (look==='sage'||look==='hokage'||look==='yeagerist'||look==='cloak') cut='coat';
    if (look==='midnight') cut='collar';
    if (look==='emperor'||look==='shrine') cut='robe';
    if (look==='casual') cut=['bunches','falls','bun','long'].includes(haircut)?'pleats':'zip';
    if (look==='pajamas') cut='buttons';
    if (look.includes('swim') || look==='bikini') cut='summer';
    if (look.includes('bath')) cut='robe';
    if (look==='goddess') {haircut='falls'; cut='gown'; cloth=cream; trim='#f9afd0';}
    if (look==='supersaiyan') hair='#ffdb59';
    if (look==='whitequeen') hair='#ebe4ff';
    if (look==='female') haircut='long';
    if (look==='maid' || look==='blackdress') cut='petals';
    if (look==='doppio') haircut='tail';
  }
  if (id==='madoka') {
    if (look==='pajamas') {cut='nightdress'; haircut='falls';}
    if (look==='bathsuit') haircut='hood';
    if (look==='cuteswim') cut='petals';
  }
  if (id==='shinji') {
    const unit=skinFor(id,look);
    cloth=unit.armor || swatches(pixels,12,55)[0];
    trim=unit.neon||pixels.find(color=>['#72c844','#e49a1c','#e2e6f2','#f0a030'].includes(color))||trim;
    cut='armor';
  }
  if (id==='samus' && ['default','fusion','gravity'].includes(look)){
    haircut='helmet';
    cut='armor';
    cloth=swatches(pixels,33,50).find(color=>parseInt(color.slice(1,3),16)>80)||cloth;
    trim='#43dfdc';
    hair=swatches(pixels,10,25)[0];
  }
  if (id==='guts' && look==='berserker'){
    haircut='helmet';
    cloth='#364051';
    trim='#e84144';
  }
  if (id==='jacket') haircut=look==='biker'?'helmet':'mask';
  return {haircut,cut,hair,cloth,trim,shoe:boots[0]||shade(trim)};
}

function oval(x,y,w,h) {
  return `M${x-w} ${y}a${w} ${h} 0 1 0 ${w*2} 0a${w} ${h} 0 1 0 ${-w*2} 0`;
}

function ribbon(add, color) {
  add(shade(color),'M0 0L-3 5L-3.4 3.2L-5 3.3L-2 -.5L2 -.5L5 3.3L3.5 3L3 5Z');
  add(color,'M0 0Q-6 -5 -5 -1Q-5 4 0 .7Q5 4 5 -1Q6 -5 0 0Z');
  add(shade(color),'M0 .2L-3.8 -.8L-2 1ZM0 .2L3.8 -.8L2 1Z',false);
  add(light(color),oval(0,0,1.1,1.2));
}

function locks(joint, style, sway) {
  const {hair,haircut} = style;
  const back=joint(0,0);
  if(haircut==='long') {
    back(shade(hair),'M-10 1Q-15 21 -19 38L-12 32L-13 39L-2 31L9 39L10 34L17 37Q11 21 10 2Z');
    back(hair,'M-9 -3Q-11 18 -16 34Q-9 29 -7 18L-3 29L9 32L14 33Q10 15 10 -4Z');
  }
  if(haircut==='bun') back(hair,oval(-6,-10,5,4));
  for(const side of [-1,1]){
    if(haircut==='tail' && side===1)continue;
    if(!['falls','bunches','tail'].includes(haircut))continue;
    const add=joint(8*side,-6,side*sway,side);
    if(haircut==='bunches'){
      add(shade(hair),'M0 1Q9 0 14 12L10 10L11 15L5 11L4 14L-1 4Z');
      add(hair,'M0 0Q8 -.5 13 11Q8 7 6 7L9 13Q4 10 2 5L1 10L-2 2Z');
      add(light(hair),'M0 .4Q6 -1 10 6Q5 2 1 3Z');
    } else {
      add(shade(hair),'M0 0C13 -1 6 21 15 32L9 29L10 34Q1 25 3 9L-3 2Z');
      add(hair,'M0 0C12 0 4 20 13 30Q5 26 5 16L4 21L0 3Z');
      add(light(hair),'M1 1Q8 0 6 12Q5 4 2 4Z');
    }
  }
}

function head(joint,style,id,state) {
  const {hair,haircut,trim}=style;
  const add=joint(0,0);
  if(haircut==='helmet'){
    const shell=id==='shinji'?style.cloth:hair;
    add(shade(shell),'M-11 -5L-6 -11H5L11 -5L9 6L4 10H-4L-10 5Z');
    add(shell,'M-10 -4Q-8 -14 4 -11Q10 -10 11 -3L5 5L-6 4Z');
    add(light(shell),'M-10 -4Q-6 -13 4 -10L-3 -8Z',false);
    add('#192239','M-10 -3L0 -1L10 -3L8 4L2 8L-6 5Z');
    add(trim,'M-9 -2L1 0L9 -2L7 1L2 4L-5 2Z');
    add(cream,'M-5 -.6L0 .5L-3 .8Z',false);
    if(id==='guts'){
      add('#262636','M-11 -4L-14 -12L-4 -7L1 -4L10 -10L9 -3L2 -1Z');
      add('#3e4354','M-6 2L10 1L14 5L5 5L0 10Z');
    }
    if(id==='shinji'){
      add(shell,'M-3 -4L0 -15L2 -4L1 3Z');
      add('#f19c4b','M-4 6L4 6L1 10Z');
    }
    return;
  }
  if(haircut==='mask'){
    add('#e3cfa3','M-9 10L-10 -2Q-10 -10 0 -10Q10 -10 10 1L8 10L4 7L0 11L-4 7Z');
    add('#b0373a','M-6 -9Q-8 -15 -3 -12Q-1 -17 1 -12Q7 -15 5 -9Z');
    for(const side of [-1,1]){
      add('#a53c42',oval(side*4,0,4,3.5));
      add('#251f32',oval(side*4,0,2.6,2.6));
      add(cream,oval(side*4+.6,-.7,.85,.85));
    }
    add('#c23a49',oval(0,6,2.3,4));
    add('#ffc450','M-3 2L0 0L5 3L0 6Z');
    return;
  }
  add(shade(hair),'M-11 9C-18 -14 -1 -14 5 -11Q15 -8 10 9L8 6L6 10L-7 10L-9 6Z');
  add('#e6a585',oval(-8,3,2.4,2.8));
  add(skin,'M-8 -5Q0 -12 9 -5L9 3Q9 8 2 10Q-6 10 -8 4Z');
  add('#f2b38f','M-7 0Q-7 8 3 10Q-5 10 -8 4L-8 0Z',false);
  add('#ffb79f',oval(-5.3,5,1.7,.8),false);
  add('#ffb79f',oval(7.6,4.8,1.1,.7),false);
  const iris = {madoka:'#ac4668',kurumi:'#b8304a',maomao:'#7a58a9',frieren:'#328577',naruto:'#3775b1',gojo:'#4faade'}[id]||shade(trim);
  for(const side of [-1,1]){
    const eye=joint(1.4+side*4.1,2.1,0,side);
    if(state.blink || state.expression==='hurt'){
      eye(ink,'M-1.5 .8Q0 0 2 .4Q0 1.9 -1.5 .8',false);
    } else {
      eye(ink,'M-1.45 0C-1.5 -2.8 1 -3.1 2.1 -2.4L1.6 -1.8L1.4 .5Z',false);
      eye(id==='kurumi'&&side===1?'#db9926':iris,oval(0,.1,1.37,2.18),false);
      eye(ink,oval(0,-.3,.82,1.38),false);
      eye('#fff9ed',oval(.48,-1.1,.53,.65),false);
      eye('#ffdbb2',oval(-.3,1.4,.42,.35),false);
      if(state.attack) eye(ink,'M-2 -2L1 -3.6L2 -3.4Z',false);
    }
  }
  add('#a75555',state.attack?'M.5 6Q2 5 3 6Z':'M.2 5.7Q2 6.7 3.7 5.5Q2 8 .2 5.7',false);
  if(id==='gojo' && state.skin==='default')add('#27233b','M-9 -1Q1 -3 10 -1L9 4Q2 5 -8 4Z');
  if(haircut==='crest'||haircut==='crop'){
    const spiky=haircut==='crest';
    add(hair,spiky?'M-9 4L-16 -2L-11 -2L-16 -10L-8 -8L-10 -15L-3 -11L1 -16L3 -11L11 -15L9 -9L16 -10L10 -4L13 -3L8 1L6 -5L2 -1L-2 -5L-5 -1L-6 -4Z':'M-9 4L-13 -4L-10 -4L-12 -9L-7 -8L-6 -13L-2 -10L3 -14L4 -10L10 -11L9 -7L14 -6L9 0L7 -4L4 -1L2 -5L-1 0L-2 -4L-6 -1L-6 -4Z');
    add(light(hair),'M-10 -7L-5 -6L-5 -10L-1 -7L3 -9L-1 -5Z',false);
  } else {
    add(hair,'M-10 7C-16 -9 -5 -14 2 -12Q14 -11 11 4L8 -1L6 -5L4 0L1 -5L-4 .5L-4 -4L-7 4L-8 1Z');
    add(light(hair),'M-11 -2Q-10 -11 0 -12Q-6 -10 -7 -5Z',false);
    add(mix(hair,cream,.13),'M-6 .4Q-5 -8 2 -12Q-1 -8 -1 -5Z');
    add(hair,'M2 -12Q9 -10 10 -.2Q5 -3 2 -12Z');
    if(haircut==='bob'||haircut==='long'){
      add(hair,'M-9 -6Q-8 6 -12 14Q-6 12 -6 2Z');
      add(light(hair),'M9 -6Q9 8 12 12Q9 12 8 8Z');
    }
  }
  if(haircut==='bunches'){
    add(hair,'M-9 -6C-12 -1 -7 4 -9 9Q-5 5 -7 -3Z');
    add(light(hair),'M7 -7Q12 -1 9 7L8 2Z');
    add(mix(hair,cream,.16),'M-8 -5Q-6 -12 1 -12Q-2 -11 -4 -7Z',false);
  }
  if(['bunches','falls'].includes(haircut)){
    for(const side of [-1,1]){
      const tie=joint(side*9,-8,side*32,side);
      if(haircut==='bunches'||state.skin==='goddess')ribbon(tie,state.skin==='goddess'?cream:rose);
      else tie(trim,oval(0,0,1.5,2.5));
    }
  }
  if(haircut==='hood'){
    for(const side of [-1,1]){
      const ear=joint(side*8,-9,side*30,side);
      ear(style.cloth,'M-2 1Q-1 -10 5 -4L8 4L3 3L1 -1Z');
      ear(hair,'M2 -3L6 2L4 2Z');
    }
  }
  if(id==='frieren'){
    for(const side of [-1,1]){
      const ear=joint(side*8,3,0,side);
      ear(skin,'M0 0L7 -3L2 2Z');
      ear('#b94942',oval(2,3,.65,1.6));
    }
  }
  if(id==='kurumi'&&state.skin==='gothic')add('#282332','M-8 -1H0L-1 5H-6Z');
  if(id==='shiraori'&&state.skin==='default')add('#fdedf4','M-10 -3Q0 -5 10 -2L9 4Q0 5 -9 4Z');
  if(id==='featherine')add('#ae945c','M-12 0Q-17 -15 0 -15Q16 -15 12 0L11 -4Q11 -14 0 -13Q-11 -13 -11 -4Z');
  if(id==='esdeath'&&state.skin==='default'){
    add(cream,'M-10 -7L-12 -12Q0 -18 12 -12L10 -7Z');
    add('#323347','M-10 -7L10 -8L14 -6Q6 -4 -10 -7');
  }
}

function skirt(add,style) {
  const {cut,cloth,trim}=style;
  if(cut==='petals'||cut==='gown'){
    const lining=cloth==='#ffe2b1'?cream:light(cloth);
    add(shade(lining),'M-6 -2L-17 10Q-15 15 -11 13Q-8 16 -5 14Q0 18 5 14Q9 16 12 13Q16 14 17 10L6 -2Z');
    add(lining,'M-6 -2L-18 9Q-16 12 -13 11Q-10 14 -7 12Q-4 15 0 13Q4 15 7 12Q10 14 13 11Q16 12 18 9L6 -2Z');
    add(light(trim),'M-6 -2Q-15 3 -17 8L-12 7L-9 11L-5 8L0 12L5 8L9 11L12 7L17 8Q15 3 6 -2Z');
    add(trim,'M-6 -2Q-11 1 -16 7L-11 5L-8 9L-5 5L0 10L5 5L8 9L11 5L16 7Q11 1 6 -2Z');
    add(light(trim),'M-4 -1L0 9L4 -1Z');
    add(mix(trim,cream,.16),'M0 9L4 -1L4 5Z',false);
    add(shade(trim),'M-6 0L-8 9L-5 5Z M6 0L8 9L5 5Z',false);
    for(const x of [-9,0,9])add(cream,oval(x, x===0?6:4,.6,.95),false);
  } else if(cut==='pleats'||cut==='summer'){
    add(shade(trim),'M-6 -1L-13 10Q0 14 13 10L6 -1Z');
    for(let i=-2;i<=2;i++){
      const x=i*2.4;
      add(i%2?trim:light(trim),`M${x-1.2} -1L${x*2-2.2} 10l4.6 .3L${x+1.2} -1Z`);
    }
  } else if(cut==='nightdress'){
    add(cloth,'M-6 -2L-12 17Q0 22 12 17L6 -2Z');
    for(let x=-10;x<=10;x+=4)add(cream,oval(x,17-x*x*.016,2.5,1.6));
  } else if(cut==='robe'){
    add(trim,'M-6 -1L-13 25Q-1 29 13 25L6 -1Z');
    add(cloth,'M-6 0L-13 21L6 3L11 22L7 0Z');
    add(light(trim),'M-12 23L12 21L12 23L-12 25Z');
  }
}

function body(joint,style,state,step) {
  const {cloth,trim,cut,shoe}=style;
  const dress=['petals','gown','pleats','summer','robe','nightdress'].includes(cut);
  const fancy=cut==='petals'||cut==='gown';
  const tailored=['armor','coat','collar'].includes(cut);
  const leg=dress?cream:tailored?shade(cloth):trim;
  for(const side of [-1,1]){
    const stance=dress?3-side*8:-side*6;
    const lift=state.moving && step===side ? 2 : 0;
    const add=joint(side*3.2,38-lift,stance+step*10,side);
    add(shade(leg),'M-3 0H3L2 16L2.2 30L-2 30L-2.7 17Z');
    add(leg,'M-2.5 1H3L1.6 16L2 29H-1.4L-2.3 16Z');
    if(cut==='armor'){
      add(cloth,'M-3 16L0 14L3 16L2.5 28H-2.5Z');
      add(trim,'M-3 17L0 19L3 17L0 21Z');
    } else if(!dress)add(light(leg),'M-2 3L-2 16L1 14L-1 18L-1 26L1 19L3 15L2 3Z',false);
    const sole=fancy?shade(rose):shoe;
    add(shade(sole),'M-2.5 28L2.4 28Q3 30 5 31Q7 34 4 34H-2Z');
    add(sole,'M-2.3 28H2.3L2 30Q7 31 5 33L-2 32.6Z');
    add(light(sole),'M1 31Q3 30 4.5 32H1Z',false);
    if(dress){
      add(cream,'M-2 28H2L2.5 30H-2Z');
      add(sole,'M-2.2 24L2 26V27L-2 25L-2 27L2.2 24V23L-2 26Z');
    }
  }
  const waist=joint(0,37);
  if(cut==='coat'||cut==='gown')waist(shade(cloth),'M-8 -9L-15 24L-3 19L1 7L9 23L15 20L8 -9Z');
  if(!dress)waist(trim,'M-6 -1Q-9 5 -6 9L0 6L6 9Q9 6 6 -1Z');
  waist(skin,'M-2 -17H2V-9H-2Z');
  waist(cloth,'M-3 -12L-8 -10L-6 -5L-5 1H5L6 -5L8 -10L3 -12L0 -10Z');
  waist(shade(cloth),'M-8 -10L-5 -7L-3 0H-5Z',false);
  if(fancy){
    waist(trim,'M-7 -11Q0 -6 7 -11L6 -8Q0 -4 -6 -8Z');
    waist(cream,'M-4 -10Q0 -6 4 -10L3 -8Q0 -5 -3 -8Z');
    waist(rose,'M-2 -13H2V-12H-2Z');
    waist('#e34b79',oval(0,-10,1.1,1.5));
    waist(cream,oval(.25,-10.4,.4,.52),false);
    for(const x of [-3.5,3.5])waist(trim,`M${x} -7l.5 7h.6Z`,false);
  } else if(cut==='armor'){
    waist(light(cloth),'M-9 -10L-1 -7L8 -10L5 -3L0 -1L-6 -4Z');
    waist(shade(cloth),'M-7 -8L0 -5L7 -8L0 -3Z');
  } else if(cut==='robe'||cut==='wrap'){
    waist(light(cloth),'M-6 -11L3 -1H5L-3 -12Z');
    waist(shade(cloth),'M4 -12L-5 -2L-4 0L7 -11Z');
  } else {
    waist(light(cloth),'M-6 -11L0 -9L6 -11L4 -7L0 -9L-4 -7Z');
    waist(trim,cut==='tie'?'M-1 -10H1L1.5 -2L0 0L-1.4 -2Z':'M-.32 -9H.32V0H-.32Z');
    for(const y of [-7,-5,-3])waist('#ffda86',oval(1.25,y,.44,.44),false);
    if(cut==='collar'||cut==='coat')waist(shade(cloth),'M-8 -14L0 -12L8 -14L6 -9L0 -8L-6 -9Z');
  }
  skirt(waist,style);
  waist(shade(trim),'M-6 -1H6V1H-6Z');
  if(fancy)ribbon(joint(-4,37,-15,.7),rose);
  else waist('#e8b867','M-1 -1H1V1H-1Z');

  for(const side of [-1,1]){
    if(state.aimed && side===1){
      joint(7,28)(cream,oval(0,0,3.3,3));
      continue;
    }
    let lift=side<0?34:21;
    if(fancy&&side<0)lift=48;
    if(state.holding&&state.attack&&side<0)lift=80;
    if(state.attack&&side===1)lift=85;
    if(state.pose==='ultimate')lift=115;
    if(state.holding&&side===1)lift=32;
    const swing=state.holding&&side===1?0:step*12;
    const add=joint(side*6.6,28,-side*lift-swing,side);
    const sleeve=fancy||cut==='summer'?skin:cloth;
    add(shade(sleeve),'M-2 -1H2L2.2 8L1.6 15H-1.6L-2.2 8Z');
    add(sleeve,'M-1.6 0H2L2 8L1.6 14H-1L-1.7 7Z',false);
    if(fancy&&side<0){
      add(cream,'M-2 14L-1 16L-2 18L-.5 17L.3 19L1 17L2 18L1.6 16L2 14Z');
    } else {
      add(fancy?cream:skin,'M-1.5 14Q-3 16 -1.8 17L-1 16Q-.6 19 1.6 18Q2.5 17 1.4 14Z');
    }
    add(fancy?cream:trim,'M-2 12L2 12L2.5 14L-2.5 14Z');
    if(fancy){
      add(cream,'M-1.8 9Q0 10 1.8 9L2 14H-2Z');
      add(trim,'M-2 9L2 9L2 10L-2 10Z');
    }
    if(fancy||cut==='summer'){
      add(cream,'M-3 3C-6 -4 6 -5 3 3Q1 5 0 3Q-2 5 -3 3Z');
      add('#f0ced1','M-3 2Q0 4 3 2Q2 5 0 3Q-2 5 -3 2',false);
    }
    if(cut==='armor'){
      add(light(cloth),'M-3 0Q0 -7 5 -2L6 5L-3 3Z');
      add(shade(cloth),'M-2 6L3 5L3 13L-2 14Z');
      add(trim,'M-1 7H2V9H-1Z');
    }
  }
}

export function paperDoll(pixels,id,state) {
  if (!patterns[id]) return null;
  const {skin:look='default',pose,form}=state;
  // Keep the source silhouettes for transformed bodies and full helmets.
  if ((id==='eren' && form) || (id==='denji' && (form===1||pose==='chainsaw')) ||
      (id==='erza' && form!==undefined && form!==3)) return null;
  const style=styleFor(id,pixels,look);
  const frame=(state.frame||0)%4;
  const step=state.moving?[0,1,0,-1][frame]:0;
  const bob=step?-.85:state.pose==='berserk'?[0,-1,0,.65][frame]:0;
  const pieces=[];
  function joint(x,y,angle=0,sx=1){
    return (fill,path,raised=true)=>pieces.push({fill,path,x:28+x,y:y+bob,angle,sx,raised});
  }
  const turn=state.moving&&frame===2?-.65:0;
  const headJoint=(x,y,angle=0,sx=1)=>joint(x+step*.45+turn,15+y,angle,sx);
  locks(headJoint,style,step*7);
  if(id==='shinji'){
    for(const side of [-1,1]){
      const tower=joint(side*10,30,side*8,side);
      tower(style.cloth,'M-3 0L-2 -19L1 -23L3 -17L4 2Z');
      tower(style.trim,'M-2 -16H3V-13H-2Z');
    }
  }
  body(joint,style,{...state,holding:id==='madoka',skin:look},step);
  const coat=joint(0,27);
  if(id==='shinji'&&state.evolved==='longinus'){
    coat('#b4466a','M12 -20L13 30H11L10 -20L7 -26L11 -23L12 -27L13 -23L16 -26Z');
  }
  if(id==='guts')coat('#665347','M-7 -3L8 11L6 12L-8 -1Z');
  if(id==='guts'||id==='jinwoo')coat('#232339','M-8 -4Q0 0 9 -4L7 2L0 4L-8 1Z');
  if(id==='erza'&&look==='default'){
    coat('#e7e6ef','M-10 -3L0 0L10 -3L8 3L0 7L-8 3Z');
    coat('#8985a3','M-7 1L0 4L7 1L0 6Z');
  }
  if(id==='madoka' && look==='school')ribbon(joint(0,28,0,.68),rose);
  if(look==='casual' && style.cut==='pleats'){
    coat('#925133','M-6 -1L11 15L10 16L-7 0Z');
    coat('#e2a24d','M4 11H11V17H4Z');
    coat('#ffd894','M4 11H11L8 14Z');
  }
  if(look==='pajamas')for(const x of [-3,2])coat(cream,oval(x,5,.75,.75));
  if(id==='rimuru' && look==='default'){
    coat('#d8c8ad','M-10 -3L9 -4Q14 4 6 4L0 3L-6 5Q-12 2 -10 -3');
    coat('#efe6d6','M-11 -3L9 -4L6 0L-8 1Z');
  }
  if(id==='goku'&&['default','supersaiyan'].includes(look)){
    coat(cream,oval(3,3,1.8,1.8));
    coat(ink,'M2 2H4V2.5H3.5V4H3V2.5H2Z');
  }
  if(id==='lelouch'&&look==='default')coat('#c9964a','M-8 -1L0 6L8 -1L0 4Z');
  if(id==='maomao')ribbon(joint(5,36,10,.65),'#d9b95f');
  head(headJoint,style,id,{...state,skin:look});
  if(id==='naruto'&&look==='default'){
    const band=headJoint(0,-2);
    band('#26334f','M-9 -2Q0 -4 10 -2V1H-9Z');
    band('#c7d0d4','M-4 -2H5V.8H-4Z');
    band(ink,oval(0,-.6,.85,.85));
  }
  return pieces;
}

// Retain the combat anchor and draw length of the source prop.
export function paperBow(pull=0,rest=false) {
  const pieces=[];
  const add=(fill,path,raised=true)=>pieces.push({fill,path,x:34,y:38,sx:1,angle:0,raised});
  const gold='#c99354';
  add('#ffe7c7',`M-9 -21L${-9-pull} 0L-9 21L${-9.34-pull} 0Z`,false);
  add(gold,'M-9 -22C-7 -15 7 -10 2 0C6 11 -6 15 -9 22Q-9 24 -7 23C-10 20 10 10 4 0C9 -11 -5 -17 -8 -22Z');
  add('#ffe1a0','M-8 -20Q5 -10 3 -3Q7 -10 -8 -20M3 2Q5 11 -6 18Q7 10 3 2Z',false);
  add('#709457','M-8 -20Q-15 -21 -14 -26Q-9 -25 -8 -20Q-6 -26 -1 -24Q-2 -20 -8 -20Z');
  add('#a03a57','M-9 -21C-16 -24 -12 -30 -9 -29C-5 -31 -2 -26 -5 -23Z');
  add('#ec6285','M-9 -22Q-15 -27 -10 -28Q-6 -29 -5 -25L-9 -26Q-8 -24 -5 -24Z');
  add('#ffabc3','M-12 -26Q-8 -31 -6 -26Q-10 -28 -8 -25Z');
  add('#93aa55','M0 -12Q3 -16 6 -14Q5 -11 0 -12M1 12Q6 11 5 15Q1 15 1 12Z');
  add('#e6ab59','M3 -5L6 0L3 5L.2 0Z');
  add('#e85386','M3 -3L4.7 0L3 3L1.6 0Z');
  if(!rest)add('#fff0cf',`M${-9-pull} -.45H13L12 -2L17 0L12 2L13 .45H${-9-pull}Z`);
  return {pieces};
}
