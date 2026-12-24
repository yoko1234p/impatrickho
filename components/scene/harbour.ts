const vertex = `#version 300 es
void main(){
  vec2 point=vec2(float((gl_VertexID<<1)&2),float(gl_VertexID&2));
  gl_Position=vec4(2.*point-1.,0.,1.);
}`

const fragment = `#version 300 es
precision highp float;
out vec4 color;
uniform vec2 dim;
uniform vec4 pose; // loop, depth, light, tilt
uniform float columns;
const float TAU=6.283185307;
float sat(float v){return clamp(v,0.,1.);}
float glow(float d, float width){ float v=d/width; return 1./(1.+v*v);}
float bell(float d, float width){float v=d/width;return exp(-v*v);}
vec3 room(vec2 p,float t,float wine){
    // Cylindrical softboxes reflected by two rippled strips of brass and smoked metal.
    float x=p.x;
    float z=sin(t-3.6*x+.55*sin(t+1.8*x));
    float k=sin(t*2.+4.1*x);
    float y=p.y-.01*sin(t+8.0*x);
    float h=.285+.087*z+.052*k+.072*(wine-.5);
    float curve=(y-h)*(.9+.21*sin(6.*x-t));
    float second=curve+.083+.052*sin(3.*x+2.*t);
    float movement=.5+.5*cos(4.2*x+t);
    float fire=.5+.5*cos(5.9*x-2.*t);
    float local=smoothstep(-.53,.64,x-.45*sin(t-.5));
    float hue=sat(.65*wine+.6*local-.11+.09*sin(3.*t+x*8.));
    vec3 ink=vec3(.006,.009,.017);
    vec3 blue=mix(vec3(.018,.13,.39),vec3(.17,.57,.84),fire);
    vec3 carmine=mix(vec3(.32,.005,.03),vec3(.89,.065,.065),fire);
    vec3 silk=mix(blue,carmine,hue);
    vec3 edge=mix(vec3(.56,.8,1.),vec3(1.,.71,.4),hue);
    vec3 gold=vec3(1.,.62,.28);
    vec3 cold=vec3(.125,.3,.41);
    float spot=bell(sin(2.9*x-t-.7),.47);
    float hot=.12+1.6*spot*spot+.48*movement;
    float broad=bell(curve-.011,.077);
    vec3 a=ink;
    a+=silk*glow(curve,.134)*(.14+.42*movement);
    a+=silk*(.38+1.3*fire)*broad;
    a+=edge*(.13+.46*spot)*glow(curve-.019,.043);
    a+=mix(cold,gold,hue)*hot*glow(curve-.005,.012);
    a+=edge*(.34+hot*1.47)*glow(curve,.0026);
    a+=edge*.34*glow(curve-.015-.006*sin(9.*x-t),.0011);
    a*=1.-.84*bell(second,.022+.024*movement);
    a+=silk*.33*glow(second+.049,.068);
    a+=gold*(.32+.93*movement)*glow(second+.038,.0046);
    a+=gold*hot*glow(second+.04,.0018);
    a+=edge*.54*bell(curve-.094,.012)*(.21+.79*fire);
    a+=vec3(.98,.45,.19)*glow(curve-.17-.033*cos(4.*x+t),.009)*spot*.59;
    return a;
}
void main(){
    vec2 uv=gl_FragCoord.xy/dim;
    float x=uv.x;
    float y=uv.y;
    float t=pose.x*TAU;
    float wine=pose.z;
    vec3 light=vec3(0.);
    if(y<.63) {
        float amp=pose.y;
        float count=columns;
        float u=x*count;
        float f=fract(u)*2.-1.;
        float i=(floor(u)+.5)/count;
        float roundness=sin(f*1.08);
        float wave=cos(t*2.-i*7.5+1.65+pose.w);
        // The rounded front of each rib shares the same stock glass (IOR 1.49).
        float dx=amp*(.56*roundness+.13*f*pow(abs(f),6.));
        float dy=amp*(.20*wave+.087*roundness*sin(i*8.1+t+y*6.)+.066*sin(t+8.*i));
        vec3 N=normalize(vec3(dx,dy,1.));
        vec3 ray=normalize(vec3((x-.5)*.30,(y-.27)*.075,-1.));
        vec3 T=refract(ray,N,1./1.49);
        vec3 R=reflect(ray,N);
        float fres=.039+.961*pow(max(0.,1.-sat(-dot(ray,N))),5.);
        vec2 origin=vec2((x-.5)*1.72,y);
        vec2 q=origin+T.xy/abs(T.z)*.99;
        q.y+=amp*(.049*wave+.022*roundness+.026*(1.-f*f)*cos(5.*i-t));
        q.x+=pose.w*.07;
        light=room(q,t,wine)*(1.-fres);
        float halo=(light.r+light.b)*.5*amp*.028;
        light+=vec3(halo*roundness,0.,-halo*roundness);
        float side=R.x+.15*cos(t+.1)+.32*sin(R.y+t);
        float band=glow(side-.72,.054)+glow(side+.63,.085);
        vec3 pink=vec3(1.,.66,.43);
        vec3 reflected=mix(vec3(.36,.62,.87),pink,wine)*band;
        float seam=1.-abs(f);
        float boundary=glow(seam,.010);
        float gold=.18+.82*sat(.58+.63*cos(4.*i+t*2.));
        light+=reflected*amp*(.13+fres)*(.29+length(light)*.4);
        light*=1.-amp*(.16*pow(abs(f),4.)+.35*boundary);
        light+=amp*(vec3(1.,.81,.62)*glow(seam-.014,.007)*(.22+.48*gold)+reflected*.075)*bell(y-.32,.25);
    }
    // A soft pool of light above the water keeps the title calm.
    vec3 stage=mix(vec3(.028,.041,.067),vec3(.077,.014,.023),wine);
    stage+=mix(vec3(.008,.06,.085),vec3(.086,.007,.006),wine)*bell(x-.49-.14*sin(t),.34)*bell(y-.5,.40);
    float reveal=(1.-smoothstep(.44,.63,y))*smoothstep(-.05,.23,y);
    light=1.-exp(-light*1.10);
    vec3 screen=stage+light*reveal;
    screen*=.78+.22*bell(x-.5,.55);
    float noise=fract(52.982*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))))-.5;
    color=vec4(screen+.018*noise,1.);
}`

/** The web chapter and the film titles share the same light rig. */
export function harbour(canvas: HTMLCanvasElement) {
  const gl = canvas.getContext('webgl2', {
    alpha: false,
    antialias: false,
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
  gl.useProgram(program)
  const dim = gl.getUniformLocation(program, 'dim')
  const pose = gl.getUniformLocation(program, 'pose')
  const columns = gl.getUniformLocation(program, 'columns')
  return {
    resize(width: number, height: number, flutes: number) {
      if (canvas.width !== width) canvas.width = width
      if (canvas.height !== height) canvas.height = height
      gl.viewport(0, 0, width, height)
      gl.uniform2f(dim, width, height)
      gl.uniform1f(columns, flutes)
    },
    draw(phase: number, depth: number, wine: number, pan: number) {
      gl.uniform4f(pose, phase, depth, wine, pan)
      gl.drawArrays(gl.TRIANGLES, 0, 3)
    },
    dispose() {
      gl.deleteProgram(program)
    },
  }
}
