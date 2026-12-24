#include <morphtarget_pars_vertex>

uniform vec3 pigment;
varying vec3 base;
varying vec3 eye;
varying vec3 norm;
varying vec2 st;
#ifdef FACE
uniform vec4 localSpace;
uniform vec3 pinch;
varying float pressure;
varying vec3 facePos;
#endif
void main() {
  vec3 transformed = position;
  vec3 objectNormal = normal;
  #include <morphtarget_vertex>
  #include <morphnormal_vertex>
  #ifdef FACE
    // meshopt packs positions into integers. Work in the head's local units so
    // expressions, surface details and the cheek drag all deform together.
    facePos=position*localSpace.w+localSpace.xyz;
    vec3 current=transformed*localSpace.w+localSpace.xyz;
    vec3 offset=current-vec3(.703*pinch.z,-.526,.864);
    vec3 grad=-2.*offset*vec3(7.4,13.65,2.2);
    float radial=exp(dot(offset,grad)*.5);
    // Fade out before the nostril and lip crease. Differentiate the mask
    // as well as the radial falloff for the deformed surface normal.
    float t=clamp((current.x*pinch.z-.221)/.328,0.,1.);
    float w=radial*t*t*(3.-2.*t);
    grad=grad*w+vec3(radial*pinch.z*6.*t*(1.-t)/.328,0.,0.);
    vec3 delta=vec3(pinch.xy,.36*length(pinch.xy));
    transformed+=delta*w/localSpace.w;
    objectNormal=normalize(objectNormal-grad*dot(objectNormal,delta)/max(.4,1.+dot(grad,delta)));
    pressure=w*smoothstep(.02,.34,length(pinch.xy));
  #endif
  vec4 view = modelViewMatrix * vec4(transformed, 1.);
  gl_Position = projectionMatrix * view;
  norm = normalize(normalMatrix * objectNormal);
  eye = -view.xyz;
  base = color.rgb * pigment;
  st = uv;
}
