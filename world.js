import { apron, forestSection } from "./forest.js?v=rush4.10.0";
import { shadows, shadowPass, present } from "./effects.js?v=rush4.10.0";
import * as T from "./engine.js?v=rush4.10.0";
const load = new T.TextureLoader();
export const photos = Object.fromEntries(
  [
    "pnw",
    "gorge",
    "rainier",
    "vegas",
    "canyon",
    "coast",
    "finish",
    "memorial",
    "hero",
  ].map((id) => [id, load.load(id + ".webp?v=rush4.10.0")]),
);
// Independent channels for aggregate, ripples and surface roughness.
const tile = document.createElement("canvas");
tile.width = tile.height = 512;
const ctx = tile.getContext("2d"),
  image = ctx.createImageData(512, 512);
let seed = 97;
for (let i = 0; i < image.data.length; i++)
  image.data[i] =
    i % 4 === 3 ? 255 : (seed = Math.imul(1664525, seed) + 1013904223) >>> 24;
ctx.putImageData(image, 0, 0);
const grain = new T.CanvasTexture(tile);
grain.wrapS = grain.wrapT = T.RepeatWrapping;
grain.anisotropy = 4;
const reflected = new T.PerspectiveCamera(),
  target = new T.WebGLRenderTarget(768, 432);
const U = {
  ...shadows,
  grit: { value: grain },
  panorama: { value: photos.coast },
  monument: { value: photos.finish },
  northwest: { value: 0 },
  reveal: { value: 0 },
  darkness: { value: 0 },
  daylight: { value: 0 },
  dust: { value: 0 },
  snow: { value: 0 },
  mirrorMap: { value: target.texture },
  vp: { value: new T.Matrix4() },
  wet: { value: 1 },
  fogTint: { value: new T.Color() },
  fogEnd: { value: 380 },
  car: { value: new T.Vector3() },
  lamps: { value: 1 },
  urban: { value: 0 },
};
export const sky = new T.Mesh(
  new T.SphereGeometry(1100, 48, 28),
  new T.ShaderMaterial({
    side: T.BackSide,
    depthWrite: false,
    uniforms: U,
    vertexShader:
      "varying vec3 v;void main(){v=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}",
    fragmentShader: `varying vec3 v;
 uniform sampler2D panorama,monument,grit;
 uniform float northwest,darkness,dust,reveal,snow,daylight,urban;
 void main(){
 vec3 n=normalize(v);
 vec2 uv=vec2(.5+atan(n.x,abs(n.z))*.44,.417+asin(n.y)*.87);
 vec3 c=texture2D(panorama,uv).rgb;
 float clouds=dot(c,vec3(.22,.56,.22));
 vec3 day=mix(vec3(.99,.85,.67),vec3(.15,.49,.86),smoothstep(-.07,.46,n.y));
 c=mix(c,mix(day,vec3(1.),smoothstep(.36,.93,clouds)*.64),daylight*smoothstep(-.11,.026,n.y));
 c*=mix(vec3(1.),vec3(.72,.44,.53),darkness);
 float stars=smoothstep(.986,1.,texture2D(grit,uv*1.7).g)*.76;
 vec3 night=mix(vec3(.24,.29,.42),vec3(.016,.04,.10),smoothstep(-.11,.44,n.y))+stars;
 c=mix(c,night,smoothstep(.35,.97,darkness)*.96);
 c+=urban*vec3(.55,.04,.33)*exp(-7.*abs(n.y));
 if(northwest>.5){c=mix(c,texture2D(monument,vec2(.5+atan(n.x,abs(n.z))*.49,.36+asin(n.y)*1.09)).rgb,reveal);}else c=mix(c,texture2D(monument,vec2(.5+atan(n.x,abs(n.z))*.93,.282+asin(n.y)*1.5)).rgb,reveal*smoothstep(.83,.99,-n.z));
 gl_FragColor=sRGBTransferEOTF(vec4(mix(c,vec3(.78,.49,.31),dust*.88),1.));
 #include <colorspace_fragment>
 }`,
  }),
);
const road = new T.ShaderMaterial({
  uniforms: U,
  side: T.DoubleSide,
  vertexShader: `
attribute vec4 track;attribute float station;varying float distanceOnRoad;
varying vec4 path;varying vec3 p;
varying vec4 reflected;
uniform mat4 vp;
void main(){
distanceOnRoad=station;path=track;p=position;
reflected=vp*vec4(position,1.);
gl_Position=projectionMatrix*viewMatrix*vec4(position,1.);
}`,
  fragmentShader: `
varying vec4 path;varying vec3 p;varying float distanceOnRoad;
varying vec4 reflected;
uniform sampler2D grit,mirrorMap,depthMap;
uniform mat4 lightMatrix;
uniform float shade;
float occlusion(vec3 position){
 if(shade<=.0)return 0.;
 vec3 uv=(lightMatrix*vec4(position,1.)).xyz*.5+.5;
 vec2 edge=abs(uv.xy-.5);
 float fade=1.-smoothstep(.39,.49,max(edge.x,edge.y));
 float sum=0.;
 for(int i=-1;i<=1;i++)for(int j=-1;j<=1;j++)
 sum+=step(texture2D(depthMap,uv.xy+vec2(float(i),float(j))/1024.).r,uv.z-.00043);
 return sum*fade*shade/9.;
}
uniform float fogEnd,darkness,wet,lamps,dust,snow,urban;
uniform vec3 fogTint,car;
void main(){
 float d=path.x,w=path.y,s=distanceOnRoad;
 float z=length(p-cameraPosition);
 vec2 uv=vec2(d,s);
 vec3 fine=texture2D(grit,uv*.09).rgb;
 float coarse=texture2D(grit,uv*.008).g;
 float pools=texture2D(grit,uv*vec2(.0016,.00085)).r;
 float gritVal=(fine.r-.5)*.16+(coarse-.5)*.085+(pools-.5)*.088;
 float lane=(d/w+1.)*.5*path.z;
 float tracks=abs(abs(fract(lane)-.5)-.235);
 float edge=w-abs(d);
 vec3 tar=vec3(.218,.21,.213)+gritVal-.04*(1.-smoothstep(.02,.113,tracks));
 tar*=1.-.33*smoothstep(w-1.5,w,abs(d));
 float aa=min(.19,.42*fwidth(d)+.006);
 float line=1.-smoothstep(.079-aa,.079+aa,abs(edge-.26));
 float divider=1.-smoothstep(.076-aa,.076+aa,abs(fract(lane+.5)-.5)*3.7);
 divider*=step(.45,edge)*step(mod(s,10.),3.85);
 vec3 paint=d<0.&&line>.0?vec3(1.,.67,.19):vec3(.87,.86,.79);
 tar=mix(tar,paint+gritVal,max(line,divider)*(.8+.19*fine.b));
 tar=mix(tar,vec3(.83,.88,.93)+gritVal,snow*smoothstep(.14,.34,tracks+.14*coarse)*.64);
 // Positive path.z is the lane count. Negative values select matching
 // junction materials, in the same world-space lighting pass as the road.
 float glossScale=1.;
 if(path.z<0.){
   float mottle=texture2D(grit,uv*vec2(.027,.006)).r;
   float chips=texture2D(grit,uv*.043).g;
   float grain=(fine.r-.5)*.21+(chips-.5)*.14+(mottle-.5)*.08;
   float wear=abs(abs(d+.07*sin(s*.14))-.86);
   float rut=1.-smoothstep(.12,.34+aa,wear+.08*(chips-.5));
   float rim=smoothstep(.12,.95,edge+.25*(mottle-.5));
   if(path.z < -3.5){
     // Gravel shoulders, mossy banks and the river's dark riprap.
     vec3 ground=path.z < -5.5 ? vec3(.235,.255,.26) :
       path.z < -4.5 ? vec3(.22,.275,.166) : vec3(.30,.277,.249);
     tar=ground+grain*1.55+(coarse-.5)*.12;
     glossScale=.10;
   }else if(path.z < -2.5){
     // Weathered two-way asphalt, faded edge paint and a double yellow.
     float yellow=1.-smoothstep(.047-aa,.047+aa,abs(abs(d)-.117));
     float flake=smoothstep(.08,.49,mottle+.28*fine.g);
     tar=vec3(.247,.252,.26)+grain-.043*rut;
     tar=mix(tar,vec3(.96,.67,.19)+grain,yellow*flake*.88);
     tar=mix(tar,vec3(.8,.78,.7)+grain,line*flake*.8);
   }else{
     vec3 earth=path.z < -1.5 ? vec3(.483,.342,.214) : vec3(.39,.283,.192);
     tar=earth*(.65+.35*rim)+grain+(coarse-.5)*.085;
     tar*=1.-rut*(.16+.16*mottle);
     tar+=.1*smoothstep(.74,.91,chips)*(1.-rut);
     glossScale=.14+.38*rut+.14*smoothstep(.48,.62,pools);
   }
 }
 float light=1.-.62*darkness;
 float forwardDist=s-car.y;
 float u=d+path.w-car.x;
 float beam=(1.-smoothstep(1.,4.+max(0.,forwardDist)*.14,abs(u)))*smoothstep(1.,6.,forwardDist)*(1.-smoothstep(12.,56.,forwardDist));
 vec3 base=tar*(light+lamps*beam*1.15*vec3(.85,.95,1.));
 float fresnel=pow(1.-clamp(abs(p.y-cameraPosition.y)/z,0.,1.),3.);
 vec2 st=reflected.xy/max(.001,reflected.w)*.5+.5;
 float rough=.004+.024*(1.-pools)+.008*coarse;
 st+=vec2((fine.r-.5)*.23,(fine.b-.5)*1.6+coarse-.5)*rough;
 vec2 blur=vec2(.0014,rough*.61);
 vec3 shine=texture2D(mirrorMap,st).rgb*.4;
 shine+=.15*(texture2D(mirrorMap,st+blur).rgb+texture2D(mirrorMap,st-blur).rgb+texture2D(mirrorMap,st+blur*2.).rgb+texture2D(mirrorMap,st-blur*2.).rgb);
 shine=pow(shine,vec3(.55));float amount=wet*glossScale*(.19+.57*fresnel)*(.66+.5*pools)*smoothstep(0.,.055,min(st.y,1.-st.y));
 base=mix(base,shine,amount);
 base+=shine*shine*wet*glossScale*.23;
 base*=1.-occlusion(p);
 float roadShadow=smoothstep(2.8,6.2,abs(forwardDist+1.4)+abs(u-1.2)*1.75);
 base*=mix(1.,.72,(1.-roadShadow)*(1.-darkness));
 float tail=exp(-abs(abs(u)-.78)*5.)*smoothstep(1.9,2.5,-forwardDist)*exp(-abs(forwardDist+2.45)*.52);
 base+=vec3(1.,.042,.012)*tail*(.25+fine.r)*wet;
 if(urban>0.){
  vec3 neon=mix(vec3(.03,.64,1.),vec3(1.,.012,.31),.5+.5*sin(d*1.06+.033*s+coarse*.24));
  float gloss=pow(max(0.,cos(d*2.+pools*.53+s*.031)),6.);
  base+=urban*neon*(.04+.23*gloss)*(.57+fine.r)*(.32+.68*fresnel);
  base+=urban*max(line,divider)*vec3(.38,.34,.3);
 }
 gl_FragColor=sRGBTransferEOTF(vec4(mix(base,fogTint,smoothstep(.19*fogEnd,fogEnd,z)),1.));
 #include <colorspace_fragment>
}`,
});
export function pavement(R, start) {
  const geo = new T.BufferGeometry(),
    points = [],
    path = [],
    indices = [],
    stations = [];
  for (let s = start; s < start + 200; s += 2.5) {
    if (R.overWater(s)) continue;
    const i = points.length / 3;
    for (const m of [s, s + 2.5])
      for (const sign of [-1, 1]) {
        const w = R.width(m);
        const [X, Z] = R.world(m, w * sign);
        points.push(X, R.deckY(m, w * sign), Z);
        stations.push(m);
        path.push(sign * w, w, R.lanes(s), 0);
      }
    indices.push(i, i + 1, i + 2, i + 1, i + 3, i + 2);
  }
  if (R.pnwTrack) {
    // Sample both ends at the same stations as the highway, including across
    // chunk boundaries. Clip the fork against the main edge at each merge.
    for (const r of R.routes) {
      const from = Math.max(start, r.start - apron);
      const to = Math.min(start + 200, r.end + apron);
      if (from >= to) continue;
      const f = r.side,
        old = r.kind === "old";
      const materials = [
        -4,
        old ? -6 : -5,
        old ? -3 : r.kind === "fire" ? -1 : -2,
        -4,
        old ? -6 : -5,
      ];
      function section(s) {
        const { w, lane, taper, gap, inside, outside } = forestSection(R, r, s);
        const lip = lane.height * Math.min(1, gap / 2);
        return {
          lane,
          points: [
            [w, 0],
            [w + Math.min(3.05, gap * 0.45), 0],
            [inside, lip],
            [outside, lane.height],
            [outside + 0.65 * taper, lane.height - 0.055 * taper],
            [outside + 5 * taper, (old ? -2.65 : -0.55) * taper],
          ],
        };
      }
      let near = section(from);
      for (let s = from; s < to; s += 2.5) {
        const far = section(s + 2.5);
        for (const [j, material] of materials.entries()) {
          if (
            j < 2 &&
            near.points[2][0] === near.points[0][0] &&
            far.points[2][0] === far.points[0][0]
          )
            continue;
          const i = stations.length;
          for (const [z, row] of [
            [s, near],
            [s + 2.5, far],
          ]) {
            for (const [offset, h] of [row.points[j], row.points[j + 1]]) {
              const d = f * offset;
              points.push(R.x(z) + d, R.y(z) + h, -z);
              stations.push(z);
              path.push(
                d - row.lane.center,
                row.lane.half,
                material,
                row.lane.center,
              );
            }
          }
          indices.push(i, i + 1, i + 2, i + 1, i + 3, i + 2);
        }
        near = far;
      }
    }
  }
  geo.setAttribute("position", new T.Float32BufferAttribute(points, 3));
  geo.setAttribute("station", new T.Float32BufferAttribute(stations, 1));
  geo.setAttribute("track", new T.Float32BufferAttribute(path, 4));
  geo.setIndex(indices);
  const mesh = new T.Mesh(geo, road);
  mesh.layers.set(1);
  return mesh;
}
export function lighting(R, g, climate, night, tunnel, fog) {
  const s = g.s;
  U.urban.value = R.vegasTrack ? Math.max(0, Math.min(1, (s - 5370) / 315)) : 0;
  U.daylight.value = R.vegasTrack
    ? Math.max(0, Math.min(0.95, (4490 - s) / 1190))
    : R.canyonTrack
      ? Math.max(0, Math.min(1, (s - 590) / 970, (4460 - s) / 700))
      : 0;
  U.panorama.value = R.pnwTrack
    ? s > 1030
      ? photos.gorge
      : photos.pnw
    : R.vegasTrack || R.canyonTrack
      ? photos.canyon
      : photos.coast;
  U.monument.value = s > 6870 ? photos.finish : photos.memorial;
  U.reveal.value = R.canyonTrack
    ? Math.max(
        0,
        Math.min(1, (s - 6370) / 155, (6690 - s) / 120),
        Math.min(1, (s - 6870) / 210),
      )
    : 0;
  U.northwest.value = R.pnwTrack ? 1 : 0;
  if (R.pnwTrack) {
    U.monument.value = photos.rainier;
    U.reveal.value = Math.max(
      0,
      Math.min(1, (s - 4820) / 300, (5960 - s) / 340),
    );
    U.daylight.value = Math.max(0, Math.min(0.36, (s - 950) / 420));
  }
  U.darkness.value = tunnel ? 0.95 : night;
  U.lamps.value = (g.opts.flash ? 0.58 : 1) * Math.max(U.darkness.value, 0.28);
  U.dust.value = R.vegasTrack
    ? (climate.intensity + (climate.warning ? 0.13 : 0)) *
      (g.opts.reducedWeather ? 0.34 : 0.8) *
      (climate.rain ? 0.36 : 1)
    : climate.dust
      ? g.opts.reducedWeather
        ? 0.42
        : 1
      : 0;
  U.snow.value = climate.snow && !tunnel ? (s > 6300 ? 0.28 : 1) : 0;
  U.wet.value = R.pnwTrack
    ? Math.max(0.22, climate.intensity, climate.night ? 0.94 : 0)
    : R.vegasTrack
      ? Math.max(
          0.08,
          U.urban.value * 0.81,
          climate.rain ? climate.intensity * 0.97 : 0,
        )
      : R.canyonTrack
        ? tunnel
          ? 0.46
          : climate.night
            ? 0.54
            : 0.086
        : s < 2900
          ? 0.92
          : 0.38;
  U.fogTint.value.copy(fog.color).convertLinearToSRGB();
  U.fogEnd.value = fog.far;
  U.car.value.set(g.d, s, 0);
}
// Reflect the view across the tangent plane at the player's tyres. Layer 1
// excludes the road itself from the reflection texture.
const up = new T.Vector3(),
  point = new T.Vector3(),
  dir = new T.Vector3();
export function drawWorld(gl, scene, cam, R, g, scale) {
  const s = g.s;
  shadowPass(gl, scene, R, g, scale, U.darkness.value);
  cam.layers.enable(1);
  if (
    (!g.route || R.pnwTrack) &&
    U.wet.value > 0.1 &&
    scale > 0.6 &&
    !(R.canyonTrack && s > 6570 && s < 6960)
  ) {
    const w = Math.round(Math.min(innerWidth, 960) * scale * 0.8);
    target.setSize(w, Math.max(1, Math.round(w / cam.aspect)));
    up.set(
      -R.camber(s),
      1,
      (R.roadY(g, s + 4) - R.roadY(g, s - 4)) / 8,
    ).normalize();
    const [X, Z] = R.world(s);
    point.set(X, R.roadY(g), Z);
    reflected.projectionMatrix.copy(cam.projectionMatrix);
    reflected.position.copy(cam.position).sub(point).reflect(up).add(point);
    reflected.up.copy(cam.up).reflect(up);
    cam.getWorldDirection(dir);
    reflected.lookAt(dir.reflect(up).add(reflected.position));
    reflected.updateMatrixWorld();
    U.vp.value.multiplyMatrices(
      reflected.projectionMatrix,
      reflected.matrixWorldInverse,
    );
    sky.position.copy(reflected.position);
    gl.setRenderTarget(target);
    gl.render(scene, reflected);
    gl.setRenderTarget(null);
  } else U.wet.value = 0;
  sky.position.copy(cam.position);
  present(gl, scene, cam, g, scale);
}
// Window grids and sediment are anchored in metres, independent of mesh size.
export function surface(city) {
  return new T.ShaderMaterial({
    uniforms: U,
    vertexShader: `
 varying vec3 p,N,tint;
 void main(){
 p=(instanceMatrix*vec4(position,1.)).xyz;
 N=normalize(mat3(instanceMatrix)*normal);
 tint=instanceColor;
 gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);
 }`,
    fragmentShader: `
 varying vec3 p,N,tint;
 uniform sampler2D grit,panorama;
 uniform vec3 fogTint;
 uniform float fogEnd,darkness,snow;
 void main(){
 vec2 uv=vec2(p.x+p.z,p.y);
 float z=length(p-cameraPosition);
 float a=texture2D(grit,uv*.019).r;
 float b=texture2D(grit,uv*.0027).b;
 float c=texture2D(grit,uv*.00047).r;
 vec3 rgb;
 ${
   city
     ? `
 vec2 cell=uv/vec2(1.39,3.12);
 vec2 q=fract(cell);
 float on=texture2D(grit,(floor(cell)+.5)/512.).b;
 float lit=step(.834,on);
 float pane=step(.075,q.x)*step(.31,q.y)*step(q.y,.91);
 vec3 ray=reflect(normalize(p-cameraPosition),normalize(N));
 vec3 glass=texture2D(panorama,vec2(.5+ray.x*.42,.48+ray.y*.57)).rgb;
 rgb=mix(vec3(.093,.10,.14)+.2*tint, mix(glass*vec3(.39,.49,.57)*(.44+on*.42),mix(vec3(1.,.6,.23),vec3(.99,.94,.85),fract(on*63.)),lit),pane);
 rgb*=.68+.22*step(.17,fract(q.y*12.));rgb+=.07*step(.966,q.x);`
     : `
 float strata=texture2D(grit,vec2(.4,(p.y+.75*b+.2*a+sin(p.z*.08))/280.)).g;
 float sun=.6+.44*dot(normalize(N),normalize(vec3(-.96,.54,-.27)));
 rgb=sqrt(tint)*(.17+a*.33+b*.4+c*.64+strata*.47)*sun;
 rgb=mix(rgb,vec3(.82,.88,.96),snow*smoothstep(.2,.8,N.y+.42*b));
 rgb*=1.-darkness*.64;`
 }
 gl_FragColor=sRGBTransferEOTF(vec4(mix(rgb,fogTint,smoothstep(fogEnd*.19,fogEnd,z)),1.));
 #include <colorspace_fragment>
 }`,
  });
}
