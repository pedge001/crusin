import { roadsideParts } from "./roadside.js?v=rush4.10.0";
import * as T from "./engine.js?v=rush4.10.0";

// Light-space depth from cars, scenery and alpha-tested tree silhouettes.
// The road is on its own layer and only receives the projected shadow.
const light = new T.OrthographicCamera(-44, 44, 48, -48, 1, 280);
const atlas = new T.WebGLRenderTarget(1024, 1024, {
  depthTexture: new T.DepthTexture(1024, 1024),
});
export const shadows = {
  depthMap: { value: atlas.depthTexture },
  lightMatrix: { value: new T.Matrix4() },
  shade: { value: 0 },
};
export function shadowPass(gl, scene, R, g, scale, dark) {
  shadows.shade.value = scale > 0.7 ? (1 - dark) * 0.48 : 0;
  if (shadows.shade.value < 0.04) return;
  const s = g.s + 23,
    [x, z] = R.world(s),
    y = R.y(s);
  light.position.set(x - 87, y + 106, z - 51);
  light.lookAt(x, y, z);
  light.updateMatrixWorld();
  shadows.lightMatrix.value.multiplyMatrices(
    light.projectionMatrix,
    light.matrixWorldInverse,
  );
  gl.setRenderTarget(atlas);
  gl.render(scene, light);
  gl.setRenderTarget(null);
}

// Linear-light scene and a quarter-resolution highlight pyramid.
const frame = new T.WebGLRenderTarget(1, 1, { samples: 2 });
const small = () => new T.WebGLRenderTarget(1, 1, { depthBuffer: false });
const horizontal = small(),
  vertical = small();
const camera = new T.OrthographicCamera(-1, 1, 1, -1, 0, 1);
const screen = new T.Scene();
const uniforms = {
  image: { value: null },
  bloom: { value: vertical.texture },
  stepUV: { value: new T.Vector2() },
  amount: { value: 0 },
  heat: { value: 0 },
  travel: { value: 0 },
  glare: { value: 0 },
  sun: { value: new T.Vector2() },
  flare: { value: 0 },
  aspect: { value: 1 },
};
const shader = (fragment) =>
  new T.ShaderMaterial({
    uniforms,
    depthTest: false,
    depthWrite: false,
    vertexShader:
      "varying vec2 v;void main(){v=uv;gl_Position=vec4(position.xy,0.,1.);}",
    fragmentShader:
      "varying vec2 v;uniform sampler2D image;uniform vec2 stepUV;" + fragment,
  });
const blur = shader(`
void main(){
 vec3 sum=vec3(0.);
 for(int i=-4;i<=4;i++){
  vec3 c=texture2D(image,v+float(i)*stepUV).rgb;
  if(stepUV.x>0.)c*=smoothstep(.36,.93,max(max(c.r,c.g),c.b));
  sum+=c*(5.-abs(float(i)))/25.;
 }
 gl_FragColor=vec4(sum,1.);
}`);
const grade = shader(`
uniform sampler2D bloom;
uniform float amount,glare,flare,aspect,heat,travel;
uniform vec2 sun;
void main(){
 vec2 offset=v-vec2(.5,.56);
 vec2 trail=offset*amount*smoothstep(.21,.68,length(offset));
 vec2 warp=vec2(sin(v.y*248.+travel)*.0018,cos(v.x*67.+v.y*148.+travel)*.002)*heat*exp(-90.*offset.y*offset.y);vec3 c=texture2D(image,v+warp).rgb;
 if(amount>.0){
  for(int i=1;i<=4;i++)c+=texture2D(image,v+warp-trail*float(i)).rgb;
  c*=.2;
 }
 vec3 glow=texture2D(bloom,v).rgb;
 c+=glare*glow;
 vec2 lens=(v-sun)*vec2(aspect,1.);
 vec2 ghost=(v-(.5+(.5-sun)*.68))*vec2(aspect,1.);
 c+=flare*(vec3(1.,.52,.2)*exp(-9.*length(lens))+vec3(.13,.23,.25)*exp(-33.*length(ghost))+vec3(1.,.73,.42)*exp(-180.*abs(lens.y)-5.*abs(lens.x)));
 c*=1.06-.26*dot(offset,offset);
 c=mix(vec3(dot(c,vec3(.2126,.7152,.0722))),c,1.055);
 c=c*(1.12+.06*c)/(1.+.23*c);
 gl_FragColor=vec4(max(c,vec3(0.)),1.);
 #include <colorspace_fragment>
}`);
const quad = new T.Mesh(new T.PlaneGeometry(2, 2), blur);
screen.add(quad);
const sun = new T.Vector3();
export function present(gl, scene, cam, g, scale) {
  if (scale <= 0.7) {
    if (frame.width > 1) {
      frame.setSize(1, 1);
      horizontal.setSize(1, 1);
      vertical.setSize(1, 1);
    }
    gl.render(scene, cam);
    return;
  }
  const { width: w, height: h } = gl.domElement;
  frame.setSize(w, h);
  horizontal.setSize(Math.ceil(w / 4), Math.ceil(h / 4));
  vertical.setSize(horizontal.width, horizontal.height);
  gl.setRenderTarget(frame);
  gl.render(scene, cam);
  quad.material = blur;
  uniforms.stepUV.value.set(5 / w, 0);
  uniforms.image.value = frame.texture;
  gl.setRenderTarget(horizontal);
  gl.render(screen, camera);
  uniforms.stepUV.value.set(0, 5 / h);
  uniforms.image.value = horizontal.texture;
  gl.setRenderTarget(vertical);
  gl.render(screen, camera);
  quad.material = grade;
  uniforms.image.value = frame.texture;
  const vegas = g.track === "vegas";
  uniforms.heat.value =
    vegas &&
    g.s > 2210 &&
    g.s < 4400 &&
    !g.opts.motion &&
    !g.opts.reducedWeather
      ? 1 - Rush.vegas.weather(g).intensity
      : 0;
  uniforms.travel.value = g.t / 14;
  uniforms.glare.value =
    g.opts.flash || (vegas && g.opts.softNeon)
      ? 0.1
      : vegas && g.s > 5500
        ? 0.59
        : 0.33;
  uniforms.amount.value = g.opts.motion
    ? 0
    : Math.max(0, g.v - 29) * 0.00015 +
      Math.max(0, g.v - 62.6) * 0.00036 +
      (g.nitro ? 0.004 : 0);
  uniforms.aspect.value = cam.aspect;
  sun.set(-0.74, 0.146, -1).add(cam.position).project(cam);
  uniforms.sun.value.set(0.5 + sun.x * 0.5, 0.5 + sun.y * 0.5);
  const visible =
    g.track === "pnw"
      ? g.s > 5000 && g.s < 5480
      : vegas
        ? g.s > 4030 && g.s < 4480
        : g.track === "canyon"
          ? g.s < 760
          : g.s > 7900 && g.s < 9900;
  uniforms.flare.value =
    visible && !g.opts.flash && sun.z < 1 && g.modifier !== 1 ? 0.24 : 0;
  gl.setRenderTarget(null);
  gl.render(screen, camera);
}

// Track-space tyre marks and a bounded pool of spray/exhaust particles.
// Samples stay fixed in world coordinates as the car drives away.
const count = 128,
  marks = new T.InstancedMesh(
    new T.PlaneGeometry().rotateX(-Math.PI / 2),
    new T.MeshBasicMaterial({
      color: 0x0c0b0b,
      transparent: true,
      opacity: 0.66,
      depthWrite: false,
    }),
    count,
  );
marks.layers.set(1);
marks.frustumCulled = false;
marks.count = 0;
const dummy = new T.Object3D();
let lastRun,
  prevS,
  prevD,
  lastTick,
  head = 0;
const texture = document.createElement("canvas");
texture.width = texture.height = 64;
const ctx = texture.getContext("2d"),
  gradient = ctx.createRadialGradient(32, 32, 0, 32, 32, 32);
gradient.addColorStop(0, "#fff");
gradient.addColorStop(0.42, "#ffffff81");
gradient.addColorStop(1, "#ffffff00");
ctx.fillStyle = gradient;
ctx.fillRect(0, 0, 64, 64);
const smoke = new T.CanvasTexture(texture);
const particles = [];
export function trails(scene, R, g, player) {
  if (lastRun !== g || g.t < lastTick) {
    prevS = g.s;
    prevD = g.d;
    lastTick = g.t;
    lastRun = g;
    head = marks.count = 0;
    scene.add(marks);
    for (const p of particles) p.visible = false;
  }
  const elapsed = (g.t - lastTick) / 60;
  lastTick = g.t;
  const slide = (g.slide || g.spin || g.prev & 2) && g.v > 7 && g.h < 0.1;
  if (g.s - prevS > 0.38) {
    if ((slide || (g.scrub > 9 && !g.flight)) && g.s - prevS < 8) {
      for (const f of [-0.79, 0.79]) {
        const a = prevS - 1.46,
          b = g.s - 1.46;
        const [x, z] = R.world(a, prevD + f),
          [X, Z] = R.world(b, g.d + f);
        const dy = R.roadY(g, b) - R.roadY(g, a),
          len = Math.hypot(X - x, Z - z);
        dummy.position.set(
          (x + X) / 2,
          R.roadY(g, a) + dy / 2 + 0.026,
          (z + Z) / 2,
        );
        dummy.rotation.set(
          Math.atan2(dy, len),
          -Math.atan2(X - x, z - Z),
          0,
          "YXZ",
        );
        dummy.scale.set(0.24, 1, Math.hypot(len, dy) + 0.05);
        dummy.updateMatrix();
        marks.setMatrixAt(head, dummy.matrix);
        head = (head + 1) % count;
        marks.count = Math.min(count, marks.count + 1);
      }
      marks.instanceMatrix.needsUpdate = true;
    }
    prevS = g.s;
    prevD = g.d;
  }
  for (const p of particles)
    if (p.visible) {
      const u = p.userData;
      u.age += elapsed;
      if (u.age > u.life || g.opts.motion) {
        p.visible = false;
        continue;
      }
      p.position.addScaledVector(u.velocity, elapsed);
      p.scale.setScalar(0.21 + u.age * u.grow);
      p.material.opacity = u.strength * (1 - u.age / u.life);
    }
  if (g.opts.motion || !elapsed || !player.visible || g.h > 0.2) return;
  const wet =
    (R.seeded ? R.weather(g).rain : !R.canyonTrack && g.s < 1900) &&
    g.v > 11 &&
    !g.opts.reducedWeather;
  const idle = g.v < 6 && g.t % 4 === 0;
  const dust =
    (g.off ||
      g.compression > 0.12 ||
      g.fragments.some((f) => !f.spark && f.life > 1.38)) &&
    g.v > 5;
  if (!slide && !wet && !idle && !g.nitro && !dust) return;
  for (const f of [-1, 1]) {
    let p = particles.find((o) => !o.visible);
    if (!p) {
      if (particles.length >= 48) break;
      p = new T.Sprite(
        new T.SpriteMaterial({
          map: smoke,
          transparent: true,
          depthWrite: false,
        }),
      );
      p.layers.set(1);
      particles.push(p);
      scene.add(p);
    }
    p.visible = true;
    const exhaust = !slide && !wet && !dust;
    p.position
      .set(f * (exhaust ? 0.65 : 0.86), 0.27, exhaust ? 2.44 : 1.95)
      .applyQuaternion(player.quaternion)
      .add(player.position);
    p.userData = {
      age: 0,
      life: dust ? 0.52 : idle ? 0.62 : 0.34,
      grow: exhaust ? 1.5 : 4.6,
      strength: dust ? 0.38 : slide ? 0.37 : wet ? 0.2 : 0.16,
      velocity: new T.Vector3(
        f * (0.6 + Math.random()),
        0.6 + Math.random(),
        exhaust ? 1 : -g.v * 0.56,
      ).applyQuaternion(player.quaternion),
    };
    p.scale.setScalar(0.21);
    p.material.opacity = p.userData.strength;
    p.material.color.set(
      dust
        ? 0xe2b78e
        : g.nitro && exhaust
          ? 0x85deff
          : wet
            ? 0xafc8e2
            : 0xccc7bb,
    );
  }
}

// A fixed number of draw calls, independent of the number of shards.
const batches = {};
const solid = new T.MeshLambertMaterial(),
  hot = new T.MeshBasicMaterial();
const paint = new T.Color();
function batch(scene, name, geometry, capacity) {
  const mesh = new T.InstancedMesh(
    geometry,
    name === "spark" ? hot : solid,
    capacity,
  );
  mesh.frustumCulled = false;
  mesh.count = 0;
  scene.add(mesh);
  batches[name] = mesh;
}
export function roadside(scene, R, g) {
  if (!batches.box) {
    batch(scene, "box", new T.BoxGeometry(), 720);
    batch(scene, "round", new T.CylinderGeometry(0.5, 0.5, 1, 14), 128);
    batch(scene, "cone", new T.CylinderGeometry(0.065, 0.5, 1, 12), 64);
    batch(scene, "roof", new T.SphereGeometry(0.5, 12, 6), 48);
    batch(scene, "spark", new T.BoxGeometry(), 200);
  }
  for (const m of Object.values(batches)) m.count = 0;
  let X, Y, Z, a;
  function place(c, x, y, z, w, h, l, angle = 0, shape = "box", spin = 0) {
    const m = batches[shape];
    if (m.count >= m.instanceMatrix.count) return;
    dummy.position.set(
      X + x * Math.cos(a) + z * Math.sin(a),
      Y + y,
      Z + z * Math.cos(a) - x * Math.sin(a),
    );
    dummy.rotation.set(spin, a, angle, "YXZ");
    dummy.scale.set(w, h, l);
    dummy.updateMatrix();
    m.setMatrixAt(m.count, dummy.matrix);
    m.setColorAt(m.count++, paint.set(c));
  }
  for (const p of R.props) {
    if (Math.abs(p.s - g.s) > 240 || g.broken.has(p.id)) continue;
    [X, Z] = R.world(p.s, p.d);
    Y = R.y(p.s);
    a = -R.yaw(p.s) - R.bridgeAngle(p.s);
    roadsideParts(p, place);
  }
  for (const p of g.fragments) {
    if (g.opts.motion || (p.spark && g.opts.flash)) continue;
    [X, Z] = R.world(p.s, p.d);
    Y = R.y(p.s) + p.h;
    a = -R.yaw(p.s) - R.bridgeAngle(p.s);
    const u = Math.min(1, p.life * 3);
    if (p.spark)
      place(
        0xffc35a,
        0,
        0,
        0,
        0.029 * u,
        0.024 * u,
        0.45 * u,
        0,
        "spark",
        Math.atan2(p.up, p.vs),
      );
    else
      place(
        p.color,
        0,
        0,
        0,
        0.26 * u,
        0.105 * u,
        0.32 * u,
        p.angle,
        "box",
        p.angle * 0.73,
      );
  }
  for (const m of Object.values(batches)) {
    m.instanceMatrix.needsUpdate = true;
    if (m.instanceColor) m.instanceColor.needsUpdate = true;
  }
}
