uniform int surface;
uniform vec2 gaze;
uniform float gloss;
uniform float lights;
varying vec3 base;
varying vec3 eye;
varying vec3 norm;
varying vec2 st;

const vec3 honey = vec3(1., .49, .16);
const vec3 cream = vec3(1., .874, .637);
const vec3 cool = vec3(.39, .7, 1.);
float sat(float x) {return clamp(x, 0., 1.);}
float hot(vec3 n, vec3 h, float power) {return pow(sat(dot(n,normalize(h))),power);}
float spot(vec2 p, float r) {return 1.-smoothstep(r-.004,r+.004,length(p));}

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
  vec3 white = mix(vec3(.996,.879,.726),vec3(.468,.21,.122),sat(6.1*dot(p,p)+shadow*.83));
  vec3 lit = mix(inside,white,smoothstep(.116-edge,.116+edge,r))*(1.-.42*shadow);
  lit += vec3(.054,.058,.066)*spot((p-vec2(-.016,.079))*vec2(.84,1.86),.094);
  lit += cream*1.45*spot(p-vec2(-.033,.05),.0145);
  lit += vec3(1.)*.86*spot(p-vec2(-.008,.061),.0065);
  lit += vec3(.485,.214,.054)*spot(p-vec2(.045,-.042),.006);
  return lit;
}

void main() {
  vec3 n = normalize(norm) * (gl_FrontFacing?1.:-1.);
  vec3 v = normalize(eye);
  vec3 key = normalize(vec3(-.56+lights,.743,.749));
  vec3 fill = normalize(vec3(.73,.21,.66));
  vec3 rim = normalize(vec3(-.819,.633,-.474));
  vec3 back = normalize(vec3(.874,.21,-.493));
  float fresnel = pow(1.-sat(dot(n,v)),2.9);
  float left = sat(dot(n,rim));
  float right = sat(dot(n,back));
  float keyLight = sat(dot(n,key)*.69+.31);
  vec3 light = vec3(.146,.112,.119) + vec3(.871,.861,.824)*keyLight + vec3(.115,.114,.131)*sat(dot(n,fill));
  vec3 result = base*light + base*(left*honey+right*cool)*.78;
  float alpha = 1.;

  if (surface == 1) {
    // Skin has a broad warm highlight with a faint second lobe on the nose.
    result += base*vec3(.14,.038,.017)*(1.-keyLight);
    result += (hot(n,v+key,38.)*.081 + hot(n,v+key,183.)*.098)*cream;
    result += vec3(.083,.045,.029)*hot(n,v+fill,67.);
    result += (left*honey*.92 + right*vec3(1.,.52,.26)*.46)*(.29+fresnel);
    result += vec3(.891,.42,.15)*hot(n,v+rim,31.)*.645;
    result += honey*pow(left,2.35)*.69+cream*pow(right,3.2)*.28;
  } else if(surface == 2) {
    result = iris(st-.5);
  } else if(surface == 3) {
    // Anisotropic flow along each swept lock. Filter the fine grain at a distance.
    float f = st.x + .0026*sin(36.*st.x+7.*st.y)+.002*sin(26.*st.y+52.*st.x);
    float textureMix = 1.-smoothstep(.0016,.008,fwidth(f));
    float fibers = (.18*sin(348.*f)+.21*sin(591.*f+.1)+.14*sin(1131.*f))*textureMix;
    vec3 dx = dFdx(eye), dy = dFdy(eye);
    vec3 direction = normalize(dy*dFdx(st.x)-dx*dFdy(st.x)+vec3(1e-9));
    float strand = 1.-abs(dot(direction,normalize(v+key)));
    float halo = pow(strand,6.)*hot(n,key+v,6.);
    float gold = 1.27*pow(left,3.8)+1.462*hot(n,rim+v,48.);
    float silver = .63*pow(right,3.3)+.536*hot(n,back+v,57.);
    result *= 1.+fibers;
    result += (.068*halo + .037*hot(n,key+v,29.))*cream*(1.+1.41*fibers);
    float veil=gloss>.5?.21:1.;
    result += (honey*gold+vec3(.94,.557,.314)*silver)*(.48+.54*fibers)*veil;
    result += vec3(1.,.613,.28)*fresnel*sat(left+.6*right)*.68*veil;
  } else if(surface == 4 || surface == 5) {
    vec3 r=reflect(-v,n);
    float strip = smoothstep(.926,.967,abs(r.x+.251*r.y));
    float panel = smoothstep(.72,.742,r.y+.038*r.x);
    vec3 room = vec3(.18,.091,.078)+cream*(.39+panel*1.44+strip*2.62);
    result = base*room + (surface==4 ? .1*room : vec3(.0));
    result += cream*(hot(n,v+key,150.)+hot(n,v+fill,85.)*.71+hot(n,v+rim,148.)*2.);
    result += honey*left*fresnel;
  } else if(surface == 6) {
    vec3 r = reflect(-v,n);
    float beam = .116*smoothstep(.396,.41,abs(r.x+r.y*.31))*(.44+.56*sat(r.y*3.));
    alpha = .018+beam+.22*fresnel;
    result = mix(vec3(.58,.406,.298),vec3(.928,.852,.762),beam*7.);
  } else if(surface == 7) {
    float repeatCount = 76.;
    float rib = sin(st.x*6.28318*repeatCount)*(1.-smoothstep(.002,.008,fwidth(st.x)));
    result *= 1.+.39*rib;
    result += (.12*honey*left+.075*cool*right)*(.86+.2*rib);
  } else if(surface == 8) {
    // Soft woven suit with a glossier facing on the lapels.
    result += cream*hot(n,v+key,16.)*gloss;
    result += (honey*pow(left,2.1)+vec3(.859,.51,.37)*pow(right,2.7))*(.42+.41*fresnel);
    result += fresnel*vec3(.1,.064,.054);
  } else {
    result += cream*hot(n,v+key,62.)*gloss;
    result += honey*left*fresnel*.35;
  }
  gl_FragColor = vec4(result,alpha);
  #include <colorspace_fragment>
}
