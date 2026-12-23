// The title: heavy condensed serif standing on black meltwater, which carries a slow broken reflection of it.
export const NAME='Black Thaw';
const FONT='700 300px "Libre Caslon Condensed","Libre Caslon Text",Georgia,serif';
export function wordmark(){const W=1180,H=430,base=292,c=document.createElement('canvas');c.width=W;c.height=H;const g=c.getContext('2d'),L=document.createElement('canvas');L.width=W;L.height=base+10;let on=true,ready=false;
  const letters=()=>{const l=L.getContext('2d');l.clearRect(0,0,W,L.height);l.font=FONT;l.textBaseline='alphabetic';const m=l.measureText(NAME).width;l.save();l.translate(6,base-8);l.scale((W-12)/m,1);l.fillStyle='#eceee8';l.fillText(NAME,0,0);l.restore();
    // the water has started on the feet of the letters
    l.globalCompositeOperation='source-atop';const d=l.createLinearGradient(0,base-96,0,base);d.addColorStop(0,'rgba(18,24,24,0)');d.addColorStop(1,'rgba(18,24,24,.62)');l.fillStyle=d;l.fillRect(0,base-96,W,110);l.globalCompositeOperation='source-over';ready=true};
  const still=matchMedia('(prefers-reduced-motion:reduce)').matches;let last=0;
  const draw=t=>{if(!on)return;requestAnimationFrame(draw);if(!ready||t-last<40&&last)return;if(still&&last)return;last=t;const s=t/1000;g.clearRect(0,0,W,H);g.drawImage(L,0,0);for(let y=0;y<H-base;y+=2){const k=y/(H-base),src=base-10-y*1.55;if(src<0)break;g.globalAlpha=(1-k)**1.7*.42;const o=(Math.sin(y*.21+s*1.25)*(1+k*7)+Math.sin(y*.083-s*.8)*k*9);g.drawImage(L,0,src,W,2,o,base-6+y,W,2)}
    g.globalAlpha=.55;g.fillStyle='#dfe6df';g.fillRect(6,base-7,W-12,1.5);g.globalAlpha=1};
  letters();document.fonts.load(FONT,NAME).then(letters).catch(()=>{});requestAnimationFrame(draw);return{canvas:c,stop(){on=false}}}
