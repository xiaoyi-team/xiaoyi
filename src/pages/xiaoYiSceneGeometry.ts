export type Point = { x: number; y: number };
export const characterFrame = { left: .63, top: .31, width: .26, height: .66, footX: .76 };

// Foot-centre regions traced on the exposed foreground floor. Leave clearance
// around the storage boxes, sofa, coffee table, tyre and equipment bases.
// Normalized coordinates are shared by desktop and touch layouts.
export const safeGround: readonly (readonly Point[])[] = [
  [ [.055,.83],[.16,.825],[.185,.835],[.205,.86],[.22,.89],
    [.235,.915],[.27,.94],[.33,.975],[.35,.99],[.055,.99] ],
  [ [.35,.99],[.43,.99],[.49,.965],[.52,.95],[.55,.945],
    [.58,.96],[.59,.99] ],
  // Visible floor at the two open ends between the coffee table and sofa.
  // Follow the floor strip rather than extending across the tabletop or cushions.
  [ [.18,.82],[.20,.825],[.218,.855],[.21,.87],[.185,.84] ],
  [ [.505,.895],[.53,.905],[.565,.92],[.60,.94],[.595,.965],
    [.555,.95],[.52,.94],[.495,.925] ],
  [ [.765,.855],[.84,.85],[.87,.83],[.935,.83],[.935,.99],[.765,.99] ],
].map(points => points.map(([x,y]) => ({x,y})));

function closestOnSegment(point: Point, a: Point, b: Point): Point {
  // Use scene pixels, so a wide scene does not distort nearest-point selection.
  const dx=(b.x-a.x)*1920, dy=(b.y-a.y)*1080;
  const length=dx*dx+dy*dy;
  const t=length ? Math.max(0,Math.min(1,
    ((point.x-a.x)*1920*dx+(point.y-a.y)*1080*dy)/length)) : 0;
  return {x:a.x+(b.x-a.x)*t,y:a.y+(b.y-a.y)*t};
}

export function isSafeFoot(point: Point): boolean {
  return safeGround.some(zone => {
    let inside=false;
    for(let i=0,j=zone.length-1;i<zone.length;j=i++) {
      const a=zone[j],b=zone[i];
      const edge=closestOnSegment(point,a,b);
      if(Math.hypot(edge.x-point.x,edge.y-point.y)<1e-10)return true;
      if((a.y>point.y)!==(b.y>point.y)
        && point.x<(b.x-a.x)*(point.y-a.y)/(b.y-a.y)+a.x)inside=!inside;
    }
    return inside;
  });
}

export function nearestSafeFoot(point: Point): Point {
  if(isSafeFoot(point))return {...point};
  let nearest=safeGround[0][0],distance=Infinity;
  for(const zone of safeGround) for(let i=0;i<zone.length;i++) {
    const candidate=closestOnSegment(point,zone[i],zone[(i+1)%zone.length]);
    const d=Math.hypot((candidate.x-point.x)*1920,(candidate.y-point.y)*1080);
    if(d<distance){nearest=candidate;distance=d;}
  }
  return {...nearest};
}

/** Snap the calibrated sole position to the closest exposed floor, never stairs. */
export function landingPosition(position: Point, origin = .90): Point {
  const foot=nearestSafeFoot({x:characterFrame.footX+position.x*characterFrame.width,
    y:origin+position.y*characterFrame.height});
  return {x:(foot.x-characterFrame.footX)/characterFrame.width,
    y:(foot.y-origin)/characterFrame.height};
}
