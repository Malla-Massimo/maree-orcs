// Le terrain : herbe et terre peintes, mélangées par la carte graphique selon la forme des chemins, falaises des plateaux, décor.
'use strict';
// Couleurs par thème. g, d : [couleur, force] appliqués à l'herbe et à la terre ; bd : bord d'herbe ; cl : roche ; v : variante des portes et des grottes ; amb : lumière du lieu, posée sur tout ; soil : terre remuée ; veg : teinte des herbes ; eau : clair et profond des rivières ; wood : la forêt autour ; fl : fleurs ; wet : flaques ; bu : éclat des buissons ; sparse : herbe rare
const LOOK = {
  prairie:   { amb: [1.03, 1.01, .94], soil: '#6a4c2e', g: ['#7fae3c', .15, .96], d: ['#93765a', .5, .84], cl: ['#b8a98c', .2, 1.05], v: 'vert',   tree: ['arbre_0', 'arbre_1'], rock: 'roche', bush: ['Nbuis_0', 'Nbuis_1', 'Nbuis_2', 'Nbuis_3'], veg: ['#7f9a3e', .12], eau: ['#3f7f96', '#14323f'], wood: ['Nchene_0', 'Nchene_1', 'Nchene_2', 'Nchene_3', 'Npin_0', 'Npin_1'], fl: 1, wet: .9 },
  automne:   { amb: [1.03, .99, .92], soil: '#63432a', g: ['#a8923a', .66, .9], d: ['#94694a', .5, .84], cl: ['#a8876a', .4, 1], v: 'roux',   tree: ['roux_0', 'roux_1'], rock: 'rousse', bush: ['Nbuir_0', 'Nbuir_1', 'Nbuis_1'], veg: ['#a8802e', .7], eau: ['#4a7f8a', '#1a3238'], wood: ['Nroux_0', 'Nroux_1', 'Nroux_2', 'Npin_2'], fl: .7, wet: .8 },
  desert:    { amb: [1.03, 1, .93], soil: '#a87a48', g: ['#9c9a48', .6, .86], d: ['#cdb184', .78, .84], cl: ['#c98a52', .8, 1.08], v: 'sable',  tree: ['cactus_0', 'cactus_1'], rock: 'gres', bush: ['Ngres_2', 'Ncactus_1'], veg: ['#b88a3c', .85], bu: 1.6, eau: ['#3fa5a0', '#125058'], wood: ['Ncactus_0', 'Ncactus_1', 'Ncactus_2', 'Ngres_0', 'Ngres_1'], fl: .12, wet: 0, sparse: .3 },
  marais:    { amb: [.9, .95, .84], soil: '#463a26', g: ['#5f7a44', .55, .82], d: ['#7a6a4a', .55, .78], cl: ['#6a6a54', .5, .85], v: 'marais', tree: ['saule_0', 'saule_1'], rock: 'roche', bush: ['Nbuis_1', 'Nbuis_3'], veg: ['#58703a', .55], eau: ['#5c7a48', '#1c2c1c'], wood: ['Nsaule_0', 'Nsaule_1', 'Npin_3', 'Nchene_2'], fl: .35, wet: 1.5 },
  neige:     { amb: [.94, 1, 1.1], soil: '#76828e', g: ['#dce8f2', .95, 1.02], d: ['#8e9cac', .82, .8], cl: ['#a4b4c4', .75, 1.12], v: 'neige',  tree: ['neige_0', 'neige_1'], rock: 'glace', bush: ['Nglace_2', 'Nneige_1'], veg: ['#b4c6d6', .85], bu: 2.3, eau: ['#8fd0e8', '#2a6488'], wood: ['Nneige_0', 'Nneige_1', 'Nneige_2'], fl: 0, wet: .5, sparse: .35 },
  citadelle: { amb: [1.02, 1, .96], soil: '#6a5c48', g: ['#7aa648', .25, 1.02], d: ['#978872', .6, .84], cl: ['#b0aa9c', .5, 1.05], v: 'vert',   tree: ['arbre_0', 'arbre_1', 'sapin_0'], rock: 'roche', bush: ['Nbuis_0', 'Nbuis_1', 'Nbuis_2', 'Nbuis_3'], veg: ['#7f9a3e', .15], eau: ['#3f7f96', '#14323f'], wood: ['Nchene_0', 'Nchene_1', 'Nchene_3', 'Npin_0', 'Npin_1', 'Npin_2'], fl: 1, wet: .7 },
  tombes:    { amb: [.86, .88, 1.02], soil: '#4c4654', g: ['#5c627e', .82, .74], d: ['#8a8292', .8, .8], cl: ['#6a667c', .75, .8], v: 'mort',   tree: ['mort_0', 'mort_1'], rock: 'ardoise', bush: ['Nbuis_1', 'Nbuis_3'], veg: ['#5a607c', .8], bu: 1.4, eau: ['#4c7a86', '#101c30'], wood: ['Nmort_0', 'Nmort_1', 'Nmort_2', 'Npin_3'], fl: .1, wet: 1, woodTint: 1 },
  volcan:    { amb: [1.08, .9, .82], soil: '#38241c', g: ['#4c403e', .92, .62], d: ['#7c5c4c', .78, .74], cl: ['#5c4743', .85, .84], v: 'lave',   tree: ['pic_0', 'pic_1'], rock: 'basalte', bush: ['Nbasalte_1', 'Nbasalte_2'], hot: 1, veg: ['#4e3c36', .85], eau: ['#ffb02a', '#c22a06'], lave: 1, wood: ['Npic_0', 'Npic_1', 'Nbasalte_0', 'Nmort_1'], fl: 0, wet: 0, sparse: .3 },
  cristal:   { amb: [.98, .92, 1.1], soil: '#5a4678', g: ['#7058a8', .85, .92], d: ['#a08cc8', .8, .8], cl: ['#7a62b0', .8, .95], v: 'violet', tree: ['cristal_0', 'cristal_1'], rock: 'violet', bush: ['Nviolet_1', 'Ncristal_0'], veg: ['#7a5cc0', .85], bu: 1.5, eau: ['#7ae8f0', '#3a2a90'], wood: ['Ncristal_0', 'Ncristal_1', 'Nviolet_0'], fl: .3, wet: .6, sparse: .6 },
};
// hauteur des grands éléments du décor, en unités
const TALL = { Nchene: 138, Npin: 150, Nroux: 130, Nsaule: 126, Nneige: 136, Nmort: 118, Ncactus: 88, Npic: 104, Ncristal: 100, Ngres: 50, Nbasalte: 52, Nviolet: 52, Nardoise: 52, Nrousse: 52 };
const _hx = h => [1, 3, 5].map(i => parseInt(h.substr(i, 2), 16) / 255);

class Ground {
  constructor(gl) {
    this.gl = gl; const sh = (t, s) => { const o = gl.createShader(t); gl.shaderSource(o, '#version 300 es\n' + s); gl.compileShader(o); if (!gl.getShaderParameter(o, gl.COMPILE_STATUS) && !gl.isContextLost()) throw new Error(gl.getShaderInfoLog(o)); return o; };
    const prog = (v, f) => { const p = gl.createProgram(); gl.attachShader(p, sh(gl.VERTEX_SHADER, v)); gl.attachShader(p, sh(gl.FRAGMENT_SHADER, f)); gl.linkProgram(p); if (!gl.getProgramParameter(p, gl.LINK_STATUS) && !gl.isContextLost()) throw new Error(gl.getProgramInfoLog(p)); return new Proxy({ p }, { get: (o, k) => k in o ? o[k] : (o[k] = gl.getUniformLocation(p, k)) }); };
    this.P = prog(`uniform vec3 uView,uCam; out vec2 w; void main(){ vec2 q=vec2(gl_VertexID&1,gl_VertexID>>1)*2.-1.; gl_Position=vec4(q,0,1); w=uCam.xy+vec2(q.x,-q.y*uView.z)*uView.xy*.5/uCam.z; }`, `precision highp float; in vec2 w; out vec4 o;
uniform sampler2D uG,uD,uF,uM,uN,uL,uH; uniform vec2 uS,uE; uniform vec4 cG,cD; uniform vec2 uB; uniform float uHot,uTime,uWet,uLava; uniform vec3 uSun,uSky,cW0,cW1; uniform vec4 uR[8]; uniform vec4 uI[8]; uniform int uNR; uniform float uK;
vec3 tint(vec3 c, vec4 k, float f){ float l=dot(c,vec3(.34,.52,.14)); return mix(c, k.rgb*l*2.3, k.a)*f; }
float sdf(vec2 p){ return texture(uF,(p+uE*.5)/uE/vec2(textureSize(uF,0))).r; }
float grit(vec2 p){ return (texture(uN,p/171.+.37).r-.5)*9.+(texture(uN,p/310.).g-.5)*7.; }
// la rivière la plus proche : distance, position le long du lit, écart signé, numéro
vec2 rn;
vec4 river(vec2 p){ vec4 b=vec4(999.,0.,0.,0.); for(int i=0;i<uNR;i++){ vec2 a=uR[i].xy,e=uR[i].zw-a; float l=length(e); e/=l; vec2 q=p-a; float k=dot(q,e),c=clamp(k,0.,l*uI[i].y),y=dot(q,vec2(-e.y,e.x)); y+=sin(k*.032+float(i)*2.)*4.*smoothstep(0.,50.,min(k,l-k)); float d=length(vec2(k-c,y))+9.*(1.-smoothstep(0.,46.,k))+9.*smoothstep(l-46.,l,k); if(d<b.x){ b=vec4(d,k,y,float(i)); vec2 t=vec2(k-c,y); rn=(e*t.x+vec2(-e.y,e.x)*t.y)/max(length(t),.5); } } return b; }
// bord du dessus des terrasses, distance signée (positive dessus)
float bord(vec2 p){ return texture(uH,(p+uE*.5)/uE/vec2(textureSize(uH,0))).r; }
float trench(float d){ return 9.*smoothstep(31.,15.,d)-2.4*smoothstep(44.,33.,d)*smoothstep(25.,33.,d); }
void main(){
  vec4 n=texture(uN,w/310.), n2=texture(uN,w/171.+.37), big=texture(uN,w/1500.+.2);
  float g0=((n2.r-.5)*9.+(n.g-.5)*7.)*uK, raw=sdf(w), s=raw+g0;
  vec2 u=w/390.; vec3 g1=texture(uG,u).rgb, g2=texture(uG,mat2(.72,.69,-.69,.72)*u*.83+.31).rgb; vec3 g=mix(g1,g2,smoothstep(.42,.58,n.b));
  vec3 d1=texture(uD,u*1.02).rgb, d2=texture(uD,mat2(.55,-.83,.83,.55)*u*.9+.17).rgb; vec3 d=mix(d1,d2,smoothstep(.4,.6,n.r));
  float gl=dot(g,vec3(.33)), dl=dot(d,vec3(.33));
  g=tint(g,cG,uB.x); g=mix(vec3(dot(g,vec3(.34,.52,.14))),g,.88)*(.74+big.g*.42)*(.86+n.r*.28); d=tint(d,cD,uB.y); d=mix(vec3(dot(d,vec3(.34,.52,.14))),d,.86)*(.8+big.r*.36);
  // relief et humidité, calculés une fois pour toutes à l'ouverture de la carte
  vec4 rl=texture(uL,(w+130.)/(uS+260.)); vec2 q=min(w,uS-w), gr=(rl.rg-.502)*6.*smoothstep(-128.,-90.,min(q.x,q.y));
  vec4 rv=vec4(999.,0.,0.,0.); if(uNR>0){ rv=river(w); float a=rv.x+g0*.55; if(a<60.) gr-=rn*(trench(a+1.)-trench(a-1.))*.5; }
  vec3 nn=normalize(vec3(-gr*mix(.95,.6,smoothstep(-3.,5.,s)),1.)); float lit=clamp(dot(nn,uSun)/uSun.z,.42,1.75);
  float far=smoothstep(40.,-260.,min(q.x,q.y));   // hors de la carte : le sous-bois
  vec4 m=texture(uM,clamp(w/uS,0.,1.)); m.rg*=step(0.,min(q.x,q.y)); m.b=max(m.b,far*.8);
  float tp=bord(w), up=smoothstep(-.9,.9,tp), pied=smoothstep(-33.,-27.,tp)*(1.-up);
  float edge=mix(max(smoothstep(-3.,3.,s+(dl-gl)*16.*uK),pied),0.,up);   // l'herbe mord sur la terre selon le grain du sol
  float worn=smoothstep(-26.,-2.,s)*smoothstep(.38,.7,n2.g*.5+n.b*.5); g=mix(g,d*.9,worn*.38*(1.-up));
  d*=1.-.3*smoothstep(9.,0.,s); d*=1.+.09*smoothstep(20.,44.,s);
  float gt=smoothstep(26.,44.,s)*smoothstep(.6,.72,n.b*.6+n2.g*.4)*(1.-uHot); d=mix(d,g*.95,gt*.4);   // touffes au milieu des grands passages
  // flaques au fond des ornières
  float pk=rl.b, pud=uWet*smoothstep(.665,.7,pk+uWet*.02)*smoothstep(9.,16.,s)*(1.-gt); d*=1.-.24*smoothstep(.52,.66,pk)*min(uWet,1.)*smoothstep(6.,14.,s);
  g=mix(g,g*vec3(1.13,1.14,1.05),m.r); { float gu=.5+.5*sin(uTime*.8-w.x*.0052-w.y*.0021+1.6*sin(w.y*.0043+uTime*.13)); g*=.95+.17*gu*gu*(.6+.8*n.g); } g*=1.-.3*m.b;
  vec3 c=mix(g,d,edge); c*=1.-.5*m.g*(1.-m.r); c*=mix(1.,lit,mix(.85,.95,edge)*(1.-.7*smoothstep(-8.,0.,tp)*smoothstep(16.,8.,tp)));
  // terrasses : pied de falaise sombre, herbe plus claire en haut. Le rebord est la même roche que la falaise (cliffs)
  c*=1.-.42*pied*exp(min(tp,0.)/8.); c*=1.+.07*up; c*=1.-.16*up*smoothstep(12.,3.,tp);
  pud=clamp(pud,0.,1.)*edge; if(pud>.01){ vec2 r1=vec2(texture(uN,w/210.+vec2(uTime*.012,uTime*.008)).g,texture(uN,w/170.-vec2(uTime*.01,uTime*.013)).r)-.5; float sk=texture(uN,w/520.+r1*.09+uTime*.004).b; vec3 rf=uSky*mix(vec3(.36,.44,.52),vec3(.74,.8,.84),smoothstep(.3,.75,sk)); float gris=dot(c,vec3(.34,.52,.14)); c=mix(c,mix(c*.38,rf*mix(vec3(1.),c/max(gris,.05),.45),.1+.3*smoothstep(.42,.72,sk)),pud*.86); }
  if(uHot>0.){ float k=abs(n2.g-.5)+abs(n.r-.5)*.7; c+=vec3(1.,.32,.05)*smoothstep(.035,.0,k)*(1.-edge)*(.7+.3*sin(uTime*1.3+n.g*9.)); }
  if(uNR>0){ vec4 r=rv; if(r.x<70.){ vec4 I=uI[int(r.w)]; float x=r.x+g0*.55, lv=I.x, fill=I.z;
    float bank=smoothstep(33.+lv*4.,21.,x); vec3 mud=d*mix(vec3(.62,.55,.48),vec3(.42,.38,.34),smoothstep(30.,15.,x)); if(lv>1.5) mud*=vec3(.86,.84,.78); c=mix(c,mud*mix(1.,lit,.95),bank*.94*(1.-up));
    float wa=smoothstep(1.2,-1.2,x-17.*fill)*step(.02,fill)*(1.-up); if(wa>0.){
      float t=uTime; vec2 a1=vec2(r.y/150.-t*.11,r.z/64.), a2=vec2(r.y/84.-t*.2,r.z/40.+.4); float f1=texture(uN,a1).r, f2=texture(uN,a2).g, f3=texture(uN,vec2(r.y/260.-t*.06,r.z/110.+.7)).b, deep=smoothstep(17.,2.,x);
      float wv=(f1-texture(uN,a1+vec2(.012,.03)).r)+(f2-texture(uN,a2+vec2(.02,.04)).g); vec3 wc=mix(cW0*.8,cW1,deep*.78+(f3-.5)*.35);
      if(uLava>0.){ wc=mix(cW1,cW0,smoothstep(.4,.62,f1*.6+f2*.4)); wc=mix(wc,vec3(.12,.05,.04),smoothstep(.56,.68,f3)*.85); wc+=cW0*.25; }
      else { wc=mix(wc,mix(cW0,uSky,.5),clamp(.16+wv*2.2,0.,.75)); wc+=uSky*smoothstep(.1,.24,wv)*.4; float foam=smoothstep(10.,16.5,x)*smoothstep(.4,.68,f2*.55+n2.g*.45+wv*.5); wc=mix(wc,vec3(.88,.95,.95)*(.4+.6*uSky),foam*.5); wc*=1.-.4*smoothstep(8.,17.,x)*(1.-foam); }
      if(lv>2.5){ float gh=smoothstep(.5,.7,f1*.6+f3*.5); wc=mix(wc,vec3(.16,.95,.72),gh*.5)+vec3(.03,.2,.15); }
      c=mix(c,wc,wa); }
    if(lv>2.5) c+=vec3(.02,.2,.14)*smoothstep(58.,14.,x)*(1.-wa)*(.8+.2*sin(uTime*2.)); if(uLava>0.) c+=vec3(.5,.13,.02)*smoothstep(52.,14.,x)*(1.-wa)*fill; } }
  o=vec4(c,1); }`);
    // passe préparatoire : pente du terrain (rouge, vert) et humidité (bleu)
    this.Q = prog(`uniform vec2 uS; out vec2 w; void main(){ vec2 q=vec2(gl_VertexID&1,gl_VertexID>>1); gl_Position=vec4(q*2.-1.,0,1); w=q*(uS+260.)-130.; }`, `precision highp float; in vec2 w; out vec4 o; uniform sampler2D uF,uN; uniform vec2 uE; uniform float uK;
float sdf(vec2 p){ return texture(uF,(p+uE*.5)/uE/vec2(textureSize(uF,0))).r; }
float grit(vec2 p){ return (texture(uN,p/171.+.37).r-.5)*9.+(texture(uN,p/310.).g-.5)*7.; }
// relief : talus d'herbe, ornières qui suivent le chemin, lit des rivières
float relief(vec2 p){ float g=grit(p)*uK,s=sdf(p)+g,a=texture(uN,p/230.).b; float h=smoothstep(4.,-9.,s)*4.6; vec2 r=vec2(s-15.-a*9.,s-27.-a*9.); float on=smoothstep(.34,.62,texture(uN,p/520.+.6).g); vec2 e=exp(-r*r*.13); h-=(e.x+e.y)*1.05*on; r+=4.; e=exp(-r*r*.2); h+=(e.x+e.y)*.35*on;
  h+=(texture(uN,p/223.+.7).g-.5)*1.5*smoothstep(-2.,8.,s); h+=(texture(uN,p/150.+.2).r-.5)*7.*smoothstep(2.,-14.,s); return h; }
void main(){ vec2 e=vec2(1.6,0.); float h=relief(w); vec2 g=vec2(relief(w+e.xy)-h,relief(w+e.yx)-h)/e.x; float pk=texture(uN,vec2(w.x/530.,w.y/330.)+.45).r*.46+texture(uN,vec2(w.x/197.,w.y/118.)+.1).b*.3+texture(uN,w/1500.+.2).g*.24; o=vec4(g/6.+.502,pk,1.); }`);
    this.fbo = gl.createFramebuffer();
    this.T = prog(`layout(location=0) in vec4 a; uniform vec3 uView,uCam; out vec2 v; void main(){ v=a.zw; vec2 p=(a.xy-uCam.xy)*uCam.z*2./uView.xy; gl_Position=vec4(p.x,-p.y*uView.z,0,1); }`, `precision mediump float; in vec2 v; out vec4 o; uniform sampler2D uT,uN; uniform vec4 cK;
// une seule roche, dépliée d'un bloc : v.y est la distance à l'arête, négative sur le rebord, positive sur la falaise. Les fissures passent de l'un à l'autre.
void main(){ vec4 c=texture(uT,vec2(v.x,v.y/115.+.4)); vec3 q=c.rgb; float l=dot(q,vec3(.34,.52,.14)), t=-v.y/13.; q=mix(q,cK.rgb*l*2.1,cK.a);
 float n=texture(uN,vec2(v.x*2.,.3)).r*.5+texture(uN,vec2(v.x*6.,.7+t*.1)).g*.32+texture(uN,vec2(v.x*21.,.2+t*.35)).b*.36-.08, a=1.; q*=v.y<0.?1.12:mix(.5,.3,smoothstep(0.,34.,v.y)); q*=1.+.2*exp(-abs(v.y)*1.1);
 if(v.y<0.) a=1.-smoothstep(n*1.2-.1,n*1.2+.08,t); o=vec4(q*a,a); }`);
    this.vao = gl.createVertexArray(); this.vaoT = gl.createVertexArray(); this.buf = gl.createBuffer(); gl.bindVertexArray(this.vaoT); gl.bindBuffer(gl.ARRAY_BUFFER, this.buf); gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 4, gl.FLOAT, false, 0, 0); gl.bindVertexArray(null);
    this.tG = this.tile(IMG.grass); this.tD = this.tile(IMG.dirt); this.tK = this.tile(IMG.falaise); this.tN = this.tile(this.noise());
  }
  tile(src) { const gl = this.gl, t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, t); gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, src); gl.generateMipmap(gl.TEXTURE_2D); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR); const e = gl.getExtension('EXT_texture_filter_anisotropic'); if (e) gl.texParameterf(gl.TEXTURE_2D, e.TEXTURE_MAX_ANISOTROPY_EXT, 4); return t; }
  noise() {   // bruit répétable, trois canaux indépendants
    const N = 256, im = new ImageData(N, N), r = seeded(5); for (let ch = 0; ch < 3; ch++) { const f = new Float32Array(N * N); for (const [p, a] of [[4, .5], [8, .28], [16, .14], [32, .08]]) { const g = Float32Array.from({ length: p * p }, r); for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) { const u = x / N * p, v = y / N * p, i = u | 0, j = v | 0; let s = u - i, t = v - j; s = s * s * (3 - 2 * s); t = t * t * (3 - 2 * t); const q = (a, b) => g[b % p * p + a % p]; f[y * N + x] += a * ((q(i, j) * (1 - s) + q(i + 1, j) * s) * (1 - t) + (q(i, j + 1) * (1 - s) + q(i + 1, j + 1) * s) * t); } } for (let i = 0; i < N * N; i++) im.data[i * 4 + ch] = Math.max(0, Math.min(255, (f[i] - .5) * 1.7 * 255 + 128)); }
    for (let i = 3; i < N * N * 4; i += 4) im.data[i] = 255; return im;
  }
  set(map) {
    const gl = this.gl; this.map = map; this.look = LOOK[map.L.theme]; if (this.tF) { gl.deleteTexture(this.tF); gl.deleteTexture(this.tM); }
    const a = Float32Array.from(map.sdf, v => Math.max(-80, Math.min(80, v))); const flat = (t, f) => { for (const [k, v] of [[gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE], [gl.TEXTURE_MIN_FILTER, gl.LINEAR]]) gl.texParameteri(gl.TEXTURE_2D, k, v); return t; };
    this.tF = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, this.tF); gl.pixelStorei(gl.UNPACK_ALIGNMENT, 1); gl.texImage2D(gl.TEXTURE_2D, 0, gl.R16F, map.gw, map.gh, 0, gl.RED, gl.FLOAT, a); gl.pixelStorei(gl.UNPACK_ALIGNMENT, 4); flat();
    { const P = this.Q, W = Math.min(2600, Math.round((map.w + 260) / 1.8)), H = Math.round(W * (map.h + 260) / (map.w + 260)); if (this.tL) gl.deleteTexture(this.tL); this.tL = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, this.tL); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, W, H, 0, gl.RGBA, gl.UNSIGNED_BYTE, null); flat();
      gl.useProgram(P.p); gl.bindVertexArray(this.vao); gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, this.tN); gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, this.tF); gl.uniform1i(P.uF, 0); gl.uniform1i(P.uN, 1); gl.uniform2f(P.uS, map.w, map.h); gl.uniform2f(P.uE, map.c, map.c); gl.uniform1f(P.uK, map.net ? .3 : 1);   // parois nettes : le bord dessiné suit le vrai mur
      gl.bindFramebuffer(gl.FRAMEBUFFER, this.fbo); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, this.tL, 0); gl.viewport(0, 0, W, H); gl.disable(gl.BLEND); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4); gl.enable(gl.BLEND); gl.bindFramebuffer(gl.FRAMEBUFFER, null);
      gl.bindTexture(gl.TEXTURE_2D, this.tL); gl.generateMipmap(gl.TEXTURE_2D); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR); }
    // masque des plateaux, de leur ombre et des sous-bois
    const k = Math.min(.5, 2048 / map.w), cv = mkCv(Math.round(map.w * k), Math.round(map.h * k)), c = cv.getContext('2d'); c.fillStyle = '#000'; c.fillRect(0, 0, cv.width, cv.height); c.scale(k, k); c.globalCompositeOperation = 'lighter';
    const P = (p, dx, dy) => { c.beginPath(); const n = p.length; c.moveTo((p[n - 1][0] + p[0][0]) / 2 + dx, (p[n - 1][1] + p[0][1]) / 2 + dy); for (let i = 0; i < n; i++) { const a = p[i], b = p[(i + 1) % n]; c.quadraticCurveTo(a[0] + dx, a[1] + dy, (a[0] + b[0]) / 2 + dx, (a[1] + b[1]) / 2 + dy); } c.closePath(); c.fill(); };
    const T = (dx, dy) => { c.beginPath(); if (map.plein) c.rect(-400, -400, map.w + 800, map.h + 800); for (const o of map.terr) { o.haut.forEach((q, i) => i ? c.lineTo(q[0] + dx, q[1] + dy) : c.moveTo(q[0] + dx, q[1] + dy)); c.closePath(); } c.fill('evenodd'); };
    c.fillStyle = 'rgba(0,255,0,.17)'; for (let i = 0; i < 6; i++) T(3 + i * 3, 10 + i * 4); c.fillStyle = 'rgba(0,0,255,.75)'; for (const o of map.isl) if (o.kind === 'forest') P(o.poly, 0, 0);
    c.fillStyle = '#f00'; T(0, 0);
    if (this.tH) gl.deleteTexture(this.tH); this.tH = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, this.tH); gl.pixelStorei(gl.UNPACK_ALIGNMENT, 1); gl.texImage2D(gl.TEXTURE_2D, 0, gl.R16F, map.gw, map.gh, 0, gl.RED, gl.FLOAT, map.rim); gl.pixelStorei(gl.UNPACK_ALIGNMENT, 4); flat();
    this.tM = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, this.tM); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, cv); flat();
    // terrasses : la falaise, du bord jusqu'au chemin là où elle fait face, fond sombre derrière les rochers (pierres)
    const V = []; for (const o of map.terr) {
      const A = o.haut, B = o.bas, n = A.length;
      let T = 0; for (let i = 0; i < n; i++) T += Math.hypot(B[(i + 1) % n][0] - B[i][0], B[(i + 1) % n][1] - B[i][1]); const k = Math.max(1, Math.round(T / 383)) / T; let u = 0;   // un nombre entier de tours de texture : pas de raccord visible
      const quad = (l, a, b, c, d) => l.push(...a, ...b, ...c, ...c, ...b, ...d); for (let i = 0; i < n; i++) { const j = (i + 1) % n, a = A[i], b = A[j], p = B[i], q = B[j], u1 = u + Math.hypot(q[0] - p[0], q[1] - p[1]) * k, e = p[1] - a[1], f = q[1] - b[1];
        if (e > .3 || f > .3) quad(V, [...a, u, 0], [...b, u1, 0], [p[0], p[1] + 3, u, e + 3], [q[0], q[1] + 3, u1, f + 3]);
        u = u1; }
    }
    this.nv = V.length / 4; gl.bindBuffer(gl.ARRAY_BUFFER, this.buf); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(V), gl.STATIC_DRAW);
    this.plant(map);
    // grands bâtiments : [image, x, y, unités par pixel, miroir]
    const L = this.look; this.big = []; for (const q of map.caves) if (q.dy) this.deco.push(['trou', q.x, q.y + 34, 190, false, 1]); else this.big.push(['grotte_' + L.v, q.x - q.dx * 6, q.y + 26, .87, q.dx < 0]);
    if (map.ring) this.big.push(['citadelle_' + map.gates.length, map.cx, map.cy, 205 / 3.75 / 1, false]), map.gates.forEach(g => this.deco.push(['portail', map.cx + Math.cos(g.a) * 226, map.cy + Math.sin(g.a) * 205 + 26, 112, false, 1])); else for (const g of map.gates) this.big.push(['porte_' + L.v, g.x + 26, g.y + 34, 1.3, false]); this.deco.sort((a, b) => a[2] - b[2]);
    for (const b of this.big) { const M = SPR.misc[b[0]]; b.k = M[4] * b[3]; b.w = M[0] * b.k; b.h = M[1] * b.k; b.ax = M[2]; b.ay = M[3]; }
  }
  // Décor : [sprite, x, y, hauteur, retourné, sans ombre, teinte]. deco : ce qui dépasse, trié avec les tours ; low : tapis d'herbes, de fleurs et de cailloux, dessiné sous la horde.
  plant(map) {
    const L = this.look, D = this.deco = [], F = this.low = [], r = seeded(map.w * 7 + map.h), any = l => l[Math.floor(r() * l.length)], has = n => SPR.deco.s[n], C = map.c, veg = [..._hx(L.veg[0]), L.veg[1]], hv = [..._hx(L.g[0]).map(v => v * L.g[2]), L.g[1]], bv = veg.map((v, i) => i < 3 ? v * (L.bu || 1) : v), bush = L.bush;
    const ij = (x, y) => Math.max(0, Math.min(map.gh - 1, Math.round(y / C))) * map.gw + Math.max(0, Math.min(map.gw - 1, Math.round(x / C))), at = (x, y) => map.sdf[ij(x, y)], bord = (x, y) => map.rim[ij(x, y)] > -30 && map.rim[ij(x, y)] < 13, doors = [...map.caves, ...map.gates], off = (x, y, d) => doors.every(q => (q.x - x) ** 2 + (q.y - y) ** 2 > d * d);
    const tall = (x, y, k) => { const n = any(L.wood), t = n.split('_')[0]; D.push([n, x, y, (TALL[t] || 60) * k, r() < .5, 0, L.woodTint && t === 'Npin' ? veg : null]); }, rock = (x, y, h, F = D) => F.push(['N' + L.rock + '_' + (h > 24 ? r() * 3 | 0 : 1 + r() * 3 | 0), x, y, h, r() < .5, 0, null]), shrub = (x, y, h, F = D) => F.push([any(bush), x, y, h, r() < .5, 0, L.woodTint ? bv : null]);
    for (const d of map.deco) d.k === 'tree' ? tall(d.x, d.y, d.s * .92) : rock(d.x, d.y, 34 * d.s);
    // la forêt continue au-delà de la carte
    const M = this.margin = Math.max(760, map.w * .26); for (let y = -M; y < map.h + M; y += 58) for (let x = -M; x < map.w + M; x += 74) { const X = x + r() * 58, Y = y + r() * 46, out = Math.max(-X, -Y, X - map.w, Y - map.h); if (out < 6 || !off(X, Y, 150)) continue; const v = r(); if (v < .7) tall(X, Y, .8 + r() * .55); else if (v < .86) shrub(X, Y, 26 + r() * 18); else if (v < .92) rock(X, Y, 20 + r() * 26); }
    // lisières, plateaux et pieds de falaise : buissons, rochers, souches
    for (const f of map.flat) { const s = at(f.x, f.y); if (s > -14 || bord(f.x, f.y)) continue; const v = r(); if (v < .13) shrub(f.x, f.y, 17 + r() * 15); else if (v < .19) rock(f.x, f.y, 10 + r() * 13); else if (v < .21 && L.veg[1] < .75) D.push([any(['souche_a', 'souche_b']), f.x, f.y, 24, r() < .5]); }
    this.pierres(map, seeded(map.w * 3 + map.h), hv);
    // le tapis : dense par plaques, plus clair ailleurs
    const k = Math.min(1.45, Math.max(1, Math.sqrt(map.w * map.h / 4.4e6))), sx = 11 * k, sy = 8.5 * k, wv = (x, y) => Math.sin(x * .011 + Math.sin(y * .009) * 2) + Math.sin(y * .017 + x * .006), P = 120;
    for (let y = -P; y < map.h + P; y += sy) for (let x = -P; x < map.w + P; x += sx) {
      const X = x + r() * sx * 1.5, Y = y + r() * sy * 1.5, s = at(X, Y), v = r(), g = wv(X, Y), q = r();
      if (s < 3 && bord(X, Y)) continue;
      if (s < -5) {
        const dense = (.86 + g * .1) * (L.sparse ? .45 + L.sparse * .55 : 1), fl = .5 * L.fl * (wv(Y * 1.7 + 300, X * 1.7) > .5 ? .2 : .035);
        if (v < fl) { const c = wv(X * .6 + 900, Y * .6), n = c > .5 ? 'jau_' + any('ab') : c < -.7 ? 'rou_' + any('abc') : 'mar_' + any('abc'); F.push([n, X, Y, 5.5 + q * 3, r() < .5, 1, null]); }
        else if (v < fl + .025 * L.fl) F.push(['paq_' + any('ab'), X, Y, 6 + q * 3, r() < .5, 1, null]);
        else if (v < dense) F.push(['Nherbe_' + any('012345'), X, Y, (11 + r() * 5 + g * 1.4) * (k > 1.2 ? 1.12 : 1), r() < .5, 1, hv]);
      } else if (s > 3 && s < 60) { if (v < (s < 14 ? .045 : .012)) rock(X, Y, 3 + q * 5, F); else if (s > 32 && v > .985 && L.veg[1] < .8) F.push(['Nherbe_' + any('012345'), X, Y, 8 + q * 4, r() < .5, 1, hv]); }
    }
    for (let i = D.length - 1; i >= 0; i--) if (!has(D[i][0])) D.splice(i, 1); F.sort((a, b) => a[2] - b[2]); this.lowKey = null;
  }
  // Les bords des terrasses : de vrais rochers posés côte à côte. Pans de falaise devant, blocs sur les côtés, pierres et herbes hautes derrière.
  pierres(map, r, hv) {
    const L = this.look, N = 'N' + L.rock + '_', S = SPR.nat.s, R = this.roc = [], G = [], C = map.c, at = (x, y) => map.sdf[Math.max(0, Math.min(map.gh - 1, Math.round(y / C))) * map.gw + Math.max(0, Math.min(map.gw - 1, Math.round(x / C)))];
    const put = (n, x, y, h, t) => R.push([N + n, x, y, h, r() < .5, t]), herbe = (x, y, h) => { G.push(['Nherbe_' + (r() * 6 | 0), x, y, h, r() < .5, 1, hv]); };
    const PAN = [1.15, .75, .42, .36];   // demi-largeur des pans F0 à F3, en unités du modèle
    for (const o of map.terr) {
      const B = o.bas, A = o.haut, n = B.length, cx = map.plein ? -1e9 : B.reduce((q, b) => q + b[0], 0) / n, e = i => B[i % n][1] - A[i % n][1]; let s0 = 0; for (let i = 0; i < n; i++) if (e(i) < e(s0)) s0 = i;   // on part de l'arrière
      for (let i = s0, end = s0 + n; i < end;) {
        const p = B[i % n], h = e(i);
        if (h > o.H * .4) {   // face visible : le plus grand pan qui suit le bord
          let best = 3, stop = i + 1, mx = p[0], my = p[1];
          for (let k = 0; k < 4; k++) { const w = 2 * PAN[k] * h / .7 * (k === 3 ? .72 : .84); let j = i, len = 0, lo = p[1], hi = p[1]; while (len < w && j < end && e(j + 1) > o.H * .4) { const a = B[j % n], b = B[(j + 1) % n]; len += Math.abs(b[0] - a[0]) + Math.abs(b[1] - a[1]) * .5; lo = Math.min(lo, b[1]); hi = Math.max(hi, b[1]); j++; } if (len >= w * .8 && hi - lo < 5 + h * .12 || k === 3) { best = k; stop = Math.max(i + 1, j); const m = B[(i + stop >> 1) % n]; mx = m[0]; my = (m[1] + hi) / 2; break; } }
          const H = e(i + stop >> 1) || h, v = best === 3 ? r() : 0, m = v > .72 ? '1' : v > .5 ? 'F2' : 'F' + best, u = Math.max(H, 11) / .7 * (best === 3 ? .9 + r() * .28 : .97 + r() * .1); put(m, mx + (best === 3 ? (r() - .5) * 5 : 0), my - u * .15, u * S[N + m][6] * (m === '1' ? .86 : 1), u * .5); i = stop;
        } else if (h > o.H * .04) {   // le mur descend et rentre dans l'herbe : des blocs serrés, de plus en plus bas
          const u = Math.max(h, o.H * .34) / .7 * (.95 + r() * .2), m = r() < .6 ? 'F3' : 'F2', a = A[i % n]; put(m, p[0], p[1] + 1, u * S[N + m][6], u * .5); herbe(a[0] + (a[0] < cx ? 11 : -11) + (r() - .5) * 6, a[1] + 3, 9 + r() * 4); i++;
        } else { for (let q = 0; q < 4; q++) { const b = B[(i + 1) % n], t = (q + r()) / 4; G.push(['Nherbe_' + (r() * 6 | 0), p[0] + (b[0] - p[0]) * t, p[1] + (b[1] - p[1]) * t + 4 + q % 2 * 4, 11 + r() * 5, r() < .5, 1, hv]); } i++; }   // derrière : pas de pierre, un bord d'herbe épais
      }
      for (let i = 0; i < n; i++) { const q = A[i], h = B[i][1] - q[1]; if (h > o.H * .3) for (let k = 0; k < 3; k++) herbe(q[0] + (r() - .5) * 12, q[1] - h * (.05 + r() * .45), 9 + r() * 5); }
    }
    // les bois ont une lisière de pierres basses, dans la même roche
    for (const o of map.isl) if (o.kind === 'forest') for (let i = 0, P = o.poly, n = P.length; i < n; i++) { const a = P[i], b = P[(i + 1) % n], m = Math.max(1, Math.round(Math.hypot(b[0] - a[0], b[1] - a[1]) / 15)); for (let k = 0; k < m; k++) { let x = a[0] + (b[0] - a[0]) * k / m, y = a[1] + (b[1] - a[1]) * k / m, q = 0; while (at(x, y) > -5 && q++ < 14) { x += (o.x - x) * .06; y += (o.y - y) * .06; } if (at(x, y) > -5) continue; const v = r(); if (v < .3) { const h = 13 + r() * r() * 20; put(r() * 4 | 0, x, y, h, h * .4); for (const e of [-.5, 0, .5]) herbe(x + h * e, y + 3, h * .45 + 4); } else herbe(x, y + 2, 10 + r() * 5); } }
    R.sort((a, b) => a[2] - b[2]); G.sort((a, b) => a[2] - b[2]); this.brins = G;
  }
  // rivières creusées : le lit s'ouvre d'un bout à l'autre, puis l'eau monte
  rivers(walls, t) { const L = this.riv = []; for (const w of walls) if (L.length < 8) { if (w.born === undefined) w.born = t < 1 ? -9 : t; const a = Math.max(0, t - w.born); L.push({ w, a: [w.x1, w.y1, w.x2, w.y2], i: [w.lvl, Math.min(1, a / .9), Math.min(1, Math.max(0, (a - .5) / 1.3)), 0] }); } }
  view(P, cam, w, h, flip) { const gl = this.gl; gl.useProgram(P.p); gl.uniform3f(P.uView, w, h, flip); gl.uniform3f(P.uCam, cam.x, cam.y, cam.z); }
  draw(cam, w, h, flip) {
    const gl = this.gl, P = this.P, m = this.map, L = this.look; this.view(P, cam, w, h, flip); gl.bindVertexArray(this.vao); [this.tG, this.tD, this.tF, this.tM, this.tN, this.tL, this.tH].forEach((t, i) => { gl.activeTexture(gl.TEXTURE0 + i); gl.bindTexture(gl.TEXTURE_2D, t); }); gl.activeTexture(gl.TEXTURE0);
    ['uG', 'uD', 'uF', 'uM', 'uN', 'uL', 'uH'].forEach((n, i) => gl.uniform1i(P[n], i)); gl.uniform2f(P.uS, m.w, m.h); gl.uniform2f(P.uE, m.c, m.c); gl.uniform1f(P.uK, m.net ? .3 : 1); const col = (u, [c, a]) => { const q = _hx(c); gl.uniform4f(u, q[0], q[1], q[2], a); }; gl.uniform2f(P.uB, L.g[2], L.d[2]); col(P.cG, L.g); col(P.cD, L.d); gl.uniform1f(P.uHot, L.hot || 0);
    gl.uniform1f(P.uTime, this.time || 0); gl.uniform1f(P.uWet, L.wet); gl.uniform1f(P.uLava, L.lave || 0); gl.uniform3f(P.uSun, ...(this.sun || [-.45, -.5, .74])); gl.uniform3f(P.uSky, ...(this.skyC || [.74, .84, .92])); gl.uniform3f(P.cW0, ..._hx(L.eau[0])); gl.uniform3f(P.cW1, ..._hx(L.eau[1]));
    const V = this.riv || []; gl.uniform1i(P.uNR, V.length); if (V.length) { gl.uniform4fv(P['uR[0]'], V.flatMap(r => r.a)); gl.uniform4fv(P['uI[0]'], V.flatMap(r => r.i)); }
    gl.disable(gl.BLEND); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4); gl.enable(gl.BLEND);
  }
  cliffs(cam, w, h, flip) { const gl = this.gl; if (!this.nv) return; const P = this.T, [c, a, f] = this.look.cl, q = _hx(c); this.view(P, cam, w, h, flip); gl.bindVertexArray(this.vaoT); gl.uniform4f(P.cK, q[0] * f, q[1] * f, q[2] * f, a); gl.uniform1i(P.uT, 0); gl.uniform1i(P.uN, 1); gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, this.tN); gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, this.tK); gl.drawArrays(gl.TRIANGLES, 0, this.nv); }
}
