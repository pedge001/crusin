import * as T from "./engine.js?v=rush4.10.0";
const { sin, cos, PI, abs, pow } = Math;
const paint = -1,
  glass = -2,
  brake = -3,
  led = -4,
  chrome = -5,
  head = -6;
const tire = 0x141321,
  trim = 0x211d30,
  black = 0x0d0c18;
const shared = {
  city: { value: 0 },
  environment: { value: null },
  dusk: { value: 0 },
  inside: { value: 0 },
  haze: { value: new T.Color() },
  nearFog: { value: 95 },
  farFog: { value: 392 },
};
export function vehicleLighting(phase, tunnel, fog, photo, city) {
  shared.city.value = city;
  shared.environment.value = photo;
  shared.dusk.value = phase;
  shared.inside.value = Number(tunnel);
  shared.haze.value.copy(fog.color);
  shared.nearFog.value = fog.near;
  shared.farFog.value = fog.far;
}
// One mesh per car. The clear coat uses a stylized sky, horizon and two long
// softbox highlights reflected about the smooth body normals.
function makePlate(variant) {
  const plate = document.createElement("canvas");
  plate.width = 512;
  plate.height = 176;
  const ctx = plate.getContext("2d");
  ctx.fillStyle = "#eceadb";
  ctx.fillRect(0, 0, 512, 176);
  ctx.lineWidth = 5;
  ctx.strokeStyle = "#868985";
  ctx.strokeRect(5, 5, 502, 166);
  ctx.textAlign = "center";
  ctx.font = "italic bold 34px serif";
  ctx.fillStyle = "#ad2526";
  ctx.fillText("Pacific", 256, 40);
  ctx.fillStyle = "#12213c";
  ctx.font = "bold 130px sans-serif";
  ctx.fillText(
    ["RUSH GT", "APEX RS", "TMPST X", "VIVA XR", "V12"][variant],
    256,
    150,
    454,
  );
  for (const x of [82, 430])
    for (const y of [22, 155]) {
      ctx.beginPath();
      ctx.arc(x, y, 6, 0, 2 * PI);
      ctx.fill();
    }
  const map = new T.CanvasTexture(plate);
  map.colorSpace = T.SRGBColorSpace;
  return map;
}
function enamel(c, hero, variant) {
  return new T.ShaderMaterial({
    side: T.DoubleSide,
    defines: hero ? { PLAYER: 1 } : {},
    uniforms: {
      ...shared,
      plateMap: { value: hero ? makePlate(variant) : null },
      scenery: { value: null },
      probeView: { value: new T.Matrix4() },
      live: { value: 0 },
      bodyColor: { value: new T.Color(c) },
      damage: { value: new T.Vector3() },
      stopping: { value: 0 },
      wheel: { value: 0 },
      spring: { value: new T.Vector3() },
      steer: { value: 0 },
    },
    vertexShader: `
 attribute vec4 finish;
 attribute float axle;
 uniform vec3 damage;uniform vec3 spring;uniform float wheel,steer;
 varying vec4 kind;
 varying vec3 N,eye,local;
 void main(){
 vec3 p=position,n=normal;
 if(axle!=0.){
 vec2 hub=vec2(.35,axle);
 mat2 rotation=mat2(cos(wheel),-sin(wheel),sin(wheel),cos(wheel));
 p.yz=rotation*(p.yz-hub)+hub;
 n.yz=rotation*n.yz;
 if(axle<0.){
 vec2 pivot=vec2(sign(p.x)*.96,axle);
 mat2 turn=mat2(cos(steer),sin(steer),-sin(steer),cos(steer));
 p.xz=turn*(p.xz-pivot)+pivot;n.xz=turn*n.xz;
 }
 }else{
 #ifdef PLAYER
 float dent=damage.x*smoothstep(.05,.82,p.x*damage.y)*smoothstep(1.05,2.21,abs(p.z));
 float crease=sin(p.y*31.+p.x*7.)*.023;
 p.x-=damage.y*dent*(.112+crease);
 p.z-=sign(p.z)*dent*(.116+crease);
 p.y+=dent*crease;
 if(p.z>1.82 && p.y<.51)p.y-=dent*(.092+damage.z*.037);
 n.x+=dent*crease*12.;
 #endif
 p.y+=spring.x+p.x*spring.z-p.z*spring.y;
 n.x-=spring.z*n.y;n.z+=spring.y*n.y;
 }
 vec4 world=modelMatrix*vec4(p,1.);
 N=normalize(mat3(modelMatrix)*n);
 eye=cameraPosition-world.xyz;
 kind=finish;local=p;
 gl_Position=projectionMatrix*viewMatrix*world;
 }`,
    fragmentShader: `
 #ifdef PLAYER
 uniform vec3 damage;uniform sampler2D scenery,plateMap;
 uniform mat4 probeView;
 uniform float live;
 #endif
 uniform float city;uniform sampler2D environment;uniform vec3 bodyColor,haze;
 uniform float stopping,dusk,inside,nearFog,farFog;
 varying vec4 kind;
 varying vec3 N,eye,local;
 void main(){
 vec3 v=normalize(eye),n=normalize(N);
 if(dot(v,n)<0.)n=-n;
 vec3 r=reflect(-v,n);
 float edge=pow(max(0.,1.-abs(dot(v,n))),3.);
 float key=dot(n,normalize(vec3(-.65,.84,-.32)));
 float light=.37+.24*n.y+.64*max(0.,key)+.14*smoothstep(-.25,-.18,key);
 vec3 tint=mix(vec3(1.,.96,.86),vec3(.44,.45,.54),dusk)*(1.-inside*.50);
 vec3 sky=mix(vec3(.26,.41,.73),vec3(.32,.14,.37),dusk);
 vec3 warm=vec3(1.,.49,.23);
 vec3 env=mix(vec3(.025,.018,.05),mix(warm,sky,smoothstep(.09,.7,r.y)),smoothstep(-.04,.12,r.y));
 vec2 uv=vec2(.5+atan(r.x,abs(r.z))*.48,.37+asin(clamp(r.y,-1.,1.))*.58);
 vec3 photo=texture2D(environment,uv).rgb;
 env=mix(env,photo*photo,.91);
 // Passing glass towers and tunnel lights roll over curved glass and paint.
 float distanceTravelled=eye.z-cameraPosition.z;
 vec2 cell=vec2(r.x*14.+distanceTravelled*.17,r.y*15.);
 float panels=smoothstep(.22,.75,abs(r.x)+.14*sin(cell.x*.4));
 float windowGlow=step(.31,fract(cell.x))*step(.64,fract(cell.y))*step(.34,sin(floor(cell.y)*24.1+floor(cell.x)*3.93));
 env=mix(env,vec3(.018,.024,.034)+windowGlow*vec3(.68,.36,.17),panels*city);
 float lamp=pow(max(0.,1.-abs(abs(r.x)-.56)),23.)*smoothstep(.4,.86,cos(r.y*27.+distanceTravelled*1.24));
 env=mix(env,vec3(.028,.022,.014)+lamp*vec3(1.,.56,.23),inside);
 #ifdef PLAYER
 // Project the reflected viewing ray into the rear-facing environment camera.
 vec4 ray=probeView*vec4(r,0.);
 vec2 uvR=ray.xy/max(ray.w,.001);
 float weight=live*smoothstep(.05,.44,ray.w)*(1.-smoothstep(.68,1.,max(abs(uvR.x),abs(uvR.y))));
 vec3 surroundings=texture2D(scenery,uvR*.5+.5).rgb;
 env=mix(env,surroundings,weight*.93);
 env=mix(env,vec3(.038,.034,.04)*(1.-.65*dusk),smoothstep(.05,.38,-r.y));
 #endif
 float fresnel=.045+.955*pow(clamp(1.-dot(n,v),0.,1.),5.);
 vec3 H=normalize(v+normalize(vec3(-.48,.71,.47)));
 float ndh=max(0.,dot(n,H));
 float denom=ndh*ndh*(.012-1.)+1.;
 float clearCoat=.012/(3.14159*denom*denom)*fresnel;

 float strip=pow(max(0.,1.-abs(r.y-.32+.15*r.x)),38.);
 float glint=pow(max(dot(r,normalize(vec3(-.52,.76,.45))),0.),75.);
 vec3 shine=env*(.14+.65*edge)+vec3(.98,.73,.49)*(clearCoat+.64*glint+.09*strip)*(1.-inside)*(1.-dusk*.75);
 float k=floor(kind.a+.5);
 vec3 rgb=kind.rgb*max(.18,light)*tint;
 if(k==1.){
 float crease=smoothstep(.55,.69,local.y)-smoothstep(.7,.76,local.y);
 float occ=smoothstep(.04,.97,local.y);
 float flake=fract(sin(dot(floor(local.xy*570.),vec2(12.9898,78.233)))*43758.54);
 float rolloff=.57+.43*smoothstep(.38,.84,local.y);
 rgb=bodyColor*(light*light*tint*.83+.009+.058*crease)*(.43+.57*occ)*rolloff+shine*(.84+.77*edge);
 rgb+=vec3(.11,.062,.036)*pow(flake,6.)*max(0.,key)*occ;
 rgb+=bodyColor*env*env*.65;
 rgb*=1.-.38*exp(-abs(local.y-.9)*38.)*smoothstep(1.9,2.24,local.z);
 }
 if(k==2.){
 float height=smoothstep(.96,1.46,local.y);
 float streak=local.x+.92*local.y+.13*r.x;
 float flash=smoothstep(.51,.52,streak)*(1.-smoothstep(.53,.54,streak))+.58*smoothstep(.56,.57,streak)*(1.-smoothstep(.76,.77,streak));
 rgb=mix(vec3(.004,.005,.009),vec3(.014,.017,.022),height)+env*(.21+fresnel*.55)+shine*.3+flash*vec3(.011,.014,.019);
 rgb*=1.-.22*step(.9,fract(local.y*26.))*smoothstep(1.,1.22,local.z);
 rgb*=1.-.46*inside;
 }
 if(k==3.)rgb=mix(vec3(.63,.003,.009),vec3(1.,.095,.022),stopping);
 if(k==4.)rgb=vec3(1.,.07+.43*stopping,.014+.19*stopping);
 if(k==5.)rgb=vec3(.18,.16,.21)+env*.75+shine;
 if(k==6.)rgb=vec3(1.,.9,.64);
 #ifdef PLAYER
 float heightAO=smoothstep(.13,.94,local.y);
 float highlight=pow(max(0.,1.-abs(r.y-.44+.11*r.x)),65.);
 if(k==1.){
   float metallic=.31+.69*max(0.,key);
   float fold=smoothstep(.33,.75,local.y)-smoothstep(.76,.91,local.y);
   float flank=smoothstep(.66,.98,abs(local.x));
   vec3 base=bodyColor*(.103+.98*metallic*metallic+.072*n.y)*tint;
   base*=.52+.48*heightAO;
   base*=1.-flank*.23*fold;
   vec3 spec=env*(.062+.64*edge+.13*heightAO)+env*bodyColor*.44;
   spec+=vec3(1.,.89,.74)*(.68*clearCoat+.96*glint+.16*highlight+.072*strip)*(1.-dusk*.83)*(1.-inside*.76);
   rgb=base+spec+bodyColor*pow(max(key,0.),3.)*.27;
   rgb*=1.-.25*exp(-abs(local.y-.914)*52.)*smoothstep(1.91,2.2,local.z);
   float grain=fract(sin(dot(floor(local.xy*860.+local.z*270.),vec2(37.1,76.31)))*14982.);
   rgb+=.046*grain*max(key,0.)*heightAO;
   rgb=rgb/(1.+.34*rgb);
   rgb*=1.-.40*smoothstep(.87,.99,abs(local.x))*(1.-smoothstep(.15,.72,local.y));
   rgb*=1.-.46*exp(-abs(local.y-.814)*21.)*smoothstep(1.93,2.22,local.z)*smoothstep(.29,.41,abs(local.x));
 }
 if(k==2.){
   float rear=smoothstep(.6,1.23,local.z);
   float seal=1.-.73*smoothstep(.56,.82,abs(local.x));
   vec3 cabin=vec3(.006,.01,.016)*(.6+heightAO);
   rgb=(cabin+env*(.17+.5*edge)+vec3(.01,.017,.025)*heightAO)*seal;
   rgb*=1.-.28*rear*smoothstep(.85,.98,fract(local.y*24.));
 }
 if(k==3.||k==4.){
   float lens=.81+.19*step(.35,fract(local.x*82.));
   rgb=k==4.?vec3(1.,.035,.009)*(1.+stopping*2.):vec3(.39,.001,.003)*lens*(.72+stopping*1.9);
   rgb+=env*.085;
 }
 if(k==5.) rgb=.05+env*.62+shine*.73;
 if(k==7.){
   vec2 st=vec2(local.x/.434+.5,(local.y-.683)/.149+.5);
   rgb=texture2D(plateMap,st).rgb*(.49+.26*st.y-.2*dusk);
 }
 if(k==8.){
   vec2 weave=local.xy*138.;
   float fiber=sin((weave.x+weave.y)*3.14)*sin((weave.x-weave.y)*1.57);
   rgb=vec3(.009,.011,.014)*(.93+.27*fiber)+env*.033+shine*.06;
 }
 if(damage.x>.015){
   float side=smoothstep(.02,.76,local.x*damage.y);
   if(k==1.){
    float score=abs(fract(local.y*23.+.87*local.x+sin(local.z*7.)*.39)-.5);
    float scuff=(1.-smoothstep(.015,.085,score))*side*smoothstep(.3,.6,local.y)*(1.-smoothstep(.69,.91,local.y));
    rgb=mix(rgb,vec3(.49,.47,.42),scuff*damage.x);
   }
   if(k==2.&&damage.x>.35){
    vec2 d=local.xy-vec2(.36*damage.y,1.14);
    float ray=abs(sin(atan(d.y,d.x)*6.+sin(length(d)*77.)*.16))*length(d);
    float web=abs(fract(length(d)*26.+cos(d.x*71.)*.19)-.5);
    float crack=max(1.-smoothstep(.001,.012,ray),.55*(1.-smoothstep(.02,.067,web)));
    rgb+=vec3(.61,.73,.81)*crack*damage.x*(1.-smoothstep(.04,.29,length(d)));
   }
 }
 #endif
 gl_FragColor=vec4(mix(rgb,haze,smoothstep(nearFog,farFog,length(eye))),1.);
 #include <colorspace_fragment>
 }`,
  });
}
const models = new Map();
function build(type, variant, low) {
  const hero = type === "hero",
    racer = type === "rival",
    truck = type === "truck" || type === "bus",
    van = type === "van",
    cargo = truck || van;
  const coupe = (hero || racer) && variant === 1,
    wagon =
      (type === "road" && variant === 1) || ((hero || racer) && variant === 2);
  const hatch = hero && variant === 3,
    supercar = hero && variant === 4;
  const positions = [],
    normals = [],
    indices = [],
    surfaces = [],
    axles = [];
  let axle = 0;
  function add(geo, material) {
    const offset = positions.length / 3;
    const p = geo.attributes.position,
      n = geo.attributes.normal;
    const color = new T.Color(material < 0 ? 0 : material);
    for (let i = 0; i < p.count; i++) {
      positions.push(p.getX(i), p.getY(i), p.getZ(i));
      normals.push(n.getX(i), n.getY(i), n.getZ(i));
      surfaces.push(color.r, color.g, color.b, material < 0 ? -material : 0);
      axles.push(axle);
    }
    if (geo.index) for (let i of geo.index.array) indices.push(i + offset);
    else for (let i = 0; i < p.count; i++) indices.push(offset + i);
  }
  function block(m, x, y, z, w, h, l, angle = 0) {
    add(new T.BoxGeometry(w, h, l).rotateZ(angle).translate(x, y, z), m);
  }
  function disc(m, x, y, z, r, depth, side = false) {
    const disk = new T.CylinderGeometry(r, r, depth, low ? 10 : hero ? 28 : 16);
    if (side) disk.rotateZ(PI / 2);
    else disk.rotateX(PI / 2);
    add(disk.translate(x, y, z), m);
  }
  function line(m, r, points) {
    const path = new T.CatmullRomCurve3(points.map((p) => new T.Vector3(...p)));
    add(
      new T.TubeGeometry(
        path,
        Math.max(2, (points.length - 1) * (hero ? 4 : 2)),
        r,
        hero ? 7 : 5,
        false,
      ),
      m,
    );
  }
  // Each layer gives height, half-width, nose, tail and corner exponent.
  function loft(m, rows) {
    const verts = [],
      idx = [],
      count = low ? 16 : hero ? 84 : 36;
    for (const [h, w, a, b, e = 0.46] of rows) {
      const curve = (u) => Math.sign(u) * pow(abs(u) < 1e-7 ? 0 : abs(u), e);
      for (let j = 0; j < count; j++) {
        const angle = (j * 2 * PI) / count;
        verts.push(
          w * curve(sin(angle)),
          h,
          (a + b + (b - a) * curve(cos(angle))) / 2,
        );
      }
    }
    for (let i = 0; i < rows.length - 1; i++)
      for (let j = 0; j < count; j++) {
        const a = i * count + j,
          b = i * count + ((j + 1) % count);
        idx.push(a, b, a + count, b, b + count, a + count);
      }
    const g = new T.BufferGeometry();
    g.setAttribute("position", new T.Float32BufferAttribute(verts, 3));
    g.setIndex(idx);
    g.computeVertexNormals();
    add(g, m);
  }
  const back = truck ? 2.84 : van ? 2.47 : 2.29;
  const rearAxle = truck ? 1.84 : 1.44;
  loft(trim, [
    [0.14, 0.01, 0, 0.01],
    [0.145, 0.83, -2.05, back - 0.13],
    [0.19, 0.94, -2.22, back],
    [0.28, 0.96, -2.22, back - 0.01],
  ]);
  loft(paint, [
    [0.19, 0.9, -2.19, back - 0.08],
    [0.25, 0.964, -2.25, back - 0.025],
    [0.39, 0.975, -2.28, back + 0.01],
    [0.468, 0.969, -2.27, back + 0.006],
    [0.51, 0.958, -2.25, back - 0.005],
    [0.566, 0.96, -2.24, back - 0.021],
    [0.69, 0.987, -2.23, back - 0.032],
    [0.8, 0.99, -2.16, back - 0.016],
    [0.88, 0.963, -1.94, back - 0.02],
    [0.975, 0.876, -1.46, back - 0.07],
    [1.005, 0.79, -1.22, back - 0.15],
    [1.015, 0.56, -0.87, back - 0.43],
    [1.022, 0.01, 0.1, 0.11],
  ]);
  const roof = hatch
    ? 1.49
    : supercar
      ? 1.29
      : coupe
        ? 1.315
        : wagon
          ? 1.59
          : cargo
            ? 2.03
            : 1.447;
  const tail = hatch
    ? 2.16
    : supercar
      ? 1.32
      : wagon || van
        ? back - 0.055
        : truck
          ? 0.02
          : 1.715;
  const top = hatch
    ? 1.73
    : supercar
      ? 0.39
      : truck
        ? -0.04
        : wagon || van
          ? tail - 0.19
          : coupe
            ? 0.49
            : 0.73;
  const nose = supercar ? -1.49 : cargo ? -1.73 : -1.22,
    wind = supercar ? -0.64 : cargo ? -1.31 : -0.46;
  loft(glass, [
    [0.915, 0.893, nose - 0.09, tail + 0.03, 0.53],
    [1, 0.879, nose, tail, 0.53],
    [
      (roof + 1) * 0.5,
      0.793,
      (nose + wind) * 0.5 - 0.04,
      (tail + top) * 0.5 + 0.08,
      0.54,
    ],
    [roof - 0.045, 0.701, wind, top, 0.61],
    [roof, 0.652, wind + 0.07, top - 0.04, 0.61],
  ]);
  loft(hatch ? -8 : paint, [
    [roof - 0.054, 0.71, wind - 0.02, top + 0.02, 0.6],
    [roof - 0.009, 0.695, wind + 0.029, top - 0.025, 0.6],
    [roof + 0.028, 0.585, wind + 0.155, top - 0.15, 0.66],
    [roof + 0.049, 0.28, wind + 0.26, top - 0.3, 0.8],
    [roof + 0.05, 0.008, 0.03, 0.04],
  ]);
  if (van) {
    loft(paint, [
      [0.45, 0.944, -0.67, 2.47, 0.33],
      [1.1, 0.953, -0.64, 2.47, 0.33],
      [1.89, 0.91, -0.57, 2.42, 0.33],
      [2.05, 0.851, -0.61, 2.35, 0.36],
      [2.09, 0.003, 0.51, 0.52],
    ]);
    block(glass, 0, 1.47, 2.436, 1.42, 0.53, 0.073);
    block(trim, 0, 1.26, 2.48, 0.035, 1.31, 0.042);
  }
  if (type === "taxi") {
    block(black, 0, 1.486, -0.12, 0.53, 0.08, 0.3);
    block(head, 0, 1.587, -0.12, 0.44, 0.144, 0.24);
  }
  if (type === "bus") {
    block(paint, 0, 1.65, 0.26, 2.12, 2.48, 5.36);
    block(glass, 0, 2.18, 0.26, 2.14, 1.04, 5.39);
    block(head, 0, 2.55, 2.97, 0.95, 0.12, 0.055);
    block(chrome, 0, 1.33, 2.97, 2.06, 0.065, 0.05);
    for (let f of [-1, 1]) block(led, f * 0.92, 1.2, 2.98, 0.078, 0.8, 0.04);
  } else if (truck) {
    loft(0xe6e0db, [
      [0.67, 0.98, -0.01, 2.92, 0.22],
      [0.76, 1.08, -0.01, 2.96, 0.22],
      [2.84, 1.08, -0.01, 2.96, 0.22],
      [2.93, 1.035, 0.01, 2.92, 0.24],
      [2.96, 0.005, 1, 1.01],
    ]);
    block(trim, 0, 1.77, 2.966, 0.036, 2.13, 0.03);
    block(paint, 0, 2.48, 2.972, 1.895, 0.23, 0.04);
    for (let i = 0; i < 4; i++)
      block(0x928d98, 0, 1 + i * 0.34, 2.975, 2, 0.027, 0.01);
  }
  if (wagon) {
    block(trim, 0, 1.01, tail + 0.049, 1.48, 0.045, 0.065);
  }
  if (!cargo && !wagon && !hatch) {
    loft(trim, [
      [0.982, 0.786, 1.98, 2.175],
      [1.007, 0.818, 2.086, 2.229],
      [1.023, 0.799, 2.111, 2.229],
      [1.024, 0.01, 2.14, 2.15],
    ]);
  }
  if (hero && wagon) {
    for (const f of [-1, 1])
      block(trim, f * 0.57, roof + 0.028, 0.54, 0.065, 0.067, 2.16);
    block(trim, 0, roof, 2.04, 1.64, 0.066, 0.32);
  }
  if (racer || (hero && coupe)) {
    block(hero ? -8 : trim, 0, 1.212, 2.06, 1.97, 0.058, 0.235);
    for (let f of [-1, 1])
      block(trim, f * 0.55, 1.105, 2.03, 0.042, 0.22, 0.11);
    if (racer)
      for (let f of [-1, 1])
        block(
          0xffcb35,
          f * 0.085,
          roof + 0.44,
          0,
          0.241,
          0.065,
          0.08,
          0.51 * f,
        );
  }
  if (type === "patrol") {
    block(trim, 0, 1.53, 0, 1.2, 0.09, 0.35);
    block(brake, 0.31, 1.6, 0, 0.56, 0.12, 0.31);
    block(0x3188ff, -0.31, 1.6, 0, 0.56, 0.12, 0.31);
  }
  for (let f of [-1, 1]) {
    const side = (m, r, points) =>
      line(
        m,
        r,
        points.map(([x, y, z]) => [f * x, y, z]),
      );
    if (!low) {
      side(paint, 0.048, [
        [0.769, 0.977, nose + 0.29],
        [0.68, (1 + roof) * 0.5, (nose + wind) * 0.5 + 0.21],
        [0.556, roof - 0.028, wind + 0.143],
      ]);
      if (!cargo)
        side(paint, 0.073, [
          [0.753, 0.982, tail - 0.253],
          [0.687, (1 + roof) * 0.5, (tail + top) * 0.5 - 0.163],
          [0.548, roof - 0.039, top - 0.119],
        ]);
      if (!cargo)
        side(paint, 0.032, [
          [0.548, roof - 0.04, top - 0.119],
          [0.681, roof - 0.032, (top + wind) * 0.5],
          [0.556, roof - 0.029, wind + 0.143],
        ]);
      if (!cargo)
        side(trim, 0.046, [
          [0.887, 0.969, 0.146],
          [0.776, (1 + roof) * 0.5, 0.14],
          [0.692, roof - 0.025, 0.119],
        ]);
      if (!truck)
        side(trim, 0.019, [
          [0.838, 0.984, nose + 0.31],
          [0.888, 0.97, 0],
          [0.83, 0.994, tail - 0.32],
        ]);
      side(trim, 0.026, [
        [0.88, 1.02, nose + 0.42],
        [1.03, 1.065, nose + 0.44],
      ]);
      add(
        new T.SphereGeometry(1, 10, 7)
          .scale(0.145, 0.064, 0.092)
          .translate(f * 1.043, 1.09, nose + 0.43),
        paint,
      );
      add(
        new T.SphereGeometry(1, 10, 6)
          .scale(0.11, 0.044, 0.024)
          .translate(f * 1.048, 1.083, nose + 0.51),
        glass,
      );
      side(trim, 0.023, [
        [0.975, 0.244, -1.11],
        [0.991, 0.207, 0],
        [0.98, 0.246, 1.08],
      ]);
      for (let z of truck || supercar ? [-0.42] : [0.01, 1.022])
        block(chrome, f * 0.976, 0.82, z, 0.035, 0.025, 0.149);
    }
    for (let z of [-1.425, rearAxle]) {
      axle = z;
      disc(black, f * 0.98, 0.35, z, 0.378, 0.055, true);
      disc(tire, f * 0.933, 0.35, z, 0.35, 0.205, true);
      disc(0x474353, f * 1.04, 0.35, z, 0.259, 0.018, true);
      if (low) {
        axle = 0;
        continue;
      }
      disc(black, f * 1.052, 0.35, z, 0.228, 0.014, true);
      axle = 0;
      const arc = [];
      for (let i = 0; i <= 12; i++)
        arc.push([
          0.997,
          0.35 + 0.391 * sin((i * PI) / 12),
          z + 0.391 * cos((i * PI) / 12),
        ]);
      if (hero)
        side(
          trim,
          0.061,
          arc.map(([x, y, z]) => [x - 0.045, y - 0.019, z]),
        );
      side(paint, hero ? 0.041 : 0.029, arc);
      axle = z;
      if (hero) {
        disc(0x626167, f * 1.061, 0.35, z, 0.179, 0.006, true);
        disc(trim, f * 1.065, 0.35, z, 0.104, 0.004, true);
        for (let j = 0; j < 18; j++) {
          const a = (j * PI) / 9;
          disc(
            black,
            f * 1.065,
            0.35 + 0.146 * sin(a),
            z + 0.146 * cos(a),
            0.008,
            0.004,
            true,
          );
        }
        axle = 0;
        block(0xcf2010, f * 1.067, 0.35, z + 0.148, 0.012, 0.145, 0.056);
        axle = z;
        for (const radius of [0.216, 0.239])
          add(
            new T.TorusGeometry(radius, 0.009, 5, 40)
              .rotateY(PI / 2)
              .translate(f * 1.075, 0.35, z),
            chrome,
          );
        for (let i = 0; i < 5; i++) {
          const a = i * PI * 0.4;
          for (const j of [-1, 1]) {
            add(
              new T.BoxGeometry(0.024, 0.185, 0.019)
                .rotateX(0.21 * j)
                .translate(0, 0.141, j * 0.018)
                .rotateX(a)
                .translate(f * 1.082, 0.35, z),
              chrome,
            );
          }
          disc(
            chrome,
            f * 1.099,
            0.35 + 0.048 * sin(a),
            z + 0.048 * cos(a),
            0.009,
            0.01,
            true,
          );
        }
      } else
        for (let i = 0; i < 5; i++) {
          const a = i * PI * 0.4;
          add(
            new T.BoxGeometry(0.018, 0.215, 0.044)
              .translate(0, 0.139, 0)
              .rotateX(a)
              .translate(f * 1.067, 0.35, z),
            chrome,
          );
        }
      disc(trim, f * 1.08, 0.35, z, 0.071, 0.028, true);
      axle = 0;
    }
    if (cargo) {
      block(trim, 0.778 * f, 0.651, back + 0.019, 0.218, 0.36, 0.181);
      block(brake, 0.778 * f, 0.685, back + 0.115, 0.175, 0.224, 0.044);
      block(head, 0.778 * f, 0.557, back + 0.115, 0.17, 0.035, 0.04);
    } else if (!supercar && !hatch) {
      // Swept twin boomerang lenses with dark housings and thin hot cores.
      // The glowing blades sit just above the sculpted tail, wrapping
      // around the shoulders at the same radius as the trunk skin.
      const sweep = [
        [0.347, 0.814, 2.27],
        [0.51, 0.846, 2.258],
        [0.683, 0.871, 2.182],
        [0.817, 0.876, 2.017],
        [0.9, 0.837, 1.766],
        [0.933, 0.802, 1.59],
      ];
      function offset(path, t) {
        return path.map(([x, y, z], i) => [
          x + t * Math.min(i * 0.24, 1),
          y,
          z + t * Math.min(1, (path.length - i) * 0.32),
        ]);
      }
      side(black, 0.056, sweep);
      side(brake, hero ? 0.032 : 0.041, offset(sweep, 0.04));
      side(
        led,
        0.015,
        offset(sweep, 0.076).map(([x, y, z]) => [x, y + 0.012, z]),
      );
      if (!low) {
        const under = [
          [0.377, 0.782, 2.299],
          [0.512, 0.749, 2.281],
          [0.687, 0.754, 2.2],
          [0.811, 0.793, 2.068],
          [0.905, 0.845, 1.821],
        ];
        side(brake, hero ? 0.016 : 0.022, under);
        side(led, 0.01, offset(under, 0.02));
        side(brake, 0.015, [
          [0.598, 0.43, 2.251],
          [0.721, 0.438, 2.19],
          [0.807, 0.471, 2.08],
        ]);
        side(0x4f1725, 0.005, [
          [0.364, 0.774, 2.288],
          [0.334, 0.627, 2.277],
          [0.262, 0.541, 2.279],
          [0, 0.538, 2.291],
        ]);
      }
    }
    side(black, hero ? 0.065 : 0.074, [
      [0.38, 0.676, -2.218],
      [0.649, 0.714, -2.118],
      [0.876, 0.75, -1.847],
    ]);
    side(
      head,
      hero ? 0.011 : 0.031,
      hero
        ? [
            [0.375, 0.686, -2.28],
            [0.49, 0.714, -2.248],
            [0.665, 0.756, -2.167],
            [0.831, 0.782, -1.965],
            [0.91, 0.753, -1.882],
          ]
        : [
            [0.38, 0.677, -2.272],
            [0.681, 0.723, -2.181],
            [0.922, 0.76, -1.9],
          ],
    );
    if (!low) {
      for (let x of supercar
        ? [0.1]
        : hatch
          ? [0.65]
          : hero || racer
            ? [0.557, 0.746]
            : [0.655]) {
        disc(chrome, f * x, 0.288, back + 0.013, 0.069, 0.09);
        disc(black, f * x, 0.288, back + 0.06, 0.054, 0.013);
      }
    }
  }
  if (!cargo) {
    loft(hero ? -8 : trim, [
      [0.145, 0.781, 1.55, 2.31],
      [0.256, 0.835, 1.49, 2.336],
      [0.36, 0.73, 1.52, 2.324],
      [0.413, 0.54, 1.57, 2.313],
      [0.415, 0.01, 2.15, 2.16],
    ]);
    if (!low) {
      for (let i = -2; i <= 2; i++)
        block(black, i * 0.15, 0.233, 2.333, 0.018, 0.123, 0.065);
      if (!supercar && !hatch) {
        disc(chrome, 0, 0.87, 2.285, 0.059, 0.048);
        disc(0x1c2441, 0, 0.87, 2.312, 0.044, 0.011);
      }
      block(black, 0, 0.681, 2.298, 0.49, 0.175, 0.034);
      if (!hero) block(0xffe5b2, 0, 0.683, 2.321, 0.434, 0.13, 0.019);
      loft(black, [
        [0.317, 0.692, -2.247, -1.816, 0.69],
        [0.36, 0.756, -2.288, -1.82, 0.7],
        [0.477, 0.693, -2.28, -1.81, 0.68],
        [0.5, 0.63, -2.274, -1.85, 0.69],
      ]);
      if (!supercar && !hatch) {
        loft(trim, [
          [0.304, 0.016, -2.294, -2.23],
          [0.648, 0.164, -2.282, -2.16],
          [0.722, 0.153, -2.251, -2.16],
        ]);
        for (let f of [-1, 1])
          line(chrome, 0.017, [
            [0, 0.31, -2.312],
            [f * 0.165, 0.654, -2.304],
            [f * 0.153, 0.722, -2.273],
            [0, 0.738, -2.258],
          ]);
      }
    }
  }
  if (hatch || supercar) {
    block(-7, 0, 0.683, 2.328, 0.434, 0.149, 0.01);
    for (const f of [-1, 1]) {
      line(-8, 0.048, [
        [f * 0.98, 0.205, -1.04],
        [f * 1.003, 0.176, 0.16],
        [f * 0.995, 0.24, 1.18],
      ]);
      line(head, 0.019, [
        [f * 0.58, 0.734, -2.224],
        [f * 0.777, 0.774, -2.087],
        [f * 0.887, 0.785, -1.843],
      ]);
      for (let j = 0; j < 3; j++)
        block(trim, f * 0.23, 0.355 + j * 0.05, -2.283, 0.45, 0.012, 0.021);
    }
  }
  if (hatch) {
    // Raised roof wing and a continuous light strip across the tailgate.
    block(-8, 0, roof, 1.807, 1.53, 0.068, 0.434);
    block(led, 0, roof - 0.03, 2.028, 0.55, 0.024, 0.017);
    block(trim, 0, 0.864, 2.274, 1.23, 0.11, 0.052);
    block(led, 0, 0.866, 2.308, 1.26, 0.016, 0.009);
    for (const f of [-1, 1]) {
      block(paint, f * 0.697, roof - 0.032, 1.768, 0.065, 0.112, 0.426);
      const lens = [
        [0.49, 0.866, 2.28],
        [0.67, 0.86, 2.243],
        [0.83, 0.836, 2.069],
        [0.963, 0.792, 1.73],
      ];
      for (const [mat, r, offset] of [
        [black, 0.08, 0],
        [brake, 0.05, 0.04],
        [led, 0.016, 0.084],
      ]) {
        line(
          mat,
          r,
          lens.map(([x, y, z], i) => [
            f * (x + (offset * i) / 3),
            y,
            z + offset * (1 - i / 3),
          ]),
        );
      }
      line(led, 0.013, [
        [f * 0.51, 0.798, 2.336],
        [f * 0.71, 0.785, 2.256],
        [f * 0.87, 0.783, 2.09],
      ]);
      line(trim, 0.009, [
        [f * 0.49, 0.797, 2.317],
        [f * 0.39, 0.57, 2.283],
        [0, 0.548, 2.285],
      ]);
    }
  }
  if (supercar) {
    // Mid-engine deck with transverse louvers, scalloped intakes and quad lamps.
    for (let i = 0; i < 7; i++)
      block(
        -8,
        0,
        1.041 - i * 0.005,
        1.29 + i * 0.119,
        1.06 + i * 0.034,
        0.042,
        0.079,
      );
    block(brake, 0, 1.034, 2.232, 0.68, 0.023, 0.023);
    for (const f of [-1, 1]) {
      line(paint, 0.072, [
        [f * 0.572, 1.227, 0.331],
        [f * 0.646, 1.101, 0.981],
        [f * 0.74, 1.014, 1.61],
        [f * 0.8, 0.969, 1.986],
      ]);
      add(
        new T.SphereGeometry(1, 22, 14)
          .scale(0.064, 0.166, 0.485)
          .rotateX(-0.33)
          .translate(f * 0.965, 0.566, 0.628),
        -8,
      );
      line(paint, 0.032, [
        [f * 0.988, 0.302, -0.73],
        [f * 1.02, 0.384, 0.285],
        [f * 1.01, 0.706, 1.026],
      ]);
      for (const x of [0.395, 0.663]) {
        const z = x < 0.5 ? 2.301 : 2.243;
        disc(black, f * x, 0.815, z - 0.075, 0.146, 0.174);
        disc(brake, f * x, 0.815, z + 0.014, 0.114, 0.022);
        add(
          new T.TorusGeometry(0.088, 0.019, 8, 40).translate(
            f * x,
            0.815,
            z + 0.032,
          ),
          led,
        );
        disc(trim, f * x, 0.815, z + 0.029, 0.06, 0.017);
      }
      for (let i = 0; i < 4; i++)
        block(-8, f * (0.36 + i * 0.103), 0.219, 2.317, 0.026, 0.176, 0.174);
      line(black, 0.03, [
        [0, 0.48, 2.296],
        [f * 0.47, 0.47, 2.269],
        [f * 0.804, 0.522, 2.069],
      ]);
    }
  }
  if (hero && !supercar && !hatch) {
    // Rolled trunk lip, inset diffuser and twin shoulder creases.
    if (!wagon)
      line(trim, 0.018, [
        [-0.83, 0.98, 1.95],
        [-0.64, 1.007, 2.135],
        [0, 1.021, 2.22],
        [0.64, 1.007, 2.135],
        [0.83, 0.98, 1.95],
      ]);
    for (const f of [-1, 1]) {
      line(paint, 0.014, [
        [f * 0.91, 0.46, 1.892],
        [f * 0.81, 0.42, 2.107],
        [f * 0.56, 0.389, 2.253],
        [f * 0.28, 0.385, 2.31],
      ]);
      line(trim, 0.014, [
        [f * 0.85, 0.477, 2.04],
        [f * 0.728, 0.405, 2.194],
        [f * 0.45, 0.371, 2.297],
      ]);
      line(black, 0.01, [
        [f * 0.82, 0.964, 1.43],
        [f * 0.68, 1.21, 1.213],
        [f * 0.555, 1.411, 0.643],
      ]);
      for (let i = 0; i < 6; i++)
        block(
          trim,
          f * (0.51 + i * 0.05),
          0.796 + i * 0.008,
          2.29 - i * 0.034,
          0.014,
          0.032,
          0.016,
        );
      for (let i = 0; i < 4; i++)
        block(
          black,
          f * (0.29 + i * 0.067),
          0.315,
          2.312 - i * 0.006,
          0.028,
          0.104,
          0.025,
        );
    }
    // Side panel seams and fender vents.
    for (let f of [-1, 1]) {
      line(0x23181b, 0.005, [
        [0.886 * f, 0.966, 0.175],
        [0.985 * f, 0.789, 0.176],
        [0.978 * f, 0.479, 0.15],
        [0.965 * f, 0.284, 0.093],
      ]);
      for (let j = 0; j < 3; j++)
        block(
          trim,
          0.981 * f,
          0.68 - j * 0.046,
          -0.948 + j * 0.019,
          0.021,
          0.021,
          0.155,
        );
    }
    // Sculpted bumper and recessed exhaust surround meet the outer arches.
    loft(paint, [
      [0.235, 0.88, 1.82, 2.21, 0.34],
      [0.31, 0.971, 1.78, 2.249, 0.36],
      [0.42, 0.985, 1.76, 2.284, 0.4],
      [0.475, 0.966, 1.75, 2.287, 0.43],
      [0.51, 0.9, 1.79, 2.26, 0.46],
    ]);
    loft(-8, [
      [0.15, 0.83, 1.68, 2.26, 0.3],
      [0.19, 0.892, 1.66, 2.287, 0.32],
      [0.315, 0.889, 1.73, 2.289, 0.35],
      [0.377, 0.847, 1.78, 2.281, 0.39],
      [0.39, 0.78, 1.82, 2.258, 0.45],
    ]);
    for (const f of [-1, 1]) {
      add(
        new T.SphereGeometry(1, 28, 12)
          .scale(0.204, 0.104, 0.086)
          .translate(f * 0.645, 0.286, 2.256),
        black,
      );
      // Flared rear haunches, with a narrow shut line at the edge of the hatch.
      line(trim, 0.009, [
        [f * 0.955, 0.468, 1.91],
        [f * 0.88, 0.467, 2.118],
        [f * 0.76, 0.462, 2.205],
      ]);
      line(black, 0.006, [
        [f * 0.77, 0.926, 2.053],
        [f * 0.63, 0.96, 2.176],
        [0, 0.96, 2.259],
      ]);
      line(trim, 0.012, [
        [f * 0.8, 0.994, tail - 0.285],
        [f * 0.692, (roof + 1) * 0.5, (tail + top) * 0.5 - 0.175],
        [f * 0.557, roof - 0.037, top - 0.145],
      ]);
      // Headlamp projectors and slatted front brake ducts.
      for (const x of [0.46, 0.57]) {
        const z = -2.29 + (x - 0.46) * 0.31;
        disc(trim, f * x, 0.68, z, 0.052, 0.018);
        disc(chrome, f * x, 0.68, z - 0.014, 0.041, 0.012);
        disc(head, f * x, 0.68, z - 0.021, 0.029, 0.008);
      }
      for (let k = 0; k < 4; k++)
        block(
          0x383741,
          f * 0.461,
          0.343 + 0.039 * k,
          -2.288,
          0.397,
          0.012,
          0.016,
        );
      line(paint, 0.012, [
        [f * 0.35, 0.843, -2.031],
        [f * 0.42, 0.947, -1.55],
        [f * 0.59, 0.989, -1.125],
      ]);
      line(trim, 0.007, [
        [f * 0.36, 0.837, -2.041],
        [f * 0.567, 0.842, -1.976],
        [f * 0.81, 0.824, -1.765],
      ]);
    }
    // A short swept aerial along the rear edge of the roof.
    loft(paint, [
      [roof + 0.035, 0.041, top - 0.59, top - 0.338],
      [roof + 0.066, 0.03, top - 0.491, top - 0.361],
      [roof + 0.121, 0.004, top - 0.39, top - 0.368],
    ]);
    block(-7, 0, 0.683, 2.328, 0.434, 0.149, 0.01);
    // Centre stop strip, carbon aero elements and polished rolled exhaust tips.
    const stopY = roof - 0.084,
      stopZ = top + 0.161;
    block(black, 0, stopY, stopZ, 0.49, 0.032, 0.036);
    block(led, 0, stopY, stopZ + 0.022, 0.46, 0.012, 0.014);
    for (const f of [-1, 1]) {
      if (wagon && f === 1)
        line(trim, 0.01, [
          [0, 1.052, tail + 0.065],
          [0.21, 1.097, tail + 0.052],
          [0.468, 1.13, tail + 0.016],
        ]);
      if (coupe) block(-8, f * 0.98, 1.21, 2.06, 0.025, 0.146, 0.32);
      for (const x of [0.557, 0.746]) {
        add(
          new T.TorusGeometry(0.064, 0.009, 6, 32).translate(
            f * x,
            0.288,
            2.36,
          ),
          chrome,
        );
        disc(black, f * x, 0.288, 2.355, 0.055, 0.008);
      }
      for (let i = 0; i < 3; i++) {
        const fin = new T.BoxGeometry(0.018, 0.13, 0.31)
          .rotateX(-0.19)
          .translate(f * (0.1 + 0.153 * i), 0.19, 2.21);
        add(fin, -8);
      }
      for (let i = 0; i < 5; i++) {
        const u = 0.409 + i * 0.055;
        block(
          led,
          f * u,
          0.801 + i * 0.009,
          2.321 - i * i * 0.0058,
          0.026,
          0.011,
          0.017,
        );
      }
      line(trim, 0.007, [
        [f * 0.36, 0.816, 2.296],
        [f * 0.31, 0.763, 2.293],
        [f * 0.284, 0.556, 2.293],
        [0, 0.532, 2.305],
      ]);
      line(chrome, 0.005, [
        [f * 0.32, 0.521, 2.31],
        [f * 0.48, 0.522, 2.299],
        [f * 0.64, 0.545, 2.237],
      ]);
    }
  }
  // Take length out between the axles, keeping the rotating tires round.
  if (hatch) {
    const shorten = (z) => z - Math.max(-1, Math.min(1, z)) * 0.25;
    for (let i = 0; i < axles.length; i++) {
      positions[3 * i + 2] = shorten(positions[3 * i + 2]);
      axles[i] = shorten(axles[i]);
    }
  }
  if (supercar) {
    // Lower the beltline and greenhouse without lowering the hubs.
    for (let i = 1; i < positions.length; i += 3)
      if (positions[i] > 0.8) positions[i] = 0.8 + (positions[i] - 0.8) * 0.79;
  }
  const geometry = new T.BufferGeometry();
  for (let [name, values, size] of [
    ["position", positions, 3],
    ["normal", normals, 3],
    ["finish", surfaces, 4],
    ["axle", axles, 1],
  ])
    geometry.setAttribute(name, new T.Float32BufferAttribute(values, size));
  geometry.setIndex(indices);
  return geometry;
}
const shadowCanvas = document.createElement("canvas");
shadowCanvas.width = shadowCanvas.height = 128;
const ctx = shadowCanvas.getContext("2d");
ctx.shadowBlur = 9;
ctx.shadowColor = "#040305";
ctx.fillStyle = "#040305";
ctx.beginPath();
if (ctx.roundRect) ctx.roundRect(17, 17, 94, 94, 17);
else ctx.rect(17, 17, 94, 94);
ctx.fill();
const soft = new T.MeshBasicMaterial({
  map: new T.CanvasTexture(shadowCanvas),
  transparent: true,
  opacity: 0.83,
  depthWrite: false,
});
const footprint = new T.PlaneGeometry(3.19, 6.5).rotateX(-PI / 2);
export function vehicle(c, type, variant = 0) {
  function geometry(low) {
    const key = type + variant + low;
    if (!models.has(key)) models.set(key, build(type, variant, low));
    return models.get(key);
  }
  const root = new T.Group(),
    body = new T.Mesh(geometry(false), enamel(c, type === "hero", variant));
  root.add(body);
  if (type === "ghost") return root;
  const shadow = new T.Mesh(footprint, soft);
  shadow.position.y = 0.045;
  shadow.layers.set(1);
  root.add(shadow);
  const simplified = type === "hero" ? body.geometry : geometry(true);
  const detailed = body.geometry;
  // Damped heave, pitch and roll on the sprung body only. Wheel contact and
  // the authoritative collision hull remain in the simulation's road frame.
  const velocity = new T.Vector3();
  let state,
    previous = 0,
    speed = 0,
    air = false;
  root.userData.drive = (
    distance,
    angle,
    braking = false,
    grounded = true,
    g,
  ) => {
    if (g) {
      const U = body.material.uniforms,
        offset = U.spring.value;
      if (state !== g || g.t < previous || g.opts.motion) {
        state = g;
        previous = g.t;
        speed = g.v;
        air = false;
        velocity.set(0, 0, 0);
        offset.set(0, 0, 0);
      }
      const steps = Math.min(12, g.t - previous);
      if (steps > 0) {
        const acceleration = Math.min(
          1,
          Math.max(-1, ((g.v - speed) * 60) / steps / 22),
        );
        const bump = (g.off ? 0.023 : 0.006) * Math.sin(g.s * 0.6);
        if (air && g.h <= 0) velocity.x = -1.28 * g.compression;
        for (let i = 0; i < steps; i++) {
          velocity.x += (310 * (bump - offset.x) - 17 * velocity.x) / 60;
          velocity.y +=
            (150 * (0.032 * acceleration - offset.y) - 14 * velocity.y) / 60;
          velocity.z +=
            (140 * (-g.turn * 0.047 * Math.min(g.v / 18, 1) - offset.z) -
              15 * velocity.z) /
            60;
          offset.addScaledVector(velocity, 1 / 60);
        }
      }
      air = g.h > 0;
      previous = g.t;
      speed = g.v;
      U.damage.value.set(
        g.damage,
        g.damageSide,
        g.opts.motion ? 0 : Math.sin(g.t * 0.34),
      );

      U.steer.value = g.turn * 0.24;
    }
    body.geometry = distance > 48 ? simplified : detailed;
    body.material.uniforms.wheel.value = angle;
    body.material.uniforms.stopping.value = Number(braking);
    shadow.visible = grounded && distance < 85;
  };
  return root;
}
