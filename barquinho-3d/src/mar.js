/* Céu, mar e partículas do Barquinho. As cores vêm do clima de cada fase (clima.js). */
'use strict';
const L = window.Logica, { LADO, FASES, MODOS } = L;
const SOL = new V3(.62, .62, -.62).normalize(), cena = new T.Scene();
const ceuGLSL = `uniform vec3 uH,uM,uZ,uS,uG;
vec3 ceu(vec3 d){float y=max(d.y,0.);vec3 c=mix(uH,uM,smoothstep(0.,.2,y));c=mix(c,uZ,smoothstep(.12,.7,y));
float s=max(dot(d,uS),0.);return c+uG*(pow(s,7.)*.16+pow(s,90.)*.4);}`;
const uCeu = { uH: { value: cor() }, uM: { value: cor() }, uZ: { value: cor() }, uS: { value: SOL }, uG: { value: cor() } }, uEstrelas = { value: 0 };
const domo = new T.Mesh(new T.SphereGeometry(1000, 32, 20), new T.ShaderMaterial({ side: T.BackSide, depthWrite: false, uniforms: { ...uCeu, uE: uEstrelas },
  vertexShader: 'varying vec3 d;void main(){d=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
  fragmentShader: ceuGLSL + `uniform float uE;varying vec3 d;void main(){vec3 n=normalize(d),c=ceu(n);c+=mix(uG,vec3(1.),.4)*smoothstep(.9975,.9985,dot(n,uS))*1.8;
  vec3 q=n*70.,k=floor(q);float h=fract(sin(dot(k,vec3(12.99,78.23,37.72)))*43758.5);c+=uE*step(.975,h)*smoothstep(.3,.05,length(q-k-.5))*smoothstep(.03,.3,n.y)*(.4+h*.6);gl_FragColor=vec4(c,1.);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
  }` }));
domo.renderOrder = -1; domo.frustumCulled = false; cena.add(domo);

const uAgua = { uA: { value: cor() }, uA2: { value: cor() }, uA3: { value: cor() }, uL: { value: cor() } };
const ONDAS = [[.287, .958, .24, .3, 1.1], [-.7, .714, .37, .18, 1.5], [.989, .148, .57, .1, 1.9], [.5, -.866, .78, .06, 2.4]];
let tempo = 0;
const mar = (x, z) => ONDAS.reduce((h, [a, b, k, A, w]) => h + A * sin((x * a + z * b) * k + tempo * w), 0);
// textura que se repete: R = teia de luz, G = manchas, B e A = inclinação das marolas
const texMar = (() => {
  const N = 256, C = 8, rnd = Array.from({ length: 4096 }, random), d = new Uint8Array(N * N * 4), h = new Float32Array(N * N), mod = (a, b) => ((a % b) + b) % b;
  const vn = (x, y, p, o) => { const i = floor(x), j = floor(y), s = t => t * t * (3 - 2 * t), q = (a, b) => rnd[(mod(a, p) + mod(b, p) * p + o) % 4096]; return mix(mix(q(i, j), q(i + 1, j), s(x - i)), mix(q(i, j + 1), q(i + 1, j + 1), s(x - i)), s(y - j)); };
  const fbm = (u, v, p, o) => vn(u * p, v * p, p, o) * .55 + vn(u * p * 2, v * p * 2, p * 2, o + 99) * .3 + vn(u * p * 4, v * p * 4, p * 4, o + 777) * .15;
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
    const u = x / N * C, v = y / N * C; let a = 9, b = 9;
    for (let j = -1; j < 2; j++) for (let i = -1; i < 2; i++) { const cx = floor(u) + i, cy = floor(v) + j, k = mod(cx, C) + mod(cy, C) * C, e = hypot(cx + .1 + rnd[k] * .8 - u, cy + .1 + rnd[k + 500] * .8 - v); if (e < a) { b = a; a = e; } else if (e < b) b = e; }
    const i = y * N + x; d[i*4] = min(255, (b - a) * 255); d[i*4+1] = fbm(x / N, y / N, 5, 0) * 255; h[i] = fbm(x / N, y / N, 9, 1500);
  }
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) { const i = y * N + x; d[i*4+2] = clamp(128 + (h[y*N + (x+1) % N] - h[i]) * 1900, 0, 255); d[i*4+3] = clamp(128 + (h[(y+1) % N * N + x] - h[i]) * 1900, 0, 255); }
  const t = new T.DataTexture(d, N, N); t.wrapS = t.wrapT = T.RepeatWrapping; t.magFilter = T.LinearFilter; t.minFilter = T.LinearMipmapLinearFilter; t.generateMipmaps = true; t.anisotropy = 4; t.needsUpdate = true; return t;
})();
const NP = 24, uMar = { ...uCeu, ...uAgua, uT: { value: 0 }, uB: { value: new T.Vector4() }, uP: { value: Array.from({ length: NP }, () => new T.Vector4(0, 999, 0, 0)) }, uR: { value: new Float32Array(42) }, uTex: { value: texMar } };
const f4 = n => n.toFixed(4);
const ondaGLSL = `uniform float uT;vec3 onda(vec2 p){vec3 r=vec3(0.);float a;${ONDAS.map(([x, z, k, A, w]) => `a=dot(p,vec2(${f4(x)},${f4(z)}))*${f4(k)}+uT*${f4(w)};r+=vec3(${f4(A)}*sin(a),vec2(${f4(x)},${f4(z)})*${f4(A * k)}*cos(a));`).join('')}return r;}`;
const gMar = (() => {
  const A = 120, F = 190, B = 60, p = [], ix = [], W = A + 1;
  for (let j = -B; j <= F; j++) for (let i = 0; i <= A; i++) {
    const u = i / A * 2 - 1, s = abs(j) / (j < 0 ? B : F);
    p.push(45 * u + 700 * u ** 7, 0, j < 0 ? 45 * s + 600 * s ** 6 : -(115 * s + 700 * s ** 8));
  }
  for (let j = 0; j < F + B; j++) for (let i = 0; i < A; i++) { const a = j * W + i; ix.push(a, a + 1, a + W, a + 1, a + W + 1, a + W); }
  const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(p, 3)); g.setIndex(ix); return g;
})();
const agua = new T.Mesh(gMar, new T.ShaderMaterial({ side: T.DoubleSide, uniforms: uMar,
  vertexShader: ondaGLSL + `uniform vec4 uB;uniform vec4 uP[${NP}];uniform vec3 uS;varying vec3 vW;varying vec3 vD;
  float som(vec2 q,vec2 dir,float r,float c){float h=clamp(dot(q,dir)/c,0.,1.);return length(q-dir*h*c)-r*(1.-.35*h);}
  void main(){vec3 p=(modelMatrix*vec4(position,1.)).xyz;float f=1.-smoothstep(70.,200.,distance(p.xz,uB.xy));float h=onda(p.xz).x*f;
  float r=50.,s=50.;vec2 dir=-normalize(uS.xz);
  for(int i=0;i<${NP};i++){vec2 q=p.xz-uP[i].xy;float e=length(q)-uP[i].z;r=min(r,e+(1.-uP[i].w)*6.);s=min(s,som(q,dir,uP[i].z*.9,uP[i].z*1.9)+(1.-uP[i].w)*6.);}
  s=min(s,som((p.xz-uB.xy)*vec2(1.,.55),dir,1.1,2.2));
  p.y+=h;vW=p;vD=vec3(r,s,f);gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);}`,
  fragmentShader: ceuGLSL + ondaGLSL + `uniform vec3 uA,uA2,uA3,uL;uniform vec4 uB;uniform float uR[42];uniform sampler2D uTex;varying vec3 vW;varying vec3 vD;
  void main(){vec2 p=vW.xz;vec3 V=cameraPosition-vW;float dist=length(V);V/=dist;float perto=1.-smoothstep(30.,190.,dist);
  vec4 a=texture2D(uTex,p*.045+uT*vec2(.010,.022)),b=texture2D(uTex,p*.117+uT*vec2(-.03,.012)),m=texture2D(uTex,p*.013-uT*.003);
  vec3 o=onda(p);vec2 g=o.yz*vD.z+((a.ba-.5)*.55+(b.ba-.5)*.45)*(.25+.75*perto);
  vec3 N=normalize(vec3(-g.x,1.,-g.y));float F=.03+.97*pow(1.-max(dot(N,V),0.),5.);
  vec3 fundo=uA,meio=uA2,raso=uA3;
  vec3 c=mix(fundo,meio,clamp(.42+o.x*.65*vD.z+(m.g-.5)*1.5,0.,1.));
  c=mix(c,raso,smoothstep(.15,.75,o.x*vD.z+(a.g-.5)*.5)*.45);
  c=mix(c,raso,smoothstep(6.,0.,vD.x)*.7);
  float teia=smoothstep(.13,.0,texture2D(uTex,p*.03+(b.ba-.5)*.05+uT*.006).r);
  c+=raso*teia*.22*perto;
  c*=1.-.45*smoothstep(.5,-.6,vD.y);
  vec3 L=reflect(-V,N);L.y=abs(L.y);c=mix(c,ceu(normalize(L)),F*.72);
  float br=pow(max(dot(normalize(L),uS),0.),220.);c+=mix(uG,vec3(1.),.45)*uL*smoothstep(.25,.6,br)*1.4;
  float n=a.r*.55+b.r*.45,esp=0.;
  esp=max(esp,smoothstep(.05,.25,(1.-vD.x/1.5)*.75-n));
  esp=max(esp,.8*smoothstep(.0,.06,.05-abs(vD.x-2.1-.35*sin(uT*1.6+p.x*.4)-n*.8)*.35));
  esp=max(esp,smoothstep(.1,.3,o.x*vD.z*1.1+(m.g-.5)*.8-.42-n*.35)*.75*perto);
  float z=p.y-uB.y;
  float q=length((p-uB.xy)/vec2(1.45,3.1));esp=max(esp,smoothstep(.0,.3,(1.25-q)*1.6*(.2+uB.z)-n*.4));
  if(z>-1.&&z<40.){float k=max(z,0.);int i=int(k);float cx=mix(uR[i],uR[i+1],fract(k)),l=abs(p.x-cx),v=(1.-k/40.)*uB.z;
   esp=max(esp,smoothstep(.0,.3,v*(1.-abs(l-.95-k*.15)/(.45+k*.035))-n*.75));
   esp=max(esp,smoothstep(.0,.35,v*v*(1.-l/(1.1+k*.05))-n*.7));}
  c=mix(c,vec3(.93,.98,.96)*uL,clamp(esp,0.,1.)*.93);
  vec3 hz=ceu(normalize(vec3(-V.x,0.,-V.z)));c=mix(c,hz,smoothstep(110.,620.,dist));
  gl_FragColor=vec4(c,1.);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
  }` }));
agua.frustumCulled = false; cena.add(agua);

const boneco = new T.Object3D();
const nuvens = (() => {
  const lista = [];
  for (let i = 0; i < 17; i++) { const a = i / 17 * PI * 2 + entre(-.1, .1), d = entre(430, 600), y = entre(45, 120), t = entre(11, 24); for (let j = 0; j < 7; j++) lista.push([cos(a) * d + (j - 3) * t * .75 * -sin(a), y + (3 - abs(j - 3)) * t * .2, sin(a) * d + (j - 3) * t * .75 * cos(a), t * (1.2 - abs(j - 3) * .24) * entre(.8, 1.15)]); }
  const m = new T.InstancedMesh(new T.IcosahedronGeometry(1, 3), new T.MeshLambertMaterial({ color: '#ffffff', emissive: '#ffd9c0', emissiveIntensity: .38, fog: false }), lista.length);
  lista.forEach(([x, y, z, s], i) => { boneco.position.set(x, y, z); boneco.scale.set(s, s * .72, s); boneco.updateMatrix(); m.setMatrixAt(i, boneco.matrix); });
  m.frustumCulled = false; cena.add(m); return m;
})();

/* ---------- partículas ---------- */
function pool(geo, n) {
  const m = new T.InstancedMesh(geo, new T.MeshBasicMaterial({ side: T.DoubleSide }), n), v = Array.from({ length: n }, () => ({ t: 1, vida: 1 })), k = new T.Color(); let prox = 0;
  m.frustumCulled = false; for (let i = 0; i < n; i++) m.setColorAt(i, k); cena.add(m);
  return {
    solta(x, y, z, vx, vy, vz, vida, tam, c, g = 14, cresce = 0) { const i = prox++ % n; v[i] = { x, y, z, vx, vy, vz, vida, tam, g, cresce, t: 0, r: random() * 6 }; m.setColorAt(i, k.set(c)); m.instanceColor.needsUpdate = true; },
    anda(dt) {
      v.forEach((p, i) => {
        p.t += dt; const viva = p.t < p.vida;
        if (viva) { p.vy -= p.g * dt; const f = 1 - dt * (p.g < 5 ? 1.3 : .2); p.vx *= f; p.vz *= f; if (p.g < 5) p.vy *= f; p.x += p.vx * dt; p.y += p.vy * dt; p.z += p.vz * dt; boneco.position.set(p.x, p.y, p.z); boneco.rotation.set(p.r + p.t * 5, p.r * 2 + p.t * 3, 0); }
        boneco.scale.setScalar(viva ? p.tam * (1 + p.cresce * p.t) * (1 - (p.t / p.vida) ** 3) : 0); boneco.updateMatrix(); m.setMatrixAt(i, boneco.matrix);
      });
      m.instanceMatrix.needsUpdate = true;
    }
  };
}
const gotas = pool(new T.IcosahedronGeometry(1, 1), 420), papel = pool(new T.PlaneGeometry(1, .6), 260), FESTA = ['#ff3b3b', '#ffc52e', '#22c7b8', '#ff7ab8', '#ffffff', '#3b7bff'];
const espirra = (x, z, n, f, c = '#f2fffd') => { for (let i = 0; i < n; i++) { const a = random() * 6.28, r = random() * f * .5; gotas.solta(x + cos(a) * .6, .3, z + sin(a) * .6, cos(a) * r, entre(.4, 1) * f, sin(a) * r, entre(.6, 1.1), entre(.08, .24), c); } };
