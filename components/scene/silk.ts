// A shallow, pleated cloth mesh. Only the lower part of the cover needs a drawing buffer.
const vertex = `#version 300 es
precision highp float;
uniform vec4 pose;
uniform vec2 size;
out vec3 normal;
out vec3 surface;
out vec2 coord;

vec3 fold(vec2 uv){
  float u = uv.x;
  float d = 1.0-uv.y;
  float t = pose.x;
  float phase = .45*sin(t*.48) + pose.y*.25;
  float slope = 1.-smoothstep(-.24,.52,u);
  float right = smoothstep(.76,1.25,u);
  float roll = 1.08*slope + .86*right;
  float edge = .048+roll+(.07+.056*roll)*sin(6.8*u+phase+2.6)
             +.056*sin(17.*u-t*.45) + .042*pose.z + pose.w*.25;
  float line = 1.34-.19*abs(u-.54) + .12*sin(t*.24 + u*4.);
  float x = u + .02*d*sin(5.*u+phase);
  float y = edge - d * line;
  float turn = 7.*u + phase + 2.8*d + 1.15*sin(6.*u-.38*t)-.7*cos(d*7.+.46*t);
  float z = (.1+.22*roll)*sin(turn + .25*sin(.37*t)) +
            .061*cos(turn*2.2 + 1.3*sin(6.*u+.3*t))+
            .04*sin(22.*d+6.*u+t*.6);
  return vec3(x, y, z);
}
void main(){
  int n = gl_VertexID;
  coord = vec2(float(n%193)/192.,float(n/193)/64.);
  coord.x=coord.x*1.16-.08;
  vec3 p=fold(coord);
  float a = size.x/size.y;
  vec3 scale=vec3(a,1.,1.);
  vec3 tangent=(fold(coord+vec2(.0005,0))-p)*scale;
  vec3 across=(fold(coord+vec2(0,.0005))-p)*scale;
  normal=normalize(cross(tangent,across));
  surface=p*scale;
  gl_Position=vec4(2.*p.xy-1.,-p.z,1.);
}`

const fragment = `#version 300 es
precision highp float;
uniform vec4 pose;
in vec3 normal;
in vec3 surface;
in vec2 coord;
out vec4 outColor;
void main(){
  vec3 n=normalize(normal);
  vec3 eye=normalize(vec3(.24,-.32,3.)-surface*.14);
  vec3 light=normalize(vec3(-.53+.32*sin(pose.x*.52)+.18*pose.y,1.,.52));
  float diffuse=max(0.,dot(n,light));
  vec3 halfDir=normalize(light+eye);
  float sheen=pow(max(dot(halfDir,n),0.),16.);
  float gloss=pow(max(dot(halfDir,n),0.),64.);
  float rim=pow(1.-max(0.,dot(n,eye)),3.);
  float hem = smoothstep(.988,1.,coord.y);
  float piping = smoothstep(.996,1.,coord.y)*(.2+.8*sheen);
  // The warp and weft follow the cloth in UV space, down to the pixel limit.
  vec2 weave=vec2(coord.x*1520.,coord.y*846.);
  vec2 fibre=sin(weave)*(1.-smoothstep(vec2(1.1),vec2(3.12),fwidth(weave)));
  float satin=dot(fibre,vec2(.052,.024));
  vec3 dye = vec3(.107,.006,.037)+vec3(.32,.021,.043)*diffuse;
  dye+=vec3(.276,.075,.05)*sheen+vec3(.142,.075,.042)*gloss;
  dye+=vec3(.37,.105,.054)*(rim*.65+hem*.52);
  dye*=.7+.3*smoothstep(.0,.43,surface.y);
  dye*=1.+satin;
  dye+=vec3(.68,.43,.21)*piping;
  outColor=vec4(dye,1.);
}`

export function silk(canvas: HTMLCanvasElement) {
  const gl = canvas.getContext('webgl2', {
    alpha: true,
    antialias: true,
    depth: false,
    powerPreference: 'low-power',
  })
  if (!gl) return
  const program = gl.createProgram()
  if (!program) return
  for (const [type, source] of [
    [gl.VERTEX_SHADER, vertex],
    [gl.FRAGMENT_SHADER, fragment],
  ] as const) {
    const shader = gl.createShader(type)
    if (!shader) {
      gl.deleteProgram(program)
      return
    }
    gl.shaderSource(shader, source)
    gl.compileShader(shader)
    gl.attachShader(program, shader)
    gl.deleteShader(shader)
  }
  gl.linkProgram(program)
  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) {
    gl.deleteProgram(program)
    return
  }
  const faces = new Uint16Array(192 * 64 * 6)
  let k = 0
  for (let y = 0; y < 64; y++)
    for (let x = 0; x < 192; x++) {
      const a = y * 193 + x
      faces.set([a, a + 1, a + 193, a + 193, a + 1, a + 194], k)
      k += 6
    }
  const buffer = gl.createBuffer()
  gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, buffer)
  gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, faces, gl.STATIC_DRAW)
  gl.useProgram(program)
  const pose = gl.getUniformLocation(program, 'pose')
  const size = gl.getUniformLocation(program, 'size')
  function resize() {
    const ratio = Math.min(devicePixelRatio, 1.6, 1880 / canvas.clientWidth)
    canvas.width = Math.max(1, Math.round(canvas.clientWidth * ratio))
    canvas.height = Math.max(1, Math.round(canvas.clientHeight * ratio))
    gl!.viewport(0, 0, canvas.width, canvas.height)
    gl!.uniform2f(size, canvas.width, canvas.height)
  }
  return {
    resize,
    draw(t: number, x: number, y: number, scroll: number) {
      gl.clear(gl.COLOR_BUFFER_BIT)
      gl.uniform4f(pose, t, x, y, scroll)
      gl.drawElements(gl.TRIANGLES, faces.length, gl.UNSIGNED_SHORT, 0)
    },
    dispose() {
      gl.deleteBuffer(buffer)
      gl.deleteProgram(program)
    },
  }
}
