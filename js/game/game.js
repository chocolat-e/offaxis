'use strict';
/* Rules of the game: riding, turning the view, locking joints, falling, moving through worlds */
const TR={kickflip:{br:1,d:.6,n:'KICKFLIP'},shuvit:{by:1,d:.6,n:'SHUVIT'},treflip:{br:1,by:1,d:.62,n:'360 FLIP'},corkscrew:{sy:1,grab:1,d:.62,n:'CORKSCREW'},grab:{grab:1,d:.6,n:'METHOD'},laser:{br:-1,by:-1,d:.62,n:'LASER FLIP'},superman:{sup:1,d:1.02,n:'SUPERMAN'},frontflip:{sp:1,sy:1,d:.95,n:'FRONT FLIP'}};
const HOPS=['kickflip','shuvit','treflip','corkscrew','grab','laser'];
const P={s:1,y:0,vy:0,vx:0,st:'ground',tr:null,spin:0,spd:0,inv:0,tuck:0,lockT:0,blink:0,sq:0,sqv:0,ghost:null,lives:4,buf:0,trN:0,flip:0,phi:0,tilt:0,pos:V(0,1.8,0),f:V(0,0,-1),u:V(0,1,0),r:V(1,0,0)};
const game={mode:'title',seed:1,score:0,streak:0,best:0,j:0,J:null,yaw:0,yv:0,held:false,turnT:0,drag:0,dragStill:0,lean:0,fall:null,fly:null,wait:null,paused:false,joints:0,bosses:0,perfect:0,t:0,endless:false,win:false,idle:0,over:0,balOn:false,bal:0,bv:0,balT:0,balS:0};
const inp={l:0,r:0,g:0,drag:false};

/* ── joints on the road ── */
function linkJoint(q){
  const nx=pieces[q.j+1],hide=q.kind==='hide',o=V();
  if(q.fit){const J={q,nx,kind:'fit',fit:q.fit,psi:0,th:q.th,d:q.d,k:1,act:q.act,E:q.E,start:q.start*(q.tries?.75:1),tol:TUNE.tol[q.w]+q.tries*4,pass:TUNE.passLock[q.w]+(q.tries>1?4:0),align:TUNE.align[q.w],decoys:[],locked:false};
    J.set=k=>{q.chunk.position.copy(q.fit.C).addScaledVector(q.d,-q.fit.t*k);q.chunk.scale.setScalar(1-(1-q.fit.s)*k)};J.pts=()=>[P.pos,q.E];
    J.onLock=()=>{q.locked=true;q.rod.visible=false;q.chunk.material.uniforms.uGlow.value=1;nx.mat.uniforms.uGlow.value=1};J.onMiss=()=>miss(q,false);J.set(1);return J}
  const J={q,nx,kind:q.kind,psi:q.psi,th:q.th,d:q.d,t:q.t,k:1,act:q.act,E:q.E,start:q.start*(q.tries?.75:1),tol:TUNE.tol[q.w]+q.tries*4,pass:TUNE.passLock[q.w]+(q.tries>1?4:0),align:TUNE.align[q.w],decoys:q.decoys,locked:false,gentle:q.j===0};
  J.set=k=>{if(hide){q.blk.position.lerpVectors(q.from,q.to,k);const g=J.locked?k:1;q.haz.scale?.set(1,1,1);if(J.locked){basis(q.act,0,0,q.haz.matrix).scale(o.set(g+.001,g+.001,g+.001));q.haz.matrixWorldNeedsUpdate=true;q.blk.scale.setScalar(k<.25?Math.max(.001,k*4):1)}}else nx.g.position.copy(q.d).multiplyScalar(q.t*k)};
  J.pts=()=>[P.pos,q.E,_px.copy(hide?q.to:q.E).addScaledVector(hide?_zero:q.d,hide?0:q.t*J.k),_py.copy(q.E).addScaledVector(frame(q.act).f,hide?4:0)];
  J.onLock=()=>{q.locked=true;q.rod.visible=false;for(const d of q.decoys)d.m.visible=false;if(q.w<5)nx.mat.uniforms.uGlow.value=1};
  J.onMiss=()=>miss(q,hide);J.set(1);return J}
const _zero=V();
function startJoint(J){
  game.J=cam.J=J;game.yaw=J.psi+J.start;game.yv=game.drag=0; // a swipe made while riding must not turn the next view
  game.turnT=0;game.idle=0;cam.snap=true;cam.wt=1;J.kt=0;J.k=1;J.set(1);P.flip+=P.flip&1;if(game.mode==='play'){sfx.flat();flash('cut')}
  const q=J.q;if(q){J.nx.g.visible=true;for(const o of q.x)o.visible=true;q.rod.visible=TUNE.rod[q.w]>.3||q.tries>0;for(const d of q.decoys){d.gone=0;d.m.position.copy(look(d.psi,q.th)).multiplyScalar(d.t)}if(pieces[q.j-1]&&pieces[q.j-1].g)pieces[q.j-1].g.visible=false}}
function lock(J,diff){
  J.locked=true;J.kt=0;J.off=diff;P.lockT=.5;P.blink=1;const pf=Math.abs(diff)<J.tol*.35,left=clamp((J.act-P.s)/Math.max(1,P.spd)/J.align,0,1);J.onLock();
  if(game.mode==='title'){sfx.lock(4);flash('lock');return}
  game.streak++;game.best=Math.max(game.best,game.streak);game.joints++;if(pf)game.perfect++;const pts=Math.round((pf?200:100)*Math.min(10,game.streak)*(1+left));game.score+=pts;
  flash('lock');punch(J.boss?22:16);shake(.5);sfx.lock(game.streak);ui.call(pf?'PERFECT':J.boss?any(['GOTCHA','NOW!']):{link:'CONNECTED',hide:'GONE',drop:'BELOW YOU',fit:'IT FITS'}[J.kind],pf?'c':'a');ui.trick('+'+fmt(pts)+(game.streak>1?'  x'+Math.min(10,game.streak):''));ui.streak();ui.hint(null);ui.tell('')}
function updateJoint(rdt){
  const J=game.J;fx.warn=0;if(!J){game.held=false;game.drag=0;return}
  if(J.locked&&J.boss&&(J.kind==='cover'||J.fit)){ // the lid flies in from behind the camera, so open the lens first
    J.kt+=rdt;game.yaw=J.psi+J.off*(1-ease(clamp(J.kt*3,0,1)));if(!J.burst&&J.kt>.16){J.burst=1;cam.wt=0;punch(18);shotNow('slam',true);sfx.whoosh()}const u=clamp((J.kt-.6)/.3,0,1);J.k=1-u*u;J.set(J.k);if(cam.w<=0&&J.kt>2)game.J=null;return}
  if(J.locked){J.kt+=rdt/.3;const u=clamp(J.kt,0,1);J.k=(1-u)**3;J.set(J.k);game.yaw=J.psi+J.off*(1-ease(u));if(J.nx)J.nx.mat.uniforms.uGlow.value=Math.max(0,1-J.kt*.5);if(J.fit&&J.q)J.q.chunk.material.uniforms.uGlow.value=Math.max(0,1-J.kt*.5);if(game.mode==='title'){if(J.kt>=3.4&&!J.burst){J.burst=1;play(0,true)}return}if(J.kt>=1){if(!J.burst){J.burst=1;cam.wt=0;punch(20);if(!curBoss())shotNow(next(LINKS),true)}if(cam.w<=0&&J.kt>2.2)game.J=null}return}
  const i=clamp(inp.r-inp.l+inp.g,-1,1),df=wrap(game.yaw-J.psi),ad=Math.abs(df),sticky=ad<J.tol*2.4?.5:1;
  game.turnT=i?game.turnT+rdt:0;const sp=lerp(TUNE.spinMin,TUNE.spinMax,sm(game.turnT/.8))*sticky*(J.fit?.5:1);game.yv=i?damp(game.yv,i*sp,14,rdt):damp(game.yv,0,24,rdt);game.yaw+=game.yv*rdt+game.drag*(J.fit?.6:1);if(J.fit){const y=clamp(game.yaw,J.fit.lo,J.fit.hi);if(y!==game.yaw)game.yv=0;game.yaw=y}game.dragStill=Math.abs(game.drag)>.02?0:game.dragStill+rdt;game.drag=0;
  game.held=i!==0||inp.drag;game.idle=game.held?0:game.idle+rdt;
  const wobble=(J.q?J.q.w:J.boss?J.boss.q.w:0)>=4&&!game.held&&!J.fit?Math.sin(U.uT.value*.9)*9*rdt:0;game.yaw+=wobble;if(game.mode==='title'&&!game.held)game.yaw+=Math.sin(U.uT.value*.8)*5*rdt;
  if(J.nx)J.nx.mat.uniforms.uGlow.value=damp(J.nx.mat.uniforms.uGlow.value,ad<J.tol?.45:0,12,rdt);
  if(ad<J.tol&&(!game.held||ad<J.pass||(inp.drag&&!i&&game.dragStill>.2))&&(game.held||game.idle>.02||game.turned))return lock(J,df);
  if(!game.held)for(const d of J.decoys)if(!d.gone&&Math.abs(wrap(game.yaw-d.psi))<J.tol*.8){d.gone=.001;sfx.fake();ui.call('FAKE','o');shake(.5)}
  for(const d of J.decoys)if(d.gone>0&&d.gone<1){d.gone+=rdt*1.2;d.m.position.y-=rdt*40*d.gone;if(d.gone>=1)d.m.visible=false}
  if(game.mode==='title'){ui.titleHint(df,J.tol);return}
  const left=(J.act-P.s)/Math.max(1,P.spd);J.left=J.gentle?1:clamp(left/J.align,0,1);if(!J.gentle&&left<1)fx.warn=1-left*.5;
  ui.hint(ad<J.tol&&game.held?'go':(game.joints<2||game.idle>1.5||(game.joints<5&&!game.held))?(df>0?'l':'r'):null);
  if(P.s>=J.act)J.onMiss()}

/* ── mistakes ── */
function loseLife(){P.lives--;game.streak=0;ui.streak();ui.lives()}
function hurtPlayer(){loseLife();P.inv=1.5;P.spin=1;flash('hit');shake(1);punch(-10);sfx.hit();ui.call('OUCH','o');fx.stop=.08;if(P.lives<=0)gameOver()}
function miss(q,wall){
  q.tries++;loseLife();sfx[wall?'hit':'fall']();flash('hit');shake(wall?1:.5);ui.call(wall?'IT WAS THERE':'NOT JOINED','o');ui.hint(null);frame(P.s);const f=fr.f,base=tp(P.s,0,0).clone();
  game.fall={t:0,p:base,v:f.clone().multiplyScalar(wall?-9:P.spd*.8).add(V(0,wall?9:5,0)),r:R_(-2,2),m:new T.Matrix4(),yaw:Math.atan2(-f.x,-f.z),cam:base.clone().addScaledVector(f,wall?-13:11).add(V(fr.r.x*8,wall?5:3,fr.r.z*8))};P.st='fall';P.flip=P.phi=P.tilt=0;game.J=null;cam.wt=0;cam.w=0;cam.t=0;cam.shot='fallcam';punch(14)}
function stepFall(dt){const F=game.fall;F.t+=dt;F.v.y-=22*dt;F.p.addScaledVector(F.v,dt);_e2.set(F.t*7,F.yaw+F.t*F.r,F.t*3);F.m.makeRotationFromEuler(_e2);F.m.setPosition(F.p.x,F.p.y,F.p.z);P.ghost=F.m;if(F.t>1){if(P.lives<=0)return gameOver();const q=pieces[game.j];game.fall=null;P.ghost=null;P.st='ground';P.y=0;P.vy=0;P.inv=1.2;P.s=Math.max(q.s0+.6,q.act-q.v*(TUNE.align[q.w]+.4));P.spd=q.v;q.start=sgn_()*R_(55,90);startJoint(linkJoint(q))}}
const _e2=new T.Euler(),_fm=new T.Matrix4(),_r=V(),_uu=V(),_ff=V();
function gameOver(){if(game.mode!=='play')return;game.mode='over';game.over=.7;clearHints()}
const clearHints=()=>{ui.hint(null);ui.tell('');ui.meter(null);ui.bars(false);cue.visible=mark.visible=lie_.visible=false};

/* ── input actions ── */
function hop(){
  if(game.mode!=='play'||game.paused||game.fall)return;const B=curBoss();if(B&&B.press)return B.press(0);if(game.fly||game.wait==='flip')return;if(game.wait==='jump'){game.wait=null;store.set('jumped',1);ui.hint(null)}
  const q=pieces[game.j],airPath=q.lip&&P.s>q.lip;if(P.y>0){P.buf=.16;return}if(airPath&&P.tr)return;
  if(!airPath)P.vy=TUNE.hop,P.y=.01;const k=HOPS[P.trN++%HOPS.length];P.tr={q:TR[k],t:0,k};P.sq=.25;sfx.jump();sfx.trick(P.trN);const pts=game.J&&!game.J.locked?10:50*Math.max(1,Math.min(10,game.streak));game.score+=pts;ui.trick(TR[k].n+' +'+pts);burst(6,0,0,5,[K.o,K.a],.1,.35)}

/* ── one physics step ── */
function step(dt){
  const q=pieces[game.j];if(!q)return;const B=q.boss,J=game.J;game.t+=dt;P.inv=Math.max(0,P.inv-dt);P.spin=Math.max(0,P.spin-dt*1.5);P.lockT=Math.max(0,P.lockT-dt);P.buf=Math.max(0,P.buf-dt);if(P.tr&&(P.tr.t+=dt)>=P.tr.q.d)P.tr=null;
  if(game.fall)return stepFall(dt);
  if(B&&B.hold){B.t+=dt;B.hold(B,dt);return} // off the line, beating up a boss
  P.phi=damp(P.phi,P.flip*Math.PI,17,dt);if(Math.abs(P.phi-P.flip*Math.PI)<.002)P.phi=P.flip*Math.PI;if(!game.balOn)P.tilt=damp(P.tilt,0,10,dt);
  let v=q.v;if(J&&!J.locked&&J.gentle)v*=clamp((J.act-P.s-9)/22,0,1);if(B&&B.st==='strike'&&!game.fly&&B.J&&B.J.kind!=='cover'&&!B.J.fit)v*=4;if(q.locked&&!q.free)v*=1.15;P.spd=damp(P.spd,v,5,dt);
  const F=game.fly;
  if(F){F.t+=dt;const u=Math.min(1,F.t/F.dur),e=F.out?u:u*.55+u*u*.45;if(F.out)P.s=lerp(F.s1??(F.s1=P.s),F.s2,u);bz(F.B,e,P.pos);bzF(F.B,Math.min(e,.995),_ff);if(F.out)_ff.lerp(frame(F.s2).f,sm(u)).normalize();_r.crossVectors(_ff,AY).normalize();_uu.crossVectors(_r,_ff);_fm.makeBasis(_r,_uu,_ff.clone().negate()).setPosition(P.pos);P.ghost=_fm;P.st='air';P.f.copy(_ff);P.u.copy(_uu);P.r.copy(_r);P.pos.addScaledVector(_uu,1.8);if(Math.random()<.7)spark(P.pos.clone().addScaledVector(_uu,-1.6),V(R_(-5,5),R_(-2,5),R_(-5,5)),.2,.5,any([K.o,K.c,K.a]));if(u>=1){game.fly=null;P.ghost=null;P.st='ground';F.done()}if(B)stepBoss(B,dt);return}
  P.s+=P.spd*dt;
  const ap=q.lip&&P.s>q.lip;if(P.y>0){P.vy-=TUNE.gravity*dt;P.y+=P.vy*dt;if(P.y<=0){P.y=0;P.vy=0;P.sq=-.3;sfx.land(.6);burst(7,0,0,5,[K.o,K.a],.1,.35);if(P.buf>0){P.buf=0;hop()}}}
  if(ap&&P.st==='ground'&&!P.tr){P.tr={q:TR.grab,t:0,k:'grab'};sfx.whoosh()}P.st=P.y>0||ap?'air':'ground';
  posNow();
  if(B)return stepBoss(B,dt);
  if(!J&&!q.locked&&P.s>q.s0+q.v*TUNE.deepAfter&&P.y<=0&&P.s<q.act)startJoint(linkJoint(q));
  if(q.kind==='run')stepRun(q,dt);else if(q.kind==='grind')stepGrind(q,dt);
  if(game.mode==='play'&&q.locked&&P.s>=q.s1)cross()}
function posNow(){const a=P.phi+P.tilt,c=Math.cos(a),n=Math.sin(a);sp_(P.s,0,P.y+1.8,a,P.pos,bumpOf(P.phi));P.f.copy(fr.f);P.u.copy(fr.u).multiplyScalar(c).addScaledVector(fr.r,n);P.r.copy(fr.r).multiplyScalar(c).addScaledVector(fr.u,-n)}

/* ── moving on ── */
function cross(){
  const q=pieces[game.j];if(q.kind==='run'&&!q.hurt){game.streak++;game.best=Math.max(game.best,game.streak);ui.streak();ui.call('CLEAN RUN','a');sfx.lock(game.streak)}if(q.free){endBalance();cue.visible=false}if(q.lip){P.sq=-.45;sfx.land(1);shake(.5);burst(18,0,0,8,[K.o,K.a,K.c],.13,.5)}
  game.j++;const n=pieces[game.j];n.g.position.set(0,0,0);n.mat.uniforms.uGlow.value=0;for(const o of q.x)if(o!==q.chunk)o.visible=false;freePiece(pieces[game.j-2]);punch(9);
  if(n.boss)enterArena(n);else prepare(game.j+1)}
/* build what comes next. After a section without a joint it is simply there; after a joint it stays hidden until the view goes flat */
function prepare(j){makePiece(j);buildPiece(pieces[j]);if(pieces[j-1].free)pieces[j].g.visible=true}
function enterArena(n){ring.on=true;ring.a=n.ra;ring.l=n.rl;const b=n.boss;b.st='intro';b.t=0;b.miss=0;game.J=null;cam.wt=0;ui.bars(true);ui.card(b.def);ui.hp(b);store.set('reach',Math.max(store.get('reach',0),game.j))}
function clearAll(){for(const q of pieces)freePiece(q);pieces.length=0;pts.length=ups.length=fR.length=fU.length=fF.length=0;start0=0;ring.on=false;lo=0;game.J=null;game.fly=null;game.fall=null;P.ghost=null;game.balOn=false;ui.meter(null);cue.visible=mark.visible=lie_.visible=false}
function setup(j){ // stand the skater at the start of piece j, with what follows already there
  game.j=j;makePiece(j,true);const q=pieces[j];buildPiece(q);q.g.visible=true;lo=q.s0;Object.assign(P,{s:q.s0+.6,y:0,vy:0,st:'ground',tr:null,spin:0,inv:0,flip:0,phi:0,tilt:0});cam.phi=0;P.spd=q.v;if(q.boss)enterArena(q);else prepare(j+1);setPal(worldOf(j)%PAL.length);posNow()}
function reset(j=0){clearAll();game.seed=Math.random()*1e9|0;seed=game.seed;Object.assign(game,{score:0,streak:0,best:0,joints:0,perfect:0,bosses:0,t:0,win:false,wait:null,lean:0});P.lives=TUNE.lives;setup(j)}
function bossDown(b){game.bosses++;P.lives=Math.min(TUNE.lives+1,P.lives+2);ui.lives();ui.bars(false);if(worldOf(b.q.j)===4&&!game.endless){game.win=true;game.mode='over';game.over=.05;return}nextWorld()}
function nextWorld(){const j=game.j+1;clearAll();setup(j);cam.w=cam.wt=0;cam.J=null;flash('zone');punch(30);sfx.zone();ui.world(worldOf(j));ui.hp(null);shotNow('high',true);store.set('reach',Math.max(store.get('reach',0),j))}

/* ── the title: the logo is a joint too ── */
const LET={O:[[0,3.1,6,1.8],[0,-3.1,6,1.8],[-2.1,0,1.8,8],[2.1,0,1.8,8]],F:[[-2.1,0,1.8,8],[.6,3.1,4.800,1.8],[.2,.2,3.8,1.7]],A:[[-2.1,-.4,1.8,7.2],[2.1,-.4,1.8,7.2],[0,3.1,5.2,1.8],[0,-.5,3.6,1.6]],X:[[0,0,1.9,9,.58],[0,0,1.9,9,-.58]],I:[[0,0,1.9,8]],S:[[.2,3.1,5.4,1.8],[-2.1,1.6,1.8,3],[0,0,5.800,1.7],[2.1,-1.6,1.8,3],[-.2,-3.1,5.4,1.8]]};
let logo=null;
function buildLogo(){
  logo=new T.Group();logo.parts=[];const put=(ch,x,y,i)=>{for(const[a,b,w,h,r]of LET[ch]){const m=new T.Mesh(mk(g=>{g.box(x+a,y+b,0,w,h,2,[K.c,K.c,K.c,K.c][i%4],.35,null,r||0)}),inkMat(0));m.t=((logo.parts.length*7)%12-5.5)*6.2;m.frustumCulled=false;logo.parts.push(m);logo.add(m)}};
  [...'OFF'].forEach((c,i)=>put(c,-21+i*7,4.2,i));put('A',-21,-5,3);put('X',-14,-5,4);put('I',-8.4,-5,5);put('S',-1.6,-5,6);
  for(let i=0;i<26;i++){const s=R_(1,5),m=new T.Mesh(i%3?new T.BoxGeometry(s,s,s):new T.SphereGeometry(s*.6,16,12),0);const g=mk(q=>q.add(m.geometry,[K.a,K.b,K.o,K.bl][i%4]));const o=new T.Mesh(g,matW);o.position.set(R_(-70,60),R_(-34,30),R_(-90,50));if(Math.abs(o.position.x+9)<22&&Math.abs(o.position.y)<13)o.position.y+=o.position.y>0?20:-20;o.rotation.set(R_(0,3),R_(0,3),0);o.w=R_(-.5,.5);logo.add(o)}
  scene.add(logo)}
function titleJoint(){
  const d=look(0,6),J={kind:'logo',psi:0,th:6,d,k:1,act:1e9,E:V(),start:64,tol:8,pass:3,align:9,decoys:[],locked:false,min:30};
  J.set=k=>{for(const m of logo.parts)if(m.t!==undefined)m.position.copy(d).multiplyScalar(m.t*k)};const a=V(-24.5,9.6,0),b=V(3.4,-10,0);J.lift=.06;J.pts=()=>[a,b,P.pos];J.onLock=()=>{};J.onMiss=()=>{};return J}
