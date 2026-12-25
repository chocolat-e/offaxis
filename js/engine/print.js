'use strict';
/* The risograph look. Surfaces have no RGB colour: each says how much of three inks it takes (R = ink A, G = ink B, B = ink C).
   The last pass prints those inks on paper, slightly out of register, with grain. Dark palettes print light on dark paper. */
const hex=h=>new T.Color(parseInt(h.slice(1,3),16)/255,parseInt(h.slice(3,5),16)/255,parseInt(h.slice(5,7),16)/255);
const PAL=[
  {paper:'#fff2dc',a:'#ffc21f',b:'#2343b5',c:'#ff4a2d',mul:1,top:[0,.5,0],bot:[.1,.02,0],low:[.5,0,0],sun:[1,0,0],sh:[.06,.5]},
  {paper:'#150b38',a:'#ff4a9e',b:'#4148de',c:'#2bf2c0',mul:0,top:[0,.14,0],bot:[.5,.4,0],low:[0,.34,0],sun:[1,0,1],sh:[0,.5]},
  {paper:'#ffeede',a:'#ff8d63',b:'#4c2391',c:'#00a096',mul:1,top:[.9,.3,0],bot:[.2,0,0],low:[.62,0,0],sun:[0,0,0],sh:[.12,.46]},
  {paper:'#f3f1ea',a:'#c3c5cf',b:'#16161d',c:'#ff2b1d',mul:1,top:[.9,.45,0],bot:[.3,.03,0],low:[.8,.06,0],sun:[0,0,1],sh:[.2,.42]},
  {paper:'#071a2c',a:'#ffb51f',b:'#1690b8',c:'#ff4338',mul:0,top:[0,.1,0],bot:[.42,.42,0],low:[0,.38,0],sun:[1,0,0],sh:[0,.5]}
].map(p=>({...p,css:p,paper:hex(p.paper),a:hex(p.a),b:hex(p.b),c:hex(p.c),v:{top:V(...p.top),bot:V(...p.bot),low:V(...p.low),sun:V(...p.sun)}}));
const U={uT:{value:0},uMul:{value:1},uTop:{value:V()},uBot:{value:V()},uLow:{value:V()},uSunK:{value:V()},uShd:{value:new T.Vector2()},uFocus:{value:V()},uFogN:{value:46},uFogF:{value:210},uSun:{value:V(.5,.74,.42).normalize()},uSunD:{value:V(.3,.32,-.9).normalize()}};
let palNow=0;
function setPal(i){const p=PAL[palNow=i%PAL.length];U.uTop.value.copy(p.v.top);U.uBot.value.copy(p.v.bot);U.uLow.value.copy(p.v.low);U.uSunK.value.copy(p.v.sun);U.uShd.value.set(...p.sh);U.uMul.value=p.mul;
  PU.uPaper.value.copy(p.paper);PU.uA.value.copy(p.a);PU.uB.value.copy(p.b);PU.uC.value.copy(p.c);
  const r=document.documentElement.style,dk=!p.mul;r.setProperty('--paper',dk?'#fff0f6':p.css.paper.length?'#'+p.paper.getHexString():'');r.setProperty('--ink','#'+(dk?p.paper:p.b).getHexString());r.setProperty('--a','#'+p.a.getHexString());r.setProperty('--c','#'+p.c.getHexString())}
const HASH=`float h21(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
float vn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h21(i),h21(i+vec2(1,0)),f.x),mix(h21(i+vec2(0,1)),h21(i+vec2(1,1)),f.x),f.y);}`;
const SKYF=`vec3 skyInk(vec3 D){float h=D.y;return h>0.?mix(uBot,uTop,smoothstep(0.,.62,h)):mix(uBot,uLow,smoothstep(0.,.5,-h));}`;
const worldV=`attribute vec4 cov;varying vec3 vN,vW;varying vec4 vC;
void main(){vec4 p=vec4(position,1.);vec3 n=normal;
#ifdef USE_INSTANCING
 p=instanceMatrix*p;n=mat3(instanceMatrix)*n;
#endif
 vC=cov;vec4 w=modelMatrix*p;vW=w.xyz;vN=mat3(modelMatrix)*n;gl_Position=projectionMatrix*viewMatrix*w;}`;
const worldF=`uniform vec3 uSun,uFocus,uTop,uBot,uLow;uniform vec2 uShd;uniform float uMul,uFogN,uFogF,uGlow;varying vec3 vN,vW;varying vec4 vC;${SKYF}
void main(){vec3 N=normalize(vN);if(!gl_FrontFacing)N=-N;vec3 c=vC.rgb;float em=max(vC.a,uGlow);
#ifdef PLAYER
 em=max(em,.45*(1.-uMul));
#endif
 float l=dot(N,uSun),s=(1.-smoothstep(-.12,.3,l))*(1.-em);
 vec3 day=vec3(c.r+s*uShd.x,c.g+s*uShd.y*(1.-c.g*.5),c.b);
 float k=1.-s*.62,lum=1.-clamp(c.g*1.05+c.r*.2+c.b*.35,0.,1.);
 vec3 night=vec3(c.r*(1.-.8*c.g)*mix(.74*k,1.,em)+em*lum*.9,(1.-c.g)*.66*k*(1.-em),c.b*mix(.78*k,1.,em)+em*lum*.9);
 vec3 o=mix(night,day,uMul);
#ifndef PLAYER
 float f=smoothstep(uFogN,uFogF,length(vW-uFocus))*(1.-em*.3);o=mix(o,skyInk(normalize(vW-cameraPosition)),f);
#endif
 gl_FragColor=vec4(clamp(o,0.,1.),MASK);}`;
const inkMat=(player,extra={})=>new T.ShaderMaterial({uniforms:{...U,uGlow:{value:0},...extra},vertexShader:worldV,fragmentShader:worldF,side:T.DoubleSide,defines:player?{MASK:'0.0',PLAYER:1}:{MASK:'1.0'}});
const matW=inkMat(0),matP=inkMat(1);
/* dark outline that keeps the skater readable from any angle and at any lens */
const hullU={uW:{value:.0055},uAsp:{value:1},uMul:U.uMul};
const matHull=new T.ShaderMaterial({side:T.BackSide,uniforms:hullU,vertexShader:'uniform float uW,uAsp;void main(){vec4 p=projectionMatrix*modelViewMatrix*vec4(position,1.);vec2 n=(projectionMatrix*vec4(normalize(normalMatrix*normal),0.)).xy;n.x*=uAsp;n=normalize(n+1e-5);n.x/=uAsp;p.xy+=n*uW*p.w;gl_Position=p;}',fragmentShader:'uniform float uMul;void main(){gl_FragColor=vec4(vec3(.55,1.,0.)*uMul,.2);}'});

/* geometry builder: flat shaded, ink coverage per vertex. The fourth value makes a surface glow */
const _g1=V(),AX=V(1,0,0),AY=V(0,1,0),AZ=V(0,0,1);
class Geo{
  constructor(){this.p=[];this.n=[];this.c=[]}
  vert(v,n,k,em){this.p.push(v.x,v.y,v.z);this.n.push(n.x*127,n.y*127,n.z*127,0);this.c.push(k[0]*255,k[1]*255,k[2]*255,em*255)}
  tri(a,b,c,k,em=0){const n=V().subVectors(b,a).cross(_g1.subVectors(c,a)).normalize();this.vert(a,n,k,em);this.vert(b,n,k,em);this.vert(c,n,k,em)}
  quad(a,b,c,d,k,em=0){this.tri(a,b,c,k,em);this.tri(a,c,d,k,em)}
  box(x,y,z,w,h,l,k,em=0,m=null,rz=0,rx=0,ry=0){const q=[];for(const i of[-1,1])for(const j of[-1,1])for(const o of[-1,1]){const v=V(i*w/2,j*h/2,o*l/2);if(rx)v.applyAxisAngle(AX,rx);if(rz)v.applyAxisAngle(AZ,rz);if(ry)v.applyAxisAngle(AY,ry);v.x+=x;v.y+=y;v.z+=z;if(m)v.applyMatrix4(m);q.push(v)}
    for(const[a,b,c,d]of[[4,6,7,5],[0,1,3,2],[2,3,7,6],[0,4,5,1],[1,5,7,3],[0,2,6,4]])this.quad(q[a],q[b],q[c],q[d],k,em)}
  add(g,k,em=0,m=null){g=g.index?g.toNonIndexed():g;const p=g.attributes.position,n=g.attributes.normal,nm=m?new T.Matrix3().getNormalMatrix(m):0,v=V(),w=V();for(let i=0;i<p.count;i++){v.fromBufferAttribute(p,i);w.fromBufferAttribute(n,i);if(m){v.applyMatrix4(m);w.applyMatrix3(nm).normalize()}this.vert(v,w,typeof k==='function'?k(p,i):k,em)}}
  build(){const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(this.p,3));g.setAttribute('normal',new T.BufferAttribute(new Int8Array(this.n),4,true));g.setAttribute('cov',new T.BufferAttribute(new Uint8Array(this.c.map(v=>Math.min(255,v))),4,true));g.computeBoundingSphere();return g}
}
const mk=f=>{const g=new Geo();f(g);return g.build()},loc=(x,y,z)=>new T.Matrix4().makeTranslation(x,y,z);
const K={o:[0,0,0],a:[1,0,0],al:[.4,0,0],b:[0,1,0],bl:[0,.42,0],bp:[0,.16,0],c:[0,0,1],cl:[0,0,.4],gr:[.9,.35,0],dark:[.6,1,0]};

const canvas=$('c'),gl=new T.WebGLRenderer({canvas,antialias:false,powerPreference:'high-performance'});
gl.outputColorSpace=T.LinearSRGBColorSpace;gl.setClearColor(0,1);
const scene=new T.Scene(),camera=new T.PerspectiveCamera(70,1,.25,900);
const rt=new T.WebGLRenderTarget(4,4,{depthTexture:new T.DepthTexture(4,4,T.UnsignedIntType),generateMipmaps:false});
const PU={tC:{value:rt.texture},tD:{value:rt.depthTexture},uR:{value:new T.Vector2()},uNF:{value:new T.Vector3(.2,900,1)},uT:U.uT,uMul:U.uMul,uPaper:{value:new T.Color()},uA:{value:new T.Color()},uB:{value:new T.Color()},uC:{value:new T.Color()},uVP:{value:new T.Vector2(.5,.5)},uBlur:{value:0},uLens:{value:0},uMis:{value:1.4},uMisA:{value:0},uNeg:{value:0},uSwap:{value:0},uWhite:{value:0},uPx:{value:1},uWarn:{value:0},uImp:{value:0}};
const post=new T.ShaderMaterial({uniforms:PU,depthTest:false,depthWrite:false,vertexShader:'varying vec2 v;void main(){v=uv;gl_Position=vec4(position.xy,0.,1.);}',fragmentShader:`
varying vec2 v;uniform sampler2D tC,tD;uniform vec2 uR,uVP;uniform vec3 uPaper,uA,uB,uC,uNF;uniform float uT,uMul,uBlur,uLens,uMis,uMisA,uNeg,uSwap,uWhite,uPx,uWarn,uImp;${HASH}
float z(vec2 u){return texture2D(tD,u).x;}
float ink(vec2 u){vec2 e=uPx*1.05/uR;float c=z(u);if(c>.99999)return 0.;float a=abs(z(u+vec2(e.x,0))+z(u-vec2(e.x,0))-2.*c)+abs(z(u+vec2(0,e.y))+z(u-vec2(0,e.y))-2.*c);
 float n=uNF.x,f=uNF.y,L=n*f/(f-c*(f-n)),w=a*L*L*(f-n)/(n*f),px=L*uNF.z;return smoothstep(.35,1.1,w/(px*5.+.12))*(1.-smoothstep(.16,.5,px));}
void main(){float asp=uR.x/uR.y;vec2 q=v-.5;q.x*=asp;float r2=dot(q,q),R2=.25*(1.+asp*asp);q*=(1.+uLens*r2)/(1.+uLens*R2);q.x/=asp;vec2 u=q+.5;
 vec4 c0=texture2D(tC,u);float me=1.-step(.6,c0.a);vec2 d=u-uVP;d.x*=asp;float r=length(d);
 vec2 m=vec2(cos(uMisA),sin(uMisA))*uMis*uPx/uR,oA=m,oB=-m*.35,oC=vec2(-m.y,m.x)*.9;float am=uBlur*smoothstep(.05,.8,r)*(1.-me*.95),j=h21(gl_FragCoord.xy+uT)*.16;
 vec3 s=vec3(0.),w=vec3(1e-4);for(int i=0;i<6;i++){vec2 t=mix(u,uVP,am*(float(i)+j)/5.);vec4 A=texture2D(tC,t+oA),B=texture2D(tC,t+oB),C=texture2D(tC,t+oC);vec3 g=mix(vec3(step(.6,A.a),step(.6,B.a),step(.6,C.a)),vec3(1.),max(me,.02));s+=vec3(A.r,B.g,C.b)*g;w+=g;}
 vec3 c=s/w;float k=ink(u+oB)*clamp(1.-am*2.5,0.,1.);c=mix(c,mix(vec3(0.),vec3(max(c.r,.2),1.,c.b*.6),uMul),k*(.6+.4*step(.16,h21(floor(gl_FragCoord.xy/uPx/1.6)))));
 float edge=smoothstep(.42,.75,length((v-.5)*vec2(1.,.9)));c.b=mix(c.b,1.,edge*uWarn);
 c=mix(c,c.gbr,uSwap);c=mix(c,1.-c,uNeg);
 float f=floor(uT*12.);vec2 gp=floor(gl_FragCoord.xy/uPx/1.25);vec3 n=vec3(h21(gp+f*3.1),h21(gp+f*5.7+40.),h21(gp+f*7.3+90.));
 c=clamp(c+(n-.5)*(.12+2.*c*(1.-c))*.58,0.,1.);c*=1.-.5*step(.997,h21(gp+7.));
 float fib=(vn(gl_FragCoord.xy/uPx*.35)+vn(gl_FragCoord.xy/uPx*vec2(.05,.4)))*.5-.5;vec3 P=uPaper*(1.+fib*.05);
 vec3 day=P*mix(vec3(1.),uA,c.r)*mix(vec3(1.),uB,c.g*.95)*mix(vec3(1.),uC,c.b),ngt=1.-(1.-P)*(1.-uA*c.r)*(1.-uB*c.g)*(1.-uC*c.b);
 vec3 o=mix(ngt,day,uMul);
 if(uImp>0.){float L=step(.3,dot(c,vec3(.12,.62,.3))+(h21(gp)-.5)*.1),an=atan(d.y,d.x),ln=step(.6,h21(vec2(floor(an*26.),f*2.+floor(uImp*2.))))*smoothstep(.16,.42,r+h21(vec2(floor(an*26.),7.))*.2);L=abs(L-ln);if(uImp>1.)L=1.-L;vec3 dk=uMul>.5?uB*.55:P,lt=uMul>.5?P:vec3(1.,.97,.95);o=mix(lt,dk,L);o=mix(o,uC,step(r,.05+.02*h21(vec2(floor(an*9.),f)))*.9);}
 o=mix(o,vec3(1.,.995,.97),uWhite);gl_FragColor=vec4(o,1.);}`});
const pScene=new T.Scene(),pCam=new T.Camera();{const m=new T.Mesh(new T.PlaneGeometry(2,2),post);m.frustumCulled=false;pScene.add(m)}
let resQ=Math.min(window.devicePixelRatio||1,1.5);
function resize(){const w=innerWidth,h=innerHeight;gl.setPixelRatio(resQ);gl.setSize(w,h,false);const W=Math.max(2,w*resQ|0),H=Math.max(2,h*resQ|0);rt.setSize(W,H);PU.uR.value.set(W,H);PU.uPx.value=Math.max(1,H/800);camera.aspect=w/h}
addEventListener('resize',resize);
const sky=new T.Mesh(new T.SphereGeometry(1,40,24),new T.ShaderMaterial({uniforms:U,side:T.BackSide,depthWrite:false,depthTest:false,vertexShader:'varying vec3 d;void main(){d=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',fragmentShader:`
varying vec3 d;uniform vec3 uTop,uBot,uLow,uSunK,uSunD;uniform float uT,uMul;${HASH}${SKYF}
float fb(vec2 p){return vn(p)*.55+vn(p*2.1+3.)*.28+vn(p*4.3+7.)*.17;}
void main(){vec3 D=normalize(d);float h=D.y;vec3 c=skyInk(D);float sd=acos(clamp(dot(D,uSunD),-1.,1.));
 c=mix(c,uSunK,step(sd,.3));c=mix(c,uSunK,step(abs(sd-.38),.012)+step(abs(sd-.46),.006));
 vec2 p=D.xz/(abs(h)+.2)*1.2+uT*.015;float n=fb(p),e=smoothstep(.03,.14,abs(h));if(uMul>.5){if(n>.56)c=mix(c,n>.61?vec3(0.):vec3(c.r*.3,.14,0.),e);}else if(n>.57)c=mix(c,vec3(.22,.45,0.),e*.8);
 gl_FragColor=vec4(c,1.);}`}));sky.renderOrder=-10;sky.frustumCulled=false;scene.add(sky);
function draw(){sky.position.copy(camera.position);sky.scale.setScalar((camera.near+camera.far)*.5);PU.uNF.value.set(camera.near,camera.far,2*Math.tan(camera.fov*DEG/2)/PU.uR.value.y);gl.setRenderTarget(rt);gl.render(scene,camera);gl.setRenderTarget(null);gl.render(pScene,pCam)}
