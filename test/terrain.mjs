// Loaded in memory at the end of view.js by terrain.py. Each road triangle
// defines a vertical prism, from pavement to 3.2m above it.
export function checkTerrain(track) {
  R = track;
  canyon = R.canyonTrack;
  vegas = R.vegasTrack;
  ({ x, y, width, yaw, lanes, segment, gates, posts, clamp } = R);
  const bins = new Map(),
    failures = [];
  let count = 0,
    triangles = 0;
  const bin = (z) => floor(z / 8);
  function prism(a, b, c, s) {
    const minX = Math.min(a.x, b.x, c.x),
      maxX = Math.max(a.x, b.x, c.x);
    const normal = b.clone().sub(a).cross(c.clone().sub(a));
    normal.divideScalar(normal.y);
    const planes = [
      (p) => normal.dot(p) - normal.dot(a) - 0.001,
      (p) => normal.dot(a) + 3.2 - normal.dot(p),
    ];
    for (const [l, r, o] of [
      [a, b, c],
      [b, c, a],
      [c, a, b],
    ]) {
      const side = (p) => (r.x - l.x) * (p.z - l.z) - (r.z - l.z) * (p.x - l.x);
      const sign = Math.sign(side(o));
      planes.push((p) => sign * side(p));
    }
    for (
      let i = bin(Math.min(a.z, b.z, c.z));
      i <= bin(Math.max(a.z, b.z, c.z));
      i++
    ) {
      if (!bins.has(i)) bins.set(i, []);
      bins.get(i).push({ minX, maxX, planes, s });
    }
  }
  function edge(s, side, r) {
    const lane = r && R.branch(r, s);
    const [X, Z] = R.world(
      s,
      lane ? lane.center + side * lane.half : side * width(s),
    );
    return new T.Vector3(X, y(s) + (lane?.height || 0), Z);
  }
  for (const r of [null, ...R.routes]) {
    for (let s = r?.start || 0; s < (r?.end || R.total); s += 2.5) {
      if (R === Rush && s >= 7260 && s < 7295) continue;
      const a = edge(s, -1, r),
        b = edge(s, 1, r),
        c = edge(s + 2.5, -1, r),
        d = edge(s + 2.5, 1, r);
      prism(a, b, c, s);
      prism(b, c, d, s);
    }
  }
  // Polygon clipping also catches faces crossing a lane with all vertices outside.
  function intersects(polygon, planes) {
    for (const dist of planes) {
      const next = [];
      let prev = polygon.at(-1),
        u = dist(prev);
      for (const p of polygon) {
        const v = dist(p);
        if (v >= 0 !== u >= 0) next.push(prev.clone().lerp(p, u / (u - v)));
        if (v >= 0) next.push(p);
        prev = p;
        u = v;
      }
      if (!next.length) return false;
      polygon = next;
    }
    return true;
  }
  for (let start = -200; start < R.total; start += 200) {
    if (start < 0) buildDetails();
    else chunk(start);
    for (const { geo, items } of Object.values(batches)) {
      if (![mesa, stone, cliff, rock].includes(geo)) continue;
      const pos = geo.attributes.position,
        index = geo.index;
      const pts = Array.from({ length: pos.count }, () => new T.Vector3());
      bodies: for (const [m, color] of items) {
        if (start < 0 && color === 0x503a43) continue; // Intentional boulders have solid collision bodies.
        count++;
        pts.forEach((p, i) => p.fromBufferAttribute(pos, i).applyMatrix4(m));
        const at = (i) => pts[index ? index.getX(i) : i];
        for (let i = 0; i < (index || pos).count; i += 3) {
          triangles++;
          const a = at(i),
            b = at(i + 1),
            c = at(i + 2);
          const left = Math.min(a.x, b.x, c.x),
            right = Math.max(a.x, b.x, c.x);
          for (
            let j = bin(Math.min(a.z, b.z, c.z));
            j <= bin(Math.max(a.z, b.z, c.z));
            j++
          ) {
            for (const road of bins.get(j) || []) {
              if (right < road.minX || left > road.maxX) continue;
              if (intersects([a, b, c], road.planes)) {
                failures.push([
                  road.s,
                  ...m.elements.slice(12, 15).map(Math.round),
                ]);
                continue bodies;
              }
            }
          }
        }
      }
    }
    if (start < 0) dispose(details);
    else {
      dispose(chunks.get(start));
      chunks.delete(start);
    }
  }
  return {
    count,
    triangles,
    bad: failures.length,
    examples: failures.slice(0, 12),
  };
}
