// Canvas poster renderer. Pure drawing, no network, no AI.
export const RATIOS={'4:5 Portrait':[1080,1350],'1:1 Square':[1080,1080],'9:16 Vertical':[1080,1920],'16:9 Landscape':[1280,720]};
export const PTHEMES={
  'Midnight Amber':{bg:'#0B0F17',card:'#141c2b',accent:'#f2a52a',ink:'#f5f1e8',mute:'#a3adbd'},
  'Emerald & Slate':{bg:'#0C1512',card:'#14261e',accent:'#34d399',ink:'#eef7f2',mute:'#9ab3a8'},
  'Crimson & Charcoal':{bg:'#170f13',card:'#25151b',accent:'#f4506a',ink:'#faeff1',mute:'#b39aa1'},
  'Clean Ivory Contrast':{bg:'#f6f2e9',card:'#ffffff',accent:'#c2410c',ink:'#191914',mute:'#6f675a'}};
export const TEMPLATES=['Bold Hook Poster','Split Comparison / Myth-Buster','Stat & Proof Spotlight','Offer / CTA Promo Card'];

const hexA=(h,a)=>{const n=parseInt(h.slice(1),16);return `rgba(${n>>16&255},${n>>8&255},${n&255},${a})`};
function wrap(ctx,text,maxW){
  const out=[];
  for(const raw of String(text||'').split('\n')){
    const words=raw.split(/\s+/).filter(Boolean);let cur='';
    if(!words.length){out.push('');continue}
    for(const w of words){const t=cur?cur+' '+w:w;
      if(ctx.measureText(t).width<=maxW)cur=t;else{if(cur)out.push(cur);cur=w}}
    if(cur)out.push(cur)}
  return out;
}
function fitLines(ctx,text,maxW,maxH,px0,pxMin,weight,lh=1.18){
  let px=px0;
  while(px>pxMin){
    ctx.font=`${weight} ${px}px system-ui,-apple-system,Segoe UI,Roboto,sans-serif`;
    const lines=wrap(ctx,text,maxW);
    if(lines.length*px*lh<=maxH&&lines.every(l=>ctx.measureText(l).width<=maxW))return{lines,px};
    px-=4}
  ctx.font=`${weight} ${pxMin}px system-ui,-apple-system,Segoe UI,Roboto,sans-serif`;
  const lines=wrap(ctx,text,maxW);
  return{lines:lines.slice(0,Math.max(1,Math.floor(maxH/(pxMin*lh)))),px:pxMin};
}
function pill(ctx,text,x,y,t,pad,fs){
  ctx.font=`700 ${fs}px system-ui,-apple-system,Segoe UI,Roboto,sans-serif`;
  const w=ctx.measureText(text).width+pad*2,h=fs+pad*1.2;
  ctx.fillStyle=t.accent;
  ctx.beginPath();ctx.roundRect(x,y,w,h,h/2);ctx.fill();
  ctx.fillStyle=t.bg;ctx.textBaseline='middle';
  ctx.fillText(text,x+pad,y+h/2+1);
  ctx.textBaseline='alphabetic';
  return w;
}
function bullets(ctx,lines,x,y,maxW,maxH,t,fs){
  ctx.font=`500 ${fs}px system-ui,-apple-system,Segoe UI,Roboto,sans-serif`;
  let cy=y;const lh=fs*1.5;
  for(const b of lines){
    if(cy+lh>y+maxH)break;
    const wl=wrap(ctx,b,maxW-fs*1.4);
    for(const l of wl){
      if(cy+lh>y+maxH)break;
      if(l===wl[0]){ctx.fillStyle=t.accent;ctx.beginPath();ctx.roundRect(x,cy-fs*0.62,fs*0.34,fs*0.34,2);ctx.fill()}
      ctx.fillStyle=t.ink;ctx.fillText(l,x+fs*1.4,cy);
      cy+=lh}}
  return cy;
}
function backdrop(ctx,W,H,t){
  ctx.fillStyle=t.bg;ctx.fillRect(0,0,W,H);
  const g=ctx.createRadialGradient(W*0.88,H*0.06,0,W*0.88,H*0.06,W*0.75);
  g.addColorStop(0,hexA(t.accent,0.20));g.addColorStop(1,'rgba(0,0,0,0)');
  ctx.fillStyle=g;ctx.fillRect(0,0,W,H);
  ctx.strokeStyle=hexA(t.accent,0.05);ctx.lineWidth=1;
  for(let x=0;x<W;x+=Math.round(W/12)){ctx.beginPath();ctx.moveTo(x,0);ctx.lineTo(x,H);ctx.stroke()}
  // brand footer
  ctx.fillStyle=t.accent;ctx.fillRect(0,H-10,W,10);
}
function brandline(ctx,W,H,t,brand,fs){
  if(!brand)return;
  ctx.font=`700 ${fs}px system-ui,-apple-system,Segoe UI,Roboto,sans-serif`;
  const tw=ctx.measureText(brand).width;
  ctx.fillStyle=t.mute;ctx.fillText(brand,W-Math.round(W*0.07)-tw,H-Math.round(H*0.028));
}
const pad=W=>Math.round(W*0.07);

export function drawPoster(canvas,o){
  const [W,H]=RATIOS[o.ratio]||RATIOS['4:5 Portrait'];
  canvas.width=W;canvas.height=H;
  const ctx=canvas.getContext('2d'),t=PTHEMES[o.theme]||PTHEMES['Midnight Amber'],p=pad(W),maxW=W-p*2;
  const lines=String(o.subtext||'').split('\n').map(x=>x.trim()).filter(Boolean);
  backdrop(ctx,W,H,t);
  const fs=Math.round(W*0.024);
  if(o.template==='Split Comparison / Myth-Buster'){
    if(o.eyebrow)pill(ctx,o.eyebrow.toUpperCase(),p,p+fs,t,fs,Math.round(W*0.02));
    const hl=fitLines(ctx,o.headline,maxW,H*0.18,Math.round(W*0.055),28,800);
    ctx.fillStyle=t.ink;let y=p+fs*4.2;
    hl.lines.forEach(l=>{ctx.fillText(l,p,y);y+=hl.px*1.18});
    const tall=H>W;
    const left=lines.slice(0,Math.ceil(lines.length/2)),right=lines.slice(Math.ceil(lines.length/2));
    const bw=tall?maxW:(maxW-fs)/2,bh=tall?H*0.24:H*0.34,by=y+fs*1.6;
    const box=(bx,byy,label,items,hot)=>{
      ctx.fillStyle=hot?hexA(t.accent,0.14):t.card;
      ctx.strokeStyle=hot?t.accent:hexA(t.mute,0.35);ctx.lineWidth=2;
      ctx.beginPath();ctx.roundRect(bx,byy,bw,bh,18);ctx.fill();ctx.stroke();
      ctx.font=`800 ${Math.round(W*0.02)}px system-ui,sans-serif`;ctx.fillStyle=hot?t.accent:t.mute;
      ctx.fillText(label,bx+fs,byy+fs*1.7);
      bullets(ctx,items,bx+fs,byy+fs*3.1,bw-fs*2,bh-fs*3.4,t,fs)};
    box(p,by,'THE MYTH',left,false);
    box(tall?p:p+bw+fs,tall?by+bh+fs:by,'THE REALITY',right,true);
    if(o.cta)pill(ctx,o.cta,p,H-Math.round(H*0.045)-fs*2.6,t,fs*1.1,Math.round(W*0.024));
  }else if(o.template==='Stat & Proof Spotlight'){
    if(o.eyebrow)pill(ctx,o.eyebrow.toUpperCase(),p,p+fs,t,fs,Math.round(W*0.02));
    const hl=fitLines(ctx,o.headline,maxW,H*0.30,Math.round(W*0.14),40,900);
    ctx.fillStyle=t.accent;let y=p+fs*5;
    hl.lines.forEach(l=>{ctx.fillText(l,p,y);y+=hl.px*1.12});
    y+=fs;
    ctx.fillStyle=hexA(t.accent,0.9);ctx.fillRect(p,y,Math.round(W*0.12),5);y+=fs*1.6;
    bullets(ctx,lines,p,y,maxW,H*0.30,t,Math.round(W*0.024));
    if(o.cta)pill(ctx,o.cta,p,H-Math.round(H*0.045)-fs*2.6,t,fs*1.1,Math.round(W*0.024));
  }else if(o.template==='Offer / CTA Promo Card'){
    const ch=H*0.72,cy0=(H-ch)/2,cw=maxW;
    ctx.fillStyle=t.card;ctx.strokeStyle=hexA(t.accent,0.5);ctx.lineWidth=2;
    ctx.beginPath();ctx.roundRect(p,cy0,cw,ch,26);ctx.fill();ctx.stroke();
    let y=cy0+fs*2.6;
    if(o.eyebrow)pill(ctx,o.eyebrow.toUpperCase(),p+fs*1.4,y,t,fs,Math.round(W*0.02));
    y+=fs*3.4;
    const hl=fitLines(ctx,o.headline,cw-fs*2.8,ch*0.30,Math.round(W*0.062),30,850);
    ctx.fillStyle=t.ink;hl.lines.forEach(l=>{ctx.fillText(l,p+fs*1.4,y);y+=hl.px*1.16});
    y+=fs*0.8;
    const ctaY=cy0+ch-fs*3.4;
    y=bullets(ctx,lines,p+fs*1.4,y,cw-fs*2.8,Math.max(fs*1.5,ctaY-y-fs*0.9),t,Math.round(W*0.024));
    if(o.cta)pill(ctx,o.cta,p+fs*1.4,ctaY,t,fs*1.3,Math.round(W*0.026));
  }else{ // Bold Hook Poster
    if(o.eyebrow)pill(ctx,o.eyebrow.toUpperCase(),p,p+fs,t,fs,Math.round(W*0.02));
    const hl=fitLines(ctx,o.headline,maxW,H*0.34,Math.round(W*0.085),34,850);
    ctx.fillStyle=t.ink;let y=p+fs*4.6;
    hl.lines.forEach(l=>{ctx.fillText(l,p,y);y+=hl.px*1.16});
    y+=fs*1.2;
    bullets(ctx,lines,p,y,maxW,H*0.26,t,Math.round(W*0.024));
    if(o.cta)pill(ctx,o.cta,p,H-Math.round(H*0.045)-fs*2.8,t,fs*1.2,Math.round(W*0.026));
  }
  brandline(ctx,W,H,t,o.brand,Math.round(W*0.02));
  return canvas;
}
export function downloadPng(canvas,name){
  canvas.toBlob(bl=>{
    if(!bl)return;
    const u=URL.createObjectURL(bl),a=document.createElement('a');
    a.href=u;a.download=name||'poster.png';document.body.appendChild(a);a.click();a.remove();
    setTimeout(()=>URL.revokeObjectURL(u),4000);
  },'image/png');
}
