// Night: sky with moon and stars, headlights, street lamps and glowing points of light.
import * as T from 'three';
import * as Q from './route.js';
import { N2 } from './kit.js';
// Night sky. The fourth number says how clearly the stars show (clouds hide them).
export const nightSky = glow => `varying vec3 d;uniform vec3 sun;${N2}
    void main(){vec3 r=normalize(d);float y=max(r.y,0.),s=max(dot(r,sun),0.);vec3 c=mix(vec3(.026,.038,.066),vec3(.0035,.007,.020),pow(y,.45));c+=vec3(${glow})*exp(-y*7.)*(.55+.45*r.x);
    vec2 q=r.xz/(y+.16);float n=fb(q*1.5+3.),n1=fb(q*1.5+3.+sun.xz*.22),k=smoothstep(.44,.72,n)*smoothstep(0.,.12,r.y+.02);
    c=mix(c,vec3(.017,.022,.034)+vec3(.20,.24,.32)*(pow(s,14.)+.10*pow(s,3.))*clamp(.6+(n-n1)*4.,.2,1.4),k*.85);c+=vec3(.6,.7,.9)*(pow(s,60.)*.12+pow(s,8.)*.012);
    float m=smoothstep(.99955,.99968,s);c=mix(c,vec3(2.5,2.6,2.7)*(.66+.5*n2(r.xy*120.)),m*(1.-k*.55));
    if(r.y<0.)c=mix(c,vec3(.004,.005,.008),smoothstep(0.,-.12,r.y));gl_FragColor=vec4(c,(1.-k)*(1.-m));}`;
export const STARS = `float sh(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
    vec3 stars(vec3 r){vec3 o=vec3(0.);vec3 a=abs(r);vec2 f=a.y>a.x&&a.y>a.z?r.xz/a.y:a.x>a.z?r.yz/a.x+7.:r.xy/a.z+13.;for(int i=0;i<2;i++){vec2 p=f*(i==0?64.:130.)+float(i)*31.,id=floor(p),q=fract(p)-.5;float h=sh(id);vec2 c=(vec2(sh(id+3.),sh(id+7.))-.5)*.6;float w=i==0?.050:.075;o+=mix(vec3(1.,.82,.62),vec3(.75,.86,1.2),sh(id+11.))*smoothstep(w,0.,length(q-c))*step(.89,h)*(.42+pow((h-.9)*10.,4.)*3.4)*(i==0?1.:.45);}return o*smoothstep(.015,.22,r.y);}`;
export const NL = 8, NB = 5, NR = 6;                      // most street lamps, headlight beams and tail lamps at once
// Extra code for the final picture: each point is brightened by the lamps that reach it.
export const LIGHT_HEAD = `uniform vec4 lp[${NL}],bo[${NB}],tl[${NR}];uniform vec3 bf[${NB}],lcol;
    vec3 lampLight(vec3 w,bool own){vec3 L=vec3(0.);for(int i=0;i<${NL};i++){if(lp[i].w<=0.)continue;vec3 r=w-lp[i].xyz;float h=max(-r.y,0.),d2=dot(r,r)+1.;L+=lcol*lp[i].w*68.*h*h/(d2*d2);}
    if(own)return L*.5+vec3(2.4,2.3,2.2);
    for(int i=0;i<${NB};i++){if(bo[i].w<=0.)continue;vec3 r=w-bo[i].xyz,f=bf[i];float z=dot(r.xz,f.xy);if(z<.2||z>190.)continue;float x=dot(r.xz,vec2(-f.y,f.x)),y=r.y-z*f.z,a=abs(x)/(z*.34+.95),b=x/(z*.13+.8);
      L+=vec3(1.62,1.34,.92)*bo[i].w*(exp(-a*a*a)+.75*exp(-b*b)*smoothstep(4.,16.,z))*smoothstep(.2,4.5,z)/(1.+z*z/1300.)*mix(1.,.07,smoothstep(-.15,.45+z*.03,y))*smoothstep(190.,120.,z);}
    for(int i=0;i<${NR};i++){if(tl[i].w<=0.)continue;vec3 r=w-tl[i].xyz;L+=vec3(3.,.16,.10)*tl[i].w/(1.+dot(r,r)*.55);}return L/(1.+.03*max(L.r,max(L.g,L.b)));}`;
export const lightUniforms = () => ({ lp: Array.from({ length: NL }, () => new T.Vector4()), bo: Array.from({ length: NB }, () => new T.Vector4()), bf: Array.from({ length: NB }, () => new T.Vector3()), tl: Array.from({ length: NR }, () => new T.Vector4()), lcol: new T.Vector3(1.75, 1.05, .42) });
// Points of light that always face the viewer.
export function makeGlows(sc, n) {
  const q = new T.PlaneGeometry(2, 2), g = new T.InstancedBufferGeometry(); g.index = q.index; g.attributes.position = q.attributes.position; g.instanceCount = 0; const A = new Float32Array(n * 4), C = new Float32Array(n * 3), a = new T.InstancedBufferAttribute(A, 4).setUsage(T.DynamicDrawUsage), c = new T.InstancedBufferAttribute(C, 3).setUsage(T.DynamicDrawUsage); g.setAttribute('a', a); g.setAttribute('c', c);
  const m = new T.Mesh(g, new T.ShaderMaterial({ transparent: true, depthWrite: false, blending: T.AdditiveBlending, vertexShader: 'attribute vec4 a;attribute vec3 c;varying vec3 k;varying vec2 p;void main(){p=position.xy;k=c;vec4 v=viewMatrix*vec4(a.xyz,1.);float s=max(a.w,-v.z*.0021);v.xy+=p*s;v.z+=.25;gl_Position=projectionMatrix*v;}', fragmentShader: 'varying vec3 k;varying vec2 p;void main(){float r=dot(p,p),f=max(0.,1.-r);gl_FragColor=vec4(k*(f*f*.012+pow(f,8.)*.07+smoothstep(.035,.0,r)*1.5),1.);}' })); m.frustumCulled = false; m.renderOrder = 15; m.layers.enable(1); sc.add(m); let i = 0;
  return { mesh: m, begin() { i = 0; }, add(x, y, z, s, r, gr, b) { if (i >= n) return; A.set([x, y, z, s], i * 4); C.set([r, gr, b], i * 3); i++; }, end() { g.instanceCount = i; a.needsUpdate = c.needsUpdate = true; } };
}
const diff = (a, b) => { const d = Q.wrap(a - b); return d > Q.L / 2 ? d - Q.L : d; };
// Decides, for every picture, which lamps and headlights matter.
export function makeNight(sc, world, cars) {
  const lamps = world.lamps || [], fixed = makeGlows(sc, lamps.length + (world.lights || []).length), moving = makeGlows(sc, 64); fixed.begin(); for (const l of lamps) if (!l.bare) fixed.add(l.x, l.y, l.z, 1.25, 5, 3.2, 1.4); for (const l of world.lights || []) fixed.add(...l); fixed.end();
  return { update(c, U, tun) { const { lp, bo, bf, tl } = U, near = lamps.map(l => [diff(l.s, c.s), l]).filter(q => q[0] > -45 && q[0] < 230).sort((a, b) => Math.abs(a[0] - 45) - Math.abs(b[0] - 45)); for (let i = 0; i < NL; i++) { const q = near[i]; q ? lp[i].set(q[1].x, q[1].y, q[1].z, (q[1].p || 1) * 11 * Math.min(1, (230 - q[0]) / 60, (45 + q[0]) / 15)) : lp[i].set(0, 0, 0, 0); }
      const hx = Math.sin(c.h), hz = -Math.cos(c.h), g = Q.grade(c.s); bo[0].set(c.x + hx * c.k.front, c.y + .66, c.z + hz * c.k.front, 15 * (1 - .5 * tun)); bf[0].set(hx, hz, g); tl[0].set(c.x - hx * c.k.tail, c.y + .6, c.z - hz * c.k.tail, (c.stop ? 3.4 : .9) * (1 - .8 * tun));
      moving.begin(); const list = cars.items.filter(o => o.g.visible && Math.abs(o.q.d) < 420).sort((a, b) => Math.abs(a.q.d - 30) - Math.abs(b.q.d - 30)); for (let i = 0; i < NB - 1; i++) { const o = list[i]; if (!o || Math.abs(o.q.d) > 230) { bo[i + 1].set(0, 0, 0, 0); continue; } const h = -o.g.rotation.y, p = o.g.position, fx = Math.sin(h), fz = -Math.cos(h), t = Q.tunnelW(o.q.s); bo[i + 1].set(p.x + fx * (o.q.hl - .2), p.y + .75, p.z + fz * (o.q.hl - .2), 10 * (1 - .86 * t) * Math.min(1, (230 - Math.abs(o.q.d)) / 50)); bf[i + 1].set(fx, fz, Q.grade(o.q.s) * o.q.dir); }
      for (let i = 0; i < NR - 1; i++) { const o = list[i]; if (!o || Math.abs(o.q.d) > 120) { tl[i + 1].set(0, 0, 0, 0); continue; } const h = -o.g.rotation.y, p = o.g.position; tl[i + 1].set(p.x - Math.sin(h) * (o.q.hl + .4), p.y + .8, p.z + Math.cos(h) * (o.q.hl + .4), o.q.brake ? 3 : .8); }
      for (const o of list) { const h = -o.g.rotation.y, p = o.g.position, fx = Math.sin(h), fz = -Math.cos(h), dx = c.x - p.x, dz = c.z - p.z, l = Math.hypot(dx, dz) || 1, face = (dx * fx + dz * fz) / l, y = { lorry: .95, van: .78, suv: .86, pickup: .76 }[o.q.kind] || .64, yr = { lorry: .86, van: .98, suv: .95, pickup: .86 }[o.q.kind] || .78; for (const x of [-1, 1]) { const w = x * o.q.hw * .7; if (face > .05) { const k = .5 + 7 * face ** 6; moving.add(p.x + fx * (o.q.hl + .08) - fz * w, p.y + y, p.z + fz * (o.q.hl + .08) + fx * w, .35 + .55 * face ** 4, k * 1.1, k, k * .82); } else if (face < -.05) { const k = o.q.brake ? 7 : 3; moving.add(p.x - fx * (o.q.hl + .08) - fz * w * 1.15, p.y + yr, p.z - fz * (o.q.hl + .08) + fx * w * 1.15, o.q.brake ? .5 : .32, k, k * .05, k * .03); } } } moving.end(); } };
}
