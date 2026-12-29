// 3D car, LED roulette, photo zoom and copy button.
{
const $=i=>document.getElementById(i);
import('./car.js').then(m=>{const car=m.start($('car'));$('stage').classList.add('live');
 const modes=document.querySelectorAll('[data-m]');modes.forEach(b=>b.onclick=()=>{car.mode(b.dataset.m);modes.forEach(o=>o.setAttribute('aria-pressed',o===b))})}).catch(()=>$('car').remove());
const order='0 28 9 26 30 11 7 20 32 17 5 22 34 15 3 24 36 13 1 00 27 10 25 29 12 8 19 31 18 6 21 33 16 4 23 35 14 2'.split(' ');
const colour=i=>i%19===0?'green':(i<19?i%2===0:i%2===0)?'red':'blue';
const fill={red:'#ff2d20',blue:'#3f7dff',green:'#35d65b'};
const at=(i,r)=>{const a=i/38*2*Math.PI;return[300+r*Math.sin(a),300-r*Math.cos(a)]};
const chip=(x,y,w,h,t,n)=>{let p='';for(let k=0;k<n;k++){const yy=y+10+k*(h-20)/(n-1);p+=`<path d="M${x-9} ${yy}H${x+w+9}" stroke="#b9bdc6" stroke-width="4"/>`}return p+`<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="3" fill="#2b2e36" stroke="#4b505c"/><circle cx="${x+w/2}" cy="${y+9}" r="4" fill="#15171c"/><text x="${x+w/2}" y="${y+h/2+5}" transform="rotate(-90 ${x+w/2} ${y+h/2})" text-anchor="middle" fill="#c9ccd4" font-size="14">${t}</text>`};
let s='<ellipse cx="306" cy="314" rx="290" ry="288" fill="#000"/><circle cx="300" cy="300" r="290" fill="#17191f"/><circle cx="300" cy="300" r="284" fill="none" stroke="#3a3e49" stroke-width="2"/>';
order.forEach((n,i)=>{const[a,b]=at(i,208),[c,d]=at(i,140+(i%3)*14);s+=`<path d="M${a} ${b}L${c} ${d}" stroke="#2c303a" stroke-width="3" fill="none"/>`});
for(const[x,y]of[4.5,14.5,23.5,33.5].map(i=>at(i,268)))s+=`<circle cx="${x}" cy="${y}" r="9" fill="#c3c7cf"/><path d="M${x-5} ${y}h10M${x} ${y-5}v10" stroke="#6d727e" stroke-width="3"/>`;
s+=chip(172,235,42,130,'CD4017',8)+chip(386,235,42,130,'CD4017',8)+chip(279,150,42,64,'555',4);
for(let k=0;k<5;k++){const x=232+k*34;s+=`<path d="M${x-13} 432a13 13 0 0 1 26 0z" fill="#2b2e36" stroke="#4b505c"/><rect x="${x-4}" y="392" width="8" height="22" rx="3" fill="#6fa3c9"/>`}
order.forEach((n,i)=>{const[x,y]=at(i,215),[u,v]=at(i,250),c=fill[colour(i)];s+=`<g class="led" id="l${i}"><circle class="halo" cx="${x}" cy="${y}" r="27" fill="${c}"/><circle cx="${x}" cy="${y}" r="14" fill="${c}"/><circle cx="${x-4}" cy="${y-5}" r="4" fill="#fff" opacity=".6"/></g><text x="${u}" y="${v+5}" transform="rotate(${i/38*360} ${u} ${v})" text-anchor="middle" fill="#fff" font-size="17" font-weight="600">${n}</text>`});
$('wheel').innerHTML=s;
let pos=0;const light=i=>{$('l'+pos).classList.remove('on');pos=i%38;$('l'+pos).classList.add('on')};light(0);
$('spin').onclick=()=>{const b=$('spin'),end=()=>{b.disabled=false;$('said').textContent=`Landed on ${order[pos]}, ${colour(pos)}.`};
 let left=76+Math.floor(Math.random()*38);
 if(matchMedia('(prefers-reduced-motion:reduce)').matches){light(pos+left);return end()}
 b.disabled=true;$('said').textContent='Spinning';
 const step=()=>{light(pos+1);if(--left<=0)return end();setTimeout(step,left>30?22:22+(30-left)**2*.32)};step()};
const z=$('zoom'),zi=z.querySelector('img');
document.querySelectorAll('figure>button').forEach(b=>{const m=b.querySelector('img');b.setAttribute('aria-label','Enlarge: '+m.alt);b.onclick=()=>{zi.src=m.getAttribute('src');zi.alt=m.alt;z.showModal()}});
z.onclick=()=>z.close();
const label=$('copy').querySelector('span');
$('copy').onclick=async e=>{try{await navigator.clipboard.writeText('jpgreen@cpp.edu');label.textContent='Copied'}catch{label.textContent='Copy failed'}};
// Late fonts move the page, so go to the linked section again once they are in.
if(location.hash)document.fonts.ready.then(()=>$(location.hash.slice(1))?.scrollIntoView());
}
