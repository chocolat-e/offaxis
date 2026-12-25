'use strict';
/* words, input, screens and the main loop */
const E={};for(const id of['hud','title','pause','end','score','streak','lives','fov','lens','call','trk','tell','hint','hk','ht','tbar','tfill','boss','bname','bhp','meter','ma','mi','md','card','cn','cl','world','wn','wr','thint','rank','stats','best'])E[id]=$(id);
let input=matchMedia('(pointer:coarse)').matches?'touch':'key',keysAre='AD'; // the hints name the keys you actually use
const keyL=()=>input==='key'&&keysAre==='AD'?'A':'◀',keyR=()=>input==='key'&&keysAre==='AD'?'D':'▶';
const WORLDS=[['ONE LINE','IF IT LINES UP, IT CONNECTS.'],['BLIND SPOT','IF YOU CAN’T SEE IT, IT ISN’T THERE.'],['FREE FALL','IF IT LOOKS BELOW YOU, IT IS.'],['LIARS','ONLY THE RED EDGES ARE REAL.'],['THE LENS','IF IT LOOKS THE RIGHT SIZE, IT IS.']];
const EYE_SVG='<svg viewBox="0 0 40 24" aria-hidden="true"><path d="M2 12C9 1 31 1 38 12 31 23 9 23 2 12z"/><circle cx="20" cy="12" r="7"/></svg>';
const pop=(el,html,cls='')=>{el.innerHTML='';const s=document.createElement('span');s.textContent=html;s.className=cls;el.append(s)};
let hintNow=null,worldT=0;
const ui={
  call(t,k='a'){if(game.mode==='play')pop(E.call,t,k)},trick(t){if(game.mode==='play')pop(E.trk,t)},
  tell(t){E.tell.textContent=t;E.tell.hidden=!t},
  streak(){const m=Math.min(10,game.streak);E.streak.textContent=m>1?'x'+m:'';if(m>1)E.streak.animate?.([{transform:'scale(1.7) rotate(-8deg)'},{transform:'none'}],{duration:200,easing:'ease-out'})},
  lives(){const n=Math.max(TUNE.lives,P.lives);E.lives.innerHTML=Array.from({length:n},(_,i)=>`<i class="${i<P.lives?'':'x'}">${EYE_SVG}</i>`).join('');E.lives.setAttribute('aria-label',P.lives+' lives')},
  hint(k){if(k===hintNow)return;hintNow=k;E.hint.hidden=!k;if(!k)return;const t=input==='touch';E.hint.className=k;
    if(k==='flip'){E.hk.textContent=t?'SWIPE':keyL()+'  '+keyR();E.ht.textContent='ROLL!'}else if(k==='cl'||k==='cr'||k==='cu'){E.hk.textContent=k==='cl'?keyL():k==='cr'?keyR():t?'▲':input==='pad'?'A':'SPACE';E.ht.textContent=''}
    else if(k==='l'||k==='r'){E.hk.textContent=k==='l'?keyL():keyR();E.ht.textContent=t?'DRAG':'HOLD'}else if(k==='go'){E.hk.textContent='';E.ht.textContent='LET GO!'}else if(k==='jump'){E.hk.textContent=t?'TAP':input==='pad'?'A':'SPACE';E.ht.textContent='JUMP!'}},
  bars(on){document.body.classList.toggle('bars',on)},
  card(d){E.cn.textContent=d.name;E.cl.textContent=d.line;E.card.hidden=false;E.card.style.animation='none';void E.card.offsetWidth;E.card.style.animation='';clearTimeout(ui.ct);ui.ct=setTimeout(()=>E.card.hidden=true,2900)},
  uncard(){if(!E.card.hidden&&!ui.cardOut){E.card.hidden=true}},
  hp(b){E.boss.hidden=!b||b.hp<=0;if(b){E.bname.textContent=b.def.name;if(E.bhp.children.length!==b.max)E.bhp.innerHTML='<i></i>'.repeat(b.max);[...E.bhp.children].forEach((e,i)=>e.style.setProperty('--f',clamp(b.hp-i,0,1)))}},
  /* bal: how far the view has tipped, -1 to 1. mash: how far you have pushed, 0 to 1 */
  meter(kind,v=0,k=0){E.meter.hidden=!kind;if(!kind)return;if(E.meter.className!==kind)E.meter.className=kind;E.ma.textContent=keyL();E.md.textContent=keyR();if(kind==='bal'){E.mi.style.width='';E.mi.style.left=50+clamp(v,-1,1)*47+'%';E.ma.classList.toggle('on',v>.25);E.md.classList.toggle('on',v<-.25)}else{E.mi.style.left='';E.mi.style.width=clamp(v,0,1)*100+'%';E.ma.classList.toggle('on',k!==-1);E.md.classList.toggle('on',k===-1)}},
  world(w){const q=WORLDS[w%5];E.wn.textContent=q[0];E.wr.textContent=q[1];E.world.hidden=false;E.world.style.animation='none';void E.world.offsetWidth;E.world.style.animation='';worldT=3.4},
  titleHint(df,tol){const k=Math.abs(df)<tol&&game.held?'LET GO!':input==='touch'?'DRAG SIDEWAYS UNTIL YOU CAN READ IT':'HOLD  '+keyL()+'  OR  '+keyR()+'  UNTIL YOU CAN READ IT';if(E.thint.textContent!==k){E.thint.textContent=k;E.thint.className=k==='LET GO!'?'go':''}}
};
let hudN=0,shown=0;
function hud(rdt){
  if(game.mode!=='play')return;shown=Math.abs(game.score-shown)<4?game.score:damp(shown,game.score,14,rdt);if(hudN++%3===0){E.score.textContent=fmt(shown);E.fov.textContent=cam.fov.toFixed(cam.fov<10?1:0)+'°';E.lens.style.transform=`scaleX(${clamp(Math.log(cam.fov/1.2)/Math.log(110),.01,1)})`}
  const J=game.J,on=J&&!J.locked&&!J.gentle;E.tbar.hidden=!on;if(on){E.tfill.style.transform=`scaleX(${J.left??1})`;E.tbar.className=(J.left??1)<.3?'low':''}
  if(game.wait)ui.hint(game.wait);if(worldT>0&&(worldT-=rdt)<=0)E.world.hidden=true}

/* ── flow ── */
function show(m){game.mode=m;E.title.hidden=m!=='title';E.hud.hidden=m!=='play';E.end.hidden=E.pause.hidden=true;game.paused=false;document.body.dataset.mode=m;document.body.classList.remove('bars')}
function play(j=0,seamless){
  audio();const keep=game.endless;if(!seamless){reset(j);cam.w=cam.wt=0;cam.J=null}game.endless=j>=5*STEP&&keep;show('play');E.call.innerHTML=E.trk.innerHTML='';E.card.hidden=E.world.hidden=true;E.boss.hidden=true;shown=0;hintNow=0;ui.hint(null);ui.tell('');ui.lives();ui.streak();if(!seamless)flog.length=0;
  if(logo&&!seamless)logo.visible=false;pieces[game.j].g.visible=true;cam.wt=0;flash('zone');punch(24);sfx.zone();document.body.classList.remove('bars');if(isArena(j)){const b=curBoss();ui.bars(true);ui.card(b.def);ui.hp(b)}else ui.world(worldOf(j));shotNow(isArena(j)?'intro1':'face',true);canvas.focus({preventScroll:true})}
function toTitle(){game.endless=false;reset(0);show('title');for(const q of pieces)if(q&&q.g)q.g.visible=false;if(!logo)buildLogo();logo.visible=true;P.spd=0;cam.w=cam.wt=1;startJoint(titleJoint());cam.wt=cam.w=1;$('go').focus({preventScroll:true})}
function pause(on){if(game.mode!=='play')return;game.paused=on;inp.l=inp.r=0;E.pause.hidden=!on;if(on)$('res').focus();else canvas.focus()}
function showEnd(){
  const old=store.get('best',0),nb=game.score>old;if(nb)store.set('best',game.score);const w=worldOf(game.j)%5,arena=isArena(game.j);
  E.rank.textContent=game.win?'YOU BROKE THE CAMERA':arena?BOSS[w].name+' WINS':'OUT OF LINE';E.best.textContent=nb&&game.score?'NEW BEST':'BEST '+fmt(Math.max(old,game.score));
  E.stats.innerHTML=[['Score',fmt(game.score)],['Joints made',game.joints],['Perfect',game.perfect],['Longest streak',game.best],['Bosses beaten',game.bosses],['Time',(game.t/60|0)+':'+String(game.t%60|0).padStart(2,'0')]].map(q=>`<tr><td>${q[0]}</td><td>${q[1]}</td></tr>`).join('');
  const c=$('cont');c.hidden=!game.win&&game.j===0;c.textContent=game.win?'Keep going':arena?'Rematch':'Continue from '+WORLDS[w][0];E.hud.hidden=true;show('over');E.end.hidden=false;(c.hidden?$('retry'):c).focus();if(game.win)sfx.zone()}
$('go').onclick=()=>{audio();play(0)};$('retry').onclick=$('again').onclick=()=>play(0);$('quit').onclick=$('home').onclick=toTitle;$('res').onclick=()=>pause(false);$('pbtn').onclick=e=>{e.stopPropagation();pause(true)};
$('cont').onclick=()=>{if(game.win){const s={score:game.score,streak:game.streak,best:game.best,joints:game.joints,perfect:game.perfect,bosses:game.bosses,t:game.t};game.endless=true;play(5*STEP);Object.assign(game,s,{endless:true})}else play(isArena(game.j)?game.j:worldOf(game.j)*STEP)};
const OPTS=[['flash','Flash',['Off','Soft','Full']],['cam','Camera',['Calm','Wild']],['snd','Sound',['Off','On']]];
function options(){document.querySelectorAll('[data-opts]').forEach(d=>{const f=[...d.children].indexOf(document.activeElement);d.innerHTML='';for(const[k,n,v]of OPTS){const b=document.createElement('button');b.innerHTML=`${n}: <b>${v[opt[k]]}</b>`;b.onclick=()=>{opt[k]=(opt[k]+v.length-1)%v.length;setOpt()};d.append(b)}if(f>=0)d.children[f]?.focus()})}
function setOpt(){store.set('opt',opt);if(A.out)A.out.gain.value=opt.snd?.75:0;options()}

/* keyboard */
addEventListener('keydown',e=>{
  const c=e.code,ui_=e.target.closest?.('button');if(/^(Arrow|Space)/.test(c)&&(game.mode!=='over')&&!game.paused&&!(ui_&&c==='Space'))e.preventDefault();if(e.repeat)return;
  if(c==='Escape'||c==='KeyP'){pause(!game.paused);return}if(game.paused||game.mode==='over')return;
  if(/^Arrow(Left|Right)$/.test(c))keysAre='arrows';else if(c==='KeyA'||c==='KeyD')keysAre='AD';
  if(c==='ArrowLeft'||c==='KeyA'){inp.l=1;input='key';audio();act(-1)}else if(c==='ArrowRight'||c==='KeyD'){inp.r=1;input='key';audio();act(1)}
  if(game.mode!=='play')return;if(c==='Space'||c==='ArrowUp'||c==='KeyW'||c==='Enter')hop();else if(c==='KeyR')play(0);else if(c==='KeyM'){opt.snd^=1;setOpt()}});
addEventListener('keyup',e=>{const c=e.code;if(c==='ArrowLeft'||c==='KeyA')inp.l=0;else if(c==='ArrowRight'||c==='KeyD')inp.r=0});
addEventListener('blur',()=>{inp.l=inp.r=0;inp.drag=false;pause(true)});document.addEventListener('visibilitychange',()=>{if(document.hidden)pause(true)});
/* mouse and touch: drag sideways to turn, tap to jump */
let ptr=null;
canvas.addEventListener('pointerdown',e=>{if(e.pointerType!=='mouse')input='touch';if(game.mode==='over'||game.paused)return;audio();if(ptr){hop();return}ptr={id:e.pointerId,x:e.clientX,x0:e.clientX,y0:e.clientY,t:performance.now(),mv:0,turn:!!(game.J&&!game.J.locked)};if(game.balOn)game.dragLean=e.clientX<innerWidth/2?-1:1;try{canvas.setPointerCapture(e.pointerId)}catch(_){}});
canvas.addEventListener('pointermove',e=>{if(!ptr||e.pointerId!==ptr.id)return;const dx=e.clientX-ptr.x;ptr.x=e.clientX;ptr.mv=Math.max(ptr.mv,Math.hypot(e.clientX-ptr.x0,e.clientY-ptr.y0));if(game.balOn){game.dragLean=e.clientX<innerWidth/2?-1:1;return}if(!ptr.turn&&!ptr.sw&&Math.abs(e.clientX-ptr.x0)>34){ptr.sw=1;act(e.clientX>ptr.x0?1:-1)}if(ptr.mv>9){inp.drag=true;game.drag+=dx*clamp(210/innerWidth,.16,.42);game.dragLean=clamp((e.clientX-ptr.x0)/160,-1,1)}});
const lift=e=>{if(!ptr||e.pointerId!==ptr.id)return;const tap=ptr.mv<=9&&performance.now()-ptr.t<400;ptr=null;inp.drag=false;game.dragLean=0;if(tap&&e.type==='pointerup'){const B=curBoss(),f=e.clientX/innerWidth;if(B&&B.st==='combo'&&B.press)B.press(f<.38?-1:f>.62?1:0);else hop()}};canvas.addEventListener('pointerup',lift);canvas.addEventListener('pointercancel',lift);
/* gamepad */
const gp={a:0,s:0,x:0};
function pads(){const g=[...(navigator.getGamepads?.()||[])].find(Boolean);if(!g){inp.g=0;return}const b=i=>g.buttons[i]?.pressed?1:0,x=b(14)?-1:b(15)?1:Math.abs(g.axes[0])>.25?g.axes[0]:0,a=b(0)||b(1),s=b(9);inp.g=x;if(x||a)input='pad';const sx=Math.abs(x)>.5?Math.sign(x):0;if(sx&&sx!==gp.x)act(sx);gp.x=sx;if(s&&!gp.s)game.mode==='play'?pause(!game.paused):play(0);if(a&&!gp.a){if(game.mode==='play'&&!game.paused)hop();else if(game.mode!=='play')document.activeElement?.click?.()}gp.a=a;gp.s=s}

/* ── loop ── */
let last=0,slowF=.016,frames_=0;
function tick(rdt){
  pads();if(game.paused)return;U.uT.value+=rdt;const B=game.mode!=='title'?curBoss():null,J=game.J;
  if(game.mode!=='over'){if(!(fx.stop>0))updateJoint(rdt)}else{game.over-=rdt;if(game.over<=0&&E.end.hidden)showEnd()}
  const li=clamp(inp.r-inp.l+inp.g+(game.dragLean||0),-1,1)*(cam.w<.5?1:0);game.lean=damp(game.lean,li,6,rdt);P.vx=game.lean*14;
  let ts=1;if(game.mode==='title')ts=1;else if(game.mode==='over')ts=.25;else if(game.wait)ts=.02;else if(B&&B.st==='dead')ts=B.boom?.8:.35;else if(game.fly&&!game.fly.out&&game.fly.t/game.fly.dur>.8)ts=.4;else if(J&&J===game.J&&!J.locked&&!J.gentle&&(J.act-P.s)/Math.max(1,P.spd)<.9)ts=.38;
  fx.ts=game.wait?ts:damp(fx.ts,ts,18,rdt);let dt=rdt*fx.ts;if(fx.stop>0){fx.stop-=rdt;dt=0}
  if(dt>0&&game.mode==='play'){const n=Math.ceil(dt/.012);for(let i=0;i<n&&game.mode==='play';i++)step(dt/n)}else if(game.mode==='title')posNow();
  direct(rdt);const d=Math.max(dt,1e-4);poseSkater(d);
  const q=pieces[game.j];if(q&&q.boss){poseBoss(q.boss,dt);crowd(q,dt,P.pos)}else{const n=pieces[game.j+1];if(n&&n.boss&&n.g.visible){n.boss.gaze=null;poseBoss(n.boss,dt);crowd(n,dt,P.pos)}}
  moveCam(d,rdt);if(logo&&logo.visible){for(const o of logo.children)if(o.w)o.rotation.y+=o.w*rdt;if(game.mode==='play'&&cam.w<.35)logo.visible=false}
  drawSparks(dt,rdt);effects(rdt);hud(rdt);mix()}
function frame_(now){requestAnimationFrame(frame_);const raw=(now-last)/1000;last=now;tick(clamp(raw,.001,.05));music();draw();if(++frames_>90&&!game.paused&&raw<.2){slowF=lerp(slowF,raw,.03);if(slowF>.0235&&resQ>.7){resQ=Math.max(.7,resQ*.82);slowF=.016;frames_=0;resize()}}}
async function boot(){
  options();try{await Promise.race([document.fonts.load('900 60px Unbounded'),new Promise(r=>setTimeout(r,2000))])}catch(e){}
  resize();toTitle();
  // draw everything once while the loading screen is up, so the graphics card has compiled it before play
  const hid=[];scene.traverse(o=>{if(!o.visible){hid.push(o);o.visible=true}});tick(1/60);draw();for(const o of hid)o.visible=false;for(let i=0;i<20;i++)tick(1/60);$('load').remove();last=performance.now();requestAnimationFrame(frame_);window.READY=true}
boot();
