// Shared visual cross-section for the WebGL and Canvas renderers.
// Distances are measured outwards from the highway centre on the fork side.
export const apron = 20;
export function forestSection(R, route, s) {
  const w = R.width(s);
  const lane = R.branch(route, s);
  const centre = route.side * lane.center;
  const taper = R.clamp(
    1 + Math.min(s - route.start, route.end - s) / apron,
    0,
    1,
  );
  const gap = Math.max(0, centre - lane.half - w);
  const inside = w + gap;
  const outside = w + 3.05 + (centre + lane.half - w - 3.05) * taper;
  return { w, lane, taper, gap, inside, outside };
}
