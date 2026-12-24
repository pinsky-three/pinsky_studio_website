// The origin is the paper, as in the tabletop scene. All depths use the
// height of the sheet as their unit. The mat sits behind the floated print.
uniform sampler2D walnut;
uniform sampler2D plaster;
uniform vec2 rim;
uniform float railWidth;
uniform float faceZ;
#define opening (rim-railWidth)
#define backZ (-faceZ)
const float boardZ=-6./420., wallZ=-26./420., glassZ=.027;

float boxEdge(vec2 p,vec2 halfSize){
  vec2 d=abs(p)-halfSize;
  return max(d.x,d.y);
}
float cover(float distanceToEdge,float width){
  return 1.-smoothstep(-width,width,distanceToEdge);
}

// Distance to the silhouette of a rectangular solid seen along a ray.
// In addition to the two box axes the swept rectangle has one slanted edge.
float silhouette(vec2 frontPoint,vec2 travel){
  vec2 center=frontPoint+.5*travel;
  vec2 axis=normalize(vec2(-travel.y,travel.x)+vec2(1.e-7,0.));
  float diagonal=abs(dot(center,axis))-dot(rim,abs(axis));
  return max(diagonal,boxEdge(center,rim+.5*abs(travel)));
}

// A broad, high window throws a second, diffused light across the plaster.
// The frame blocks different fractions of the window at its front and back.
vec3 galleryWall(vec2 p,vec3 v,vec3 light,float px){
  vec3 relief=texture(plaster,p*vec2(.48,-.48)+.24).rgb*2.-1.;
  vec3 grain=texture(fibre,p*2.55).rgb-.5;
  vec3 normal=normalize(vec3(relief.xy*.63+grain.xy*.16,1.));
  vec2 keyDir=light.xy/light.z;
  vec2 atBack=p+keyDir*(backZ-wallZ);
  float castShadow=silhouette(atBack,keyDir*(faceZ-backZ));
  float edgeDistance=length(max(abs(p)-rim,0.));
  float occlusion=1.-.49*exp(-edgeDistance*44.)-.14*exp(-edgeDistance*7.);
  float shade=1.-.91*cover(castShadow,.013+px+.43*min(edgeDistance,.14));
  float beam=p.x-.42*p.y;
  float daylight=.48+.60*smoothstep(-1.05,-.61,beam)-.45*smoothstep(.36,.80,beam);
  daylight*=1.-.32*cover(abs(beam+.74)-.065,.11);
  daylight*=1.-.26*smoothstep(.65,1.03,-p.y-.32*p.x);
  vec3 paint=vec3(.70,.65,.564)*(1.+.084*grain.z+.035*relief.x);
  return surface(paint,normal,v,light,.93,daylight*shade)*occlusion;
}

// Determine which rail the ray enters. Run each strip's grain lengthwise,
// around the eased edges and down its depth, meeting at four 45 degree mitres.
vec3 rails(vec2 p,vec2 slope,vec3 v,vec3 light,float aa){
  vec2 dir=-slope;
  vec2 d=abs(p)-rim;
  vec2 entry=d/max(-sign(p)*dir,vec2(.00001));
  float outside=max(d.x,d.y);
  float inside=outside+railWidth;
  vec2 exitT=(opening-sign(dir)*p)/max(abs(dir),vec2(.00001));
  float depth=outside>0.?max(entry.x,entry.y):inside<0.?min(exitT.x,exitT.y):0.;
  vec2 hit=p+dir*clamp(depth,0.,faceZ-backZ);
  vec2 rail=abs(hit)-rim;
  float vertical=step(rail.y,rail.x);
  vec2 across=vec2(vertical,1.-vertical)*sign(hit);
  float along=mix(hit.x,hit.y,vertical);
  float radial=max(rail.x,rail.y);
  float side=smoothstep(-.0022,.0014,outside)-cover(inside-.0003,.002);
  vec3 normal=normalize(vec3(across*side,max(.0,1.-abs(side))));
  float strip=mix(.09,.56,vertical)+(across.x+across.y)*.122;
  vec2 uv=vec2(along*.64+.5,strip+1.5*(radial+side*depth));
  float grain=texture(walnut,uv).r;
  float ridge=texture(walnut,uv+vec2(0.,.0016)).r-grain;
  normal=normalize(normal+vec3(across,-side)*ridge*.40);
  vec3 timber=vec3(.30,.135,.052)*pow(max(.1,grain*2.),2.45);
  float seam=abs(rail.x-rail.y);
  timber*=1.-.52*cover(seam-.00045,aa);
  vec3 wood=surface(timber,normal,v,light,.49,.96);
  // Occlusion inside the reveal and reflected warm light from the wood.
  wood*=1.-.42*max(0.,-side);
  return wood*(1.-.18*clamp(depth/(faceZ-backZ),0.,1.));
}

// Project the reflected ray onto a window opposite the wall. The reflection
// slides independently over the ink, with a stronger response at grazing angles.
vec3 glazing(vec3 base,vec2 hit,vec3 v){
  vec3 ray=reflect(-v,vec3(0.,0.,1.));
  vec2 pane=hit+ray.xy*(2.65/max(.08,ray.z));
  float sky=cover(boxEdge(pane-vec2(-1.91,.36),vec2(.84,1.05)),.078);
  sky*=1.-.95*cover(abs(pane.x+1.85)-.055,.047);
  sky*=1.-.95*cover(abs(pane.y-.68)-.049,.055);
  float fresnel=.024+.976*pow(1.-clamp(v.z,0.,1.),5.);
  vec3 reflected=vec3(.106,.11,.115)+vec3(1.,1.12,1.24)*sky;
  return mix(base,reflected,fresnel);
}

vec3 gallery(vec2 ground,vec2 slope,vec3 v,float px,vec3 paper,float sheetMask){
  vec3 light=normalize(vec3(-.92,1.11,1.18));
  vec2 face=ground+slope*faceZ;
  vec2 board=ground+slope*boardZ;
  vec2 plasterHit=ground+slope*wallZ;
  vec2 toLight=light.xy/light.z;
  float aa=max(px*.55,.55*fwidth(boxEdge(face,rim)));
  float outside=silhouette(face,slope*(backZ-faceZ));
  float aperture=max(boxEdge(face,opening),boxEdge(board,opening));
  vec3 background=galleryWall(plasterHit,v,light,px);
  vec3 wood=rails(face,slope,v,light,aa);
  // Project the shadow of the moulding into the recess and the thinner
  // shadow of the floating cotton sheet onto the warm white backing.
  float reveal=boxEdge(board+toLight*(faceZ-boardZ),opening);
  float matLight=.16+.84*cover(reveal,.042+px);
  float proximity=1.-.22*exp(42.*min(0.,boxEdge(board,opening)));
  vec3 boardColor=vec3(.888,.85,.79)*(1.+(texture(fibre,board*3.4).b-.5)*.10);
  vec3 mat=surface(boardColor,vec3(0,0,1),v,light,.90,matLight*.91);
  float shade=cover(edge(board+toLight*(caliper-boardZ)),.008+px);
  mat*=proximity*(1.-.39*shade)*(1.-.18*exp(-95.*abs(edge(board))));
  vec3 mount=mix(mat,paper,sheetMask);
  mount=glazing(mount,ground+slope*glassZ,v);
  vec3 framed=mix(wood,mount,cover(aperture,aa));
  return mix(background,framed,cover(outside,aa));
}
