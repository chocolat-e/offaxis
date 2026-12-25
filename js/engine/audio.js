'use strict';
/* All sound is synthesised: a driving electro loop, a heavier one for bosses, and a tone that rises as things line up */
const A={ctx:null};
function audio(){
  if(A.ctx){A.ctx.resume();return}const X=window.AudioContext||window.webkitAudioContext;if(!X)return;
  const c=A.ctx=new X();A.out=c.createGain();A.out.gain.value=opt.snd?.75:0;const cp=c.createDynamicsCompressor();cp.threshold.value=-14;A.out.connect(cp).connect(c.destination);
  A.mus=c.createBiquadFilter();A.mus.type='lowpass';A.mus.frequency.value=700;const mg=c.createGain();mg.gain.value=.5;A.mus.connect(mg).connect(A.out);
  A.echo=c.createDelay(1);A.echo.delayTime.value=60/TUNE.bpm*.75;const fb=c.createGain();fb.gain.value=.34;A.echo.connect(fb).connect(A.echo);A.echo.connect(A.mus);
  const b=A.nb=c.createBuffer(1,c.sampleRate,c.sampleRate),d=b.getChannelData(0);for(let i=0;i<d.length;i++)d[i]=Math.random()*2-1;
  const s=c.createBufferSource();s.buffer=b;s.loop=true;const f=c.createBiquadFilter();f.type='bandpass';f.frequency.value=420;f.Q.value=.7;const g=c.createGain();g.gain.value=0;s.connect(f).connect(g).connect(A.out);s.start();A.roll={g:g.gain,f:f.frequency};
  const o=c.createOscillator(),o2=c.createOscillator(),og=c.createGain();o.type='triangle';o2.type='sine';og.gain.value=0;o.connect(og);o2.connect(og);og.connect(A.out);o.start();o2.start();A.tone={f:o.frequency,f2:o2.frequency,g:og.gain};
  A.step=0;A.t0=A.next=c.currentTime+.08}
const beatClock=()=>A.ctx&&A.ctx.state==='running'?Math.max(0,A.ctx.currentTime-A.t0):cam.clock;
function tone(type,a,b,dur,vol,at=0,bus){const c=A.ctx;if(!c)return;const t=at||c.currentTime,o=c.createOscillator(),g=c.createGain();o.type=type;o.frequency.setValueAtTime(a,t);o.frequency.exponentialRampToValueAtTime(Math.max(20,b),t+dur);g.gain.setValueAtTime(vol,t);g.gain.exponentialRampToValueAtTime(.0008,t+dur);o.connect(g).connect(bus||A.out);o.start(t);o.stop(t+dur+.02);return g}
function noise(type,a,b,dur,vol,at=0,bus,q=1){const c=A.ctx;if(!c)return;const t=at||c.currentTime,s=c.createBufferSource(),f=c.createBiquadFilter(),g=c.createGain();s.buffer=A.nb;s.loop=true;f.type=type;f.Q.value=q;f.frequency.setValueAtTime(a,t);f.frequency.exponentialRampToValueAtTime(b,t+dur);g.gain.setValueAtTime(vol,t);g.gain.exponentialRampToValueAtTime(.0008,t+dur);s.connect(f).connect(g).connect(bus||A.out);s.start(t,Math.random()*.4);s.stop(t+dur+.02)}
const T0=(d=0)=>A.ctx?A.ctx.currentTime+d:0,MIN=[0,3,5,7,10,12,15,17,19,22,24],nt=(b,s)=>b*2**(s/12);
const chord=(b,l,v=.2,gap=.045,dur=.35,ty='triangle')=>l.forEach((s,i)=>tone(ty,nt(b,s),nt(b,s),dur,v,T0(i*gap)));
const sfx={
  jump(){noise('bandpass',1100,380,.08,.7);tone('square',170,70,.07,.25)},whoosh(){noise('bandpass',500,2800,.55,.5,0,0,1.4)},cut(){noise('highpass',3800,5200,.022,.2)},
  trick(n){const f=nt(440,MIN[n%11]);tone('triangle',f*1.03,f,.3,.2);tone('square',f*2,f*2,.07,.05)},
  land(p){tone('sine',150,48,.14,.6*p);noise('bandpass',1900,500,.09,.5*p)},
  flat(){noise('bandpass',5200,300,.45,.4,0,0,2);tone('sine',900,180,.45,.2)},
  lock(n){noise('highpass',5200,2600,.05,.9);tone('square',1500,1500,.04,.25);tone('sine',140,44,.35,.9,T0(.06));chord(nt(330,MIN[n%6]),[0,7,12,19],.2,.04)},
  fake(){tone('sawtooth',220,110,.35,.35);tone('sawtooth',233,116,.35,.3)},
  hit(){noise('lowpass',3600,140,.5,.9);tone('sawtooth',190,42,.4,.4)},fall(){tone('sine',800,90,.8,.35)},
  zone(){chord(392,[0,7,12,15,24],.2,.06,.5);noise('highpass',900,7000,.7,.25)},
  roar(){tone('sawtooth',95,38,1.1,.55);tone('sawtooth',101,34,1.1,.5);tone('square',52,30,1,.4);noise('bandpass',900,180,1,.8,0,0,.8)},
  flip(d){noise('bandpass',d?2600:700,d?600:2600,.22,.55,0,0,1.6);tone('triangle',d?620:300,d?280:640,.2,.25)},pop(){tone('triangle',520,780,.07,.16)},
  chip(n){noise('highpass',3000,1200,.07,.6);tone('square',nt(196,MIN[n%11]),nt(98,MIN[n%11]),.12,.25);tone('sine',170,50,.14,.6)},
  back(){tone('square',300,1200,.16,.25);noise('bandpass',900,4200,.16,.8)},combo(n){noise('lowpass',5200,200,.24,.9);tone('sine',190,38,.26,.9);chord(nt(330,MIN[n%11]),[0,7,12],.2,.02,.22,'square')},
  mash(g){const f=nt(110,g*24);tone('sawtooth',f,f*1.2,.1,.3);noise('bandpass',700+g*2500,500,.08,.6)},
  slam(){tone('sine',120,28,.5,1);noise('lowpass',1500,90,.35,.9)},beam(d){tone('sawtooth',240,960,d,.13);tone('sawtooth',243,980,d,.13)},roll(){noise('lowpass',300,900,1,.5);tone('square',70,130,1,.12)},
  strike(){noise('lowpass',6000,100,.7,1);tone('sine',200,26,.7,1);tone('square',880,110,.18,.35);chord(196,[0,7,12],.25,0,.6,'sawtooth')},
  boom(){for(let i=0;i<4;i++){noise('lowpass',4000,60,1.1,.8,T0(i*.16));tone('sine',150-i*20,24,.9,.8,T0(i*.16))}chord(261,[0,7,12,16,19,24],.2,.09,.9)}
};
/* 16 steps to the bar */
const KEY=[55,49,58.3,51.9,46.2],ROOTS=[0,0,3,-2],LEAD=[[0,,,2,,4,,,5,,4,,2,,,],[4,,5,,7,,,5,,4,,,2,,4,],[7,,,5,,7,,9,,,7,,5,,4,],[2,,4,,,2,,0,,,,,2,,,]],BL=[0,0,12,0,0,12,0,10,0,0,12,0,3,0,12,7],BB=[0,0,0,1,0,0,1,0,0,0,0,1,0,6,0,5];
function music(){
  const c=A.ctx;if(!c||c.state!=='running')return;const ST=60/TUNE.bpm/4;if(A.next<c.currentTime-.4){const k=Math.ceil((c.currentTime-A.next)/ST);A.next+=k*ST;A.step+=k}
  while(A.next<c.currentTime+.13){const i=A.step++,q=i%16,t=A.next,w=worldOf(game.j)%5,bar=(i>>4)%4,B=curBoss(),bs=B&&B.st!=='idle'&&B.st!=='dead',rt=KEY[w]*2**((bs?0:ROOTS[bar])/12),m=A.mus,flat=cam.w>.5&&!bs,hot=game.streak>=3;A.next+=ST;
    if(q%4===0&&!(flat&&q%8===4))tone('sine',180,42,.18,1,t,m);if(bs&&(q===10||q===14))tone('sine',160,40,.12,.7,t,m);
    if(q===4||q===12){noise('highpass',1700,1200,.13,.5,t,m);noise('bandpass',1200,900,.1,.45,t+.012,m)}noise('highpass',9000,9500,q%4===2?.09:.02,q%4===2?.3:bs?.2:.11,t,m);
    const n=bs?BB[q]:BL[q],f=rt*2**(n/12);if(!flat||q%2===0){tone('sawtooth',f*(q%4===3?1.5:1),f,.12,bs?.42:.3,t,m);tone('square',f*2.01,f*2,.08,bs?.2:.1,t,m)}
    if(bs){if(q%8===0||q===6)for(const s of[0,6,12])tone('sawtooth',rt*4*2**(s/12),rt*4*2**(s/12)*.98,.16,.05,t,m)}else if(q===0||q===3||q===6||q===10)for(const s of[0,7,10,15])tone('sawtooth',rt*4*2**(s/12),rt*4*2**(s/12),.13,.035,t,m);
    const l=LEAD[bar][q];if(l!==undefined&&!flat&&!bs&&(hot||bar%2===0)){const g=rt*8*2**(MIN[l]/12);tone('square',g,g,.12,.06,t,m);const e=tone('triangle',g,g,.3,.12,t,m);if(e)e.connect(A.echo)}}
}
function mix(){if(!A.ctx)return;const t=A.ctx.currentTime,g=(p,v)=>p.setTargetAtTime(v,t,.05),pl=game.mode==='play'&&!game.paused,J=game.J,al=pl&&J&&!J.locked?1-clamp(Math.abs(wrap(game.yaw-J.psi))/90,0,1):0;
  g(A.roll.g,pl&&P.st==='ground'&&P.y<=0&&!game.fly?.2*(1-cam.w*.7):0);g(A.roll.f,game.balOn?1900:260+P.spd*12);g(A.tone.g,al>0&&game.held?.05+al*.05:0);g(A.tone.f,220+al*al*660);g(A.tone.f2,330+al*al*990);
  g(A.mus.frequency,game.mode!=='play'||game.paused?600:fx.ts<.5?800:cam.w>.5?1500+al*3500:clamp(6000+game.streak*900,6000,16000))}
