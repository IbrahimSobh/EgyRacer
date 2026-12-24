// Turns the raw 3D picture into the final image: speed blur, haze, sun rays, glow and colour.
import * as T from 'three';
import { LIGHT_HEAD, lightUniforms } from './night.js';
export function makePost(ren, night = false) {
  const sc = new T.Scene(), cam = new T.OrthographicCamera(-1, 1, 1, -1, 0, 1), quad = new T.Mesh(new T.PlaneGeometry(2, 2)); quad.frustumCulled = false; sc.add(quad);
  const mat = (fs, un) => new T.ShaderMaterial({ vertexShader: 'varying vec2 u;void main(){u=uv;gl_Position=vec4(position.xy,0.,1.);}', fragmentShader: 'varying vec2 u;' + fs, uniforms: Object.fromEntries(Object.entries(un).map(([k, v]) => [k, { value: v }])), depthTest: false, depthWrite: false });
  let hdr, refl, r1, r2, b1, b2, W = 0, H = 0, S = 0; const HF = { type: T.HalfFloatType };
  const src = mat('uniform sampler2D t,d;void main(){vec3 c=min(texture2D(t,u).rgb,vec3(4.));float s=step(.99999,texture2D(d,u).r);gl_FragColor=vec4(c*s*smoothstep(.45,1.3,dot(c,vec3(.3,.6,.1))),1.);}', { t: null, d: null });
  const rad = mat('uniform sampler2D t;uniform vec2 s;uniform float L;void main(){vec2 v=(s-u)*L;vec3 c=vec3(0.);float w=1.,ws=0.;for(int i=0;i<20;i++){c+=texture2D(t,u+v*float(i)/20.).rgb*w;ws+=w;w*=.94;}gl_FragColor=vec4(c/ws,1.);}', { t: null, s: new T.Vector2(), L: 1 });
  const bri = mat('uniform sampler2D t;void main(){vec3 c=min(texture2D(t,u).rgb,vec3(10.));gl_FragColor=vec4(max(c-1.05,0.),1.);}', { t: null });
  const blu = mat('uniform sampler2D t;uniform vec2 d;void main(){vec3 c=vec3(0.);float s=0.;for(int i=-5;i<=5;i++){float w=exp(-float(i*i)*.09);c+=texture2D(t,u+d*float(i)).rgb*w;s+=w;}gl_FragColor=vec4(c/s,1.);}', { t: null, d: new T.Vector2() });
  const fin = mat(`uniform sampler2D t,d,b,r;uniform mat4 ip,iv,PV,ci,cp;uniform vec3 sun,fC,fS,sc;uniform float den,ex,sh,sat;uniform vec3 box0,box1;uniform float nearZ;
    ${night ? LIGHT_HEAD : ''}
    float h(vec2 p){return fract(sin(dot(p,vec2(12.9898,78.233)))*43758.5453);}vec3 aces(vec3 x){return clamp((x*(2.51*x+.03))/(x*(2.43*x+.59)+.14),0.,1.);}
    void main(){float z=texture2D(d,u).r;vec4 p=ip*vec4(u*2.-1.,z*2.-1.,1.);p/=p.w;vec4 wp=iv*vec4(p.xyz,1.);vec3 lc=(ci*wp).xyz;bool own=all(greaterThan(lc,box0))&&all(lessThan(lc,box1));
    vec3 c=texture2D(t,u).rgb;if(!own){vec4 q=PV*wp;vec2 v=u-(q.xy/q.w*.5+.5);float l=length(v);v*=min(1.,.065/max(l,1e-5));if(l>.0015){float w=1.,j=h(u*431.);vec2 a=u;for(int i=0;i<9;i++){vec2 k=u-v*(float(i)+j)/9.;float zk=texture2D(d,k).r;vec4 e=cp*vec4(k*2.-1.,zk*2.-1.,1.);e/=e.w;float g=step((1.-zk)*.5,(1.-z)+1e-6)*(all(greaterThan(e.xyz,box0))&&all(lessThan(e.xyz,box1))?0.:1.);c+=min(texture2D(t,k).rgb,vec3(8.))*g;w+=g;}c/=w;}}
    ${night ? 'if(z<.9999995)c+=min(c,vec3(.06))*lampLight(wp.xyz,own);' : ''}
    float l=length(p.xyz);if(z<.9999995){vec3 w=normalize(wp.xyz-iv[3].xyz);float f=1.-exp(-pow(l*den,1.35));float s=pow(max(dot(w,sun)*.5+.5,0.),12.);c=mix(c,mix(fC,fS,s),f*mix(.95,.58,smoothstep(1500.,2600.,l)));}
    c+=texture2D(b,u).rgb*.35+texture2D(r,u).rgb*sc*sh;vec2 q=u-.5;c*=1.-dot(q,q)*.8;c=aces(c*ex);float g=dot(c,vec3(.3,.59,.11));c=mix(vec3(g),c,sat);c=pow(max(c,0.),vec3(1./2.2));c=mix(c,c*c*(3.-2.*c),.40);c+=(h(u*913.)-.5)*.014;gl_FragColor=vec4(c,1.);}`,
    { t: null, d: null, b: null, r: null, ip: null, iv: null, PV: new T.Matrix4(), ci: null, cp: new T.Matrix4(), sun: null, fC: new T.Vector3(), fS: new T.Vector3(), sc: new T.Vector3(1, .78, .5), den: 0, ex: 1, sh: 0, sat: 1.04, box0: new T.Vector3(-1.13, .04, -2.45), box1: new T.Vector3(1.13, 1.5, 2.5), nearZ: .2, ...(night ? lightUniforms() : {}) });
  // Enlarges a smaller picture to the screen and smooths jagged edges (FXAA method).
  const up = mat(`uniform sampler2D t;uniform vec2 px;float l(vec3 c){return dot(c,vec3(.3,.59,.11));}
    void main(){vec3 m=texture2D(t,u).rgb;float a=l(texture2D(t,u+px*vec2(-.5,-.5)).rgb),b=l(texture2D(t,u+px*vec2(.5,-.5)).rgb),c=l(texture2D(t,u+px*vec2(-.5,.5)).rgb),d=l(texture2D(t,u+px*vec2(.5,.5)).rgb),e=l(m);
    float lo=min(e,min(min(a,b),min(c,d))),hi=max(e,max(max(a,b),max(c,d)));if(hi-lo<max(.03,hi*.08)){gl_FragColor=vec4(m,1.);return;}
    vec2 g=vec2(-((a+b)-(c+d)),(a+c)-(b+d));float r=1./(min(abs(g.x),abs(g.y))+max((a+b+c+d)*.03125,.0078));g=clamp(g*r,-6.,6.)*px;
    vec3 A=.5*(texture2D(t,u-g/6.).rgb+texture2D(t,u+g/6.).rgb),B=A*.5+.25*(texture2D(t,u-g*.5).rgb+texture2D(t,u+g*.5).rgb);float q=l(B);gl_FragColor=vec4(q<lo||q>hi?A:B,1.);}`, { t: null, px: new T.Vector2() }); let ldr;
  const run = (m, t) => { quad.material = m; ren.setRenderTarget(t); ren.render(sc, cam); };
  quad.material = fin; ren.compile(sc, cam);                  // the graphics driver prepares this large program while the road is being built
  const v = new T.Vector3(), suv = new T.Vector2();
  return {
    // The space the player's vehicle takes up: it stays sharp while the road blurs. Half width, height, front and back.
    vehicle([w, h, f, b]) { fin.uniforms.box0.value.set(-w, .04, -f); fin.uniforms.box1.value.set(w, h, b); },
    lights: night ? Object.fromEntries(Object.keys(lightUniforms()).map(k => [k, fin.uniforms[k].value])) : null,
    get size() { return [W, H]; }, get refl() { return refl; }, get hdr() { return hdr; },
    resize(w, h, q) { w = Math.max(320, Math.round(w)); h = Math.max(180, Math.round(h)); if (w === W && h === H && S === q.samples) return; W = w; H = h; S = q.samples; for (const t of [hdr, refl, r1, r2, b1, b2, ldr]) { t?.depthTexture?.dispose(); t?.dispose(); }
      hdr = new T.WebGLRenderTarget(W, H, { ...HF, samples: S, depthTexture: new T.DepthTexture(W, H, T.FloatType) }); refl = new T.WebGLRenderTarget(Math.round(W * q.refl), Math.round(H * q.refl), { ...HF, generateMipmaps: true, minFilter: T.LinearMipmapLinearFilter }); const k = (n) => new T.WebGLRenderTarget(Math.round(W / n), Math.round(H / n), HF); r1 = k(5); r2 = k(5); b1 = k(5); b2 = k(5); ldr = new T.WebGLRenderTarget(W, H, { depthBuffer: false }); },
    // blur: how far the camera moved, in metres, during the open-shutter time
    draw(cam3, sun, md, vel, blur, carInv) {
      const vis = v.copy(sun).applyMatrix4(new T.Matrix4().extractRotation(cam3.matrixWorldInverse)).z < -.05; let sh = 0;
      if (vis && md[8] > .005) { v.copy(sun).multiplyScalar(5000).add(cam3.position).project(cam3); suv.set(v.x * .5 + .5, v.y * .5 + .5); const off = Math.max(Math.abs(suv.x - .5), Math.abs(suv.y - .5)); sh = md[8] * Math.max(0, Math.min(1, (1.6 - off) / .8));
        if (sh > 0) { src.uniforms.t.value = hdr.texture; src.uniforms.d.value = hdr.depthTexture; run(src, r1); rad.uniforms.s.value.copy(suv); rad.uniforms.t.value = r1.texture; rad.uniforms.L.value = .75; run(rad, r2); rad.uniforms.t.value = r2.texture; rad.uniforms.L.value = .09; run(rad, r1); } }
      bri.uniforms.t.value = hdr.texture; run(bri, b1); for (const k of [1, 2.2]) { blu.uniforms.t.value = b1.texture; blu.uniforms.d.value.set(k * 5 / W, 0); run(blu, b2); blu.uniforms.t.value = b2.texture; blu.uniforms.d.value.set(0, k * 5 / H); run(blu, b1); }
      const U = fin.uniforms, pm = cam3.matrixWorld.clone(); pm.elements[12] -= vel.x * blur; pm.elements[13] -= vel.y * blur; pm.elements[14] -= vel.z * blur; U.PV.value.copy(cam3.projectionMatrix).multiply(pm.invert());
      U.t.value = hdr.texture; U.d.value = hdr.depthTexture; U.b.value = b1.texture; U.r.value = r1.texture; U.ip.value = cam3.projectionMatrixInverse; U.iv.value = cam3.matrixWorld; U.ci.value = carInv; U.cp.value.copy(carInv).multiply(cam3.matrixWorld).multiply(cam3.projectionMatrixInverse); U.sun.value = sun; U.den.value = md[0]; U.fC.value.set(md[1], md[2], md[3]); U.fS.value.set(md[4], md[5], md[6]); U.ex.value = md[7]; U.sat.value = night ? .90 : 1.04; U.sh.value = sh; if (S > 2 && W >= ren.domElement.width) return run(fin, null); run(fin, ldr); up.uniforms.t.value = ldr.texture; up.uniforms.px.value.set(1 / W, 1 / H); run(up, null);
    } };
}
// Sparks, water spray and dust, all drawn together.
export function makeParticles(n = 260) {
  const g = new T.InstancedBufferGeometry(), q = new T.PlaneGeometry(1, 1); g.index = q.index; g.attributes.position = q.attributes.position; g.instanceCount = n;
  const A = { a: new Float32Array(n * 4), b: new Float32Array(n * 4), c: new Float32Array(n * 4) }; for (const k in A) { const t = new T.InstancedBufferAttribute(A[k], 4); t.setUsage(T.DynamicDrawUsage); g.setAttribute(k, t); }
  const m = new T.ShaderMaterial({ transparent: true, depthWrite: false, blending: T.CustomBlending, blendSrc: T.OneFactor, blendDst: T.OneMinusSrcAlphaFactor, side: 2, vertexShader: `attribute vec4 a,b,c;varying vec4 k;varying vec2 p;void main(){k=c;p=position.xy*2.;vec4 v=viewMatrix*vec4(a.xyz,1.);vec2 d=(viewMatrix*vec4(b.xyz,0.)).xy*b.w;float l=length(d);vec2 x=l>1e-4?d/l:vec2(1.,0.),y=vec2(-x.y,x.x);v.xy+=x*position.x*(a.w+l)+y*position.y*a.w;gl_Position=projectionMatrix*v;}`, fragmentShader: 'varying vec4 k;varying vec2 p;void main(){float f=max(0.,1.-dot(p,p));f*=f;gl_FragColor=k*f;}' });
  const mesh = new T.Mesh(g, m); mesh.frustumCulled = false; mesh.renderOrder = 20; const P = Array.from({ length: n }, () => ({ t: 1, L: 0 })); let i = 0;
  return { mesh, spark(x, y, z, vx, vy, vz) { Object.assign(P[i = (i + 1) % n], { k: 1, x, y, z, vx, vy, vz, t: 0, L: .25 + Math.random() * .45 }); }, mist(x, y, z, vx, vy, vz, s, o, col, L = .35 + Math.random() * .3) { Object.assign(P[i = (i + 1) % n], { k: 0, x, y, z, vx, vy, vz, s, o, col, t: 0, L }); },
    step(dt, gy) { for (let j = 0; j < n; j++) { const p = P[j], o = j * 4; if (p.t >= p.L) { A.c[o + 3] = A.c[o] = A.c[o + 1] = A.c[o + 2] = 0; A.a[o + 3] = 0; continue; } p.t += dt; const f = 1 - p.t / p.L; if (p.k) { p.vy -= 9.8 * dt; } else { p.vx *= 1 - 2 * dt; p.vz *= 1 - 2 * dt; } p.x += p.vx * dt; p.y += p.vy * dt; p.z += p.vz * dt; if (p.k && p.y < gy + .03) { p.y = gy + .03; p.vy *= -.4; }
      A.a.set([p.x, p.y, p.z, p.k ? .022 : p.s * (1 + 2.4 * (1 - f))], o); A.b.set([p.vx, p.vy, p.vz, p.k ? .022 : 0], o); if (p.k) A.c.set([9 * f, 5.2 * f * f, 1.4 * f * f, 0], o); else { const e = p.o * f * Math.max(0, f); A.c.set([p.col[0] * e, p.col[1] * e, p.col[2] * e, e], o); } } for (const k in A) g.attributes[k].needsUpdate = true; } };
}
