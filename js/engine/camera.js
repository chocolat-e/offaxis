'use strict';
/* The camera is the game, so it has two states:
     flat  a lens so long (1.3 degrees) that depth disappears. The player turns it. This is where things get lined up.
     deep  wide, close, cutting to a new angle on the beat. This is the reward.
   Going between them keeps the framing and changes only the lens, so the world visibly folds and unfolds (a dolly zoom). */
const RS={ // angles around the skater: b behind(+)/ahead(-), x sideways, y up, la look-ahead, ly look height
  low:t=>({b:5-t*.5,x:1.7,y:1.1,la:9,ly:1.9,f:104-t*7,roll:.11}),
  high:t=>({b:11-t*1.2,x:1.4-t,y:6.4,la:12,ly:.6,f:70-t*6,roll:-.04}),
  diag:t=>({b:7,x:4.6-t*1.2,y:3.4-t*.8,la:9,ly:1.4,f:82-t*7,roll:-.1}),
  tele:t=>({b:30-t*3,x:4,y:7,la:4,ly:1.8,f:17+t*3,roll:.05}),
  helmet:t=>({b:1.7,x:.3,y:4.3,la:15,ly:.7,f:112-t*5,roll:.05}),
  side:t=>({b:-4+t*2,x:17,y:3.4,la:3,ly:2.4,f:42+t*2,roll:0}),
  sidelow:t=>({b:-2-t*2,x:9,y:.7,la:3,ly:2.9,f:72-t*3,roll:-.07}),
  top:t=>({b:3,x:3-t*1.5,y:22+t*2,la:7,ly:0,f:54-t*4,roll:.2-t*.2}),
  face:t=>({b:-6.4+t*1.6,x:1.8-t*.9,y:1.4,la:0,ly:2.2,f:64+t*18,roll:.1}),
  close:t=>({b:-2.2+t*2,x:4,y:1.2,la:.2,ly:2,f:82-t*9,roll:-.13}),
  orbit:t=>{const a=.6+t*2.2;return{b:Math.cos(a)*7,x:Math.sin(a)*6,y:1.6+Math.sin(t*2)*1.4,la:.2,ly:2,f:88-t*12,roll:.18-t*.14}},
  under:t=>({b:-4.6+t*2.2,x:3.2,y:-2+t*.5,la:0,ly:2,f:92-t*8,roll:.17}),
  rear:t=>({b:5.4-t*.8,x:-1.8,y:2.7,la:11,ly:.8,f:98-t*7,roll:-.1}),
  // for runs and rails: over the skater's head, so what is coming is never hidden
  run1:t=>({b:12-t*.8,x:1.6,y:7,la:14,ly:.4,f:68-t*3,roll:-.03}),
  run2:t=>({b:9,x:-4.2+t*.8,y:5.8,la:13,ly:.6,f:82-t*4,roll:.09}),
  run3:t=>({b:15-t,x:0,y:10-t*.6,la:15,ly:0,f:60,roll:0}),
  run4:t=>({b:8-t*.4,x:3.4-t*.6,y:5.2,la:15,ly:1,f:96-t*5,roll:-.1}),
  rail1:t=>({b:8.6-t*.4,x:1.4,y:4.8,la:10,ly:1,f:84-t*3,roll:0}),
  rail2:t=>({b:12-t*.6,x:-2.6,y:6.6,la:9,ly:1,f:66,roll:0}),
  rail3:t=>({b:6.6,x:-1.7+t*.4,y:4.4,la:12,ly:1,f:104-t*4,roll:0})
};
const RUNS=['run1','run2','run3','run4'],RAILS=['rail1','rail2','rail3'];
const LINKS=['low','high','diag','tele','helmet','side','sidelow','top','face','close','orbit','under','rear'];
const cam={w:1,wt:1,shot:'high',t:0,dur:1.8,m:1,k:0,kv:0,fov:1.3,bw:1,lastBeat:-1,clock:0,seen:{},from:null,fh:0,snap:true,phi:0};
const Pz=()=>({p:V(),t:V(),u:V(0,1,0),f:70}),D=Pz(),F=Pz(),ref=Pz();
const fx={neg:0,swap:0,white:0,wd:6,imp:0,shake:0,stop:0,ts:1,beat:0,mis:0,warn:0};
const flog=[];
/* every full-screen flash goes through here, so there can never be more than TUNE.flashPerSecond of them */
function flash(kind){
  if(!opt.flash)return false;const now=performance.now();while(flog.length&&now-flog[0]>1000)flog.shift();const cost=kind==='cut'||kind==='zone'?1:2;if(flog.length+cost>TUNE.flashPerSecond)return false;for(let i=0;i<cost;i++)flog.push(now);const full=opt.flash>1; // an inverted flash counts double
  if(kind==='lock'){fx.neg=full?.075:0;fx.white=full?.8:.3;fx.wd=5}
  else if(kind==='cut'){fx.swap=full?.055:0;fx.mis=Math.max(fx.mis,10)}
  else if(kind==='hit'){fx.neg=full?.1:0;fx.white=.3;fx.wd=6}
  else if(kind==='zone'){fx.white=full?1:.45;fx.wd=1.8}
  else if(kind==='impact'){fx.imp=full?.17:0;fx.white=full?0:.35;fx.wd=5;fx.mis=14}
  return true}
const punch=a=>{cam.kv+=a*10*(opt.cam?1:.3)},shake=a=>{fx.shake=Math.max(fx.shake,a*(opt.cam?1:.3))};
const curBoss=()=>{const q=pieces[game.j];return q&&q.boss?q.boss:null};
const _t=V(),_u=V(),_w=V(),_o=V(),_h=V(),_n=V();
const portrait=()=>innerWidth<innerHeight*.9;

/* arena angles: always the skater, the boss, and whatever is travelling between them */
const AS={
  shoulder:(t,b,o)=>{o.p.copy(P.pos).addScaledVector(_o,9.5-t*.8).addScaledVector(AY,5).addScaledVector(P.f,-5*cam.m);o.t.lerpVectors(P.pos,_h,.42);o.f=78-t*3},
  hero:(t,b,o)=>{o.p.copy(P.pos).addScaledVector(P.f,8-t).addScaledVector(_o,4.5).addScaledVector(AY,.2);o.t.lerpVectors(P.pos,_h,.26);o.f=98-t*5;o.r=.07},
  bossview:(t,b,o)=>{_n.copy(P.f).multiplyScalar(cam.m*13);o.p.copy(_h).addScaledVector(_o,-4).add(_n).addScaledVector(AY,b.def.top*.5+3-t);o.t.copy(P.pos);o.f=56-t*4;o.r=-.06},
  arena:(t,b,o)=>{o.p.copy(b.q.C).addScaledVector(AY,58-t*3).addScaledVector(_o,34).addScaledVector(P.f,10);o.t.copy(b.q.C).addScaledVector(_o,10);o.f=52},
  chase:(t,b,o)=>{o.p.copy(P.pos).addScaledVector(P.f,-7.5+t*.5).addScaledVector(_o,3.4).addScaledVector(AY,2.6);o.t.copy(P.pos).addScaledVector(P.f,9).addScaledVector(_o,-5).addScaledVector(AY,2);o.f=100-t*5;o.r=-.1},
  long:(t,b,o)=>{o.p.copy(P.pos).addScaledVector(_o,46-t*3).addScaledVector(AY,7);o.t.lerpVectors(P.pos,_h,.2);o.f=31+t*2},
  front:(t,b,o)=>{o.p.copy(P.pos).addScaledVector(P.f,13).addScaledVector(_o,9).addScaledVector(AY,3.4);o.t.lerpVectors(P.pos,_h,.34);o.f=70+t*3;o.r=.05},
  // introductions
  intro1:(t,b,o)=>{const a=b.face+.5-t*.35;o.p.copy(b.q.C).add(_n.set(-Math.sin(a)*21,-4+t*1.4,-Math.cos(a)*21));o.t.copy(_h).addScaledVector(AY,-1);o.f=86-t*8;o.r=.16},
  intro2:(t,b,o)=>{const a=b.face-.12;o.p.copy(_h).add(_n.set(-Math.sin(a)*(26-t*5),-1.5,-Math.cos(a)*(26-t*5)));o.t.copy(_h);o.f=34+t*t*17;o.r=-.12+t*.05},
  // finishing blows
  fchase:(t,b,o)=>{o.p.copy(P.pos).addScaledVector(P.f,-7.4+t*2.4).addScaledVector(P.u,2.2).addScaledVector(P.r,2.2*cam.m);o.t.copy(P.pos).addScaledVector(P.f,12);o.f=96+t*24;o.r=.2-t*.35},
  ffront:(t,b,o)=>{o.p.copy(P.pos).addScaledVector(P.f,6).addScaledVector(P.r,3.6*cam.m).addScaledVector(P.u,-.6);o.t.copy(P.pos).addScaledVector(P.u,.8);o.f=78+t*14;o.r=-.2},
  slam:(t,b,o)=>{const J=b.J,d=J?J.d:b.hitDir||AZ;_n.copy(d).setY(0).normalize();o.p.copy(_h).addScaledVector(_n,-34+t*4).addScaledVector(AY,6).add(_w.set(-_n.z,0,_n.x).multiplyScalar(12*cam.m));o.t.copy(_h);o.f=58-t*10;o.r=.1},
  breel:(t,b,o)=>{_n.copy(b.hitDir||AZ).setY(0).normalize();o.p.copy(_h).addScaledVector(_n,-21-t*2.5).addScaledVector(AY,-1.5).add(_w.set(-_n.z,0,_n.x).multiplyScalar(10*cam.m));o.t.lerpVectors(_h,P.pos,.14);o.f=92-t*9;o.r=.12*cam.m},
  kill1:(t,b,o)=>{const a=b.face+.34*cam.m;o.p.copy(_h).add(_n.set(-Math.sin(a)*25,-3,-Math.cos(a)*25));o.t.copy(_h);o.f=78-t*34;o.r=.14},
  kill2:(t,b,o)=>{const a=b.face+.6+t*.5;o.p.copy(b.q.C).add(_n.set(-Math.sin(a)*(38+t*6),9+t*5,-Math.cos(a)*(38+t*6)));o.t.copy(_h).addScaledVector(AY,3);o.f=92-t*8;o.r=-.1}
};
Object.assign(AS,{
  // close combat: always facing the boss, so left on screen is left on the keys
  combo:(t,b,o)=>{const c=b.c,a=c.a||0,v=c.v||0,q=[[31,1,58],[28,-6,74],[33,10,54],[25,-2,86]][v];_n.copy(b.out||_o).applyAxisAngle(AY,a);o.p.copy(_h).addScaledVector(_n,q[0]-Math.min(t,1.5)*2.4).addScaledVector(AY,q[1]);o.t.copy(_h).addScaledVector(AY,1.6);o.f=q[2]-t*3;o.r=[.05,-.13,.1,.16][v]*(a<0?-1:1)},
  rodeo:(t,b,o)=>{_n.set(-Math.sin(b.face),0,-Math.cos(b.face));o.p.copy(P.pos).addScaledVector(_n,-10.5).addScaledVector(AY,3.6);o.t.copy(P.pos).addScaledVector(_n,7).addScaledVector(AY,-2.4);o.f=80+Math.sin(t*2)*9;o.r=game.balOn?game.bal*.55:0},
  clash:(t,b,o)=>{const g=b.c?clamp(b.c.g,0,1):0,v=b.c?b.c.v%3:0;_n.copy(b.out||_o);_w.crossVectors(_n,AY).multiplyScalar(cam.m*[1,.8,1][v]).addScaledVector(_n,[.15,.75,-.12][v]).normalize();o.t.copy(P.pos).addScaledVector(_n,-3.2);o.p.copy(o.t).addScaledVector(_w,[21,15,12][v]-g*5).addScaledVector(AY,[1,4,-3][v]);o.f=[64,82,92][v]-g*12;o.r=[.08,-.2,.24][v]*cam.m+(b.lean||0)*.3}
});
const CLOSE=['combo','rodeo','clash'],AHEAD=['chase','shoulder','long'],UNDER=['shoulder','chase','long','hero'],FLIPS=['shoulder','chase','long','hero','front'];
const FIGHT=['shoulder','hero','bossview','arena','chase','long','front'];

/* is something standing between this angle and the skater? */
const ray=new T.Raycaster();
function blocked(){const f=cam.bw;cam.bw=1;deepPose();cam.bw=f;_w.copy(P.pos).sub(D.p);const l=_w.length();ray.set(D.p,_w.normalize());ray.near=0;ray.far=l-1.6;for(const q of[pieces[game.j],pieces[game.j+1]])if(q&&q.g&&q.g.visible&&ray.intersectObject(q.g.children[0],false).length)return true;return false}
function shotNow(name,hard,tries=0){
  if(portrait()&&(name==='side'||name==='long'))name=name==='side'?'diag':'arena';
  cam.from=hard?null:{p:_w.copy(D.p).sub(P.pos).clone(),t:D.t.clone().sub(P.pos),u:D.u.clone(),f:D.f};cam.bw=hard?1:0;cam.shot=name;cam.t=0;cam.m=Math.random()<.5?-1:1;cam.dur=TUNE.cutBeats*BT()*(opt.cam?1:2)*(FIGHT.includes(name)||RAILS.includes(name)||RUNS.includes(name)?2:1);
  if(tries<3&&cam.w<.5&&game.mode==='play'&&RS[name]&&blocked()){cam.seen[name]=1;return shotNow(next(roadShots()),hard,tries+1)}
  if(hard)punch(6);if(cam.w<.5)sfx.cut();cam.seen[name]=1}
const roadShots=()=>{const q=pieces[game.j];return q&&q.kind==='run'?RUNS:q&&q.kind==='grind'?RAILS:LINKS};
function next(list){let p=list.filter(n=>!cam.seen[n]&&n!==cam.shot);if(!p.length){for(const n of list)delete cam.seen[n];p=list.filter(n=>n!==cam.shot)}return any(p)}
function direct(rdt){
  cam.t+=rdt;cam.clock+=rdt;const b=Math.floor(beatClock()/BT()),on=b!==cam.lastBeat;cam.lastBeat=b;if(on)fx.beat=1;
  if(game.mode!=='play'||cam.w>.6)return;const B=curBoss();
  if(B&&P.s>B.q.s0){const s=B.st;
    if(s==='intro'){const n=B.t<1.3?'intro1':B.t<2.55?'intro2':'shoulder';if(cam.shot!==n)shotNow(n,true);return}
    if(s==='dead')return;
    if(CLOSE.includes(s)){if(cam.shot!==s)shotNow(s,true);else if(s==='clash'&&on&&cam.t>BT()*3.5){B.c.v++;shotNow('clash',true)}return}
    const L=P.flip&1?UNDER:B.ahead?AHEAD:FIGHT;
    if(s==='strike'){if(game.fly){if(cam.shot==='fchase'&&game.fly.t/game.fly.dur>.46)shotNow('ffront',true)}else if(B.J&&(B.J.kind==='cover'||B.J.fit)){if(cam.shot!=='slam')shotNow('slam',true)}else if(on&&cam.t>.5)shotNow(next(['hero','chase','front']),true);return}
    if(cam.shot==='breel'&&cam.t<1.15)return;
    if(!FIGHT.includes(cam.shot)||(P.flip&1&&!FLIPS.includes(cam.shot)))return shotNow(next(L),true);
    if(on&&cam.t>=cam.dur-.1&&(B.next===undefined||B.next>.6||B.next<0))shotNow(next(L),cam.n=!cam.n);
    return}
  if(P.st==='fall')return;
  const q=pieces[game.j];if(q&&q.free){const L=roadShots();if(!L.includes(cam.shot)||(on&&cam.t>=cam.dur-.1&&!(q.near<.75)))shotNow(next(L),q.kind==='run'&&Math.random()<.4);return}
  if(!LINKS.includes(cam.shot)||(on&&cam.t>=cam.dur-.1)){const l=P.y>0?['orbit','under','close','sidelow']:LINKS;shotNow(next(l),Math.random()<.6)}
}
function deepPose(){
  const B=curBoss();D.r=0;if(B){_o.copy(P.pos).sub(B.q.C).setY(0).normalize();bHead(B,_h)}
  const a=AS[cam.shot];
  if(a&&B){a(cam.t,B,D);D.u.copy(AY);
    // hanging under the ring: the camera swings below it and the whole world turns over
    if(FLIPS.includes(cam.shot)&&!B.hold&&!game.fly&&Math.abs(Math.sin(cam.phi/2))>.003){D.p.y=P.pos.y+(D.p.y-P.pos.y)*Math.cos(cam.phi);D.u.applyAxisAngle(_w.copy(D.t).sub(D.p).normalize(),cam.phi)}}
  else if(P.st==='fall'&&game.fall){D.t.copy(P.pos);D.p.copy(game.fall.cam);D.f=62-cam.t*8;D.u.copy(AY)}
  else{const q=RS[RS[cam.shot]?cam.shot:'high'](cam.t),m=cam.m;sp_(P.s-q.b,q.x*m,q.y+P.y*.6,cam.phi,D.p);sp_(P.s+q.la,0,q.ly+P.y*.8,cam.phi,D.t);frame(P.s,ref2);D.u.copy(ref2.u).multiplyScalar(Math.cos(cam.phi)).addScaledVector(ref2.r,Math.sin(cam.phi));if(cam.shot==='top')D.u.lerp(ref2.f,.85).normalize();D.f=q.f;D.r=game.balOn?game.bal*.55:q.roll*m}
  if(cam.bw<1&&cam.from){const e=ease(cam.bw);D.p.lerp(_w.copy(P.pos).add(cam.from.p),1-e);D.t.lerp(_w.copy(P.pos).add(cam.from.t),1-e);D.u.lerp(cam.from.u,1-e).normalize();D.f=lerp(cam.from.f,D.f,e)+Math.sin(e*Math.PI)*14}
}
const ref2={p:V(),r:V(),u:V(),f:V()},_fr=V(),_fu=V(),_fd=V(),_fc=V();
function flatPose(rdt){
  const J=game.J||cam.J;if(!J)return;cam.J=J;
  // zooming: the camera backs off exactly as the lens gets longer, so the gap keeps its size and only the loose chunk grows or shrinks
  if(J.fit){const o=J.fit,r=2**(clamp(game.yaw-J.psi,o.lo,o.hi)/32),L=o.t/(1-Math.min(.97,o.s/r)),d=_fd.copy(J.d),h=Math.max(o.h,o.w/camera.aspect);_fr.crossVectors(d,AY).normalize();F.t.copy(o.C);F.f=2*Math.atan(h/2/L)/DEG;cam.fh=h;F.p.copy(F.t).addScaledVector(d,-L);F.u.crossVectors(_fr,d).normalize();return}
  const yaw=game.yaw,d=look(yaw,J.th,_fd);_fr.set(Math.cos(yaw*DEG),0,Math.sin(yaw*DEG));_fu.crossVectors(_fr,d).normalize();
  const o=J.pts()[0];let x0=1e9,x1=-1e9,y0=1e9,y1=-1e9,z=0,n=0;for(const p of J.pts()){_w.copy(p).sub(o);const x=_w.dot(_fr),y=_w.dot(_fu);x0=Math.min(x0,x);x1=Math.max(x1,x);y0=Math.min(y0,y);y1=Math.max(y1,y);z+=_w.dot(d);n++}
  const as=camera.aspect,h=clamp(Math.max((y1-y0)*1.18+13,((x1-x0)*1.12+13)/as),J.min||27,150);_fc.copy(o).addScaledVector(_fr,(x0+x1)/2).addScaledVector(_fu,(y0+y1)/2-h*(J.lift||0)).addScaledVector(d,z/n);
  if(cam.snap){F.t.copy(_fc);cam.fh=h;cam.snap=false}else{const k=1-Math.exp(-5*rdt);F.t.lerp(_fc,k);cam.fh+=(h-cam.fh)*k}
  F.f=TUNE.fovFlat;F.p.copy(F.t).addScaledVector(d,-cam.fh/(2*Math.tan(F.f*DEG/2)));F.u.copy(_fu)}
const _d1=V(),_d2=V();
function moveCam(dt,rdt){
  cam.wt=clamp(cam.wt,0,1);const sp=cam.wt>cam.w?1/TUNE.flat:1/TUNE.burst;cam.w=clamp(cam.w+Math.sign(cam.wt-cam.w)*rdt*sp,Math.min(cam.w,cam.wt),Math.max(cam.w,cam.wt));cam.bw=Math.min(1,cam.bw+rdt/.34);cam.phi=damp(cam.phi,P.phi,7,rdt);
  deepPose();flatPose(rdt);const w=cam.J||game.J?ease(cam.w):0,wild=opt.cam?1:.4;
  cam.kv+=(-cam.k*TUNE.fovSpring-cam.kv*TUNE.fovDamp)*rdt;cam.k+=cam.kv*rdt;
  let f=clamp(D.f+cam.k+fx.beat*2.6*wild,14,132);if(!opt.cam)f=clamp(f,30,92);const as=camera.aspect;if(as<1.2)f=clamp(Math.atan(Math.tan(f*DEG/2)*Math.min(1.6,1.2/as))/DEG*2,14,134);
  let dist;
  if(w>=.999){camera.position.copy(F.p);_t.copy(F.t);_u.copy(F.u);f=F.f*(1+(cam.k*.004+fx.beat*.008)*wild);dist=F.p.distanceTo(F.t)}
  else if(w<=.001){camera.position.copy(D.p);_t.copy(D.t);_u.copy(D.u);dist=0}
  else{const dD=D.p.distanceTo(D.t),hD=2*dD*Math.tan(f*DEG/2),h=Math.exp(lerp(Math.log(hD),Math.log(cam.fh),w)),ff=Math.exp(lerp(Math.log(f),Math.log(F.f),w));_d1.copy(D.t).sub(D.p).normalize();_d2.copy(F.t).sub(F.p).normalize();if(_d1.dot(_d2)<-.95)_d1.addScaledVector(_fr,.3);_d1.lerp(_d2,w).normalize();_t.lerpVectors(D.t,F.t,w);dist=h/(2*Math.tan(ff*DEG/2));camera.position.copy(_t).addScaledVector(_d1,-dist);_u.copy(D.u).lerp(F.u,w).normalize();f=ff}
  const sh=fx.shake*fx.shake*.55*(w>.5?cam.fh/40:1),t=performance.now()*.001;
  _w.subVectors(_t,camera.position).normalize();camera.up.copy(_u).applyAxisAngle(_w,(D.r||0)*(1-w)*wild);if(Math.abs(camera.up.dot(_w))>.995)camera.up.copy(P.f);
  camera.lookAt(_t);camera.fov=cam.fov=f;camera.near=Math.max(.2,dist-60-(1-w)*400);camera.far=Math.max(900,dist+520);camera.updateMatrixWorld();
  camera.position.addScaledVector(_n.setFromMatrixColumn(camera.matrixWorld,0),Math.sin(t*71)*sh).addScaledVector(_n.setFromMatrixColumn(camera.matrixWorld,1),Math.cos(t*83)*sh);
  camera.updateProjectionMatrix();camera.updateMatrixWorld();
  U.uFocus.value.copy(w>.5?_t:P.pos);U.uFogN.value=lerp(60,95,w);
  if(w>.5||game.fly||curBoss())_t.copy(P.pos);else tp(P.s+40,0,1.5,_t);_t.project(camera);if(_t.z>1||Math.abs(_t.x)>1.4||Math.abs(_t.y)>1.4)_t.set(0,0,0);const vp=PU.uVP.value;vp.x=damp(vp.x,_t.x*.5+.5,9,rdt);vp.y=damp(vp.y,_t.y*.5+.5,9,rdt)
}
function effects(rdt){
  for(const k of['neg','swap','imp'])fx[k]=Math.max(0,fx[k]-rdt);fx.white=Math.max(0,fx.white-rdt*fx.wd*(.25+fx.white));fx.mis=damp(fx.mis,0,8,rdt);fx.shake=Math.max(0,fx.shake-rdt*2.4);fx.beat*=Math.exp(-8*rdt);
  const mv=opt.cam?1:.35,deep=1-cam.w,mid=Math.sin(cam.w*Math.PI);
  PU.uNeg.value=fx.neg>0?1:0;PU.uSwap.value=fx.swap>0?1:0;PU.uWhite.value=clamp(fx.white,0,1);PU.uImp.value=fx.imp>.085?2:fx.imp>0?1:0;PU.uWarn.value=damp(PU.uWarn.value,fx.warn,10,rdt);
  PU.uBlur.value=damp(PU.uBlur.value,(deep*(.05+clamp((cam.fov-80)/40,0,1)*.14+Math.abs(cam.kv)*.0006+(cam.bw<1?.08:0))+mid*.3+(game.fly?.08:0))*mv*(curBoss()&&!game.fly?.4:1),14,rdt);
  PU.uLens.value=damp(PU.uLens.value,clamp((cam.fov-72)/45,-.1,1)*.6*mv*deep,12,rdt);PU.uMis.value=1.5+fx.mis+Math.min(9,Math.abs(cam.kv)*.04)*mv;PU.uMisA.value+=rdt*.6;hullU.uAsp.value=camera.aspect}
