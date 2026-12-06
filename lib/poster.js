// Canvas poster renderer. Pure drawing, no network, no AI.
export const RATIOS={'4:5 Feed':[1080,1350],'1:1 Square':[1080,1080],'9:16 Story/Poster':[1080,1920],'16:9 Banner':[1280,720]};
export const PTHEMES={
  'Midnight Amber':{bg:'#0B0F17',card:'#141c2b',accent:'#f2a52a',ink:'#f5f1e8',mute:'#a3adbd'},
  'Emerald & Slate':{bg:'#0C1512',card:'#14261e',accent:'#34d399',ink:'#eef7f2',mute:'#9ab3a8'},
  'Crimson & Charcoal':{bg:'#170f13',card:'#25151b',accent:'#f4506a',ink:'#faeff1',mute:'#b39aa1'},
  'Clean Ivory Contrast':{bg:'#f6f2e9',card:'#ffffff',accent:'#c2410c',ink:'#191914',mute:'#6f675a'}};
export const TEMPLATES=['Bold Editorial Hero','Split Myth vs. Reality','Stat & Proof Card','Clean Offer & CTA'];
export const FONTS={
  'Modern Sans':{stack:'system-ui,-apple-system,"Segoe UI",Roboto,sans-serif'},
  'Bold Condensed':{stack:"'Arial Narrow','Liberation Sans Narrow','Helvetica Neue',system-ui,sans-serif",boost:100,ls:'0.5px'},
  'Editorial Serif':{stack:"Georgia,'Times New Roman',serif"}};
export const VARIANTS={
  'High-Contrast Dark':{theme:'Midnight Amber',customAccent:'#f2a52a',customBg:'#05080f'},
  'Clean Light Card':{theme:'Clean Ivory Contrast',customAccent:null,customBg:null},
  'Bold Accent':{theme:'Midnight Amber',customAccent:'#ffc21a',customBg:'#10172a'}};
export const LAYER_KEYS=[['badge','Badge'],['headline','Headline'],['body','Body / Bullets'],['cta','CTA Button'],['brand','Footer / Brand']];
const RATIO_ALIAS={'4:5 Portrait':'4:5 Feed','9:16 Vertical':'9:16 Story/Poster','16:9 Landscape':'16:9 Banner'};
const TEMPLATE_ALIAS={'Bold Hook Poster':'Bold Editorial Hero','Split Comparison / Myth-Buster':'Split Myth vs. Reality','Stat & Proof Spotlight':'Stat & Proof Card','Offer / CTA Promo Card':'Clean Offer & CTA'};
export function normalizePoster(p){if(!p)return p;const n={...p};
  if(n.ratio&&RATIO_ALIAS[n.ratio])n.ratio=RATIO_ALIAS[n.ratio];
  if(n.template&&TEMPLATE_ALIAS[n.template])n.template=TEMPLATE_ALIAS[n.template];
  return n}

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
function fitLines(ctx,text,maxW,maxH,px0,pxMin,fnt,weight,lh=1.18){
  let px=px0;
  while(px>pxMin){
    ctx.font=fnt(weight,px);
    const lines=wrap(ctx,text,maxW);
    if(lines.length*px*lh<=maxH&&lines.every(l=>ctx.measureText(l).width<=maxW))return{lines,px};
    px-=4}
  ctx.font=fnt(weight,pxMin);
  const lines=wrap(ctx,text,maxW);
  return{lines:lines.slice(0,Math.max(1,Math.floor(maxH/(pxMin*lh)))),px:pxMin};
}
function measureBullets(ctx,lines,maxW,fs,fnt){
  ctx.font=fnt(500,fs);let h=0;const lh=fs*1.5;
  for(const b of lines)h+=Math.max(1,wrap(ctx,b,maxW-fs*1.4).length)*lh;
  return h;
}
function fitBullets(ctx,lines,maxW,maxH,fs0,fsMin,fnt){
  let fs=fs0;
  while(fs>fsMin&&measureBullets(ctx,lines,maxW,fs,fnt)>maxH)fs-=2;
  return fs;
}
export function drawPoster(canvas,o){
  const [W,H]=RATIOS[o.ratio]||RATIOS['4:5 Feed'];
  canvas.width=W;canvas.height=H;
  const ctx=canvas.getContext('2d');
  const t0=PTHEMES[o.theme]||PTHEMES['Midnight Amber'];
  const t={...t0,accent:o.customAccent||t0.accent,bg:o.customBg||t0.bg};
  const F=FONTS[o.font]||FONTS['Modern Sans'];
  const scale=o.scale||1,dens=o.density||1;
  const L={badge:true,headline:true,body:true,cta:true,brand:true,...(o.layers||{})};
  const off=o.offsets||{};const OX=k=>(off[k]&&off[k].x)||0,OY=k=>(off[k]&&off[k].y)||0;
  const p=Math.round(W*0.07*dens),maxW=W-p*2;
  const lines=String(o.subtext||'').split('\n').map(x=>x.trim()).filter(Boolean);
  const boxes={};
  const fnt=(wgt,px)=>`${F.boost?Math.min(900,wgt+F.boost):wgt} ${px}px ${F.stack}`;
  const setLs=v=>{try{ctx.letterSpacing=v||'0px'}catch{}};

  // backdrop
  ctx.fillStyle=t.bg;ctx.fillRect(0,0,W,H);
  const g=ctx.createRadialGradient(W*0.88,H*0.06,0,W*0.88,H*0.06,W*0.75);
  g.addColorStop(0,hexA(t.accent,0.20));g.addColorStop(1,'rgba(0,0,0,0)');
  ctx.fillStyle=g;ctx.fillRect(0,0,W,H);
  ctx.strokeStyle=hexA(t.accent,0.05);ctx.lineWidth=1;
  for(let x=0;x<W;x+=Math.round(W/12)){ctx.beginPath();ctx.moveTo(x,0);ctx.lineTo(x,H);ctx.stroke()}
  ctx.fillStyle=t.accent;ctx.fillRect(0,H-10,W,10);

  const fs=Math.round(W*0.024);
  const pill=(text,x,y,pad,pfs)=>{
    ctx.font=fnt(700,pfs);setLs(F.ls);
    const w=ctx.measureText(text).width+pad*2,h=pfs+pad*1.2;
    ctx.fillStyle=t.accent;ctx.beginPath();ctx.roundRect(x,y,w,h,h/2);ctx.fill();
    ctx.fillStyle=t.bg;ctx.textBaseline='middle';ctx.fillText(text,x+pad,y+h/2+1);
    ctx.textBaseline='alphabetic';setLs('0px');
    return{x,y,w,h}};
  const drawBullets=(bl,x,y,bw,bh,bfs)=>{
    ctx.font=fnt(500,bfs);let cy=y;const lh=bfs*1.5;let widest=0;
    for(const b of bl){
      if(cy+lh>y+bh+bfs*0.4)break;
      const wl=wrap(ctx,b,bw-bfs*1.4);
      for(const l of wl){
        if(cy+lh>y+bh+bfs*0.4)break;
        if(l===wl[0]){ctx.fillStyle=t.accent;ctx.beginPath();ctx.roundRect(x,cy-bfs*0.62,bfs*0.34,bfs*0.34,2);ctx.fill()}
        ctx.fillStyle=t.ink;ctx.fillText(l,x+bfs*1.4,cy);
        widest=Math.max(widest,ctx.measureText(l).width+bfs*1.4);
        cy+=lh}}
    return{cy,widest}};
  const drawBadge=(x,y)=>{if(!o.eyebrow)return null;return pill(o.eyebrow.toUpperCase(),x,y,fs,Math.round(W*0.02))};
  const drawCta=(x,y)=>{if(!o.cta)return null;return pill(o.cta,x,y,fs*1.2,Math.round(W*0.026))};
  const badgeY=p+fs;

  if(o.template==='Split Myth vs. Reality'){
    if(L.badge){const b=drawBadge(p+OX('badge'),badgeY+OY('badge'));if(b)boxes.badge=b}
    let y=badgeY+fs*3.2;
    let hH=0,hl=null;
    if(L.headline){
      hl=fitLines(ctx,o.headline,maxW,H*0.18,Math.round(W*0.055*scale),Math.max(24,Math.round(28*scale)),fnt,800);
      hH=hl.lines.length*hl.px*1.18}
    const ctaY=H-Math.round(H*0.045)-fs*2.8;
    const tall=H>W;
    const left=lines.slice(0,Math.ceil(lines.length/2)),right=lines.slice(Math.ceil(lines.length/2));
    const bw=tall?maxW:(maxW-fs)/2;
    const bfs=L.body?fitBullets(ctx,lines,bw-fs*2,H*0.20,Math.round(W*0.024),16,fnt):fs;
    const sideH=side=>side.length?fs*3.1+measureBullets(ctx,side,bw-fs*2,bfs,fnt)+fs*0.9:fs*4;
    const bh=Math.max(sideH(left),sideH(right),fs*5);
    const avail=ctaY-(y+hH)-fs*1.2;
    const total=tall?bh*2+fs:bh;
    const by=y+hH+Math.max(fs*1.2,(avail-total)/2);
    if(L.headline){
      let yy=y+hl.px+OY('headline');setLs(F.ls);
      ctx.fillStyle=t.ink;ctx.font=fnt(800,hl.px);let widest=0;
      hl.lines.forEach(l=>{ctx.fillText(l,p+OX('headline'),yy);widest=Math.max(widest,ctx.measureText(l).width);yy+=hl.px*1.18});
      setLs('0px');
      boxes.headline={x:p+OX('headline'),y:y+OY('headline'),w:widest,h:hH}}
    if(L.body){
      const bx=p+OX('body'),byy=by+OY('body');
      const box=(bx2,by2,label,items,hot)=>{
        ctx.fillStyle=hot?hexA(t.accent,0.14):t.card;
        ctx.strokeStyle=hot?t.accent:hexA(t.mute,0.35);ctx.lineWidth=2;
        ctx.beginPath();ctx.roundRect(bx2,by2,bw,bh,18);ctx.fill();ctx.stroke();
        ctx.font=fnt(800,Math.round(W*0.02));ctx.fillStyle=hot?t.accent:t.mute;
        ctx.fillText(label,bx2+fs,by2+fs*1.7);
        if(items.length)drawBullets(items,bx2+fs,by2+fs*3.1,bw-fs*2,bh-fs*3.4,bfs)};
      box(bx,byy,'THE MYTH',left,false);
      box(tall?bx:bx+bw+fs,tall?byy+bh+fs:byy,'THE REALITY',right,true);
      boxes.body={x:bx,y:byy,w:tall?bw:maxW,h:total}}
    if(L.cta){const b=drawCta(p+OX('cta'),ctaY+OY('cta'));if(b)boxes.cta=b}
  }else if(o.template==='Stat & Proof Card'){
    if(L.badge){const b=drawBadge(p+OX('badge'),badgeY+OY('badge'));if(b)boxes.badge=b}
    const ctaY=H-Math.round(H*0.045)-fs*2.8;
    let hl=null,hH=0,bfs=fs,hB=0;
    if(L.headline){hl=fitLines(ctx,o.headline,maxW,H*0.30,Math.round(W*0.14*scale),Math.max(30,Math.round(40*scale)),fnt,900);hH=hl.lines.length*hl.px*1.12}
    if(L.body){bfs=fitBullets(ctx,lines,maxW,H*0.30,Math.round(W*0.024),16,fnt);hB=measureBullets(ctx,lines,maxW,bfs,fnt)}
    const contentH=hH+(L.headline?fs+5+fs*1.6:0)+hB;
    const startY=badgeY+fs*2.2+Math.max(fs*0.8,(ctaY-badgeY-fs*2.2-contentH)/2);
    let y=startY;
    if(L.headline){
      setLs(F.ls);ctx.fillStyle=t.accent;ctx.font=fnt(900,hl.px);let yy=y+hl.px+OY('headline'),widest=0;
      hl.lines.forEach(l=>{ctx.fillText(l,p+OX('headline'),yy);widest=Math.max(widest,ctx.measureText(l).width);yy+=hl.px*1.12});
      setLs('0px');
      boxes.headline={x:p+OX('headline'),y:y+OY('headline'),w:widest,h:hH};
      y+=hH+fs;
      ctx.fillStyle=hexA(t.accent,0.9);ctx.fillRect(p,y,Math.round(W*0.12),5);y+=fs*1.6}
    if(L.body&&lines.length){
      const r=drawBullets(lines,p+OX('body'),y+bfs+OY('body'),maxW,H*0.30,bfs);
      boxes.body={x:p+OX('body'),y:y+OY('body'),w:Math.max(r.widest,W*0.3),h:r.cy-(y+bfs)+bfs*0.5+OY('body')*0}}
    if(L.cta){const b=drawCta(p+OX('cta'),ctaY+OY('cta'));if(b)boxes.cta=b}
  }else if(o.template==='Clean Offer & CTA'){
    const ch=H*0.72,cy0=(H-ch)/2,cw=maxW;
    ctx.fillStyle=t.card;ctx.strokeStyle=hexA(t.accent,0.5);ctx.lineWidth=2;
    ctx.beginPath();ctx.roundRect(p,cy0,cw,ch,26);ctx.fill();ctx.stroke();
    let y=cy0+fs*2.6;
    if(L.badge){const b=drawBadge(p+fs*1.4+OX('badge'),y+OY('badge'));if(b)boxes.badge=b}
    y+=fs*3.4;
    if(L.headline){
      const hl=fitLines(ctx,o.headline,cw-fs*2.8,ch*0.30,Math.round(W*0.062*scale),Math.max(24,Math.round(30*scale)),fnt,850);
      setLs(F.ls);ctx.fillStyle=t.ink;ctx.font=fnt(850,hl.px);let yy=y+hl.px+OY('headline'),widest=0;
      hl.lines.forEach(l=>{ctx.fillText(l,p+fs*1.4+OX('headline'),yy);widest=Math.max(widest,ctx.measureText(l).width);yy+=hl.px*1.16});
      setLs('0px');
      boxes.headline={x:p+fs*1.4+OX('headline'),y:y+OY('headline'),w:widest,h:hl.lines.length*hl.px*1.16};
      y+=hl.lines.length*hl.px*1.16+fs*0.8}
    const ctaY=cy0+ch-fs*3.4;
    if(L.body&&lines.length){
      const bfs=fitBullets(ctx,lines,cw-fs*2.8,Math.max(fs*1.5,ctaY-y-fs*0.9),Math.round(W*0.024),15,fnt);
      const r=drawBullets(lines,p+fs*1.4+OX('body'),y+bfs+OY('body'),cw-fs*2.8,Math.max(fs*1.5,ctaY-y-fs*0.9),bfs);
      boxes.body={x:p+fs*1.4+OX('body'),y:y+OY('body'),w:Math.max(r.widest,W*0.3),h:r.cy-y-bfs+bfs*0.5}}
    if(L.cta){const b=drawCta(p+fs*1.4+OX('cta'),ctaY+OY('cta'));if(b)boxes.cta=b}
  }else{ // Bold Editorial Hero
    if(L.badge){const b=drawBadge(p+OX('badge'),badgeY+OY('badge'));if(b)boxes.badge=b}
    const ctaY=H-Math.round(H*0.045)-fs*2.8;
    let hl=null,hH=0,bfs=fs,hB=0;
    if(L.headline){hl=fitLines(ctx,o.headline,maxW,H*0.34,Math.round(W*0.085*scale),Math.max(26,Math.round(34*scale)),fnt,850);hH=hl.lines.length*hl.px*1.16}
    if(L.body){bfs=fitBullets(ctx,lines,maxW,H*0.26,Math.round(W*0.024),16,fnt);hB=measureBullets(ctx,lines,maxW,bfs,fnt)}
    const contentH=hH+(hB?fs*1.2+hB:0);
    const startY=badgeY+fs*2.4+Math.max(fs*0.8,(ctaY-badgeY-fs*2.4-contentH)/2);
    let y=startY;
    if(L.headline){
      setLs(F.ls);ctx.fillStyle=t.ink;ctx.font=fnt(850,hl.px);let yy=y+hl.px+OY('headline'),widest=0;
      hl.lines.forEach(l=>{ctx.fillText(l,p+OX('headline'),yy);widest=Math.max(widest,ctx.measureText(l).width);yy+=hl.px*1.16});
      setLs('0px');
      boxes.headline={x:p+OX('headline'),y:y+OY('headline'),w:widest,h:hH};
      y+=hH+fs*1.2}
    if(L.body&&lines.length){
      const r=drawBullets(lines,p+OX('body'),y+bfs+OY('body'),maxW,H*0.26,bfs);
      boxes.body={x:p+OX('body'),y:y+OY('body'),w:Math.max(r.widest,W*0.3),h:r.cy-y-bfs+bfs*0.5}}
    if(L.cta){const b=drawCta(p+OX('cta'),ctaY+OY('cta'));if(b)boxes.cta=b}
  }
  if(L.brand&&o.brand){
    const bfs=Math.round(W*0.02);
    ctx.font=fnt(700,bfs);
    const tw=ctx.measureText(o.brand).width;
    const bx=W-p-tw+OX('brand'),by=H-Math.round(H*0.028)+OY('brand');
    ctx.fillStyle=t.mute;ctx.fillText(o.brand,bx,by);
    boxes.brand={x:bx,y:by-bfs,w:tw,h:bfs*1.4}}
  return boxes;
}
export function downloadPng(canvas,name){
  canvas.toBlob(bl=>{
    if(!bl)return;
    const u=URL.createObjectURL(bl),a=document.createElement('a');
    a.href=u;a.download=name||'poster.png';document.body.appendChild(a);a.click();a.remove();
    setTimeout(()=>URL.revokeObjectURL(u),4000);
  },'image/png');
}
