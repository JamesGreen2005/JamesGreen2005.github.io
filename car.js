// Interactive model of the ETE 4851 four-wheel-steer car in its final competition form.
// Wheels and steering come from the team's CAD; the body is modelled from photos of the finished car.
// Units are millimetres. x is left, y is up, z is forward.
import * as T from './vendor/three.module.min.js';
import mesh from './robot-mesh.js';

const PARTS={fl:[0,3870],fr:[3870,3870],rl:[7740,3870],rr:[11610,3870],ftie:[15480,756],rtie:[16236,756],fdrag:[16992,1440],rdrag:[18432,1440],farm:[19872,2118],rarm:[21990,2118],wheel:[24108,14988]};
const HALF_BASE=115,KINGPIN=70.9,HUB=103.4,RADIUS=54,LOCK=20*Math.PI/180;
const still=matchMedia('(prefers-reduced-motion:reduce)').matches;

export function start(canvas){
 const raw=new Int16Array(Uint8Array.from(atob(mesh),c=>c.charCodeAt(0)).buffer);
 const renderer=new T.WebGLRenderer({canvas,antialias:true,alpha:true});
 renderer.setPixelRatio(Math.min(devicePixelRatio,2));
 renderer.shadowMap.enabled=true;renderer.shadowMap.type=T.PCFSoftShadowMap;
 renderer.toneMapping=T.ACESFilmicToneMapping;
 const scene=new T.Scene(),camera=new T.PerspectiveCamera(30,1,50,5000);

 const geo=k=>{const[o,n]=PARTS[k],p=new Float32Array(n*3);for(let i=0;i<n*3;i++)p[i]=raw[o*3+i]/20;
  const g=new T.BufferGeometry();g.setAttribute('position',new T.BufferAttribute(p,3));g.computeVertexNormals();return g};
 const mat=(color,rough,metal=0)=>new T.MeshStandardMaterial({color,roughness:rough,metalness:metal});
 const plastic=mat('#2c3130',.55),plate=mat('#222726',.45),alu=mat('#c3cac9',.35,.35),steel=mat('#7f888a',.35,.45),red=mat('#d3231c',.4),brass=mat('#c9a24a',.35,.4),blue=mat('#2f74c0',.5),pcb=mat('#1f8a4c',.55),yellow=mat('#f2b91d',.5),white=mat('#e9ecea',.6),tire=new T.MeshStandardMaterial({vertexColors:true,roughness:.8});
 const add=(parent,g,m)=>{const o=new T.Mesh(g,m);o.castShadow=o.receiveShadow=true;parent.add(o);return o};

 const car=new T.Group();car.position.y=RADIUS;scene.add(car);
 const links={};for(const k of['ftie','rtie','fdrag','rdrag','farm','rarm'])links[k]=add(car,geo(k),/arm/.test(k)?red:steel);
 const wheelGeo=geo('wheel'),corners=[];
 {const p=wheelGeo.attributes.position,c=new Float32Array(p.count*3),rubber=new T.Color('#343938'),rim=new T.Color('#4a504e');
  for(let i=0;i<p.count;i+=3){let far=0;for(let j=0;j<3;j++)far=Math.max(far,Math.hypot(p.getY(i+j),p.getZ(i+j)));for(let j=0;j<3;j++)(far<36?rim:rubber).toArray(c,(i+j)*3)}
  wheelGeo.setAttribute('color',new T.BufferAttribute(c,3))}
 // White lettering on the outside of each tire.
 const letters=(()=>{const c=document.createElement('canvas');c.width=c.height=512;const g=c.getContext('2d');g.fillStyle='#fff';g.font='italic 900 50px Arial,sans-serif';g.textAlign='center';g.textBaseline='middle';g.translate(256,256);
  for(const[word,at]of[['TOYO TIRES',0],['PROXES',Math.PI]]){const n=word.length;[...word].forEach((ch,i)=>{g.save();g.rotate(at+(i-(n-1)/2)*.185);g.fillText(ch,0,-214);g.restore()})}
  const t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;t.anisotropy=4;return new T.MeshStandardMaterial({map:t,transparent:true,roughness:.8,polygonOffset:true,polygonOffsetFactor:-2})})();
 const ringGeo=new T.RingGeometry(35,50,64).rotateY(Math.PI/2);
 for(const[k,x,z]of[['fl',1,1],['fr',-1,1],['rl',1,-1],['rr',-1,-1]]){
  const pivot=new T.Group();pivot.position.set(x*KINGPIN,0,z*HALF_BASE);car.add(pivot);
  const kn=add(pivot,geo(k),steel);kn.position.set(-x*KINGPIN,0,-z*HALF_BASE);
  const spin=new T.Group();spin.position.x=x*(HUB-KINGPIN);pivot.add(spin);
  const w=add(spin,wheelGeo,tire);w.rotation.y=x>0?0:Math.PI;w.position.x=-x*21.5;
  const label=new T.Mesh(ringGeo,letters);label.rotation.y=x>0?0:Math.PI;label.position.x=x*21.9;spin.add(label);
  corners.push({pivot,spin,x,z});
 }

 // Body of the finished car. Sensors sit at the positions we measured.
 const top=new T.Group();car.add(top);
 const box=(w,h,d,x,y,z,m)=>{const o=add(top,new T.BoxGeometry(w,h,d),m);o.position.set(x,y-RADIUS,z);return o};
 const rod=(r,a,b,m)=>{const p=new T.Vector3(a[0],a[1]-RADIUS,a[2]),q=new T.Vector3(b[0],b[1]-RADIUS,b[2]),o=add(top,new T.CylinderGeometry(r,r,p.distanceTo(q),20),m);o.position.copy(p).add(q).multiplyScalar(.5);o.quaternion.setFromUnitVectors(new T.Vector3(0,1,0),q.sub(p).normalize());return o};
 const slab=(pts,h,y,m)=>{const o=add(top,new T.ExtrudeGeometry(new T.Shape(pts.map(([x,z])=>new T.Vector2(x,-z))),{depth:h,bevelEnabled:false}).rotateX(-Math.PI/2),m);o.position.y=y-RADIUS;return o};
 // frame rails, axles and drive motors
 for(const x of[-34,34]){box(20,20,186,x,100,0,alu);for(const z of[-60,60])box(7,34,10,x,76,z*1.45,plastic)}
 for(const z of[-83,83])box(48,20,20,0,100,z,alu);
 for(const z of[-1,1]){rod(7,[-58,54,z*115],[58,54,z*115],steel);
  const d=add(top,new T.SphereGeometry(20,28,18),steel);d.scale.set(1.05,1,.95);d.position.set(z*-6,0,z*113);
  const c=add(top,new T.CylinderGeometry(17.5,19,9,28).rotateX(z*Math.PI/2),red);c.position.set(z*-6,0,z*132);
  rod(12.5,[z*10,76,z*6],[z*10,76,z*62],alu);rod(4,[z*10,70,z*62],[0,56,z*98],steel);
  box(38,30,20,z*-2,98,z*104,plastic)}
 // aluminum plate with cut corners
 slab([[-73,128],[-58,148],[58,148],[73,128],[73,-128],[58,-142],[-58,-142],[-73,-128]],3,116,mat('#8b9392',.35,.4));
 // struts that carry the narrow top plate
 for(const x of[-1,1])for(const[z,t]of[[-117,-34],[118,48]]){const a=[x*56,119,z],b=[x*19,235,t],mix=k=>a.map((v,i)=>v+(b[i]-v)*k);rod(4.2,mix(.1),mix(.9),alu);rod(6.5,a,mix(.16),plastic);rod(6.5,mix(.84),b,plastic);box(24,5,20,x*56,121,z,plastic)}
 slab([[-31,-38],[-22,-18],[-22,96],[-31,112],[-31,164],[-24,171],[24,171],[31,164],[31,112],[22,96],[22,-18],[31,-38],[31,-50],[-31,-50]],5,234,plate);
 for(const x of[-1,1])rod(3,[x*18,234,104],[x*26,213,61],plastic)
 // LiDAR hangs under the front; brass standoffs hold it
 for(const x of[-24,24])for(const z of[117,163])rod(2.6,[x,231,z],[x,243,z],brass);
 box(58,26,58,0,218,139.7,plastic);rod(26,[0,205,139.7],[0,178,139.7],plate);rod(26.4,[0,191,139.7],[0,185,139.7],mat('#0b0d0d',.15,.2));
 // cameras, both tipped 18 degrees toward the ground
 const eye=(z,f,tilt)=>{const g=new T.Group();g.position.set(0,259-RADIUS,z);g.rotation.x=tilt;top.add(g);const part=(geo,m,x,y,d)=>{const o=add(g,geo,m);o.position.set(x,y,d);return o};
  part(new T.BoxGeometry(76,27,20),plastic,0,2,0);part(new T.BoxGeometry(44,17,14),plastic,0,-1,f*14);part(new T.CylinderGeometry(8.5,8.5,6,28).rotateX(Math.PI/2),plate,0,1,f*22);part(new T.CylinderGeometry(5.5,5.5,1.5,24).rotateX(Math.PI/2),mat('#26343f',.08,.6),0,1,f*25.6);
  part(new T.BoxGeometry(30,14,10),plastic,0,-15,-f*2)};
 const down=T.MathUtils.degToRad(18);eye(148,1,down);eye(-60,-1,-down);
 // electronics: Nucleo case in front, Raspberry Pi on its battery behind, a motor driver on each side
 box(128,28,66,0,133,104,plastic);for(let i=0;i<9;i++)box(5,.8,34,-48+i*12,147.3,108,plate);for(let i=0;i<10;i++)box(4,12,.8,-46+i*10,134,137.3,plate);
 box(82,24,54,0,134,-30,blue);for(const y of[150,164])box(88,2,58,0,y,-30,pcb);box(40,11,34,-8,171,-26,white);box(16,13,18,30,172,-46,steel);box(16,13,18,30,172,-26,steel);
 for(const x of[-1,1]){box(3,56,42,x*63,148,14,blue);box(12,9,30,x*57,168,14,pcb);for(let i=0;i<11;i++)box(20,1.8,42,x*74,122+i*5.2,14,plate);box(5,56,42,x*66,148,14,plastic)}
 box(30,16,22,-34,128,-104,plastic);box(24,18,30,26,129,-106,plastic);box(16,9,10,44,125,-84,yellow);box(16,9,10,-46,126,-78,yellow);box(10,16,9,-28,144,-122,yellow);
 {const b=box(4,34,16,50,178,85,pcb);b.rotation.set(-.5,0,.3)}
 // wiring
 const paint=['#d9281f','#f0b71c','#ef7d1a','#2b7fd4','#eceeed','#22a052','#17191a','#8b4fc0'].map(c=>mat(c,.55));
 const wire=(r,m,...p)=>add(top,new T.TubeGeometry(new T.CatmullRomCurve3(p.map(v=>new T.Vector3(v[0],v[1]-RADIUS,v[2]))),22,r,6),m);
 for(let i=0;i<20;i++){const u=(i*.618)%1,v=(i*.381)%1,x=-46+92*u;wire(1.15,paint[i%8],[x,147,82+18*v],[x*.9+8*(v-.5),182+16*v,58-16*u],[x*.5+14*(u-.5),186+14*u,16-18*v],[-30+60*v,166,-14-20*u])}
 for(const x of[-1,1]){for(let i=0;i<4;i++)wire(1.1,paint[(i*3+(x>0?1:0))%8],[x*56,164,4+i*6],[x*46,184+i*3,24+i*8],[x*(36-i*7),172,58],[x*(30-i*8),147,84]);
  wire(2.1,paint[0],[x*55,132,30],[x*66,138,52],[x*62,130,74],[x*44,124,62]);wire(2.1,paint[0],[x*52,130,-4],[x*64,146,-34],[x*50,150,-66],[x*34,130,-94]);wire(2.1,paint[6],[x*50,128,-6],[x*58,136,-44],[x*46,140,-76],[x*26,132,-100]);
  for(let i=0;i<3;i++)wire(1.2,paint[[2,0,6][i]],[x*(36+i*3),126,136],[x*(38+i*3),126,150],[x*(34+i*3),106,151],[x*12,100,114])}
 wire(2.2,plastic,[14,258,134],[20,272,104],[16,246,76],[14,220,60],[26,176,-10]);wire(2.2,plastic,[-14,254,-52],[-26,236,-66],[-30,196,-70],[-30,170,-48]);
 // LED light strips
 const amber=new T.MeshBasicMaterial({color:'#ffb047',toneMapped:false});for(const x of[-14,14]){const l=new T.Mesh(new T.BoxGeometry(5.5,3,150),amber);l.position.set(x,241-RADIUS,42);top.add(l)}
 // adds light without covering what is behind the see-through canvas
 const add1={transparent:true,depthWrite:false,blending:T.CustomBlending,blendSrc:T.OneFactor,blendDst:T.OneFactor,blendSrcAlpha:T.ZeroFactor,blendDstAlpha:T.OneFactor};
 const glow=new T.Mesh(new T.PlaneGeometry(190,300).rotateX(-Math.PI/2),new T.ShaderMaterial({...add1,
  vertexShader:'varying vec2 p;void main(){p=position.xz;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
  fragmentShader:'varying vec2 p;float b(float x){vec2 q=vec2(p.x-x,max(abs(p.y)-75.,0.));return exp(-length(q)/13.);}void main(){float e=smoothstep(95.,60.,abs(p.x))*smoothstep(150.,110.,abs(p.y));gl_FragColor=vec4(vec3(1.,.36,.04)*(b(-14.)+b(14.))*.42*e,1.);}'}));glow.position.set(0,243-RADIUS,42);top.add(glow);
 const halo=(()=>{const c=document.createElement('canvas');c.width=c.height=128;const g=c.getContext('2d'),r=g.createRadialGradient(64,64,0,64,64,64);r.addColorStop(0,'#94480f');r.addColorStop(.4,'#2e1403');r.addColorStop(1,'#000');g.fillStyle=r;g.fillRect(0,0,128,128);const t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;return t})();
 for(const z of[0,84]){const h=new T.Sprite(new T.SpriteMaterial({map:halo,...add1}));h.scale.set(190,150,1);h.position.set(0,246-RADIUS,z);top.add(h);const l=new T.PointLight('#ff8a24',1.7,250,0);l.position.set(0,268-RADIUS,z);top.add(l)}
 {const led=new T.Mesh(new T.SphereGeometry(2.4,12,8),new T.MeshBasicMaterial({color:'#4dff7a',toneMapped:false}));led.position.set(53,190-RADIUS,88);top.add(led)}
 const fan=new T.Mesh(new T.CircleGeometry(430,64,Math.PI,Math.PI).rotateX(-Math.PI/2),new T.ShaderMaterial({transparent:true,depthWrite:false,side:T.DoubleSide,uniforms:{s:{value:0}},
  vertexShader:'varying vec2 p;void main(){p=position.xz;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
  fragmentShader:'varying vec2 p;uniform float s;void main(){float r=length(p)/430.,t=fract((atan(p.y,p.x)-s)/6.2832);float ring=1.-smoothstep(0.,1.5,abs(fract(r*4.-.02)-.5)/fwidth(r*4.));gl_FragColor=vec4(.25,1.,.55,(1.-r)*(.07+.5*pow(t,7.))+ring*.16*(1.-r));}'}));
 fan.position.set(0,188-RADIUS,139.7);top.add(fan);

 // Ground grid that slides under the car the way the real floor would.
 const ground=new T.Mesh(new T.PlaneGeometry(3000,3000).rotateX(-Math.PI/2),new T.ShaderMaterial({transparent:true,depthWrite:false,uniforms:{o:{value:new T.Vector2},a:{value:0}},
  vertexShader:'varying vec2 p;void main(){p=position.xz;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
  fragmentShader:'varying vec2 p;uniform vec2 o;uniform float a;void main(){vec2 q=mat2(cos(a),-sin(a),sin(a),cos(a))*p+o;vec2 g=abs(fract(q/100.-.5)-.5)/fwidth(q/100.);float l=1.-min(min(g.x,g.y),1.);gl_FragColor=vec4(.2,.85,.45,l*.55*smoothstep(900.,150.,length(p)));}'}));
 scene.add(ground);
 const shade=new T.Mesh(new T.PlaneGeometry(1600,1600).rotateX(-Math.PI/2),new T.ShadowMaterial({opacity:.55}));shade.position.y=.5;shade.receiveShadow=true;scene.add(shade);

 scene.add(new T.HemisphereLight('#ffffff','#1c2a22',1.6));
 const sun=new T.DirectionalLight('#ffffff',3.2);sun.position.set(300,700,350);sun.castShadow=true;sun.shadow.mapSize.set(2048,2048);sun.shadow.radius=5;
 Object.assign(sun.shadow.camera,{left:-320,right:320,top:320,bottom:-320,near:100,far:1600});sun.shadow.bias=-.0006;sun.shadow.normalBias=1;scene.add(sun);
 const rim=new T.DirectionalLight('#b5ffd2',.75);rim.position.set(-500,250,-500);scene.add(rim);

 // front and rear steering angles, positive to the left
 const MODES={straight:[0,0],turn:[LOCK,-LOCK],crab:[LOCK,LOCK]};
 let goal=MODES.turn,front=0,rear=0,roll=0,yaw=.72,pitch=.42,heading=0;
 const pos=new T.Vector2;
 // Ackermann: each wheel points square to the shared turning centre.
 const wheelAngle=(axle,x)=>{const other=axle.z>0?rear:front,own=axle.z>0?front:rear,c=(Math.tan(front)-Math.tan(rear))/(2*HALF_BASE);
  if(Math.abs(c)<1e-6)return own;const R=1/c;return Math.atan(Math.tan(own)*R/(R-x*KINGPIN))};
 const pose=()=>{
  for(const c of corners){c.pivot.rotation.y=wheelAngle(c,c.x);c.spin.rotation.x=roll}
  for(const[p,s,a]of[['f',1,front],['r',-1,rear]]){const d=-s*Math.sin(a)*19*-1;links[p+'tie'].position.x=d;links[p+'drag'].position.x=d;links[p+'arm'].position.x=d*.5}
  ground.material.uniforms.o.value.copy(pos);ground.material.uniforms.a.value=heading;
  const D=view.dist;camera.position.set(Math.sin(yaw)*Math.cos(pitch)*D,Math.sin(pitch)*D+view.y,Math.cos(yaw)*Math.cos(pitch)*D);camera.lookAt(0,view.y,0);
  renderer.render(scene,camera)};
 const view={dist:980,y:118};
 const step=dt=>{
  const k=1-Math.exp(-dt*5);front+=(goal[0]-front)*k;rear+=(goal[1]-rear)*k;
  const v=150,curve=(Math.tan(front)-Math.tan(rear))/(2*HALF_BASE),slip=Math.atan((Math.tan(front)+Math.tan(rear))/2);
  roll+=v*dt/RADIUS;fan.material.uniforms.s.value-=dt*2.4;const h=heading+slip;pos.x+=Math.sin(h)*v*dt;pos.y+=Math.cos(h)*v*dt;heading+=v*curve*dt};
 const size=()=>{const r=canvas.parentElement.getBoundingClientRect();if(!r.width)return;renderer.setSize(r.width,r.height,false);camera.aspect=r.width/r.height;view.dist=980*Math.max(1,1.1/camera.aspect);camera.updateProjectionMatrix();pose()};
 const sizer=new ResizeObserver(size);sizer.observe(canvas.parentElement);size();

 let seen=true,last=0,raf=0;
 const loop=t=>{raf=0;if(!seen||document.hidden)return;step(Math.min((t-last)/1000,.05));last=t;pose();raf=requestAnimationFrame(loop)};
 const run=()=>{if(!still&&!raf){last=performance.now();raf=requestAnimationFrame(loop)}};
 const watcher=new IntersectionObserver(e=>{seen=e[0].isIntersecting;if(seen)run()});watcher.observe(canvas);
 document.addEventListener('visibilitychange',run);

 let drag=null;
 canvas.onpointerdown=e=>{drag=[e.clientX,e.clientY];canvas.setPointerCapture(e.pointerId)};
 canvas.onpointermove=e=>{if(!drag)return;yaw-=(e.clientX-drag[0])*.008;pitch=Math.min(1.45,Math.max(.08,pitch+(e.clientY-drag[1])*.006));drag=[e.clientX,e.clientY];if(!raf)pose()};
 canvas.onpointerup=canvas.onpointercancel=()=>{drag=null};
 const settle=()=>{for(let i=0;i<60;i++){step(.03)}pose()};
 if(still)settle();
 return{top,mode(m){goal=MODES[m];if(still)settle()},view(y,p){yaw=y;pitch=p;pose()},frame(m,y,p,d){cancelAnimationFrame(raf);raf=0;seen=false;goal=MODES[m];for(let i=0;i<80;i++)step(.03);yaw=y;pitch=p;if(d)view.dist=d;pose()}};
}
