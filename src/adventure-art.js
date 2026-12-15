import valley from './bellfall.webp';

const sky=new Image();
sky.src=valley;
const ink='#10142c';
const colors={
  '#':ink,b:'#343653',s:'#6485ac',w:'#fff1cd',c:'#6cffe4',t:'#169caa',
  r:'#d53952',o:'#ff894a',y:'#ffdc76',m:'#a87568',p:'#ac76e5'
};
const courier=[
 '     ######     ',
 '    #wccccc##   ',
 '   #wccttttt#   ',
 '  #wctttbbbbb#  ',
 '  #cttb#######  ',
 '  #ctb###w##w#  ',
 '  #ttb###c##c#  ',
 '   #bb#######   ',
 '  #roooooorr#   ',
 '   #rrrrrrb#    ',
 '  #ss#tttb#s#   ',
 '  #bb#tttb#b#   ',
 '  #ww#yymb#w#   ',
 '   ##tttbbb#    ',
 '   #tctb#bb#    ',
 '  #ttbb###bb#   ',
 '  #####   ###   '
];
const keeper=[
 ' #          # ',
 ' #s#      #s# ',
 ' #ss######ss# ',
 '  #sbbbbbbs#  ',
 '  #bbssssbb#  ',
 '  ##########  ',
 '  #yyo##oyy#  ',
 '  ##rr##rr##  ',
 ' #ss######ss# ',
 '#sbbyyyyyybbs#',
 '#bb#smmmms#bb#',
 ' ##bbbbbbbb## ',
 '  #rsbyybbr#  ',
 ' #rrbbbbbbrr# ',
 ' #rb##bb##br# ',
 ' ### #### ### '
];
const wisp=[
 '      y      ',
 '  #  oyo  #  ',
 ' #p#######p# ',
 '  #pbpppbp#  ',
 '   #b###b#   ',
 '   #ywrwy#   ',
 '   #b###b#   ',
 '    #ppp#    ',
 '   #p#p#p#   ',
 '   p  o  p   '
];

function rect(c,x,y,w,h,color){
  c.fillStyle=color;c.fillRect(Math.round(x),Math.round(y),w,h);
}
function sprite(c,rows,flash=false){
  rows.forEach((row,y)=>{
    for(let x=0;x<row.length;x++){
      if(colors[row[x]])rect(c,x,y,1,1,flash?'#fff7da':colors[row[x]]);
    }
  });
}
function glow(c,x,y,r,color){
  const gradient=c.createRadialGradient(x,y,0,x,y,r);
  gradient.addColorStop(0,color);gradient.addColorStop(1,'transparent');
  rect(c,x-r,y-r,r*2,r*2,gradient);
}
function platform(c,l,room,floor){
  const {x,y,w,base}=l;
  const moss=['#78c9ae','#ec9151','#c38aea'][Math.floor(room/2)];
  const depth=base?floor-y:12;
  rect(c,x,y,w,depth,ink);
  for(let j=0;j<depth-5;j+=8){
    for(let i=j%16?1:6;i<w-5;i+=15){
      const seed=(i*31+j*7+x)%19;
      rect(c,x+i,y+j+2,Math.min(14,w-i-1),6,seed<6?'#202342':'#191d38');
      if(seed<4)rect(c,x+i,y+j+2,5,1,'#393752');
    }
  }
  rect(c,x,y,w,4,'#436179');
  rect(c,x,y,w,2,moss);
  for(let i=1;i<w-4;i+=3){
    const size=(i*17+x)%7;
    rect(c,x+i,y+2,3,size,'#30465a');
    if(size>4){
      rect(c,x+i,y-size+3,1,size-2,moss);
      rect(c,x+i+1,y-2,2,2,'#408a83');
    }
    if(size===3)rect(c,x+i,y,4,1,'#fff2bb');
  }
  for(const edge of [x+3,x+w-11]){
    for(let i=0;i<14;i++){
      rect(c,edge+(i%3),y+3+i*2,2,2,'#335665');
      if(i%3===1)rect(c,edge-2,y+3+i*2,4,2,'#409889');
    }
  }
  if(base){
    rect(c,x+16,y-28,3,28,ink);
    rect(c,x+13,y-29,9,3,ink);
    glow(c,x+17,y-23,20,'#ff9a5099');
    rect(c,x+15,y-26,5,8,'#f09552');
    rect(c,x+16,y-25,3,5,'#ffec99');
  }
}
function hero(c,p,time,reduced){
  c.save();
  c.translate(Math.round(p.x),Math.round(p.y));
  c.scale(p.dir,1);
  if(p.safe>0&&!reduced&&Math.floor(time*16)%2)c.globalAlpha=.52;
  if(p.roll){
    c.translate(0,-12);
    if(!reduced)c.rotate(-p.roll*30);
    c.scale(.88,.77);c.translate(0,15);
  }
  const walk=p.ground&&p.vx?Math.sin(p.walk*.18):0;
  for(const side of [-1,1]){
    const x=side*4+Math.round(side*walk*4);
    const y=p.ground?Math.min(0,Math.round(walk*side*4)):side*2-3;
    rect(c,x-3,y-9,5,9,ink);rect(c,x-2,y-8,3,5,'#453353');
    rect(c,x-2,y-4,6,3,'#ab6750');
  }
  c.translate(0,Math.round(-Math.abs(walk)*2));
  for(let i=0;i<18;i++){
    const wave=Math.round(Math.sin(time*7-i*.36)*2+i*(p.vx?0:.23));
    rect(c,-5-i,-18+wave,2,3,'#e7434a');
    rect(c,-5-i,-18+wave,2,1,'#ff7946');
  }
  c.save();c.translate(-12,-31);c.scale(1.5,1.5);sprite(c,courier);c.restore();
  if(p.attack){
    c.translate(5,-15);
    const angle=(.08-p.attack)*10;
    c.rotate(p.combo===1?-angle:angle);
    c.beginPath();c.arc(0,0,p.range-5,-.78,.81);
    c.arc(0,0,p.range-11,.81,-.78,true);c.fillStyle=p.combo===2?'#ffdf79':'#9efff2';c.fill();
    rect(c,2,-1,p.range-7,2,'#fffceb');
  }
  c.restore();
}
function foe(c,e){
  const boss=e.kind==='boss',flying=e.kind==='wisp',heavy=e.kind==='brute';
  const scale=boss?4:heavy?2:1.5;
  const height=(flying?10:16)*scale;
  c.save();c.translate(Math.round(e.x),Math.round(e.y));c.scale(e.dir,1);
  if(e.wind){
    if(!e.ranged){
      const range=boss?66:heavy?44:32;
      rect(c,0,-16,range,16,'#fb49484d');rect(c,0,-2,range,2,'#ff805f');
    }
    glow(c,0,-height/2,26,'#ff704794');
    rect(c,-1,-height-18,3,7,'#ffdf79');rect(c,-1,-height-9,3,2,'#ffdf79');
  }
  if(!flying){
    rect(c,-7,-4,5,4,ink);rect(c,3,-4,5,4,ink);
    if(boss||heavy){
      rect(c,7*scale,-height,2,height,'#ba8b58');
      rect(c,6*scale,-height,3*scale,4*scale,'#fa9151');
    }
  }
  c.translate(-7*scale,-height-2);c.scale(scale,scale);sprite(c,flying?wisp:keeper,e.flash>0);c.restore();
  const w=boss?70:24;
  rect(c,e.x-w/2,e.y-height-6,w,3,ink);
  rect(c,e.x-w/2,e.y-height-6,Math.ceil(e.hp/e.max*w),2,boss?'#ffbb55':'#ff7061');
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
  rect(c,0,0,w,h,'#1b2041');
  const skyWidth=Math.max(w+56,h*1.78);
  if(sky.naturalWidth)c.drawImage(sky,-Math.round((skyWidth-w)*(.16+.65*camera/g.width)),0,skyWidth,h);
  rect(c,0,0,w,h,['#13102a1f','#a12b2433','#25104f55'][Math.floor(g.run.room/2)]);
  c.save();
  const vertical=Math.max(Math.round((h-270)*.48),Math.round(82-g.player.y));
  c.translate(-camera,vertical);
  for(let i=0;i<70;i++){
    const x=(i*97+(reduced?0:g.time*4))%g.width;
    const y=(i*53-(reduced?0:g.time*9)%254+254)%254;
    rect(c,x,y,1,1,'#ffefacbd');
  }
  for(const l of g.ledges)if(l.x+l.w>=camera&&l.x<=camera+w)platform(c,l,g.run.room,h-vertical+5);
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
  for(const e of g.foes)if(Math.abs(e.x-camera-w/2)<w/2+80)foe(c,e);
  hero(c,g.player,g.time,reduced);
  for(const b of g.bullets){
    const color=b.ally?'#7dffff':'#ff4939';
    glow(c,b.x,b.y,11,color);rect(c,b.x-3,b.y-3,7,7,color);rect(c,b.x-1,b.y-1,3,3,'#ffffbe');
  }
  if(!reduced)for(const d of g.dust)rect(c,d.x,d.y,2,2,d.color);
  c.restore();
}
