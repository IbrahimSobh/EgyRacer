// The player's car: a smooth body made from a distance formula, plus lights, wing, wheels and badge.
import * as T from 'three';
import { LAMP } from './garage.js';
const cl=(x,a=0,b=1)=>Math.min(b,Math.max(a,x)),ss=(a,b,x)=>{x=cl((x-a)/(b-a));return x*x*(3-2*x)},mix=(a,b,t)=>a+(b-a)*t;
const smin=(a,b,k)=>{const h=cl(.5+.5*(b-a)/k);return mix(b,a,h)-k*h*(1-h)};
const P=Math.pow,A=Math.abs;
// forward is -z, rear +z, metres
function spl(z,pts){for(let i=0;i<pts.length-1;i++)if(z<=pts[i+1][0]){const[a,b]=[pts[i],pts[i+1]];return mix(a[1],b[1],ss(a[0],b[0],z)*.5+.5*cl((z-a[0])/(b[0]-a[0])))}return pts.at(-1)[1]}
const top=[[-2.3,.60],[-1.5,.76],[-.9,.86],[0,.88],[1,.93],[1.7,.92],[2.25,.80]];
const roof=[[-1.35,.6],[-1.0,.86],[-.35,1.24],[.05,1.31],[.5,1.25],[1.1,1.08],[1.75,.88],[2.1,.7]];
export function sdf(x,y,z){x=A(x);
 const H=spl(z,top),W=.90+.05*ss(.3,1.3,z)-.03*ss(-1,-2.2,z),yc=.52,h=y>yc?H-yc:.36;
 let b=(P(P(x/W,3.2)+P(A(y-yc)/h,y>yc?3:6)+P(A(z)/2.27,z>0?10:7),1/3.2)-1)*.42;
 const el=(cx,cy,cz,rx,ry,rz)=>(Math.hypot((x-cx)/rx,(y-cy)/ry,(z-cz)/rz)-1)*Math.min(rx,ry,rz);
 b=smin(b,el(.70,.52,1.28,.27,.42,.74),.14);
 b=smin(b,el(.68,.50,-1.36,.25,.36,.60),.12);
 const R=spl(z,roof),wy=mix(.80,.52,cl((y-.75)/.55));
 const g=(P(P(x/wy,3.6)+P(Math.max(0,y-.4)/Math.max(.05,R-.4),4.5),1/4)-1)*.45;
 b=smin(b,Math.max(g,z-2.1,-1.35-z,.5-y),.07);
 for(const wz of[1.28,-1.36])b=Math.max(b,-Math.max(Math.hypot(y-.34,z-wz)-.385,.58-x));
 return b}
function nets(){const n=[72,50,164],o=[-1.065,.1,-2.42],s=.0298,[X,Y,Z]=n,v=new Float32Array(X*Y*Z),id=(i,j,k)=>i+X*(j+Y*k);
 for(let k=0;k<Z;k++)for(let j=0;j<Y;j++)for(let i=0;i<X;i++)v[id(i,j,k)]=sdf(o[0]+i*s,o[1]+j*s,o[2]+k*s);
 const pos=[],nor=[],idx=[],map=new Int32Array(X*Y*Z).fill(-1);
 for(let k=0;k<Z-1;k++)for(let j=0;j<Y-1;j++)for(let i=0;i<X-1;i++){let c=0,p=[0,0,0];
  for(let e=0;e<12;e++){const ax=e>>2,u=e&1,w=(e>>1)&1,a=[0,0,0];a[(ax+1)%3]=u;a[(ax+2)%3]=w;const q=[...a];q[ax]=1;
   const va=v[id(i+a[0],j+a[1],k+a[2])],vb=v[id(i+q[0],j+q[1],k+q[2])];if((va<0)!==(vb<0)){const t=va/(va-vb);for(let d=0;d<3;d++)p[d]+=a[d]+(q[d]-a[d])*t;c++}}
  if(!c)continue;let w=[o[0]+(i+p[0]/c)*s,o[1]+(j+p[1]/c)*s,o[2]+(k+p[2]/c)*s];
  const e=.012,gr=q=>{const g=[sdf(q[0]+e,q[1],q[2])-sdf(q[0]-e,q[1],q[2]),sdf(q[0],q[1]+e,q[2])-sdf(q[0],q[1]-e,q[2]),sdf(q[0],q[1],q[2]+e)-sdf(q[0],q[1],q[2]-e)];return g};
  let g=gr(w),L=Math.hypot(...g)||1;map[id(i,j,k)]=pos.length/3;pos.push(...w);nor.push(g[0]/L,g[1]/L,g[2]/L)}
 for(let k=1;k<Z-1;k++)for(let j=1;j<Y-1;j++)for(let i=1;i<X-1;i++){const a=v[id(i,j,k)]<0;
  for(let ax=0;ax<3;ax++){const d=[0,0,0];d[ax]=1;if(a===(v[id(i+d[0],j+d[1],k+d[2])]<0))continue;
   const u=[0,0,0],w=[0,0,0];u[(ax+1)%3]=1;w[(ax+2)%3]=1;
   const q=[map[id(i,j,k)],map[id(i-u[0],j-u[1],k-u[2])],map[id(i-u[0]-w[0],j-u[1]-w[1],k-u[2]-w[2])],map[id(i-w[0],j-w[1],k-w[2])]];
   if(q.some(t=>t<0))continue;a?idx.push(q[0],q[1],q[2],q[0],q[2],q[3]):idx.push(q[0],q[2],q[1],q[0],q[3],q[2])}}
 const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(pos,3));g.setAttribute('normal',new T.Float32BufferAttribute(nor,3));g.setIndex(idx);return g}
const rearZ=(x,y)=>{let z=2.6;for(let i=0;i<90;i++){const d=sdf(x,y,z);if(d<.0008)break;z-=Math.max(d*.6,.0015)}return z};
function decal(x0,x1,y0,y1,off,nx=48,ny=6,bow=0){const g=new T.PlaneGeometry(1,1,nx,ny),p=g.attributes.position;for(let i=0;i<p.count;i++){const x=mix(x0,x1,p.getX(i)+.5),y=mix(y0,y1,p.getY(i)+.5)+bow*x*x;p.setXYZ(i,x,y,rearZ(x,y)+off)}g.computeVertexNormals();return g}
function txt(w,h,f){const c=document.createElement('canvas');c.width=w;c.height=h;f(c.getContext('2d'));const t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;t.anisotropy=8;return t}
let geo;
export function makeCar(color=0x76828e,front=false,metal=.62){const env={tun:{value:0},fw:{value:0},trav:{value:0}},wheels=[];geo??=nets();const G=new T.Group(),add=(g,m,x=0,y=0,z=0)=>{const o=new T.Mesh(g,m);o.position.set(x,y,z);o.castShadow=true;G.add(o);return o};
 const paint=new T.MeshPhysicalMaterial({color,metalness:metal,roughness:.34,clearcoat:1,clearcoatRoughness:.04,envMapIntensity:1.1});
 paint.onBeforeCompile=s=>{Object.assign(s.uniforms,env);s.vertexShader=s.vertexShader.replace('#include <common>','#include <common>\nvarying vec3 vO;').replace('#include <begin_vertex>','#include <begin_vertex>\nvO=position;');
  s.fragmentShader=s.fragmentShader.replace('#include <common>',`#include <common>
  varying vec3 vO;uniform float tun,fw,trav;float gGl,gBk;float hh(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5);}float nn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(hh(i),hh(i+vec2(1,0)),f.x),mix(hh(i+vec2(0,1)),hh(i+vec2(1,1)),f.x),f.y);}
  float rb(vec2 p,vec2 b,float r){vec2 q=abs(p)-b+r;return length(max(q,0.))+min(max(q.x,q.y),0.)-r;}
  float ln(float d,float w){float a=fwidth(d);return 1.-smoothstep(w,w+a,abs(d));}
  float ins(float d){return 1.-smoothstep(-fwidth(d),fwidth(d),d);}`)
  .replace('#include <color_fragment>',`#include <color_fragment>
  {vec3 p=vO;float ax=abs(p.x);
   float wr=.56+.02*(p.z-1.);float dR=rb(vec2(p.x,p.z-.93),vec2(wr-.07*(1.4-p.z),.43),.14);if(p.y<.9)dR=1.;
   float dW=rb(vec2(p.x,p.z+.72),vec2(.62+.14*(-.72-p.z),.33),.08);if(p.y<.84)dW=1.;
   float rf=1.235-.42*max(0.,p.z-.15)*max(0.,p.z-.15)-.30*max(0.,-.25-p.z);
   float dS=max(max(.915-p.y,p.y-rf),max(-.92-p.z+(p.y-.9)*1.2,p.z-1.02+(p.y-.9)*.7));if(ax<.50)dS=1.;
   dS=max(dS,-(abs(p.z-.22)-.022));
   float g=max(ins(dR),max(ins(dW),ins(dS)));
   float edge=max(ln(dR,.012),0.);
   float dE=rb(vec2(p.x,p.z-1.60),vec2(.47,.13),.05);if(p.y<.6)dE=1.;
   float sl=ins(dE)*smoothstep(.35,.6,abs(fract(p.x*22.)-.5)*2.);
   float dD=rb(vec2(p.x,p.z-1.66),vec2(.66,.27),.12);if(p.y<.6)dD=1.;
   float pl=ln(dD,.0025);
   if(ax>.5&&p.y<1.)pl=max(pl,max(ln(p.z+.86,.003),ln(p.z-.62,.003))*step(.3,p.y)*step(p.y,.95));
   if(p.z>1.9)pl=max(pl,ln(p.y-.475+.03*ax,.0055));
   float bk=max(max(1.-smoothstep(.255,.262,p.y),sl),max(edge,pl));
   if(p.z>1.9){float dv=rb(vec2(ax-.80,p.y-.44),vec2(.055,.085),.03);bk=max(bk,ins(dv)*step(.4,fract(p.y*36.)));float dl=rb(vec2(p.x,p.y-.29),vec2(.40,.055),.02);bk=max(bk,ins(dl)*step(.3,fract(p.y*28.)));}
   gGl=g;gBk=bk;diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.006,.008,.009),max(g,bk));}`)
  .replace('#include <roughnessmap_fragment>','#include <roughnessmap_fragment>\nroughnessFactor=mix(mix(roughnessFactor,.06,gGl),.6,gBk);')
  .replace('#include <opaque_fragment>',`{vec3 rf=inverseTransformDirection(reflect(-normalize(vViewPosition),normal),viewMatrix);float up=max(rf.y,.04);vec2 q=rf.xz/up;
   float sm=1.-smoothstep(3.,9.,length(q));float can=smoothstep(.35,.62,nn(vec2(q.x*.9,q.y*.9)+vec2(0.,-trav*.16)));outgoingLight*=mix(1.,mix(.55,1.25,can),fw*sm*smoothstep(.0,.2,rf.y));
   float lz=abs(fract((trav+q.y*5.)/7.)-.5)*7.;float st=smoothstep(1.5,1.1,lz)*(smoothstep(.10,.05,abs(q.x-.27))+smoothstep(.10,.05,abs(q.x+.27)))*step(.05,rf.y)*(1.-smoothstep(4.,9.,abs(q.y)));
   outgoingLight=mix(outgoingLight,outgoingLight*.30+vec3(1.9,1.75,1.45)*st*.55*(1.-.8*gBk),tun);}
   #include <opaque_fragment>`).replace('#include <metalnessmap_fragment>','#include <metalnessmap_fragment>\nmetalnessFactor*=1.-max(gGl,gBk);').replace('#include <lights_physical_fragment>','#include <lights_physical_fragment>\nmaterial.clearcoat*=1.-gBk;material.specularF90*=1.-.8*gBk;')};
 add(geo,paint);
 const blk=new T.MeshStandardMaterial({color:0x0b0c0d,roughness:.55}),pt=new T.MeshPhysicalMaterial({color,metalness:metal,roughness:.33,clearcoat:1,clearcoatRoughness:.05}),chr=new T.MeshStandardMaterial({color:0xb8bcc0,metalness:1,roughness:.22});
 add(new T.BoxGeometry(1.5,.5,3.9),blk,0,.42,0);
 // light bar and high brake light: "off" while driving, "on" while braking
 const bar=new T.MeshBasicMaterial(),high=new T.MeshBasicMaterial();
 add(decal(-.86,.86,.655,.745,.004,64,6,.05),new T.MeshStandardMaterial({color:0x140304,roughness:.15}));
 add(decal(-.85,.85,.713,.737,.012,64,2,.05),bar);
 const T1=txt(1024,96,c=>{c.fillStyle='#d9dde0';c.font='600 62px "Segoe UI"';c.textAlign='center';c.letterSpacing='34px';c.fillText('EGYRACER',530,70)});
 add(decal(-.36,.36,.655,.715,.010,24,3),new T.MeshStandardMaterial({map:T1,transparent:true,metalness:.3,roughness:.3})).castShadow=false;
 const pz=rearZ(0,.44)+.012;
 const pm=txt(520,112,c=>{c.fillStyle='#e9ebe6';c.fillRect(0,0,520,112);c.fillStyle='#1b3f94';c.fillRect(0,0,44,112);c.fillRect(476,0,44,112);c.fillStyle='#15171a';c.font='700 92px "Bahnschrift","Arial Narrow"';c.textAlign='center';c.fillText('EG 026 GT',260,90)});
 add(new T.BoxGeometry(.52,.115,.015),[blk,blk,blk,blk,new T.MeshStandardMaterial({map:pm,roughness:.45}),blk],0,.43,pz+.008);
 // exhausts
 for(const sx of[-1,1]){const sh=new T.Shape(),w=.105,h=.05,r=.035;sh.moveTo(-w+r,-h);sh.lineTo(w-r,-h);sh.quadraticCurveTo(w,-h,w,-h+r);sh.lineTo(w,h-r);sh.quadraticCurveTo(w,h,w-r,h);sh.lineTo(-w+r,h);sh.quadraticCurveTo(-w,h,-w,h-r);sh.lineTo(-w,-h+r);sh.quadraticCurveTo(-w,-h,-w+r,-h);
  const inn=sh.clone();const hole=new T.Path(sh.getPoints(8).map(p=>new T.Vector2(p.x*.84,p.y*.72)));sh.holes.push(hole);
  add(new T.ExtrudeGeometry(sh,{depth:.22,bevelSize:.006,bevelThickness:.006,bevelSegments:2}),chr,sx*.60,.335,rearZ(.6,.335)-.17);
  add(new T.PlaneGeometry(.17,.08),new T.MeshBasicMaterial({color:0x020202}),sx*.60,.335,rearZ(.6,.335)-.02);
  for(const k of[-1,1])add(new T.TorusGeometry(.034,.006,8,20),chr,sx*.60+k*.043,.335,rearZ(.6,.335));
  // mirrors
  const m=add(new T.SphereGeometry(1,24,16),pt,sx*.885,.975,-.62);m.scale.set(.115,.07,.075);
  const gl=add(new T.CircleGeometry(1,24),new T.MeshStandardMaterial({color:0x223038,metalness:1,roughness:.05}),sx*.885,.975,-.542);gl.scale.set(.085,.048,1);
  const arm=add(new T.BoxGeometry(.18,.025,.05),blk,sx*.79,.94,-.62);
  // wing struts
  const st=add(new T.BoxGeometry(.045,.17,.13),blk,sx*.40,.955,1.83);st.rotation.x=-.25;
  for(const wz of[1.28,-1.36]){const ty=add(new T.CylinderGeometry(.34,.34,.29,48),new T.MeshStandardMaterial({color:0x0e0f10,roughness:.8}),sx*.80,.34,wz);ty.rotation.z=Math.PI/2;wheels.push(ty);
   const rim=add(new T.CylinderGeometry(.25,.25,.02,40),new T.MeshStandardMaterial({color:0x6e747a,metalness:.8,roughness:.45}),sx*.95,.34,wz);rim.rotation.z=Math.PI/2}
 }
 // wing: airfoil following a gentle crown
 {const n=40,pr=[[0,0],[.06,.022],[.16,.028],[.28,.016],[.33,.026],[.33,.012],[.2,-.004],[.06,-.012]],ps=[],ix=[];for(let i=0;i<=n;i++){const u=i/n*2-1,x=u*.86,e=1-.35*P(A(u),6),dy=-.05*P(A(u),3)-.012*u*u,dz=-.10*u*u;for(const q of pr)ps.push(x,1.035+dy+q[1]*e,1.66+dz+q[0]*e+.02)}const m=pr.length;for(let i=0;i<n;i++)for(let j=0;j<m;j++){const a=i*m+j,b=i*m+(j+1)%m;ix.push(a,b,a+m,b,b+m,a+m)}const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(ps,3));g.setIndex(ix);g.computeVertexNormals();const w=pt.clone();w.side=2;add(g,w);G.userData.w=w}
 // high brake light
 add(decal(-.27,.27,.845,.865,.006,20,1),high);
 if(front)for(const sx of[-1,1]){const h=add(new T.SphereGeometry(1,20,14),new T.MeshBasicMaterial({color:new T.Color(14,12.5,9)}),sx*.70,.62,-2.02);h.scale.set(.12,.08,.1)}
 const wingM=G.userData.w;G.userData={paint,env,lamps:[[bar,...LAMP],[high,...LAMP]],setColor(k,mt){for(const q of[paint,pt,wingM]){q.color.set(k);q.metalness=mt}}};return G}
