'use strict';
/* OFF AXIS core: tuning numbers, helpers, settings */
const T=window.THREE; T.ColorManagement.enabled=false;
const TUNE={
  // one value per world; the last one also drives the endless part
  speed:[10.5,12,13.5,15,17],     // skating speed, units/second
  align:[5.2,4.4,3.9,3.3,2.7],    // seconds you get to line things up
  tol:[13,11,10,9,8],             // how close is close enough, degrees
  passLock:[6,4,0,0,0],           // locks even while still turning, if this close (0 = you must let go)
  rod:[1,1,.7,.35,0],             // strength of the dashed helper line
  links:6,                        // sections per world, then its boss
  runCount:[4,6,7,8,9],           // obstacles in a run
  runGap:[1.5,1.25,1.1,1,.9],     // seconds between two obstacles
  popUp:1.5,                      // seconds of warning: obstacles unfold this long before you reach them
  grindTime:[5,5.5,6,6.5,7],      // seconds on a rail
  comboBeats:[3.6,3,2.6,2.3,2],   // beats you get to answer each prompt while beating up a boss
  mash:.085,                      // how far one press pushes in a shoving match
  push:[.12,.15,.18,.21,.24],     // how hard the boss pushes back, per second
  dmg:{counter:.06,ball:.16,strike:.6,hit:.05,combo:.2,ride:.05}, // damage, in blocks of the boss's health bar
  bossAlign:[6,5.6,5.2,5.4,5.2],  // seconds to line up an opening on a boss
  arena:30, waveBeats:2.5,        // arena radius; how many beats an attack takes to reach you
  spinMin:55, spinMax:185,        // turning speed: starts slow for fine control, then ramps up
  deepAfter:1.15,                 // seconds of wide-angle ride after crossing a joint
  flat:.45, burst:.3,             // seconds to flatten the lens, and to burst open again
  fovFlat:1.3, lives:4, bpm:132, cutBeats:2,
  hop:8.6, gravity:25,
  fovSpring:120, fovDamp:9,
  flashPerSecond:3                // hard cap on full-screen flashes in any one second
};
const $=id=>document.getElementById(id);
const V=(x=0,y=0,z=0)=>new T.Vector3(x,y,z),PI2=Math.PI*2,DEG=Math.PI/180;
const clamp=(v,a,b)=>v<a?a:v>b?b:v,lerp=(a,b,t)=>a+(b-a)*t,sm=t=>{t=clamp(t,0,1);return t*t*(3-2*t)};
const damp=(a,b,k,dt)=>lerp(b,a,Math.exp(-k*dt)),ease=t=>t<.5?4*t*t*t:1-Math.pow(-2*t+2,3)/2,wrap=a=>{a=(a+180)%360;return(a<0?a+360:a)-180};
let seed=1;const rnd=()=>{seed=seed+0x6D2B79F5|0;let t=Math.imul(seed^seed>>>15,1|seed);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296};
const R=(a,b)=>a+rnd()*(b-a),pick=a=>a[rnd()*a.length|0],any=a=>a[Math.random()*a.length|0],sgn=()=>rnd()<.5?-1:1;
const calm=matchMedia('(prefers-reduced-motion: reduce)').matches;
const opt={flash:calm?1:2,cam:calm?0:1,snd:1};
const store={get(k,d){try{return JSON.parse(localStorage.getItem('offaxis.'+k))??d}catch(e){return d}},set(k,v){try{localStorage.setItem('offaxis.'+k,JSON.stringify(v))}catch(e){}}};
Object.assign(opt,store.get('opt',{}));
const fmt=n=>Math.round(n).toLocaleString('en-US');
