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
  cristal:   { amb: [.98, .92, 1.1], soil: '#5a4678', g: ['#7058a8', .85, .92], d: ['#a08cc8', .62, .74], cl: ['#7a62b0', .8, .95], v: 'violet', tree: ['cristal_0', 'cristal_1'], rock: 'violet', bush: ['Nviolet_1', 'Ncristal_0'], veg: ['#7a5cc0', .85], bu: 1.5, eau: ['#7ae8f0', '#3a2a90'], wood: ['Ncristal_0', 'Ncristal_1', 'Nviolet_0'], fl: .3, wet: .6, sparse: .6 },
};
// fleurs de chaque lieu : couleurs, quantité, buissons fleuris
const FLEURS = { prairie: [['blanche', 'jaune', 'rouge', 'bleue', 'rose', 'violette'], 1, ['Nfbuis_0', 'Nfbuis_1', 'Nfbuis_2']], citadelle: [['rouge', 'jaune', 'blanche', 'rose', 'bleue'], 1, ['Nfbuis_0', 'Nfbuis_1']], automne: [['orange', 'jaune', 'rouge', 'blanche'], .9, ['Nfbuis_1', 'Nbuir_0', 'Nbuir_1']], desert: [['rose', 'jaune', 'orange'], .5, ['Ncactus_1']], marais: [['violette', 'blanche', 'jaune', 'rose'], .9, ['Nfbuis_2', 'Nfbuis_1']], neige: [['bleue', 'blanche'], .4, []], tombes: [['bleue', 'blanche', 'violette'], .6, ['Nfbuis_2']], volcan: [['rouge', 'orange'], .45, []], cristal: [['cyan', 'rose', 'violette'], .8, ['Nfbuis_2', 'Ncristal_0']] };
// plantes grimpantes : bande de img/vigne.webp (0 lierre, 1 sarments secs), teinte et force
const VIGNES = { prairie: [0, '#5a8a34', 0], citadelle: [0, '#5a8a34', 0], automne: [0, '#b8481e', .72], desert: [0, '#8a9440', .4], marais: [0, '#5a6e30', .55], neige: [1, '#b8c6d6', .6], tombes: [0, '#4c5a68', .65], volcan: [1, '#4a3630', .5], cristal: [0, '#7a58c8', .7] };
const BANDES = ['roche', 'rousse', 'ardoise', 'gres', 'glace', 'basalte', 'violet'];   // falaises de img/falaise.webp, de haut en bas
// hauteur des grands éléments du décor, en unités
const TALL = { Nchene: 138, Npin: 150, Nroux: 130, Nsaule: 126, Nneige: 136, Nmort: 118, Ncactus: 88, Npic: 104, Ncristal: 100, Ngres: 50, Nbasalte: 52, Nviolet: 52, Nardoise: 52, Nrousse: 52 };
const _hx = h => [1, 3, 5].map(i => parseInt(h.substr(i, 2), 16) / 255);

class Ground {
  constructor(gl) {
    this.gl = gl; const sh = (t, s) => { const o = gl.createShader(t); gl.shaderSource(o, '#version 300 es\n' + s); gl.compileShader(o); if (!gl.getShaderParameter(o, gl.COMPILE_STATUS) && !gl.isContextLost()) throw new Error(gl.getShaderInfoLog(o)); return o; };
    const prog = (v, f) => { const p = gl.createProgram(); gl.attachShader(p, sh(gl.VERTEX_SHADER, v)); gl.attachShader(p, sh(gl.FRAGMENT_SHADER, f)); gl.linkProgram(p); if (!gl.getProgramParameter(p, gl.LINK_STATUS) && !gl.isContextLost()) throw new Error(gl.getProgramInfoLog(p)); return new Proxy({ p }, { get: (o, k) => k in o ? o[k] : (o[k] = gl.getUniformLocation(p, k)) }); };
    this.P = prog(`uniform vec3 uView,uCam; out vec2 w; void main(){ vec2 q=vec2(gl_VertexID&1,gl_VertexID>>1)*2.-1.; gl_Position=vec4(q,0,1); w=uCam.xy+vec2(q.x,-q.y*uView.z)*uView.xy*.5/uCam.z; }`, `precision highp float; in vec2 w; layout(location=0) out vec4 o; layout(location=1) out vec4 om;
uniform sampler2D uG,uD,uF,uM,uN,uL,uH,uDn,uV,uVn; uniform float uPbr; uniform vec2 uS,uE; uniform vec4 cG,cD; uniform vec2 uB; uniform float uRas,uHot,uTime,uWet,uLava; uniform vec3 uSun,uSky,cW0,cW1; uniform vec4 uR[8]; uniform vec4 uI[8]; uniform int uNR; uniform float uK;
vec3 tint(vec3 c, vec4 k, float f){ float l=dot(c,vec3(.34,.52,.14)); return mix(c, k.rgb*l*2.3, k.a)*f; }
float sdf(vec2 p){ return texture(uF,(p+uE*.5)/uE/vec2(textureSize(uF,0))).r; }
float grit(vec2 p){ return (texture(uN,p/171.+.37).r-.5)*9.+(texture(uN,p/310.).g-.5)*7.; }
// la rivière la plus proche : distance, position le long du lit, écart signé, numéro
vec2 rn;
vec4 river(vec2 p){ vec4 b=vec4(999.,0.,0.,0.); for(int i=0;i<uNR;i++){ vec2 a=uR[i].xy,e=uR[i].zw-a; float l=length(e); e/=l; vec2 q=p-a; float k=dot(q,e),c=clamp(k,0.,l*uI[i].y),y=dot(q,vec2(-e.y,e.x)); y+=sin(k*.032+float(i)*2.)*4.*smoothstep(0.,50.,min(k,l-k)); float d=length(vec2(k-c,y))+9.*(1.-smoothstep(0.,46.,k))+9.*smoothstep(l-46.,l,k); if(d<b.x){ b=vec4(d,k,y,float(i)); vec2 t=vec2(k-c,y); rn=(e*t.x+vec2(-e.y,e.x)*t.y)/max(length(t),.5); } } return b; }
// bord du dessus des terrasses, distance signée (positive dessus)
vec3 niv; float bord(vec2 p){ niv=texture(uH,(p+uE*.5)/uE/vec2(textureSize(uH,0))).rgb; return niv.r; }
float trench(float d){ return 9.*smoothstep(31.,15.,d)-2.4*smoothstep(44.,33.,d)*smoothstep(25.,33.,d); }
void main(){
  vec4 n=texture(uN,w/310.), n2=texture(uN,w/171.+.37), big=texture(uN,w/1500.+.2);
  float g0=((n2.r-.5)*9.+(n.g-.5)*7.)*uK, raw=sdf(w), s=raw+g0;
  vec2 u=w/390.; vec3 g1=texture(uG,u).rgb, g2=texture(uG,mat2(.72,.69,-.69,.72)*u*.83+.31).rgb; vec3 g=mix(g1,g2,smoothstep(.42,.58,n.b)); g=mix(g,textureLod(uG,u,5.5).rgb*.8,uRas);   // sous les touffes, un fond uni et sombre : pas de brins couchés
  // couches : terre tassée et mottes, puis gravier là où le terrain en a, mélangées selon leur hauteur
  mat2 mr=mat2(.55,-.835,.835,.55); vec2 ud=w/470., ue=mr*ud*.93+.17, ug=w/300.; vec3 q1=texture(uDn,ud).rgb, q2=uPbr>.5?texture(uDn,ue).rgb:q1, q3=texture(uVn,ug).rgb; float k2=smoothstep(-.12,.12,(n.r-.5)*1.6+(q2.b-q1.b)*.5)*step(.5,uPbr);
  vec3 d=texture(uD,ud).rgb; if(uPbr>.5) d=mix(d,texture(uD,ue).rgb,k2); vec2 nd=mix(q1.rg*2.-1.,(q2.rg*2.-1.)*mr,k2); float hd=mix(q1.b,q2.b,k2);
  float gm=max(.8*smoothstep(19.,1.,s)*smoothstep(.3,.6,n2.r+.12),smoothstep(.56,.74,n2.b*.6+n.g*.4)*.62)*(1.-uHot*.5), gk=smoothstep(-.05,.07,gm+(q3.b-.5)*.95-.5-(hd-.5)*.25); d=mix(d,texture(uV,ug).rgb,gk); nd=mix(nd,q3.rg*2.-1.,gk); hd=mix(hd,q3.b,gk);
  float gl=dot(g,vec3(.33)), dl=dot(d,vec3(.33));
  g=tint(g,cG,uB.x); g=mix(vec3(dot(g,vec3(.34,.52,.14))),g,.88)*(.74+big.g*.42)*(.86+n.r*.28); d=tint(d,cD,uB.y); d=mix(vec3(dot(d,vec3(.34,.52,.14))),d,.92)*(1.12+big.r*.5);
  // relief et humidité, calculés une fois pour toutes à l'ouverture de la carte
  vec4 rl=texture(uL,(w+130.)/(uS+260.)); vec2 q=min(w,uS-w), gr=(rl.rg-.502)*6.*smoothstep(-128.,-90.,min(q.x,q.y));
  vec4 rv=vec4(999.,0.,0.,0.); if(uNR>0){ rv=river(w); float a=rv.x+g0*.55; if(a<60.) gr-=rn*(trench(a+1.)-trench(a-1.))*.5; }
  vec3 nn=vec3(0.);
  float far=smoothstep(40.,-260.,min(q.x,q.y));   // hors de la carte : le sous-bois
  vec4 m=texture(uM,clamp(w/uS,0.,1.)); m.rg*=step(0.,min(q.x,q.y)); m.b=max(m.b,far*.8);
  nn=normalize(vec3(-gr*mix(.95,.6,smoothstep(-3.,5.,s))+nd*1.15*smoothstep(-6.,2.,s),1.)); float lit=clamp(dot(nn,uSun)/uSun.z,.35,1.75); lit=mix(lit,1.,uPbr);
  float tp=bord(w), up=smoothstep(-.9,.9,tp), pied=smoothstep(-33.,-27.,tp)*(1.-up);
  float edge=mix(max(smoothstep(-3.,3.,s+(hd-.55)*9.*uK),pied),0.,up);   // l'herbe mord sur la terre selon le grain du sol
  float worn=smoothstep(-26.,-2.,s)*smoothstep(.38,.7,n2.g*.5+n.b*.5); g=mix(g,d*.9,worn*.38*(1.-up));
  d*=1.-.3*smoothstep(9.,0.,s); d*=1.+.09*smoothstep(20.,44.,s);
  float gt=smoothstep(26.,44.,s)*smoothstep(.6,.72,n.b*.6+n2.g*.4)*(1.-uHot); d=mix(d,g*.95,gt*.4);   // touffes au milieu des grands passages
  // flaques au fond des ornières
  float pk=rl.b, pud=uWet*smoothstep(.672,.745,pk+uWet*.02)*smoothstep(9.,16.,s)*(1.-gt); d*=1.-.24*smoothstep(.52,.66,pk)*min(uWet,1.)*smoothstep(6.,14.,s);
  g=mix(g,g*vec3(1.13,1.14,1.05),m.r); { float gu=.5+.5*sin(uTime*.8-w.x*.0052-w.y*.0021+1.6*sin(w.y*.0043+uTime*.13)); g*=.95+.17*gu*gu*(.6+.8*n.g); } g*=1.-.3*m.b;
  vec3 c=mix(g,d,edge); c*=1.-.5*m.g*(1.-m.r); c*=mix(1.,lit,mix(.85,.95,edge)*(1.-.7*smoothstep(-8.,0.,tp)*smoothstep(16.,8.,tp)));
  // terrasses : pied de falaise sombre, herbe plus claire en haut. Le rebord est la même roche que la falaise (cliffs)
  float terr=0.; { // deux niveaux : l'étage du haut est clair et doré, son bord est de terre battue et de petits cailloux
    float ht=smoothstep(0.,3.,niv.g)*up, bz=niv.g+(n2.r-.5)*11.+(hd-.5)*7., tr=max(smoothstep(17.,9.,bz)*ht,smoothstep(.45,.75,niv.b+(n2.g-.5)*.7+(hd-.5)*.5)*up*step(.01,abs(niv.g)));
    vec3 te=mix(d*1.12,mix(d,texture(uV,ug*1.7).rgb,.75)*1.25,smoothstep(.45,.7,n.g)); c*=1.+ht*vec3(.24,.17,-.02); c=mix(c,te*mix(1.,lit,.9),tr*.9); c*=1.+.22*ht*smoothstep(9.,2.,niv.g); terr=tr; }
  c*=1.-.42*pied*exp(min(tp,0.)/8.); c*=1.+.07*up; c*=1.-.16*up*smoothstep(12.,3.,tp);
  pud=clamp(pud*smoothstep(.75,.45,hd-pud*.25),0.,1.)*edge; float wat=0., glo=mix(.03,.12+.14*gk+.3*smoothstep(.5,.66,pk)*min(uWet,1.),edge); glo=mix(glo,.13,terr);
  if(uPbr>.5&&pud>.01){ c*=mix(1.,.34,pud); vec2 r1=vec2(texture(uN,w/90.+vec2(uTime*.02,uTime*.013)).g,texture(uN,w/76.-vec2(uTime*.016,uTime*.02)).r)-.5; nn=normalize(mix(nn,vec3(r1*.07,1.),smoothstep(.25,.7,pud))); wat=smoothstep(.3,.75,pud); glo=mix(glo,.5,pud); }
  else if(pud>.01){ vec2 r1=vec2(texture(uN,w/210.+vec2(uTime*.012,uTime*.008)).g,texture(uN,w/170.-vec2(uTime*.01,uTime*.013)).r)-.5; float sk=texture(uN,w/520.+r1*.09+uTime*.004).b; vec3 rf=uSky*mix(vec3(.36,.44,.52),vec3(.74,.8,.84),smoothstep(.3,.75,sk)); float gris=dot(c,vec3(.34,.52,.14)); c=mix(c,mix(c*.38,rf*mix(vec3(1.),c/max(gris,.05),.45),.1+.3*smoothstep(.42,.72,sk)),pud*.86); }
  if(uHot>0.){ float k=abs(n2.g-.5)+abs(n.r-.5)*.7; c+=vec3(1.,.32,.05)*smoothstep(.035,.0,k)*(1.-edge)*(.7+.3*sin(uTime*1.3+n.g*9.)); }
  if(uNR>0){ vec4 r=rv; if(r.x<70.){ vec4 I=uI[int(r.w)]; float x=r.x+g0*.55, lv=I.x, fill=I.z;
    float bank=smoothstep(33.+lv*4.,21.,x); vec3 mud=d*mix(vec3(.62,.55,.48),vec3(.42,.38,.34),smoothstep(30.,15.,x)); if(lv>1.5) mud*=vec3(.86,.84,.78); c=mix(c,mud*mix(1.,lit,.95),bank*.94*(1.-up));
    float wa=smoothstep(1.2,-1.2,x-17.*fill)*step(.02,fill)*(1.-up); if(wa>0.){
      float t=uTime; vec2 a1=vec2(r.y/150.-t*.11,r.z/64.), a2=vec2(r.y/84.-t*.2,r.z/40.+.4); float f1=texture(uN,a1).r, f2=texture(uN,a2).g, f3=texture(uN,vec2(r.y/260.-t*.06,r.z/110.+.7)).b, deep=smoothstep(17.,2.,x);
      float wv=(f1-texture(uN,a1+vec2(.012,.03)).r)+(f2-texture(uN,a2+vec2(.02,.04)).g); vec3 wc=mix(cW0*.8,cW1,deep*.78+(f3-.5)*.35);
      if(uLava>0.){ wc=mix(cW1,cW0,smoothstep(.4,.62,f1*.6+f2*.4)); wc=mix(wc,vec3(.12,.05,.04),smoothstep(.56,.68,f3)*.85); wc+=cW0*.25; glo=mix(glo,.62,wa); nn=normalize(mix(nn,vec3((f1-.5)*.8,(f2-.5)*.8,1.),wa)); }
      else { if(uPbr>.5) wc=mix(cW0,cW1,smoothstep(17.,5.,x)); else { wc=mix(wc,mix(cW0,uSky,.5),clamp(.16+wv*2.2,0.,.75)); wc+=uSky*smoothstep(.1,.24,wv)*.4; } float foam=smoothstep(10.,16.5,x)*smoothstep(.4,.68,f2*.55+n2.g*.45+wv*.5); wc=mix(wc,vec3(.88,.95,.95)*(.4+.6*uSky),foam*.5); wat=max(wat,wa*(1.-foam*.6)); { vec2 e=vec2(.02,0.); float h0=f1+f2*.7; vec2 g2=vec2(texture(uN,a1+e).r+texture(uN,a2+e).g*.7-h0,texture(uN,a1+e.yx*2.).r+texture(uN,a2+e.yx*2.).g*.7-h0); nn=normalize(mix(nn,vec3(-g2*1.5,1.),wa)); } wc*=1.-.4*smoothstep(8.,17.,x)*(1.-foam); }
      if(lv>2.5){ float gh=smoothstep(.5,.7,f1*.6+f3*.5); wc=mix(wc,vec3(.16,.95,.72),gh*.5)+vec3(.03,.2,.15); }
      c=mix(c,wc,wa); }
    if(lv>2.5) c+=vec3(.02,.2,.14)*smoothstep(58.,14.,x)*(1.-wa)*(.8+.2*sin(uTime*2.)); if(uLava>0.) c+=vec3(.5,.13,.02)*smoothstep(52.,14.,x)*(1.-wa)*fill; } }
  om=vec4(nn.xy*.5+.5,mix(glo,1.,wat),1.); o=vec4(c,1); }`);
    // passe préparatoire : pente du terrain (rouge, vert) et humidité (bleu)
    this.Q = prog(`uniform vec2 uS; out vec2 w; void main(){ vec2 q=vec2(gl_VertexID&1,gl_VertexID>>1); gl_Position=vec4(q*2.-1.,0,1); w=q*(uS+260.)-130.; }`, `precision highp float; in vec2 w; out vec4 o; uniform sampler2D uF,uN; uniform vec2 uE; uniform float uK;
float sdf(vec2 p){ return texture(uF,(p+uE*.5)/uE/vec2(textureSize(uF,0))).r; }
float grit(vec2 p){ return (texture(uN,p/171.+.37).r-.5)*9.+(texture(uN,p/310.).g-.5)*7.; }
// relief : talus d'herbe, ornières qui suivent le chemin, lit des rivières
float relief(vec2 p){ float g=grit(p)*uK,s=sdf(p)+g,a=texture(uN,p/230.).b; float h=smoothstep(4.,-9.,s)*4.6; vec2 r=vec2(s-15.-a*9.,s-27.-a*9.); float on=smoothstep(.34,.62,texture(uN,p/520.+.6).g); vec2 e=exp(-r*r*.13); h-=(e.x+e.y)*1.05*on; r+=4.; e=exp(-r*r*.2); h+=(e.x+e.y)*.35*on;
  h+=(texture(uN,p/223.+.7).g-.5)*1.5*smoothstep(-2.,8.,s); h+=(texture(uN,p/150.+.2).r-.5)*7.*smoothstep(2.,-14.,s); return h; }
void main(){ vec2 e=vec2(1.6,0.); float h=relief(w); vec2 g=vec2(relief(w+e.xy)-h,relief(w+e.yx)-h)/e.x; float pk=texture(uN,vec2(w.x/530.,w.y/330.)+.45).r*.46+texture(uN,vec2(w.x/197.,w.y/118.)+.1).b*.3+texture(uN,w/1500.+.2).g*.24; o=vec4(g/6.+.502,pk,1.); }`);
    this.fbo = gl.createFramebuffer();
    // falaises : une bande continue de roche, relevée en 3D, qui suit le bord. uGb : écrit relief, base et épaisseur pour la lumière, comme les arbres
    this.T = prog(`layout(location=0) in vec4 a; layout(location=1) in vec2 b; uniform vec3 uView,uCam; uniform float uGb; out vec2 v; out vec2 pw; flat out float fe; out float by; void main(){ v=a.zw; pw=a.xy; by=b.x-uCam.y; fe=b.y; vec2 p=(a.xy-uCam.xy)*uCam.z*2./uView.xy; gl_Position=vec4(p.x,-p.y*uView.z,uGb>0.?clamp(-by/2200.,-.99,.99):0.,1); }`, `precision highp float; in vec2 v; in vec2 pw; flat in float fe; in float by; layout(location=0) out vec4 o; layout(location=1) out vec4 om; uniform sampler2D uT,uW,uN; uniform float uGb,uPbr,uTime,uMu; uniform vec3 uSun,uSunC,uCam; uniform vec4 uVg;
// la pierre s'enfonce dans la terre au pied du mur (d : hauteur au-dessus du pied), puis les plantes grimpantes poussent par-dessus
void main(){ float y=(4.+clamp(v.y,0.,1.)*424.)/864., d=by-2.+uCam.y-pw.y, gr=(texture(uN,pw/61.).r-.5)*9.+(texture(uN,pw/23.).g-.5)*5.; vec4 c=texture(uT,vec2(v.x,y)); vec3 n=texture(uT,vec2(v.x,y+.5)).rgb; float f=smoothstep(-1.6,1.6,d+gr*.5-1.5);
 vec2 vu=vec2(v.x+sin(uTime*1.1+pw.x*.05)*.00022*clamp(d*.1,0.,1.),y); vec4 g=texture(uW,vu); vec3 gn=texture(uW,vu+vec2(0.,.5)).rgb; g*=smoothstep(-4.,-1.,d);
 if(uGb>0.){ if(max(c.a*f,g.a)<.42) discard; n=normalize((g.a>.4?gn:n)*2.-1.); o=vec4(n.xy,by,mod(fe,1000.)+1000.); return; }
 if(fe>1000.) c.rgb*=mix(1.32,.94,smoothstep(.08,.34,v.y))*(1.-.22*smoothstep(16.,0.,d));
 float ob=texture(uW,vec2(v.x-.0022,y-.011)).a*(1.-g.a), pi=smoothstep(-2.,13.,d+gr*.4); c.rgb*=(1.-.5*ob)*mix(.5,1.,pi); c.rgb*=(uPbr>.5?1.22:1.)*uMu; g.rgb=mix(g.rgb,uVg.rgb*dot(g.rgb,vec3(.34,.52,.14))*2.3,uVg.a);
 g.rgb*=.7; c*=f; float sh=.6*smoothstep(-12.,1.,d+gr*.25)*(1.-smoothstep(2.,5.,d)); vec4 m=vec4(n.xy,.24,1.)*c.a; m=vec4(gn.xy,.06,1.)*g.a+m*(1.-g.a); n=mix(n,gn,g.a); c=g+c*(1.-g.a); c.a+=sh*(1.-c.a); om=m; if(uPbr<.5) c.rgb*=.5+uSunC*max(0.,dot(n*2.-1.,uSun))*1.05; o=c; }`);
    this.vao = gl.createVertexArray(); this.vaoT = gl.createVertexArray(); this.buf = gl.createBuffer(); gl.bindVertexArray(this.vaoT); gl.bindBuffer(gl.ARRAY_BUFFER, this.buf); gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 4, gl.FLOAT, false, 24, 0); gl.enableVertexAttribArray(1); gl.vertexAttribPointer(1, 2, gl.FLOAT, false, 24, 16); gl.bindVertexArray(null);
    this.tG = this.tile(IMG.grass); this.tD = this.tile(IMG.dirt); this.tDn = this.tile(IMG.dirt_n); this.tV = this.tile(IMG.gravier); this.tVn = this.tile(IMG.gravier_n); this.tK = null; this.vg = -1; this.kf = ''; this.tN = this.tile(this.noise());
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
    if (this.tH) gl.deleteTexture(this.tH); this.tH = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, this.tH); gl.pixelStorei(gl.UNPACK_ALIGNMENT, 1); { const q = new Float32Array(map.gw * map.gh * 4); map.rim.forEach((v, i) => { q[i * 4] = v; q[i * 4 + 1] = map.niv[i]; q[i * 4 + 2] = map.use[i]; q[i * 4 + 3] = 1; }); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA16F, map.gw, map.gh, 0, gl.RGBA, gl.FLOAT, q); } gl.pixelStorei(gl.UNPACK_ALIGNMENT, 4); flat();
    // qualité légère : l'étage du bas est assombri et le mur y pose son ombre (les autres qualités le font dans lumiere.js)
    if (this.tO) gl.deleteTexture(this.tO); this.tO = null; if (map.etages.length) { const k = mkCv(map.gw, map.gh), x = k.getContext('2d'), im = x.createImageData(map.gw, map.gh); map.niv.forEach((v, i) => { const s = v < 0 ? 1 - .5 * Math.min(1, Math.max(0, (24 + v) / 14)) : 1; im.data.set(v < 0 && map.rim[i] > -20 ? [212 * s, 226 * s, 240 * s, 255] : [255, 255, 255, 255], i * 4); }); x.putImageData(im, 0, 0); this.tO = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, this.tO); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, k); flat(); }
    this.tM = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, this.tM); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, cv); flat();
    // terrasses : la bande de falaise suit le bord. Elle s'abaisse quand le bord tourne, et disparaît derrière
    const V = [], KU = .7455 / 1.22, r0 = seeded(map.w + map.h * 3); for (const o of [...map.terr, ...map.etages]) {
      const A = o.haut, B = o.bas, n = A.length, ry = v => (1.0033 - v) / 1.6533, k = KU / (16 * o.H); let u = r0();
      // l'échelle des pierres ne change jamais : quand le mur baisse, le sol en cache le bas. s : ce qui reste du rebord moussu et de l'ombre au pied
      const q = o.H / KU, col = i => { const a = A[i][1], e = B[i][1] - a, s = Math.min(1, Math.max(0, e / o.H * 2.2)), z = 12 * s; return [[a - .473 * s * q, .53 + .473 * s], [a, .53], [B[i][1] + z, .53 - (e + z) / q]]; };
      let i0 = 0; if (!o.ouvert) for (let i = 0; i < n; i++) if (B[i][1] - A[i][1] < B[i0][1] - A[i0][1]) i0 = i;
      for (let c = 0; c < n - (o.ouvert || 0); c++) { const i = (i0 + c) % n, j = (i + 1) % n, e = B[i][1] - A[i][1], f = B[j][1] - A[j][1], u1 = u + Math.hypot(B[j][0] - B[i][0], (B[j][1] - B[i][1]) * .8) * k;
        if (e > .6 || f > .6) { const P = col(i), Q = col(j), th = Math.max(e, f) * .5 + 1 + (o.ouvert ? 1000 : 0), pt = (x, p, w, b) => V.push(x, p[0], w, ry(p[1]), b, th); for (let m = 0; m < 2; m++) { const a = () => pt(A[i][0], P[m], u, B[i][1] + 2), b = () => pt(A[j][0], Q[m], u1, B[j][1] + 2), c = () => pt(A[i][0], P[m + 1], u, B[i][1] + 2), d = () => pt(A[j][0], Q[m + 1], u1, B[j][1] + 2); a(); b(); c(); c(); b(); d(); } }
        u = u1; }
    }
    if (this.kf !== this.look.rock) {   // seule la roche du lieu est envoyée à la carte graphique
      this.kf = this.look.rock; if (this.tK) gl.deleteTexture(this.tK); const mx = Math.min(4096, gl.getParameter(gl.MAX_TEXTURE_SIZE)), k = mkCv(mx, 864), c = k.getContext('2d'); c.drawImage(IMG.falaise, 0, BANDES.indexOf(this.kf) * 864, 4096, 864, 0, 0, mx, 864); this.tK = this.tile(k); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAX_LEVEL, 3); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    }
    { const v = VIGNES[map.L.theme]; if (this.vg !== v[0]) { this.vg = v[0]; if (this.tW) gl.deleteTexture(this.tW); const mx = Math.min(4096, gl.getParameter(gl.MAX_TEXTURE_SIZE)), k = mkCv(mx, 864); k.getContext('2d').drawImage(IMG.vigne, 0, v[0] * 864, 4096, 864, 0, 0, mx, 864); this.tW = this.tile(k); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAX_LEVEL, 3); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE); } }
    this.nv = V.length / 6; gl.bindBuffer(gl.ARRAY_BUFFER, this.buf); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(V), gl.STATIC_DRAW);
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
    const [FC, fk, FB] = FLEURS[map.L.theme], dans = (x, y, m = -3) => at(x, y) < m, herbe = () => 'Nherbe_' + any('012345');
    // un arbre ne sort jamais de son bois : on le choisit assez petit, sinon il devient un buisson
    const arbre = (x, y, k) => { const n = any(L.wood), s = has(n), H0 = TALL[n.split('_')[0]] || 60; for (; k > .42; k *= .88) { const h = H0 * k, w = h * s[2] / s[3] * .5; if (dans(x - w, y - h * .35) && dans(x + w, y - h * .35) && dans(x - w * .8, y) && dans(x + w * .8, y) && dans(x - w * .5, y - h * .7) && dans(x + w * .5, y - h * .7) && dans(x, y - h * .85, 2)) { D.push([n, x, y, h, r() < .5, 0, L.woodTint && n[1] === 'p' ? veg : null]); return true; } } return false; };
    const buisson = (x, y, h, l = bush) => { const n = any(l), s = has(n), w = h * s[2] / s[3] * .5; if (!dans(x - w, y) || !dans(x + w, y) || !dans(x, y - h * .8, 2)) return; D.push([n, x, y, h, r() < .5, 0, map.L.theme === 'tombes' && n[1] === 'f' ? hv : L.woodTint && /buis/.test(n) && n[1] === 'b' ? bv : null]); };
    // un rocher est à moitié enterré : de l'herbe et parfois des fleurs poussent contre lui
    const rocher = (x, y, h) => { const w = h * .62; if (!dans(x - w, y) || !dans(x + w, y) || !dans(x, y - h * .8, 2)) return; rock(x, y, h); for (let q = -1; q < 1.01; q += .34) D.push([herbe(), x + q * w, y + 2 + (1 - q * q) * h * .16 + r() * 2, 8 + h * .1 + r() * 4, r() < .5, 1, hv]); if (r() < .5 * fk) D.push(['Nfl_' + any(FC), x + (r() - .5) * w * 1.6, y + 4 + h * .16, 13 + r() * 3, r() < .5, 1, null]); };
    for (const d of map.deco) d.k === 'tree' ? arbre(d.x, d.y, d.s * .92) || buisson(d.x, d.y, 24 + r() * 10, r() < .5 && FB.length ? FB : bush) : rocher(d.x, d.y, 30 * d.s);
    // les bois se remplissent : petits arbres, buissons fleuris, rochers
    for (const o of map.isl) if (o.kind === 'forest') { const X = o.poly.map(p => p[0]), Y = o.poly.map(p => p[1]), x0 = Math.min(...X), x1 = Math.max(...X), y0 = Math.min(...Y), y1 = Math.max(...Y), P = D.filter(d => d[1] > x0 && d[1] < x1 && d[2] > y0 && d[2] < y1).map(d => [d[1], d[2]]); for (let i = 0; i < 90; i++) { const x = x0 + r() * (x1 - x0), y = y0 + r() * (y1 - y0), v = r(); if (!dans(x, y, -12) || P.some(q => Math.hypot(q[0] - x, (q[1] - y) * 1.5) < 30)) continue; P.push([x, y]); if (v < .5) arbre(x, y, .7 + r() * .3) || buisson(x, y, 20 + r() * 9); else if (v < .85) buisson(x, y, 18 + r() * 11, FB.length && r() < .6 ? FB : bush); else rocher(x, y, 16 + r() * 12); } }
    // la forêt continue au-delà de la carte
    const M = this.margin = Math.max(760, map.w * .26); for (let y = -M; y < map.h + M; y += 58) for (let x = -M; x < map.w + M; x += 74) { const X = x + r() * 58, Y = y + r() * 46, out = Math.max(-X, -Y, X - map.w, Y - map.h); if (out < 6 || !off(X, Y, 150)) continue; const v = r(); if (v < .7) tall(X, Y, .8 + r() * .55); else if (v < .86) shrub(X, Y, 26 + r() * 18); else if (v < .92) rock(X, Y, 20 + r() * 26); }
    // lisières, plateaux et pieds de falaise : buissons, rochers, souches
    for (const f of map.flat) { const s = at(f.x, f.y); if (s > -14 || bord(f.x, f.y)) continue; const v = r(); if (v < .12) buisson(f.x, f.y, 17 + r() * 11, FB.length && r() < .55 ? FB : bush); else if (v < .16) rocher(f.x, f.y, 13 + r() * 11); else if (v < .21 && L.veg[1] < .75) D.push([any(['souche_a', 'souche_b']), f.x, f.y, 24, r() < .5]); }
    this.pierres(map, seeded(map.w * 3 + map.h), hv, FC, fk, FB);
    // le tapis : de l'herbe dressée partout sur les terrasses, un peu moins serrée sous les bois et hors de la carte
    const k = Math.min(1.45, Math.max(1, Math.sqrt(map.w * map.h / 4.4e6))), sx = 9, sy = 6.6, rare = 1 / (k * k * 1.5), neige = L.rock === 'glace', wv = (x, y) => Math.sin(x * .011 + Math.sin(y * .009) * 2) + Math.sin(y * .017 + x * .006), P = 120;
    for (let y = -P; y < map.h + P; y += sy) for (let x = -P; x < map.w + P; x += sx) {
      const X = x + r() * sx, Y = y + r() * sy, s = at(X, Y), v = r(), g = wv(X, Y), q = r(), rim = map.rim[ij(X, Y)];
      if (s < 3 && rim > -30 && rim < 7) continue;
      if (s < -5) {
        // les fleurs poussent en massifs : deux couleurs par massif, quelques-unes isolées ailleurs
        const nv = map.niv[ij(X, Y)]; if ((nv > 0 && nv < 15 + 5 * Math.sin(X * .09) || map.use[ij(X, Y)] > .45) && q < .82) { if (q < .07) F.push(['N' + L.rock + '_' + (1 + r() * 2 | 0), X, Y, 4 + r() * 4, r() < .5, 1, null]); continue; } const dense = neige ? .4 : rim > 0 ? 1 : rare + .2, m = wv(X * 2.1 + 500, Y * 2.3 + 90), fl = (nv > 0 ? 1.7 : 1) * fk * (m > 1.05 ? .11 : m > .75 ? .03 : .004);
        if (v < fl) { const c = Math.floor((wv(X * .5 + 900, Y * .5) + 2) * 2.7); F.push(['Nfl_' + FC[(c + (q < .3 ? 1 : 0)) % FC.length], X, Y, 11.5 + q * 4, r() < .5, 1, null]); }
        else if (v < dense) F.push([herbe(), X, Y, 11.5 + r() * 4.5, r() < .5, 1, hv]);
      }
    }
    for (let i = D.length - 1; i >= 0; i--) if (!has(D[i][0])) D.splice(i, 1); F.sort((a, b) => a[2] - b[2]); map.fleurs = F.filter(d => d[0][1] === 'f' && map.rim[ij(d[1], d[2])] > 14); this.lowKey = null;
  }
  // La vie des bords : herbe qui retombe sur la falaise, bord épais derrière et autour des bois. Rien au pied : les plantes grimpantes sont dans cliffs.
  pierres(map, r, hv, FC, fk, FB) {
    const G = [], C = map.c; this.brins0 = []; const neige = this.look.rock === 'glace', at = (x, y) => map.sdf[Math.max(0, Math.min(map.gh - 1, Math.round(y / C))) * map.gw + Math.max(0, Math.min(map.gw - 1, Math.round(x / C)))], put = (n, x, y, h, t = null) => G.push([n, x, y, h, r() < .5, 1, t]), herbe = (x, y, h) => put('Nherbe_' + (r() * 6 | 0), x, y, h, hv), fleur = (x, y, h) => put('Nfl_' + FC[r() * FC.length | 0], x, y, h);
    for (const o of [...map.terr, ...map.etages]) { const B = o.bas, A = o.haut, n = B.length; if (o.ouvert) this.garnir(o, r, put, herbe, hv); for (let i = 0; i < n - (o.ouvert || 0); i++) { if (o.ouvert && Math.abs(B[i][0] - o.xs) < 38) continue;
      const j = (i + 1) % n, a = A[i], b = A[j], p = B[i], h = p[1] - a[1], N = neige || o.ouvert ? 2 : 4; let nx = 0; for (let q = -1; q < 2; q++) { const c = B[(i + q + n) % n], d = B[(i + q + 1 + n) % n], v = (d[1] - c[1]) / (Math.hypot(d[0] - c[0], d[1] - c[1]) || 1); if (Math.abs(v) > Math.abs(nx)) nx = v; } nx = o.ouvert ? 0 : nx * 13;   // sur les côtés, l'herbe rentre : elle ne dépasse jamais dans le vide
      for (let q = 0; q < N; q++) { const t = (q + r()) / N; herbe(a[0] + (b[0] - a[0]) * t - nx, a[1] + (b[1] - a[1]) * t - h * (r() * .3 - .02) + (h < 3 ? 3 + q % 2 * 4 : 0), o.ouvert ? 6 + r() * r() * 9 : 10 + r() * 5); }
    } }
    for (const o of map.isl) if (o.kind === 'forest') for (let i = 0, P = o.poly, n = P.length; i < n; i++) { const a = P[i], b = P[(i + 1) % n], m = Math.max(1, Math.round(Math.hypot(b[0] - a[0], b[1] - a[1]) / 6)); for (let k = 0; k < m; k++) { let x = a[0] + (b[0] - a[0]) * k / m, y = a[1] + (b[1] - a[1]) * k / m, q = 0; while (at(x, y) > -4 && q++ < 14) { x += (o.x - x) * .05; y += (o.y - y) * .05; } if (at(x, y) > -4) continue; const v = r(); if (v < .07 * fk) fleur(x, y + 2, 12 + r() * 4); else if (v < .12) put('Nfoug_' + (r() * 2 | 0), x, y + 2, 13 + r() * 5, hv); else herbe(x, y + 2, 10 + r() * 6); } }
    this.brins = [...this.brins0, ...G.filter(d => SPR.nat.s[d[0]]).sort((a, b) => a[2] - b[2])];
  }
  // Un étage : escalier de pierre taillée, piliers aux deux bouts du mur, poteaux et corde le long du vide, caisses et panneau au pied
  garnir(o, r, put, herbe, hv) {
    const D = this.deco, K = this.look.rock, H = o.H, f = o.vuf, sm = SPR.nat.s['Nescalier_' + K], he = (H + 15) / .64, w = he * sm[2] / sm[3] / 2, x0 = o.xs, top = f(x0) - H, add = (n, x, y, h, fl = false, sh = 0, m = {}) => D.push(Object.assign([n, x, y, h, fl, sh, null], m));
    this.brins0.push(['Nescalier_' + K, x0, top + (sm[5] - .175) * he, he, r() < .5, 1, null]); for (const e of [-1, 1]) { put('Nfoug_' + (r() * 2 | 0), x0 + e * (w + 5), f(x0) + 9, 14 + r() * 4, hv); for (let q = 0; q < 3; q++) herbe(x0 + e * (w + 2 + r() * 12), f(x0) + 6 + r() * 9, 10 + r() * 5); }
    const hp = H * 1.62; add('Npilier_' + K, o.l + 13, f(o.l) + 3, hp); add('Npilier_' + K, o.q - 13, f(o.q) + 3, hp * .94, true);
    for (const [a, b] of [[o.l + 29, x0 - w - 1], [o.q - 29, x0 + w + 1]]) { const n = Math.round(Math.abs(b - a) / 30); if (n < 1) continue; let P = null; for (let i = 0; i <= n; i++) { const x = a + (b - a) * i / n, y = f(x) - H + 2, h = 19 + r() * 3, p = [x, y - h * .74]; add('Npoteau', x, y, h, r() < .5); if (P && r() < .9) { const L = Math.hypot(p[0] - P[0], p[1] - P[1]), s = SPR.nat.s.Ncorde, rt = Math.atan((p[1] - P[1]) / (p[0] - P[0])); D.push(Object.assign(['Ncorde', (x + P[0]) / 2, (p[1] + P[1]) / 2 + 2.2 - (.5 - s[5]) * 7, 7, false, 1, null], { w: L * 1.04, rot: rt, dy: Math.max(y, P[2]) + .1 })); } P = [p[0], p[1], y]; } }
    const e = x0 - o.l > o.q - x0 ? -1 : 1, c = x0 + e * (w + 26 + r() * 8), y = x => f(x) + 12; if (Math.min(c - o.l, o.q - c) > 30) { add('Ncaisse_0', c, y(c), 16); add('Ncaisse_1', c + e * 14, y(c + e * 14) + 3, 13); } add('Npanneau', x0 - e * (w + 11), f(x0) + 13, 25, e > 0);
  }
  // rivières creusées : le lit s'ouvre d'un bout à l'autre, puis l'eau monte
  rivers(walls, t) { const L = this.riv = []; for (const w of walls) if (L.length < 8) { if (w.born === undefined) w.born = t < 1 ? -9 : t; const a = Math.max(0, t - w.born); L.push({ w, a: [w.x1, w.y1, w.x2, w.y2], i: [w.lvl, Math.min(1, a / .9), Math.min(1, Math.max(0, (a - .5) / 1.3)), 0] }); } }
  view(P, cam, w, h, flip) { const gl = this.gl; gl.useProgram(P.p); gl.uniform3f(P.uView, w, h, flip); gl.uniform3f(P.uCam, cam.x, cam.y, cam.z); }
  draw(cam, w, h, flip) {
    const gl = this.gl, P = this.P, m = this.map, L = this.look; this.view(P, cam, w, h, flip); gl.bindVertexArray(this.vao); [this.tG, this.tD, this.tF, this.tM, this.tN, this.tL, this.tH, this.tDn, this.tV, this.tVn].forEach((t, i) => { gl.activeTexture(gl.TEXTURE0 + (i > 8 ? 11 : i)); gl.bindTexture(gl.TEXTURE_2D, t); }); gl.activeTexture(gl.TEXTURE0);
    ['uG', 'uD', 'uF', 'uM', 'uN', 'uL', 'uH', 'uDn', 'uV', 'uVn'].forEach((n, i) => gl.uniform1i(P[n], i > 8 ? 11 : i)); gl.uniform1f(P.uPbr, this.pbr ? 1 : 0); gl.uniform2f(P.uS, m.w, m.h); gl.uniform2f(P.uE, m.c, m.c); gl.uniform1f(P.uK, m.net ? .3 : 1); const col = (u, [c, a]) => { const q = _hx(c); gl.uniform4f(u, q[0], q[1], q[2], a); }; gl.uniform2f(P.uB, L.g[2], L.d[2]); col(P.cG, L.g); col(P.cD, L.d); gl.uniform1f(P.uHot, L.hot || 0); gl.uniform1f(P.uRas, L.rock === 'glace' ? 0 : .8);
    gl.uniform1f(P.uTime, this.time || 0); gl.uniform1f(P.uWet, L.wet); gl.uniform1f(P.uLava, L.lave || 0); gl.uniform3f(P.uSun, ...(this.sun || [-.45, -.5, .74])); gl.uniform3f(P.uSky, ...(this.skyC || [.74, .84, .92])); gl.uniform3f(P.cW0, ..._hx(L.eau[0])); gl.uniform3f(P.cW1, ..._hx(L.eau[1]));
    const V = this.riv || []; gl.uniform1i(P.uNR, V.length); if (V.length) { gl.uniform4fv(P['uR[0]'], V.flatMap(r => r.a)); gl.uniform4fv(P['uI[0]'], V.flatMap(r => r.i)); }
    gl.disable(gl.BLEND); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4); gl.enable(gl.BLEND);
  }
  cliffs(cam, w, h, flip, gb = 0) { const gl = this.gl; if (!this.nv) return; const P = this.T; this.view(P, cam, w, h, flip); gl.bindVertexArray(this.vaoT); gl.uniform1f(P.uGb, gb); gl.uniform1f(P.uMu, { basalte: 1.7, ardoise: 1.25 }[this.look.rock] || 1); gl.uniform1f(P.uPbr, this.pbr ? 1 : 0); gl.uniform3f(P.uSun, ...(this.sun || [-.45, .3, .74])); gl.uniform3f(P.uSunC, 1.15, .98, .74); gl.uniform1f(P.uTime, this.time || 0); { const v = VIGNES[this.map.L.theme], c = _hx(v[1]); gl.uniform4f(P.uVg, c[0], c[1], c[2], v[2]); } [['uN', this.tN], ['uW', this.tW], ['uT', this.tK]].forEach(([n, t], i) => { gl.uniform1i(P[n], 2 - i); gl.activeTexture(gl.TEXTURE0 + 2 - i); gl.bindTexture(gl.TEXTURE_2D, t); }); gl.drawArrays(gl.TRIANGLES, 0, this.nv); }
}
