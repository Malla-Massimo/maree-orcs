// Lumière et image finale : lancer de rayons (soleil, lampes, ciel), rayons visibles dans l'air, halo, couleurs, netteté.
// Le navigateur n'ouvre pas les unités RTX : les rayons avancent pas à pas dans une carte du décor (base, épaisseur et relief de chaque image), refaite à chaque image.
// Sources, adaptées à WebGL2 sans bibliothèque : three.js r188 (MIT, NeutralToneMapping), pmndrs/postprocessing 6.39 (Zlib, halo par paliers : filtres à 13 et 9 points),
// scottstts/Threejs-Awesome-Graphics-Agent-Skills et majidmanzarpour/threejs-game-skills (MIT, méthode). Licences : CREDITS.md
'use strict';
// px : largeur visée en pixels, g : finesse de la carte du décor, n : pas des rayons du soleil, a : rayons du ciel, l : lampes à rayons, q : finesse du halo
const QUAL = { ultra: { px: 3840, g: .5, n: 30, a: 8, l: 12 }, haute: { px: 2560, g: .5, n: 16, a: 5, l: 8 }, moyenne: { px: 1600, g: .4, n: 11, a: 3, l: 4 }, legere: { px: 0 } };
const RT_M = 190;   // marge autour de l'écran : ce qui est juste dehors projette aussi son ombre

class Lumiere {
  constructor(gl) {
    this.gl = gl; this.ok = !!gl.getExtension('EXT_color_buffer_float') || !!gl.getExtension('EXT_color_buffer_half_float'); this.vao = gl.createVertexArray(); this.T = {}; this.P = {}; this.w = 0;
    if (!this.ok) return;
    const V = '#version 300 es\nout vec2 v; void main(){ v=vec2(gl_VertexID&1,gl_VertexID>>1); gl_Position=vec4(v*2.-1.,0,1); }', H = `#version 300 es
precision highp float; precision highp int; in vec2 v; out vec4 o;
float ign(vec2 p){ return fract(52.9829189*fract(dot(p,vec2(.06711056,.00583715)))); }
`, G = `uniform sampler2D uG; uniform vec4 uGv;   // vue de la carte du décor : centre, taille en unités
bool mur=false;   // le dernier point lu est un mur de terrasse (épaisseur + 1000)
vec4 gat(vec2 s){ vec4 g=textureLod(uG,vec2(.5+(s.x-uGv.x)/uGv.z,.5-(s.y-uGv.y)/uGv.w),0.); mur=g.a>500.; if(mur) g.a-=1000.; return g; }
// point du monde vu sous ce pixel : position au sol et hauteur. s.y vers le bas de l'écran
vec3 pos(vec2 s,vec4 g){ float b=g.b+uGv.y; return g.a>0.?vec3(s.x,b,max(0.,b-s.y)):vec3(s,0.); }
vec3 nor(vec4 g){ return g.a>0.?vec3(g.rg,sqrt(max(0.,1.-dot(g.rg,g.rg)))):vec3(0.,0.,1.); }
// un pas de rayon : quelle part de la lumière est arrêtée en q par ce qui se trouve là
bool smur=false, haut=false; float hit(vec3 q,float self,float slack){ vec4 g=gat(vec2(q.x,q.y-q.z)); if(g.a<=0.) return 0.; float b=g.b+uGv.y; if(abs(b-self)<(smur&&mur?46.:1.6)) return 0.; if(mur) return haut?0.:smoothstep(-1.5,1.,b-q.y); return 1.-smoothstep(g.a*.55+slack,g.a+slack,abs(b-q.y)); }   // mur : la terre n'est que derrière lui. haut : on est déjà sur la terrasse, son mur ne fait pas d'ombre
`, mk = (n, f) => { const c = (t, s) => { const x = gl.createShader(t); gl.shaderSource(x, s); gl.compileShader(x); if (!gl.getShaderParameter(x, gl.COMPILE_STATUS) && !gl.isContextLost()) throw new Error(n + ' ' + gl.getShaderInfoLog(x)); return x; }, p = gl.createProgram(); gl.attachShader(p, c(gl.VERTEX_SHADER, V)); gl.attachShader(p, c(gl.FRAGMENT_SHADER, H + f)); gl.linkProgram(p); if (!gl.getProgramParameter(p, gl.LINK_STATUS) && !gl.isContextLost()) throw new Error(n + ' ' + gl.getProgramInfoLog(p)); this.P[n] = new Proxy({ p }, { get: (o, k) => k in o ? o[k] : (o[k] = gl.getUniformLocation(p, k)) }); };
    // r : soleil visible, v : ciel visible, b : base du décor (pour lisser sans déborder), a : au sol ou non
    mk('sun', G + `uniform sampler2D uRm; uniform vec2 uRe; uniform vec3 uL; uniform vec2 uN; uniform vec4 uV; void main(){
 vec2 s=uV.xy+(v-.5)*vec2(uV.z,-uV.w); vec4 g=gat(s); smur=mur; vec3 p=pos(s,g); haut=!smur&&texture(uRm,(p.xy+uRe*.5)/uRe/vec2(textureSize(uRm,0))).r>0.; float self=g.a>0.?p.y:-1e6, r=ign(gl_FragCoord.xy), r2=ign(gl_FragCoord.yx+37.);
 float T=1.; int n=int(uN.x); if(uL.z>0.){ vec3 L=normalize(uL+vec3(r2-.5,r2-.5,0.)*.035); float tm=min((215.-p.z)/L.z,360.), t0=g.a>0.?3.:1.5; for(int i=0;i<n;i++){ float u=(float(i)+r)/float(n), t=t0+tm*u*u*(.45+.55*u); T*=1.-hit(p+L*t,self,tm/float(n)*.35*u)*.72; if(T<.03) break; } }
 float A=0.; int m=int(uN.y); for(int i=0;i<m;i++){ float a=(float(i)+r)/float(m)*6.2832; vec3 d=normalize(vec3(cos(a),sin(a),.75)); float k=0.; k=max(k,hit(p+d*(5.+r2*4.),self,2.)); k=max(k,hit(p+d*(17.+r2*8.),self,4.)*.8); k=max(k,hit(p+d*(42.+r2*16.),self,7.)*.5); A+=k; }
 float base=smoothstep(26.,0.,p.z)*step(.001,g.a)*.28; o=vec4(T,1.-A/float(m)*.85-base*.6,(g.b/uGv.w+.5),g.a>0.?1.:0.); }`);
    mk('flou', `uniform sampler2D uT; uniform vec2 uD; void main(){ vec4 c=texture(uT,v); vec2 s=c.rg*.24; float w=.24; for(int i=1;i<4;i++){ float k=i==1?.2:i==2?.12:.06; for(int j=-1;j<2;j+=2){ vec4 q=texture(uT,v+uD*float(i*j)); float e=k*step(abs(q.a-c.a),.5)*(c.a>.5?exp(-abs(q.b-c.b)*60.):1.); s+=q.rg*e; w+=e; } } o=vec4(s/w,c.ba); }`);
    // lampes : chacune envoie ses rayons, arrêtés par les tours, les arbres et les monstres
    mk('lampes', G + `uniform vec4 uV; uniform int uC; uniform vec4 uP[12]; uniform vec4 uK[12]; void main(){
 vec2 s=uV.xy+(v-.5)*vec2(uV.z,-uV.w); vec4 g=gat(s); vec3 p=pos(s,g), n=nor(g); float self=g.a>0.?p.y:-1e6, r=ign(gl_FragCoord.xy); vec3 c=vec3(0.);
 for(int i=0;i<uC;i++){ vec3 d=uP[i].xyz-p; d.y*=1.25; float l=length(d), R=uP[i].w; if(l>R) continue; float f=1.-l/R; f=f*f/(.3+l*l/(R*R)*5.); vec3 e=d/l; f*=g.a>0.?clamp(dot(n,e)*.8+.45,0.,1.3):clamp(e.z*1.6+.25,0.,1.); if(f<.004) continue;
  float T=1.; for(int k=0;k<8;k++){ float u=(float(k)+r)/8.; vec3 q=mix(p,uP[i].xyz,u*.93); vec4 h=gat(vec2(q.x,q.y-q.z)); if(h.a<=0.) continue; float b=h.b+uGv.y; if(abs(b-self)<1.6||abs(b-uK[i].w)<2.) continue; T*=1.-(1.-smoothstep(h.a*.5,h.a+2.,abs(b-q.y)))*.75; } c+=uK[i].rgb*f*T; }
 o=vec4(c,1.); }`);
    // rayons du soleil dans l'air : la lumière qui passe entre les feuillages et les nuages, additionnée le long du regard
    mk('air', `uniform sampler2D uS,uZ; uniform vec4 uV; uniform vec3 uL; uniform float uTime,uCl; void main(){   // poussière en volume : dense près du sol, brassée par le vent
 vec2 s=uV.xy+(v-.5)*vec2(uV.z,-uV.w); float r=ign(gl_FragCoord.xy), a=0.; vec2 k=-uL.xy/max(uL.z,.25);
 for(int i=0;i<18;i++){ float h=(float(i)+r)/18.*300.; vec2 q=vec2(s.x,s.y+h)+k*h; vec2 u=vec2(.5+(q.x-uV.x)/uV.z,.5-(q.y-uV.y)/uV.w); float S=textureLod(uS,clamp(u,.002,.998),0.).r; float n=texture(uZ,q/760.+uTime*vec2(.0016,.0007)).r*.6+texture(uZ,q/310.-uTime*vec2(.001,0.)).g*.4; float p=texture(uZ,(q+vec2(0.,-h))/150.+uTime*vec2(.012,-.004)).b; a+=S*smoothstep(.42,.68,n)*(.55+.9*smoothstep(.35,.7,p))*exp(-h/210.); }
 o=vec4(a/18.*1.7); }`);
    // le ciel de l'heure, en image panoramique : soleil, nuages, horizon et sol. Ses versions floues éclairent tout le décor (éclairage par image)
    mk('ciel', `uniform sampler2D uZ; uniform vec3 uL,uSun,uSky,uSol; uniform float uTime,uNt; void main(){ float a=(v.x-.5)*6.28318,e=(v.y-.5)*3.14159; vec3 d=vec3(cos(a)*cos(e),sin(a)*cos(e),sin(e)); vec2 h=normalize(uL.xy+1e-4); float w=pow(max(0.,dot(normalize(d.xy+1e-4),h))*.5+.5,3.), s=max(0.,dot(d,uL)), z=max(d.z,0.);
 vec3 c=mix(uSky*1.15+uSun*(.10+.55*w)*(1.-uNt*.6),uSky*vec3(.62,.86,1.25),smoothstep(0.,.65,z)); vec2 q=d.xy/(z+.25)*.16; float n=texture(uZ,q+uTime*.0012).r*.6+texture(uZ,q*2.3-uTime*.001).g*.4; float cl=smoothstep(.5,.72,n)*smoothstep(.02,.25,z); c=mix(c,uSky*.9+uSun*(.3+.55*w),cl*.75);
 c+=uSun*(pow(s,24.)*.9+pow(s,400.)*14.)*(1.-cl*.8); c=mix(c,uSol*(uSun*uL.z*.8+uSky*.6),smoothstep(.02,-.06,d.z)); o=vec4(c,1.); }`);
    // pose de la lumière : matériaux PBR (GGX), vernis, ciel en image, usure des arêtes, transparence des feuilles, reflets plans dans l'eau
    mk('pose', G + `uniform sampler2D uA,uS,uR,uZ,uB,uI,uM,uE; uniform vec4 uV; uniform vec3 uL,uSun,uSky,uGold; uniform float uTime,uCl,uN,uRf; uniform sampler2D uRm; uniform vec2 uRe;
vec3 env(vec3 d,float l){ return textureLod(uE,vec2(atan(d.y,d.x)/6.28318+.5,asin(clamp(d.z,-1.,1.))/3.14159+.5),l).rgb; }
float ggx(float nh,float nl,float nv,float r){ float a=r*r,a2=a*a,d=nh*nh*(a2-1.)+1.,k=(r+1.)*(r+1.)*.125; return a2/(3.1416*d*d)/(4.*(nl*(1.-k)+k)*(nv*(1.-k)+k)); }
// réflexion plane : ce qui se dresse derrière l'eau, vu à l'envers dedans. L'objet de pied b montré en y apparaît dans l'eau en 2b - y
vec4 mirror(vec2 s,vec2 w){ s+=w*vec2(26.,40.); for(int i=0;i<30;i++){ float u=(float(i)+.5)/30., t=1.5+u*u*220.; vec4 g=gat(vec2(s.x,s.y-t)); if(g.a<=0.) continue; float b=g.b+uGv.y, y=2.*b-s.y; if(b>s.y+3.||y>b) continue; vec2 q=vec2(s.x,y); vec4 h=gat(q); if(h.a<=0.||abs(h.b+uGv.y-b)>2.5) continue; vec2 k=vec2(.5+(q.x-uV.x)/uV.z,.5-(q.y-uV.y)/uV.w); if(k.y>1.||k.x<0.||k.x>1.) break; return vec4(pow(textureLod(uA,k,0.).rgb,vec3(2.2)),smoothstep(150.,60.,b-y)*.92); } return vec4(0.); }
void main(){
 vec2 s=uV.xy+(v-.5)*vec2(uV.z,-uV.w), px=1./vec2(textureSize(uA,0)); vec3 a=texture(uA,v).rgb; float mx=max(a.r,max(a.g,a.b)), mn=min(a.r,min(a.g,a.b)); vec3 c=pow(a,vec3(2.2));
 vec4 g=gat(s), S=texture(uS,v), m=texture(uM,v); vec3 n=vec3(m.rg*2.-1.,0.); n.z=sqrt(max(.02,1.-dot(n.xy,n.xy))); n=normalize(n); float ms=m.b, wat=smoothstep(.88,.98,ms), ver=smoothstep(.5,.6,ms)*(1.-wat), nu=smoothstep(.07,.12,ms)*(1.-ver);   // nu : matière sans lumière dans l'image (sol, roche) ; ver : vernis et métal
 float cu=(texture(uM,v+vec2(px.x,0.)).r-texture(uM,v-vec2(px.x,0.)).r+texture(uM,v-vec2(0.,px.y)).g-texture(uM,v+vec2(0.,px.y)).g)*(1.-wat); float us=clamp(cu*1.6,0.,1.)*mix(.4,smoothstep(.62,.66,ms),ver)*step(.1,ms), cr=clamp(-cu*1.5,0.,1.)*step(.1,ms); c=mix(c,c*1.55+.018,us*mix(.75,.35,ver))*(1.-.42*cr);
 float cl=1.-uCl*smoothstep(.5,.72,texture(uZ,s/2300.+uTime*vec2(.0045,.0016)).r*.62+texture(uZ,s/900.+uTime*vec2(.007,.002)).b*.38);
 vec3 L=uL, V=vec3(0.,.788,.616), Hh=normalize(L+V); float nl=dot(n,L), nv=max(.08,dot(n,V)), nh=max(0.,dot(n,Hh)), vh=max(0.,dot(V,Hh)), gr=smoothstep(.0,.12,a.g-max(a.r*.82,a.b))*(1.-nu);
 float d=mix(.52+.6*max(0.,(nl+.35)/1.35)/max(L.z,.35),max(0.,nl)/max(L.z,.42),nu); d=min(d,2.1); vec3 sun=mix(uSun,vec3(dot(uSun,vec3(.33))),ver*.4)*S.r*cl*(1.-.16*ver);
 float he=step(ms,.045); c=mix(c,(dot(c,vec3(.3,.6,.1))*vec3(.72,1.06,.36)*.5+c*.5)*mix(.95,.74,he),gr*(1.-ver)); c*=1.-.45*smoothstep(.45,.95,mn)*(1.-ver); vec3 l=sun*d+env(n,5.2)*S.g; l+=sun*gr*(1.-he*.55)*vec3(.5,.42,.05)*(.35+.65*max(0.,-dot(n,L)+.35));   // feuilles à contre-jour
 vec3 lamp=texture(uR,v).rgb+.25*(texture(uI,v+px*2.).rgb+texture(uI,v-px*2.).rgb+texture(uI,v+vec2(px.x,-px.y)*2.).rgb+texture(uI,v+vec2(-px.x,px.y)*2.).rgb); lamp=lamp/(1.+dot(lamp,vec3(.18))); l+=lamp;
 float rg=mix(mix(.95,.42,clamp(ms*2.,0.,1.)),.4,ver)-us*.12, me=ver*(1.-smoothstep(.12,.45,(mx-mn)/max(mx,.01)))*.28; vec3 F0=mix(vec3(.04),c*1.5+.04,me), F=F0+(1.-F0)*pow(1.-vh,5.);

 // deux niveaux : l'herbe d'en bas est plus sombre et plus froide, le mur de l'étage y pose une ombre franche qui s'allonge quand le soleil passe derrière
 { vec2 nv=texture(uRm,(s+uRe*.5)/uRe/vec2(textureSize(uRm,0))).rg; float bs=smoothstep(1.,5.,-nv.y)*smoothstep(-4.,1.,nv.x)*(1.-ver), ln=19.+34.*max(0.,-L.y)/max(L.z,.3)*step(.02,dot(uSun,vec3(1.))), dy=-nv.y+(texture(uZ,s/60.).r-.5)*9., om=bs*smoothstep(ln+7.,ln-5.,dy);
   l*=mix(vec3(1.),vec3(.66,.74,.86),bs); l*=1.-om*(.6+.2*exp(-max(dy,0.)/6.)); l*=1.+vec3(.3,.22,.02)*smoothstep(0.,4.,nv.y)*step(0.,nv.x)*(1.-ver); }
 float em=smoothstep(.74,1.,mx)*smoothstep(.35,.8,(mx-mn)/max(mx,.01))*ver; l=mix(l,max(l,vec3(1.25+uN*.6)),em*(.45+.55*uN));   // lave, cristaux, runes, yeux : ils brillent d'eux-mêmes
 vec3 o3=c*l; vec3 rv=reflect(-V,n); float fr=pow(1.-nv,5.);
 o3+=sun*max(0.,nl)*min(4.,ggx(nh,max(nl,.05),nv,rg))*F*1.6*step(.1,ms)*(1.-.7*ver*step(ms,.645)); o3+=env(rv,rg*5.)*(F0*.75+(1.-rg)*fr*.35)*S.g*step(.1,ms);
 if(ver>.01){ float fc=(.045+.6*fr)*(.3+.7*smoothstep(.62,.66,ms)); o3+=ver*S.g*(env(rv,1.6)*fc*.5+sun*max(0.,nl)*min(3.,ggx(nh,max(nl,.05),nv,.24))*.045); }   // couche de vernis
 if(wat>.01){ vec4 R=uRf>.5?mirror(s,n.xy):vec4(0.); float nu2=texture(uZ,s/420.+n.xy*.5+uTime*.006).r*.6+texture(uZ,s/170.+n.xy*.7-uTime*.004).g*.4; vec3 sk=mix(env(normalize(vec3(rv.xy,.5)),2.)*.38,env(normalize(vec3(uL.xy,.8)),3.4)*.42,smoothstep(.42,.72,nu2)*.8); vec3 rf=mix(sk,R.rgb*(uSun*.55+uSky*.8+lamp*.5),R.a); float f=.2+.75*pow(1.-max(0.,dot(n,V)),2.); vec3 w=c*l*.9+rf*f+sun*min(6.,ggx(nh,max(nl,.05),nv,.12))*.16; o3=mix(o3,w,wat); }
 float air=.25*(texture(uB,v+px*2.).r+texture(uB,v-px*2.).r+texture(uB,v+vec2(px.x,-px.y)*2.).r+texture(uB,v+vec2(-px.x,px.y)*2.).r); o3=o3*(1.-air*.1)+uGold*(air*air*1.15+air*.08+.006+.035*v.y); o3+=lamp*.012; o=vec4(o3,1.); }`);
    mk('bas', `uniform sampler2D uT; uniform vec2 uD; uniform float uK; vec3 f(float x,float y){ return min(textureLod(uT,v+uD*vec2(x,y),0.).rgb,vec3(12.)); } void main(){
 vec3 c=f(0.,0.)*.125+(f(-1.,1.)+f(1.,1.)+f(-1.,-1.)+f(1.,-1.))*.125+(f(0.,2.)+f(-2.,0.)+f(2.,0.)+f(0.,-2.))*.0625+(f(-2.,2.)+f(2.,2.)+f(-2.,-2.)+f(2.,-2.))*.03125; if(uK>0.){ float m=max(c.r,max(c.g,c.b)); c*=max(0.,m-uK)/max(m,1e-3)*smoothstep(uK,uK+.5,m); } o=vec4(c,1.); }`);
    mk('haut', `uniform sampler2D uT; uniform vec2 uD; uniform float uK; void main(){ vec3 c=vec3(0.); for(int y=-1;y<2;y++) for(int x=-1;x<2;x++) c+=textureLod(uT,v+uD*vec2(x,y),0.).rgb*float((2-abs(x))*(2-abs(y)))/16.; o=vec4(c*uK,1.); }`);
    // image finale : halo, courbe des lumières, étalonnage, netteté, bords adoucis
    mk('fin', `uniform sampler2D uT,uH; uniform vec2 uD; uniform vec3 uTo,uTs; uniform float uE,uX;
vec3 tone(vec3 c){ c*=uE; float x=min(c.r,min(c.g,c.b)), f=x<.08?x-6.25*x*x:.04; c-=f; float p=max(c.r,max(c.g,c.b)); if(p<.76) return c; float q=1.-.0576/(p+.24-.76); c*=q/p; return mix(c,vec3(q),1.-1./(.15*(p-q)+1.)); }
vec3 t(vec2 u){ return textureLod(uT,u,0.).rgb; } float lu(vec3 c){ return dot(c,vec3(.25,.6,.15)); }
void main(){ vec3 c=t(v), a=t(v+vec2(uD.x,0.)), b=t(v-vec2(uD.x,0.)), e=t(v+vec2(0.,uD.y)), g=t(v-vec2(0.,uD.y)); float L=lu(c), mn=min(L,min(min(lu(a),lu(b)),min(lu(e),lu(g)))), mx=max(L,max(max(lu(a),lu(b)),max(lu(e),lu(g)))), k=sqrt(clamp(min(mn,1.4-mx)/max(mx,1e-3),0.,1.))*uX;
 c=max(vec3(0.),mix(c,(c-(a+b+e+g)*.25)+c,k)); c+=textureLod(uH,v,0.).rgb*.2; c=tone(c); c=pow(max(c,0.),vec3(1./2.2)); L=lu(c); c=mix(c,c*c*(3.-2.*c),.2); c+=uTs*(1.-L)*(1.-L)+uTo*L*L; c=mix(vec3(lu(c)),c,1.05); vec2 q=v-.5; c*=1.-dot(q,q)*.42; c+=(ign(gl_FragCoord.xy)-.5)/255.; o=vec4(c,1.); }`);
  }
  // image du décor : couleurs (A) et matière (M : relief en x et y, brillance)
  scene(w, h) { const gl = this.gl, A = this.tex('A', w, h, 'rgba8'), M = this.tex('M', w, h, 'rgba8'); if (A.m !== M) { A.m = M; gl.bindFramebuffer(gl.FRAMEBUFFER, A.f); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT1, gl.TEXTURE_2D, M.t, 0); gl.drawBuffers([gl.COLOR_ATTACHMENT0, gl.COLOR_ATTACHMENT1]); } return A; }
  // refait le panorama du ciel deux fois par seconde
  ciel(R, sun) {
    const gl = this.gl, k = Math.floor(R.clock * 2) + R.ground.kf; let E = this.T.E; if (E && this.ek === k) return E; this.ek = k; if (!E) { E = this.tex('E', 256, 128, 'f16'); gl.bindTexture(gl.TEXTURE_2D, E.t); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.REPEAT); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR); }
    const g = _hx(R.ground.look.g[0]).map(v => v * v * .8); this.pass('ciel', E, { uZ: R.ground.tN }, P => { gl.uniform3f(P.uL, ...sun.dir); gl.uniform3f(P.uSun, ...this.uSun); gl.uniform3f(P.uSky, ...this.uSky); gl.uniform3f(P.uSol, ...g); gl.uniform1f(P.uTime, R.clock); gl.uniform1f(P.uNt, sun.night); }); gl.bindTexture(gl.TEXTURE_2D, E.t); gl.generateMipmap(gl.TEXTURE_2D); return E;
  }
  tex(n, w, h, f, near) {
    const gl = this.gl, F = { rgba8: [gl.RGBA8, gl.RGBA, gl.UNSIGNED_BYTE], f16: [gl.RGBA16F, gl.RGBA, gl.HALF_FLOAT] }[f]; let t = this.T[n]; w = Math.max(1, Math.round(w)); h = Math.max(1, Math.round(h)); if (t && t.w === w && t.h === h) return t;
    if (t) { gl.deleteTexture(t.t); gl.deleteFramebuffer(t.f); if (t.d) gl.deleteRenderbuffer(t.d); } t = this.T[n] = { w, h, t: gl.createTexture(), f: gl.createFramebuffer() }; gl.bindTexture(gl.TEXTURE_2D, t.t); gl.texImage2D(gl.TEXTURE_2D, 0, F[0], w, h, 0, F[1], F[2], null);
    for (const [k, v] of [[gl.TEXTURE_MIN_FILTER, near ? gl.NEAREST : gl.LINEAR], [gl.TEXTURE_MAG_FILTER, near ? gl.NEAREST : gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, k, v);
    gl.bindFramebuffer(gl.FRAMEBUFFER, t.f); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, t.t, 0);
    if (n === 'G') { t.d = gl.createRenderbuffer(); gl.bindRenderbuffer(gl.RENDERBUFFER, t.d); gl.renderbufferStorage(gl.RENDERBUFFER, gl.DEPTH_COMPONENT16, w, h); gl.framebufferRenderbuffer(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.RENDERBUFFER, t.d); }
    return t;
  }
  // une passe plein cadre : programme, destination (null : écran), textures { uniforme: texture }, réglages
  pass(n, dst, tx, set) { const gl = this.gl, P = this.P[n]; gl.useProgram(P.p); gl.bindVertexArray(this.vao); gl.bindFramebuffer(gl.FRAMEBUFFER, dst ? dst.f : null); if (dst) gl.viewport(0, 0, dst.w, dst.h); let i = 0; for (const k in tx) { if (i === 9) i = 12;   /* 9 et 10 : planche nature */ gl.activeTexture(gl.TEXTURE0 + i); gl.bindTexture(gl.TEXTURE_2D, tx[k].t || tx[k]); gl.uniform1i(P[k], i++); } gl.activeTexture(gl.TEXTURE0); set(P); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4); }
  // soleil et ciel de l'heure, en lumière linéaire
  sky(sun, amb) {
    const e = Math.max(0, Math.min(1, (sun.dir[2] - .5) * 2.4)), N = sun.night, day = Math.min(1, sun.sh / .42), g = sun.gold, lm = sun.c.reduce((a, b) => a + b) / 3, c = sun.c.map((v, i) => Math.pow((lm + (v - lm) * (N > .5 ? 1 : .5)) * Math.pow(amb[i], .7), 2.2)), W = [1.42, 1.22 - g * .2, 1 - g * .42], w = [.25, .32, .45], n = N > .5 ? [.52, .64, .98] : W;
    const s = N > .5 ? .62 * day / .48 : (1.08 + e * .14) * day; this.uSun = c.map((v, i) => v * n[i] * s); this.uSky = c.map((v, i) => v * (w[i] + (1 - day) * .3 + (N > .5 ? .12 : 0))); this.uGold = N > .5 ? [.012, .02, .045] : W.map((v, i) => v * (.06 + g * .2) * day * [1.1, .92, .62][i]);
    this.to = [.012 + g * .02, .006, -.012 - g * .015]; this.ts = [-.006, .002 + N * .004, .012 + N * .02]; return this;
  }
  // calcule la lumière à partir de la carte du décor G, puis la pose sur l'image A ; le résultat est dans 'H', prêt à recevoir les effets
  light(R, Q, sun, cx, cy, z, lamps) {
    const gl = this.gl, w = R.cv.width, h = R.cv.height, vw = w / z, vh = h / z, G = this.T.G, V = P => gl.uniform4f(P.uV, cx, cy, vw, vh), gv = P => { gl.uniform4f(P.uGv, cx, cy, vw + RT_M * 2, vh + RT_M * 2); V(P); }, L = sun.dir, noise = R.ground.tN, gw = w * Q.g, gh = h * Q.g; gl.disable(gl.BLEND);
    const S = this.tex('S', gw, gh, 'rgba8'), S2 = this.tex('S2', gw, gh, 'rgba8'); this.pass('sun', S, { uG: G, uRm: R.ground.tH }, P => { gv(P); gl.uniform2f(P.uRe, R.ground.map.c, R.ground.map.c); gl.uniform3f(P.uL, L[0], L[1], sun.sh > .02 ? L[2] : 0); gl.uniform2f(P.uN, Q.n, Q.a); });
    for (let i = 0; i < 2; i++) { this.pass('flou', S2, { uT: S }, P => gl.uniform2f(P.uD, (1 + i) / gw, 0)); this.pass('flou', S, { uT: S2 }, P => gl.uniform2f(P.uD, 0, (1 + i) / gh)); }
    const I = this.tex('I', w >> 2, h >> 2, 'f16'); this.pass('lampes', I, { uG: G }, P => { gv(P); const n = Math.min(12, lamps.length); gl.uniform1i(P.uC, n); if (n) { gl.uniform4fv(P['uP[0]'], lamps.flatMap(l => l.p)); gl.uniform4fv(P['uK[0]'], lamps.flatMap(l => l.k)); } });
    const B = this.tex('B', w >> 2, h >> 2, 'rgba8'); this.pass('air', B, { uS: S, uZ: noise }, P => { V(P); gl.uniform3f(P.uL, ...L); gl.uniform1f(P.uTime, R.clock); });
    const H = this.tex('H', w, h, 'f16'); this.pass('pose', H, { uA: this.T.A, uG: G, uS: S, uR: R.lit, uZ: noise, uB: B, uI: I, uM: this.T.M, uE: this.ciel(R, sun), uRm: R.ground.tH }, P => { gv(P); gl.uniform2f(P.uRe, R.ground.map.c, R.ground.map.c); gl.uniform1f(P.uRf, Q.a > 4 ? 1 : 0); gl.uniform3f(P.uL, ...L); gl.uniform3f(P.uSun, ...this.uSun); gl.uniform3f(P.uSky, ...this.uSky); gl.uniform3f(P.uGold, ...this.uGold); gl.uniform1f(P.uTime, R.clock); gl.uniform1f(P.uCl, .34 * (1 - sun.night * .6)); gl.uniform1f(P.uN, sun.night); });
    gl.enable(gl.BLEND);
  }
  end(w, h, night) {
    const gl = this.gl, H = this.T.H, n = 6; gl.disable(gl.BLEND); let s = H, a = w, b = h; const M = []; for (let i = 0; i < n; i++) { a = Math.max(2, a / 2); b = Math.max(2, b / 2); const d = this.tex('b' + i, a, b, 'f16'); this.pass('bas', d, { uT: s }, P => { gl.uniform2f(P.uD, 1 / s.w, 1 / s.h); gl.uniform1f(P.uK, i ? 0 : .82 - night * .25); }); M.push(d); s = d; }
    gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE); for (let i = n - 1; i > 0; i--) this.pass('haut', M[i - 1], { uT: M[i] }, P => { gl.uniform2f(P.uD, 1 / M[i].w, 1 / M[i].h); gl.uniform1f(P.uK, .85); }); gl.disable(gl.BLEND);
    gl.viewport(0, 0, w, h); this.pass('fin', null, { uT: H, uH: M[0] }, P => { gl.uniform2f(P.uD, 1 / w, 1 / h); gl.uniform3f(P.uTo, ...this.to); gl.uniform3f(P.uTs, ...this.ts); gl.uniform1f(P.uE, 1.02); gl.uniform1f(P.uX, .42); }); gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
  }
}
