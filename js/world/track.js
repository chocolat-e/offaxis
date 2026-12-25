'use strict';
/* The line. Underneath, it is one ordinary, continuous path cut into pieces. The trick is where the next piece is DRAWN:
   it is pushed along one particular view direction. Seen from that direction the push is invisible and the pieces look joined;
   from anywhere else they are far apart. Lining up the view removes the push, so what looked joined becomes joined. */
const RES=2; // samples per unit of path
const pts=[],ups=[],fR=[],fU=[],fF=[],pieces=[];
const cur={p:V(),yaw:0};
const len=()=>pts.length/RES;
function push(p,u){pts.push(p.clone());ups.push(u.clone())}
function seg(L,turn=0,climb=0){const n=Math.round(L*RES),y0=cur.p.y,yaw0=cur.yaw;for(let i=1;i<=n;i++){const t=i/n;cur.yaw=yaw0+turn*sm(t);const sl=climb*6*t*(1-t)/L,h=Math.sqrt(Math.max(.15,1-sl*sl))/RES;cur.p.x+=Math.sin(cur.yaw)*h;cur.p.z-=Math.cos(cur.yaw)*h;cur.p.y=y0+climb*sm(t);push(cur.p,AY)}}
function loopSeg(r,shift){const n=Math.round(PI2*r*RES),f=V(Math.sin(cur.yaw),0,-Math.cos(cur.yaw)),s=V(Math.cos(cur.yaw),0,Math.sin(cur.yaw)),o=cur.p.clone();for(let i=1;i<=n;i++){const a=i/n*PI2,p=o.clone().addScaledVector(f,r*Math.sin(a)).addScaledVector(s,shift*sm(i/n));p.y+=r*(1-Math.cos(a));push(p,f.clone().multiplyScalar(-Math.sin(a)).add(V(0,Math.cos(a),0)))}cur.p.copy(o).addScaledVector(s,shift)}
function airSeg(L,up,down){const n=Math.round(L*RES),y0=cur.p.y,f=V(Math.sin(cur.yaw),0,-Math.cos(cur.yaw));for(let i=1;i<=n;i++){const t=i/n;cur.p.addScaledVector(f,1/RES);cur.p.y=y0+up*4*t*(1-t)-down*t*t;push(cur.p,AY)}}
/* b0: first sample of this unbroken stretch, so a fresh start never looks back at the old one */
function frames(a,b0=0){for(let i=Math.max(b0,a-1);i<pts.length;i++){const f=pts[Math.min(pts.length-1,i+1)].clone().sub(pts[Math.max(b0,i-1)]).normalize(),r=f.clone().cross(ups[i]).normalize(),u=r.clone().cross(f);fF[i]=f;fR[i]=r;fU[i]=u}}
const fr={p:V(),r:V(),u:V(),f:V()};
/* on a boss ring the path repeats for ever; lo is where the current stretch begins */
const ring={on:false,a:0,l:1};let lo=0;
function frame(s,o=fr){if(ring.on&&s>=ring.a+ring.l)s=ring.a+(s-ring.a)%ring.l;const x=clamp(s*RES,0,pts.length-1.001),i=x|0,t=x-i;o.p.lerpVectors(pts[i],pts[i+1],t);o.r.lerpVectors(fR[i],fR[i+1],t).normalize();o.u.lerpVectors(fU[i],fU[i+1],t).normalize();o.f.lerpVectors(fF[i],fF[i+1],t).normalize();return o}
function tp(s,x,y,o=V()){const m=len()-.6;let e=0;if(s<lo){e=s-lo;s=lo}else if(!ring.on&&s>m){e=s-m;s=m}const q=frame(s);o.copy(q.p).addScaledVector(q.r,x).addScaledVector(q.u,y);if(e)o.addScaledVector(q.f,e);return o}
const _b=V(),_v0=V();
function basis(s,x,y,m=new T.Matrix4()){tp(s,x,y,_b);m.makeBasis(fr.r,fr.u,_v0.copy(fr.f).negate());m.setPosition(_b);return m}
/* the line has two sides. phi is how far round it something sits: 0 on top, PI hanging underneath */
const sp_=(s,x,y,phi,o=V(),bump=0)=>{tp(s,0,0,o);const c=Math.cos(phi),n=Math.sin(phi),h=y+.27+bump;return o.addScaledVector(fr.r,x*c+h*n).addScaledVector(fr.u,h*c-x*n-.27)};
const _br=V(),_bu=V(),bumpOf=phi=>Math.abs(Math.sin(phi))*1.35;
function basisP(s,y,phi,m,bump=0){sp_(s,0,y,phi,_b,bump);const c=Math.cos(phi),n=Math.sin(phi);_br.copy(fr.r).multiplyScalar(c).addScaledVector(fr.u,-n);_bu.copy(fr.u).multiplyScalar(c).addScaledVector(fr.r,n);m.makeBasis(_br,_bu,_v0.copy(fr.f).negate());m.setPosition(_b);return m}
/* direction the camera looks in, for a yaw and a pitch in degrees */
const look=(psi,th,o=V())=>o.set(Math.sin(psi*DEG)*Math.cos(th*DEG),-Math.sin(th*DEG),-Math.cos(psi*DEG)*Math.cos(th*DEG));

/* what each world asks for.
   turn the view:  link  rails that line up connect.   hide  what you can't see isn't there.   drop  what looks below you is below you.
                   fit   what looks the right size is the right size (here the view zooms instead of turning)
   keep riding:    run   jump the low things, roll under the line for the tall ones.   grind  a thin rail, keep the world level */
const KINDS=[
  ['link','link','run','link','run','link'],
  ['hide','grind','link','run','hide','link'],
  ['drop','run','drop','grind','hide','drop'],
  ['link','run','hide','grind','link','run'],
  ['fit','run','link','fit','grind','run']];
const STEP=TUNE.links+1, isArena=j=>j%STEP===TUNE.links, worldOf=j=>Math.floor(j/STEP), lvl=j=>Math.min(4,worldOf(j));
function shape(L,j){ // fill a length with skateable lines
  let left=L;const w=lvl(j);if(j===0){seg(L*.55,.25,1.5);seg(L*.45,-.5,-2);return}
  if(j===1){seg(L*.4,.5,-1);seg(L*.6,-.8,3);return}
  while(left>6){const q=rnd();
    if(w>0&&q<.17&&left>34){const r=R(4.4,5.4);loopSeg(r,sgn()*5.4);left-=PI2*r;continue}
    if(q<.34&&left>30){const s=sgn();seg(30,s*PI2*.9,R(5,8)*sgn());left-=30;continue} // helix
    const l=Math.min(left,R(14,24));seg(l,R(-1.3,1.3),R(-4,4.5));left-=l}
  if(left>0)seg(left,0,0)}
let start0=0; // first sample of the current unbroken stretch
const RAIL=.17; // half width of a grind rail
/* sections without a joint: the next piece is already where it belongs */
function makeFree(j,w,v,kind){
  const n0=pts.length,q={j,w,kind,v,s0:len(),free:true,locked:true,decoys:[],d:V(),t:0,k:0,tries:0,act:1e9,obs:[],psi:0,th:20};
  const road=L=>{while(L>0){const l=Math.min(L,R(16,26));seg(l,R(-.9,.9),R(-3.5,3.5));L-=l}};
  if(kind==='run'){
    const g=TUNE.runGap[w],n=TUNE.runCount[w],only=j===2?'low':j===4?'tall':0;road(v*(1.9+g*(n-1)+.9)); // world one teaches one thing at a time
    let run=0,prev='';for(let i=0;i<n;i++){let type=only||(rnd()<.45?'low':'tall');run=type===prev?run+1:0;if(!only&&run>2){type=type==='low'?'tall':'low';run=0}prev=type;q.obs.push({s:q.s0+v*(1.9+g*i),type,fake:w===3&&i>0&&rnd()<.35})}}
  else{const L=v*TUNE.grindTime[w];road(v*1.1);q.g0=len();if(w>0){road(L*.3);seg(30,sgn()*PI2*.9,R(5,8)*sgn());road(Math.max(4,L*.7-30))}else road(L);q.g1=len();road(v*.8)}
  q.s1=len();frames(n0,start0);pieces[j]=q;return q}
function makePiece(j,fresh){
  const w=lvl(j),W=worldOf(j),v=TUNE.speed[w]*(1+Math.max(0,W-4)*.08);
  if(fresh){start0=pts.length;cur.p.set(0,0,0);cur.yaw=0;push(V(0,0,1/RES),AY)}
  if(isArena(j))return pieces[j]=makeArena(j,w,v);
  const kind=KINDS[W%KINDS.length][j%STEP];if(kind==='run'||kind==='grind')return makeFree(j,w,v,kind);const n0=pts.length,L=v*(TUNE.deepAfter+TUNE.align[w])+3;
  const q={j,w,kind,v,s0:len()};shape(L,j);if(kind==='hide')seg(12,0,0);if(kind==='drop'){seg(7,0,2.4);q.lip=len();airSeg(19,3.4,8)}if(kind==='fit'){seg(6);q.gap=len();seg(11)}
  q.s1=len();frames(n0,start0);
  const s=kind==='hide'?q.s1-6:q.gap||q.s1; q.act=s; // the point of no return
  q.psi=R(-180,180);q.th=R(18,w>2?54:42);q.d=look(q.psi,q.th);q.t=(rnd()<.5?-1:1)*R(24,42);q.start=sgn()*R(w?60:55,w?145:95);q.k=1;q.locked=false;q.tries=0;
  if(kind==='hide')q.t=-R(16,26); // blockers float towards the camera
  // the missing chunk floats nearer the lens and is really too small; seen from the right distance the two mistakes cancel out
  if(kind==='fit'){q.psi=cur.yaw/DEG+sgn()*90+R(-26,26);q.th=R(12,26);q.d=look(q.psi,q.th);q.fit=fitOf(tp(q.gap+5.5,0,0),14,.4,30,22);q.start=rnd()<.5?R(36,48):-R(24,31)}
  q.decoys=[];if(w>=3&&kind==='link')for(let i=0;i<1+(rnd()<.4?1:0);i++){let a;do a=R(-180,180);while(Math.abs(wrap(a-q.psi))<42||q.decoys.some(d=>Math.abs(wrap(a-d.psi))<40));q.decoys.push({psi:a,t:sgn()*R(20,34)})}
  pieces[j]=q;return q}
/* C centre, t how much nearer the lens, s true size, h and w the frame that must stay visible. lo and hi are the ends of the zoom dial */
const fitOf=(C,t,s,h,w)=>({C,t,s,h,w,lo:32*Math.log2(s/(1-t/90)),hi:52});
/* a boss ring: a short run-in, then a closed circle around the middle, banked inwards */
function makeArena(j,w,v){
  const n0=pts.length,q={j,w,kind:'boss',v:v*1.12,s0:len(),d:V(),t:0,k:0,locked:false,decoys:[]},Rr=TUNE.arena,dir=q.dir=sgn(),bank=.3;seg(18);
  const y0=cur.p.y,a0=cur.yaw,rt=y=>V(Math.cos(y),0,Math.sin(y)),C=q.C=cur.p.clone().addScaledVector(rt(a0),dir*Rr);
  for(let i=0;i<16;i++)ups[ups.length-1-i].copy(AY).addScaledVector(rt(a0),dir*bank*sm(1-i/16)).normalize();
  q.ra=(pts.length-1)/RES;const n=Math.round(PI2*Rr*RES);q.rl=n/RES;
  for(let i=1;i<=n;i++){const a=i/n*PI2,y=a0+dir*a,o=rt(y).multiplyScalar(dir),p=C.clone().addScaledVector(o,-Rr);p.y=y0+1.1*(1-Math.cos(3*a));push(p,AY.clone().addScaledVector(o,bank).normalize())}
  q.s1=len();q.act=1e9;frames(n0,start0);return q}

/* ── drawing a piece: the ribbon, its joint, and the floating skatepark around it ── */
const RW=1.25; // half width of the ribbon
function ribbon(g,a,b,o={}){const st=1/RES*2,edge=o.edge||K.c,RW=o.w||1.25;let P=null;for(let s=a;;s=Math.min(b,s+st)){const m=[tp(s,-RW,0),tp(s,RW,0),tp(s,RW,-.55),tp(s,-RW,-.55),tp(s,-RW+.24,.015),tp(s,RW-.24,.015),tp(s,-.07,.015),tp(s,.07,.015)];
    if(P){const i=Math.round(s/st);g.quad(P[0],P[1],m[1],m[0],o.top||(i%4<2?K.o:[.1,0,0]));g.quad(P[3],P[2],m[2],m[3],K.b);g.quad(P[1],P[2],m[2],m[1],o.side||K.a);g.quad(P[0],P[3],m[3],m[0],o.side||K.a);g.quad(P[0],P[4],m[4],m[0],edge,.7);g.quad(P[5],P[1],m[1],m[5],edge,.7);if(i%6<3)g.quad(P[6],P[7],m[7],m[6],K.b)}
    P=m;if(s>=b)break}
  for(const[s,e]of o.open?[[a,-1]]:[[a,-1],[b,1]]){const m=basis(s,0,0);g.box(0,-.27,0,RW*2+.35,.85,.45,edge,.8,m)}}
const cy=(r1,r2,h,n=16)=>new T.CylinderGeometry(r1,r2,h,n);
function decor(g,q,a,b){
  const inks=[K.a,K.b,K.bl,K.al,K.o,K.c,K.gr];
  // the last stretch before a joint, and the first after one, stay clear so the joint is easy to read
  for(let s=a+8;s<b-11;s+=R(5,9)*(q.w?1:1.5)){frame(s);if(fr.u.y<.8)continue;const p=fr.p.clone(),r=rnd(),side=sgn(),yaw=Math.atan2(fr.f.x,-fr.f.z),m=new T.Matrix4().makeRotationY(-yaw).setPosition(p),k=pick(inks);
    if(r<.3&&q.free)g.add(new T.TorusGeometry(R(4.6,6),.3,6,30),k,.2,m.clone().multiply(loc(0,-.3,0))); // nothing to bump into underneath
    else if(r<.3){const h=R(16,50),w=R(.6,1.2),k2=pick([K.o,K.a,K.bl]),x=2.3+w/2;for(const e of[-x,x]){g.box(e,-.2-h/2,0,w,h,w,k2,0,m);g.box(e*.8,-.3,0,1.5,.5,w+.4,K.b,0,m)}g.box(0,-6.5,0,x*2,.7,w*.8,K.b,0,m)}
    else if(r<.42){const x=2.5;for(const e of[-x,x])g.box(e,.6,0,.42,7.4,.42,K.b,0,m);g.box(0,4.4,0,x*2+1.3,.5,.6,pick([K.a,K.c,K.o]),.2,m)}
    else if(r<.52)g.add(new T.TorusGeometry(4.4,.26,6,30),pick([K.a,K.c]),.3,m.clone().multiply(loc(0,1,0)));
    else if(r<.64){const n=8+(rnd()*7|0),x=side*R(3,6),y=-R(2.5,5);for(let i=0;i<n;i++)g.box(x+side*i*.62,y-i*.5,0,.62,.5+i*.02,R(2.8,2.9),i%2?K.o:K.al,0,m);g.box(x-side*1.6,y+.05,0,2.7,.6,4.4,k,0,m)} // stairs to nowhere
    else if(r<.78){const x=side*R(6,13),y=-R(4,13),rad=R(3,5),n=9,W=R(5,9);for(let i=0;i<n;i++){const t0=i/n*1.45,t1=(i+1)/n*1.45,P=(t,z)=>V(x+side*Math.sin(t)*rad,y+rad-Math.cos(t)*rad,z).applyMatrix4(m);g.quad(P(t0,-W/2),P(t0,W/2),P(t1,W/2),P(t1,-W/2),i%2?K.o:K.al)}g.box(x+side*(rad+.8),y+rad*.42,0,1.7,rad*.88,W,K.a,0,m);g.box(x-side*1.6,y-.4,0,3.4,.8,W,K.b,0,m)} // quarter pipe
    else if(r<.9){const x=side*R(6,12),y=-R(3,9),z=R(1.3,2.8);g.add(new T.SphereGeometry(z,18,13),pick([K.a,K.c,K.o]),0,m.clone().multiply(loc(x,y,0)));g.box(x,y-z-12,0,.24,24,.24,K.b,0,m)}
    else{const x=side*R(6,13),y=-R(5,12);for(let i=0;i<3;i++){const z=R(1.6,3.6);g.box(x+i*2.1*side,y+z/2-i*1.6,R(-2,2),z,z,z,pick(inks),0,m,0,0,R(0,1))}}}
  // giants, far off, for the wide shots
  for(let i=0;i<3;i++){const c=pts[Math.min(pts.length-1,((a+(b-a)*rnd())*RES)|0)],an=R(0,PI2),d=R(80,150),h=R(-46,14),z=R(12,28),m=new T.Matrix4().makeRotationY(R(0,3)).setPosition(c.x+Math.cos(an)*d,c.y+h,c.z+Math.sin(an)*d),k=pick([K.a,K.bl,K.o,K.al,K.b]);
    const t=rnd()*5|0;if(t===0)g.add(new T.SphereGeometry(z*.8,22,15),k,0,m);else if(t===1)g.add(new T.ConeGeometry(z*.6,z*1.9,4),k,0,m);else if(t===2)g.add(new T.TorusGeometry(z,z*.12,8,40),k,0,m);else if(t===3)for(let j=0;j<12;j++)g.box(j*z*.13,j*z*.1,0,z*.13,z*.1+j*z*.2,z*.7,j%2?K.o:k,0,m);else{for(const e of[-1,1])g.box(e*z*.4,0,0,z*.22,z*1.8,z*.3,k,0,m);g.box(0,z*.9,0,z*1.4,z*.26,z*.42,K.b,0,m)}}
}
const gRod=mk(g=>g.box(0,0,.5,1,1,1,K.c,1)), gBlock=mk(g=>{const n=40;for(let i=0;i<n;i++){const a=i/n*PI2,b=(i+1)/n*PI2,p=(r,q,z)=>V(Math.cos(q)*r,Math.sin(q)*r,z);for(const[r0,r1,k]of[[0,1.3,K.c],[1.3,1.9,K.o],[1.9,3.1,K.c]])for(const z of[-.35,.35])g.quad(p(r0,a,z),p(r0,b,z),p(r1,b,z),p(r1,a,z),k,.45);g.quad(p(3.1,a,-.35),p(3.1,b,-.35),p(3.1,b,.35),p(3.1,a,.35),K.b)}}),
  gHaz=mk(g=>{for(const e of[-1,1])for(let i=0;i<5;i++)g.box(e*(-1.44+i*.72),.42+i*.72,0,.9,.9,.5,i%2?K.a:K.dark,.35);g.box(0,.12,0,2.9,.4,.9,K.b)}),
  gRing=mk(g=>g.add(new T.TorusGeometry(1.75,.13,6,30).rotateX(Math.PI/2),K.c,1));
/* the arena: ring, stage, and a crowd that is nothing but eyes */
const gEye=mk(g=>eyeGeo(g,1,K.a,12,9));
function eyeGeo(g,r,iris,a=26,b=18){g.add(new T.SphereGeometry(r,a,b),K.o,.25);const disc=(r0,r1,k,em,lift)=>{const n=a;for(let i=0;i<n;i++){const p=(q,z)=>{const x=Math.cos(z)*q*r,y=Math.sin(z)*q*r;return V(x,y,-Math.sqrt(Math.max(0,r*r-q*q*r*r))-lift*r)},u=i/n*PI2,v=(i+1)/n*PI2;g.quad(p(r0,u),p(r0,v),p(r1,v),p(r1,u),k,em)}};
  disc(0,.3,K.dark,0,.04);disc(.3,.6,iris,.4,.03);disc(.6,.67,K.dark,0,.03);g.box(.2*r,.24*r,-1.06*r,.2*r,.2*r,.04*r,K.o,1)}
/* things in the way. Low ones reach round both sides of the line: jump. Tall ones stand on your side only: roll to the other one. Blue ones are lies */
const lowGeo=(k,k2,em)=>mk(g=>{for(const e of[1,-1]){const y=v=>-.27+e*(v+.27);for(const x of[-1.45,1.45])g.box(x,y(.5),0,.32,1,.5,K.b);for(let i=0;i<6;i++)g.box(-1.25+i*.5,y(.72),0,.5,.46,.34,i%2?k2:k,em)}}),
  tallGeo=(k,k2,em)=>mk(g=>{g.box(0,2.7,0,3.3,5.2,.7,k,em);g.box(0,.35,0,3.7,.7,1,K.b);g.box(0,5.4,0,3.6,.5,.9,K.b);for(const s of[-1,1])for(let i=0;i<2;i++)for(const e of[-1,1])g.box(s*(.95+i*.42-.12),1.35+e*.24,.42,.16,.78,.14,k2,.8,null,s*e*.75);const h=new Geo();eyeGeo(h,1.05,k2===K.o?K.b:K.a,18,12);const m=loc(0,3.5,.25).multiply(new T.Matrix4().makeRotationY(Math.PI)),v=V();for(let i=0;i<h.p.length;i+=9){const q=[0,3,6].map(o=>V(h.p[i+o],h.p[i+o+1],h.p[i+o+2]).applyMatrix4(m)),c=i/3*4;g.tri(q[0],q[1],q[2],[h.c[c]/255,h.c[c+1]/255,h.c[c+2]/255],h.c[c+3]/255)}g.box(0,4.35,1.15,2.3,.36,.5,K.b,0,null,0)});
const gLow=lowGeo(K.c,K.o,.45),gTall=tallGeo(K.c,K.o,.35),gLowF=lowGeo(K.b,K.bl,0),gTallF=tallGeo(K.bl,K.b,0);
function buildArena(q){
  seed=q.j*7919+game.seed|0;const g=new Geo();ribbon(g,q.s0,q.ra+q.rl,{open:1});const C=q.C;
  for(let i=0;i<24;i++){const p=tp(q.ra+q.rl*i/24,0,0),o=p.clone().sub(C).setY(0).normalize(),a=p.addScaledVector(o,-1.3).setY(p.y-.35),e=C.clone().addScaledVector(o,21).setY(C.y-7.4),l=a.distanceTo(e),m=new T.Matrix4().lookAt(a,e,AY).setPosition(a.add(e).multiplyScalar(.5));g.box(0,0,0,.7,.7,l,i%2?K.o:K.a,0,m);g.box(0,0,-l/2+.5,1.5,1.2,1.2,K.b,0,m)} // held from the inside, so the underside is free to ride
 
  const st=C.y-7;for(let k=0;k<7;k++){const r0=k*3.2,r1=r0+3.2;for(let i=0;i<48;i++){const a=i/48*PI2,b=(i+1)/48*PI2,p=(r,z,y=st)=>V(C.x+Math.cos(z)*r,y,C.z+Math.sin(z)*r);g.quad(p(r0,b),p(r0,a),p(r1,a),p(r1,b),k%2?K.o:[K.a,K.bl,K.a,K.c][k>>1]);if(k===6)g.quad(p(r1,b),p(r1,a),p(r1,a,st-5),p(r1,b,st-5),K.b)}}
  g.add(new T.ConeGeometry(16,60,24),K.b,0,loc(C.x,st-35,C.z).multiply(new T.Matrix4().makeRotationX(Math.PI)));
  for(let i=0;i<9;i++){const a=i/9*PI2+R(-.2,.2),d=R(100,150),z=R(14,30),m=new T.Matrix4().makeRotationY(R(0,3)).setPosition(C.x+Math.cos(a)*d,C.y+R(-30,22),C.z+Math.sin(a)*d),k=pick([K.a,K.bl,K.o,K.b,K.al]);const t=rnd()*3|0;if(t===0)g.add(new T.SphereGeometry(z*.7,20,14),k,0,m);else if(t===1)g.add(new T.TorusGeometry(z,z*.14,8,36),k,0,m);else g.add(new T.ConeGeometry(z*.6,z*1.8,4),k,0,m)}
  q.g=new T.Group();q.mat=inkMat(0);q.g.add(new T.Mesh(g.build(),q.mat));scene.add(q.g);q.x=[];
  const n=132,e=q.crowd=new T.InstancedMesh(gEye,q.mat,n);q.seats=[];for(let i=0;i<n;i++){const row=i%3,a=i/n*PI2,r=52+row*8;q.seats.push({x:C.x+Math.cos(a)*r,y:C.y-9+row*6,z:C.z+Math.sin(a)*r,s:R(1.5,2.7),p:R(0,6)})}e.frustumCulled=false;q.g.add(e);
  q.boss=makeBoss(q);q.g.visible=false}
const _ce=new T.Object3D(),_cv=V();
function crowd(q,dt,look){if(!q.seats)return;const t=U.uT.value;for(let i=0;i<q.seats.length;i++){const s=q.seats[i];_ce.position.set(s.x,s.y+Math.abs(Math.sin(t*6.91+(i%3)*.5))*(q.boss&&q.boss.st==='dead'?3.5:1.1),s.z);_ce.rotation.y=Math.atan2(-(look.x-s.x),-(look.z-s.z));_ce.rotation.x=0;_ce.scale.setScalar(s.s);if(Math.sin(t*.7+s.p*7)>.985)_ce.scale.y*=.15;if(cam.w>.4&&_cv.copy(_ce.position).sub(F.t).dot(_fd)<-14)_ce.scale.setScalar(.001);_ce.updateMatrix();q.crowd.setMatrixAt(i,_ce.matrix)}q.crowd.instanceMatrix.needsUpdate=true}
function buildPiece(q){ // the ribbon of piece q, plus whatever its own joint needs
  if(q.kind==='boss')return buildArena(q);
  seed=q.j*7919+game.seed|0;const g=new Geo(),end=q.lip||q.gap||q.s1;if(q.g0){ribbon(g,q.s0,q.g0);ribbon(g,q.g0,q.g1,{w:RAIL,top:K.c,side:K.c});ribbon(g,q.g1,q.s1)}else ribbon(g,q.s0,end);decor(g,q,q.s0,end);
  q.g=new T.Group();q.mat=inkMat(0);q.g.add(new T.Mesh(g.build(),q.mat));scene.add(q.g);
  const E=q.E=tp(q.act,0,0);q.x=[];const put=(geo,m=matW)=>{const o=new T.Mesh(geo,m);scene.add(o);q.x.push(o);return o};
  if(q.free){for(const o of q.obs){o.m=put(o.type==='low'?(o.fake?gLowF:gLow):o.fake?gTallF:gTall);o.m.matrixAutoUpdate=false;o.m.visible=false}q.g.visible=false;return}
  if(q.fit){const h=new Geo();ribbon(h,q.gap,q.s1);const C=q.fit.C,ge=h.build();ge.translate(-C.x,-C.y,-C.z);q.chunk=put(ge,inkMat(0));q.from=C.clone();q.to=C.clone().addScaledVector(q.d,-q.fit.t)}
  else if(q.kind==='hide'){q.haz=put(gHaz,inkMat(0));basis(q.act,0,0,q.haz.matrix);q.haz.matrixAutoUpdate=false;const c=tp(q.act,0,1.7);q.blk=put(gBlock);q.blk.position.copy(c).addScaledVector(q.d,q.t);q.blk.lookAt(_v0.copy(q.blk.position).add(q.d));q.from=c;q.to=q.blk.position.clone()}
  else{q.from=E.clone();q.to=E.clone().addScaledVector(q.d,q.t);if(q.kind==='drop'){q.ring=put(gRing);basis(q.act,0,.1,q.ring.matrix);q.ring.matrixAutoUpdate=false}}
  // dashed helper line from the joint to its other half: seen end-on it shrinks to a dot
  const n=9;q.rod=new T.InstancedMesh(gRod,inkMat(0),n);q.rod.frustumCulled=false;const dir=q.to.clone().sub(q.from),L=dir.length(),Q=new T.Quaternion().setFromUnitVectors(AZ,dir.clone().normalize());for(let i=0;i<n;i++)q.rod.setMatrixAt(i,new T.Matrix4().compose(q.from.clone().addScaledVector(dir,(i+.2)/n),Q,V(.16,.16,L/n*.6)));scene.add(q.rod);q.x.push(q.rod);
  for(const d of q.decoys){const h=new Geo(),e=len()-1;seed=(d.psi*99+q.j)|0;const m=basis(q.s1,0,0),yaw=R(-.7,.7);let P=null;for(let i=0;i<=9;i++){const z=-i*1.5,x=Math.sin(i/9*yaw)*i*1.2,o=[V(x-RW,0,z),V(x+RW,0,z),V(x+RW,-.55,z),V(x-RW,-.55,z)].map(v=>v.applyMatrix4(m));if(P){h.quad(P[0],P[1],o[1],o[0],i%2?K.bl:K.bp);h.quad(P[1],P[2],o[2],o[1],K.b);h.quad(P[0],P[3],o[3],o[0],K.b);h.quad(P[3],P[2],o[2],o[3],K.b)}else h.quad(o[0],o[1],o[2],o[3],K.b);P=o}h.quad(P[0],P[1],P[2],P[3],K.dark);d.m=put(h.build(),inkMat(0));d.m.position.copy(look(d.psi,q.th)).multiplyScalar(d.t);d.gone=0}
  for(const o of q.x)o.visible=false;q.g.visible=false}
function freePiece(q){if(!q||!q.g)return;if(q.boss)freeBoss(q.boss);if(q.crowd)q.crowd.dispose();scene.remove(q.g);q.g.children[0].geometry.dispose();q.mat.dispose();for(const o of q.x){scene.remove(o);if(o.isInstancedMesh)o.dispose()}q.g=null;q.x=[]}
