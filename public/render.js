// Rendu WebGL2 : un seul lot d'instances par texture, caméra libre, des milliers d'orcs sans effort.
'use strict';
const F = 22, MAXI = 32000, CW = 408, CH = 508, CX = 10, CY = 8;   // planche des tours : 80 cases
const hex = {}; const rgb = h => hex[h] || (hex[h] = (h.length === 4 ? [1, 2, 3].map(i => parseInt(h[i] + h[i], 16)) : [1, 3, 5].map(i => parseInt(h.substr(i, 2), 16))).map(v => v / 255));
const FULL = [0, 0, 1, 1];

// Démarche de chaque monstre : 1 sur deux jambes, 2 à quatre pattes ou plus, 3 gélatine et vers ; second nombre : ampleur
const GAIT = { bete_boss: [2, .8], bete_grunt: [2, 1.15], bete_runner: [2, 1.2], bete_shield: [2, .7], bete_split: [3, .8], demon_runner: [2, 1.15], taureau_runner: [2, .8], taupe_split: [2, .7], taupe_runner: [3, 1.1], taupe_boss: [3, .9], orque_split: [3, 1], demon_split: [3, .9], elfe_split: [3, .8], orque_shaman: [1, .7], nain_shaman: [1, .5], elfe_shaman: [1, .5], mort_shaman: [1, .5], demon_shaman: [1, .5], taupe_shaman: [1, .5], bete_shaman: [1, .5], allie_fantome: [3, .6], allie_horreur: [3, .7], allie_drone: [0, 0] };
// La journée, d'une aube à l'autre : [moment, lumière rouge, verte, bleue]
const DAY = 300, SKY = [[0, 1.02, .8, .7], [.07, 1.1, .97, .84], [.2, 1.08, 1.05, .97], [.34, 1.07, 1.06, 1], [.5, 1.1, 1, .85], [.6, 1.06, .83, .68], [.67, .76, .65, .78], [.75, .57, .61, .78], [.92, .56, .61, .8], [1, 1.02, .8, .7]];

const under0 = e => e.fm === TAUPE && e.ug;

class Renderer {
  constructor(canvas) {
    this.cv = canvas; const gl = this.gl = canvas.getContext('webgl2', { alpha: false, antialias: false }); if (!gl) throw new Error('webgl2');
    this.data = new Float32Array(MAXI * F); this.k = 0; this.max = MAXI; this.corpses = []; this.parts = []; this.segs = []; this.stamps = []; this.shake = 0; this.frame = 0; this.clock = 0; this.calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
    this.cam = { x: 0, y: 0, z: 1 }; this.map = null; this.rows = new Int32Array(1); this.order = new Int32Array(MAXN); this.lost = false; this.wide();
    canvas.addEventListener('webglcontextlost', e => { e.preventDefault(); this.lost = true; });
    canvas.addEventListener('webglcontextrestored', () => { this.init(); this.lost = false; if (this.map) this.setMap(this.map); });
    this.init();
  }
  init() {
    const gl = this.gl, sh = (t, s) => { const o = gl.createShader(t); gl.shaderSource(o, s); gl.compileShader(o); if (!gl.getShaderParameter(o, gl.COMPILE_STATUS) && !gl.isContextLost()) throw new Error(gl.getShaderInfoLog(o)); return o; };
    const pr = gl.createProgram();
    gl.attachShader(pr, sh(gl.VERTEX_SHADER, `#version 300 es
layout(location=0) in vec4 aPos; layout(location=1) in float aRot; layout(location=2) in vec4 aUv; layout(location=3) in vec4 aTint; layout(location=4) in vec2 aMix; layout(location=5) in vec4 aFx; layout(location=6) in vec3 aG;
uniform vec3 uView; uniform vec3 uCam; uniform float uTime,uGb; flat out vec3 gg; flat out vec2 fl; out vec2 pw; out vec2 l; out vec4 t; out vec2 m; flat out vec4 r; flat out vec4 f;
void main(){ vec2 q=vec2(gl_VertexID&1,gl_VertexID>>1); float k=mod(aFx.w,8.); if(k>=1.&&k<4.) q=(q-.5)*1.16+.5; vec2 p=(q-.5)*aPos.zw; p.x+=aFx.x*p.y;
 gg=aG; fl=vec2(aPos.z<0.?-1.:1.,1.); if(k>=4.){ float gu=.5+.5*sin(uTime*.8-aPos.x*.0052-aPos.y*.0021+1.6*sin(aPos.y*.0043+uTime*.13)); gu=gu*gu*(.65+.35*sin(uTime*.31+aPos.x*.0009)); fl.y=gu; p.x+=(1.-q.y)*abs(aPos.w)*aFx.z*(gu*2.1+(.35+gu*.5)*sin(uTime*1.5+aPos.x*.011+aPos.y*.007)+(.14+.3*gu)*sin(uTime*3.7+aPos.x*.05+aPos.y*.03)); }
 float c=cos(aRot),s=sin(aRot); p=vec2(p.x*c-p.y*s,p.x*s+p.y*c)+aPos.xy;
 l=q; r=aUv; f=vec4(aFx.y,aFx.z,k,fract(aFx.w)); if(k>=4.) f=vec4(0.,0.,0.,k); m=aMix; t=aTint; if(aFx.w>=8.) m.x=-m.x; pw=p; p=(p-uCam.xy)*uCam.z*2./uView.xy; gl_Position=vec4(p.x,-p.y*uView.z,0,1); if(uGb>0.) gl_Position=aG.x<-1e6||abs(m.x)<.3?vec4(9.,9.,9.,1.):vec4(p.x,-p.y*uView.z,clamp(-(aG.x-uCam.y)/2200.,-.99,.99),1.); }`));
    // le balancement des jambes, des bras et du buste se fait ici : l'image est déformée en douceur, sans jamais changer de pose
    gl.attachShader(pr, sh(gl.FRAGMENT_SHADER, `#version 300 es
precision highp float; in vec2 l; in vec4 t; in vec2 m; flat in vec4 r; flat in vec4 f; flat in vec3 gg; flat in vec2 fl; in vec2 pw; uniform sampler2D uT,uT2,uN2; uniform vec3 uA,uCam; uniform float uGb,uTime,uLin,uKind; uniform vec3 uSunD; layout(location=0) out vec4 o; layout(location=1) out vec4 om;
vec4 tx(vec2 u,vec2 dx,vec2 dy){ return gg.z>.5?textureGrad(uT2,u,dx,dy):textureGrad(uT,u,dx,dy); }
void main(){ vec2 q=l; float ph=f.x,am=f.y;
 if(f.z>=1.){
  if(f.z<2.){ float d=q.x-f.w, sd=smoothstep(-.12,.12,d)*2.-1., k=smoothstep(.66,.97,q.y), a=smoothstep(.16,.36,abs(d))*smoothstep(.12,.3,q.y)*(1.-smoothstep(.66,.82,q.y));
   q.x+=am*(k*sd*sin(ph)*.085+(1.-k)*(1.-q.y)*sin(ph)*.022); q.y+=am*(k*max(0.,cos(ph)*sd)*.085+a*sin(ph)*sd*.03); }
  else if(f.z<3.){ float k=smoothstep(.5,.95,q.y), w=ph+q.x*8.; q.x+=am*k*sin(w)*.06; q.y+=am*(k*max(0.,cos(w))*.075+(1.-k)*sin(ph+q.x*3.2)*.022); }
  else { q.x+=am*sin(ph+q.y*4.5)*.03*(1.1-q.y); }
 }
 float sh=1.; if(f.z>=4.&&f.w<5.){ float m=smoothstep(.97,.6,q.y),k=.35+1.5*fl.y,h=pw.x*.021+pw.y*.013; vec2 a=vec2(sin(uTime*2.3+q.x*17.+q.y*11.+h),cos(uTime*1.9+q.x*13.-q.y*19.+h)),b=vec2(sin(uTime*5.1+q.x*53.-q.y*37.+h*3.),cos(uTime*4.6+q.x*41.+q.y*59.+h*2.)); q+=m*k*(a*.0062+b*.0021); sh=1.+m*(.05+.1*fl.y)*(a.x*.6+b.y*.7); }
 vec2 g=min(q,1.-q),R=r.zw-r.xy,uu=r.xy+R*clamp(q,0.,1.),dx=dFdx(l)*R,dy=dFdy(l)*R; vec4 c=tx(uu,dx,dy); c.rgb*=sh; if(f.z>=1.&&f.z<4.) c*=step(-.001,min(g.x,g.y));
 if(uGb>0.){ if(c.a<.42) discard; vec3 n; if(gg.z>.5) n=textureGrad(uN2,uu,dx,dy).rgb*2.-1.; else { vec2 e=R*.09; float x=textureLod(uT,uu+vec2(e.x,0.),3.).a-textureLod(uT,uu-vec2(e.x,0.),3.).a,y=textureLod(uT,uu+vec2(0.,e.y),3.).a-textureLod(uT,uu-vec2(0.,e.y),3.).a; vec3 w=vec3(.3,.6,.1); vec2 i=R*.022; float X=dot(textureLod(uT,uu+vec2(i.x,0.),1.).rgb-textureLod(uT,uu-vec2(i.x,0.),1.).rgb,w),Y=dot(textureLod(uT,uu+vec2(0.,i.y),1.).rgb-textureLod(uT,uu-vec2(0.,i.y),1.).rgb,w); n=vec3(-x*.9-X*.9,-y*.7-Y*.8+.25,.62); }
  n.x*=fl.x; n=normalize(n); o=vec4(n.xy,gg.x-uCam.y,gg.y); return; }
 if(f.w>=5.){ c*=smoothstep(1.,.66,q.y); c.rgb*=.86+.4*fl.y*(1.-q.y)+.14*(1.-q.y); }
 // matière : relief et brillance lus par lumiere.js. Végétal, roche, cristal (planche nature) ; monstre ; tour ou bâtiment
 om=vec4(0.); if(gg.z>.5){ vec3 n=textureGrad(uN2,uu,dx,dy).rgb*2.-1.; n.x*=fl.x; if(gg.z>1.5&&gg.z<2.5&&uKind<0.) c.rgb*=.5+vec3(1.15,.98,.74)*max(0.,dot(n,uSunD))*1.05; if(f.w>=5.) n=normalize(vec3(n.xy*.45,.9)); om=vec4(n.xy*.5+.5,gg.z<1.5?(f.w>=5.?.03:.06):gg.z<2.5?.24:.72,1.)*c.a; }
 else if(uKind>1.5){ float L=dot(c.rgb,vec3(.3,.6,.1)); vec2 e; vec3 n; if(uKind<2.5){ e=clamp(vec2(dFdx(L),-dFdy(L))*1.1,-.35,.35); n=vec3((q.x-.5)*1.5*fl.x-e.x*.8,(q.y-.35)*.9-e.y*.8,.75); }
  else { vec2 i=R*.0085; vec3 w=vec3(.3,.6,.1); float X=dot(textureLod(uT,uu+vec2(i.x,0.),1.).rgb-textureLod(uT,uu-vec2(i.x,0.),1.).rgb,w),Y=dot(textureLod(uT,uu+vec2(0.,i.y),1.).rgb-textureLod(uT,uu-vec2(0.,i.y),1.).rgb,w); vec2 j=R*.05; float x=textureLod(uT,uu+vec2(j.x,0.),3.).a-textureLod(uT,uu-vec2(j.x,0.),3.).a,y=textureLod(uT,uu+vec2(0.,j.y),3.).a-textureLod(uT,uu-vec2(0.,j.y),3.).a; n=vec3((-X*1.5-x*.8)*fl.x,-Y*1.5-y*.6+.3,.62); }
  float mx=max(c.r,max(c.g,c.b))/max(c.a,.01),sa=1.-min(c.r,min(c.g,c.b))/max(max(c.r,max(c.g,c.b)),.01); n=normalize(n); om=vec4(n.xy*.5+.5,uKind<2.5?.52+.12*(1.-sa):.62+.16*(1.-sa*.7),1.)*c.a*step(.3,abs(m.x)); }
 if(gg.z<.5&&uKind>-.5&&uKind<.5){ float A=c.a*abs(m.x)*(1.-m.y), Y=dot(mix(c.rgb/max(c.a,.01),t.rgb,t.a),vec3(.3,.6,.1)); om=vec4(.5,.6,.06,1.)*A*smoothstep(.35,.6,Y); }   // brume et fumée : ni pierre ni eau en dessous
 c.rgb*=mix(uA,vec3(1.),m.y); vec3 z=m.x<0.?t.rgb*dot(c.rgb,vec3(.34,.52,.14))*2.3:t.rgb*c.a; c.rgb=mix(c.rgb,z,t.a); c*=abs(m.x); if(uLin>0.&&c.a+m.y>.002){ float A=max(1e-3,max(c.a,max(c.r,max(c.g,c.b)))); c.rgb=pow(c.rgb/A,vec3(2.2))*A*(1.+m.y*uLin); } c.a*=1.-m.y; o=c; }`));
    gl.linkProgram(pr); gl.useProgram(pr); this.uView = gl.getUniformLocation(pr, 'uView'); this.uCam = gl.getUniformLocation(pr, 'uCam'); this.uA = gl.getUniformLocation(pr, 'uA'); this.uTime = gl.getUniformLocation(pr, 'uTime'); this.uGb = gl.getUniformLocation(pr, 'uGb'); this.uLin = gl.getUniformLocation(pr, 'uLin'); this.uKind = gl.getUniformLocation(pr, 'uKind'); this.uSunD = gl.getUniformLocation(pr, 'uSunD'); gl.uniform1i(gl.getUniformLocation(pr, 'uT2'), 9); gl.uniform1i(gl.getUniformLocation(pr, 'uN2'), 10); gl.uniform3f(this.uA, 1, 1, 1);
    this.vao0 = gl.createVertexArray(); gl.bindVertexArray(this.vao0); this.buf = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, this.buf); gl.bufferData(gl.ARRAY_BUFFER, this.data.byteLength, gl.DYNAMIC_DRAW);
    const attr = this.attr = (b = 0) => [[4, 0], [1, 4], [4, 5], [4, 9], [2, 13], [4, 15], [3, 19]].forEach(([n, o], i) => { gl.enableVertexAttribArray(i); gl.vertexAttribPointer(i, n, gl.FLOAT, false, F * 4, (o + b * F) * 4); gl.vertexAttribDivisor(i, 1); }); attr();
    this.vaoL = gl.createVertexArray(); gl.bindVertexArray(this.vaoL); this.bufL = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, this.bufL); attr(); this.vaoG = gl.createVertexArray(); gl.bindVertexArray(this.vaoG); this.bufG = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, this.bufG); attr(); this.lit = null;
    gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true); gl.enable(gl.BLEND); gl.clearColor(0, 0, 0, 0);
    if (!this.A) { this.A = buildAtlas(); this.S = this.A.S; const M = SPR.mobs, uv = n => { const s = M.s[n]; return s && [(s[0] + .5) / M.w, (s[1] + .5) / M.h, (s[0] + s[2] - .5) / M.w, (s[1] + s[3] - .5) / M.h, s[2] / s[3], s[4], s[5]]; };
      // une ligne par famille et par rôle : images, hauteur à l'écran, largeur, ancres
      const H = [25, 25, 31, 38, 60, 37, 122], mk = (n, h) => { const fr = uv(n) ? [uv(n)] : [0, 1, 2, 1].map(i => uv(n + '_' + i)), a = fr[0][4]; return { fr, g: GAIT[n] || (fr.length > 1 ? [0, 0] : [1, 1]), h: h * (a > 1.12 ? Math.pow(1.12 / a, .55) : 1) }; };
      this.mob = FAMS.map(f => ROLES.map((r, i) => mk(f.id + '_' + r, H[i] * (i === 6 ? 1 : i === 4 ? .82 : .72) * (f.fly ? 1.15 : 1)))); this.uSpr = {}; for (const k in UNIT_SPR) this.uSpr[k] = mk(UNIT_SPR[k][0], SUMMONS[k].size * 1.06); }
    for (const n in SPR.nat.s) { const s = SPR.deco.s[n] = SPR.nat.s[n], W = SPR.nat.w, H = SPR.nat.h, u = this.S[n] = [s[0] / W, s[1] / H, (s[0] + s[2]) / W, (s[1] + s[3]) / H]; u.nat = /^N(roche|ardoise|gres|glace|basalte|violet|rousse|escalier|pilier|poteau|caisse|panneau|corde|lezard|serpent|lapin)_/.test(n) ? 2 : /cristal/.test(n) ? 3 : 1; }
    this.fx = new Lumiere(gl); this.qual = this.qual || 'haute'; this.gdata = this.gdata || new Float32Array(MAXI * F); this.gy = NaN; this.gt = 0; this.gl_ = []; this.gk = 0; for (const [u, n] of [[9, 'nature'], [10, 'nature_n']]) { gl.activeTexture(gl.TEXTURE0 + u); this.tex(IMG[n], 0, 0, true); const e = gl.getExtension('EXT_texture_filter_anisotropic'); } gl.activeTexture(gl.TEXTURE0);
    this.atlas = this.tex(this.A.cv, 0, 0, true); this.mobT = this.tex(IMG.monstres, 0, 0, true); this.canT = this.tex(null, CW * CX, CH * CY, true); this.fbo = gl.createFramebuffer(); this.dec = this.zoneT = null; this.bigT = {}; this.big_ = new Set(); this.gpu = new Poussiere(gl); this.ground = new Ground(gl); this.pr = pr; this.forget();
  }
  tex(src, w, h, mip) {
    const gl = this.gl, t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, t);
    if (src) gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, src); else gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, w, h, 0, gl.RGBA, gl.UNSIGNED_BYTE, null);
    if (mip) gl.generateMipmap(gl.TEXTURE_2D); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, mip ? gl.LINEAR_MIPMAP_LINEAR : gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE); return t;
  }
  setMap(map) {
    const gl = this.gl; this.map = map; for (const t of [this.dec, this.zoneT]) if (t) gl.deleteTexture(t); this.ground.set(map); (this.bete = this.bete || new Faune()).set(map); this.bigs(() => { });
    this.dw = Math.min(2048, map.w); this.dh = Math.round(this.dw * map.h / map.w); this.dec = this.tex(null, this.dw, this.dh);
    this.corpses = []; if (this.sol === undefined) this.sol = .1;
    const z = mkCv(map.gw, map.gh), c = z.getContext('2d'), im = c.createImageData(map.gw, map.gh);
    for (let i = 0; i < map.build.length; i++) im.data.set(map.build[i] > 0 ? map.high[i] ? [255, 206, 70, 110] : [190, 255, 170, 95] : map.sdf[i] > 0 ? [10, 12, 8, 70] : map.rim[i] > 0 ? [8, 10, 8, 60] : [8, 10, 8, 140], i * 4);
    c.putImageData(im, 0, 0); this.zoneT = this.tex(z);
    this.rows = new Int32Array(map.h + 3); this.cam = { x: map.w / 2, y: map.h / 2, z: Math.min(this.cv.width / map.w, this.cv.height / map.h) || 1 }; this.clearDecals();
  }
  // textures des portes, des grottes et de la citadelle ; fn quand toutes sont là
  bigs(fn) { const L = [...new Set(this.ground.big.map(b => b[0]))]; let n = L.length; for (const k of L) { const go = () => { if (!this.bigT[k]) this.big_.add(this.bigT[k] = this.tex(IMG[k], 0, 0, true)); if (!--n) fn(); }; if (need(k, go)) go(); } }
  // Vue d'ensemble d'une carte, en image : vignettes du menu et mini-carte
  shot(map, W) {
    return new Promise(ok => {
      const G = this.ground, was = G.map, gl = this.gl; G.set(map); const names = G.big.map(b => b[0]), go = () => { const was = G.map;   // la carte affichée maintenant, pas celle du moment de la demande
        G.set(map); this.bigs(() => {
          const w = W * 2, h = Math.round(w * map.h / map.w), t = this.tex(null, w, h), cam = { x: map.w / 2, y: map.h / 2, z: w / map.w }; gl.bindFramebuffer(gl.FRAMEBUFFER, this.fbo); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, t, 0); gl.viewport(0, 0, w, h);
          this.wide(); const rv = G.riv; G.riv = []; G.draw(cam, w, h, -1); G.riv = rv; gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA); this.view(cam.x, cam.y, cam.z, w, h, -1); this.carpet([]); if (G.tO) { gl.blendFunc(gl.DST_COLOR, gl.ZERO); this.q(FULL, (map.gw - 1) * map.c / 2, (map.gh - 1) * map.c / 2, map.gw * map.c, map.gh * map.c, 0, 0, 0, 0, 0, 1, 0); this.flush(G.tO); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA); } G.cliffs(cam, w, h, -1); this.view(cam.x, cam.y, cam.z, w, h, -1); this.roches(); this.scenery(-1e9, 1e9, []);
          const px = new Uint8ClampedArray(w * h * 4); gl.readPixels(0, 0, w, h, gl.RGBA, gl.UNSIGNED_BYTE, px); gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.deleteTexture(t); for (let i = 3; i < px.length; i += 4) px[i] = 255;
          const a = mkCv(w, h); a.getContext('2d').putImageData(new ImageData(px, w, h), 0, 0); const b = mkCv(W, h >> 1), c = b.getContext('2d'); c.imageSmoothingQuality = 'high'; c.drawImage(a, 0, 0, b.width, b.height); if (was) G.set(was); ok(b);
        });
      }; loadAll([...new Set(names)]).then(go, () => ok(mkCv(W, W * map.h / map.w | 0))); if (was) G.set(was);
    });
  }
  // Décor et tours, du fond vers l'avant. T : tours déjà triées, avec leur fonction de dessin
  scenery(y0, y1, T) {
    const D = this.ground.deco, B = this.ground.big.map(b => ({ y: b[2] + (b[0][0] === 'c' ? 190 : 0), f: () => { this.flush(this.atlas); const t = this.bigT[b[0]]; if (!t) return; const w = b[4] ? -b.w : b.w; this.gy = b[2] + (b[0][0] === 'c' ? 60 : 0); this.gt = b.h * .2; this.q(FULL, b[1] + (.5 - b.ax) * w, b[2] + (.5 - b.ay) * b.h, w, b.h, 0, 0, 0, 0, 0, 1, 0); this.gy = NaN; this.flush(t); } }));
    const L = [...B, ...T].sort((a, b) => a.y - b.y); let k = 0, i = 0, e = D.length; while (i < e) { const m = i + e >> 1; if (D[m][2] < y0 - 30) i = m + 1; else e = m; }
    for (; i < D.length; i++) { const d = D[i]; if (d[2] > y1 + 190) break; while (k < L.length && L[k].y <= d[2]) L[k++].f(); if (!d.hid) this.prop(d); } while (k < L.length) L[k++].f(); this.flush(this.atlas);
  }
  // herbes, fougères et fleurs des bords, par-dessus la falaise et sous la horde
  roches() {
    for (const d of this.ground.brins) if (d[2] > this.y0 - 40 && d[2] < this.y1 + 40 && d[1] > this.x0 - 40 && d[1] < this.x1 + 40) this.prop(d); this.flush(this.atlas);
  }
  // un élément du décor, avec son ombre et le vent
  prop(d) {
    const s = SPR.deco.s[d[0]], h = d[3], w = d.w || h * s[2] / s[3], u = d[4] ? -w : w, v = d[6], big = h > 30 || d[5] ? 0 : 1; if (d[1] + w * 1.6 < this.x0 || d[1] - w * 1.6 > this.x1) return;
    if (!d[5]) { this.sp('shadow', d[1] + w * .05, d[2] + 1, w * (h > 70 ? this.rt ? .5 : .8 : 1), w * (this.rt ? .22 : .32), 0, '#000000', h > 70 ? .5 : .4); if (!big) this.cast(this.S[d[0]], d[1], d[2], u, h, s[4], .8); }
    const sway = d.sw === undefined ? d.sw = /^N?(roc|rousse|ardoise|gres|bas|pic|cri|cac|vio|glace|sou|port|trou|escalier|pilier|poteau|caisse|panneau|corde)/.test(d[0]) ? 0 : h > 70 ? /mort/.test(d[0]) ? .008 : .026 : d[0][1] === 'h' ? .15 : d[0][1] === 'f' && d[0][2] === 'l' ? .11 : .06 : d.sw; if (h > 13 && !d[5]) { this.gy = d[2]; this.gt = Math.min(46, w * (h > 70 ? .3 : .38)); } this.q(this.S[d[0]], d[1] + (.5 - s[4]) * u, d[2] + (.5 - s[5]) * h, u, h, d.rot || 0, v ? v[0] : 0, v ? v[1] : 0, v ? v[2] : 0, v ? v[3] : 0, 1, 0, 0, 0, sway, (v ? 8 : 0) + (sway ? h < 24 ? 5 : 4 : 0)); this.gy = NaN;
  }
  // ombre portée : la silhouette couchée du côté opposé au soleil
  cast(s, x, y, w, h, ax = .5, al = 1, ph = 0, am = 0, md = 0) { const S = this.sun; if (this.rt || !S || S.sh < .03) return; const H = h * S.sy; this.q(s, x + (.5 - ax) * w + S.sx * h / 2, y + H / 2 - 2, w, -H, 0, 0, 0, 0, 1, al * S.sh, 0, S.sx / S.sy, ph, am, md); }
  // tapis d'herbe : un lot fixe, refait seulement quand une rivière est creusée
  carpet(walls) {
    const gl = this.gl, G = this.ground, key = G.map.L.id + walls.map(w => w.id).join(); if (G.lowKey !== key) {
      G.lowKey = key; const V = walls, wet = d => V.some(w => { const dx = w.x2 - w.x1, dy = w.y2 - w.y1, u = Math.max(0, Math.min(1, ((d[1] - w.x1) * dx + (d[2] - w.y1) * dy) / (dx * dx + dy * dy))); return Math.hypot(d[1] - w.x1 - dx * u, d[2] - 3 - w.y1 - dy * u) < 27; });
      for (const d of G.deco) d.hid = V.length > 0 && wet(d); const keep = [this.data, this.k, this.x0, this.x1, this.y0, this.y1, this.sun]; this.max = G.low.length * 2 + 8; this.data = new Float32Array(this.max * F); this.k = 0; this.wide(); this.sun = null; for (const d of G.low) if (!V.length || !wet(d)) this.prop(d);
      gl.bindBuffer(gl.ARRAY_BUFFER, this.bufL); gl.bufferData(gl.ARRAY_BUFFER, this.data.subarray(0, this.k * F), gl.STATIC_DRAW); this.nLow = this.k; this.lowY = Float32Array.from({ length: this.k }, (_, i) => this.data[i * F + 1]); [this.data, this.k, this.x0, this.x1, this.y0, this.y1, this.sun] = keep; this.max = MAXI;
    }
    if (this.nLow) {   // rangé du haut vers le bas : seules les lignes à l'écran sont dessinées
      const Y = this.lowY, f = y => { let a = 0, b = Y.length; while (a < b) { const m = a + b >> 1; if (Y[m] < y) a = m + 1; else b = m; } return a; }, a = f(this.y0 - 45), n = f(this.y1 + 45) - a;
      if (n > 0) { gl.bindVertexArray(this.vaoL); gl.bindBuffer(gl.ARRAY_BUFFER, this.bufL); this.attr(a); gl.bindTexture(gl.TEXTURE_2D, this.atlas); gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, n); }
    } gl.bindVertexArray(this.vao0); gl.bindBuffer(gl.ARRAY_BUFFER, this.buf);
  }
  // position du soleil et couleur de la lumière à cette heure de la journée
  daylight() {
    const p = this.sol % 1; let i = 0; while (SKY[i + 1][0] < p) i++; const a = SKY[i], b = SKY[i + 1], u = (p - a[0]) / (b[0] - a[0]), c = [1, 2, 3].map(k => a[k] + (b[k] - a[k]) * u), night = p > .6 ? Math.min(1, (p - .6) / .12, (1 - p) / .06) : 0, d = Math.min(1, p / .64), al = Math.sin(d * Math.PI);
    const moon = p > .68 && p < .95, x = moon ? .5 : -Math.cos(d * Math.PI), z = moon ? .8 : .42 + al * .75, l = Math.hypot(x, .55, z), sh = moon ? .2 : Math.max(0, Math.min(1, Math.min(p / .05, (.65 - p) / .06))) * .42;
    // x : le soleil passe de gauche à droite ; les ombres tournent en face
    const rt = this.fx && this.fx.ok && !!QUAL[this.qual].px, az = moon ? [.62, .3] : [-.86, .52 - d * .78], ez = moon ? .8 : .36 + al * .3, m = Math.hypot(az[0], az[1], ez);
    return this.sun = { p, c, night, dir: rt ? [az[0] / m, az[1] / m, ez / m] : [x / l, -.55 / l, z / l], sx: Math.max(-1.15, Math.min(1.15, -x / z)), sy: Math.max(.26, Math.min(.62, .42 / z)), sh, gold: Math.max(rt ? .5 : 0, 1 - Math.abs(p - .55) / .13, 1 - Math.abs(p - .06) / .1) * (1 - night) };
  }
  clearDecals() { const gl = this.gl; this.parts.length = this.segs.length = this.stamps.length = 0; if (!this.dec) return; gl.bindFramebuffer(gl.FRAMEBUFFER, this.fbo); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, this.dec, 0); gl.clear(gl.COLOR_BUFFER_BIT); gl.bindFramebuffer(gl.FRAMEBUFFER, null); }

  // ---------- Planche des tours : une case par style et par étape ----------
  forget() { this.cans = new Map(); this.grow = new Map(); this.slots = []; for (let i = CX * CY - 1; i >= 0; i--) this.slots.push(i); this.canDirty = false; }
  cannon(t) {
    const s = cannonStage(t), k0 = t.lvl + ',' + t.ups.length + (t.sg && !t.sg[2] ? this.frame >> 4 : ''), sig = t.sg && t.sg[0] === k0 ? t.sg[1] : (t.sg = [k0, towerSig(t), !/0/.test(annexReady(t))])[1]; let c = this.cans.get(sig); if (c) { c.used = this.frame; return c; }
    if (!towerReady(t)) return s ? t.was && this.cans.get(t.was) || this.cannon({ lvl: 1, sty: null, ups: [], ess: [] }) : null;   // en attendant son image, la tour de base
    let slot = this.slots.pop(); if (slot === undefined) { let old = null, k = null; for (const [q, v] of this.cans) if (!old || v.used < old.used) { old = v; k = q; } this.cans.delete(k); slot = old.slot; }
    const z = towerSize(t), k = Math.min((CW - 8) / z.w, (CH - 8) / (z.h + z.d + 4), 4), g = (this.tmp || (this.tmp = mkCv(CW, CH))).getContext('2d'); g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, CW, CH); g.translate(4 - z.x0 * k, 4 + z.h * k); g.scale(k, k); drawTower(g, t); g.setTransform(1, 0, 0, 1, 0, 0);
    const gl = this.gl, x = slot % CX * CW, y = (slot / CX | 0) * CH, W = CW * CX, H = CH * CY; gl.bindTexture(gl.TEXTURE_2D, this.canT); gl.texSubImage2D(gl.TEXTURE_2D, 0, x, y, gl.RGBA, gl.UNSIGNED_BYTE, this.tmp);
    this.canDirty = true; c = { slot, uv: [(x + 1) / W, (y + 1) / H, (x + CW - 1) / W, (y + CH - 1) / H], w: (CW - 2) / k, h: (CH - 2) / k, ox: z.x0 - 3 / k, oy: -z.h - 3 / k, used: this.frame }; this.cans.set(sig, c); t.was = sig; return c;
  }
  // tour posée en x, y, grossie de k, écrasée de sq
  tower(t, x, y, k, sq, r, g, b, ta, al) { const c = this.cannon(t); if (!c) return; const w = c.w * k * (1 + sq * .5), h = c.h * k * (1 - sq); if (al === 1) { this.gy = y + 8 * k; this.gt = Math.min(60, c.w * k * .3); } this.q(c.uv, x + (c.ox + c.w / 2) * k * (1 + sq * .5), y + (c.oy + c.h / 2) * k * (1 - sq), w, h, 0, r, g, b, ta, al, 0); this.gy = NaN; }
  towerCast(t, x, y, k) { const c = this.cannon(t); if (c) this.cast(c.uv, x, y - 2, c.w * k, -c.oy * k, -c.ox / c.w, 1); }

  wide() { this.x0 = this.y0 = -1e9; this.x1 = this.y1 = 1e9; }
  // fx : cisaillement, phase, ampleur, mode (1 à 3 : démarches, 4 : vent, +8 : teinte qui garde le dessin)
  q(s, x, y, w, h, rot, r, g, b, ta, al, add, f0 = 0, f1 = 0, f2 = 0, f3 = 0) {
    const e = Math.abs(w) + Math.abs(h); if (!s || this.k >= this.max || x + e < this.x0 || x - e > this.x1 || y + e < this.y0 || y - e > this.y1) return;
    const d = this.data; let o = this.k++ * F;
    d[o++] = x; d[o++] = y; d[o++] = w; d[o++] = h; d[o++] = rot; d[o++] = s[0]; d[o++] = s[1]; d[o++] = s[2]; d[o++] = s[3]; d[o++] = r; d[o++] = g; d[o++] = b; d[o++] = ta; d[o++] = al; d[o++] = add; d[o++] = f0; d[o++] = f1; d[o++] = f2; d[o++] = f3; d[o++] = this.gy === this.gy ? this.gy : -1e7; d[o++] = this.gt; d[o++] = s.nat || 0; if (this.gy === this.gy) this.gn++;
  }
  sp(n, x, y, w, h, rot = 0, col = null, al = 1, add = 0, ta = 1) { const c = col ? rgb(col) : [1, 1, 1]; this.q(this.S[n] || this.S.ball, x, y, w, h, rot, c[0], c[1], c[2], col ? ta : 0, al, add); }
  seg(x1, y1, x2, y2, w, col, al, add) { this.sp('line', (x1 + x2) / 2, (y1 + y2) / 2, Math.hypot(x2 - x1, y2 - y1), w, Math.atan2(y2 - y1, x2 - x1), col, al, add); }
  view(cx, cy, z, w, h, flip) { const gl = this.gl; gl.useProgram(this.pr); gl.bindVertexArray(this.vao0); gl.bindBuffer(gl.ARRAY_BUFFER, this.buf); gl.viewport(0, 0, w, h); gl.uniform3f(this.uView, w, h, flip); gl.uniform3f(this.uCam, cx, cy, z); gl.uniform1f(this.uTime, this.clock); gl.uniform1f(this.uGb, 0); gl.uniform1f(this.uLin, this.lin || 0); const S = this.sun; gl.uniform1f(this.uKind, this.rt ? 0 : -1); if (S) gl.uniform3f(this.uSunD, ...S.dir); }
  flush(tex) { const gl = this.gl; if (!this.k) return;
    if (this.rt && this.gn) { const d = this.data, g = this.gdata; let k = this.gk; if (this.gn === this.k && k + this.k <= MAXI) { g.set(d.subarray(0, this.k * F), k * F); k += this.k; } else for (let i = 0, o = 0; i < this.k && k < MAXI; i++, o += F) if (d[o + 19] > -1e6) { g.set(d.subarray(o, o + F), k++ * F); } if (k > this.gk) this.gl_.push([tex, this.gk, k - this.gk]); this.gk = k; } this.gn = 0; if (this.rt) gl.uniform1f(this.uKind, this.lin ? 0 : tex === this.mobT ? 2 : tex === this.canT ? 3 : tex !== this.atlas && this.big_.has(tex) ? 4 : 0); gl.bindTexture(gl.TEXTURE_2D, tex); gl.bufferSubData(gl.ARRAY_BUFFER, 0, this.data.subarray(0, this.k * F)); gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, this.k); this.k = 0; }

  part(s, x, y, vx, vy, sz, life, col, o = {}) { if (this.parts.length < 2600 && x > this.x0 - 80 && x < this.x1 + 80 && y > this.y0 - 80 && y < this.y1 + 80) this.parts.push({ s, x, y, vx, vy, sz, life, T: life, col, gr: o.g || 0, grow: o.grow || 0, rot: o.rot || 0, vr: o.vr || 0, a: o.a || 1, add: o.add || 0, drag: o.drag || 0, ta: o.ta || (s === 'star' || s === 'ball' ? .8 : 1) }); }

  consume(sim) {   // transforme les événements de la simulation en particules
    const R = Math.random, up = w => w && w.lvl ? cannonReach(w) : 0; let dies = 0;
    for (const e of sim.fx) switch (e.k) {
      case 'die': {
        const c = e.fz ? '#bfeeff' : e.bu ? '#5a4030' : FAMS[e.fm].c[0], r = TYPES[e.ty].r;
        if (this.stamps.length < 160 && (e.ty === 6 || R() < .3)) this.stamps.push([e.x + e.vx * .04, e.y + 3, r * (2.6 + R() * 1.6), e.fz ? '#9cc4d8' : FAMS[e.fm].c[1]]);
        if (!under0(e) && this.corpses.length < 420) { const S = this.mob[e.fm][e.ty], f = S.fr[0]; this.corpses.push({ f, x: e.x, y: e.y, h: S.h, w: S.h * f[4], dir: (e.vx || 0) < 0 ? 1 : -1, t: 0, vx: (e.vx || 0) * .35, fly: e.fm === DRAGON ? 34 + r * 2 : 0, c: e.fz ? [.6, .88, 1, .6] : e.bu ? [.1, .06, .04, .7] : [.3, .1, .06, .25] }); }
        if (dies++ < 60) { this.part('pop', e.x, e.y - r * 2, 0, 0, r * 5, .16, c, { rot: R() * 6, a: .8 }); for (let i = 0, n = e.ty === 6 ? 60 : r > 6 ? 9 : 2; i < n; i++) { const a = R() * TAU, v = 40 + R() * (e.ty === 6 ? 260 : 80); this.part('dot', e.x, e.y, Math.cos(a) * v + e.vx * .5, Math.sin(a) * v - 40 + e.vy * .5, r * (.5 + R() * .6), .35 + R() * .25, c, { g: 260 }); } }
        if (e.ty === 6) { this.shake = 9; this.part('ring', e.x, e.y, 0, 0, 20, .5, '#ffe08a', { grow: 420 }); this.part('glow', e.x, e.y - 30, 0, 0, 260, .5, '#ffd9a0', { add: 1 }); } break;
      }
      case 'jaillit': for (let i = 0; i < 5; i++) this.part('ball', e.x, e.y, (R() - .5) * 60, -60 - R() * 60, 4 + R() * 3, .5, '#cfeef0', { g: 300, a: .8 }); break;
      case 'croque': this.shake = Math.max(this.shake, 3); for (let i = 0; i < 14; i++) { const a = R() * TAU; this.part('ball', e.x, e.y - 4, Math.cos(a) * 90, Math.sin(a) * 40 - 110, 4 + R() * 5, .7, this.ground.look.soil, { g: 420 }); } for (let i = 0; i < 5; i++) this.part('fume', e.x + (R() - .5) * 40, e.y, (R() - .5) * 60, -20, 26, .8, this.ground.look.soil, { a: .6, grow: 34 }); break;
      case 'eclair': { let x = e.x + (R() - .5) * 160, y = e.y - 620; const n = 11, x0 = x; for (let i = 1; i <= n; i++) { const X = i < n ? x0 + (e.x - x0) * i / n + (R() - .5) * 60 : e.x, Y = e.y - 620 + 620 * i / n; this.segs.push({ x, y, x2: X, y2: Y, life: .22, T: .22, c: '#cfe4ff', w: 22 }, { x, y, x2: X, y2: Y, life: .18, T: .18, c: '#ffffff', w: 8 }); x = X; y = Y; } this.flash = .35; this.part('glow', e.x, e.y - 10, 0, 0, 240, .3, '#dcebff', { add: 1 }); break; }
      case 'jam': for (let i = 0; i < 8; i++) this.part('star', e.x, e.y - 20, (R() - .5) * 140, -40 - R() * 90, 11, .5, '#ffe27a', { g: 200, add: .7 }); break;
      case 'quake': this.shake = Math.max(this.shake, 11); for (let i = 0; i < 40; i++) this.part('fume', this.x0 + R() * (this.x1 - this.x0), this.y0 + R() * (this.y1 - this.y0), 0, -30 - R() * 30, 20, .9, '#a08a6a', { a: .5, grow: 26 }); break;
      case 'sky': this.shake = Math.max(this.shake, 6); break;
      case 'rise': this.part('glow', e.x, e.y, 0, -10, 40, .6, '#7dffa0', { add: .8 }); for (let i = 0; i < 4; i++) this.part('fume', e.x + (R() - .5) * 14, e.y, 0, -30 - R() * 20, 13, .6, '#8fd8a0', { a: .6, grow: 12 }); break;
      case 'boom': { this.gpu.jet(e.x, e.y, 6, 3, Math.min(70, 14 + e.r * .7), e.r * .3); this.gpu.jet(e.x, e.y, 2, 2, Math.min(60, 10 + e.r * .6), e.r * .6); this.gpu.jet(e.x, e.y, 3, 7, Math.min(40, 6 + e.r * .4), e.r * .4); this.part('glow', e.x, e.y, 0, 0, e.r * 3.2, .22, '#fff0c0', { add: 1 }); this.part('ring', e.x, e.y, 0, 0, e.r * .7, .28, '#fff3d8', { grow: e.r * 6, a: .55 }); if (this.stamps.length < 500 && e.r > 26) this.stamps.push([e.x, e.y, e.r * 1.5, '#17100b']);
        for (let i = 0, n = Math.min(9, 3 + e.r / 12); i < n; i++) { const a = R() * TAU, d = R() * e.r * .55; this.part('fume', e.x + Math.cos(a) * d, e.y + Math.sin(a) * d * .8 - 6, Math.cos(a) * 30, -26 - R() * 40, e.r * (.7 + R() * .5), .7 + R() * .5, '#2c2622', { drag: 1.5, rot: R() * 6, a: .55, grow: e.r * .5 }); }
        for (let i = 0, n = Math.min(14, 5 + e.r / 6); i < n; i++) { const a = R() * TAU, d = R() * e.r * .6; this.part('puff', e.x + Math.cos(a) * d, e.y + Math.sin(a) * d * .85, Math.cos(a) * 60, Math.sin(a) * 45 - 26, e.r * (.5 + R() * .55), .24 + R() * .26, i % 3 ? e.c : '#ffe9a8', { drag: 3, rot: R() * 6, a: .9, add: .75 }); }
        for (let i = 0; i < 7; i++) { const a = R() * TAU, v = 90 + R() * 190; this.part('dot', e.x, e.y - 4, Math.cos(a) * v, Math.sin(a) * v - 70, 3 + R() * 2, .5, '#ffcf7a', { g: 380, add: .7 }); } if (e.r > 60) this.shake = Math.max(this.shake, 7); break; }
      case 'combo': this.part('glow', e.x, e.y, 0, 0, 200, .45, e.c, { add: 1 }); this.part('ring', e.x, e.y, 0, 0, 40, .55, e.c, { grow: 330 }); for (let i = 0; i < 16; i++) { const a = i / 16 * TAU; this.part('star', e.x + Math.cos(a) * 18, e.y + Math.sin(a) * 12, Math.cos(a) * 170, Math.sin(a) * 120 - 40, 15, .6, i % 2 ? '#ffffff' : e.c, { drag: 2.4, add: .8 }); } break;
      case 'ring': this.part(e.frost ? 'ring' : 'ring', e.x, e.y, 0, 0, e.r * .5, .32, e.c, { grow: e.r * 4.7, a: e.a }); if (e.frost) for (let i = 0; i < 9; i++) { const a = R() * TAU, d = e.r * (.4 + R() * .6); this.part('star', e.x + Math.cos(a) * d, e.y + Math.sin(a) * d, 0, -14, 7, .5, '#e9fbff', { vr: 4, a: .9 }); } break;
      case 'flame': if (e.fix) { this.jet(e); break; } for (let i = 0; i < 5; i++) { const a = e.a + (R() - .5) * 1.7 * e.arc, v = e.r * (1.9 + R() * .7), h = up(e.w); this.part('puff', e.x, e.y - h, Math.cos(a) * v, Math.sin(a) * v + h / .4, 9 + R() * 7, .4, i === 4 ? '#fff2c8' : e.c, { grow: 62, a: .8, rot: R() * 6, add: .7 }); } break;
      case 'wind': for (let i = 0; i < 2; i++) { const a = e.a + (R() - .5) * 1.8 * e.arc, v = e.r * 2.6; this.segs.push({ x: e.x, y: e.y - up(e.w), vx: Math.cos(a) * v, vy: Math.sin(a) * v + up(e.w) / .32, len: 24, life: .32, T: .32, c: i ? '#ffffff' : e.c, w: 6 }); } break;
      case 'bolt': if (e.t) { e.pts[0] = [e.t.x, e.t.y - up(e.t)]; this.part('glow', e.t.x, e.t.y - up(e.t), 0, 0, 46, .16, e.c, { add: 1 }); } for (let q = 1; q < e.pts.length; q++) { let [x, y] = e.pts[q - 1]; const [X, Y] = e.pts[q], n = Math.max(2, Math.hypot(X - x, Y - y) / 11 | 0), x0 = x, y0 = y; for (let i = 1; i <= n; i++) { const j = i < n ? 7 : 0, nx = x0 + (X - x0) * i / n + (R() - .5) * j, ny = y0 + (Y - y0) * i / n + (R() - .5) * j; this.segs.push({ x, y, x2: nx, y2: ny, life: .13, T: .13, c: e.c || '#ffe95c', w: 9 }); x = nx; y = ny; } this.part('glow', X, Y, 0, 0, 22, .12, e.c || '#fff6b0', { add: 1 }); } break;
      case 'beam': if (e.t) { e.x = e.t.x; e.y = e.t.y - up(e.t); this.part('glow', e.x, e.y, 0, 0, 44 + e.w * 2, .18, e.c, { add: 1 }); } this.segs.push({ x: e.x, y: e.y, x2: e.x2, y2: e.y2, life: .16, T: .16, c: e.c, w: e.w * 2.2 }, { x: e.x, y: e.y, x2: e.x2, y2: e.y2, life: .12, T: .12, c: '#ffffff', w: e.w }); break;
      case 'orbital': this.segs.push({ x: e.x, y: e.y - 900, x2: e.x, y2: e.y, life: .3, T: .3, c: e.c || '#6df7ff', w: e.r * 1.6 }, { x: e.x, y: e.y - 900, x2: e.x, y2: e.y, life: .25, T: .25, c: '#ffffff', w: e.r * .7 }); this.part('glow', e.x, e.y, 0, 0, e.r * 3.4, .3, '#b9fbff', { add: 1 }); this.part('ring', e.x, e.y, 0, 0, e.r, .3, e.c || '#6df7ff', { grow: e.r * 5 }); break;
      case 'summon': for (let i = 0; i < 6; i++) { const a = i / 6 * TAU; this.part('star', e.x + Math.cos(a) * 8, e.y + Math.sin(a) * 6 - 6, Math.cos(a) * 26, Math.sin(a) * 18 - 16, 7, .5, e.c, { vr: 4 }); } this.part('ring', e.x, e.y, 0, 0, 5, .35, e.c, { grow: 60, a: .8 }); break;
      case 'slash': for (const s of [-1, 1]) this.segs.push({ x: e.x - e.r * .7, y: e.y - s * e.r * .5, x2: e.x + e.r * .7, y2: e.y + s * e.r * .5, life: .18, T: .18, c: '#ffffff', w: 9 }); break;
      case 'crit': if (R() < .4) this.part('star', e.x, e.y - 6, 0, -40, 12, .3, '#ffd23e', { vr: 6 }); break;
      case 'steam': if (R() < .3) this.part('puff', e.x, e.y, 0, -30, 12, .4, '#fff', { a: .6 }); break;
      case 'gold': for (let i = 0; i < Math.min(6, e.g); i++) this.part('ball', e.x, e.y, (R() - .5) * 90, -90 - R() * 60, 9, .6, '#ffd23e', { g: 320, tint: 1 }); break;
      case 'level': if (e.lvl > 3) { this.shake = Math.max(this.shake, Math.min(10, 2 + e.lvl * .7)); for (let i = 0; i < 14; i++) { const a = i / 14 * TAU; this.part('fume', e.x + Math.cos(a) * 24, e.y + Math.sin(a) * 14, Math.cos(a) * 110, Math.sin(a) * 60, 16 + e.lvl, .6, '#e8dcc0', { drag: 3, a: .85 }); } } for (let i = 0; i < 12; i++) { const a = i / 12 * TAU; this.part('star', e.x, e.y, Math.cos(a) * 90, Math.sin(a) * 90 - 20, 13, .5, i % 2 ? '#fff6d0' : e.col, { vr: 5, drag: 2 }); } this.part('ring', e.x, e.y, 0, 0, 24, .45, e.col, { grow: e.mut ? 330 : 130 }); if (e.mut) { this.part('glow', e.x, e.y, 0, 0, 170, .4, e.col, { add: 1 }); for (let i = 0; i < 16; i++) { const a = R() * TAU, v = 60 + R() * 150; this.part('puff', e.x, e.y, Math.cos(a) * v, Math.sin(a) * v, 20, .55, i % 3 ? e.col : '#ffffff', { drag: 3, a: .9 }); } } break;
      case 'medal': for (let i = 0; i < 6; i++) this.part('star', e.x + (R() - .5) * 26, e.y - 16, (R() - .5) * 40, -70 - R() * 40, 14, .8, '#ffd23e', { vr: 4, g: 90 }); break;
      case 'chaud': this.part('puff', e.x + (R() - .5) * 16, e.y, 0, -34, 20 + 16 * (1 - e.a), .8, e.a < .4 ? '#ff6a3a' : '#ffb27a', { a: .75 }); break;   // tour en surchauffe
      case 'puff': if (R() < .7) { this.part('puff', e.x, e.y, 0, -22, 22, .35, e.c, { a: .85 }); this.part('star', e.x, e.y, 0, -50, 9, .4, '#ffffff', { vr: 6 }); } break;
      case 'geyser': for (let i = 0; i < 16; i++) { const a = R() * TAU, d = R() * e.r * .6; this.part('puff', e.x + Math.cos(a) * d, e.y + Math.sin(a) * d * .7, Math.cos(a) * 25, -120 - R() * 190, e.r * (.35 + R() * .3), .45 + R() * .3, i % 3 ? e.c : '#ffffff', { g: 330, a: .85, rot: R() * 6 }); } this.part('ring', e.x, e.y, 0, 0, e.r, .3, '#ffffff', { grow: e.r * 5, a: .8 }); break;
      case 'leak': if (dies++ < 90) this.part('pop', e.x, e.y, 0, 0, 34, .15, '#ff5a4a', { rot: R() * 6 }); this.shake = Math.max(this.shake, 2.2); break;
      case 'shot': if (/obus|mortier|boulet|lourd/.test(e.ch)) { const h = up(e.w), c = Math.cos(e.a), n = Math.sin(e.a); this.gpu.jet(e.x + c * 9, e.y + n * 6, h, 3, 7, 3, c * 260, n * 200); this.gpu.jet(e.x + c * 12, e.y + n * 8, h, 5, 5, 5, c * 120, n * 90); } if (e.ch === 'obus' || e.ch === 'mortier' || e.ch === 'boulet' && R() < .4) for (let i = 0; i < 4; i++) { if (!i) this.part('glow', e.x + Math.cos(e.a) * 9, e.y - up(e.w) + Math.sin(e.a) * 6, 0, 0, 40 + (e.w ? cannonLevel(e.w) * 2.4 : 0), .12, '#ffdf9a', { add: 1 }); this.part('fume', e.x + Math.cos(e.a) * 9, e.y - up(e.w) + Math.sin(e.a) * 6, Math.cos(e.a) * 60 + (R() - .5) * 40, Math.sin(e.a) * 50 - 14, 14 + (e.w ? cannonLevel(e.w) * .9 : 0), .5, '#d8d0c4', { a: .6, grow: 34 }); } break;
    }
    sim.fx.length = 0;
  }

  // Zones au sol : chaque sorte a sa silhouette et ses particules
  zone(z, t) {
    const R = Math.random, a = Math.min(1, z.life * 2.5) * Math.min(1, (z.T - z.life) * 6 + .3), d = z.r * 2.3, c = z.c || '#ffffff', v = Math.abs(z.x * 7 + z.y | 0) % 3, pool = (col, al, k = 1) => this.sp('pool' + v, z.x, z.y, d * k * 1.12, d * .86 * k * 1.12, 0, col, al * a);
    const at = (s, sz, life, col, vy, o) => this.part(s, z.x + (R() - .5) * z.r * 1.5, z.y + (R() - .5) * z.r * 1.25, 0, vy, sz, life, col, o);
    let over = 0; for (const o of this.zoneL) { if (o === z) break; if (o.k === z.k && (o.x - z.x) ** 2 + (o.y - z.y) ** 2 < z.r * z.r) over++; } const thin = 1 / (1 + over * 1.2);   // les flaques empilées ne s'additionnent pas
    switch (z.k) {
      case 'vortex': this.sp('glow', z.x, z.y, d * 1.5, d * 1.5, 0, c, a * .7); this.sp('swirl', z.x, z.y, d * 1.15, d * 1.15, -t * 7, c, a, 0, .3); break;
      case 'tornado': case 'firenado': break;   // dessinées par-dessus la horde
      case 'wave': break;
      case 'meteor': { const u = 1 - z.life / z.T; this.sp('dot', z.x, z.y, d * (.25 + u * .7), d * (.2 + u * .55), 0, '#1a0d08', .2 + u * .3); this.sp('ring', z.x, z.y, d * (1.5 - u * .5), d * (1.3 - u * .45), 0, c, .8); break; }
      case 'fire': this.sp('splat' + (v & 3), z.x, z.y, d * 1.25, d, 0, '#140c08', a * .7); this.sp('fissure', z.x, z.y, d * 1.1, d * .95, 0, '#ff7a1a', a * (.7 + Math.sin(t * 9 + z.x) * .2), .8); this.sp('glow', z.x, z.y, d * 1.7, d * 1.35, 0, c, a * .5, 1);
        for (let i = 0, n = Math.min(9, 3 + z.r / 9 | 0); i < n; i++) { const q = i * 2.4 + z.x, m = z.r * Math.sqrt((i + .5) / n) * .85, h = (15 + (i * 7 % 5) * 3 + z.r * .16) * (.8 + Math.sin(t * 11 + i * 2.1) * .22), x = z.x + Math.cos(q) * m, y = z.y + Math.sin(q) * m * .8; this.sp('flame', x, y - h * .42, h * .72, h, Math.sin(t * 8 + i) * .12, c, a * .9, .75); this.sp('flame', x, y - h * .26, h * .4, h * .62, 0, '#ffe08a', a * .9, .85); } if (R() < .12) at('fume', 16, .9, '#2c2622', -46, { a: .4, grow: 18 }); break;
      case 'lava': pool('#1d0d08', .95, 1.1); pool('#c02a08', 1, .98); this.sp('fissure', z.x, z.y, d, d * .86, 0, '#ffd23e', a * (.75 + Math.sin(t * 4 + z.x) * .25), .6); this.sp('glow', z.x, z.y, d * 1.7, d * 1.4, 0, '#ff5a1a', a * .55, 1); if (R() < .3) at('ball', 6, .5, '#ffb52e', -80, { g: 260, add: .6 }); if (R() < .12) at('fume', 14, .9, '#2c2622', -40, { a: .5, grow: 14 }); break;
      case 'acid': pool(shade(c, -.7), .8 * thin, 1.04); pool(shade(c, -.22), .55 * thin, .93); this.sp('glow', z.x, z.y, d * 1.3, d * 1.1, 0, c, a * .16 * thin, 1); if (R() < .2) at('ball', 4 + R() * 4, .45, c, -16, { grow: 5 }); if (R() < .05) at('fume', 16, .8, c, -26, { a: .3, grow: 14 }); break;
      case 'water': pool('#1c4a7a', .62, 1.05); pool(c, .5, .98); for (const o of [0, .5]) { const u = (t * .7 + o) % 1; this.sp('ring', z.x, z.y, d * u, d * .8 * u, 0, '#e8f6ff', a * .4 * (1 - u)); } if (R() < .15) at('dot', 4, .35, '#d8f1ff', -50, { g: 260 }); break;
      case 'mud': pool('#2a1c10', .85, 1.06); pool(shade(c, -.25), .85, .95); if (R() < .08) at('ball', 7, .5, '#6a4e30', -8, { grow: 8 }); break;
      case 'thorn': pool('#1c2c12', .55); for (let i = 0; i < 7; i++) { const q = i * 2.4 + z.r, m = z.r * (.25 + (i % 4) * .2), s = 24 + (i % 3) * 5; this.sp('prop_pics', z.x + Math.cos(q) * m, z.y + Math.sin(q) * m * .8 - 6, s * 1.5, s * .8, Math.sin(t * 2 + i) * .05, c, a, 0, .4); } break;
      case 'spore': break;
      case 'rad': pool('#141c0c', .6 * thin, 1.03); this.sp('fissure', z.x, z.y, d, d * .86, 0, c, a * (.7 + Math.sin(t * 6) * .2) * thin, .6); this.sp('glow', z.x, z.y, d * 1.3, d * 1.05, 0, c, a * (.2 + Math.sin(t * 6) * .06) * thin, .8); if (R() < .2 * thin) at('star', 9, .6, c, -34, { add: .8 }); break;
      case 'ice': this.sp('ice', z.x, z.y, d * 1.1, d * .94, 0, c, a * .85); for (let i = 0; i < 5; i++) { const q = i * 1.9 + z.r, h = 17 + (i * 5 % 3) * 5; this.sp('prop_cristaux', z.x + Math.cos(q) * z.r * .72, z.y + Math.sin(q) * z.r * .56 - h * .35, h * .8, h, 0, '#bfeaff', a, 0, .55); } if (R() < .12) at('star', 8, .5, '#ffffff', -10, { add: .6 }); break;
      case 'oil': pool('#120c10', .74, 1.04); this.sp('glow', z.x - z.r * .3, z.y - z.r * .25, z.r * .9, z.r * .4, -.3, '#8a78a8', a * .35, .5); this.sp('ring', z.x + z.r * .15, z.y + z.r * .1, z.r * 1.1, z.r * .75, .2, '#5a8a9a', a * .22, .5); this.sp('ring', z.x + z.r * .1, z.y + z.r * .08, z.r * .7, z.r * .45, .2, '#a06a9a', a * .22, .5); break;
      default: pool(c, .6);
    }
  }
  zoneTop(z, t) {
    const a = Math.min(1, z.life * 2.5) * Math.min(1, (z.T - z.life) * 6 + .3), c = z.c || '#ffffff', R = Math.random, d = z.r * 2.3;
    if (z.k === 'tornado' || z.k === 'firenado') {
      const f = z.k === 'firenado'; this.sp('shadow', z.x, z.y, d * .9, d * .45, 0, '#000000', a * .5); if (f) this.sp('glow', z.x, z.y - z.r, d * 1.8, d * 1.9, 0, '#ff6a1a', a * .35, 1);
      for (let i = 0; i < 7; i++) { const u = i / 6, w = z.r * (.45 + u * 1.45), x = z.x + Math.sin(t * 6 + i * .8) * (3 + u * 9), y = z.y - u * z.r * 1.7; this.sp('puff', x, y, w * 1.25, w * .62, t * 5 + i, f ? i % 2 ? '#ff9a2a' : '#d8481a' : i % 2 ? '#d8d2c0' : c, a * (f ? .4 : .42), f ? .3 : 0); this.sp('ring', x, y, w * 1.1, w * .42, 0, f ? '#ffc060' : '#ffffff', a * .24, f ? .4 : 0); }
      if (R() < .6) { const q = t * 9 % TAU; this.part(f ? 'puff' : 'dot', z.x + Math.cos(q) * z.r, z.y + Math.sin(q) * z.r * .5, -Math.sin(q) * 90, -60, f ? 12 : 5, .4, f ? '#ff9a3c' : '#d9c79a'); }
    } else if (z.k === 'wave') {
      const l = Math.hypot(z.vx, z.vy) || 1, nx = z.vx / l, ny = z.vy / l, ang = Math.atan2(ny, nx), n = 7;
      for (const [off, w, col, al] of [[-16, 26, c, .45], [-6, 30, c, .85], [6, 17, '#ffffff', .9]]) for (let i = 0; i < n; i++) { const u = (i / (n - 1) - .5) * 2, b = off - u * u * z.r * .35 + Math.sin(t * 9 + i) * 2; this.sp(w === 30 ? 'puff' : 'dot', z.x + nx * b - ny * u * z.r * 1.15, z.y + ny * b + nx * u * z.r * 1.15, w * (1.25 - u * u * .4), w * (1.25 - u * u * .4), ang, col, al * a); }
      if (R() < .7) { const u = (R() - .5) * 2; this.part('dot', z.x + nx * 10 - ny * u * z.r, z.y + ny * 10 + nx * u * z.r, nx * 70, ny * 70 - 50, 6, .35, '#e6f6ff', { g: 220 }); }
    } else if (z.k === 'spore') {
      for (let i = 0; i < 6; i++) { const q = i * 1.05 + t * .5, m = z.r * (i ? .55 : 0); this.sp('puff', z.x + Math.cos(q) * m, z.y + Math.sin(q) * m * .8 - 5, z.r * 1.15, z.r, i + t * .3, c, a * .3); }
      if (R() < .4) this.part('dot', z.x + (R() - .5) * z.r * 1.6, z.y + (R() - .5) * z.r * 1.3, (R() - .5) * 20, -18, 5, .7, R() < .5 ? '#fff7b0' : c);
    } else if (z.k === 'meteor') {
      const u = z.life / z.T, x = z.x + u * 260, y = z.y - u * 520, s = z.r * .95; this.sp('glow', x, y, s * 2.6, s * 2.6, 0, c, .9, .6); this.sp('orb_roche', x, y, s * 1.5, s * 1.1, t * 6, '#ff6a1a', 1, 0, .3);
      this.part('puff', x + 8, y - 14, 40, -60, s * .7, .3, R() < .5 ? '#ffd25a' : c, { a: .85, add: .7 });
    }
  }

  draw(sim, dt, ui) {
    if (this.lost || !this.map) return;
    const gl = this.gl, cv = this.cv, t = sim.time, R = Math.random, M = this.map; this.frame++; this.clock += dt; this.sol += dt / DAY; const sun = this.daylight();
    // traces au sol, dans une texture persistante qui s'efface doucement
    if (this.stamps.length || this.frame % 10 === 0) {
      this.wide(); gl.bindFramebuffer(gl.FRAMEBUFFER, this.fbo); this.view(M.w / 2, M.h / 2, this.dw / M.w, this.dw, this.dh, -1);
      if (this.frame % 10 === 0) { gl.blendEquation(gl.FUNC_REVERSE_SUBTRACT); gl.blendFunc(gl.ONE, gl.ONE); this.sp('white', M.w / 2, M.h / 2, M.w * 1.1, M.h * 1.1, 0, '#ffffff', 2.2 / 255); this.flush(this.atlas); gl.blendEquation(gl.FUNC_ADD); }
      gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
      for (const s of this.stamps) this.sp('splat' + (R() * 4 | 0), s[0], s[1], s[2], s[2] * .75, R() * 6, s[3], .5); this.stamps.length = 0; this.flush(this.atlas);
      gl.bindFramebuffer(gl.FRAMEBUFFER, null);
    }
    this.shake = this.shake > .3 ? this.shake * .86 : 0; const sk = this.calm ? 0 : this.shake, z = this.cam.z, cx = this.cam.x + (R() - .5) * sk, cy = this.cam.y + (R() - .5) * sk;
    this.rt = this.fx.ok && !!QUAL[this.qual].px; this.lin = 0; this.gk = this.gn = 0; this.gl_.length = 0; this.out = this.rt ? this.fx.scene(cv.width, cv.height).f : null; gl.bindFramebuffer(gl.FRAMEBUFFER, this.out);
    gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA); this.view(cx, cy, z, cv.width, cv.height, 1); gl.clear(gl.COLOR_BUFFER_BIT); gl.uniform3f(this.uA, 1, 1, 1);
    const x0 = this.x0 = cx - cv.width / 2 / z, x1 = this.x1 = cx + cv.width / 2 / z, y0 = this.y0 = cy - cv.height / 2 / z, y1 = this.y1 = cy + cv.height / 2 / z;
    const layer = (T, w, h, ox = 0) => { this.q(FULL, w / 2 + ox, h / 2 + ox, w, h, 0, 0, 0, 0, 0, 1, 0); this.flush(T); }, gr = this.ground;
    gr.pbr = this.rt; gr.time = this.clock; gr.sun = sun.dir; gr.skyC = [.45 + sun.c[0] * .3, .55 + sun.c[1] * .3, .66 + sun.c[2] * .28]; gr.rivers(sim.walls, this.clock);
    gr.draw(this.cam2 = { x: cx, y: cy, z }, cv.width, cv.height, 1); this.view(cx, cy, z, cv.width, cv.height, 1); if (ui.placing) layer(this.zoneT, M.gw * M.c, M.gh * M.c, -M.c / 2); layer(this.dec, M.w, M.h); this.carpet(sim.walls); if (!this.rt && gr.tO) { gl.blendFunc(gl.DST_COLOR, gl.ZERO); layer(gr.tO, M.gw * M.c, M.gh * M.c, -M.c / 2); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA); } gr.cliffs(this.cam2, cv.width, cv.height, 1); this.view(cx, cy, z, cv.width, cv.height, 1); this.roches(); if (dt && !this.calm) this.bete.step(Math.min(dt, .05), sim.towers); this.bete.draw(this); this.flush(this.atlas);
    this.under = []; this.over = []; const extra = []; for (const w of sim.walls) this.wall(w, extra, ui, dt, sim);
    if (ui.paths) this.paths(ui.paths);
    this.zoneL = sim.zones; for (const o of sim.zones) if (o.x + o.r * 3 > x0 && o.x - o.r * 3 < x1 && o.y + o.r * 3 > y0 && o.y - o.r * 3 < y1) this.zone(o, t); if (ui.placing) for (const c of M.caves) for (const [d, a] of [[2, .75], [1.96, .3]]) this.sp('range', c.x, c.y, M.safe * d, M.safe * d, 0, '#ff3b2e', a); if (ui.placing) for (const w of sim.towers) this.sp('range', w.x, w.y, cannonZone(w) * 2, cannonZone(w) * 2, 0, '#ff5a3a', .5);
    // monstres visibles, triés de haut en bas ; les volants passent ensuite, au-dessus de tout
    const n = sim.n, { X, Y, VX, VY, TY, FM, R: RA, AGE, FL, BU, SL, AC, ST, MK, FE, PE, UP, PH, HP, MH, RX, RY, RG, RF } = sim, rn = this.rows, od = this.order, last = rn.length - 2, X0 = x0 - 70, X1 = x1 + 70, Y0 = y0 - 20, Y1 = y1 + 150, fly = this.fly || (this.fly = new Int32Array(MAXN)); let nv = 0, nf = 0; rn.fill(0);
    const vis = i => RX[i] > X0 && RX[i] < X1 && RY[i] > Y0 && RY[i] < Y1, row = i => { const y = RY[i] | 0; return y < 0 ? 0 : y > last - 1 ? last - 1 : y; };
    // l'œil suit une position lissée : elle avance avec la vitesse du monstre et rattrape doucement la vraie
    const ds = ui.sdt || 0, k9 = 1 - Math.exp(-(dt || 0) * 9), k7 = 1 - Math.exp(-(dt || 0) * 7); if (dt) for (let i = 0; i < n; i++) {
      const S = this.mob[FM[i]][TY[i]], vx = VX[i], vy = VY[i], ex = X[i] - RX[i], ey = Y[i] - RY[i]; if (ex * ex + ey * ey > 3600 || AGE[i] < .05) { RX[i] = X[i]; RY[i] = Y[i]; continue; }
      const ax = RX[i], ay = RY[i]; RX[i] += vx * ds + (ex - vx * ds * .5) * k9; RY[i] += vy * ds + (ey - vy * ds * .5) * k9; const mv = Math.hypot(RX[i] - ax, RY[i] - ay);
      RG[i] = (RG[i] + Math.min(.12, mv / (S.h * 1.2))) % 1024; const to = vx > 13 ? 1 : vx < -13 ? -1 : RF[i] < 0 ? -1 : 1; RF[i] += (to - RF[i]) * k7;
    }
    for (let i = 0; i < n; i++) if (vis(i)) { rn[row(i) + 1]++; nv++; } for (let i = 1; i <= last; i++) rn[i] += rn[i - 1]; for (let i = 0; i < n; i++) if (vis(i)) od[rn[row(i)]++] = i;
    { let w = 0; for (let k = 0; k < nv; k++) { const i = od[k]; if (FM[i] === DRAGON) fly[nf++] = i; else od[w++] = i; } nv = w; }   // les deux listes restent triées de haut en bas
    const under = i => FM[i] === TAUPE && UP[i] <= 0;
    const real = z > .5 && nv < 1400, bars = this.bars || (this.bars = []); bars.length = 0;
    // sh : dessine l'ombre portée au lieu du monstre
    const mob = (i, lift, sh) => {
      const ty = TY[i], S = this.mob[FM[i]][ty], big = ty === 6, st = ST[i] > 0, pe = PE[i] > 0, still = st || pe, v = Math.hypot(VX[i], VY[i]), [gait, ga] = S.g, ph = RG[i] * TAU + PH[i] * 6, am = still ? 0 : ga * Math.min(1, .25 + v / 40), born = Math.min(1, .45 + AGE[i] * 1.2), f0 = S.fr[0], sq = gait === 3 ? Math.sin(ph) * .06 * am : 0;
      const face = RF[i] < 0 ? Math.max(.3, -RF[i]) : -Math.max(.3, RF[i]), step = gait === 1 || gait === 2 ? (.5 - .5 * Math.cos(ph * 2)) * am * S.h * .022 : 0, h = S.h * born * (1 - sq), w = S.h * born * f0[4] * (1 + sq), md = gait ? gait + (face > 0 ? f0[5] : f0[5]) * .98 : 0, x = RX[i], y = RY[i] - lift - step + 2, lean = gait === 1 ? Math.sin(ph) * .028 * am * face : gait === 2 ? Math.sin(ph) * .02 * am : 0;
      if (sh) { this.cast(f0, x, RY[i] + 1, w * face, h, f0[5], Math.min(1, AGE[i] * 2), ph, am, md); return; }
      let cr = 0, cg = 0, cb = 0, ta = 0;
      if (pe) { cr = .56; cg = .54; cb = .52; ta = .84; } else if (FL[i] > 0) { cr = cg = cb = 1; ta = big ? .25 : .5; } else if (FE[i] > 0) { cr = .45; cg = .25; cb = .85; ta = .42; } else if (SL[i] > 0) { cr = .6; cg = .88; cb = 1; ta = st ? .6 : .4; } else if (BU[i] > 0) { cr = 1; cg = .38; cb = .05; ta = .38; } else if (AC[i] > 0) { cr = .66; cg = .95; cb = .12; ta = .38; } else if (MK[i] > 0) { cr = 1; cg = .1; cb = .35; ta = .32; } else if (st) { cr = 1; cg = .93; cb = .45; ta = .28; }
      const al = Math.min(1, AGE[i] * 2.4); this.gy = RY[i] + 1; this.gt = Math.max(3.5, w * .24);
      if (S.fr.length > 1) {   // volants : les ailes passent d'une image à l'autre en fondu, le corps monte quand elles poussent
        const c = still ? 1.2 : t * (big ? 3.4 : 6.2) * (S.h < 34 ? 1.25 : 1) + PH[i], a = Math.floor(c) & 3, u = c - Math.floor(c), k = u * u * (3 - 2 * u), Y = y + Math.sin(c * Math.PI / 2) * S.h * .05; for (const [f, q] of [[S.fr[a], 1], [S.fr[a + 1 & 3], k]]) if (q > .02 && (q < 1 || k < .98)) { const fw = f[4] * S.h * born; this.q(f, x + (.5 - f[5]) * fw * face, Y + (.5 - f[6]) * S.h * born, fw * face, S.h * born, Math.sin(ph * .5) * .03, cr, cg, cb, ta, al * q, 0); }
      } else this.q(f0, x + (.5 - f0[5]) * w * face, y + (.5 - f0[6]) * h, w * face, h, lean, cr, cg, cb, ta, al, 0, 0, ph, am, md); this.gy = NaN;
      if (big && HP[i] < MH[i]) bars.push(x, y - h - 5, big ? 70 : 26, HP[i] / MH[i]); if (BU[i] > 0 && RA[i] > 4 && dt && R() < .05) this.part('flame', x + (R() - .5) * w * .5, y - h * .5, 0, -40, 16, .35, '#ff9a3c', { add: .8, a: .9 });
    };
    for (let k = 0; k < nv; k++) { const i = od[k]; if (under(i)) this.mound(i, sim, dt); else if (RA[i] > 4.5) { const S = this.mob[FM[i]][TY[i]], w = S.h * Math.min(1.3, S.fr[0][4]); this.sp('shadow', RX[i], RY[i] + 1, w * .85, w * .32, 0, '#000000', .46 * Math.min(1, AGE[i] * 2)); } }
    // les petits se partagent une ombre plus légère quand on est assez près pour la voir
    if (z > .7 && nv < 9000) for (let k = 0; k < nv; k++) { const i = od[k]; if (RA[i] <= 4.5 && !under(i)) this.sp('shadow', RX[i], RY[i] + 1, 13, 5.5, 0, '#000000', this.rt ? .3 : .42); }
    for (let k = 0; k < nf; k++) { const i = fly[k], S = this.mob[DRAGON][TY[i]]; if (!this.rt && (nf < 4000 || TY[i] === 6)) this.sp('shadow', RX[i] + sun.sx * 30, RY[i] + 3 + sun.sy * 22, S.h * 1.1, S.h * .4, 0, '#000000', .42); }
    this.flush(this.atlas); if (real && !this.rt && sun.sh > .03) { for (let k = 0; k < nv; k++) if (!under(od[k])) mob(od[k], 0, 1); this.flush(this.mobT); }
    // ceux qui viennent de tomber basculent et s'effacent
    if (this.corpses.length) { let k = 0; for (const c of this.corpses) { c.t += dt; if (c.t > .75) continue; const u = Math.min(1, c.t / .34), e = u * u, a = c.dir * -e * 1.45, al = Math.min(1, (.75 - c.t) * 3.2); c.x += c.vx * dt * (1 - u); const Y = c.y - c.fly * (1 - e), H = c.h * .46; this.q(c.f, c.x + Math.sin(a) * H, Y - Math.cos(a) * H, c.w * c.dir, c.h, a, ...c.c, al, 0); this.corpses[k++] = c; } this.corpses.length = k; this.flush(this.mobT); }
    // sous les tours : portée, cercles des alliés, halos
    const sel = ui.sel; if (sel && FORMS[sel.form].fix) this.lane(sel, sel.dir, sel.st.range, sel.rays, '#ffffff'); else if (sel) this.rings(sel.x, sel.y, sel.st.range, FORMS[sel.form].min, '#ffffff', .75);
    const units = sim.units.filter(u => u.x > x0 - 60 && u.x < x1 + 60 && u.y > y0 - 60 && u.y < y1 + 60).sort((a, b) => a.y - b.y); for (const u of units) { const U = SUMMONS[u.k], a = Math.min(1, u.born * 3); this.sp('shadow', u.x, u.y + 1, U.size, U.size * .4, 0, '#000000', .5 * a); this.sp('ring', u.x, u.y + 1, U.size * .8, U.size * .36, 0, '#7fe6ff', .8 * a, .5); }
    this.flush(this.atlas); this.crowd(sim, od, nv, 0, t, mob); this.flush(this.mobT);
    for (const o of sim.zones) this.zoneTop(o, t); this.flush(this.atlas);
    this.rays(sim, t, dt); this.flush(this.atlas);
    // tours et décor, mélangés du fond vers l'avant
    const list = sim.towers.filter(w => w.x > x0 - 160 && w.x < x1 + 160 && w.y > y0 - 60 && w.y < y1 + 220).sort((a, b) => a.y - b.y);
    const g = ui.ghost, plain = g && g.cannon && (g.arme && ARMES[g.arme].form ? { id: 0, arme: g.arme, ups: [], ess: [], made: [], lvl: 1, dna: 0, sty: ARMES[g.arme].sty, form: ARMES[g.arme].form, col: ARMES[g.arme].col } : { id: 0, ups: [], ess: [], made: [], lvl: 1, sty: null, form: 'boulet', col: '#e2574c' }); if (plain) plain.room = roomAt(g.x, g.y); for (const w of list) this.cannon(w); if (plain) this.cannon(plain);
    if (this.canDirty) { this.canDirty = false; gl.bindTexture(gl.TEXTURE_2D, this.canT); gl.generateMipmap(gl.TEXTURE_2D); }
    const bounce = w => { let g = this.grow.get(w.id); if (!g) this.grow.set(w.id, g = { lvl: w.lvl, t: 9 }); if (w.lvl > g.lvl) g.t = 0; g.lvl = w.lvl; g.t += dt || (g.t < 1 ? 1 / 60 : 0); return g.t; };
    // orbes des éléments, en orbite autour de la tour
    const orbit = (w, front) => { const l = this.bases(w); if (!l.length) return; const s = cannonStage(w), Z = towerSize(w), k = cannonGrow(w), r = Math.max(18, Z.w * k * .5), n = Math.min(6, Math.max(l.length, s)); for (let i = 0; i < n; i++) { const a = this.clock * (.8 + s * .08) + w.id + i / n * TAU, y = Math.sin(a); if (y > 0 !== front) continue; const e = l[i % l.length], z = (9 + s * 3.2) * (1 + y * .16), X = w.x + Math.cos(a) * r, Y0 = w.y - Z.h * k * (s > 3 ? .3 : .36) + y * r * .34 + Math.sin(this.clock * 2 + i) * 2, D = SPR.deco.s['orb_' + e], as = D[2] / D[3]; this.sp('glow', X, Y0, z * 2.3, z * 2.3, 0, ESS[e].col, .55, .9); this.sp('orb_' + e, X, Y0, z * as, z); } };
    const T = list.map(w => ({ y: w.y, f: () => {
      const s = cannonStage(w), Z = towerSize(w), b = bounce(w), pop = b < .8 ? 1 + Math.exp(-b * 5) * Math.cos(b * 15) * .32 : 1, k = cannonGrow(w) * pop, wh = Math.max(0, 1 - b * 2.6), pul = Math.sin(this.clock * 2.5 + w.id);
      this.sp('splat' + (w.id & 3), w.x, w.y + 3, Z.w * k * 1.35, Z.w * k * .74, 0, this.ground.look.soil, .55);   // la même assise de terre sous toutes les tours
      this.sp('shadow', w.x + Z.w * .05, w.y + 2, Z.w * k * 1.1, Z.w * k * .42, 0, '#000000', .6); if (s) this.sp('glow', w.x, w.y + 1, Z.w * k * (1.35 + pul * .1), Z.w * k * (.66 + pul * .05), 0, w.col, .16 + s * .05, .8);
      if (s > 3) this.sp('glow', w.x, w.y - Z.h * k * .55, Z.h * k * 1.5, Z.h * k * 1.7, 0, w.col, .3 + pul * .06, .9); orbit(w, false); this.flush(this.atlas);
      this.tower(w, w.x, w.y, k, w.anim * .055, 1, 1, .92, Math.max(wh * .9, w.anim * .07), 1); this.flush(this.canT); orbit(w, true);
      if (w.anim > .3) this.sp('glow', w.x, w.y - cannonReach(w), 26 + s * 14, 26 + s * 14, 0, w.col, w.anim * .7, 1); if (w.jam > 0) { this.sp('glow', w.x, w.y - Z.h * .45, Z.h * 1.3, Z.h * 1.3, 0, '#ffe27a', .35, 1); if (dt && R() < .25) this.part('star', w.x + (R() - .5) * Z.w, w.y - R() * Z.h, 0, -20, 9, .3, '#fff3b0', { add: .8 }); } if (w.frz > 0) this.sp('glow', w.x, w.y - Z.h * .4, Z.h * 1.8, Z.h * 1.8, 0, '#ff9ae0', .45, 1);
      if (s > 1 && dt && R() < s * .025) this.part(w.hs.burn ? 'puff' : 'star', w.x + (R() - .5) * Z.w * .8, w.y - R() * Z.h * .8, 0, -22 - R() * 26, 6 + R() * 6, .8, w.hs.burn ? R() < .5 ? '#ffd25a' : '#ff7a2a' : w.col, { a: .8, add: .8 });
      if (s > 3 && dt && R() < .05) { let a = R() * TAU, r = Z.w * .55, x = w.x + Math.cos(a) * r, y = w.y - Z.h * R() * .8; for (let i = 0; i < 5; i++) { a += .3; const X = w.x + Math.cos(a) * r * (.8 + R() * .5), Y = y + (R() - .5) * 18; this.segs.push({ x, y, x2: X, y2: Y, life: .16, T: .16, c: w.col, w: 7 }); x = X; y = Y; } }
    } }));
    if (units.length) for (const u of units) { const U = SUMMONS[u.k], S = this.uSpr[u.k]; T.push({ y: u.y, f: () => {
      const mv = Math.hypot(u.vx, u.vy) > 8, f = S.fr[S.fr.length > 1 ? (this.clock * 9 + u.a * 3 | 0) & 3 : 0], pop = Math.min(1, u.born * 4) * (1 + Math.sin(Math.min(1, u.born * 2) * 3.14) * .2), h = S.h * pop, w = h * f[4], hop = U.fly ? U.size * .45 + Math.sin(this.clock * 4 + u.a * 5) * 2.5 : mv ? Math.abs(Math.sin(this.clock * 11 + u.a * 7)) * 3 : 0, gh = u.k === 'loup';
      if (U.fly) this.sp('glow', u.x, u.y - U.size * .8, U.size * 1.8, U.size * 1.8, 0, U.col, .35, .9); this.flush(this.atlas); this.gy = u.y; this.gt = h * .3; this.q(f, u.x + u.dir * u.an * U.size * .22 - (.5 - f[5]) * w * u.dir, u.y - hop + (.5 - f[6]) * h, -w * u.dir * (1 + u.an * .12), h * (1 - u.an * .06), 0, .5, 1, .85, gh ? .3 : 0, u.raised ? .8 : 1, gh ? .25 : 0); this.gy = NaN; this.flush(this.mobT);
    } }); }
    for (const w of list) { const c = this.cannon(w); if (c) this.towerCast(w, w.x, w.y, cannonGrow(w)); } this.flush(this.canT);
    T.push(...extra); this.bete.file(this, T, sun.night); if (this.rt) { this.x0 -= RT_M; this.x1 += RT_M; this.y0 -= RT_M; this.y1 += 60; } this.scenery(this.y0, this.y1, T); this.x0 = x0; this.x1 = x1; this.y0 = y0; this.y1 = y1;
    // volants, au-dessus de tout
    if (nf) { this.crowd(sim, fly, nf, 1, t, mob); this.flush(this.mobT); }
    for (const f of this.over) f(); this.flush(this.atlas); this.lighting(sim, list, sun, cx, cy, z);
    for (let i = 0; i < bars.length; i += 4) { const [x, y, w, u] = [bars[i], bars[i + 1], bars[i + 2], bars[i + 3]]; this.sp('white', x, y, w + 2, 5, 0, '#120c08', .85); this.sp('white', x - w / 2 * (1 - u), y, w * u, 3, 0, '#e0402e'); }
    // projectiles : ils partent du haut de la tour et redescendent vers la foule
    for (const s of sim.shots) {
      const c = s.c || '#dfe7ef'; if (s.w === undefined) s.w = sim.byId(s.t) || null; let h = 0; if (s.w && !s.depth && (s.k === 'bolt' || s.k === 'bomb')) h = cannonReach(s.w) * Math.max(0, 1 - Math.hypot(s.x - s.w.x, s.y - s.w.y) / 130) ** 1.2; const X = s.x, Y = s.y - 5 - h, q = s.w ? 1 + cannonStage(s.w) * .16 : 1;
      if (s.k === 'bolt') { const T = this.byForm(sim, s), a = h > 0 ? Math.atan2(Math.sin(s.a) + cannonReach(s.w) / 130, Math.cos(s.a)) : s.a; this.seg(X - Math.cos(a) * 26, Y - Math.sin(a) * 26, X, Y, 9 * q, c, .7, .8); this.sp('glow', X, Y, 26 * q, 26 * q, 0, c, .6, 1); if (T) this.sp('p_rafale', X, Y, 19 * q, 8 * q, a, c, 1, 0, .4); else this.sp('p_boulet', X, Y, 12 * q, 12 * q, a, c, 1, 0, .35); }
      else if (s.k === 'shard') { this.sp('glow', X, Y, 18, 12, s.a, c, .5, 1); this.sp('shard', X, Y, 15, 7, s.a, c, 1, 0, .4); }
      else if (s.k === 'bomb') { this.sp('glow', X, Y, 34 * q, 34 * q, 0, c, .7, 1); this.sp('p_obus', X, Y, 18 * q, 14 * q, s.a, c, 1, 0, .35); if (dt) this.part('fume', X, Y, 0, -6, 9, .4, '#b8b0a4', { a: .4, grow: 16 }); }
      else if (s.k === 'missile') { this.sp('glow', X - Math.cos(s.a) * 9, Y - Math.sin(s.a) * 9, 24, 24, 0, '#ffb04a', .9, 1); this.sp('missile', X, Y, 22, 11, s.a, c, 1, 0, .3); if (dt && this.frame % 2) this.part('fume', X - Math.cos(s.a) * 9, Y - Math.sin(s.a) * 9, 0, 0, 8, .4, c, { a: .5, grow: 14 }); }
      else if (s.k === 'shell') { const u = Math.min(1, s.u), k = s.w ? cannonReach(s.w) * (1 - u) : 0, Y = s.y - s.z - k; this.sp('shadow', s.x, s.y, 16, 8, 0, '#000000', .5); this.sp('glow', s.x, Y, 34 * q, 34 * q, 0, c, .7, 1); this.sp('p_mortier', s.x, Y, 17 * q, 17 * q, s.u * 8, c, 1, 0, .35); if (dt) this.part('fume', s.x, Y, 0, -4, 9, .4, '#b8b0a4', { a: .4, grow: 14 }); }
    }
    // particules, traits
    let w = 0; const P = this.parts;
    for (let i = 0; i < P.length; i++) { const p = P[i]; p.life -= dt; if (p.life <= 0) continue; const dr = Math.max(0, 1 - p.drag * dt); p.vx *= dr; p.vy = p.vy * dr + p.gr * dt; p.x += p.vx * dt; p.y += p.vy * dt; p.sz += p.grow * dt; p.rot += p.vr * dt; const u = p.life / p.T, q = p.sz * (p.grow ? 1 : .5 + u * .5); this.sp(p.s, p.x, p.y, q, q, p.rot, p.col, p.a * Math.min(1, u * 1.8), p.add, p.ta); P[w++] = p; } P.length = w;
    w = 0; const G = this.segs; for (const s of G) { s.life -= dt; if (s.life <= 0) continue; if (s.len) { s.x += s.vx * dt; s.y += s.vy * dt; const l = Math.hypot(s.vx, s.vy); this.seg(s.x, s.y, s.x + s.vx / l * s.len, s.y + s.vy / l * s.len, s.w, s.c, s.life / s.T * .55, 0); } else this.seg(s.x, s.y, s.x2, s.y2, s.w * (.5 + .5 * s.life / s.T), s.c, Math.min(1, s.life / s.T * 1.6), .35); G[w++] = s; } G.length = w;
    // aperçu de pose
    if (g && g.plan) { const p = g.plan, c = p.ok ? WALL.c : '#ff3b2e'; this.ghostWall(p, g, c); }
    else if (g && g.start !== undefined) { this.sp('ring', g.x, g.y, 46, 34, 0, g.ok ? WALL.c : '#ff3b2e', 1); this.sp('glow', g.x, g.y, 60, 44, 0, g.ok ? WALL.c : '#ff3b2e', .6, .6); }
    else if (g && g.dir !== undefined) this.lane(g, g.dir, g.r, g.rays, g.ok ? '#ffffff' : '#ff3b2e');
    else if (g && g.min) this.rings(g.x, g.y, g.r, g.min, g.ok ? '#ffffff' : '#ff3b2e', .95);
    else if (g) this.sp('range', g.x, g.y, g.r * 2, g.r * 2, 0, g.cannon ? g.ok ? '#ffffff' : '#ff3b2e' : '#ffe14a', .95);
    this.flush(this.atlas);
    if (plain && g.ok) for (const [d, a] of [[2, .9], [1.9, .35]]) this.sp('ring', g.x, g.y + 2, plain.room * d, plain.room * d * PLAT, 0, '#ffd45e', a, .3); if (plain) this.flush(this.atlas);   // la place que prendra la tour au dernier niveau
    if (plain) { this.tower(plain, g.x, g.y, cannonGrow(plain), 0, 1, .15, .1, g.ok ? 0 : .55, .9); this.flush(this.canT); }
    if (this.rt) { this.flush(this.atlas); this.gpu.draw(this, sim, dt, sun, cx, cy, z, od, nv); this.view(cx, cy, z, cv.width, cv.height, 1); }
    this.sky(sim, dt); if (this.rt) this.life(dt, sun); this.flush(this.atlas); if (this.rt) { this.lin = 0; this.rt = false; this.fx.end(cv.width, cv.height, sun.night); }
  }
  // ---------- Armes orientées ----------
  rings(x, y, r, min, c, al) { this.sp('range', x, y, r * 2, r * 2, 0, c, al); if (min) this.sp('range', x, y, min * 2, min * 2, 0, '#ff8a4a', al * .8); }   // min : trop près, le mortier ne touche pas
  // aperçu de ce qu'une arme orientée va toucher : tout le trajet du rayon, ou l'éventail des flammes
  lane(o, dir, len, rays, c) {
    const form = o.form || ARMES[o.arme].form, col = ARMES[o.arme].col, off = this.clock * 60 % 34;
    if (FORMS[form].kind === 'laser') {
      for (const p of rays || []) { let d = -off; this.seg(o.x, o.y, p[0][0], p[0][1], 9, c, .5, 0); for (let k = 1; k < p.length; k++) { const [ax, ay] = p[k - 1], [bx, by] = p[k], L = Math.hypot(bx - ax, by - ay) || 1, ux = (bx - ax) / L, uy = (by - ay) / L; this.seg(ax, ay, bx, by, 24, col, .5, .3); this.seg(ax, ay, bx, by, 7, c, .5, 0); for (; d < L; d += 34) if (d > 0) this.seg(ax + ux * d, ay + uy * d, ax + ux * Math.min(L, d + 17), ay + uy * Math.min(L, d + 17), 9, c, 1, 0); d -= L; if (k < p.length - 1) { this.sp('glow', bx, by, 54, 54, 0, col, .9, .8); this.sp('ball', bx, by, 13, 13, 0, c, 1); } } }
      if (!rays || !rays.length) this.seg(o.x, o.y, o.x + Math.cos(dir) * 150, o.y + Math.sin(dir) * 150, 9, c, 1, 0);
    } else { const a = o.arc || FORMS[form].arc * Math.sqrt(o.st ? o.st.area : 1) + (o.st ? (o.st.count - 1) * .13 : 0), X = u => o.x + Math.cos(dir + u) * len, Y = u => o.y + Math.sin(dir + u) * len; for (let i = -6; i <= 6; i++) this.seg(o.x, o.y, X(a * i / 6), Y(a * i / 6), 26, col, .16, .3); for (const u of [-a, a]) this.seg(o.x, o.y, X(u), Y(u), 8, c, .95, 0); for (let i = -6; i < 6; i++) this.seg(X(a * i / 6), Y(a * i / 6), X(a * (i + 1) / 6), Y(a * (i + 1) / 6), 8, c, .95, 0); }
  }
  // Rayons permanents : à plein pendant la vague, en veille entre deux
  rays(sim, t, dt) {
    const on = sim.state === 'wave' && sim.n > 0; for (const w of sim.towers) if (w.rays && w.rays.length && !(w.jam > 0)) {
      const s = cannonStage(w), th = (FORMS[w.form].w * 2.2 + s * 1.6) * Math.sqrt(w.st.area), fl = 1 + Math.sin(this.clock * 31 + w.id * 2) * .09, k = on ? 1 : .32, h = cannonReach(w) * .72; this.sp('glow', w.x, w.y - h, 40 + s * 12, 40 + s * 12, 0, w.col, .8 * k, 1);
      for (const p of w.rays) for (let i = 1; i < p.length; i++) {   // le premier trait part de la tour, sans coude, et rejoint le sol à la première paroi
        const [ax, ay] = i > 1 ? p[i - 1] : [w.x, w.y - h], [bx, by] = p[i], last = i === p.length - 1; this.seg(ax, ay, bx, by, th * 5 * fl, w.col, .34 * k, 1); this.seg(ax, ay, bx, by, th * 2.1 * fl, w.col, .95 * k, .9); this.seg(ax, ay, bx, by, th * .8, '#ffffff', k, .8);
        this.sp('glow', bx, by, th * (last ? 5 : 7) * fl, th * (last ? 5 : 7) * fl, 0, w.col, .9 * k, 1); if (on && dt && Math.random() < .16) { const a = Math.random() * TAU; this.part('star', bx, by, Math.cos(a) * 90, Math.sin(a) * 70 - 30, 7, .3, i & 1 ? '#ffffff' : w.col, { g: 200, add: .9 }); }
      }
    }
  }
  // jet continu du lance-flammes
  jet(e) { const R = Math.random, h = cannonReach(e.w) * .55; for (let i = 0; i < 4; i++) { const a = e.a + (R() - .5) * 1.8 * e.arc, L = .42 + R() * .12, v = e.r / L * (.72 + R() * .22), m = 16; this.part(i === 3 ? 'flame' : 'puff', e.x + Math.cos(e.a) * m, e.y - h + Math.sin(e.a) * m * .6, Math.cos(a) * v, Math.sin(a) * v + h / L, 10 + R() * 8, L, i === 0 ? '#fff0b8' : i === 1 ? '#ffb347' : e.c, { grow: 88, a: .85, rot: R() * 6, vr: 3, add: .8 }); } if (R() < .25) this.part('fume', e.x + Math.cos(e.a) * e.r * .8, e.y + Math.sin(e.a) * e.r * .8, Math.cos(e.a) * 40, -46, 20, .9, '#2c2622', { a: .4, grow: 40 }); }
  // ---------- Murs, taupinières, trajets et météo ----------
  spriteH(n, x, y, h, al = 1, col = null, ta = 0) { const s = SPR.deco.s[n], w = h * s[2] / s[3], c = col ? rgb(col) : [0, 0, 0]; this.q(this.S[n], x + (.5 - s[4]) * w, y + (.5 - s[5]) * h, w, h, 0, c[0], c[1], c[2], col ? ta : 0, al, 0); return w; }
  // La horde : une écriture directe par monstre, sans appel ni objet. `mob` ne sert plus qu'aux chefs.
  crowd(sim, L, nl, fly, t, mob) {
    const { RX, RY, RG, RF, PH, TY, FM, ST, PE, FL, FE, SL, BU, AC, MK, AGE, VX, VY, UP, R: RA } = sim, D = this.data, solid = nl < 2500, sin = Math.sin; let o = this.k * F, end = (MAXI - 4) * F;
    for (let j = 0; j < nl; j++) {
      const i = L[j], fm = FM[i]; if (fm === TAUPE && UP[i] <= 0) continue; const lift = fly ? 34 + RA[i] * 2 + sin(t * 1.7 + PH[i] * 6) * 5 : 0;
      if (TY[i] === 6) { this.k = o / F; mob(i, lift); o = this.k * F; continue; }
      if (o >= end) { this.k = o / F; this.flush(this.mobT); o = 0; }
      const S = this.mob[fm][TY[i]], g = S.g[0], still = ST[i] > 0 || PE[i] > 0, vx = VX[i], vy = VY[i], v = vx * vx + vy * vy, age = AGE[i], ph = RG[i] * TAU + PH[i] * 6, am = still ? 0 : S.g[1] * (v > 900 ? 1 : .25 + Math.sqrt(v) / 40), born = age < .458 ? .45 + age * 1.2 : 1, face = RF[i] < 0 ? Math.max(.3, -RF[i]) : -Math.max(.3, RF[i]), al = age < .417 ? age * 2.4 : 1;
      let r = 0, gr = 0, b = 0, ta = 0;
      if (PE[i] > 0) { r = .56; gr = .54; b = .52; ta = .84; } else if (FL[i] > 0) { r = gr = b = 1; ta = .5; } else if (FE[i] > 0) { r = .45; gr = .25; b = .85; ta = .42; } else if (SL[i] > 0) { r = .6; gr = .88; b = 1; ta = ST[i] > 0 ? .6 : .4; } else if (BU[i] > 0) { r = 1; gr = .38; b = .05; ta = .38; } else if (AC[i] > 0) { r = .66; gr = .95; b = .12; ta = .38; } else if (MK[i] > 0) { r = 1; gr = .1; b = .35; ta = .32; } else if (ST[i] > 0) { r = 1; gr = .93; b = .45; ta = .28; }
      const sq = g === 3 ? sin(ph) * .06 * am : 0, x = RX[i]; let y = RY[i] - lift + 2, fr = S.fr[0], f2 = null, k2 = 0;
      if (S.fr.length > 1) { const c = still ? 1.2 : t * 6.2 * (S.h < 34 ? 1.25 : 1) + PH[i], a = Math.floor(c), u = c - a; fr = S.fr[a & 3]; k2 = u * u * (3 - 2 * u); if (k2 >= .98) fr = S.fr[a + 1 & 3]; else if (k2 > .02) f2 = S.fr[a + 1 & 3]; y += sin(c * Math.PI / 2) * S.h * .05; }
      else if (g === 1 || g === 2) y -= (.5 - .5 * Math.cos(ph * 2)) * am * S.h * .022;
      const lean = g === 1 ? sin(ph) * .028 * am * face : g === 2 ? sin(ph) * .02 * am : 0, h = S.h * born * (1 - sq), gy = solid ? RY[i] + 1 : -1e7;
      for (let q = 0; q < 2; q++) {
        const w = S.h * born * fr[4] * (1 + sq) * face;
        D[o] = x + (.5 - fr[5]) * w; D[o + 1] = y + (.5 - fr[6]) * h; D[o + 2] = w; D[o + 3] = h; D[o + 4] = lean; D[o + 5] = fr[0]; D[o + 6] = fr[1]; D[o + 7] = fr[2]; D[o + 8] = fr[3];
        D[o + 9] = r; D[o + 10] = gr; D[o + 11] = b; D[o + 12] = ta; D[o + 13] = q ? al * k2 : al; D[o + 14] = 0; D[o + 15] = 0; D[o + 16] = ph; D[o + 17] = am; D[o + 18] = g ? g + fr[5] * .98 : 0; D[o + 19] = gy; D[o + 20] = Math.max(3.5, Math.abs(w) * .24); D[o + 21] = 0; if (solid) this.gn++;
        o += F; if (!f2) break; fr = f2;
      }
    }
    this.k = o / F;
  }
  mound(i, sim, dt) {   // un monstre enterré : une motte de terre qui avance
    const r = sim.R[i], s = 15 + r * 2.7, x = sim.X[i], y = sim.Y[i], k = 1 + Math.sin(sim.time * 11 + sim.PH[i] * 6) * .07; this.sp('splat' + (i & 3), x, y + 1, s * 1.35, s * .75, 0, this.ground.look.soil, .5); this.spriteH('motte', x, y + 2, s * .72 * k, Math.min(1, sim.AGE[i] * 2));
    if (dt && Math.random() < .035 + r * .004) this.part('ball', x, y - 4, (Math.random() - .5) * 50, -50 - Math.random() * 30, 3 + r * .3, .45, this.ground.look.soil, { g: 260 });
  }
  // ---------- Lumière du jour, posée d'un coup sur tout le décor ----------
  lighting(sim, list, sun, cx, cy, z) {
    const gl = this.gl, cv = this.cv, w = Math.max(1, cv.width >> 2), h = Math.max(1, cv.height >> 2), A = this.ground.look.amb, N = sun.night, C = this.clock, W = this.x1 - this.x0, H = this.y1 - this.y0;
    if (this.rt) { this.volume(cx, cy, z); }
    if (!this.lit || this.lw !== w || this.lh !== h) { if (this.lit) gl.deleteTexture(this.lit); this.lit = this.tex(null, w, h); if (this.fx.ok) { gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA16F, w, h, 0, gl.RGBA, gl.HALF_FLOAT, null); } this.lw = w; this.lh = h; }
    gl.bindFramebuffer(gl.FRAMEBUFFER, this.fbo); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, this.lit, 0); this.view(cx, cy, z * w / cv.width, w, h, -1); gl.clearColor(...(this.rt ? [0, 0, 0] : [0, 1, 2].map(i => sun.c[i] * A[i] * .5)), 1); gl.clear(gl.COLOR_BUFFER_BIT); gl.clearColor(0, 0, 0, 0);
    // de grands nuages passent devant le soleil
    const M = this.map, P = 1500; if (!this.rt) for (let i = 0; i < 9; i++) { const X = ((i * 977 + C * (13 + i % 3 * 4)) % (M.w + P)) - P / 2, Y = (i * 613) % (M.h + 500) - 250; this.sp('fume', X, Y, 760 + i % 3 * 260, 430 + i % 4 * 90, 0, '#04060c', .26 * (1 - N * .5)); } this.flush(this.atlas);
    gl.blendFunc(gl.ONE, gl.ONE); const big = []; const lamp = (x, y, r, c, a, up = 0) => { if (this.rt) { a *= up ? 1.4 : .3 + N * .7; if (up && a > .02 && x + r > this.x0 && x - r < this.x1 && y + r > this.y0 && y - r < this.y1) { const q = rgb(c); big.push({ c, a, v: a * r, p: [x, y, up, r * 1.5], k: [...q.map(v => (Math.pow(v, 2.2) * .7 + .3 * Math.pow((q[0] + q[1] + q[2]) / 3, 2.2)) * a * 1.5), y] }); return; } } if (x + r > this.x0 && x - r < this.x1 && y + r > this.y0 && y - r < this.y1) this.sp('glow', x, y, r * 2, r * 1.7, 0, c, a); };
    if (sun.gold > 0 && !this.rt) for (let i = 0; i < 2; i++) this.sp('glow', sun.dir[0] < 0 ? this.x0 : this.x1, cy - H * .4, W * 1.5, H * 2, 0, '#ff9a4a', sun.gold * .1);
    const n = .06 + N * .42; for (const g of GATES) { lamp(g.x, g.y + 26, 260, '#ffb060', n, 34); } for (const c of CAVES) lamp(c.x, c.y, 210, this.ground.look.hot ? '#ff6a20' : '#c86a4a', n * .6);
    for (const t of list) { const s = cannonStage(t); lamp(t.x, t.y - cannonReach(t) * .6, 105 + s * 42, s ? t.col : '#ffb870', (.05 + N * .24) * (.75 + s * .12), 0); if (this.rt) lamp(t.x, t.y + 8, 170 + s * 48, s ? t.col : '#ffb870', (.012 + N * .32) * (.75 + s * .1), cannonReach(t) * .7); lamp(t.x, t.y - 10, 120 + s * 26, '#ffc890', N * .22); if (t.anim > .2) lamp(t.x, t.y - cannonReach(t), 130, t.col, t.anim * .22); }
    let k = 0; for (const o of sim.zones) if (/fire|lava|meteor|rad|firenado/.test(o.k) && k++ < 60) lamp(o.x, o.y - 8, o.r * 2.6, o.k === 'rad' ? o.c || '#a0ff50' : '#ff8a30', .16 + N * .34, k < 9 ? 14 : 0); k = 0; for (const s of sim.shots) if (N > .1 && k++ < 160) lamp(s.x, s.y - 8, 62, s.c || '#ffe0a0', N * .22);
    for (const r of this.ground.riv) { const l = this.ground.look.lave, g = r.w.lvl > 2 ? '#30f0b0' : '#6ab0e0'; for (let u = .1; u < 1; u += .2) lamp(r.w.x1 + (r.w.x2 - r.w.x1) * u, r.w.y1 + (r.w.y2 - r.w.y1) * u, 90, l ? '#ff7020' : g, r.i[2] * (l ? .25 + N * .3 : r.w.lvl > 2 ? .1 + N * .3 : N * .12)); }
    if (this.flash > 0) this.sp('white', cx, cy, W * 1.1, H * 1.1, 0, '#8090c0', this.flash * .5); this.flush(this.atlas);
    if (this.rt) { const Q = QUAL[this.qual]; big.sort((a, b) => b.v - a.v); for (const l of big.splice(Q.l)) this.sp('glow', l.p[0], l.p[1] - l.p[2] * .5, l.p[3] * 1.3, l.p[3] * 1.1, 0, l.c, l.a); this.flush(this.atlas); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA); this.fx.sky(sun, A).light(this, Q, sun, cx, cy, z, big); this.lin = 1.6; this.out = this.fx.T.H.f; gl.bindFramebuffer(gl.FRAMEBUFFER, this.out); this.view(cx, cy, z, cv.width, cv.height, 1); return; }
    gl.bindFramebuffer(gl.FRAMEBUFFER, null); this.view(cx, cy, z, cv.width, cv.height, 1); gl.blendFunc(gl.DST_COLOR, gl.SRC_COLOR); this.q(FULL, cx, cy, cv.width / z, cv.height / z, 0, 0, 0, 0, 0, 1, 0); this.flush(this.lit); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
  }
  // carte du décor : pour chaque point visible, d'où part l'objet au sol, son épaisseur et son relief. Les rayons de lumiere.js s'y déplacent
  volume(cx, cy, z) {
    const gl = this.gl, cv = this.cv, Q = QUAL[this.qual], vw = cv.width / z + RT_M * 2, vh = cv.height / z + RT_M * 2, k = z * Q.g, G = this.fx.tex('G', Math.min(4096, vw * k), Math.min(4096, vh * k), 'f16', true);
    gl.bindFramebuffer(gl.FRAMEBUFFER, G.f); gl.disable(gl.BLEND); gl.enable(gl.DEPTH_TEST); gl.depthFunc(gl.LEQUAL); gl.depthMask(true); this.view(cx, cy, G.w / vw, G.w, G.h, 1); gl.clearColor(0, 0, 0, 0); gl.clearDepth(1); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT); gl.uniform1f(this.uGb, 1);
    if (this.gk) { gl.bindVertexArray(this.vaoG); gl.bindBuffer(gl.ARRAY_BUFFER, this.bufG); gl.bufferData(gl.ARRAY_BUFFER, this.gdata.subarray(0, this.gk * F), gl.STREAM_DRAW); const by = new Map(); for (const [t, o, n] of this.gl_) { let l = by.get(t); if (!l) by.set(t, l = []); const e = l[l.length - 1]; if (e && e[0] + e[1] === o) e[1] += n; else l.push([o, n]); }
      for (const [t, l] of by) { gl.bindTexture(gl.TEXTURE_2D, t); for (const [o, n] of l) { this.attr(o); gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, n); } } gl.bindVertexArray(this.vao0); gl.bindBuffer(gl.ARRAY_BUFFER, this.buf); }
    this.ground.cliffs({ x: cx, y: cy, z: G.w / vw }, G.w, G.h, 1, 1); this.view(cx, cy, G.w / vw, G.w, G.h, 1); gl.uniform1f(this.uGb, 0); gl.disable(gl.DEPTH_TEST); gl.enable(gl.BLEND); gl.bindFramebuffer(gl.FRAMEBUFFER, null);
  }
  // vie du décor : feuilles portées par le vent, pollen au soleil, lucioles la nuit, neige et cendres
  life(dt, sun) {
    if (!dt || this.calm) return; const R = Math.random, W = this.x1 - this.x0, H = this.y1 - this.y0, k = Math.min(2.5, W * H / 9e5) * dt, L = this.ground.look, v = L.v, at = () => [this.x0 - 60 + R() * (W + 60), this.y0 + R() * H], fall = { vert: ['#7fae3c', '#a4b84a'], roux: ['#c8641e', '#e0a030', '#a8401a'], marais: ['#7a8a3c'], mort: ['#6a5a4c'] }[v];
    if (fall && R() < k * (v === 'roux' ? 9 : 3)) { const [x, y] = at(); this.part('feuille', x, y - 60, 34 + R() * 40, 14 + R() * 16, 5 + R() * 4, 3.2, fall[R() * fall.length | 0], { rot: R() * 6, vr: (R() - .5) * 7, a: .95, ta: .85 }); }
    if (sun.night < .3 && v !== 'lave' && R() < k * 7) { const [x, y] = at(); this.part('dot', x, y, 10 + R() * 12, -5 - R() * 6, 1.5 + R() * 1.4, 3, '#ffeeb8', { a: .5, add: .9 }); }
    if (sun.night > .5 && /vert|marais|violet|roux/.test(v) && R() < k * 9) { const [x, y] = at(); this.part('glow', x, y, (R() - .5) * 26, (R() - .5) * 18, 8 + R() * 6, 2.4, v === 'violet' ? '#c08aff' : '#d8ff7a', { a: .9, add: 1 }); }
    if (v === 'neige' && R() < k * 40) { const [x, y] = at(); this.part('dot', x, y - 40, 16 + R() * 18, 30 + R() * 20, 1.8 + R() * 2.2, 3, '#ffffff', { a: .8 }); }
    if (v === 'lave' && R() < k * 22) { const [x, y] = at(); this.part('dot', x, y, 10 + R() * 20, -26 - R() * 30, 1.6 + R() * 2, 2.4, '#ff8a30', { a: .9, add: 1 }); }
  }
  // ---------- Rivière maudite : l'eau, la brume ou l'orage au-dessus, le ver dedans ----------
  wall(w, T, ui, dt, sim) {
    const m = 200; if (Math.max(w.x1, w.x2) + m < this.x0 || Math.min(w.x1, w.x2) - m > this.x1 || Math.max(w.y1, w.y2) + m < this.y0 || Math.min(w.y1, w.y2) - m > this.y1) return; const sel = ui.wall === w, pulse = .55 + Math.sin(this.clock * 4) * .15;
    if (w.bk === undefined) {   // roseaux et pierres sur les berges
      const r = seeded(Math.round(w.x1 * 31 + w.y2 * 7)), L = this.ground.look, veg = [..._hx(L.veg[0]), L.veg[1] * .8], nx = -(w.y2 - w.y1) / w.L, ny = (w.x2 - w.x1) / w.L; w.bk = [];
      for (let d = 6; d < w.L - 4; d += 6.5) for (const e of [-1, 1]) { const v = r(), o = e * (24 + r() * 11), x = w.x1 + (w.x2 - w.x1) * d / w.L + nx * o, y = w.y1 + (w.y2 - w.y1) * d / w.L + ny * o; if (v < .24) w.bk.push(['N' + L.rock + '_' + (1 + r() * 3 | 0), x, y, 7 + r() * 10, r() < .5, 0, null, d]); else if (v < .62 && !L.lave) w.bk.push(['Nherbe_' + (r() * 6 | 0), x, y, 11 + r() * 7, r() < .5, 1, veg, d]); }
      w.bk.sort((a, b) => a[2] - b[2]);
    }
    const R = this.ground.riv.find(q => q.w === w), dig = R ? R.i[1] : 1; for (const d of w.bk) if (d[7] / w.L < dig) this.prop(d);
    if (dt && dig < 1) for (let i = 0; i < 3; i++) this.part(i ? 'ball' : 'fume', w.x1 + (w.x2 - w.x1) * dig, w.y1 + (w.y2 - w.y1) * dig, (Math.random() - .5) * 170, -70 - Math.random() * 130, i ? 5 + Math.random() * 4 : 26, .7, this.ground.look.soil, { g: i ? 420 : 60, a: .85 });
    if (this.ground.look.lave && dt && Math.random() < .12) { const u = Math.random(); this.part('ball', w.x1 + (w.x2 - w.x1) * u, w.y1 + (w.y2 - w.y1) * u, 0, -70, 6, .5, '#ffb52e', { g: 260, add: .6 }); }
    if (sel) { const nx = -(w.y2 - w.y1) / w.L * 34, ny = (w.x2 - w.x1) / w.L * 34; for (const e of [-1, 1]) this.seg(w.x1 + nx * e, w.y1 + ny * e, w.x2 + nx * e, w.y2 + ny * e, 9, '#ffe27a', pulse, .5); }
    // brume au niveau 1, orage et pluie ensuite
    const n = Math.max(3, Math.round(w.L / 34)), age = Math.min(1, dig * 1.2), c = ['#93a4b8', '#626d88', '#524f72'][w.lvl - 1];
    for (let i = 0; i <= n; i++) this.sp('shadow', w.x1 + (w.x2 - w.x1) * i / n + this.sun.sx * 40, w.y1 + (w.y2 - w.y1) * i / n + 12, 120, 52, 0, '#000000', (w.lvl > 1 ? .2 : .1) * age);
    if (w.lvl > 1) for (let i = 0; i < n * 4; i++) { const u = (i * .618) % 1, v = (this.clock * 1.9 + i * .37) % 1, x = w.x1 + (w.x2 - w.x1) * u + (i * 37 % 50) - 25, y = w.y1 + (w.y2 - w.y1) * u + (i * 53 % 24) - 12; T.push({ y, f: () => this.seg(x + 4 - v * 6, y - 84 + v * 84, x - v * 6, y - 70 + v * 84, 3, '#bcd4ee', .42 * age * (1 - v * .4), .3) }); }
    this.over.push(() => this.cloud(w.x1, w.y1, w.x2, w.y2, n, c, age, w.id, w.lvl, dt, w.lvl > 2 ? w.vu : null)); if (w.lvl > 2) this.worm(w, T, dt, sim);
  }
  // le ver : il remonte la rivière, sort la gueule et mord ce qui longe la rive
  worm(w, T, dt, sim) {
    const S = w.vu || (w.vu = { up: 0, hold: 2, x: w.x, y: w.y, d: 1 }), foam = '#cfeef2', at = u => { u = Math.max(.12, Math.min(.88, u)); S.x = w.x1 + (w.x2 - w.x1) * u; S.y = w.y1 + (w.y2 - w.y1) * u; };
    if (dt) {
      const e = w.eat; if (e && sim.time - e.t < .9 && e.t !== S.et) { S.et = e.t; at(((e.x - w.x1) * (w.x2 - w.x1) + (e.y - w.y1) * (w.y2 - w.y1)) / (w.L * w.L)); S.hold = 1.2; S.up = Math.max(S.up, .4); S.d = e.x > S.x ? 1 : -1; S.bite = .5; } S.bite = Math.max(0, (S.bite || 0) - dt);
      if (S.hold > 0) { S.hold -= dt; S.up = Math.min(1, S.up + dt * 3.5); } else { S.up = Math.max(0, S.up - dt * 2); if (!S.up) { at(Math.random()); S.d = Math.random() < .5 ? 1 : -1; S.hold = 4 + Math.random() * 3; } }
      if (Math.random() < (S.up < 1 ? .7 : .1)) this.part('ball', S.x + (Math.random() - .5) * 34, S.y, (Math.random() - .5) * 90, -70 - Math.random() * 70, 3 + Math.random() * 4, .55, foam, { g: 340, a: .8 });
    }
    T.push({ y: S.y, f: () => {
      const h = 148, u = S.up * S.up * (3 - 2 * S.up), M = this.mobW || (this.mobW = this.mob[TAUPE][6].fr[0]), sw = Math.sin(this.clock * 3.1) * .05 * (1 - (S.bite || 0)), H = h * u * .93, W = h * M[4] * -S.d * (1 + (1 - u) * .12), vis = [M[0], M[1], M[2], M[1] + (M[3] - M[1]) * u * .93], c = '#8c5c9c';
      for (let i = 0; i < 2; i++) { const v = (this.clock * .7 + i * .5) % 1; this.sp('ring', S.x, S.y + 3, 50 + v * 60, 24 + v * 28, 0, foam, .55 * (1 - v) * (.3 + u)); } this.sp('shadow', S.x, S.y + 1, 76, 30, 0, '#000000', .3 + u * .4);
      if (u > .03) { this.flush(this.atlas); const [a, b, d] = rgb(c), lunge = (S.bite || 0) * .5; if (this.sun.sh > .03) this.cast(vis, S.x, S.y, W, H, M[5], .9); this.q(vis, S.x + (.5 - M[5]) * W, S.y - H / 2 + 3, W, H, sw + lunge * S.d, a, b, d, .5, 1, 0, sw, this.clock * 5, .9, 8 + 3 + .5); this.flush(this.mobT); }
      if (u > .03) for (let i = -2; i < 3; i++) this.sp('ball', S.x + i * 13, S.y + 6 - Math.abs(i) * 2 + Math.sin(this.clock * 5 + i) * 1.5, 20, 11, 0, foam, .6 * u); this.flush(this.atlas);
    } });
  }
  // banc de nuages : volutes empilées qui roulent lentement, éclairées de l'intérieur par la foudre
  cloud(x1, y1, x2, y2, n, c, al, id, lvl, dt, hole) {   // hole : les nuages s'écartent devant le ver
    const C = this.clock, mist = lvl < 2, H = mist ? 62 : 96, sz = mist ? .62 : .92, fl = lvl > 1 && dt && Math.random() < .02 * lvl ? Math.random() : -1; if (fl >= 0) (this.bolts || (this.bolts = {}))[id] = [fl, C]; const b = (this.bolts || {})[id];
    for (const [dy, k, sh, off] of [[-30, .82, .22, .5], [-8, 1, .04, 0], [14, .74, -.16, .3]]) for (let i = 0; i <= n; i++) { const u = Math.min(1, (i + off) / n), q = (i * 7 + id * 3 + dy * dy) % 5, s = (118 + q * 13) * k * sz * (.3 + .7 * al), x = x1 + (x2 - x1) * u + Math.sin(C * .4 + i * 1.7 + dy) * 7 + (i * 53 + id * 17) % 41 - 20, y = y1 + (y2 - y1) * u - H - dy * -.9 + Math.sin(C * .7 + i * 2.1) * 4; const [r, g, B] = rgb(shade(c, sh)); this.q(this.S['nuage' + (i + id + (dy & 1)) % 3], x, y, (i & 1 ? -s : s) * 1.12, s * .98, 0, r * (mist ? .8 : .58), g * (mist ? .8 : .58), B * (mist ? .84 : .61), 1, (mist ? .44 : .86) * al * (hole ? 1 - hole.up * .92 * Math.max(0, 1 - Math.max(0, Math.hypot(x - hole.x, (y - hole.y + 80) * .8) - 45) / 70) : 1), 0, 0, 0, 0, 8); }
    if (b && C - b[1] < .22) { const x = x1 + (x2 - x1) * b[0], y = y1 + (y2 - y1) * b[0] - H, a = 1 - (C - b[1]) / .22; this.sp('glow', x, y, 210, 130, 0, lvl > 2 ? '#c8a0ff' : '#cfe4ff', a, .9); }
  }
  // aperçu pendant le tracé
  ghostWall(p, g, c) {
    if (g.start) this.sp('range', p.x1, p.y1, WALL.len * 2, WALL.len * 2, 0, p.long ? '#ffb040' : '#ffffff', .5); const n = Math.max(2, Math.round(p.L / 34)), v = this.ground.look.lave ? '#ff7a1a' : c, d = Math.max(2, Math.round(p.L / 9));
    for (const [s, q, a] of [[62, '#2a1a0c', .5], [44, p.ok ? v : c, .75]]) for (let i = 0; i <= d; i++) this.sp('dot', p.x1 + (p.x2 - p.x1) * i / d, p.y1 + (p.y2 - p.y1) * i / d, s, s, 0, q, a * .55);
    if (p.ok) this.cloud(p.x1, p.y1, p.x2, p.y2, n, '#93a4b8', .7, 1, 1, 0);
    for (const [x, y] of [[p.x1, p.y1], [p.x2, p.y2]]) { this.sp('ring', x, y, 34, 34, 0, '#ffffff', .95); this.sp('ball', x, y, 13, 13, 0, c, 1); }
  }
  // avant la vague : des chevrons montrent par où chaque couche va passer
  paths(L) { for (const p of L) { const s = 58, o = this.clock * 70 % s; for (let d = o; d < p.len; d += s) { const i = Math.min(p.pts.length - 2, d / p.step | 0), a = p.pts[i], b = p.pts[i + 1], u = d / p.step - i, x = a[0] + (b[0] - a[0]) * u, y = a[1] + (b[1] - a[1]) * u; if (x < this.x0 || x > this.x1 || y < this.y0 || y > this.y1) continue; const r = Math.atan2(b[1] - a[1], b[0] - a[0]), al = .85 * Math.min(1, d / 80, (p.len - d) / 80); for (const [c, w, q] of [['#140a05', 24, .75], [p.c, 15, 1], [p.c, 9, 1]]) for (const e of [2.5, -2.5]) this.seg(x + Math.cos(r) * 12, y + Math.sin(r) * 12, x + Math.cos(r + e) * 13, y + Math.sin(r + e) * 13, w, c, al * q, 0); } } }
  sky(sim, dt) {
    const S = sim.wx, C = this.clock, x0 = this.x0, y0 = this.y0, W = this.x1 - x0, H = this.y1 - y0, cx = x0 + W / 2, cy = y0 + H / 2, u = 1 / this.cam.z * (this.cv.width / 1500), full = (c, a, add = 0) => this.sp('white', cx, cy, W * 1.1, H * 1.1, 0, c, a, add);
    if (this.flash > 0) { full('#dfeaff', this.flash * .8, .4); this.flash -= dt * 2; } if (!S) { this.skyA = 0; return; }
    this.skyA = Math.min(1, (this.skyA || 0) + dt * .6); const a = this.skyA * Math.min(1, (S.T - S.t) / 2), mod = (v, m) => ((v % m) + m) % m;
    const fall = (n, vx, vy, len, w, c, al, sw = 0) => { for (let i = 0; i < n; i++) { const f = .6 + (i * 7 % 10) / 16, x = x0 + mod(i * 197.3 * u + C * vx * f * u - x0 * .9 + Math.sin(C * 1.6 + i) * sw * u, W), y = y0 + mod(i * 131.7 * u + C * vy * f * u - y0 * .9, H), l = Math.hypot(vx, vy) || 1; len ? this.seg(x, y, x + vx / l * len * f * u, y + vy / l * len * f * u, w * u, c, al * a * f, .2) : this.sp('dot', x, y, w * f * u, w * f * u, 0, c, al * a, .2); } };
    const mist = (n, vx, c, al, sz) => { for (let i = 0; i < n; i++) { const x = x0 - 300 * u + mod(i * 419 * u + C * vx * u - x0 * .8, W + 600 * u), y = y0 + mod(i * 263 * u - y0 * .8 + Math.sin(C * .3 + i) * 30 * u, H); this.sp('fume', x, y, sz * u, sz * .6 * u, i, c, al * a); } };
    switch (S.k) {
      case 'orage': full('#101a30', .34 * a); fall(170, -260, 1100, 40, 3, '#bcd4ee', .5); break;
      case 'crue': full('#16304a', .24 * a); fall(230, -120, 1000, 46, 3.4, '#a8d0f0', .55); break;
      case 'vent': fall(70, 1500, 120, 190, 5, '#ffffff', .22); fall(40, 800, 160, 0, 8, '#9aa84a', .8, 60); break;
      case 'sable': full('#c98a3a', .26 * a); mist(26, 420, '#d8a45c', .3, 560); fall(150, 1300, 160, 60, 3.5, '#f0d090', .4); break;
      case 'seisme': full('#4a3018', .16 * a); this.shake = Math.max(this.shake, 1.4 * a); if (dt && Math.random() < .4) this.part('ball', x0 + Math.random() * W, y0 + Math.random() * H, 0, -90, 6, .5, '#7a6248', { g: 340 }); break;
      case 'blizzard': full('#c8dcf0', .2 * a); fall(300, 520, 420, 0, 13, '#ffffff', .95, 40); mist(16, 300, '#e6f0fa', .16, 620); break;
      case 'meteores': full('#7a1c08', .24 * a); fall(130, 60, -220, 0, 7, '#ffa040', .9, 30); fall(60, -40, 140, 0, 6, '#5a4a44', .7, 30); break;
      case 'brume': full('#5a8a78', .12 * a); mist(34, 46, '#b8d8c8', .24, 760); break;
      case 'lune': full('#7a0a10', .26 * a); fall(80, 20, -60, 0, 7, '#ff5a4a', .7, 40); break;
    }
  }
  // éléments de base qui composent un canon, sans doublon
  bases(w) { if (w.bk !== w.ess.join()) { w.bk = w.ess.join(); const s = new Set(), go = k => ESS[k].from ? ESS[k].from.forEach(go) : s.add(k); w.ess.forEach(go); w.bs = [...s]; } return w.bs; }
  // un projectile « rafale » est allongé, un « boulet » est rond
  byForm(sim, s) { if (s.long === undefined) { const t = sim.byId(s.t); s.long = !!t && t.form === 'rafale'; } return s.long; }
}
