// The small car from the business card drives down the page as you scroll.
// It crosses between projects on each .road gap and steers all four wheels from the real curve of its path.
{
const main=document.querySelector('main'),svg=document.getElementById('track');
const still=matchMedia('(prefers-reduced-motion:reduce)');
const HALF=17,BASE=25;                       // half the track width and half the wheelbase, in px
const wheel=(k,x,y)=>`<rect data-w="${k}" x="-5" y="-10" width="10" height="20" rx="3" fill="#13211b" transform="translate(${x} ${y})"/>`;
svg.innerHTML=`<path class="plan"/><path class="plan"/><path class="done"/><path class="done"/>
<g id="mini"><path d="M-${HALF} -${BASE}H${HALF}M-${HALF} ${BASE}H${HALF}" style="stroke:#13211b;stroke-width:3"/>
${wheel('f',-HALF,-BASE)}${wheel('f',HALF,-BASE)}${wheel('r',-HALF,BASE)}${wheel('r',HALF,BASE)}
<rect x="-11" y="-35" width="22" height="70" rx="6" fill="#fff" stroke="#13211b" stroke-width="2.5"/>
<circle cy="-22" r="5.5" fill="none" stroke="#13211b" stroke-width="2"/><circle cy="-22" r="1.8" fill="#046a45"/>
<path d="M-4 -8V20M4 -8V20" style="stroke:#f59a23;stroke-width:3.5;stroke-linecap:round"/></g>`;
const [planL,planR,doneL,doneR]=svg.querySelectorAll('path'),mini=svg.querySelector('#mini'),wheels=mini.querySelectorAll('[data-w]');
let pts=[],at=0,raf=0,last=0;

function build(){
 const W=main.clientWidth,top=main.getBoundingClientRect().top,roads=[...main.querySelectorAll('.road')].map(r=>{const b=r.getBoundingClientRect();return[b.top-top,b.bottom-top]});
 const wrap=Math.min(1120,W-40),margin=(W-wrap)/2;
 const lane=margin>=88?[margin/2,W-margin/2]:[-60,W+60];    // beside the text when there is room, off the edge when not
 let x=W/2;pts=[];
 const push=(px,py)=>{const p=pts.at(-1);if(!p||Math.hypot(px-p.x,py-p.y)>2)pts.push({x:px,y:py})};
 roads.forEach(([y1,y2],i)=>{
  const last=i===roads.length-1,x2=last?W/2:lane[i%2?0:1],m=(y1+y2)/2,n=Math.ceil(Math.hypot(x2-x,y2-y1)/5);
  y1=i?y1:y1-12;if(last)y2+=12;
  for(let k=0;k<=n;k++){const t=k/n,u=1-t;push(x*(u**3+3*u*u*t)+x2*(3*u*t*t+t**3),y1*u**3+3*u*u*t*m+3*u*t*t*m+y2*t**3)}
  x=x2;
  if(!last)for(let y=y2;y<roads[i+1][0];y+=8)push(x,y);
 });
 const N=pts.length;let sl=0,sr=0,l='',r='';
 pts.forEach((p,i)=>{const a=pts[Math.max(0,i-3)],b=pts[Math.min(N-1,i+3)];p.h=Math.atan2(b.y-a.y,b.x-a.x);const nx=-Math.sin(p.h)*HALF,ny=Math.cos(p.h)*HALF;
  p.l=[p.x+nx,p.y+ny];p.r=[p.x-nx,p.y-ny];
  if(i){const q=pts[i-1];sl+=Math.hypot(p.l[0]-q.l[0],p.l[1]-q.l[1]);sr+=Math.hypot(p.r[0]-q.r[0],p.r[1]-q.r[1]);p.s=q.s+Math.hypot(p.x-q.x,p.y-q.y)}else p.s=0;
  p.sl=sl;p.sr=sr;l+=(i?'L':'M')+p.l.map(v=>v.toFixed(1)).join(' ');r+=(i?'L':'M')+p.r.map(v=>v.toFixed(1)).join(' ')});
 pts.forEach((p,i)=>{const a=pts[Math.max(0,i-5)],b=pts[Math.min(N-1,i+5)];p.c=(b.h-a.h)/Math.max(1,b.s-a.s)});
 planL.setAttribute('d',l);doneL.setAttribute('d',l);planR.setAttribute('d',r);doneR.setAttribute('d',r);
 at=goal();draw();
}
// The car keeps to the same height in the window, so scrolling is driving.
function goal(){const y=innerHeight*.56-main.getBoundingClientRect().top;let a=0,b=pts.length-1;while(a<b){const m=a+b>>1;pts[m].y<y?a=m+1:b=m}return a}
function draw(){
 const p=pts[Math.round(at)];if(!p)return;
 if(still.matches){mini.style.display='none';doneL.style.display=doneR.style.display='none';return}
 mini.style.display=doneL.style.display=doneR.style.display='';
 doneL.style.strokeDasharray=p.sl+' 1e6';doneR.style.strokeDasharray=p.sr+' 1e6';
 const deg=180/Math.PI,steer=Math.max(-28,Math.min(28,Math.atan(p.c*BASE)*deg*1.4));
 mini.setAttribute('transform',`translate(${p.x} ${p.y}) rotate(${p.h*deg+90})`);
 wheels.forEach(w=>{const t=w.getAttribute('transform').replace(/ rotate.*/,'');w.setAttribute('transform',`${t} rotate(${w.dataset.w==='f'?steer:-steer})`)});
}
function tick(t){raf=0;const d=goal()-at,k=1-Math.exp(-Math.min(200,t-last)/90);last=t;at=Math.abs(d)<.6?goal():at+d*k;draw();if(Math.abs(d)>=.6)raf=requestAnimationFrame(tick)}
const go=()=>{if(!raf){last=performance.now()-16;raf=requestAnimationFrame(tick)}};
addEventListener('scroll',go,{passive:true});
still.addEventListener('change',draw);
new ResizeObserver(build).observe(main);
}
