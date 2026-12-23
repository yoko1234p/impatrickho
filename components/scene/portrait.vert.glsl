#include <morphtarget_pars_vertex>

uniform vec3 pigment;
varying vec3 base;
varying vec3 eye;
varying vec3 norm;
varying vec2 st;
void main() {
  vec3 transformed = position;
  vec3 objectNormal = normal;
  #include <morphtarget_vertex>
  #include <morphnormal_vertex>
  vec4 view = modelViewMatrix * vec4(transformed, 1.);
  gl_Position = projectionMatrix * view;
  norm = normalize(normalMatrix * objectNormal);
  eye = -view.xyz;
  base = color.rgb * pigment;
  st = uv;
}
