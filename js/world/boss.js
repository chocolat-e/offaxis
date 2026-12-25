'use strict';
/* Five bosses, one at the end of each world: how they look and move, and the plan each one fights by.
   A plan is a list of steps, and it starts again from step number `loop`:
     atk    one word per beat of the music, a dot is a rest. wave, roll, beam: jump. ball: jump to kick it back. wall: roll under the line
     open   turn (or zoom) the view until the weak point lines up, then the skater goes through it
     combo  hit the side that lights up. The number is how many hits; 'lies' adds a fake side
     rodeo  ride the boss and keep the view level, for that many seconds
     duel   a shoving match
   When its health is nearly gone, every boss ends in a shoving match. The moves themselves are in game/fight.js */
const bz=(B,t,o=V())=>{const u=1-t;return o.set(0,0,0).addScaledVector(B[0],u*u*u).addScaledVector(B[1],3*u*u*t).addScaledVector(B[2],3*u*t*t).addScaledVector(B[3],t*t*t)};
const bzF=(B,t,o=V())=>{const u=1-t;return o.set(0,0,0).addScaledVector(B[0],-3*u*u).addScaledVector(B[1],3*u*u-6*u*t).addScaledVector(B[2],6*u*t-3*t*t).addScaledVector(B[3],3*t*t).normalize()};
function part_(b,f,parent=b.g,x=0,y=0,z=0){const m=new T.Mesh(mk(f),b.mat);m.position.set(x,y,z);parent.add(m);b.geos.push(m.geometry);return m}
function grp(b,x=0,y=0,z=0,parent=b.g){const g=new T.Group();g.position.set(x,y,z);parent.add(g);return g}
function eye_(b,r,parent,x,y,z,iris=K.a,lid=K.c){const g=grp(b,x,y,z,parent);const ball=part_(b,q=>eyeGeo(q,r,iris),g);const up=part_(b,q=>q.add(new T.SphereGeometry(r*1.07,22,8,0,PI2,0,Math.PI*.5),lid),g),dn=part_(b,q=>q.add(new T.SphereGeometry(r*1.07,22,8,0,PI2,Math.PI*.5,Math.PI*.5),lid),g);const e={g,ball,up,dn,r,open:.7};b.eyes.push(e);return e}
function hand_(b,x,ink=K.c){const g=grp(b,x,9,-3);part_(b,q=>{q.box(0,0,0,6,4.6,6.4,ink);for(let i=0;i<4;i++)q.box(-2.25+i*1.5,-.7,-3.7,1.3,3.2,1.8,ink);q.box(-Math.sign(x)*3.4,.2,-1.6,1.5,2,3.6,ink);q.box(0,2.6,1.4,4.6,1.2,3.6,K.b)},g);const h={g,x,rest:9,y:9,v:0};b.hands.push(h);return h}
const arc=(q,cx,cy,r,a0,a1,z,w,k,n=14)=>{for(let i=0;i<n;i++){const a=lerp(a0,a1,(i+.5)/n);q.box(cx+Math.cos(a)*r,cy+Math.sin(a)*r,z,Math.abs(a1-a0)*r/n*1.15,w,.9,k,0,null,a+Math.PI/2)}};

const BOSS=[
{name:'BLOCKHEAD',line:'HARD TO REASON WITH',hp:3,W:[0,12,-8.5],top:23,loop:3,
  plan:[['atk','wave . . wave . . wave'],['open','ramp'],['combo',4],
    ['atk','ball . . ball . . wave . ball'],['open','ramp'],['combo',5],
    ['atk','wall . . wave . . wall . ball'],['open','shards'],['combo',6]],
  seat:(b,o)=>b.sl[3].localToWorld(o.set(0,5.6,0)),
  build(b){b.sl=[2.8,8.6,13.9,18.6].map(y=>grp(b,0,y,0));const S=b.sl;
    part_(b,q=>{q.box(0,0,0,17,5.4,13,K.a);for(let i=0;i<6;i++)q.box(-6.2+i*2.48,2.9,-5.7,2.1,2,1.4,K.o,.3);q.box(0,2.6,.6,15.6,1,11,K.dark)},S[0]);
    part_(b,q=>{q.box(0,.4,0,17,4.4,13,K.a);for(let i=0;i<6;i++)q.box(-6.2+i*2.48,-2.1,-5.7,2.1,1.8,1.4,K.o,.3);q.box(0,1.6,-7.8,3.2,4,3,K.c)},S[1]);
    part_(b,q=>{q.box(0,0,0,17,5,13,K.o);q.box(0,0,-6.2,14.6,4.4,1,K.b)},S[2]);for(const x of[-4,4])eye_(b,2.5,S[2],x,0,-6.6,K.c,K.a);
    part_(b,q=>{q.box(0,.4,0,18,3.8,14,K.c);for(const s of[-1,1])q.box(s*4.2,-1.9,-7.4,6.8,1.9,2,K.b,0,null,s*.3);for(let i=0;i<12;i++)q.box(-7.2+(i%4)*4.8,3.1+(i%3)*.5,-4.6+(i/4|0)*4.6,4.2,2.4+(i%3),4,K.b)},S[3]);
    hand_(b,-15);hand_(b,15)},
  pose(b,dt,t){const o=b.open;b.sl.forEach((s,i)=>{s.position.y=[2.8,8.6,13.9,18.6][i]+(i?o*2.4:0)+Math.sin(t*3.4+i*.7)*.16;s.rotation.y=damp(s.rotation.y,(s.tw||0),7,dt);s.position.x=damp(s.position.x,(s.ox||0),9,dt)})},
  hurt(b){const i=[2,1,3][b.max-b.lv-1]||0;b.sl[i].tw=sgn_()*.5;b.sl[i].ox=sgn_()*2.6}},
{name:'BIG PEEP',line:'NEVER BLINKS FIRST',hp:3,W:[0,14,-11],top:25,loop:3,
  plan:[['atk','beam . . beam . beam'],['open','cover'],['rodeo',6],
    ['atk','wall . beam . wall . beam'],['duel'],['combo',5],
    ['atk','beam . wall . wall . beam . ball'],['open','cover'],['combo',6]],
  seat:(b,o)=>b.g.localToWorld(o.set(0,b.ball.position.y+10.3,0)),
  build(b){b.ball=grp(b,0,14,0);const e=eye_(b,9.5,b.ball,0,0,0,K.c,K.b);b.main=e;
    part_(b,q=>{for(let i=0;i<9;i++){const a=(i-4)*.27;q.add(new T.ConeGeometry(.75,5.2,5),K.b,0,new T.Matrix4().makeRotationY(-a).multiply(loc(0,.6,-11.6)).multiply(new T.Matrix4().makeRotationX(-Math.PI/2+.5)))}},e.up);
    b.legs=[];for(let i=0;i<7;i++){const a=i/7*PI2,g=grp(b,Math.cos(a)*4,7,Math.sin(a)*4);g.rotation.y=-a;part_(b,q=>{for(let k=0;k<9;k++){const u=k/8;q.add(new T.SphereGeometry(1.5-u*.85,9,7),k%2?K.a:K.b,0,loc(u*u*9+u*2,-u*6.8+Math.sin(u*Math.PI)*2.2,0))}},g);b.legs.push(g)}
    b.pl=[0,1,2].map(i=>{const p=part_(b,q=>{q.box(0,0,0,6.4,2,.7,K.o,.4,null,.7);q.box(0,0,-.05,6.4,2,.7,K.o,.4,null,-.7)},b.ball);const a=[.75,2.4,-.9][i];p.position.set(Math.cos(a)*6.4,Math.sin(a)*6,-5.2);p.lookAt(0,0,0);p.visible=false;return p})},
  pose(b,dt,t){b.ball.position.y=14+Math.sin(t*2.2)*.7+b.hop;b.legs.forEach((g,i)=>{g.rotation.z=Math.sin(t*3+i*1.3)*.16;g.position.y=7+Math.sin(t*2.2)*.5+b.hop});const d=_bd;let a=null;if(b.J&&!b.J.done)a=d.copy(b.J.d).negate();else if(b.st==='dead'){b.ball.getWorldPosition(_bw);a=d.copy(camera.position).sub(_bw).normalize()}else if(b.st==='reel'&&b.t<1.2&&b.hitDir)a=d.copy(b.hitDir).negate().setY(.25*Math.sin(t*22)).normalize();else{b.ball.getWorldPosition(_bw);a=d.copy(b.gaze||P.pos).sub(_bw).normalize()}_bq.setFromUnitVectors(_bz,a);b.g.getWorldQuaternion(_bq2).invert();b.ball.quaternion.slerp(_bq2.multiply(_bq),1-Math.exp(-9*dt))},
  hurt(b){const p=b.pl[b.max-b.lv-1];if(p)p.visible=true}},
{name:'TOP HEAVY',line:'FOUR HEADS, NO PLAN',hp:4,W:[0,8.4,-8],top:31,loop:3,
  plan:[['atk','ball . . ball . ball . ball'],['open','shards'],['rodeo',6],
    ['atk','roll . roll . wall . roll'],['open','ramp'],['combo',6],
    ['atk','ball . roll . ball . wall . ball'],['combo',6],
    ['atk','wave . wall . roll . ball . ball'],['open','shards'],['rodeo',7]],
  seat:(b,o)=>{const i=b.hd.length-1;return b.hd[i].localToWorld(o.set(0,8.8,0))},
  build(b){part_(b,q=>{q.add(cy(8.4,9.4,4.4,20),K.b,0,loc(0,2.2,0));q.add(cy(8.9,8.9,.7,20),K.c,.3,loc(0,4.3,0))});
    b.hd=[0,1,2,3].map(i=>{const g=grp(b,0,8.2+i*6.9,0);g.y0=8.2+i*6.9;g.v=0;const k=[K.a,K.c,K.o,K.a][i],f=[-6.1,-5.6,-5.2,-4.2][i];
      part_(b,q=>{if(i===0)q.box(0,0,0,12.6,6.6,11.4,k);else if(i===1)q.add(cy(5.6,5.6,6.6,18),k);else if(i===2){q.add(cy(5.2,6.2,6.6,6),k)}else{q.add(new T.SphereGeometry(4.2,18,14),k);q.add(cy(.1,3,5,14),K.c,.2,loc(0,5.8,0));q.add(new T.SphereGeometry(.9,8,8),K.o,.8,loc(0,8.6,0))}
        const m=f-.25;if(i===0){q.box(0,-1.9,m,7,1.5,.8,K.dark);for(let z=0;z<4;z++)q.box(-2.5+z*1.7,-1.6,m-.2,1,.8,.8,K.o,.4)}else if(i===1)arc(q,0,-3.2,1.9,.3,2.84,m,.7,K.dark);else if(i===2)q.add(new T.SphereGeometry(1.25,12,9),K.dark,0,loc(0,-1.9,m+.5));else arc(q,0,-.4,1.6,3.5,5.9,m,.6,K.dark)},g);
      for(const s of[-1,1])eye_(b,[1.7,1.5,1.35,1.1][i],g,s*[3,2.5,2.2,1.6][i],.9,f+.5,[K.c,K.b,K.a,K.c][i],K.b);return g})},
  pose(b,dt,t){b.hd.forEach((g,i)=>{if(g.off)return;g.v-=70*dt;g.position.y+=g.v*dt;const y=g.y0+b.hop*(1+i*.12);if(g.position.y<y){g.position.y=y;if(g.v<-9){shake(.4);sfx.slam()}g.v=0}g.rotation.y=Math.sin(t*1.7+i*1.9)*.32;g.rotation.z=Math.sin(t*2.6+i)*.05;g.position.x=Math.sin(t*2.1+i*.9)*i*.32})},
  hurt(b){const g=b.hd.find(h=>!h.off);if(!g)return;g.off=1;fling(b,g,_bd.copy(b.hitDir||AZ).multiplyScalar(40).setY(9));for(const h of b.hd)if(!h.off)h.y0-=6.9}},
{name:'TWO-FACED',line:'HALF OF IT IS LYING',hp:4,W:[0,13,-3.4],top:26,loop:3,
  plan:[['atk','wall . wall . wall . wall'],['open','ramp','lies'],['combo',6,'lies'],
    ['atk','wave . wall . beam . wall . wave'],['duel'],['combo',6,'lies'],
    ['atk','wall . ball . wall . ball . wall'],['open','ramp','lies'],['rodeo',6]],
  seat:(b,o)=>b.g.localToWorld(o.set(0,b.disc.position.y+11.2,0)),
  build(b){b.disc=grp(b,0,14,0);b.half=[-1,1].map(s=>{const g=grp(b,0,0,0,b.disc);part_(b,q=>{const n=18,Rr=11;for(let i=0;i<n;i++){const a0=-Math.PI/2+i/n*Math.PI,a1=-Math.PI/2+(i+1)/n*Math.PI,p=(a,z,r=Rr)=>V(s*Math.cos(a)*r,Math.sin(a)*r,z);for(const[z,k]of[[-1.7,K.a],[1.7,K.b]]){q.tri(V(0,0,z),p(a0,z,9.6),p(a1,z,9.6),k);q.quad(p(a0,z,9.6),p(a0,z),p(a1,z),p(a1,z,9.6),K.o,.2)}q.quad(p(a0,-1.7),p(a0,1.7),p(a1,1.7),p(a1,-1.7),K.c,.2)}
        q.quad(V(0,-11,-1.7),V(0,-11,1.7),V(0,11,1.7),V(0,11,-1.7),K.dark);
        for(let i=0;i<7;i++){const a=-Math.PI/2+s*(i+.5)*.17;q.box(Math.cos(a)*7,Math.sin(a)*7+1.2,-2.1,1.5,1.9,.8,K.o,.4,null,a+Math.PI/2);const c=Math.PI/2-s*(i+.5)*.15;q.box(Math.cos(c)*6.4,Math.sin(c)*6.4-10,2.1,1.4,1.2,.8,K.o,.4,null,c+Math.PI/2)}
        q.box(s*4,6,-2.1,4.6,1.1,.9,K.b,0,null,s*.25);q.box(s*4,6,2.1,5,1.4,.9,K.c,.3,null,-s*.5)},g);
        const e=eye_(b,1.9,g,s*4,2.6,-1.9,K.c,K.a),f=eye_(b,1.9,g,s*4,2.4,1.9,K.a,K.b);f.g.rotation.y=Math.PI;f.back=1;e.front=1;return g});
    part_(b,q=>{q.box(0,2,0,2,8,2,K.b);q.add(cy(3,5.5,1.8,14),K.b,0,loc(0,.9,0))});hand_(b,-16,K.o);hand_(b,16,K.o);b.flip=0},
  pose(b,dt,t){b.flip=damp(b.flip,b.mad?Math.PI:0,8,dt);b.disc.rotation.y=b.flip;b.disc.position.y=14+Math.sin(t*2.4)*.5+b.hop;b.disc.rotation.z=Math.sin(t*1.9)*.07;b.half.forEach((g,i)=>{if(!g.off)g.position.x=damp(g.position.x,(i?1:-1)*(b.max-b.hp)*.7,8,dt)})},
  hurt(b){if(b.lv===1&&!b.half[0].off){const g=b.half[0];g.off=1;fling(b,g,_bd.copy(b.hitDir||AZ).multiplyScalar(26).setY(16));b.eyes=b.eyes.filter(e=>e.g.parent!==g)}}},
{name:'THE LENS',line:'IT HAS BEEN WATCHING YOU ALL ALONG',hp:5,W:[0,14.5,-10],top:27,loop:3,
  plan:[['atk','beam . wall . roll . wave . wall'],['open','fit'],['combo',7],
    ['atk','ball . ball . wall . beam . ball'],['open','rings'],['rodeo',7],
    ['atk','wave . wall . wall . roll . beam . wall'],['duel'],['combo',8,'lies'],
    ['atk','ball . wall . ball . wall . ball'],['open','fit'],['combo',8]],
  seat:(b,o)=>b.body.localToWorld(o.set(0,10.2,3)),
  build(b){b.body=grp(b,0,14.5,0);part_(b,q=>{q.box(0,0,3,20,12.6,8,K.b);q.box(0,-1,3,20.4,6.4,8.3,K.dark);q.box(0,8,3,8,4,7,K.b);q.box(0,8,-.8,6,2.8,.7,K.o,1);q.box(-7.4,7.1,3,3,1.8,3,K.c,.4);q.box(7,7,3,4,1.4,4,K.a);q.box(7.7,4.2,-1.3,1.6,1.6,.6,K.c,1);q.box(-8.6,-.6,-1.6,2.6,9,2,K.dark)},b.body);
    b.bar=[0,1,2].map(i=>{const g=grp(b,0,0,-1.4-i*2.5,b.body),r=6-i*.35;part_(b,q=>{const n=28;for(let k=0;k<n;k++){const a=k/n*PI2,c=(k+1)/n*PI2,p=(rr,z,h)=>V(Math.cos(h)*rr,Math.sin(h)*rr,z),ink=[K.a,K.dark,K.c][i];q.quad(p(r,-1.2,a),p(r,1.2,a),p(r,1.2,c),p(r,-1.2,c),k%2?ink:i===1?K.b:ink);q.quad(p(r-.9,-1.2,a),p(r,-1.2,a),p(r,-1.2,c),p(r-.9,-1.2,c),K.o,.3);q.quad(p(r-.9,-1.2,a),p(r-.9,1.2,a),p(r-.9,1.2,c),p(r-.9,-1.2,c),K.dark)}},g);return g});
    const e=eye_(b,4.7,b.body,0,0,-1.2,K.c,K.dark);b.main=e;
    part_(b,q=>{for(let i=0;i<3;i++){const a=i/3*PI2+Math.PI/2,x=Math.cos(a),z=Math.sin(a);for(let k=0;k<8;k++)q.box(x*(1+k*1.15),8.4-k*1.1,3+z*(1+k*1.15),1.1,1.5,1.1,k%2?K.o:K.a)}});hand_(b,-17,K.c);hand_(b,17,K.c)},
  pose(b,dt,t){b.body.position.y=14.5+Math.sin(t*2)*.4+b.hop;b.body.rotation.z=Math.sin(t*1.4)*.05;let i=0;for(const g of b.bar)if(!g.off){g.position.z=damp(g.position.z,-1.4-i*2.5-Math.max(0,Math.sin(t*3.45))*1.1*(i+.4),14,dt);g.rotation.z+=dt*(i%2?-1:1)*.8;i++}},
  hurt(b){const g=[...b.bar].reverse().find(h=>!h.off);if(g){g.off=1;fling(b,g,_bd.copy(b.hitDir||AZ).multiplyScalar(-24).setY(18))}}}
];
const sgn_=()=>Math.random()<.5?-1:1,_bd=V(),_bw=V(),_bz=V(0,0,-1),_bq=new T.Quaternion(),_bq2=new T.Quaternion();

function makeBoss(q){
  const b={q,def:BOSS[worldOf(q.j)%BOSS.length],geos:[],eyes:[],hands:[],deb:[],th:[],sh:[],pi:0,floor:.3,st:'idle',t:0,hop:0,open:0,face:0,rec:0,hurtT:0,mat:inkMat(0)};
  b.g=new T.Group();b.g.position.set(q.C.x,q.C.y-7,q.C.z);b.max=b.hp=b.lv=b.def.hp;b.def.build(b);b.g.traverse(o=>o.frustumCulled=false);q.g.add(b.g);return b}
function freeBoss(b){clearThreats(b);clearShots(b);if(b.J)b.J.free();for(const d of b.deb)scene.remove(d.o);for(const g of b.geos)g.dispose();b.mat.dispose()}
/* knock a part off: it keeps its place in the world, then falls */
function fling(b,o,v){scene.attach(o);b.deb.push({o,v:v.clone(),w:V(R_(-6,6),R_(-6,6),R_(-6,6))})}
const R_=(a,b)=>a+Math.random()*(b-a);
function debris(b,dt){for(const d of b.deb){d.v.y-=22*dt;d.o.position.addScaledVector(d.v,dt);d.o.rotation.x+=d.w.x*dt;d.o.rotation.y+=d.w.y*dt;d.o.rotation.z+=d.w.z*dt}}
const bHead=(b,o=V())=>o.set(b.q.C.x,b.q.C.y-7+b.def.top*.52,b.q.C.z);

/* ── how it moves ── */
const _face=V();
function poseBoss(b,dt){
  const t=U.uT.value;if(b.st!=='open'&&b.st!=='strike'&&b.st!=='dead'&&b.st!=='rodeo'){_face.copy(b.gaze||P.pos).sub(b.q.C);b.aim=Math.atan2(-_face.x,-_face.z)}
  b.face+=wrap((b.aim-b.face)/DEG)*DEG*(1-Math.exp(-7*dt));b.g.rotation.y=b.face;b.hurtT=Math.max(0,b.hurtT-dt);b.mat.uniforms.uGlow.value=b.hurtT>0&&Math.sin(t*40)>0&&opt.flash>1?.7:b.hurtT*.5;
  b.recV=(b.recV||0)+(-b.rec*70-(b.recV||0)*7)*dt;b.rec+=b.recV*dt;b.g.rotation.x=b.rec*.32+(b.lean||0);b.g.rotation.z=damp(b.g.rotation.z,b.st==='rodeo'?-game.bal*.22:0,10,dt);b.roar=Math.max(0,(b.roar||0)-dt*.9);const mad=b.st==='dead'?1:0;
  b.open=damp(b.open,Math.max(b.roar>0?1:0,b.hurtT>0?.8:0,b.st==='open'?.35:0),14,dt);const bt=Math.abs(Math.sin(t*Math.PI/BT()/2));b.g.scale.set(1+bt*.012+b.roar*.05,1-bt*.02+b.roar*.08,1+bt*.012+b.roar*.05);if(mad&&!b.boom){b.g.position.x=b.q.C.x+Math.sin(t*90)*.6;b.g.scale.multiplyScalar(1+b.t*.5)}
  for(const h of b.hands){const goal=b.st==='open'?12+Math.sin(t*2+h.x)*1.4:h.goal??(9+Math.sin(t*2.6+h.x)*.9),k=h.goal!==null&&h.goal!==undefined&&h.goal<4?60:12;h.y=damp(h.y,goal,k,dt);h.g.position.y=h.y;h.g.position.x=h.x+(b.st==='open'?Math.sign(h.x)*3:0);h.g.rotation.z=Math.sin(t*2+h.x)*.1}
  if(b.st!=='dead'||!b.boom)b.def.pose(b,dt,t);
  for(const e of b.eyes){const hurt=b.hurtT>.2,o=hurt?(e===b.main?1.15:.12):b.roar>0?1.1:b.st==='open'?.85:.62,bl=Math.sin(t*.8+e.r)>.988;e.open=damp(e.open,bl?0:o,18,dt);e.up.rotation.x=e.open*1.1;e.dn.rotation.x=-e.open*.75;if(e!==b.main&&!e.back){e.ball.getWorldPosition(_bw);_bd.copy(P.pos).sub(_bw);const yaw=wrap((Math.atan2(-_bd.x,-_bd.z)-b.face-(b.flip||0))/DEG);e.ball.rotation.y=clamp(yaw,-38,38)*DEG;e.ball.rotation.x=clamp(_bd.y/Math.hypot(_bd.x,_bd.z),-.5,.4)}}
  debris(b,dt);stepShots(b,dt)}
