#version 300 es
precision highp float;
in vec2 uv;
uniform sampler2D paperMap;
uniform sampler2D hideMap;
uniform vec2 tileWidth;
uniform vec2 size;
uniform vec4 face;  // leather board or rising letter, in CSS pixels
uniform float lip;  // distance to the top fold, zero on the ledger
uniform vec2 lamp;
out vec4 color;

// Two central differences turn the relief of the stock into a surface normal.
// Coordinates use the paper's local frame, not a grain that follows the light.
vec2 slope(sampler2D heights, vec2 p, float width) {
  vec2 texels = vec2(textureSize(heights, 0));
  vec2 st = p / (width * texels / texels.x);
  vec2 d = 1. / texels;
  return vec2(texture(heights, st - vec2(d.x,0.)).r - texture(heights, st + vec2(d.x,0.)).r,
              texture(heights, st - vec2(0.,d.y)).r - texture(heights, st + vec2(0.,d.y)).r);
}

void main() {
  vec2 p = uv * size;
  vec2 local = p - face.xy;
  bool inside = all(greaterThanEqual(local,vec2(0.))) && all(lessThan(local,face.zw));
  bool letter = lip > 0.;
  bool leather = !letter && inside;
  vec2 bend = vec2(0.);
  float seam = 0.;
  bool red = false;
  if (letter) {
    // The two side gussets tuck under the bottom fold. Their angles and the
    // moving letter's bounds match the clipped faces in the envelope.
    float triangle = 1. - abs(2.*uv.x - 1.);
    float y = (p.y-lip)/(size.y-lip);
    float crease = y - .60*triangle;
    float base = y - (1. - .44*triangle);
    red = !inside || crease > 0. || base > 0.;
    if (!inside && p.y < lip * (1.-triangle)) {
      color = vec4(0.);
      return;
    }
    if (red) {
      bend = base > 0. ? vec2(0.,-.23) : vec2(sign(uv.x-.5)*.24,.08);
      local = p - vec2(0.,lip);
      if (base > 0.) local.y += 64.;
      if (p.y < lip) {
        local = p;
        bend = vec2(0.,.22);
      }
      if (y > .42)
        seam = .065 * exp(-abs(base)*110.) - .035 * exp(-abs(base+.01)*26.);
    } else {
      // Occlusion in the narrow gap between the side folds and the card.
      seam = -.08 * exp(-abs(crease)*37.);
    }
  } else {
    bool vertical = face.z < size.x*.9;
    vec2 axis = vertical ? vec2(1.,0.) : vec2(0.,1.);
    float spine = dot(p - face.zw,axis);
    bend = axis * sign(-spine) * .48 * exp(-abs(spine)*.037);
    if (!leather) local = p - axis * dot(face.zw,axis);
  }

  vec2 grain = leather ? slope(hideMap,local,tileWidth.y) : slope(paperMap,local,tileWidth.x);
  vec3 normal = normalize(vec3(bend + grain * (leather ? 1.15 : .94),1.));
  float reach = min(size.x,1100.) * (letter ? .74 : .57);
  vec3 ray = vec3((lamp-p)/reach,.74);
  vec3 L = normalize(ray);
  vec3 H = normalize(L + vec3(0.,0.,1.));
  float attenuation = 1. / (.6+dot(ray,ray));
  float diffuse = max(0.,dot(normal,L)) * attenuation;
  float sheen = pow(max(0.,dot(normal,H)),leather ? 30. : 12.) * attenuation;
  float gloss = leather ? .19 : (red ? .061 : .014);
  float energy = (leather ? .127 : (red ? .146 : .091)) * diffuse + gloss * sheen;

  // Hard-light's neutral value is 50% grey. Preserve the original inks, with
  // a restrained amber key and a cooler, lower-intensity fill in the shadows.
  vec3 shade = vec3(energy) * vec3(1.,.714,.438) + seam;
  shade -= leather ? vec3(.053,.037,.022) : (red ? vec3(.066,.047,.03) : vec3(.043,.044,.049));
  color = vec4(.5 + shade,1.);
}
