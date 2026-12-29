// Particules calculées par la carte graphique (transform feedback) : poussière soulevée par la horde, grains dans la lumière, étincelles, braises, embruns.
// Chaque particule garde sa position au sol, sa hauteur, sa vitesse et sa durée ; le soleil et les ombres de lumiere.js les éclairent.
'use strict';
const GPU_N = { ultra: 48000, haute: 26000, moyenne: 11000 }, GPU_E = 40;
// sortes : 1 grain en suspension, 2 poussière, 3 étincelle, 4 braise, 5 fumée, 6 goutte, 7 motte
class Poussiere {
  constructor(gl) {
    this.gl = gl; this.n = 0; this.q = []; const H = '#version 300 es\nprecision highp float; precision highp int;\n';
    const mk = (vs, fs, tf) => { const c = (t, s) => { const x = gl.createShader(t); gl.shaderSource(x, H + s); gl.compileShader(x); if (!gl.getShaderParameter(x, gl.COMPILE_STATUS) && !gl.isContextLost()) throw new Error('particules ' + gl.getShaderInfoLog(x)); return x; }, p = gl.createProgram(); gl.attachShader(p, c(gl.VERTEX_SHADER, vs)); gl.attachShader(p, c(gl.FRAGMENT_SHADER, fs)); if (tf) gl.transformFeedbackVaryings(p, ['oa', 'ob'], gl.INTERLEAVED_ATTRIBS); gl.linkProgram(p); if (!gl.getProgramParameter(p, gl.LINK_STATUS) && !gl.isContextLost()) throw new Error('particules ' + gl.getProgramInfoLog(p)); return new Proxy({ p }, { get: (o, k) => k in o ? o[k] : (o[k] = gl.getUniformLocation(p, k)) }); };
    const LIFE = 'float vie(float k){ return k<1.5?7.:k<2.5?3.4:k<3.5?.75:k<4.5?2.8:k<5.5?2.2:k<6.5?.8:.7; }\n';
    this.U = mk(`layout(location=0) in vec4 a; layout(location=1) in vec4 b; out vec4 oa,ob; uniform float uDt,uT; uniform vec4 uBox; uniform int uNE,uM; uniform vec4 uE[${GPU_E}],uF[${GPU_E}];
${LIFE}vec4 h4(uint n){ uvec4 v=uvec4(n,n^0x9E3779B9u,n*7u+13u,n^0x5bd1e995u); v=v*1664525u+1013904223u; v.x+=v.y*v.w; v.y+=v.z*v.x; v.z+=v.x*v.y; v.w+=v.y*v.z; v^=v>>16u; v.x+=v.y*v.w; v.y+=v.z*v.x; v.z+=v.x*v.y; v.w+=v.y*v.z; return vec4(v>>8u)/16777216.; }
void main(){ gl_Position=vec4(0.); gl_PointSize=1.; oa=a; ob=b; float k=floor(b.w), sd=fract(b.w); vec4 r=h4(uint(gl_VertexID)*4099u+uint(uT*977.)*131u);
 if(a.w>0.){ vec2 w=vec2(17.,5.)*(.7+.5*sin(uT*.5+a.x*.002)); vec2 t=vec2(sin(a.y*.021+uT*.9+sd*6.),cos(a.x*.019-uT*.8+sd*9.)); vec3 v=b.xyz;
  if(k<1.5){ v.xy+=((w*.6+t*9.)-v.xy)*uDt*.8; v.z=sin(uT*.7+sd*40.)*5.; }
  else if(k<2.5){ v.xy+=((w+t*12.)-v.xy)*uDt*1.7; v.z*=1.-1.3*uDt; v.z+=uDt*2.5; }
  else if(k<3.5) v.z-=330.*uDt; else if(k<4.5){ v.xy+=((w*1.5+t*30.)-v.xy)*uDt*1.6; v.z+=(38.-v.z)*uDt; }
  else if(k<5.5){ v.xy+=(w*1.4-v.xy)*uDt*1.8; v.z+=(20.-v.z)*uDt*1.5; } else v.z-=(k<6.5?260.:420.)*uDt;
  oa.xy+=v.xy*uDt; oa.z+=v.z*uDt; if(oa.z<0.){ oa.z=0.; v*=vec3(.4,.4,k<3.5?-.35:0.); } ob.xyz=v; oa.w-=uDt; if(k<1.5&&(oa.x<uBox.x-40.||oa.x>uBox.z+40.||oa.y<uBox.y-40.||oa.y>uBox.w+90.)) oa.w=0.; return; }
 if(gl_VertexID<uM){ oa=vec4(mix(uBox.xy,uBox.zw,r.xy),r.z*70.,7.*(.4+.6*r.w)); ob=vec4(8.,3.,0.,1.+r.w*.98); return; }
 if(uNE<1) return; vec4 q=h4(uint(gl_VertexID)*8191u+uint(uT*1013.)*257u+7u); int i=min(uNE-1,int(r.x*float(uNE))); vec4 e=uE[i], f=uF[i]; if(r.y>f.w) return; float c=q.x*6.2832, d=sqrt(q.y), K=e.w; oa=vec4(e.xy+vec2(cos(c),sin(c)*.7)*d*f.z,e.z,vie(K)*(.55+.45*q.z)); vec2 s=vec2(cos(c),sin(c)*.75);
 ob=vec4(f.xy*(.35+.4*q.w)+s*(K<2.5?16.:K<3.5?130.*q.w+25.:K<4.5?18.:K<5.5?24.:K<6.5?46.:70.),K<2.5?5.+16.*q.w:K<3.5?40.+130.*q.z:K<4.5?24.+50.*q.w:K<5.5?18.+20.*q.w:K<6.5?50.+80.*q.w:70.+90.*q.w,K+q.z*.98); }`, 'out vec4 o; void main(){ o=vec4(0.); }', 1);
    this.V = mk(`layout(location=0) in vec4 a; layout(location=1) in vec4 b; uniform vec4 uV; uniform vec2 uR; uniform sampler2D uS; uniform vec3 uSun,uSky,uSol; uniform float uT; flat out vec4 c; flat out vec3 d; ${LIFE}
void main(){ if(a.w<=0.){ gl_Position=vec4(9.); gl_PointSize=0.; return; } float k=floor(b.w), sd=fract(b.w), u=1.-a.w/vie(k), z=uR.x/uV.z; vec2 p=vec2(.5+(a.x-uV.x)/uV.z,.5-(a.y-a.z-uV.y)/uV.w); gl_Position=vec4(p*2.-1.,0.,1.); float T=textureLod(uS,clamp(p,.002,.998),0.).r, f=smoothstep(0.,.12,u)*smoothstep(1.,.45,u), s; vec3 l=uSun*T*1.15+uSky*1.1;
 if(k<1.5){ s=1.+sd*1.1; float g=T*f*(.35+.65*pow(.5+.5*sin(uT*(1.+sd*2.)+sd*60.),3.)); c=vec4(uSun*g*.32,g*.1); }
 else if(k<2.5){ s=9.+sd*11.+u*30.; float g=f*(.07+.08*sd); c=vec4(mix(uSol,vec3(dot(uSol,vec3(.33))),.45)*l*1.3*g,g); }
 else if(k<3.5){ s=1.3+sd*1.3; c=vec4(vec3(6.,2.6,.6)*(1.-u*.8),0.); }
 else if(k<4.5){ s=1.5+sd*1.7; float g=f*(.6+.4*sin(uT*9.+sd*50.)); c=vec4(vec3(4.2,1.25,.22)*g,0.); }
 else if(k<5.5){ s=11.+sd*9.+u*34.; float g=f*.2; c=vec4(vec3(.34,.32,.3)*l*g,g); }
 else if(k<6.5){ s=.9+sd*.9; c=vec4((vec3(.55,.68,.75)*l)*.35,.35); } else { s=1.2+sd*2.2; c=vec4(uSol*l*.55,1.); }
 gl_PointSize=min(s*z,400.); d=vec3(k,a.y,sd); }`, `flat in vec4 c; flat in vec3 d; out vec4 o; uniform sampler2D uG,uZ; uniform vec4 uGv; uniform vec4 uV; uniform vec2 uR;
void main(){ vec2 q=gl_PointCoord*2.-1.; float r=dot(q,q); if(r>1.) discard; vec2 f=gl_FragCoord.xy/uR; vec2 w=uV.xy+(f-.5)*vec2(uV.z,-uV.w); vec4 g=textureLod(uG,vec2(.5+(w.x-uGv.x)/uGv.z,.5-(w.y-uGv.y)/uGv.w),0.); if(g.a>500.) g.a-=1000.; if(d.x>1.5&&g.a>0.&&g.b+uGv.y>d.y+7.) discard;
 float m=1.-r; if(d.x>1.5&&d.x<2.5||d.x>4.5&&d.x<5.5){ float a=d.z*6.28; vec2 e=mat2(cos(a),-sin(a),sin(a),cos(a))*q; m*=m*smoothstep(.18,.75,texture(uZ,e*.11+d.z*7.).r*.5+texture(uZ,e*.27+d.z*3.).g*.5+.06)*1.5; } else m=smoothstep(0.,.6,m); o=c*m; }`);
    this.vao = [0, 1].map(() => gl.createVertexArray()); this.buf = [0, 1].map(() => gl.createBuffer()); this.tf = [0, 1].map(() => gl.createTransformFeedback()); this.k = 0;
  }
  size(n) {
    if (this.n === n) return; const gl = this.gl; this.n = n; this.map = null;
    for (const i of [0, 1]) { gl.bindVertexArray(this.vao[i]); gl.bindBuffer(gl.ARRAY_BUFFER, this.buf[i]); gl.bufferData(gl.ARRAY_BUFFER, n * 32, gl.DYNAMIC_COPY); for (const l of [0, 1]) { gl.enableVertexAttribArray(l); gl.vertexAttribPointer(l, 4, gl.FLOAT, false, 32, l * 16); } gl.bindVertexArray(null); gl.bindTransformFeedback(gl.TRANSFORM_FEEDBACK, this.tf[i]); gl.bindBuffer(gl.ARRAY_BUFFER, null); gl.bindBufferBase(gl.TRANSFORM_FEEDBACK_BUFFER, 0, this.buf[i]); gl.bindTransformFeedback(gl.TRANSFORM_FEEDBACK, null); gl.bindBufferBase(gl.TRANSFORM_FEEDBACK_BUFFER, 0, null); }
  }
  // une bouffée : n particules d'une sorte autour d'un point
  jet(x, y, h, kind, n, r = 6, vx = 0, vy = 0) { if (this.q.length < 60) this.q.push([x, y, h, kind, vx, vy, r, n]); }
  draw(R, sim, dt, sun, cx, cy, z, od, nv) {
    const gl = this.gl, n = GPU_N[R.qual], fx = R.fx, w = R.cv.width, h = R.cv.height, L = R.ground.look, rnd = Math.random; if (!n) return; this.size(n);
    if (this.map !== R.map) { this.map = R.map; for (const b of this.buf) { gl.bindBuffer(gl.ARRAY_BUFFER, b); gl.bufferSubData(gl.ARRAY_BUFFER, 0, new Float32Array(n * 8)); } }
    if (dt > 0 && !R.calm) {
      const q = this.q.splice(0, 16), seen = o => o[0] > R.x0 - 60 && o[0] < R.x1 + 60 && o[1] > R.y0 - 40 && o[1] < R.y1 + 90, s = dt * 60, neige = L.rock === 'glace';
      if (nv) { const m = Math.min(16, 1 + nv / 12 | 0), per = Math.min(1, nv / 500) * (neige ? 22 : L.wet > 1 ? 16 : 46) * s / m; for (let i = 0; i < m; i++) { const j = od[rnd() * nv | 0], vx = sim.VX[j], vy = sim.VY[j], v = Math.hypot(vx, vy); if (v > 12) { q.push([sim.RX[j], sim.RY[j] + 3, 1, 2, vx, vy, 9, per]); if (i < 3) q.push([sim.RX[j], sim.RY[j] + 3, 1, 7, vx, vy, 7, per * .16]); } } }
      let k = 0; for (const o of sim.zones) if (/fire|lava|firenado|meteor/.test(o.k) && k++ < 6) q.push([o.x, o.y, 2, 4, 0, 0, o.r * .8, 2.5 * s]);
      for (const r of R.ground.riv) if (r.i[2] > .3) for (let i = 0; i < 2; i++) { const u = rnd(), e = r.w; q.push([e.x1 + (e.x2 - e.x1) * u, e.y1 + (e.y2 - e.y1) * u, 1, L.lave ? 4 : 6, 0, 0, 12, 1.6 * s]); }
      if (L.hot) for (let i = 0; i < 4; i++) q.push([R.x0 + rnd() * (R.x1 - R.x0), R.y0 + rnd() * (R.y1 - R.y0), 2, 4, 0, 0, 40, 1.6 * s]);
      if (sun.night > .3) for (const g of GATES) q.push([g.x, g.y, 40, 4, 0, 0, 24, .5 * s]);
      const M = Math.floor(n * .05), E = q.filter(seen).slice(0, GPU_E), P = this.U, a = this.k, b = 1 - a, free = (n - M) * .6 / Math.max(1, E.length);
      gl.useProgram(P.p); gl.uniform1f(P.uDt, Math.min(.05, dt)); gl.uniform1f(P.uT, R.clock % 4000); gl.uniform4f(P.uBox, R.x0, R.y0, R.x1, R.y1); gl.uniform1i(P.uNE, E.length); gl.uniform1i(P.uM, M);
      if (E.length) { gl.uniform4fv(P['uE[0]'], E.flatMap(e => [e[0], e[1], e[2], e[3]])); gl.uniform4fv(P['uF[0]'], E.flatMap(e => [e[4], e[5], e[6], Math.min(1, e[7] / free)])); }
      gl.bindVertexArray(this.vao[a]); gl.bindBuffer(gl.ARRAY_BUFFER, null); gl.enable(gl.RASTERIZER_DISCARD); gl.bindTransformFeedback(gl.TRANSFORM_FEEDBACK, this.tf[b]); gl.beginTransformFeedback(gl.POINTS); gl.drawArrays(gl.POINTS, 0, n); gl.endTransformFeedback(); gl.bindTransformFeedback(gl.TRANSFORM_FEEDBACK, null); gl.disable(gl.RASTERIZER_DISCARD); this.k = b;
    }
    const P = this.V, vw = w / z, vh = h / z, sol = _hx(L.soil).map(v => Math.pow(v, 2.2) * 1.5 + .05); gl.useProgram(P.p); gl.bindFramebuffer(gl.FRAMEBUFFER, R.out); gl.viewport(0, 0, w, h); let i = 0; for (const [u, t] of [['uS', fx.T.S.t], ['uG', fx.T.G.t], ['uZ', R.ground.tN]]) { gl.activeTexture(gl.TEXTURE0 + i); gl.bindTexture(gl.TEXTURE_2D, t); gl.uniform1i(P[u], i++); } gl.activeTexture(gl.TEXTURE0);
    gl.uniform4f(P.uV, cx, cy, vw, vh); gl.uniform4f(P.uGv, cx, cy, vw + RT_M * 2, vh + RT_M * 2); gl.uniform2f(P.uR, w, h); gl.uniform3f(P.uSun, ...fx.uSun); gl.uniform3f(P.uSky, ...fx.uSky); gl.uniform3f(P.uSol, ...sol); gl.uniform1f(P.uT, R.clock % 4000);
    gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA); gl.bindVertexArray(this.vao[this.k]); gl.drawArrays(gl.POINTS, 0, n); gl.bindVertexArray(R.vao0);
  }
}
