import * as THREE from "three";

// Glowing abstract shapes for the motion graphics scene. World units are CSS pixels,
// so a timeline clip on the page can turn into a 3D shape in exactly the same spot.

const COLORS = [["#8f6bff", "#ff6ad5"], ["#2f9bff", "#5ef2ff"], ["#2fd27f", "#d8ff5e"], ["#ffb02e", "#ff5a1f"], ["#ff5a1f", "#ff3d8b"]];
const SLAB = ["#6b4bd6", "#2b6cb0", "#2f855a", "#b7791f"]; // timeline lane colours
const vert = `varying vec3 vN; varying vec3 vV; varying vec3 vP;
void main(){ vP = position; vec4 m = modelViewMatrix * vec4(position,1.); vN = normalize(normalMatrix*normal); vV = normalize(-m.xyz); gl_Position = projectionMatrix*m; }`;
const frag = `uniform vec3 a; uniform vec3 b; uniform float o; uniform float t; varying vec3 vN; varying vec3 vV; varying vec3 vP;
void main(){
  vec3 n = normalize(vN); if(!gl_FrontFacing) n = -n;
  float f = 1. - max(dot(n, normalize(vV)), 0.);
  float k = .5 + .5*sin(vP.y*3. + vP.x*2. + t*1.4);
  vec3 c = mix(a, b, clamp(f*.75 + k*.45 - .1, 0., 1.));
  float key = pow(max(dot(n, normalize(vec3(-.45,.75,.5))), 0.), 22.);
  c = c*(.5 + .5*max(dot(n, normalize(vec3(-.4,.8,.6))),0.)) + mix(a,b,.6)*pow(f,2.2)*1.15 + vec3(1.)*key*.75;
  gl_FragColor = vec4(c, o);
}`;

function glowTexture() {
  const c = document.createElement("canvas"); c.width = c.height = 128;
  const g = c.getContext("2d"), r = g.createRadialGradient(64, 64, 0, 64, 64, 64);
  r.addColorStop(0, "rgba(255,255,255,.75)"); r.addColorStop(0.3, "rgba(255,255,255,.28)"); r.addColorStop(0.65, "rgba(255,255,255,.06)"); r.addColorStop(1, "rgba(255,255,255,0)");
  g.fillStyle = r; g.fillRect(0, 0, 128, 128);
  return new THREE.CanvasTexture(c);
}
function helix() {
  const pts = []; for (let i = 0; i <= 60; i++) { const a = i / 60 * Math.PI * 5; pts.push(new THREE.Vector3(Math.cos(a) * 0.62, i / 60 * 2 - 1, Math.sin(a) * 0.62)); }
  return new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 120, 0.19, 14);
}
function blob() {
  const g = new THREE.IcosahedronGeometry(1, 24), p = g.attributes.position, v = new THREE.Vector3();
  for (let i = 0; i < p.count; i++) { v.fromBufferAttribute(p, i); v.multiplyScalar(1 + 0.16 * Math.sin(v.x * 3.2 + 1) * Math.cos(v.y * 2.7) + 0.12 * Math.sin(v.z * 4)); p.setXYZ(i, v.x, v.y, v.z); }
  g.computeVertexNormals(); return g;
}
function star() {
  const s = new THREE.Shape(); for (let i = 0; i <= 160; i++) { const a = i / 160 * Math.PI * 2, r = 0.82 + 0.2 * Math.cos(a * 8); i ? s.lineTo(Math.cos(a) * r, Math.sin(a) * r) : s.moveTo(Math.cos(a) * r, Math.sin(a) * r); }
  return new THREE.ExtrudeGeometry(s, { depth: 0.3, bevelSize: 0.14, bevelThickness: 0.14, bevelSegments: 8, bevelOffset: -0.1 }).center();
}

export function createShapes(canvas, { small = false } = {}) {
  const renderer = new THREE.WebGLRenderer({ canvas, alpha: true, antialias: !small, powerPreference: "high-performance" });
  renderer.setPixelRatio(Math.min(devicePixelRatio, small ? 1.5 : 2));
  const scene = new THREE.Scene(), cam = new THREE.PerspectiveCamera(32, 1, 10, 8000);
  const geos = [new THREE.TorusGeometry(0.72, 0.3, 32, 72), blob(), helix(), new THREE.CapsuleGeometry(0.42, 0.95, 14, 32), star(), new THREE.TorusKnotGeometry(0.6, 0.2, 140, 20), new THREE.SphereGeometry(0.85, 40, 28), new THREE.OctahedronGeometry(1, 0)];
  const box = new THREE.BoxGeometry(1, 1, 1), glow = glowTexture();
  const count = small ? 9 : 16, items = [];
  for (let i = 0; i < count; i++) {
    const [a, b] = COLORS[i % COLORS.length];
    const mat = new THREE.ShaderMaterial({ vertexShader: vert, fragmentShader: frag, transparent: true, side: THREE.DoubleSide, uniforms: { a: { value: new THREE.Color(a) }, b: { value: new THREE.Color(b) }, o: { value: 1 }, t: { value: 0 } } });
    const g = new THREE.Group(), shape = new THREE.Mesh(geos[i % geos.length], mat);
    const slab = new THREE.Mesh(box, new THREE.MeshBasicMaterial({ color: a, transparent: true }));
    const halo = new THREE.Sprite(new THREE.SpriteMaterial({ map: glow, color: a, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false }));
    g.add(halo, shape, slab); scene.add(g);
    items.push({ g, shape, slab, halo, mat, k: i * 2.399, size: [1, 0.62, 0.8, 0.5, 0.72, 0.9, 0.42, 0.55][i % 8] });
  }
  let W = 1, H = 1;
  const ss = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
  const lerp = (a, b, t) => a + (b - a) * t;

  return {
    count,
    resize(w, h) {
      W = w; H = h; renderer.setSize(w, h, false);
      cam.aspect = w / h; cam.position.z = h / 2 / Math.tan((cam.fov * Math.PI) / 360); cam.updateProjectionMatrix();
    },
    // burst 0..1: clips become shapes. gather 0..1: shapes form the phone. from: clip rects. phone: target rect.
    draw(t, { burst, gather, from, phone, focus }) {
      const unit = Math.min(W, H) * (small ? 0.16 : 0.13);
      items.forEach((it, i) => {
        const r = from[i % from.length], d = (i % 5) * 0.06;
        const go = ss(0.12 + d, 0.75 + d, burst), morph = ss(0.2 + d, 0.6 + d, burst), home = ss(d * 0.6, 0.7 + d, gather);
        // orbit: a loose, breathing ring around the focus point
        const a = it.k + t * 0.14 + burst * 1.2, rad = Math.sqrt((i + 0.6) / count) * 1.08;
        if (r.lane >= 0 && it.lane !== r.lane) { it.lane = r.lane; const [c1, c2] = COLORS[r.lane === 3 && i % 2 ? 4 : r.lane]; it.mat.uniforms.a.value.set(c1); it.mat.uniforms.b.value.set(c2); it.slab.material.color.set(SLAB[r.lane]); it.halo.material.color.set(c1); }
        const ox = (focus.x - W / 2) + Math.cos(a) * W * (small ? 0.38 : 0.33) * rad + Math.sin(t * 0.6 + i) * 14;
        const oy = -(focus.y - H / 2) + Math.sin(a) * H * (small ? 0.27 : 0.4) * rad + Math.cos(t * 0.7 + i * 2) * 14;
        const oz = Math.sin(i * 2.1) * unit * 1.4;
        const sx = r.x + r.w / 2 - W / 2, sy = H / 2 - (r.y + r.h / 2);
        let x = lerp(sx, ox, go), y = lerp(sy, oy, go) + Math.sin(go * Math.PI) * H * 0.08, z = lerp(0, oz, go);
        // gather onto the phone's outline
        const u = (i / count) * Math.PI * 2, px = phone.x + phone.w / 2 - W / 2 + Math.max(-1, Math.min(1, Math.cos(u) * 1.5)) * phone.w / 2, py = H / 2 - (phone.y + phone.h / 2) + Math.max(-1, Math.min(1, Math.sin(u) * 1.5)) * phone.h / 2;
        x = lerp(x, px, home); y = lerp(y, py, home); z = lerp(z, -unit, home);
        const keep = i % 3 === 0 ? 0.42 : 0; // a few small ones keep floating behind the phone
        const s = unit * it.size * lerp(lerp(0.2, 1, go), keep, home) * morph;
        it.g.position.set(x, y, z);
        it.shape.scale.setScalar(Math.max(0.001, s));
        it.shape.rotation.set(t * 0.5 + i, t * 0.38 + i * 2 + go * 4, t * 0.2);
        it.shape.visible = s > 0.5;
        it.mat.uniforms.t.value = t + i;
        it.slab.visible = morph < 0.99 && burst > 0;
        it.slab.scale.set(r.w * (1 - morph) + 1, r.h * lerp(1, 0.6, morph), lerp(1, 26, go));
        it.slab.rotation.set(go * 3, go * 4, go * (i % 2 ? 2 : -2));
        it.slab.material.opacity = ss(0, 0.1, burst) * (1 - ss(0.75, 1, morph));
        it.halo.scale.setScalar(s * 5.2);
        it.halo.material.opacity = 0.68 * morph * (0.8 + 0.2 * Math.sin(t * 1.6 + i));
      });
      renderer.render(scene, cam);
    },
  };
}
