// Mở game trong Chrome, rồi cho một con bot chơi từng thế giới tới khi hạ boss (không vẽ hình nên chạy nhanh).
// Dừng với lỗi nếu trang có lỗi JS, thiếu file, hoặc bot bị kẹt. Bot được hồi mạng, nên chỉnh game khó hơn không làm bước này hỏng.
//   node tests/play.mjs [thư mục, mặc định là .]
import {existsSync} from 'node:fs';
import {resolve} from 'node:path';
import {pathToFileURL} from 'node:url';
import puppeteer from 'puppeteer-core';

const chrome=[process.env.CHROME,'/usr/bin/google-chrome','C:/Program Files/Google/Chrome/Application/chrome.exe','/Applications/Google Chrome.app/Contents/MacOS/Google Chrome'].find(p=>p&&existsSync(p));
if(!chrome)throw new Error('Không tìm thấy Chrome, đặt đường dẫn vào biến CHROME');
const url=pathToFileURL(resolve(process.argv[2]||'.','index.html')).href;
const browser=await puppeteer.launch({executablePath:chrome,headless:true,args:['--use-angle=swiftshader','--enable-unsafe-swiftshader','--mute-audio',...(process.env.CI?['--no-sandbox']:[])]});

/* chạy trong trang */
function setup(){
  window.__fast=1;opt.snd=0;let mashed=-1,k=1;
  window.bot=now=>{
    const B=curBoss(),J=game.J,q=pieces[game.j],settled=Math.abs(P.flip*Math.PI-P.phi)<.3;inp.l=inp.r=0;
    if(J&&!J.locked){const d=wrap(game.yaw-J.psi);if(Math.abs(d)>J.tol*.5)inp[d>0?'l':'r']=1;return}
    if(game.balOn){const v=game.bal+game.bv*.18;if(v>.1)inp.l=1;else if(v<-.1)inp.r=1;return}
    if(B&&B.hold){const c=B.c;if(B.st==='combo'&&c.ph==='wait'&&c.t>.35)c.side?act(c.side):hop();else if(B.st==='clash'&&now-mashed>.13){mashed=now;act(k=-k)}return}
    if(B&&B.st==='attack'){const h=B.th.find(h=>!h.done),l=h?h.at-B.t:9;if(h&&h.type==='wall'){if(l<.4&&l>.05&&h.m&&settled&&Math.cos(P.phi-h.phi)>.3)act(1)}else if(l<.33&&l>.05&&P.y<=0)hop();return}
    if(q.kind==='run'){const o=q.obs.find(o=>!o.done);if(!o||!o.on||o.fake)return;const l=(o.s-P.s)/P.spd;if(o.type==='tall'){if(l<.45&&settled&&Math.cos(P.phi-o.phi)>.3)act(1)}else if(l<.33&&l>.05&&P.y<=0)hop()}};
}
function playWorld(w){
  play(w*STEP);let i=0;
  for(;i<60*240&&game.mode==='play'&&worldOf(game.j)===w;i++){bot(i/60);tick(1/60);if(P.lives<3)P.lives=4;if(!Number.isFinite(P.pos.x+camera.position.x+game.score))return{ok:false,why:'toạ độ bị hỏng (NaN) ở đoạn '+game.j}}
  const ok=game.bosses===1&&(w<4?game.mode==='play'&&worldOf(game.j)===w+1:game.win);return{ok,secs:Math.round(i/60),why:ok?'':'kẹt ở đoạn '+game.j+' '+(curBoss()?curBoss().st:'')+' '+game.mode};
}

let bad=0;
await Promise.all([0,1,2,3,4].map(async w=>{
  const page=await (await browser.createBrowserContext()).newPage(),errors=[];
  page.on('pageerror',e=>errors.push(e.stack||e.message));page.on('requestfailed',r=>errors.push('thiếu file '+r.url()));
  await page.evaluateOnNewDocument(()=>{window.requestAnimationFrame=()=>0}); // bot tự đếm thời gian
  let r;try{await page.goto(url,{waitUntil:'load',timeout:60000});await page.waitForFunction('window.READY',{timeout:60000,polling:200});await page.evaluate(setup);r=await page.evaluate(playWorld,w)}catch(e){r={ok:false,why:e.message}}
  const ok=r.ok&&!errors.length;if(!ok)bad++;console.log(`${ok?'ok ':'HỎNG'} world ${w+1}: ${r.ok?r.secs+' giây trong game':r.why}`);for(const e of errors.slice(0,3))console.log('     '+e);
}));
await browser.close();
process.exit(bad?1:0);
