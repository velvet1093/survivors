import {paperDoll} from "./paper-doll.js";
import {characterPixels, SPRITE_WIDTH as width, SPRITE_HEIGHT as height} from './pixel-characters.js';

// Trace shared cell edges once per pose. SVG portraits and cached canvas frames
// use the same contours, including holes between limbs and inside accessories.
const stride = width + 1;
const cache = new WeakMap();

function addEdge(edges, start, end) {
  const exits = edges.get(start);
  if (exits) exits.push(end);
  else edges.set(start, [end]);
}

function contours(edges) {
  let path = '';
  for (const start of edges.keys()) {
    while (edges.get(start).length) {
      const corners = [];
      let current = start;
      do {
        const next = edges.get(current).pop();
        corners.push([current % stride, Math.floor(current / stride)]);
        current = next;
      } while (current !== start);

      path += roundedCut(corners);
    }
  }
  return path;
}

// Skip short stair steps along diagonals but keep tight details like eyes.
function roundedCut(points) {
  const corners = [points[0]];
  let anchor = 0;
  for (let end = 2; end < points.length; end++) {
    const [x,y] = points[anchor];
    const dx = points[end][0]-x;
    const dy = points[end][1]-y;
    const tolerance = .82 * Math.hypot(dx,dy);
    for (let i = anchor+1; i < end; i++) {
      const distance = Math.abs((points[i][0]-x)*dy - (points[i][1]-y)*dx);
      if (distance <= tolerance && end-anchor < 8) continue;
      anchor = end-1;
      corners.push(points[anchor]);
      break;
    }
  }
  corners.push(points.at(-1));
  const vertices = corners.length < 4 ? points : corners;
  const midpoint = ([x,y],[u,v]) => `${(x+u)/2} ${(y+v)/2}`;
  let path = 'M' + midpoint(vertices.at(-1),vertices[0]);
  for (let i = 0; i < vertices.length; i++) {
    const point = vertices[i];
    path += `Q${point} ${midpoint(point,vertices[(i+1)%vertices.length])}`;
  }
  return path + 'Z';
}

function cuts(pixels) {
  if (cache.has(pixels)) return cache.get(pixels);
  const outer = new Map();
  const colors = new Map();
  for (let i = 0; i < pixels.length; i++) {
    const color = pixels[i];
    if (!color) continue;
    if (!colors.has(color)) colors.set(color, {edges:new Map(), area:0});
    const layer = colors.get(color);
    layer.area++;
    const x = i % width;
    const top = i + Math.floor(i / width);
    const bottom = top + stride;
    function border(neighbor, start, end) {
      if (neighbor === color) return;
      addEdge(layer.edges, start, end);
      if (!neighbor) addEdge(outer, start, end);
    }
    border(pixels[i-width], top, top+1);
    border(x < width-1 && pixels[i+1], top+1, bottom+1);
    border(pixels[i+width], bottom+1, bottom);
    border(x > 0 && pixels[i-1], bottom, top);
  }
  const layers = [...colors].sort((a,b)=>b[1].area-a[1].area)
    .map(([color,layer])=>({color, raised:layer.area>48, path:contours(layer.edges)}));
  const result = {outline:contours(outer), layers};
  cache.set(pixels,result);
  return result;
}

export function paperHero(id,state) {
  const pixels=characterPixels(id,state);
  const pieces=paperDoll(pixels,id,state);
  return pieces ? {pieces} : pixels;
}

function pieceSvg({fill,path,x,y,angle,sx,raised}) {
  const shadow=raised ? `<path fill="#40112a" opacity=".23" transform="translate(.18 .54)" d="${path}"/>` : '';
  return `<g transform="translate(${x} ${y}) rotate(${angle}) scale(${sx} 1)">${shadow}<path fill="${fill}" d="${path}"/></g>`;
}

export function paperSvg(pixels) {
  if(pixels.pieces)return `<g shape-rendering="geometricPrecision">${pixels.pieces.map(pieceSvg).join('')}</g>`;
  const {outline,layers} = cuts(pixels);
  const pieces = layers.map(({color,path,raised}) => {
    const shadow = raised ? `<path transform="translate(.32 .85)" fill="#391426" opacity=".32" d="${path}"/>` : '';
    return `${shadow}<path fill="${color}" stroke="${color}" stroke-width=".4" d="${path}"/>`;
  }).join('');
  return `<g shape-rendering="geometricPrecision" stroke-linejoin="round">

    <path fill="#804948" stroke="#804948" stroke-width=".22" d="${outline}"/>
    ${pieces}
    <path fill="#ffcf91" opacity=".09" d="${outline}"/>
  </g>`;
}

export function paperBitmap(pixels) {
  const canvas = document.createElement('canvas');
  canvas.width = width * 2;
  canvas.height = height * 2;
  const ctx = canvas.getContext('2d');
  ctx.scale(2,2);
  ctx.lineJoin = 'round';
  if(pixels.pieces){
    for(const {fill,path,x,y,angle,sx,raised} of pixels.pieces){
      const piece=new Path2D(path);
      ctx.save();
      ctx.translate(x,y);
      ctx.rotate(angle*Math.PI/180);
      ctx.scale(sx,1);
      if(raised){
        ctx.save();
        ctx.translate(.18,.54);
        ctx.fillStyle='#40112a3b';
        ctx.fill(piece);
        ctx.restore();
      }
      ctx.fillStyle=fill;
      ctx.fill(piece);
      ctx.restore();
    }
    return canvas;
  }
  const {outline,layers} = cuts(pixels);
  const silhouette = new Path2D(outline);
  ctx.strokeStyle = '#804948';
  ctx.lineWidth = .22;
  ctx.stroke(silhouette);
  ctx.fillStyle = '#804948';
  ctx.fill(silhouette);
  ctx.lineWidth = .38;
  for (const {path,color,raised} of layers) {
    const piece = new Path2D(path);
    if (raised) {
      ctx.save();
      ctx.translate(.32,.85);
      ctx.fillStyle = '#39142652';
      ctx.fill(piece);
      ctx.restore();
    }
    ctx.fillStyle = ctx.strokeStyle = color;
    ctx.fill(piece);
    ctx.stroke(piece);
  }
  ctx.fillStyle = '#ffcf9117';
  ctx.fill(silhouette);
  return canvas;
}
