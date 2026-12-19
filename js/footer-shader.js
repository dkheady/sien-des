import * as THREE from "three";

// Looping halftone/dither "ink" animation for the footer.
const frag = /* glsl */ `
  precision highp float;
  uniform float uTime; uniform vec2 uRes; uniform vec2 uMouse;
  varying vec2 vUv;
  vec3 mod289(vec3 x){return x-floor(x*(1./289.))*289.;}
  vec2 mod289(vec2 x){return x-floor(x*(1./289.))*289.;}
  vec3 permute(vec3 x){return mod289(((x*34.)+1.)*x);}
  float snoise(vec2 v){
    const vec4 C=vec4(.211324865405187,.366025403784439,-.577350269189626,.024390243902439);
    vec2 i=floor(v+dot(v,C.yy)); vec2 x0=v-i+dot(i,C.xx);
    vec2 i1=(x0.x>x0.y)?vec2(1.,0.):vec2(0.,1.);
    vec4 x12=x0.xyxy+C.xxzz; x12.xy-=i1; i=mod289(i);
    vec3 p=permute(permute(i.y+vec3(0.,i1.y,1.))+i.x+vec3(0.,i1.x,1.));
    vec3 m=max(.5-vec3(dot(x0,x0),dot(x12.xy,x12.xy),dot(x12.zw,x12.zw)),0.); m=m*m; m=m*m;
    vec3 x=2.*fract(p*C.www)-1.; vec3 h=abs(x)-.5; vec3 ox=floor(x+.5); vec3 a0=x-ox;
    m*=1.79284291400159-.85373472095314*(a0*a0+h*h);
    vec3 g; g.x=a0.x*x0.x+h.x*x0.y; g.yz=a0.yz*x12.xz+h.yz*x12.yw; return 130.*dot(m,g);
  }
  float bayer4(vec2 p){
    ivec2 q=ivec2(mod(p,4.));
    int i=q.x+q.y*4;
    float b[16]; b[0]=0.;b[1]=8.;b[2]=2.;b[3]=10.;b[4]=12.;b[5]=4.;b[6]=14.;b[7]=6.;b[8]=3.;b[9]=11.;b[10]=1.;b[11]=9.;b[12]=15.;b[13]=7.;b[14]=13.;b[15]=5.;
    for(int k=0;k<16;k++){ if(k==i) return b[k]/16.; }
    return 0.;
  }
  void main(){
    vec2 uv=vUv; vec2 p=uv*vec2(uRes.x/uRes.y,1.);
    float t=uTime*.12;
    float n=snoise(p*1.1+vec2(t,-t*.6))*.55+snoise(p*2.3-vec2(t*1.3,t*.4))*.3+snoise(p*4.7+t)*.15;
    float d=distance(uv,uMouse); n+= .35*exp(-d*d*18.);
    float band=smoothstep(.0,.9,uv.y*1.3+n*.7+.2);
    float v=1.-band;
    vec2 cell=floor(gl_FragCoord.xy/3.);
    float on=step(bayer4(cell),v*.95);
    vec3 ink=vec3(.059,.055,.047); vec3 cream=vec3(.92,.898,.855); vec3 acc=vec3(1.,.353,.122);
    vec3 col=mix(ink,cream,on);
    col=mix(col,acc,on*smoothstep(.75,1.,v)*.0);
    gl_FragColor=vec4(col,1.);
    #include <colorspace_fragment>
  }
`;

export function initFooterShader(canvas, { reduced }) {
  if (!canvas) return;
  let renderer;
  try { renderer = new THREE.WebGLRenderer({ canvas, antialias: false }); } catch (e) { return; }
  renderer.setPixelRatio(1);
  const scene = new THREE.Scene();
  const cam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
  const uniforms = { uTime: { value: 0 }, uRes: { value: new THREE.Vector2(1, 1) }, uMouse: { value: new THREE.Vector2(0.5, -1) } };
  const mat = new THREE.ShaderMaterial({
    uniforms, fragmentShader: frag,
    vertexShader: "varying vec2 vUv; void main(){ vUv=uv; gl_Position=vec4(position,1.); }",
  });
  scene.add(new THREE.Mesh(new THREE.PlaneGeometry(2, 2), mat));
  const target = new THREE.Vector2(0.5, -1);
  canvas.parentElement.addEventListener("pointermove", (e) => {
    const b = canvas.getBoundingClientRect();
    target.set((e.clientX - b.left) / b.width, 1 - (e.clientY - b.top) / b.height);
  });
  canvas.parentElement.addEventListener("pointerleave", () => target.set(0.5, -1));
  const resize = () => {
    const w = canvas.clientWidth, h = canvas.clientHeight;
    renderer.setSize(w, h, false);
    uniforms.uRes.value.set(w, h);
  };
  new ResizeObserver(resize).observe(canvas);
  resize();
  let visible = false, raf = 0;
  const clock = new THREE.Clock();
  const frame = () => {
    raf = 0;
    if (!visible) return;
    uniforms.uTime.value = reduced ? 4 : clock.getElapsedTime() + 10;
    uniforms.uMouse.value.lerp(target, 0.06);
    renderer.render(scene, cam);
    if (!reduced) raf = requestAnimationFrame(frame);
  };
  new IntersectionObserver(([e]) => {
    visible = e.isIntersecting;
    if (visible && !raf) raf = requestAnimationFrame(frame);
  }).observe(canvas);
}
