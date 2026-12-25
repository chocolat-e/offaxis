'use strict';
/* How a boss fight works. The plan of each boss (world/boss.js) says which of these moves come when.
   Everything the player does right hurts the boss: dodges answer back, balls are returned, combos and rides pile up. */
/* ── things that come at you: they all land exactly on the beat. wave, beam, roll: jump. ball: jump, and it goes back. wall: roll under the line ── */
const gWave=mk(g=>{const n=72,p=(r,a,y)=>V(Math.cos(a)*r,y,Math.sin(a)*r);for(let i=0;i<n;i++){const a=i/n*PI2,b=(i+1)/n*PI2,k=i%4<2?K.c:K.o;g.quad(p(1,a,0),p(1,b,0),p(1,b,1),p(1,a,1),k,.9);g.quad(p(.95,a,1),p(.95,b,1),p(1,b,1),p(1,a,1),K.c,1);g.quad(p(.95,a,0),p(.95,b,0),p(.95,b,1),p(.95,a,1),K.b)}}),
  gBeam=mk(g=>{g.box(0,0,.5,1.5,1,1,K.c,1);g.box(0,0,.5,.6,1.25,1,K.o,1)}),
  gRoll=mk(g=>{for(let i=0;i<5;i++)g.add(cy(.72,.72,.56,14).rotateZ(Math.PI/2),i%2?K.o:K.c,.5,loc(-1.12+i*.56,0,0));for(let i=0;i<6;i++){const a=i/6*PI2;g.box(0,Math.cos(a)*.72,Math.sin(a)*.72,2.7,.2,.2,K.b)}}),
  gBall=mk(g=>g.add(new T.SphereGeometry(1,24,16),(p,i)=>{const a=Math.floor((Math.atan2(p.getZ(i-i%3)+.001,p.getX(i-i%3))+Math.PI)/PI2*8);return a%2?K.a:K.o},.55)),
  gShot=mk(g=>g.add(new T.OctahedronGeometry(.6,0),K.o,1)),
  gCueA=mk(g=>{for(const s of[-1,1])g.tri(V(s*1.2,.34,0),V(s*1.66,0,0),V(s*1.2,-.34,0),K.c,1)}),
  gCue=mk(g=>{const n=40,p=(r,a)=>V(Math.cos(a)*r,Math.sin(a)*r,0);for(let i=0;i<n;i++){const a=i/n*PI2,b=(i+1)/n*PI2;g.quad(p(.93,a),p(.93,b),p(1.07,b),p(1.07,a),K.c,1)}});
const mCue=inkMat(0);mCue.depthTest=false;mCue.depthWrite=false;const cue=new T.Mesh(gCue,mCue);cue.renderOrder=6;cue.visible=false;scene.add(cue);const cueA=new T.Mesh(gCueA,mCue);cueA.renderOrder=6;cue.add(cueA);
const BT=()=>60/TUNE.bpm;
/* the closing ring: act when it touches the skater. With arrows on it, roll; without, jump */
function showCue(left,kind){
  const l=left-(kind==='flip'?.22:.28);cue.visible=l<.95&&l>-.2&&!game.fly&&(kind==='flip'||P.y<.3);if(!cue.visible)return;cueA.visible=kind==='flip';
  cue.position.copy(P.pos);cue.quaternion.copy(camera.quaternion);const far=cue.position.distanceTo(camera.position)*Math.tan(camera.fov*DEG/2);cue.scale.setScalar(Math.max(2.4,far*.13)*(1+Math.max(0,l)*3.4))}
/* the next step of the plan */
function nextPhase(b){
  b.hold=b.press=null;P.tilt=0;game.balOn=false;ui.meter(null);ui.tell('');ui.hint(null);mark.visible=lie_.visible=false;clearThreats(b);b.lean=0;
  const S=b.def.plan;if(b.skip){while(S[b.pi][0]!=='atk')b.pi=b.pi+1<S.length?b.pi+1:b.def.loop;b.skip=false}else if(b.hp<=b.floor+.001)return clash(b,true);
  const[k,x,y]=S[b.pi];b.pi=b.pi+1<S.length?b.pi+1:b.def.loop;
  if(k==='atk')attack(b,x);else if(k==='open'){if(b.off){b.pi=S.findIndex(q=>q[0]===k&&q[1]===x);flyOut(b);b.st='reel';b.t=.4}else openUp(b,x,y)}else if(k==='combo')combo(b,x,y);else if(k==='rodeo')rodeo(b,x);else clash(b,false)}
function attack(b,beats){
  b.st='attack';b.t=0;if(b.off)flyOut(b);const bt=BT(),at=bt-beatClock()%bt+bt*3;let n=0,i=0;
  for(const w of beats.split(' ')){if(w!=='.')b.th.push({type:w,at:at+n*bt,T:bt*TUNE.waveBeats,side:i%2,dir:sgn_(),i:i++});n++}
  b.end=at+(n-1)*bt+bt*.9}
function clearThreats(b){for(const h of b.th)if(h.m)scene.remove(h.m);b.th.length=0;cue.visible=false;b.hop=b.mad=0;b.gaze=null;b.ahead=false}
function threats(b,dt){
  let next=null,last=null;b.hop=0;b.gaze=null;for(const h of b.hands)h.goal=null;
  for(const h of b.th){const ts=h.at-h.T,left=h.at-b.t;if(left>0&&(!next||left<next.at-b.t))next=h;
    // wind up, then let go
    if(h.type==='wave'){const u=(b.t-ts+.62)/.62;if(b.hands.length){const H=b.hands[h.side%b.hands.length];if(u>0&&u<1)H.goal=lerp(9,21,ease(clamp(u*1.5,0,1)))*(u>.86?0:1)+(u>.86?2:0);else if(u>=1&&u<1.5)H.goal=1.6}else if(u>0&&u<1)b.hop=Math.max(b.hop,Math.sin(u*Math.PI)*7)}
    else if(h.type==='beam'&&b.t>ts-.5&&left>-.45){b.mad=1}else if(h.type==='roll'&&b.t>ts-.5&&b.t<ts)b.hop=Math.max(b.hop,Math.sin((b.t-ts+.5)*2*Math.PI)*2);
    if(b.t>=ts&&!h.m&&!h.over){const sd=last?last.after:P.flip&1;h.after=h.type==='wall'?1-sd:sd;h.phi=sd*Math.PI;h.m=new T.Mesh({wave:gWave,beam:gBeam,roll:gRoll,wall:gTall,ball:gBall}[h.type],matW);h.m.frustumCulled=false;scene.add(h.m);if(h.type==='wave'){shake(.7);punch(-7);sfx.slam()}else if(h.type==='beam')sfx.beam(h.T);else if(h.type==='ball'){sfx.whoosh();bHead(b,h.from=V())}else sfx.roll()}if(h.m&&!h.done)last=h;
    if(h.m){if(h.type==='wave'){const r=TUNE.arena*(1-left/h.T);h.m.visible=r>.5;h.m.position.set(b.q.C.x,tp(P.s,0,0,_bw).y-1.4,b.q.C.z);h.m.scale.set(Math.max(.1,r),2.3,Math.max(.1,r))}
      else if(h.type==='beam'){tp(P.s,0,0,_bw);const a=Math.atan2(_bw.x-b.q.C.x,_bw.z-b.q.C.z)+h.dir*left*1.75;_bd.set(b.q.C.x+Math.sin(a)*TUNE.arena,_bw.y+(P.flip&1?-1:.5),b.q.C.z+Math.cos(a)*TUNE.arena);if(b.main)b.main.g.getWorldPosition(h.m.position);else h.m.position.set(b.q.C.x,b.q.C.y+8,b.q.C.z);h.m.lookAt(_bd);const g=clamp((h.T-left)*4,0,1);h.m.scale.set(g*1.1,g*1.1,h.m.position.distanceTo(_bd)*1.5);b.gaze=_bd.clone()}
      else if(h.type==='ball'){const u=clamp(1-left/h.T,0,1.08);h.m.position.lerpVectors(h.from,P.pos,u).y+=Math.sin(Math.min(1,u)*Math.PI)*6*Math.cos(P.phi);h.m.scale.setScalar(lerp(2.6,1.25,Math.min(1,u)));h.m.rotation.set(b.t*7,b.t*4,0)}
      else if(h.type==='wall'){basisP(P.s+left*26,0,h.phi,h.m.matrix).scale(_bw.set(1,Math.min(1,(h.T-left)*4),1));h.m.matrixAutoUpdate=false;h.m.matrixWorldNeedsUpdate=true}
      else{const s=P.s+left*26;basisP(s,.75,(P.flip&1)*Math.PI,h.m.matrix);h.m.matrix.multiply(_rm.makeRotationX(-b.t*16));h.m.matrixAutoUpdate=false;h.m.matrixWorldNeedsUpdate=true;h.m.visible=left<h.T}}
    if(!h.done&&left<=0){h.done=1;const ok=h.type==='wall'?Math.cos(P.phi-h.phi)<.3:h.type==='ball'?P.y>0:P.y>=.45;
      if(!ok&&P.inv<=0&&!game.fly)hurtPlayer();
      else if(ok&&!game.fly){know(h.type==='wall'?'flip':'jump');const back=h.type==='ball';game.score+=back?250:100;ui.trick(back?'RETURN +250':'COUNTER +100');burst(8,0,-.2,6,[K.c,K.o],.12,.4);shoot(b,P.pos,back?TUNE.dmg.ball:TUNE.dmg.counter,back);if(back){sfx.back();punch(9);shake(.4);scene.remove(h.m);h.m=null;h.over=1}}}
    if(h.m&&left<-.5){scene.remove(h.m);h.m=null;h.over=1}}
  if(!b.th.some(h=>h.type==='beam'&&h.at-b.t<h.T+.5&&h.at-b.t>-.45))b.mad=0;
  const k=next&&(next.type==='wall'?'flip':'jump'),lf=next?next.at-b.t:9;b.next=lf;b.ahead=b.th.some(h=>(h.type==='roll'||h.type==='wall')&&!h.done&&h.at-b.t<h.T+.35);
  const safe=k==='flip'&&next.m&&Math.cos(P.phi-next.phi)<.3;if(next&&!safe)showCue(lf,k);else cue.visible=false;coach(lf,safe?null:k)}
const _rm=new T.Matrix4();

/* ── openings: a joint like the ones on the road, but aimed at the boss ── */
function strip(g,B,n,edge,top){let Q=null;for(let i=0;i<=n;i++){const t=i/n,c=bz(B,t),f=bzF(B,t),r=f.clone().cross(AY).normalize(),u=r.clone().cross(f),m=(x,y)=>c.clone().addScaledVector(r,x).addScaledVector(u,y),o=[m(-RW,0),m(RW,0),m(RW,-.6),m(-RW,-.6),m(-RW+.3,.02),m(RW-.3,.02)];if(Q){g.quad(Q[0],Q[1],o[1],o[0],i%4<2?top:K.al);g.quad(Q[3],Q[2],o[2],o[3],K.b);g.quad(Q[1],Q[2],o[2],o[1],edge,.5);g.quad(Q[0],Q[3],o[3],o[0],edge,.5);g.quad(Q[0],Q[4],o[4],o[0],edge,.8);g.quad(Q[5],Q[1],o[1],o[5],edge,.8)}Q=o}}
const TELL={ramp:'LINE UP THE RAMP',cover:'COVER ITS EYE',shards:'BUILD THE TARGET',rings:'LOOK STRAIGHT THROUGH IT',fit:'MAKE THE BALL FILL THE RING'};
function openUp(b,kind,lies){
  b.st='open';b.t=0;const q=b.q,w=q.w,def=b.def,al=TUNE.bossAlign[w],act=P.s+P.spd*al,E=tp(act,0,0),f=fr.f.clone(),out=E.clone().sub(q.C).setY(0).normalize(),far=kind==='rings'||kind==='fit';
  const dl=(far?R_(0,14):R_(12,48))*sgn_()*DEG,back=out.clone().applyAxisAngle(AY,dl),psi=Math.atan2(-back.x,back.z)/DEG,th=far?R_(8,18):R_(18,36),d=look(psi,th);
  const aim=far||kind==='cover'?back:out;b.aim=Math.atan2(-aim.x,-aim.z);
  const W=V(...def.W).applyAxisAngle(AY,b.aim).add(b.g.position);if(kind==='cover')W.copy(b.g.position).add(V(0,14,0)).addScaledVector(d,-10.4);
  const B=[E,E.clone().addScaledVector(f,12).addScaledVector(AY,3),W.clone().addScaledVector(aim,15).addScaledVector(AY,3),W];
  const J=b.J={boss:b,kind,psi,th,d,t:-R_(26,38),k:1,act,E,W,B,start:sgn_()*R_(55,w?135:95),tol:TUNE.tol[w]+2+b.miss*4,pass:TUNE.passLock[w],align:al,locked:false,decoys:[],o:[],done:false};
  const put=(geo,t=J.t,mat=matW)=>{const m=new T.Mesh(geo,mat);m.t=t;m.frustumCulled=false;scene.add(m);J.o.push(m);J.own.push(geo);return m};J.own=[];
  if(kind==='ramp'){put(mk(g=>strip(g,B,26,K.c,K.o)));
    for(let i=0;i<(lies?2:0);i++){const a=psi+(i?-1:1)*R_(58,92),W2=W.clone().add(V(R_(-6,6),R_(3,9),R_(-6,6))),B2=[E,B[1],B[2].clone().add(V(0,5,0)),W2],m=put(mk(g=>strip(g,B2,20,K.b,K.bl)),0);m.position.copy(look(a,th)).multiplyScalar(J.t);J.decoys.push({psi:a,m,gone:0})}}
  else if(kind==='fit'){const o=J.fit=fitOf(W.clone().addScaledVector(d,-1),26,.22,46,40);J.psi=0;J.start=rnd()<.5?R_(34,48):-R_(26,40);J.tol=TUNE.tol[w]+b.miss*4;put(gBall).ball=1;J.own.pop();const r=V().crossVectors(d,AY).normalize(),u=V().crossVectors(r,d);J.aimRing=put(mk(g=>{const n=48,at=(rr,a)=>o.C.clone().addScaledVector(r,Math.cos(a)*rr).addScaledVector(u,Math.sin(a)*rr);for(let i=0;i<n;i++){const a=i/n*PI2,c=(i+1)/n*PI2;g.quad(at(BR,a),at(BR,c),at(BR+.9,c),at(BR+.9,a),i%4<2?K.c:K.o,1)}}),0);J.aimRing.fake=1}
  else if(kind==='cover'){const m=put(gBlock,J.t);J.own.pop();m.scale.setScalar(2.1);m.base=W;m.quaternion.setFromUnitVectors(AZ,_bd.copy(d).negate())}
  else{const r=V().crossVectors(d,AY).normalize(),u=V().crossVectors(r,d),at=(rr,a)=>W.clone().addScaledVector(r,Math.cos(a)*rr).addScaledVector(u,Math.sin(a)*rr);
    if(kind==='shards'){for(let i=0;i<14;i++){const inn=i<5,n=inn?5:9,k=inn?i:i-5,a0=k/n*PI2+(inn?.3:0),a1=(k+1)/n*PI2+(inn?.3:0);put(mk(g=>{for(const[r0,r1,ink]of inn?[[0,1.6,K.c],[1.6,3.2,K.o]]:[[3.2,4.9,K.c],[4.9,6.4,K.o],[6.4,6.9,K.b]])for(let z=0;z<4;z++){const a=lerp(a0,a1,z/4),c=lerp(a0,a1,(z+1)/4);g.quad(at(r0,a),at(r0,c),at(r1,c),at(r1,a),ink,.5)}}),-(3+((i*5)%14)*2.9))}}
    else for(let i=0;i<6;i++){const rr=6.6-i*.72;put(mk(g=>{const n=40;for(let z=0;z<n;z++){const a=z/n*PI2,c=(z+1)/n*PI2;g.quad(at(rr,a),at(rr,c),at(rr-.62,c),at(rr-.62,a),i%2?K.o:K.c,.7)}}),-(4+i*7))}}
  // the axis itself, drawn as a dashed line: turn until it is a dot
  const n=11,L=kind==='rings'?46:J.fit?J.fit.t:Math.abs(J.t),from=kind==='ramp'?E:W;J.rod=new T.InstancedMesh(gRod,matW,n);J.rod.frustumCulled=false;const Q=new T.Quaternion().setFromUnitVectors(AZ,_bd.copy(d).negate());for(let i=0;i<n;i++)J.rod.setMatrixAt(i,new T.Matrix4().compose(from.clone().addScaledVector(d,-L*(i+.2)/n),Q,V(.24,.24,L/n*.6)));scene.add(J.rod);
  J.set=k=>{for(const m of J.o)if(!m.fake&&!J.decoys.some(x=>x.m===m)){if(m.ball){m.position.copy(J.fit.C).addScaledVector(d,-J.fit.t*k);m.scale.setScalar(BR*(1-(1-J.fit.s)*k))}else if(m.base)m.position.copy(m.base).addScaledVector(d,m.t*k);else m.position.copy(d).multiplyScalar(kind==='rings'?m.t*(.16+.84*k):m.t*k)}};J.set(1);
  J.pts=()=>[P.pos,E,W,_px.copy(kind==='ramp'?E:W).addScaledVector(d,J.t*J.k),_py.set(q.C.x,q.C.y+def.top-9,q.C.z)];
  J.free=()=>{for(const m of J.o)scene.remove(m);scene.remove(J.rod);J.rod.dispose();for(const g of J.own)g.dispose();J.o=[];J.own=[];if(b.J===J)b.J=null};
  J.onLock=()=>{b.st='strike';J.rod.visible=false;for(const x of J.decoys)x.m.visible=false};
  J.onMiss=()=>{J.free();game.J=null;b.miss++;hurtPlayer();b.roar=1;sfx.roar();shake(1);b.skip=true;b.st='reel';b.t=.9;ui.tell('');ui.hint(null);cam.wt=0};
  startJoint(J);ui.tell(lies?'FIND THE REAL RAMP: RED EDGES':TELL[kind])}
const _px=V(),_py=V(),BR=6; // BR: size of the ball that hits the lens

/* the skater reaches the weak point */
function launch(b){const J=b.J;b.hitDir=J.d.clone().setY(0).normalize();game.fly={B:J.B,t:0,dur:1.05,out:false,done:()=>impact(b)};P.y=0;P.vy=0;P.flip=0;P.phi=0;b.off=true;P.tr={q:TR.superman,t:0,k:'superman'};sfx.whoosh();shotNow('fchase',true)}
function impact(b){
  const J=b.J,W=J.W;b.miss=0;J.done=true;b.hurtT=.9;b.rec=1;b.recV=0;fx.stop=.14;flash('impact');punch(26);shake(1.3);sfx.strike();boomAt(W,J.d);
  const pts=1000*Math.max(1,game.streak);game.score+=pts;ui.call(any(['CRUNCH','DIRECT HIT','THAT HURT','BULLSEYE']),'c');ui.trick('+'+fmt(pts));
  game.fly=null;J.free();game.J=null;chip(b,TUNE.dmg.strike);nextPhase(b)}
function boomAt(W,d,n=46){for(let i=0;i<n;i++){_bd.set(R_(-1,1),R_(-.4,1),R_(-1,1)).normalize().multiplyScalar(R_(8,38));if(d)_bd.addScaledVector(d,-14);spark(W,_bd,R_(.3,1.1),R_(.5,1.3),any([K.c,K.a,K.o,K.b]))}}
/* take health off. A piece breaks loose each time a whole block of the bar is gone; the last bit is kept for the finish */
function chip(b,d){
  if(b.st==='dead')return;b.hp=Math.max(b.floor,b.hp-d);const c=Math.ceil(b.hp-1e-6);if(c<b.lv){b.lv=c;b.def.hurt(b);b.hurtT=.9;shake(.9);sfx.slam()}ui.hp(b)}
/* an answer flying back at the boss */
function shoot(b,p,dmg,big){const m=new T.Mesh(big?gBall:gShot,matW);m.frustumCulled=false;m.position.copy(p);m.scale.setScalar(big?1.25:1);scene.add(m);b.sh.push({m,a:p.clone(),t:0,d:big?.42:.32,dmg,big})}
function stepShots(b,dt){for(const h of b.sh){h.t+=dt;const u=Math.min(1,h.t/h.d);bHead(b,_bw);h.m.position.lerpVectors(h.a,_bw,u*u).y+=Math.sin(u*Math.PI)*2.5;h.m.rotation.x=h.t*20;if(u>=1){scene.remove(h.m);h.m=null;if(b.st!=='dead'){b.hurtT=Math.max(b.hurtT,h.big?.6:.25);b.rec=h.big?.75:.35;b.recV=0;sfx.chip(h.big?4:0);punch(h.big?8:3);shake(h.big?.6:.3);boomAt(_bw,null,h.big?20:8);chip(b,h.dmg)}}}
  if(b.sh.some(h=>!h.m))b.sh=b.sh.filter(h=>h.m)}
function clearShots(b){for(const h of b.sh)if(h.m)scene.remove(h.m);b.sh.length=0}
/* back to the ring with a flip */
function flyOut(b){
  b.off=false;b.hold=b.press=null;P.phi=P.flip=P.tilt=0;P.y=0;const s2=P.s+P.spd*.9,A_=P.ghost?_bw.setFromMatrixPosition(P.ghost).clone():P.pos.clone(),o=P.pos.clone().sub(b.q.C).setY(0).normalize();
  game.fly={B:[A_,A_.clone().addScaledVector(AY,11).addScaledVector(o,6),tp(s2,0,13),tp(s2,0,0)],t:0,dur:.95,out:true,s2,done:()=>{P.y=0;P.sq=-.4;shake(.5);sfx.land(1);burst(16,0,0,8,[K.o,K.a],.13,.5)}};P.tr={q:TR.frontflip,t:0,k:'frontflip'};if(b.st!=='dead')shotNow('breel',true)}
function die(b){b.hp=0;ui.hp(b);b.st='dead';b.t=0;b.boom=0;game.score+=5000;clearThreats(b);clearShots(b);ui.bars(true);sfx.roar();shotNow('kill1',true)}
function blowUp(b){
  flash('impact');punch(34);shake(1.6);sfx.boom();const c=bHead(b);const ms=[];b.g.traverse(o=>{if(o.isMesh)ms.push(o)});b.main=null;b.eyes=[];
  for(const m of ms){m.getWorldPosition(_bw);const v=_bw.clone().sub(c).setY(0);if(v.lengthSq()<1)v.set(R_(-1,1),0,R_(-1,1));fling(b,m,v.normalize().multiplyScalar(R_(3,12)).setY(R_(16,34)))}
  for(let i=0;i<120;i++){_bd.set(R_(-1,1),R_(-.5,1),R_(-1,1)).normalize().multiplyScalar(R_(12,60));spark(c,_bd,R_(.5,2),R_(.7,2),any([K.c,K.a,K.o,K.b]))}}

function stepBoss(b,dt){
  b.t+=dt;const T_=b.st;
  if(T_==='intro'){if(!b.roared&&b.t>1.25){b.roared=1;b.roar=1;sfx.roar();shake(1.2);punch(16);flash('cut')}if(b.t>3){ui.bars(false);nextPhase(b)}}
  if(T_!=='intro')ui.uncard();
  if(T_==='attack'){threats(b,dt);if(b.t>b.end&&P.y<=0&&!game.fly)nextPhase(b)}
  else if(T_==='strike'){const J=b.J;if(J&&(J.kind==='cover'||J.fit)){if(J.k<=0&&!J.done){b.hitDir=J.d.clone().setY(0).normalize();_bd.copy(J.W);impact(b)}}else if(J&&P.s>=J.act&&!game.fly)launch(b)}
  else if(T_==='reel'){if(b.t>1.5&&!game.fly)nextPhase(b)}
  else if(T_==='dead'){if(b.boom===0&&b.t>.42){b.boom=1;blowUp(b);shotNow('kill2',true)}if(b.boom===1&&b.t>2.9){b.boom=2;bossDown(b)}}
}

/* ── close combat. Here the skater is off the line, and the boss's `hold` moves the skater instead of the road ── */
const _vd=V(),_vr=V(),_cp=V(),_sv=V(),gMark=mk(g=>{const n=30,p=(r,a)=>V(Math.cos(a)*r,Math.sin(a)*r,0);for(const[r0,r1,k]of[[0,.34,K.c],[.34,.62,K.o],[.62,1,K.c]])for(let i=0;i<n;i++){const a=i/n*PI2,b=(i+1)/n*PI2;g.quad(p(r0,a),p(r0,b),p(r1,b),p(r1,a),k,1)}}),
  gLie=mk(g=>{for(const[w,k,z]of[[1.7,K.b,0],[1.15,K.o,.02],[.6,K.b,.04]])g.box(0,0,z,w,w,.02,k,.4)});
const mMark=inkMat(0);mMark.depthTest=false;mMark.depthWrite=false;const mark=new T.Mesh(gMark,mMark),lie_=new T.Mesh(gLie,mMark);for(const m of[mark,lie_]){m.renderOrder=6;m.visible=false;m.frustumCulled=false;scene.add(m)}
/* put the skater at a point in the air, facing f */
function hang(p,f){P.f.copy(f).normalize();P.r.crossVectors(P.f,AY).normalize();P.u.crossVectors(P.r,P.f);_fm.makeBasis(P.r,P.u,_ff.copy(P.f).negate()).setPosition(p);P.ghost=_fm;P.st='air';P.pos.copy(p).addScaledVector(P.u,1.8)}
const feet=()=>P.pos.clone().addScaledVector(P.u,-1.8);
function grab(b,st,hold,press){b.st=st;b.t=0;b.off=true;b.hold=hold;b.press=press;game.fly=null;P.y=P.vy=0;const from=feet();P.phi=P.flip=0;b.out=P.pos.clone().sub(b.q.C).setY(0).normalize();return b.c={from,t:0}}

/* combo: a side lights up, press it, hit, new angle, again */
function combo(b,n,lies){
  Object.assign(grab(b,'combo',stepCombo,pressCombo),{n,i:0,lies,ph:'in',side:0,win:TUNE.comboBeats[b.q.w]*BT()});b.c.v=0;b.c.a=0;shotNow('combo',true);ui.tell(lies?'HIT THE ROUND RED SIDE':'HIT THE SIDE THAT LIGHTS UP')}
const sidePos=(b,s,o)=>bHead(b,o).addScaledVector(_vd,-11).addScaledVector(_vr,s*10.5).addScaledVector(AY,s?0:6);
function view(){_vd.copy(D.t).sub(D.p).normalize();_vr.crossVectors(_vd,AY).normalize()}
const perch=o=>o.copy(D.p).addScaledVector(_vd,12).addScaledVector(AY,-4.6+Math.sin(U.uT.value*5)*.25);
function prompt(b){const c=b.c;let s;do s=[-1,0,1][Math.random()*3|0];while(s===c.side&&Math.random()<.75);c.side=s;c.ph='wait';c.t=0;if(c.lies&&c.i>0&&Math.random()<.6)do c.fake=[-1,0,1][Math.random()*3|0];while(c.fake===s);else c.fake=null;ui.hint(c.lies?null:s<0?'cl':s?'cr':'cu');sfx.pop()}
function pressCombo(d){
  const b=curBoss(),c=b.c;if(c.ph!=='wait'||c.t<.03)return;if(d!==c.side){ui.call(d===c.fake?'FAKE':'WRONG SIDE','o');return endCombo(b,false)}
  c.ph='dash';c.t=0;c.from=feet();P.tr={q:TR[HOPS[P.trN++%HOPS.length]],t:0};mark.visible=lie_.visible=false;cue.visible=false;ui.hint(null);sfx.whoosh()}
function endCombo(b,ok){const c=b.c;if(ok){ui.call(c.n+' HITS','c');game.score+=500*c.n;ui.trick('+'+fmt(500*c.n));flash('impact');punch(22);shake(1.1);sfx.strike();b.hurtT=.9;b.rec=1;b.recV=0;fx.stop=.1;chip(b,TUNE.dmg.combo)}else{sfx.fake();shake(.6);b.roar=.6}nextPhase(b)}
function stepCombo(b,dt){
  const c=b.c;c.t+=dt;view();
  if(c.ph==='in'||c.ph==='back'){const L=c.ph==='in'?.5:.2,u=Math.min(1,c.t/L);_cp.lerpVectors(c.from,perch(_sv),ease(u));if(c.ph==='in')_cp.y+=Math.sin(u*Math.PI)*4;hang(_cp,_vd);if(u>=1)prompt(b)}
  else if(c.ph==='wait'){hang(perch(_cp),_vd);const u=1-c.t/c.win;for(const[m,s]of[[mark,c.side],[lie_,c.fake]]){m.visible=s!==null&&s!==undefined;if(m.visible){sidePos(b,s,m.position);m.quaternion.copy(camera.quaternion);m.scale.setScalar((m===mark?3.1:3)*(1+Math.sin(c.t*22)*.05)*Math.min(1,c.t*12))}}
    cue.visible=true;cueA.visible=false;cue.position.copy(mark.position);cue.quaternion.copy(camera.quaternion);cue.scale.setScalar(3.2+Math.max(0,u)*5);if(c.fake!==null&&c.fake!==undefined)cue.visible=false;if(u<=0){ui.call('TOO SLOW','o');endCombo(b,false)}}
  else{const u=Math.min(1,c.t/.12);sidePos(b,c.side,_sv).y-=1.6;hang(_cp.lerpVectors(c.from,_sv,u*u),_fc2.subVectors(_sv,c.from));
    if(u>=1){c.i++;b.hurtT=.4;b.rec=.55;b.recV=0;b.lean=0;boomAt(_sv,_vd,22);punch(12);shake(.7);fx.stop=.045;sfx.combo(c.i);game.score+=150*c.i;ui.trick('+'+150*c.i);chip(b,TUNE.dmg.hit);if(c.i>=c.n)return endCombo(b,true);ui.call(String(c.i),c.i%2?'a':'c');flash('cut');c.ph='back';c.t=0;c.from=_sv.clone();c.v=c.i%4;c.a=sgn_()*R_(.15,.6);shotNow('combo',true)}}}
const _fc2=V();

/* keeping level: a rail on the road, or the top of a boss. A and D push back */
function startBalance(){game.balOn=true;game.bal=sgn_()*.12;game.bv=0;game.balT=0;game.balS=R_(0,6)}
function balance(dt,w,fall){
  const i=clamp(inp.r-inp.l+inp.g+(game.dragLean||0),-1,1),t=game.balT+=dt,e=sm(t/1.5);
  game.bv+=(game.bal*(1.9+w*.3)*e+(Math.sin(t*1.3+game.balS)+Math.sin(t*2.3+game.balS*2)*.7)*(.7+w*.17)*e+i*(5.2+w*.4))*dt;game.bv*=Math.exp(-1.9*dt);game.bal+=game.bv*dt;
  P.tilt=game.bal*.95;ui.meter('bal',game.bal);ui.hint(Math.abs(game.bal)>.42?(game.bal>0?'l':'r'):null);if(Math.abs(game.bal)>=1){game.bal=0;game.bv=0;game.balT=0;P.tilt=0;fall()}}
/* rodeo: the boss spins and bucks under the skater */
function rodeo(b,sec){Object.assign(grab(b,'rodeo',stepRodeo,()=>{}),{sec,beat:0,n:0});startBalance();b.aim=b.face;shotNow('rodeo',true);ui.tell('RIDE IT! KEEP THE VIEW LEVEL')}
function stepRodeo(b,dt){
  const c=b.c;c.t+=dt;b.aim+=Math.sin(c.t*.8+game.balS)*1.5*dt;const f=_vd.set(-Math.sin(b.face),0,-Math.cos(b.face));b.g.updateMatrixWorld(true);b.def.seat(b,_sv);const u=Math.min(1,c.t/.55);
  if(u<1){_cp.lerpVectors(c.from,_sv,u).y+=Math.sin(u*Math.PI)*6;hang(_cp,f);return}
  hang(_cp.copy(_sv),f);P.st='ground';_fm.multiply(_rm.makeRotationZ(-P.tilt));P.lockT=.2;
  if((c.beat+=dt)>=BT()){c.beat-=BT();c.n++;b.hurtT=.2;b.rec=.3;b.recV=0;sfx.chip(c.n%5);shake(.35);punch(4);boomAt(_sv,null,7);game.score+=60*c.n;ui.trick('RIDE +'+60*c.n);chip(b,TUNE.dmg.ride)}
  balance(dt,b.q.w,()=>{c.off=1});if(c.off){ui.call('THROWN OFF','o');sfx.fall();b.roar=.7;shake(.8);return nextPhase(b)}
  if(c.t>c.sec+.55){ui.call('TAMED','c');game.score+=1500;flash('impact');punch(20);shake(1);sfx.strike();b.hurtT=.9;b.rec=1;b.recV=0;chip(b,TUNE.dmg.combo);nextPhase(b)}}

/* shoving match: left, right, left, right. `last` is the one that finishes the boss */
function clash(b,last){Object.assign(grab(b,'clash',stepClash,pressClash),{last,g:.38,k:0,m:sgn_()});cam.m=b.c.m;b.c.v=0;shotNow('clash',true);ui.tell((last?'FINISH IT! ':'PUSH! ')+(input==='touch'?'TAP FAST':'MASH '+keyL()+' + '+keyR()));if(last){b.roar=1;sfx.roar();ui.bars(true)}}
function pressClash(d){const b=curBoss(),c=b.c;if(c.t<.45)return;if(!d)d=-c.k||1;if(d===c.k)return;c.k=d;c.g+=TUNE.mash;punch(5);shake(.45);b.hurtT=.12;sfx.mash(c.g);_sv.copy(P.pos).addScaledVector(b.out,-1.6);boomAt(_sv,null,6);game.score+=40}
function stepClash(b,dt){
  const c=b.c;c.t+=dt;const u=Math.min(1,c.t/.45);bHead(b,_sv).addScaledVector(b.out,lerp(17.5,11.5,clamp(c.g,0,1))).y-=2;_cp.lerpVectors(c.from,_sv,ease(u));if(u<1)_cp.y+=Math.sin(u*Math.PI)*4;_cp.x+=Math.sin(c.t*80)*.07;hang(_cp,_fc2.copy(b.out).negate());
  if(u<1)return;P.lockT=.2;b.lean=lerp(.16,-.3,c.g);c.g-=TUNE.push[b.q.w]*(c.last?1:.9)*Math.min(1,c.t-.45)*dt;ui.meter('mash',c.g,c.k);shake(.22+c.g*.25);
  if(c.g>=1){b.lean=0;ui.meter(null);ui.tell('');b.rec=1.2;b.recV=0;b.hurtT=.9;fx.stop=.16;flash('impact');punch(30);shake(1.5);sfx.strike();boomAt(P.pos,null,60);
    if(c.last){const pts=3000*Math.max(1,game.streak);game.score+=pts;ui.call('K.O.','c');ui.trick('+'+fmt(pts));b.st='dead';flyOut(b);return die(b)}
    ui.call('PUSHED BACK','c');game.score+=1500;chip(b,TUNE.dmg.strike*.7);return nextPhase(b)}
  if(c.g<=0){b.lean=0;ui.bars(false);b.roar=1;sfx.roar();P.inv=0;hurtPlayer();if(game.mode==='play'){b.skip=true;nextPhase(b)}}}
