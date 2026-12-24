#version 300 es
precision highp float;
uniform sampler2D art;
uniform sampler2D fibre;
uniform vec2 resolution;
uniform vec2 orbit;
uniform vec2 target;
uniform float zoom;
uniform float wall;
uniform float front;
uniform float printScale;
out vec4 color;

// Approximate ratio and margins measured on the photograph of print 02.
// One world unit is the length of the sheet. No physical size is implied.
const vec2 halfSheet=vec2(.354,.5);
const float caliper=.00165;
const float sun=.72;
const float pi=3.14159265;
float sq(float a){return a*a;}
float fourth(float a){return sq(sq(a));}
mat2 rotation(float a){float s=sin(a),c=cos(a);return mat2(c,s,-s,c);}

// Thin cotton stock with a very shallow bow and unequal free corners.
float lift(vec2 pos){
  vec2 q=clamp(pos/halfSheet,-1.,1.);
  return (1.-wall)*(.00035+.0075*fourth(q.x+.05)*(.90-.42*q.y)
    +.0032*fourth(q.y)*(.95-.42*q.x)
    +.009*fourth(max(0.,.51*q.x-.51*q.y))
    +.0035*fourth(max(0.,.52*q.y-.48*q.x))
    +.00068*sq(sin(4.2*q.y-2.*q.x))*sq(q.x));
}
float edge(vec2 p){
  vec2 d=abs(p)-halfSheet;
  return min(max(d.x,d.y),0.)+length(max(d,0.));
}
vec3 normalAt(vec2 p){
  vec2 d=vec2(.0009,0.);
  return normalize(vec3(lift(p-d)-lift(p+d),lift(p-d.yx)-lift(p+d.yx),2.*d.x));
}
// Area-light penumbra of the curved sheet plus proximity occlusion of the sky.
float shadow(vec2 p,vec3 L,float px){
  vec2 q=clamp(p,-halfSheet,halfSheet);
  float z=lift(q)+caliper;
  vec2 delta=L.xy/L.z;
  for(int i=0;i<3;i++)z=lift(p+delta*z)+caliper;
  float feather=z*.39/L.z+px;
  float direct=smoothstep(-feather,feather,edge(p+delta*z));
  float occlusion=1.-smoothstep(-.012,.056,edge(p));
  return (.24+.76*direct)*(1.-.23*occlusion);
}
// Matte diffuse with an energy-conserving dielectric microfacet highlight.
vec3 surface(vec3 base, vec3 n, vec3 v, vec3 l, float roughness, float direct){
  vec3 h=normalize(l+v);
  float nl=max(dot(n,l),0.),nv=max(.01,dot(n,v)),nh=max(dot(n,h),0.);
  float a2=fourth(roughness);
  float D=a2/(pi*sq(nh*nh*(a2-1.)+1.));
  float k=sq(1.+roughness)/8.;
  float g1=nl/(nl*(1.-k)+k),g2=nv/(nv*(1.-k)+k);
  float F=.028+.972*pow(1.-clamp(dot(h,v),.0,1.),5.);
  float spec=D*g1*g2*F/max(4.*nl*nv,.0001);
  vec3 diffuse=(1.-F)*base/pi;
  vec3 bounce=vec3(.322,.354,.405)*base*(.65+.35*n.z);
  return bounce+(diffuse+spec)*nl*direct*vec3(3.33,3.22,3.15);
}
float random(vec2 p){return fract(52.982*fract(dot(p,vec2(.06711056,.00583715))));}

#include "gallery.glsl"

void main(){
  vec2 screen=(gl_FragCoord.xy-.5*resolution)/min(resolution.x,resolution.y);
  // Orbit a perspective camera around the print, moving the focus point for macro shots.
  float az=orbit.x,el=orbit.y;
  vec3 eye=vec3(sin(az)*cos(el),-sin(el),cos(az)*cos(el));
  vec3 right=vec3(cos(az),0.,-sin(az));
  vec3 up=cross(eye,right);
  float roll=(.181-.09*az)*(1.-front)*(1.-wall);
  vec2 film=rotation(roll)*screen;
  float distanceToSheet=(3.35+3.65*front+1.3*wall)/zoom;
  vec3 ro=eye*distanceToSheet+vec3(target,lift(target)+caliper);
  vec3 rd=normalize((right*film.x+up*film.y)*(1.255/zoom)-eye*distanceToSheet);
  vec3 view=-rd;
  vec2 ground=ro.xy-rd.xy*(ro.z/rd.z);
  vec2 raySlope=rd.xy/rd.z;
  float px=1.255/zoom/min(resolution.x,resolution.y);
  // Intersect the top surface by converging along the actual ray. The narrow
  // interval under it represents the cut edge, visible at oblique angles.
  vec2 top=ground;
  for (int i=0;i<5;i++) top=ground+raySlope*(lift(top)+caliper);
  vec2 bottom=top-raySlope*caliper;
  float topEdge=edge(top);
  float sideEdge=min(edge(bottom),topEdge);
  float aa=max(.00004,.59*fwidth(topEdge));
  float sheetMask=1.-smoothstep(-aa,aa,topEdge);
  float sideMask=1.-smoothstep(-aa,aa,sideEdge);
  vec3 L=normalize(vec3(-cos(sun)*.95,sin(sun)*.94,.92));
  vec2 lightSpace=rotation(.24-.28*sun)*ground;
  // Soft daylight from a tall studio window.
  float window=1.-.32*smoothstep(.30,.93,lightSpace.x-.48*lightSpace.y)
                -.63*smoothstep(.38,.70,-lightSpace.x+.70*lightSpace.y)
                -.22*smoothstep(.56,.87,lightSpace.x+.64*lightSpace.y);
  float exposure=.98-.075*ground.x+.035*ground.y;
  // The mullion breaks the light across a strip of the table.
  float slat=lightSpace.x-.70*lightSpace.y;
  window*=1.-.23*(1.-smoothstep(.015,.125,abs(slat-.76)));
  float key=window*exposure;
  vec2 u=top/(vec2(.8,1.)*printScale)+.5;
  vec2 uv=vec2(u.x,1.-u.y);
  // Fade the surrounding blank scan into the same stock beyond its borders.
  vec2 border=abs(uv-.5);
  vec3 printRGB=mix(texture(art,uv).rgb,vec3(.99,.986,.975),
     smoothstep(.446,.493,max(border.x,border.y)));
  // Two scales of laid fibre relief with separate grain, picked up by raking light.
  vec3 micro=texture(fibre,top*6.7).rgb-.5;
  vec3 tooth=texture(fibre,rotation(.83)*top*2.36).rgb-.5;
  vec3 n=normalize(mix(normalAt(top),vec3(0,0,1),front)+
    vec3((micro.xy*.75+tooth.xy*.265),0.));
  vec3 stock=vec3(1.,.989,.966)*(1.+micro.z*.15+tooth.z*.073);
  vec3 dye=pow(min(printRGB*vec3(1.009,1.012,1.026),vec3(1.)),vec3(2.2));
  // Face-on comparison uses the softer ambient illumination of the test photograph.
  vec3 light=normalize(mix(L,normalize(vec3(-.92,1.11,1.18)),wall));
  vec3 paper=surface(stock*dye,n,view,light,.86,mix(key*mix(1.,.86,front),1.02,wall));
  // Both rooms share one sheet and one camera ray, including while switching.
  float blend=smoothstep(.09,.91,wall);
  vec3 result=vec3(0.);
  if(blend<1.){
    // The worktop has its own coarser, mineral surface and receives the print's shadow.
    vec3 fine=texture(fibre,ground*3.9+.15).rgb-.5;
    vec3 aggregate=texture(fibre,ground*.81).rgb-.5;
    float stone=texture(fibre,ground*.21).b-.5;
    vec3 tableNormal=normalize(vec3(.28*fine.xy+.16*aggregate.xy,1.));
    vec3 clay=vec3(.369,.36,.33)*(1.+.16*fine.z+.21*aggregate.z+.15*stone);
    float pores=smoothstep(.16,.40,-aggregate.z-.36*fine.z);
    clay*=1.-.44*pores;
    vec3 table=surface(clay,tableNormal,view,L,.94,key)*shadow(ground,L,px);
    vec3 cut=vec3(.49,.455,.409)*(.74+.24*dot(normalize(top+.001),L.xy)+.21*micro.z);
    result=mix(mix(table,cut,sideMask),paper,sheetMask);
  }
  if(blend>0.)result=mix(result,gallery(ground,raySlope,view,px,paper,sheetMask),blend);
  // A small highlight shoulder preserves detail in white areas.
  result=min(result,vec3(.88))+.12*(1.-exp(-max(result-.88,vec3(0.))/.12));
  float vignette=1.-.16*min(1.,dot(screen,screen));
  float textureGrain=(micro.y+tooth.z)*.036+(random(gl_FragCoord.xy)-.5)*.024;
  color=vec4(pow(clamp(result*vignette,.0,1.),vec3(1./2.2)) + textureGrain,1.);
}
