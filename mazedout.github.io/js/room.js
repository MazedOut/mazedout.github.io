import { makeCity } from './city.js';

// The room. Nothing here is a video: a few light layers rendered once in Blender
// are mixed live, so the lamp, the monitor, the rain and the city can all change.
const VERT = `#version 300 es
in vec2 p; void main(){ gl_Position = vec4(p,0.,1.); }`;

const FRAG = `#version 300 es
precision highp float;
uniform sampler2D uWarm,uCool,uMask,uDepth,uCity,uGuyA,uGuyW,uGuyC,uCatA,uCatW,uCatC,uActA,uActW,uActC,uLive;
uniform vec2 uRes,uImg,uCam,uPan,uMug,uLampAt; uniform float uCover,uZoom,uTime,uLamp,uFlash,uFade,uDark;
// sprites: a box on the picture, two frames in the sheet, and how far between them we are
uniform vec4 uGuyBox,uGuyP,uGuyQ,uActBox,uActP,uActQ,uBareBox,uBareP,uCatBox,uCatP,uCatQ,uTailBox,uTailP,uTailQ,uEyeBox,uEyeP,uEyeQ,uCityBox;
uniform float uGuyK,uActK,uActOn,uBare,uCatK,uTailK,uEyeK,uEyeOn,uLod,uTabLod,uHeroLod,uSignal,uBehind,uLine; uniform vec4 uHero,uCable; uniform vec2 uSky,uPc; uniform mat3 uWin,uScrM,uTabM;
out vec4 o;
float h1(vec2 p){ p=fract(p*vec2(123.34,456.21)); p+=dot(p,p+45.32); return fract(p.x*p.y); }
vec3 h3(vec2 p){ return vec3(h1(p),h1(p+7.7),h1(p+19.1)); }
float ns(vec2 p){ vec2 i=floor(p),f=fract(p); f=f*f*(3.-2.*f); return mix(mix(h1(i),h1(i+vec2(1,0)),f.x),mix(h1(i+vec2(0,1)),h1(i+vec2(1,1)),f.x),f.y); }
vec3 lin(vec3 c){ c=pow(c,vec3(2.2)); return c/(1.03-c); }           // undo how the layers are stored
vec3 at(sampler2D s,vec2 u){ return lin(texture(s,u).rgb); }

// one layer of running drops: returns lens offset (xy) and how clear the glass is (z)
vec3 run(vec2 p,float t){
  vec2 cell=vec2(1.,.22); vec2 g=p/cell; float col=floor(g.x); float r=h1(vec2(col,3.));
  g.y-=t*(.16+.2*r)+r*9.; vec2 id=floor(g); vec3 q=h3(id); vec2 f=fract(g)-vec2(.5,0.);
  float ph=fract(t*(.13+.1*q.x)+q.z), slide=smoothstep(0.,.86,ph)*(1.-smoothstep(.86,1.,ph)); // creep, then let go
  float x=(q.y-.5)*.55+.10*sin(p.y*17.+q.x*20.)*(.6-abs(q.y-.5)), y=.90-slide*.74;
  vec2 d=(f-vec2(x,y))*cell*vec2(1.,1.); float drop=smoothstep(.058,.034,length(d*vec2(1.,.78)));
  float w=smoothstep(.040,.012,abs(f.x-x)), above=step(f.y,y)*smoothstep(0.,.25,f.y);
  float bead=smoothstep(.024,.008,length(vec2((f.x-x)*cell.x,(fract(p.y*14.)-.5)*.07)))*above*step(.35,h1(floor(vec2(col,p.y*14.))));
  float on=step(.34,q.z);
  return vec3((d*drop*8.+vec2(f.x-x,0.)*bead*7.)*on,max(drop,max(w*above*.75,bead))*on);
}
vec3 still(vec2 p,float t){ p*=13.; vec2 id=floor(p); vec3 q=h3(id); vec2 d=fract(p)-.5-(q.xy-.5)*.65; float life=fract(t*.045+q.z); float s=smoothstep(.27*q.x+.05,.02,length(d))*smoothstep(0.,.06,life)*smoothstep(1.,.55,life)*step(.38,q.y); return vec3(d*s*1.5,s); }

vec3 plate(vec2 u,float n,float lod){ vec2 q=(u-uCityBox.xy)/(uCityBox.zw-uCityBox.xy); q=clamp(q,vec2(.004,.012),vec2(.996,.988)); return textureLod(uCity,vec2(q.x,(q.y+n)/3.),lod).rgb; }
vec3 city(vec2 u,float lod){
  float k=ns(u*uImg/vec2(15.,17.)+vec2(0.,uTime*.035));   // lit windows drift from one plate to the other
  return pow(mix(plate(u,0.,lod),plate(u,1.,lod),smoothstep(.38,.62,k)),vec3(2.45))*vec3(.95,.97,1.05);
}
vec2 inside(vec2 u,vec4 b){ return (u-b.xy)/(b.zw-b.xy); }
bool on(vec2 g){ return g.x>0.&&g.y>0.&&g.x<1.&&g.y<1.; }
vec3 one(sampler2D s,vec2 g,vec4 r){ vec2 z=.5/vec2(textureSize(s,0)); return textureLod(s,clamp(r.xy+g*r.zw,r.xy+z,r.xy+r.zw-z),0.).rgb; }
vec3 two(sampler2D s,vec2 g,vec4 p,vec4 q,float k){ return mix(one(s,g,p),one(s,g,q),k); }
vec4 live(vec4 r,vec2 g,float lod){ return textureLod(uLive,(r.xy+clamp(g*r.zw,vec2(1.5),r.zw-1.5))/vec2(1024.,816.),lod); }
float seg(vec2 p,vec2 a,vec2 b){ vec2 d=b-a; return length(p-a-d*clamp(dot(p-a,d)/dot(d,d),0.,1.)); }
vec3 film(vec3 c){ // soft shoulder that lets bright colours drift to warm white
  float l=dot(c,vec3(.2126,.7152,.0722)); c=mix(vec3(l),c,1.12); c=max(c,0.);
  c=(c*(2.51*c+.03))/(c*(2.43*c+.59)+.14); return clamp(c,0.,1.);
}
void main(){
  vec2 px=gl_FragCoord.xy; px.y=uRes.y-px.y;
  float cover=uCover*uZoom; vec2 uv=(px-uRes*.5)/(cover*uImg)+uCam;
  float dep=texture(uDepth,uv).r; vec2 u=uv+uPan*(.52-dep)*vec2(1.,uImg.x/uImg.y);

  float fl=1.+.025*sin(uTime*2.1)+.02*sin(uTime*5.3+1.)+.03*(ns(vec2(uTime*3.,1.))-.5);
  float breathe=.92+.10*sin(uTime*.55); float L=uLamp*fl*breathe, S=.95+.06*ns(vec2(uTime*2.5,9.));
  float N=1.+uFlash*2.6; vec3 warmT=vec3(1.08,.98,.90)*L, coolT=vec3(1.52,1.52,1.62)*N; vec2 asp=uImg/uImg.y;
  float pc=length((u-uPc)*asp)/.13; coolT*=1.+.22*sin(uTime*1.25)*exp(-pc*pc*pc);
  vec3 c=lin(texture(uWarm,u,-.6).rgb)*warmT*1.25+lin(texture(uCool,u,-.6).rgb)*coolT;
  vec2 bg=inside(u,uBareBox); if(uBare>0.&&on(bg)){ vec2 e=smoothstep(vec2(0.),vec2(.16),bg)*smoothstep(vec2(1.),vec2(.84),bg); c=mix(c,lin(one(uGuyW,bg,uBareP))*warmT*1.25+lin(one(uGuyC,bg,uBareP))*coolT,uBare*e.x*e.y); }
  vec3 m=texture(uMask,u).rgb;

  // pictures on the monitor and on the tablet
  if(m.g>.003){ vec3 s=uScrM*vec3(u,1.),k=uTabM*vec3(u,1.); vec2 su=s.xy/s.z,tu=k.xy/k.z; bool tab=su.y<-.01||tu.y<1.01&&tu.x>-.01&&tu.x<1.01;
    vec3 p=tab?live(vec4(0,480,512,336),vec2(tu.x,1.-tu.y),uTabLod).rgb:live(vec4(0,0,1024,476),vec2(su.x,1.-su.y),uLod).rgb; c+=m.g*pow(p,vec3(2.2))*(tab?1.05:1.7)*S; }

  // window: wet glass, and the city behind it
  if(m.r>.003){
    vec3 w=uWin*vec3(u,1.); vec2 g=vec2(w.x/w.z*7.5,(1.-w.y/w.z)*4.05); float t=uTime;
    vec3 d=run(g,t)+run(g*1.63+vec2(3.7,1.1),t*1.25)*vec3(.7,.7,1.)+still(g*.9,t);
    float clear=clamp(d.z,0.,1.); vec2 cu=u+uPan*.35*vec2(1.,uImg.x/uImg.y)-d.xy*vec2(.055,.055*uImg.x/uImg.y);
    vec3 b=city(cu,mix(2.1,2.7,clear)); vec3 haze=city(cu,6.); float far=plate(cu,2.,1.).r; vec3 w2=uWin*vec3(cu,1.); vec2 wp=w2.xy/w2.z*vec2(1.85,1.);
    vec3 view=mix(b*1.25+haze*.55,b*1.5,clear);
    // a light on the clouds, with a shape in front of the lamp
    if(uSignal>0.){ vec2 c0=uSky*vec2(1.85,1.),o0=c0+vec2(-.46,-.72),ax=c0-o0; float al=length(ax); ax/=al; vec2 q=wp-o0; float t=dot(q,ax)/al,wd=mix(.012,.15,t),sd=abs(dot(q,vec2(-ax.y,ax.x)));
      float sky=smoothstep(.93,.995,far),cl=.62+.5*ns(wp*vec2(3.,7.)+vec2(uTime*.12,0.))*1.1; float beam=smoothstep(wd*1.05,wd*.72,sd)*smoothstep(0.,.05,t)*smoothstep(1.02,.9,t)*(.30+.25*t);
      vec2 dq=(wp-c0)*mat2(.985,-.17,.17,.985)/vec2(.172,.150); float disc=length(dq)<1.?live(vec4(768,480,256,256),dq*vec2(.5,-.5)+.5,mix(1.8,.6,clear)).r:0.;
      view+=uSignal*vec3(1.,.90,.58)*cl*((beam*.42*(1.-step(length(dq),1.)))*(.12+.88*sky)+disc*1.25*(.05+.95*sky)+.10*exp(-dot(dq,dq)*.45)*sky); }
    // someone swinging past
    if(uHero.w>0.){ float free=step(uBehind,far+step(.42,wp.x)); vec2 hp=(wp-uHero.xy*vec2(1.85,1.))/uHero.z; if(uLine>0.) view=mix(view,vec3(.30,1.0,.86),smoothstep(.0068,.0034,seg(wp,uCable.xy*vec2(1.85,1.),uCable.zw*vec2(1.85,1.)))*.75*uLine*free*uHero.w);
      if(abs(hp.x)<.5&&abs(hp.y)<.5){ vec4 h=live(vec4(512,480,256,256),vec2(hp.x,-hp.y)+.5,uHeroLod+mix(uBehind>0.?.6:.2,0.,clear)); view=mix(view,pow(h.rgb/max(h.a,.01),vec3(2.2))*1.05,h.a*free*uHero.w); } }
    // a train on the viaduct now and then
    float lane=(w.y/w.z)-.245-.02*(w.x/w.z), tr=fract(uTime/31.+.72)*4.6-1.3, tx=w.x/w.z-d.x*.05-tr*1.4+.4; float body=smoothstep(.030,.024,abs(lane+d.y*.05))*smoothstep(0.,.01,tx+.62)*smoothstep(0.,.01,-tx);
    float win=smoothstep(.12,.22,abs(fract(tx*23.)-.5))*smoothstep(.016,.009,abs(lane-.004)); view=mix(view,vec3(.02,.025,.06)+vec3(1.5,1.05,.55)*win,body*.85);
    view=mix(view,vec3(.012,.014,.035),.8*smoothstep(.010,.006,abs(lane+.036))*(1.-clear*.5));
    // falling rain and lightning
    vec2 rp=g*vec2(9.,.9)+vec2(g.y*.6,-t*7.); float streak=smoothstep(.985,1.,h1(floor(rp*vec2(3.,1.))))*smoothstep(0.,.5,fract(rp.y))*smoothstep(1.,.5,fract(rp.y));
    view+=streak*vec3(.10,.12,.18); view*=1.+uFlash*1.6; view+=uFlash*vec3(.16,.18,.30)*(1.-w.y/w.z*-.2);
    float rim=clear*smoothstep(.0,.03,length(d.xy)); view+=rim*vec3(.05,.07,.12)*(d.y<0.?1.6:.2);
    view+=at(uWarm,vec2(1.-u.x,u.y+.12)).rgb*L*.018;
    c=mix(c,view,m.r);
  }
  // the guy: typing frames, or one of his other moves on top
  vec2 gu=inside(u,uGuyBox); if(on(gu)){
    float a=two(uGuyA,gu,uGuyP,uGuyQ,uGuyK).r; vec3 w=lin(two(uGuyW,gu,uGuyP,uGuyQ,uGuyK)),k=lin(two(uGuyC,gu,uGuyP,uGuyQ,uGuyK)); vec2 au=inside(u,uActBox);
    if(uActOn>0.&&on(au)){ vec2 e=smoothstep(vec2(.004),vec2(.02),au)*smoothstep(vec2(.996),vec2(.98),au); float q=uActOn*e.x*e.y; a=mix(a,two(uActA,au,uActP,uActQ,uActK).r,q); w=mix(w,lin(two(uActW,au,uActP,uActQ,uActK)),q); k=mix(k,lin(two(uActC,au,uActP,uActQ,uActK)),q); }
    c=c*(1.-a)+w*warmT*1.25+k*coolT*1.08; }
  // the cat: body, eyes, tail
  vec2 ku=inside(u,uCatBox); if(on(ku)){ float a=two(uCatA,ku,uCatP,uCatQ,uCatK).r; vec3 w=two(uCatW,ku,uCatP,uCatQ,uCatK),k=two(uCatC,ku,uCatP,uCatQ,uCatK); vec2 eu=inside(u,uEyeBox);
    if(uEyeOn>0.&&on(eu)){ vec2 e=smoothstep(vec2(0.),vec2(.12),eu)*smoothstep(vec2(1.),vec2(.88),eu); float q=uEyeOn*e.x*e.y; a=mix(a,two(uCatA,eu,uEyeP,uEyeQ,uEyeK).r,q); w=mix(w,two(uCatW,eu,uEyeP,uEyeQ,uEyeK),q); k=mix(k,two(uCatC,eu,uEyeP,uEyeQ,uEyeK),q); }
    c=c*(1.-a)+lin(w)*warmT*1.4+lin(k)*coolT*1.22; }
  vec2 tu=inside(u,uTailBox); if(on(tu)){ float a=two(uCatA,tu,uTailP,uTailQ,uTailK).r; c=c*(1.-a)+lin(two(uCatW,tu,uTailP,uTailQ,uTailK))*warmT*1.4+lin(two(uCatC,tu,uTailP,uTailQ,uTailK))*coolT*1.22; }

  // steam from the mug
  vec2 q=(u-uMug)*uImg/uImg.y; float up=-q.y; if(uBare<1.&&up>0.&&up<.11){ float sway=.012*sin(up*50.-uTime*1.6)+.010*(ns(vec2(up*22.-uTime*.7,3.))-.5); float body=smoothstep(.013,.0,abs(q.x-sway*up*9.))*smoothstep(.11,.02,up)*smoothstep(0.,.012,up); c+=(1.-uBare)*body*ns(vec2(q.x*90.,up*45.-uTime*1.2))*(vec3(.30,.20,.12)*L+vec3(.05,.07,.11)); }
  // light spilling into the air
  c+=lin(textureLod(uWarm,u,6.).rgb)*L*.15+lin(textureLod(uCool,u,5.).rgb)*.10;
  vec2 ld=(u-uLampAt)*uImg/uImg.y; float r=length(ld); c+=vec3(1.,.55,.22)*L*(.085*exp(-r*r*26.)+.05*exp(-r*5.));
  // slow dust in the lamp light
  for(int i=0;i<2;i++){ float k=float(i); vec2 dp=ld*(9.+k*5.)+vec2(sin(uTime*.11+k)*.8,uTime*(.10+.05*k)); vec2 id=floor(dp); vec2 f=fract(dp)-.5-(h3(id+k*9.).xy-.5)*.7; c+=vec3(1.,.7,.4)*L*smoothstep(.05,.0,length(f))*step(.72,h1(id+2.))*.35*exp(-r*r*7.); }

  c=film(c*1.18); c=pow(c,vec3(1./2.2));
  vec2 v=px/uRes; c*=1.-.32*pow(length((v-.5)*vec2(1.05,1.)),2.2)*1.6; c*=1.-uDark; c*=mix(1.,smoothstep(1.02,.80,uv.y),step(uImg.x,uImg.y));
  c+=(h1(px+fract(uTime)*61.)-.5)/90.;
  o=vec4(c*uFade,1.);
}`;

// matrix that sends an image point to 0..1 inside a quad (corners: bottom left, bottom right, top right, top left)
function quadMatrix([a, b, c, d]) {
  const [x0, y0] = a, [x1, y1] = b, [x2, y2] = c, [x3, y3] = d, dx1 = x1 - x2, dx2 = x3 - x2, dx3 = x0 - x1 + x2 - x3, dy1 = y1 - y2, dy2 = y3 - y2, dy3 = y0 - y1 + y2 - y3;
  const det = dx1 * dy2 - dx2 * dy1, g = (dx3 * dy2 - dx2 * dy3) / det, h = (dx1 * dy3 - dx3 * dy1) / det;
  const A = x1 - x0 + g * x1, B = x3 - x0 + h * x3, C = x0, D = y1 - y0 + g * y1, E = y3 - y0 + h * y3, F = y0;
  // inverse of [A B C; D E F; g h 1], column by column for WebGL
  return new Float32Array([E - F * h, F * g - D, D * h - E * g, C * h - B, A - C * g, B * g - A * h, B * F - C * E, C * D - A * F, A * E - B * D]);
}

export async function startRoom(canvas, scenes, { desk, tablet, onProgress = () => {}, still = false } = {}) {
  const gl = canvas.getContext('webgl2', { antialias: false, alpha: false, powerPreference: 'high-performance' });
  if (!gl) throw new Error('no WebGL 2');
  const sh = (t, s) => { const x = gl.createShader(t); gl.shaderSource(x, s); gl.compileShader(x); return x; };
  const prog = gl.createProgram(); const vs = sh(gl.VERTEX_SHADER, VERT), fs = sh(gl.FRAGMENT_SHADER, FRAG);
  gl.attachShader(prog, vs); gl.attachShader(prog, fs); gl.linkProgram(prog);
  if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) throw new Error(gl.getShaderInfoLog(fs) || gl.getProgramInfoLog(prog));
  gl.useProgram(prog);
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW); gl.enableVertexAttribArray(0); gl.bindAttribLocation(prog, 0, 'p'); gl.vertexAttribPointer(gl.getAttribLocation(prog, 'p'), 2, gl.FLOAT, false, 0, 0);
  const U = {}; for (let i = 0; i < gl.getProgramParameter(prog, gl.ACTIVE_UNIFORMS); i++) { const n = gl.getActiveUniform(prog, i).name; U[n] = gl.getUniformLocation(prog, n); }

  const names = { uWarm: 'warm', uCool: 'cool', uMask: 'mask', uDepth: 'depth', uCity: 'city', uGuyA: 'guy-alpha', uGuyW: 'guy-warm', uGuyC: 'guy-cool', uCatA: 'cat-alpha', uCatW: 'cat-warm', uCatC: 'cat-cool', uActA: 'act-alpha', uActW: 'act-warm', uActC: 'act-cool' };
  const mip = new Set(['uWarm', 'uCool', 'uCity']), later = k => k.startsWith('uAct'), sheet = k => /^u(Guy|Cat|Act)/.test(k), maxTex = gl.getParameter(gl.MAX_TEXTURE_SIZE);
  const LIVE = 14, soft = gl.getExtension('EXT_texture_filter_anisotropic');
  const tex = (unit, src, m, grey) => {
    const t = gl.createTexture(); gl.activeTexture(gl.TEXTURE0 + unit); gl.bindTexture(gl.TEXTURE_2D, t); gl.pixelStorei(gl.UNPACK_COLORSPACE_CONVERSION_WEBGL, gl.NONE); gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false); gl.pixelStorei(gl.UNPACK_ALIGNMENT, 1);
    if (Array.isArray(src)) gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, ...src, 0, gl.RGBA, gl.UNSIGNED_BYTE, null); else gl.texImage2D(gl.TEXTURE_2D, 0, grey ? gl.R8 : gl.RGBA, grey ? gl.RED : gl.RGBA, gl.UNSIGNED_BYTE, src);
    for (const a of [gl.TEXTURE_WRAP_S, gl.TEXTURE_WRAP_T]) gl.texParameteri(gl.TEXTURE_2D, a, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, m ? gl.LINEAR_MIPMAP_LINEAR : gl.LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR); if (m) gl.generateMipmap(gl.TEXTURE_2D); return t;
  };
  const fetchPic = url => new Promise((ok, no) => { const i = new Image(); i.onload = () => i.decode().then(() => ok(i), () => ok(i)); i.onerror = () => no(new Error('could not load ' + url)); i.src = url; });
  // big sheets are made smaller for small screens and light machines
  async function load(url, k, which) {
    const i = await fetchPic(url), W = i.naturalWidth, H = i.naturalHeight; let f = Math.min(1, maxTex / Math.max(W, H));
    if (sheet(k)) f = Math.min(f, Math.max(.45, st.w * st.ratio * 1.9 / (which === 'land' ? 3200 : 1350)), (navigator.deviceMemory || 8) < 6 ? .66 : 1);
    if (f > .97) return i;
    const c = document.createElement('canvas'); c.width = Math.round(W * f); c.height = Math.round(H * f); const g = c.getContext('2d'); g.imageSmoothingQuality = 'high'; g.drawImage(i, 0, 0, c.width, c.height); return c;
  }

  const st = { which: '', scene: null, zoom: 1, cam: [.5, .5], goal: { at: null, side: [0, 0], zoom: 1 }, free: { zoom: 1, cam: null }, pan: [0, 0], aim: [0, 0], lamp: 1, lampGoal: 1, dark: 0, darkGoal: 0, time: 40, guy: 0, tail: 0, catSpeed: 1, eye: 0, eyeT: -1, peek: 22, flash: 0, next: 24, still, fade: 0, w: 0, h: 0, ratio: 1, slow: 16, wait: 5, act: null, turn: 0, moves: false };
  const sharp = () => Math.min(Math.max(1, (devicePixelRatio || 1) * Math.min(2, window.visualViewport?.scale || 1)), 2, Math.sqrt(5.2e6 / (innerWidth * innerHeight))); st.ratio = sharp();
  let textures = [], loading = '', dead = false;
  const liveTex = tex(LIVE, [1024, 816], true); gl.uniform1i(U.uLive, LIVE);
  const paint = (c, x, y) => { gl.activeTexture(gl.TEXTURE0 + LIVE); gl.bindTexture(gl.TEXTURE_2D, liveTex); gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true); gl.texSubImage2D(gl.TEXTURE_2D, 0, x, y, gl.RGBA, gl.UNSIGNED_BYTE, c); gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false); gl.generateMipmap(gl.TEXTURE_2D); };
  const city = makeCity(); paint(desk, 0, 0); if (tablet) paint(tablet, 0, 480); paint(city.st.sign, 768, 480);

  async function use(which) {
    if (st.which === which || loading === which) return; loading = which;
    const S = scenes[which]; let n = 0; const keys = Object.keys(names), first = keys.filter(k => !later(k)), get = k => load(`img/${which}-${names[k]}.webp`, k, which);
    const pics = await Promise.all(first.map(k => get(k).then(i => (onProgress(++n / first.length), i))));
    if (loading !== which) return;
    textures.forEach(t => t && gl.deleteTexture(t)); st.moves = false; st.act = null;
    textures = keys.map((k, i) => { const p = first.indexOf(k), t = tex(i, p < 0 ? [1, 1] : pics[p], mip.has(k), k.endsWith('A')); gl.uniform1i(U[k], i); return t; });
    const box = (u, b) => gl.uniform4fv(U[u], b), P = S.sprites; box('uGuyBox', P.guy.guy.box); box('uBareBox', P.guy.bare.box); box('uBareP', P.guy.bare.at[0]); box('uCatBox', P.cat.cat.box); box('uEyeBox', P.cat.eyes.box); box('uTailBox', P.cat.tail.box); box('uCityBox', S.citybox);
    gl.uniform2fv(U.uImg, S.size); gl.uniform2fv(U.uMug, S.mug); gl.uniform2fv(U.uLampAt, S.lamp); gl.uniform2fv(U.uSky, S.sky); gl.uniform2fv(U.uPc, S.pc); gl.uniformMatrix3fv(U.uWin, false, quadMatrix(S.window)); gl.uniformMatrix3fv(U.uScrM, false, quadMatrix(S.screen)); gl.uniformMatrix3fv(U.uTabM, false, quadMatrix(S.tablet));
    st.which = which; st.scene = S; loading = ''; st.free = { zoom: 1, cam: null }; st.cam = home(); wake();
    // the bigger moves arrive after the room is already on the screen
    Promise.all(keys.filter(later).map(get)).then(async p => { for (const [q, k] of keys.filter(later).entries()) { if (st.which !== which || dead) return; const i = keys.indexOf(k); gl.deleteTexture(textures[i]); textures[i] = tex(i, p[q], false, k.endsWith('A')); await new Promise(r => setTimeout(r, 60)); } st.moves = st.which === which; }).catch(() => {});
  }
  // tall phones: fit the width, and let the floor fade out below the picture
  const cover = () => { const a = st.w / st.scene.size[0], b = st.h / st.scene.size[1]; return st.which === 'port' ? Math.max(a, b * .8) : Math.max(a, b); };
  const home = () => st.which === 'port' ? [.5, st.h / (cover() * st.scene.size[1]) / 2 + .07] : [.5, .5];
  const clampCam = (c, z) => c.map((v, i) => { const half = [st.w, st.h][i] / (cover() * z * st.scene.size[i]) / 2 + .012; if (i && st.which === 'port') return Math.max(half, v); return half >= .5 ? .5 : Math.min(1 - half, Math.max(half, v)); });
  // where a point of the picture is on the page, in CSS pixels
  function where([x, y]) { const k = cover() * st.zoom; return [st.w / 2 + (x - st.cam[0] - st.pan[0] * .15) * k * st.scene.size[0], st.h / 2 + (y - st.cam[1] - st.pan[1] * .15) * k * st.scene.size[1]]; }

  const listeners = []; let raf = 0, last = 0;
  // what he does between typing: frames in order, with seconds for each
  const up = (n, s, from = 0) => Array.from({ length: n }, (_, i) => [from + i, s / n]), down = (n, s, from = 0) => up(n, s, from).reverse(), loop = (f, s, n) => Array.from({ length: n }, () => f.map(i => [i, s])).flat();
  const MOVES = { hp: [...up(9, .86), ...loop([9, 10, 8, 11, 12, 8], .11, 2), ...down(9, .8)], sc: [...up(9, .86), ...loop([9, 8, 10, 8], .075, 6), ...down(9, .8)], mu: [...up(7, .62), ...up(9, .95, 7), ...up(3, .4, 16), [18, 1.1], [17, .16], [16, .5], [17, .16], [18, .9], ...down(3, .4, 16), [15, .35], ...down(9, .95, 7), [6, .12], ...down(7, .62)] }, ORDER = ['hp', 'sc', 'mu'];
  function director(dt) {
    if (!st.act) {
      const before = Math.floor(st.guy / 8); st.guy += dt * 5.2; st.wait -= dt;
      if (st.wait <= 0 && st.moves && Math.floor(st.guy / 8) > before) { st.guy = 0; st.act = { name: st.ask || ORDER[st.turn++ % 3], i: -1, t: 0 }; st.ask = null; }
    } else { const a = st.act, M = MOVES[a.name]; a.t += dt; for (let d; a.i < M.length && a.t >= (d = a.i < 0 ? .08 : M[a.i][1]);) { a.t -= d; a.i++; } if (a.i >= M.length) { st.act = null; st.wait = 5; } }
  }
  function actUniforms() {
    const P = st.scene.sprites.guy.guy.at, f = st.guy % 8, i = Math.floor(f); gl.uniform4fv(U.uGuyP, P[i]); gl.uniform4fv(U.uGuyQ, P[(i + 1) % 8]); gl.uniform1f(U.uGuyK, f - i);
    const a = st.act; if (!a) { gl.uniform1f(U.uActOn, 0); gl.uniform1f(U.uBare, 0); return; }
    const M = MOVES[a.name], S = st.scene.sprites.act[a.name], A = a.i < 0 ? -1 : M[a.i][0], B = a.i + 1 < M.length ? M[a.i + 1][0] : -1, len = a.i < 0 ? .08 : M[a.i][1]; let k = Math.min(1, Math.max(0, (a.t / len - .34) / .32)); if (len > .3) k = Math.min(1, Math.max(0, (a.t - len + .09) / .09));
    gl.uniform4fv(U.uActBox, S.box); gl.uniform4fv(U.uActP, S.at[A < 0 ? B : A]); gl.uniform4fv(U.uActQ, S.at[B < 0 ? A : B]); gl.uniform1f(U.uActK, k); gl.uniform1f(U.uActOn, A < 0 ? k : B < 0 ? 1 - k : 1);
    const lifted = x => a.name === 'mu' && x > 6 ? 1 : 0; gl.uniform1f(U.uBare, lifted(A) * (1 - k) + lifted(B) * k);
  }
  function catUniforms() {
    const P = st.scene.sprites.cat, set = (n, L, f) => { const i = Math.floor(f), m = L.length; gl.uniform4fv(U[n + 'P'], L[i % m]); gl.uniform4fv(U[n + 'Q'], L[(i + 1) % m]); gl.uniform1f(U[n + 'K'], f - i); };
    set('uTail', P.tail.at, st.tail % 36); const b = (.5 - .5 * Math.cos(st.time * 1.35)) * 3.999, i = Math.floor(b); gl.uniform4fv(U.uCatP, P.cat.at[i]); gl.uniform4fv(U.uCatQ, P.cat.at[i + 1]); gl.uniform1f(U.uCatK, b - i);
    const e = st.eye; gl.uniform4fv(U.uEyeP, P.eyes.at[0]); gl.uniform4fv(U.uEyeQ, P.eyes.at[1]); gl.uniform1f(U.uEyeK, Math.max(0, e - 1)); gl.uniform1f(U.uEyeOn, Math.min(1, e));
  }
  // 0 shut, 1 half, 2 open: a slow wake, one blink, and back to sleep
  const lids = t => { const r = (a, b) => Math.min(1, Math.max(0, (t - a) / (b - a))); return 2 * r(0, .45) - 2 * r(1.7, 1.8) + 2 * r(1.88, 2.02) - .7 * r(2.9, 3.3) - 1.3 * r(3.6, 4.2); };
  function step(dt) {
    const g = st.goal, F = st.free, loose = !g.at && F.zoom > 1.001, z = loose ? F.zoom : g.zoom; let to = loose ? F.cam : home();
    if (g.at) { const k = cover() * z; to = [g.at[0] - g.side[0] * st.w / (k * st.scene.size[0]), g.at[1] - g.side[1] * st.h / (k * st.scene.size[1])]; }
    to = clampCam(to, z); const e = st.still ? 1 : 1 - Math.exp(-dt * (loose ? 11 : 3.2));
    st.zoom += (z - st.zoom) * e; st.cam = clampCam(st.cam.map((v, i) => v + (to[i] - v) * e), st.zoom);
    const drift = st.still ? [0, 0] : [Math.sin(st.time * .17) * .25, Math.sin(st.time * .13 + 1) * .15];
    st.pan = st.pan.map((v, i) => v + ((st.still ? 0 : (st.aim[i] + drift[i]) * .034) - v) * (st.still ? 1 : 1 - Math.exp(-dt * 3)));
    st.lamp += (st.lampGoal - st.lamp) * (1 - Math.exp(-dt * 5)); st.dark += (st.darkGoal - st.dark) * (1 - Math.exp(-dt * 5)); st.fade = Math.min(1, st.fade + dt * 1.6);
    if (!st.still) {
      st.time += dt; director(dt); st.catSpeed += (1 - st.catSpeed) * dt * .35; st.tail += dt * 7 * st.catSpeed; if (city.step(dt, st.which === 'land')) paint(city.st.hero, 512, 480);
      if ((st.peek -= dt) < 0) { st.peek = 35 + Math.random() * 25; if (st.eyeT < 0) st.eyeT = 0; }
      if (st.time > st.next) { const a = st.time - st.next; st.flash = .55 * Math.exp(-a * 3.2) * Math.min(1, a * 7) + .35 * Math.exp(-9 * (a - .9) ** 2); if (a > 3) { st.flash = 0; st.next = st.time + 45 + Math.random() * 40; } }
    } else { st.flash = 0; st.act = null; }
    if (st.eyeT >= 0) { st.eyeT += dt; st.eye = Math.max(0, lids(st.eyeT)); if (st.eyeT > 4.3) { st.eyeT = -1; st.eye = 0; } }
  }
  function draw() {
    gl.viewport(0, 0, canvas.width, canvas.height); gl.uniform2f(U.uRes, canvas.width, canvas.height); gl.uniform2fv(U.uCam, st.cam); gl.uniform2fv(U.uPan, st.pan); gl.uniform1f(U.uZoom, st.zoom); gl.uniform1f(U.uCover, cover() * canvas.width / st.w); gl.uniform1f(U.uTime, st.time); gl.uniform1f(U.uLamp, st.lamp); gl.uniform1f(U.uFlash, st.flash); gl.uniform1f(U.uFade, 1); gl.uniform1f(U.uDark, st.dark); 
    actUniforms(); catUniforms(); const c = city.st, px = cover() * st.zoom * canvas.width / st.w, wide = (q, n) => Math.max(0, Math.log2(n / (Math.hypot((q[1][0] - q[0][0]) * st.scene.size[0], (q[1][1] - q[0][1]) * st.scene.size[1]) * px)) - .35);
    gl.uniform1f(U.uLod, wide(st.scene.screen, 1024)); gl.uniform1f(U.uTabLod, wide(st.scene.tablet, 512)); gl.uniform1f(U.uHeroLod, wide(st.scene.window, 256 * 1.85 / Math.max(.05, c.size))); gl.uniform1f(U.uSignal, st.still ? 0 : c.signal); gl.uniform1f(U.uBehind, c.behind); gl.uniform1f(U.uLine, c.line); gl.uniform4f(U.uHero, ...c.at, c.size, st.still || !c.show ? 0 : c.alpha); gl.uniform4f(U.uCable, ...c.hand, ...c.anchor);
    gl.drawArrays(gl.TRIANGLES, 0, 3); listeners.forEach(f => f(where, st));
  }
  function frame(now) {
    raf = 0; if (dead || document.hidden) return; const gap = now - last, dt = Math.min(.05, gap / 1000 || .016); last = now;
    if (st.scene) { step(dt); draw(); if (gap < 300) { st.slow += (gap - st.slow) * .04; if (st.slow > 25 && st.ratio > .6) { st.ratio = Math.max(.6, st.ratio * .8); st.slow = 16; size(); } } }
    const moving = Math.abs(st.zoom - st.goal.zoom) > .001 || Math.abs(st.lamp - st.lampGoal) > .004 || Math.abs(st.dark - st.darkGoal) > .004 || st.eyeT >= 0;
    if (!raf && (!st.still || moving)) raf = requestAnimationFrame(frame); // a resize inside this frame may already have asked for the next one
  }
  const wake = () => { if (!raf && !dead) raf = requestAnimationFrame(frame); };
  function size() { st.w = innerWidth; st.h = canvas.clientHeight || innerHeight; canvas.width = Math.round(st.w * st.ratio); canvas.height = Math.round(st.h * st.ratio); wake(); }
  const pick = () => st.w / st.h > .92 ? 'land' : 'port';
  size(); await use(pick());
  window.visualViewport?.addEventListener('resize', () => { const r = sharp(); if (r > st.ratio * 1.1) { st.ratio = r; size(); } });
  addEventListener('resize', () => { size(); use(pick()).catch(() => {}); });
  document.addEventListener('visibilitychange', wake);
  addEventListener('pointermove', e => { if (e.pointerType === 'mouse') st.aim = [e.clientX / st.w * 2 - 1, e.clientY / st.h * 2 - 1]; }, { passive: true });
  canvas.addEventListener('webglcontextlost', () => { dead = true; canvas.hidden = true; });

  return {
    state: st, wake,
    look(at, side = [0, 0], zoom = 1) { st.goal = { at: at && st.scene[at], side, zoom }; wake(); },
    lamp(on) { st.lampGoal = on ? 1 : 0; wake(); }, dim(v) { st.darkGoal = v; wake(); },
    pet() { st.catSpeed = 3.4; if (st.eyeT < 0) st.eyeT = 0; else if (st.eyeT > .5 && st.eyeT < 2.9) st.eyeT = 2.05; st.peek = 40; wake(); },
    // zoom towards a point of the page, and move around while close
    zoomBy(f, x, y) { const F = st.free, k = cover(), px = [x - st.w / 2, y - st.h / 2], c0 = F.zoom > 1.001 ? F.cam : home(), z = Math.min(3.2, Math.max(1, F.zoom * f)), cam = c0.map((v, i) => v + px[i] / (k * st.scene.size[i]) * (1 / F.zoom - 1 / z)); st.free = { zoom: z, cam: clampCam(cam, z) }; wake(); return z; },
    drag(dx, dy) { const F = st.free; if (F.zoom <= 1.001) return false; const k = cover() * F.zoom; F.cam = clampCam([F.cam[0] - dx / (k * st.scene.size[0]), F.cam[1] - dy / (k * st.scene.size[1])], F.zoom); wake(); return true; },
    unzoom() { st.free = { zoom: 1, cam: null }; wake(); }, zoomed: () => st.free.zoom > 1.001,
    act(name) { st.ask = name; st.wait = 0; wake(); }, hero(name) { city.start(name); wake(); }, signal() { city.signalOn(); wake(); }, setStill(v) { st.still = v; wake(); },
redrawDesk(c) { if (dead) return; paint(c, 0, 0); if (st.still) wake(); }, redrawTablet(c) { if (dead) return; paint(c, 0, 480); if (st.still) wake(); },
    onDraw(f) { listeners.push(f); },
    test(ms, n = 1) { cancelAnimationFrame(raf); raf = 1; for (let i = 0; i < n; i++) step(ms / 1000 / n); draw(); }
  };
}
