'use strict';
/* The skater: a big eye on a small body. The eye always looks at the camera, because in this place being seen is what makes things real.
   Posed every frame from joints, no canned animation */
const root=new T.Group(),spin=new T.Group(),board=new T.Group(),head=new T.Group(),lid=new T.Group();
root.matrixAutoUpdate=false;root.add(spin);spin.add(board,head);head.add(lid);scene.add(root);
const PIV=1.35,SCALE=1.18;
const soften=geo=>{const p=geo.attributes.position,n=geo.attributes.normal,mp={},key=i=>[p.getX(i),p.getY(i),p.getZ(i)].map(v=>v.toFixed(2)).join(),v=V();for(let i=0;i<p.count;i++){(mp[key(i)]=mp[key(i)]||V()).add(v.fromBufferAttribute(n,i))}const o=new Float32Array(p.count*3);for(let i=0;i<p.count;i++)v.copy(mp[key(i)]).normalize().toArray(o,i*3);const g=new T.BufferGeometry();g.setAttribute('position',p);g.setAttribute('normal',new T.BufferAttribute(o,3));return g};
function part(f,parent=spin){const g=new Geo();f(g);const geo=g.build(),m=new T.Mesh(geo,matP);m.add(new T.Mesh(soften(geo),matHull));m.traverse(o=>o.frustumCulled=false);parent.add(m);return m}
const cyl=(r1,r2,k,n=9)=>part(g=>g.add(new T.CylinderGeometry(r2,r1,1,n).translate(0,.5,0),k));
const ID=new T.Matrix4();
const B={
  hip:part(g=>g.add(new T.SphereGeometry(.31,10,8),K.b)),torso:cyl(.29,.4,K.c,10),neck:cyl(.11,.11,K.o,7),
  thF:cyl(.21,.17,K.b),thB:cyl(.21,.17,K.b),shF:cyl(.13,.1,K.o),shB:cyl(.13,.1,K.o),
  uaF:cyl(.17,.15,K.c),uaB:cyl(.17,.15,K.c),faF:cyl(.1,.085,K.o),faB:cyl(.1,.085,K.o),
  haF:part(g=>g.add(new T.IcosahedronGeometry(.14,1),K.o)),haB:part(g=>g.add(new T.IcosahedronGeometry(.14,1),K.o))
};
const shoe=()=>part(g=>{g.box(0,-.05,0,.38,.14,.8,K.o,.3);g.box(0,.1,-.04,.36,.2,.7,K.a,0);g.box(0,.2,.18,.32,.2,.32,K.a,0);g.box(0,.12,-.3,.37,.1,.2,K.b,0)});
B.foF=shoe();B.foB=shoe();
const EYE=.56;
part(g=>{g.add(new T.SphereGeometry(EYE,24,18),K.o);
  const disc=(r0,r1,k,em,lift)=>{const n=26;for(let i=0;i<n;i++){const p=(r,q)=>{const x=Math.cos(q)*r,y=Math.sin(q)*r;return V(x,y,-Math.sqrt(Math.max(0,EYE*EYE-r*r))-lift)},a=i/n*PI2,b=(i+1)/n*PI2;g.quad(p(r0,a),p(r0,b),p(r1,b),p(r1,a),k,em)}};
  disc(0,.17,K.dark,0,.02);disc(.17,.33,K.a,.4,.015);disc(.33,.37,K.dark,0,.015);g.box(.12,.13,-EYE-.03,.12,.12,.03,K.o,1)},head);
part(g=>g.add(new T.SphereGeometry(EYE+.05,20,9,0,PI2,0,Math.PI*.5),K.c),lid);
/* board: a kicked deck, sharp underside graphic, chunky wheels */
part(g=>{const n=18,pr=[];for(let i=0;i<=n;i++){const z=-1.42+i*2.84/n,a=Math.abs(z),e=clamp((a-1.05)/.37,0,1);pr.push([z,.4+Math.max(0,a-.92)*.42,.41*Math.sqrt(Math.max(.06,1-e*e))])}
  for(let i=0;i<n;i++){const[A,ya,wa]=pr[i],[Bz,yb,wb]=pr[i+1],q=(z,y,w,s)=>V(s*w,y,z),th=.09;g.quad(q(A,ya,wa,-1),q(A,ya,wa,1),q(Bz,yb,wb,1),q(Bz,yb,wb,-1),K.dark);g.quad(q(A,ya-th,wa,1),q(A,ya-th,wa,-1),q(Bz,yb-th,wb,-1),q(Bz,yb-th,wb,1),i%6<3?K.a:K.c,.2);for(const s of[-1,1])g.quad(q(A,ya-th,wa,s),q(Bz,yb-th,wb,s),q(Bz,yb,wb,s),q(A,ya,wa,s),K.a,.3)}
  for(const z of[-.86,.86]){g.box(0,.24,z,.62,.1,.14,K.b);for(const s of[-1,1])g.add(new T.CylinderGeometry(.16,.16,.18,12).rotateZ(Math.PI/2),K.o,.3,loc(s*.34,.16,z))}},board).position.y=-.4;
/* a long scarf, simulated as a strip of cloth */
const CW=3,CHh=13,cloth=[];for(let j=0;j<CHh;j++)for(let i=0;i<CW;i++)cloth.push({p:V(0,2,j*.2),q:V(0,2,j*.2)});
const capeG=new T.BufferGeometry();{const ix=[],cv=[];for(let j=0;j<CHh;j++)for(let i=0;i<CW;i++){cv.push(...((j>>1)%2||j>=CHh-1?[255,0,0,60]:[0,0,255,60]));if(j<CHh-1&&i<CW-1){const a=j*CW+i;ix.push(a,a+1,a+CW,a+1,a+CW+1,a+CW)}}
  capeG.setAttribute('position',new T.BufferAttribute(new Float32Array(CW*CHh*3),3));capeG.setAttribute('normal',new T.BufferAttribute(new Float32Array(CW*CHh*3),3));capeG.setAttribute('cov',new T.BufferAttribute(new Uint8Array(cv),4,true));capeG.setAttribute('uv',new T.BufferAttribute(new Float32Array(CW*CHh*2),2));capeG.setIndex(ix)}
const cape=new T.Mesh(capeG,matP);cape.frustumCulled=false;root.add(cape);
const J={};for(const k of['pel','che','hd','fF','fB','hF','hB'])J[k]=V(0,1.5,0);
const _m3=new T.Matrix4(),_q3=new T.Quaternion(),_one=V(1,1,1),_nz=V(0,0,-1),_d=V(),_k=V(),_p=V(),_Y=V(0,1,0),_a=V(),_c=V(),_e=new T.Euler(),_mm=new T.Matrix4();
function limb(m,a,b){_d.subVectors(b,a);const l=_d.length()||.01;m.position.copy(a);m.quaternion.setFromUnitVectors(_Y,_d.multiplyScalar(1/l));m.scale.set(1,l,1)}
function joint(a,b,l1,l2,pole,o){_d.subVectors(b,a);const d=clamp(_d.length(),.05,l1+l2-.01);_d.normalize();const x=(l1*l1-l2*l2+d*d)/(2*d),h=Math.sqrt(Math.max(0,l1*l1-x*x));_p.copy(pole).addScaledVector(_d,-pole.dot(_d)).normalize();return o.copy(a).addScaledVector(_d,x).addScaledVector(_p,h)}
const anim={ph:0,roll:0,pitch:0,yaw:0,by:0,bp:0,sw:0};
let lastV=V();
function poseSkater(dt){
  const st=P.st,air=st==='air',tr=P.tr,q=tr?tr.q:null,t=tr?clamp(tr.t/q.d,0,1):0,e=ease(t),w=tr?Math.sin(Math.PI*t):0,w2=tr?Math.pow(w,.6):0,now=U.uT.value;
  if(P.ghost)root.matrix.copy(P.ghost);else basisP(P.s,P.y,P.phi+P.tilt,root.matrix,bumpOf(P.phi));root.matrix.scale(_a.set(SCALE,SCALE,SCALE));root.matrixWorldNeedsUpdate=true;
  const vx=P.vx;
  let roll=clamp(-vx*.022,-.5,.5),pitch=air?clamp(P.vy*.018,-.24,.3):0,yaw=0,by=0,bp=0;
  if(st==='fall'){pitch=-.9;roll=Math.sin(now*13)*.5}
  const k=1-Math.exp(-15*dt);anim.roll+=(roll-anim.roll)*k;anim.pitch+=(pitch-anim.pitch)*k;anim.by+=(by-anim.by)*k;anim.bp+=(bp-anim.bp)*k;
  P.sqv+=((0-P.sq)*230-P.sqv*15)*dt;P.sq=clamp(P.sq+P.sqv*dt,-.5,.35);
  const tum=P.spin>0?P.spin:0;
  spin.position.y=PIV;spin.rotation.set(anim.pitch+(q&&q.sp?-PI2*e:0)+Math.sin(tum*8)*tum*.5,(q&&q.sy?PI2*e:0)+tum*5,anim.roll+Math.sin(tum*11)*tum*.4,'YXZ');
  // targets, measured from the ground under the skater
  const cr=clamp((air?.1:.26)-P.sq*1.2+(q&&q.grab?.75*w2:0)+(P.tuck||0)*.5,-.1,.95),bob=Math.sin(now*9)*.02,py=(q&&(q.br||q.by)?.42*w:0),sc=Math.sin(anim.by),cc=Math.cos(anim.by),su=q&&q.sup?w2:0;
  const pel=_c.set(-.1,1.52-cr*.55+bob+py*.5,.04),tg={};
  tg.pel=pel.clone();tg.che=V(-.02+cr*.34,pel.y+.76-cr*.16,-.12-cr*.1);tg.hd=V(tg.che.x+.1,tg.che.y+.43,tg.che.z-.12);
  const lift=.46+py;tg.fF=V(-.02-.62*sc,lift+.02,-.62*cc);tg.fB=V(-.02+.62*sc,lift+.02,.62*cc);
  const sway=Math.sin(now*3.1)*.08,up=air?.42:0;
  tg.hF=V(tg.che.x+.22,tg.che.y-.36+up+sway,tg.che.z-.92);tg.hB=V(tg.che.x-.12,tg.che.y-.3+up*1.25-sway,tg.che.z+.95);
  if(st==='ground'&&!P.lockT&&P.spd>6&&!tum){anim.ph=(anim.ph+dt*.62)%1;const f=anim.ph;if(f<.42){const u=f/.42,lf=Math.sin(u*Math.PI);tg.fB.set(.52*Math.min(1,lf*1.6),lerp(.46,.1,Math.min(1,lf*1.9)),lerp(-.35,1.25,u));tg.pel.x+=.1*lf;tg.pel.y-=.1*lf;tg.che.z-=.16*lf}}else anim.ph=.45;
  if(q&&q.grab){tg.hB.lerp(V(.5,.55,.1),w2);tg.hF.y+=.5*w}
  if(su){tg.pel.lerp(V(0,1.55,.42),su);tg.che.lerp(V(0,1.72,-.32),su);tg.hd.lerp(V(0,1.98,-.72),su);tg.fF.lerp(V(-.2,1.62,1.62),su);tg.fB.lerp(V(.2,1.45,1.72),su);tg.hF.lerp(V(-.3,1.5,-1.1),su);tg.hB.lerp(V(.3,1.5,-1.1),su)}
  if(tum>.05){tg.hF.y+=.9;tg.hB.y+=.9}
  const kk=1-Math.exp(-(tr?26:17)*dt);for(const n in J)J[n].lerp(tg[n],kk);
  // everything below lives inside the spinning group, whose origin sits at PIV
  const o=n=>_a.copy(J[n]).setY(J[n].y-PIV).clone(),pe=o('pel'),ch=o('che'),hd=o('hd'),fF=o('fF'),fB=o('fB'),hF=o('hF'),hB=o('hB');
  const tw=1.05-su*1.05,sx=Math.cos(tw)*.36,sz=Math.sin(tw)*.36,sF=V(ch.x+(su?-sx:sx*.5),ch.y-.03,ch.z-sz),sB=V(ch.x+(su?sx:-sx*.5),ch.y-.03,ch.z+sz);
  B.hip.position.copy(pe);limb(B.torso,pe,ch.clone().setY(ch.y+.1));limb(B.neck,ch,hd);
  const pole=V(1,.25,-.15).lerp(V(0,-1,0),su),kF=joint(pe,fF,.68,.7,pole,V()),kB=joint(pe,fB,.68,.7,pole,V());
  limb(B.thF,pe,kF);limb(B.shF,kF,fF);limb(B.thB,pe,kB);limb(B.shB,kB,fB);
  const ep=V(-.4,-.8,.2),eF=joint(sF,hF,.5,.5,ep,V()),eB=joint(sB,hB,.5,.5,ep,V());limb(B.uaF,sF,eF);limb(B.faF,eF,hF);limb(B.uaB,sB,eB);limb(B.faB,eB,hB);B.haF.position.copy(hF);B.haB.position.copy(hB);
  B.foF.position.copy(fF);B.foB.position.copy(fB);const push=st==='ground'&&anim.ph<.42;B.foF.rotation.set(su*1.3,-1.2+anim.by,0);B.foB.rotation.set(su*1.3,push?-.2:-1.55+anim.by,0);
  head.position.copy(hd);head.position.y+=.32;
  // turn the eye to the camera, whatever the body is doing
  _mm.copy(root.matrix).multiply(_m3.compose(spin.position,spin.quaternion,_one));_a.copy(camera.position).applyMatrix4(_m3.copy(_mm).invert()).sub(head.position).normalize();_q3.setFromUnitVectors(_nz,_a);head.quaternion.slerp(_q3,1-Math.exp(-16*dt));
  P.blink=Math.max(0,(P.blink||0)-dt*5);const open=st==='fall'?1.25:air||P.lockT?.95:.62;anim.lid=(anim.lid??.6)+((P.blink>0?-.35:open+(Math.sin(now*.9)>.985?-.9:0))-(anim.lid??.6))*(1-Math.exp(-22*dt));lid.rotation.x=anim.lid*1.05;
  // board: glued to the feet, or flipping by itself under them
  board.position.set(0,-PIV+.4-py*.55,0);board.rotation.set(anim.bp,anim.by+(q&&q.by?PI2*e*q.by:0),q&&q.br?PI2*e*q.br:0,'YXZ');
  if(su){board.position.lerp(_a.set(0,1.38-PIV,-1.25),su);board.rotation.x+=su*1.35}
  root.visible=!(P.inv>0&&(P.inv*11|0)%2);
  // cloth, in the skater's own moving frame: wind is just speed
  _e.copy(spin.rotation);_mm.makeRotationFromEuler(_e);const n=CW-1,wind=12+P.spd*2.2,g=-15,sub=2,h=Math.min(dt,.033)/sub,ax=clamp(-vx*2.2,-30,30),ay=clamp(-P.vy*.9,-18,18);
  for(let r=0;r<sub;r++){for(let j=1;j<CHh;j++)for(let i=0;i<CW;i++){const c=cloth[j*CW+i],fl=Math.sin(now*17+j*1.1+i*.8)*7+Math.sin(now*29+i*2)*4;_a.copy(c.p);c.p.x+=(c.p.x-c.q.x)*.94+(ax+fl*.7)*h*h;c.p.y+=(c.p.y-c.q.y)*.94+(g+ay+fl+j*.8)*h*h;c.p.z+=(c.p.z-c.q.z)*.94+wind*h*h;c.q.copy(_a)}
    for(let i=0;i<CW;i++){const f=i/n;_a.copy(ch).add(_p.set(-.2,.24,.12+(f-.5)*.34)).applyMatrix4(_mm);_a.y+=PIV;cloth[i].p.copy(_a);cloth[i].q.copy(_a)}
    for(let it=0;it<3;it++)for(let j=0;j<CHh;j++)for(let i=0;i<CW;i++){const c=cloth[j*CW+i];if(j)tie(cloth[(j-1)*CW+i],c,.21,j===1);if(i)tie(cloth[j*CW+i-1],c,.17,false,j===0)}}
  const pa=capeG.attributes.position;for(let i=0;i<cloth.length;i++){const c=cloth[i].p;if(!(Math.abs(c.x)<8&&Math.abs(c.y)<9&&Math.abs(c.z)<8)){c.set(0,1.6,.3);cloth[i].q.copy(c)}pa.setXYZ(i,c.x,c.y,c.z)}pa.needsUpdate=true;capeG.computeVertexNormals();
}
function tie(a,b,l,pin,skip){if(skip)return;_d.subVectors(b.p,a.p);const d=_d.length()||.001,f=(d-l)/d;if(pin)b.p.addScaledVector(_d,-f);else{a.p.addScaledVector(_d,f*.5);b.p.addScaledVector(_d,-f*.5)}}

/* sparks */
const SP=220,sp=[],mSp=new T.InstancedMesh(mk(g=>g.add(new T.OctahedronGeometry(1,0),K.o)),new T.ShaderMaterial({vertexShader:'attribute vec3 ic;varying vec3 c;void main(){c=ic;gl_Position=projectionMatrix*modelViewMatrix*instanceMatrix*vec4(position,1.);}',fragmentShader:'varying vec3 c;void main(){gl_FragColor=vec4(c,1.);}',depthWrite:false}),SP);
const spc=new T.InstancedBufferAttribute(new Float32Array(SP*3),3);mSp.geometry.setAttribute('ic',spc);mSp.frustumCulled=false;mSp.renderOrder=5;scene.add(mSp);for(let i=0;i<SP;i++)sp.push({p:V(),v:V(),l:0,m:1,s:0,f:0});let spI=0;
function spark(p,v,size,life,k,flash=0){spI=(spI+1)%SP;const q=sp[spI];q.p.copy(p);q.v.copy(v);q.s=size;q.l=q.m=life;q.f=flash;spc.setXYZ(spI,...k);spc.needsUpdate=true}
function burst(n,x,y,spd,ks,size=.12,life=.45,fwd=.8){frame(P.s);const f=fr.f.clone(),r=P.r.clone(),u=P.u.clone(),o=P.ghost?_a.setFromMatrixPosition(P.ghost).clone():sp_(P.s,x,P.y+y,P.phi);for(let i=0;i<n;i++){const a=Math.random()*PI2,b=Math.random();spark(o,r.clone().multiplyScalar(Math.cos(a)*spd*b).addScaledVector(u,Math.abs(Math.sin(a))*spd*b+2).addScaledVector(f,P.spd*fwd*(.7+Math.random()*.5)),size*(.5+Math.random()),life*(.5+Math.random()),any(ks))}}
const _q2=new T.Quaternion(),_m2=new T.Matrix4(),_s2=V();
function drawSparks(dt,rdt){frame(P.s);for(let i=0;i<SP;i++){const q=sp[i];if(q.l<=0){_m2.makeScale(0,0,0);mSp.setMatrixAt(i,_m2);continue}q.l-=q.f?rdt:dt;const k=Math.max(0,q.l/q.m);
  if(q.f){const b=Math.sin(k*Math.PI)*q.s;_m2.compose(q.p,camera.quaternion,_s2.set(b*(i%2?1.6:.5),b*(i%2?.5:1.6),b*.2))}else{q.v.y-=26*dt;q.p.addScaledVector(q.v,dt);_d.copy(q.v).addScaledVector(fr.f,-P.spd*.8);const L=_d.length();_q2.setFromUnitVectors(_Y,_d.multiplyScalar(1/(L||1)));const s=q.s*k;_m2.compose(q.p,_q2,_s2.set(s*.6,s*(1+L*.12),s*.6))}mSp.setMatrixAt(i,_m2)}mSp.instanceMatrix.needsUpdate=true}
