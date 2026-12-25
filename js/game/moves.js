'use strict';
/* What A and D do while the view is not being turned: roll round to the other side of the line, or keep balance on a rail.
   Also the obstacles that make you do it, and the hints that teach it. */
const skill={jump:0,flip:0},know=k=>{skill[k]++};
const learnt={jump:'jumped',flip:'rolled'};
/* the first time ever, the game stops and waits for the right button; after that a few reminders, then nothing */
function coach(left,k){
  if(!k){ui.hint(null);return}
  if(!store.get(learnt[k],0)&&!window.__fast&&left<.36&&left>.1&&(k==='flip'||P.y<.1))game.wait=k;
  ui.hint(skill[k]<3&&left<.95&&left>-.05&&(k==='flip'||P.y<=0)?k:null)}

/* one press of left (-1) or right (1) */
function act(dir){
  if(game.mode!=='play'||game.paused||game.fall)return;const B=curBoss(),q=pieces[game.j];if(!q)return;
  if(B&&B.press)return B.press(dir);
  if((game.J&&!game.J.locked)||game.fly||game.balOn||game.wait==='jump')return;                       // busy, or turning the view
  if(q.lip||q.kind==='grind'||(B&&!['intro','attack','reel'].includes(B.st)))return;                   // no underside to go to
  if(game.wait==='flip'){game.wait=null;store.set('rolled',1);ui.hint(null)}
  P.flip+=dir;P.sq=.2;sfx.flip(P.flip&1);punch(7);const pts=20*Math.max(1,Math.min(10,game.streak));game.score+=pts;ui.trick(P.flip&1?'ROLL UNDER +'+pts:'ROLL OVER +'+pts);burst(6,0,0,5,[K.o,K.c],.1,.35)}

/* runs: obstacles unfold ahead of you, always on the side where you will be */
function stepRun(q,dt){
  let next=null,last=null;
  for(const o of q.obs){const left=(o.s-P.s)/Math.max(6,P.spd);
    if(!o.on&&!o.done&&left<TUNE.popUp){o.on=1;o.grow=0;const sd=last?last.after:P.flip&1;o.after=o.type==='tall'&&!o.fake?1-sd:sd;o.phi=sd*Math.PI;o.m.visible=true;sfx.pop()}
    if(o.on&&!o.done)last=o;
    if(o.on&&o.m.visible&&(o.grow<1||!o.set)){o.grow=Math.min(1,o.grow+dt*5);o.set=o.grow>=1;const g=o.grow,e=1+2.2*(g-1)**3+1.2*(g-1)**2;basisP(o.s,0,o.phi,o.m.matrix).scale(_sc.set(1,Math.max(.01,e),1));o.m.matrixWorldNeedsUpdate=true}
    if(o.on&&!o.done&&left<=0){o.done=1;const same=Math.cos(P.phi-o.phi)>.3,hit=o.type==='low'?P.y<.45:same;
      if(o.fake){if(hit){ui.trick('ONLY A LIE');sfx.fake();burst(12,0,1,7,[K.b,K.bl],.16,.5)}o.m.visible=false}
      else if(hit){if(P.inv<=0){q.hurt=1;hurtPlayer()}o.m.visible=false;burst(20,0,1,9,[K.c,K.o],.18,.6)}
      else{know(o.type==='tall'?'flip':'jump');const pts=50*Math.max(1,Math.min(10,game.streak));game.score+=pts;ui.trick('CLEAR +'+pts);sfx.trick(q.n=(q.n||0)+1)}}
    if(!o.done&&!o.fake&&!next)next={left,k:o.type==='tall'?'flip':'jump',safe:o.type==='tall'&&o.on&&Math.cos(P.phi-o.phi)<.3}}
  q.near=next?next.left:9;if(next&&!next.safe&&q.w<3)showCue(next.left,next.k);else cue.visible=false;coach(next?next.left:9,next&&!next.safe?next.k:null)}
const _sc=V();

/* rails */
function stepGrind(q,dt){
  if(!game.balOn&&!q.ground&&P.s>=q.g0&&P.y<=0){startBalance();q.beat=0;ui.tell('KEEP IT LEVEL');sfx.land(.8);punch(8)}
  if(!game.balOn)return;
  if(Math.random()<.6)spark(sp_(P.s-.4,0,.1,P.phi),V(R_(-3,3),R_(2,8),R_(-3,3)).addScaledVector(P.f,-6),.16,.4,any([K.o,K.c]));
  if((q.beat+=dt)>=.5){q.beat-=.5;const pts=40*Math.max(1,Math.min(10,game.streak));game.score+=pts;ui.trick('GRIND +'+pts)}
  balance(dt,q.w,()=>{q.hurt=1;hurtPlayer()});
  if(P.s>=q.g1){q.ground=1;endBalance();if(!q.hurt){game.streak++;game.best=Math.max(game.best,game.streak);ui.streak();ui.call('SMOOTH','a');sfx.lock(game.streak)}}}
function endBalance(){game.balOn=false;ui.meter(null);ui.tell('');ui.hint(null)}
