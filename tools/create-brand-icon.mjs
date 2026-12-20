import fs from 'node:fs';
import zlib from 'node:zlib';
const n=256, rgba=Buffer.alloc(n*n*4);
const clamp=x=>Math.max(0,Math.min(255,Math.round(x)));
function poly(points,x,y){let inside=false;for(let i=0,j=points.length-1;i<points.length;j=i++){const [xi,yi]=points[i],[xj,yj]=points[j];if(((yi>y)!==(yj>y))&&(x<(xj-xi)*(y-yi)/(yj-yi)+xi))inside=!inside}return inside}
function roundRect(x,y,w,h,r,px,py){const qx=Math.max(x+r,Math.min(x+w-r,px)),qy=Math.max(y+r,Math.min(y+h-r,py));return(px-qx)**2+(py-qy)**2<=r*r}
const lid=[[54,105],[128,73],[202,105],[180,124],[128,103],[76,124]],left=[[65,125],[128,152],[128,209],[65,181]],right=[[191,125],[128,152],[128,209],[191,181]];
for(let y=0;y<n;y++)for(let x=0;x<n;x++){const i=(y*n+x)*4;let c=[8+10*(1-x/n),20+18*(1-y/n),29+18*(x/n),255];if(roundRect(14,14,228,228,48,x,y)){const edge=Math.min(x-14,y-14,241-x,241-y);if(edge<5)c=[72,132,142,255];else c=[10,28+Math.max(0,55-y)*.16,40+Math.max(0,40-x)*.12,255]}if(poly(left,x,y)||poly(right,x,y)){c=[20,51,63,255];if(x<69||x>187||y>178)c=[116,218,204,255]}if(poly(lid,x,y)){c=[34,82,91,255]}if((Math.abs(x-128)<4&&y>111&&y<155)||(Math.abs(y-105)<4&&x>69&&x<187))c=[239,197,117,255];if(Math.abs(x-128)<5&&y>150&&y<207)c=[239,197,117,255];const dx=x-128,dy=y-51,ang=Math.atan2(dy,dx),r=dy<0?14:11;if(Math.sqrt(dx*dx+dy*dy)<r&&Math.sin(ang*5)>-.3)c=[239,197,117,255];rgba[i]=clamp(c[0]);rgba[i+1]=clamp(c[1]);rgba[i+2]=clamp(c[2]);rgba[i+3]=255}
function crc32(buf){let c=0xffffffff;for(const b of buf){c^=b;for(let k=0;k<8;k++)c=(c>>>1)^((c&1)?0xedb88320:0)}return(c^0xffffffff)>>>0}
function chunk(type,data){const t=Buffer.from(type),len=Buffer.alloc(4),crc=Buffer.alloc(4);len.writeUInt32BE(data.length);crc.writeUInt32BE(crc32(Buffer.concat([t,data])));return Buffer.concat([len,t,data,crc])}
const rows=Buffer.alloc(n*(1+n*4));for(let y=0;y<n;y++){const off=y*(1+n*4);rows[off]=0;rgba.copy(rows,off+1,y*n*4,(y+1)*n*4)}
const ih=Buffer.alloc(13);ih.writeUInt32BE(n,0);ih.writeUInt32BE(n,4);ih[8]=8;ih[9]=6;
const png=Buffer.concat([Buffer.from([137,80,78,71,13,10,26,10]),chunk('IHDR',ih),chunk('IDAT',zlib.deflateSync(rows)),chunk('IEND',Buffer.alloc(0))]);
const header=Buffer.alloc(22);header.writeUInt16LE(0,0);header.writeUInt16LE(1,2);header.writeUInt16LE(1,4);header[6]=0;header[7]=0;header.writeUInt16LE(1,10);header.writeUInt16LE(32,12);header.writeUInt32LE(png.length,14);header.writeUInt32LE(22,18);
fs.writeFileSync('Skrzyneczkowo.ico',Buffer.concat([header,png]));
