// Interactive model of the ETE 4851 four-wheel-steer car, drawn from the team's CAD.
// Units are millimetres. x is left, y is up, z is forward.
import * as T from './vendor/three.module.min.js';
import mesh from './robot-mesh.js';

const PARTS={chassis:[0,4056],fl:[4056,3870],fr:[7926,3870],rl:[11796,3870],rr:[15666,3870],ftie:[19536,756],rtie:[20292,756],fdrag:[21048,1440],rdrag:[22488,1440],farm:[23928,2118],rarm:[26046,2118],wheel:[28164,14988]};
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
 const shell=mat('#d6dad8',.55),dark=mat('#2a2f2d',.5),steel=mat('#8d9693',.35,.7),deck=mat('#d8b98a',.75),green=mat('#1fcf62',.45),tire=new T.MeshStandardMaterial({vertexColors:true,roughness:.75});
 const add=(parent,g,m)=>{const o=new T.Mesh(g,m);o.castShadow=o.receiveShadow=true;parent.add(o);return o};

 const car=new T.Group();car.position.y=RADIUS;scene.add(car);
 add(car,geo('chassis'),shell);
 const links={};for(const k of['ftie','rtie','fdrag','rdrag','farm','rarm'])links[k]=add(car,geo(k),/arm/.test(k)?green:steel);
 const wheelGeo=geo('wheel'),corners=[];
 {const p=wheelGeo.attributes.position,c=new Float32Array(p.count*3),rubber=new T.Color('#3b423f'),rim=new T.Color('#c9cfcc');
  for(let i=0;i<p.count;i+=3){let far=0;for(let j=0;j<3;j++)far=Math.max(far,Math.hypot(p.getY(i+j),p.getZ(i+j)));for(let j=0;j<3;j++)(far<36?rim:rubber).toArray(c,(i+j)*3)}
  wheelGeo.setAttribute('color',new T.BufferAttribute(c,3))}
 for(const[k,x,z]of[['fl',1,1],['fr',-1,1],['rl',1,-1],['rr',-1,-1]]){
  const pivot=new T.Group();pivot.position.set(x*KINGPIN,0,z*HALF_BASE);car.add(pivot);
  const kn=add(pivot,geo(k),green);kn.position.set(-x*KINGPIN,0,-z*HALF_BASE);
  const spin=new T.Group();spin.position.x=x*(HUB-KINGPIN);pivot.add(spin);
  const w=add(spin,wheelGeo,tire);w.rotation.y=x>0?0:Math.PI;w.position.x=-x*21.5;
  corners.push({pivot,spin,x,z});
 }

 // Simplified sensor shapes at the positions we measured on the real car.
 const top=new T.Group();car.add(top);
 const box=(w,h,d,x,y,z,m)=>{const o=add(top,new T.BoxGeometry(w,h,d),m);o.position.set(x,y-RADIUS,z);return o};
 const tube=(r,h,x,y,z,m)=>{const o=add(top,new T.CylinderGeometry(r,r,h,32),m);o.position.set(x,y-RADIUS,z);return o};
 {const o=new T.Shape([[-42,120],[-22,140],[22,140],[42,120],[42,-120],[22,-140],[-22,-140],[-42,-120]].map(v=>new T.Vector2(...v)));
  add(top,new T.ExtrudeGeometry(o,{depth:5,bevelEnabled:false}).rotateX(-Math.PI/2),deck).position.set(0,218-RADIUS,27)}
 for(const z of[-55,30])for(const x of[-14,14])tube(3.5,88,x,176,z,steel);
 box(60,26,18,0,205,156,dark);box(60,26,18,0,205,-101,dark);
 for(const[z,d]of[[165,1],[-110,-1]]){const l=tube(8,6,0,203.2,z+d*2,steel);l.rotation.x=Math.PI/2}
 tube(27,20,0,208,128,dark);tube(24,16,0,188,128,green);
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
 const rim=new T.DirectionalLight('#5dffa0',1.6);rim.position.set(-500,250,-500);scene.add(rim);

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
 const view={dist:980,y:95};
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
