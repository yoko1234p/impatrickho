uniform int surface;
uniform vec2 gaze;
uniform float closure;
#ifdef FACE
varying vec3 facePos;
varying float pressure;
uniform float grin;
uniform bool hasDecals;
uniform sampler2D decal;
#endif
uniform float gloss;
uniform vec2 lights;
varying vec3 base;
varying vec3 eye;
varying vec3 norm;
varying vec2 st;

const vec3 honey = vec3(1., .575, .238);
const vec3 cream = vec3(1., .874, .637);
const vec3 cool = vec3(.415, .695, 1.);
float sat(float x) {return clamp(x, 0., 1.);}
float hot(vec3 n, vec3 h, float power) {return pow(sat(dot(n,normalize(h))),power);}
float spot(vec2 p, float r) {
  float d = length(p);
  float aa = max(.003, fwidth(d)*.64);
  return 1.-smoothstep(r-aa,r+aa,d);
}

// A small corneal window reflects the key light without moving with the pupil.
vec3 iris(vec2 p) {
  vec2 d = p-gaze;
  float r = length(d);
  float edge = max(.001, fwidth(r)*.72);
  float a = atan(d.y,d.x);
  float filaments = sin(57.*a+sin(a*16.)+22.*r)*.15+sin(85.*a)*.13;
  vec3 root = vec3(.017,.0055,.004);
  vec3 brown = mix(vec3(.073,.018,.0075),vec3(.38,.129,.035),sat(.24-d.y*6.+filaments));
  vec3 inside = mix(root,brown,smoothstep(.07-edge,.079+edge,r)*(1.-smoothstep(.094,.113,r)));
  inside += vec3(.09,.042,.022)*smoothstep(.04,.118,r)*sat(-d.y*7.);
  float shadow = smoothstep(-.034,.125,p.y+.69*p.x*p.x);
  vec3 white = mix(vec3(.99,.912,.82),vec3(.41,.247,.196),sat(5.9*dot(p,p)+shadow*.79));
  vec3 lit = mix(inside,white,smoothstep(.116-edge,.116+edge,r))*(1.-.42*shadow);
  lit += vec3(.037,.046,.062)*spot((p-vec2(-.016,.079))*vec2(.88,1.92),.092);
  lit += cream*1.45*spot(p-vec2(-.033,.05),.0145);
  lit += vec3(1.)*.86*spot(p-vec2(-.008,.061),.0065);
  lit += vec3(.485,.214,.054)*spot(p-vec2(.045,-.042),.006);
  return lit;
}

void main() {
  vec3 n = normalize(norm) * (gl_FrontFacing?1.:-1.);
  vec3 v = normalize(eye);
  vec3 key = normalize(vec3(-.56+lights.x,.743,.749));
  vec3 fill = normalize(vec3(.73,.21,.66));
  vec3 rim = normalize(vec3(-.819,.633+lights.y,-.474-lights.y*.47));
  vec3 back = normalize(vec3(.874,.21-lights.y,-.493+lights.y*.48));
  float fresnel = pow(1.-sat(dot(n,v)),2.9);
  float left = sat(dot(n,rim));
  float right = sat(dot(n,back));
  float keyLight = sat(dot(n,key)*.69+.31);
  vec3 light = vec3(.146,.112,.119) + vec3(.871,.861,.824)*keyLight + vec3(.115,.114,.131)*sat(dot(n,fill));
  vec3 result = base*light + base*(left*honey+right*cool)*.78;
  float alpha = 1.;

  if (surface == 1) {
    // A warm softbox above the stage and cool fill from the harbour.
    // The back lights only reach the outline, never the bridge of the nose.
    float contour = 1.;
    #ifdef FACE
      contour = smoothstep(.48,1.02,abs(facePos.x)+.13*abs(facePos.y));
    #endif
    float wrap = sat(dot(n,key)*.61+.39);
    vec3 softbox = vec3(.145,.145,.175) + vec3(.863,.831,.78)*wrap;
    softbox += vec3(.088,.158,.238)*sat(dot(n,fill));
    result = base*(softbox+vec3(.135,.033,.016)*(1.-wrap));
    result += vec3(.05,.022,.016)*(1.-wrap);
    result += (hot(n,v+key,25.)*.065 + hot(n,v+key,103.)*.034)*vec3(1.,.886,.79);
    result += vec3(.042,.045,.058)*hot(n,v+fill,51.);
    vec3 warmEdge = honey*(.48*left+.33*hot(n,v+rim,25.));
    vec3 blueEdge = cool*(.39*right+.2*hot(n,v+back,26.));
    result += (warmEdge+blueEdge)*contour*(.45+.76*fresnel);
    vec3 peak = max(result-.77, vec3(0.));
    result += peak/(1.+3.8*peak)-peak;
  } else if(surface == 2) {
    vec2 p = st-.5;
    float u = (abs(p.x+.417)-.424)/.265;
    float closed = .016*u+.009*u*u-.008-.024*max(0.,1.-u*u);
    p.y = mix(p.y,closed,closure);
    result = iris(p);
  } else if(surface == 3) {
    // Anisotropic flow along each swept lock. Filter the fine grain at a distance.
    float f = st.x + .0026*sin(36.*st.x+7.*st.y)+.002*sin(26.*st.y+52.*st.x);
    float textureMix = 1.-smoothstep(.0013,.0065,fwidth(f));
    float fibers = (.09*sin(348.*f)+.104*sin(591.*f+.1)+.062*sin(1131.*f))*textureMix;
    float strand = st.y+.032*sin(st.x*9.);
    float halo = (.65+.35*pow(abs(sin(strand*7.56-.3)),3.))*hot(n,key+v,6.);
    float gold = .78*pow(left,3.1)+.86*hot(n,rim+v,36.);
    float silver = .49*pow(right,2.9)+.57*hot(n,back+v,34.);
    // Thin flyaways share the reflection of the lock below.
    float fine = step(.5,gloss);
    result = result*(.94+fibers)+vec3(.006,.004,.006)+fine*vec3(.009,.006,.004);
    result += (.044*halo+.017*hot(n,key+v,21.))*vec3(1.,.723,.556)*(1.+fibers);
    result += cool*hot(n,fill+v,15.)*.026;
    result += (honey*gold+cool*silver)*(.48+.32*fibers)*(1.-fine*.49);
    result += (honey*left+cool*right)*fresnel*(.39-.18*fine);
  } else if(surface == 4 || surface == 5) {
    vec3 r=reflect(-v,n);
    float strip = smoothstep(.84,.978,abs(r.x+.25*r.y-.62*lights.y));
    float panel = smoothstep(.59,.79,r.y+.038*r.x);
    vec3 room = vec3(.165,.102,.085)+cream*(.35+panel*1.21+strip*2.23);
    result = base*room + (surface==4 ? .1*room : vec3(.009,.007,.008));
    result += cream*(hot(n,v+key,92.)+.85*hot(n,v+rim,87.));
    result += cool*hot(n,v+fill,74.)*.56;
    result += (honey*left+cool*right)*fresnel*.78;
  } else if(surface == 6) {
    vec3 r = reflect(-v,n);
    float strip = abs(r.x+r.y*.31-lights.y*.86);
    float beam = .105*smoothstep(.31,.53,strip)*(.4+.6*sat(r.y*2.7));
    float windowLight = (1.-smoothstep(.006,.054,abs(strip-.425)))*smoothstep(.02,.28,r.y);
    alpha = .012+beam+.19*fresnel+(.085+.22*abs(lights.y))*windowLight;
    result = mix(vec3(.67,.79,.94),vec3(.95,.847,.721),sat(.45-r.x));
  } else if(surface == 7) {
    float repeatCount = 76.;
    float rib = sin(st.x*6.28318*repeatCount)*(1.-smoothstep(.002,.008,fwidth(st.x)));
    result *= vec3(.8,1.,1.36)*(1.+.37*rib);
    result += (.106*honey*left+.084*cool*right)*(.86+.2*rib);
  } else if(surface == 8) {
    // The velvet absorbs the key. Its satin facing picks out a long,
    // narrow reflection. Filter the twill before it becomes subpixel.
    float thread = (st.x*.53+st.y)*1420.;
    float twill = sin(thread)*(1.-smoothstep(.75,2.85,fwidth(thread)));
    result = base*light*vec3(.47,.92,1.65)*(1.+.115*twill);
    result += vec3(.79,.855,1.)*hot(n,v+key,23.)*gloss*(1.+.09*twill);
    result += (honey*pow(left,2.1)+cool*pow(right,2.7))*(.28+.42*fresnel);
    result += fresnel*vec3(.054,.056,.071);
  } else if(surface == 10) {
    result = base*light+vec3(.04,.009,.006);
  } else if(surface==9) {
    float f=st.x-.11*st.y+.14*st.x*st.y+.008*sin(5.1*st.y+13.*st.x);
    float hair=(.19*sin(f*287.)+.12*sin(f*193.))*(1.-smoothstep(.005,.02,fwidth(f)));
    result=result*(1.+hair)+hot(n,key+v,28.)*vec3(.019,.009,.006);
  } else {
    result += cream*hot(n,v+key,62.)*gloss;
    result += honey*left*fresnel*.35;
  }
  #ifdef LID
    alpha=(1.-smoothstep(.22,.87,st.y))*smoothstep(0.,.095,min(st.x,1.-st.x));
  #endif
  #ifdef FACE
    // Follow the smile's rest curve even as the corners lift. The derivative
    // keeps the lip line continuous at small display sizes.
    vec2 lip=vec2(facePos.x/.372,facePos.y+.842);
    float t=min(1.,abs(lip.x));
    float line=.036*pow(t,2.85)+.007*lip.x-.006*exp(-pow(abs((t-.37)/.22),2.));
    float d=abs(lip.y-line);
    float aa=max(.004,.72*fwidth(lip.y-line));
    float width=.006+.003*(1.-t);
    float shade=1.-smoothstep(width-aa,width+aa+.006,d);
    float depth=smoothstep(.39,.83,facePos.z)*(1.-smoothstep(.925,1.075,abs(lip.x)));
    // The same lip rings wrap around the teeth when the jaw opens.
    float inside = (1.-smoothstep(.002,.011,d)) * (1.-smoothstep(.82,1.,t));
    result=mix(result,vec3(.079,.018,.018),shade*depth*.74);
    result=mix(result,vec3(.054,.007,.011),inside * depth * smoothstep(0.,.32,grin));
    result=mix(result,result*vec3(1.22,.53,.5),pressure);
    if(hasDecals) {
      vec4 badge=texture2D(decal,facePos.xy*.5+.5);
      vec3 enamel=badge.rgb*mix(vec3(1.),light,.42)+cream*hot(n,v+key,80.)*.139;
      result=mix(result,enamel,badge.a*smoothstep(.16,.55,facePos.z));
    }
  #endif
  gl_FragColor = vec4(result,alpha);
  #include <colorspace_fragment>
}
