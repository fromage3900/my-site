/**
 * MELODIA INTERACTIVE THREE.JS TECHNICAL ART SHOWCASE
 * Four real-time custom-GLSL WebGL scenes demonstrating procedural worldbuilding,
 * Chladni cymatic math, iridescent couture & 4-layer optical parallax shaders,
 * and real-world European/Faroese GIS elevation visualization.
 */
(function (window, document) {
  'use strict';

  var DEM_URL = 'assets/karma-2026/five_world_dems.json';

  var CHLADNI_PRESETS = {
    faraway:  { n: 3, m: 5, amp: 0.95, seam: 0.85, irid: 0.78, label: 'Faraway Canon (3,5)' },
    lydian:   { n: 4, m: 7, amp: 0.82, seam: 0.92, irid: 0.90, label: 'Lydian Dawn (4,7)' },
    marais:   { n: 5, m: 6, amp: 0.70, seam: 0.76, irid: 0.65, label: 'Marais Bloom (5,6)' },
    orrery:   { n: 3, m: 7, amp: 1.05, seam: 0.95, irid: 1.00, label: 'Celestial Orrery (3,7)' }
  };

  var COUTURE_PRESETS = {
    nacre:    { base: [0.95, 0.88, 0.96], accent: [0.95, 0.68, 0.82], deep: [0.20, 0.14, 0.34], irid: 0.90, parallax: 0.65, sparkle: 0.85, cel: 0.58 },
    nebula:   { base: [0.36, 0.24, 0.66], accent: [0.54, 0.86, 0.98], deep: [0.06, 0.05, 0.16], irid: 0.85, parallax: 1.00, sparkle: 1.00, cel: 0.42 },
    sakura:   { base: [0.98, 0.76, 0.84], accent: [0.96, 0.82, 0.46], deep: [0.32, 0.14, 0.28], irid: 0.72, parallax: 0.48, sparkle: 0.75, cel: 0.74 },
    obsidian: { base: [0.16, 0.14, 0.24], accent: [0.85, 0.68, 0.34], deep: [0.04, 0.03, 0.08], irid: 0.96, parallax: 0.85, sparkle: 0.95, cel: 0.66 }
  };

  // =========================================================================
  // GLSL SHADER LIBRARY
  // =========================================================================
  var CHLADNI_VERT = [
    'uniform float uTime;',
    'uniform float uModeN;',
    'uniform float uModeM;',
    'uniform float uAmp;',
    'varying vec2 vUv;',
    'varying float vChladni;',
    'varying float vHeight;',
    'varying vec3 vNormalW;',
    'varying vec3 vWorldPos;',
    '',
    'float chladni(vec2 p, float n, float m) {',
    '  float pi = 3.14159265;',
    '  return cos(n * pi * p.x) * cos(m * pi * p.y) - cos(m * pi * p.x) * cos(n * pi * p.y);',
    '}',
    '',
    'float evalDisp(vec2 uv) {',
    '  vec2 q = uv * 2.0 - 1.0;',
    '  float r = length(q);',
    '  float mask = smoothstep(1.38, 0.25, r);',
    '  float f = chladni(uv, uModeN, uModeM);',
    '  float pleat = sin(uv.x * 18.0 + uv.y * 8.0 + uTime * 0.55) * 0.12;',
    '  float dome = exp(-r * r * 1.15) * 0.55;',
    '  return (abs(f) * 0.62 + pleat + dome) * uAmp * mask;',
    '}',
    '',
    'void main() {',
    '  vUv = uv;',
    '  float eps = 0.008;',
    '  float h = evalDisp(uv);',
    '  float hx = evalDisp(uv + vec2(eps, 0.0));',
    '  float hz = evalDisp(uv + vec2(0.0, eps));',
    '  vChladni = chladni(uv, uModeN, uModeM);',
    '  vHeight = h;',
    '  vec3 displaced = position + vec3(0.0, h, 0.0);',
    '  vec3 nLocal = normalize(vec3((h - hx) / (eps * 9.0), 1.0, (h - hz) / (eps * 9.0)));',
    '  vNormalW = normalize(mat3(modelMatrix) * nLocal);',
    '  vec4 wp = modelMatrix * vec4(displaced, 1.0);',
    '  vWorldPos = wp.xyz;',
    '  gl_Position = projectionMatrix * viewMatrix * wp;',
    '}'
  ].join('\n');

  var CHLADNI_FRAG = [
    'uniform float uTime;',
    'uniform float uSeamGlow;',
    'uniform float uIridescence;',
    'uniform int uPassMode;', // 0=Beauty, 1=Toon, 2=Normals, 3=ChladniField, 4=Wireframe
    'varying vec2 vUv;',
    'varying float vChladni;',
    'varying float vHeight;',
    'varying vec3 vNormalW;',
    'varying vec3 vWorldPos;',
    '',
    'vec3 thinFilm(float f) {',
    '  return 0.55 + 0.45 * cos(6.28318 * (f * 1.1 + vec3(0.0, 0.22, 0.48)));',
    '}',
    '',
    'void main() {',
    '  vec3 N = normalize(vNormalW);',
    '  vec3 V = normalize(cameraPosition - vWorldPos);',
    '  vec3 L = normalize(vec3(0.6, 0.85, 0.55));',
    '  float ndl = max(dot(N, L), 0.0);',
    '  float fres = pow(1.0 - max(dot(N, V), 0.0), 2.6);',
    '  float seam = 1.0 - smoothstep(0.0, 0.14, abs(vChladni));',
    '  float edgeFade = smoothstep(0.0, 0.08, vUv.x) * smoothstep(1.0, 0.92, vUv.x) * smoothstep(0.0, 0.08, vUv.y) * smoothstep(1.0, 0.92, vUv.y);',
    '',
    '  if (uPassMode == 2) {',
    '    gl_FragColor = vec4(N * 0.5 + 0.5, 1.0); return;',
    '  }',
    '  if (uPassMode == 3) {',
    '    vec3 posC = vec3(0.96, 0.62, 0.80);',
    '    vec3 negC = vec3(0.42, 0.72, 0.98);',
    '    vec3 fieldCol = mix(negC, posC, smoothstep(-1.0, 1.0, vChladni));',
    '    fieldCol = mix(fieldCol, vec3(1.0, 0.90, 0.52), seam);',
    '    gl_FragColor = vec4(fieldCol, 1.0); return;',
    '  }',
    '  if (uPassMode == 4) {',
    '    gl_FragColor = vec4(mix(vec3(0.62, 0.78, 1.0), vec3(1.0, 0.84, 0.46), seam), 0.95); return;',
    '  }',
    '',
    '  vec3 valley = vec3(0.18, 0.13, 0.31);',
    '  vec3 midSilk = vec3(0.68, 0.56, 0.86);',
    '  vec3 peakPearl = vec3(0.99, 0.93, 0.96);',
    '  vec3 baseCol = mix(valley, midSilk, smoothstep(0.0, 0.65, vHeight));',
    '  baseCol = mix(baseCol, peakPearl, smoothstep(0.55, 1.35, vHeight));',
    '',
    '  float lightVal = (uPassMode == 1) ? (floor(ndl * 3.8) / 3.2 + 0.25) : (ndl * 0.78 + 0.28);',
    '  vec3 col = baseCol * lightVal;',
    '  vec3 iridCol = thinFilm(fres + vHeight * 0.35 + uTime * 0.05);',
    '  col += iridCol * fres * uIridescence * 0.68;',
    '  vec3 goldSeam = vec3(1.0, 0.84, 0.44) * (1.2 + 0.25 * sin(uTime * 2.4 + vUv.x * 12.0));',
    '  col = mix(col, goldSeam, seam * uSeamGlow * 0.92 * edgeFade);',
    '  float spec = pow(max(dot(reflect(-L, N), V), 0.0), 28.0);',
    '  col += vec3(1.0, 0.92, 0.96) * spec * 0.38;',
    '  gl_FragColor = vec4(col, 1.0);',
    '}'
  ].join('\n');

  var COUTURE_VERT = [
    'uniform float uTime;',
    'varying vec2 vUv;',
    'varying vec3 vNormalW;',
    'varying vec3 vWorldPos;',
    'varying vec3 vTangentW;',
    '',
    'void main() {',
    '  vUv = uv;',
    '  vec3 p = position;',
    '  float wave = sin(p.y * 4.2 + atan(p.z, p.x) * 6.0 + uTime * 1.1) * 0.035 * smoothstep(0.8, -1.2, p.y);',
    '  p += normal * wave;',
    '  vec4 wp = modelMatrix * vec4(p, 1.0);',
    '  vWorldPos = wp.xyz;',
    '  vNormalW = normalize(mat3(modelMatrix) * normal);',
    '  vTangentW = normalize(cross(vec3(0.0, 1.0, 0.0), vNormalW + vec3(0.0001)));',
    '  gl_Position = projectionMatrix * viewMatrix * wp;',
    '}'
  ].join('\n');

  var COUTURE_FRAG = [
    'uniform float uTime;',
    'uniform vec3 uBaseColor;',
    'uniform vec3 uAccentColor;',
    'uniform vec3 uDeepColor;',
    'uniform float uIridescence;',
    'uniform float uParallaxDepth;',
    'uniform float uSparkle;',
    'uniform float uCelHardness;',
    'uniform int uPassMode;',
    'varying vec2 vUv;',
    'varying vec3 vNormalW;',
    'varying vec3 vWorldPos;',
    'varying vec3 vTangentW;',
    '',
    'float hash21(vec2 p) {',
    '  p = fract(p * vec2(123.34, 456.21));',
    '  p += dot(p, p + 45.32);',
    '  return fract(p.x * p.y);',
    '}',
    '',
    'float starLayer(vec2 uv, float scale, float t) {',
    '  vec2 gv = fract(uv * scale) - 0.5;',
    '  vec2 id = floor(uv * scale);',
    '  float h = hash21(id);',
    '  float d = length(gv - (vec2(h, fract(h * 17.3)) - 0.5) * 0.55);',
    '  float pulse = 0.55 + 0.45 * sin(t * 2.5 + h * 18.0);',
    '  return smoothstep(0.11, 0.01, d) * step(0.68, h) * pulse;',
    '}',
    '',
    'void main() {',
    '  vec3 N = normalize(vNormalW);',
    '  vec3 V = normalize(cameraPosition - vWorldPos);',
    '  vec3 L = normalize(vec3(0.65, 0.8, 0.5));',
    '  if (uPassMode == 2) { gl_FragColor = vec4(N * 0.5 + 0.5, 1.0); return; }',
    '  if (uPassMode == 4) { gl_FragColor = vec4(0.95, 0.72, 0.88, 1.0); return; }',
    '',
    '  float ndl = max(dot(N, L), 0.0);',
    '  float fres = pow(1.0 - max(dot(N, V), 0.0), 2.3);',
    '',
    '  // 4-Layer Optical Cosmic Nebula Parallax offset along tangent-projected view ray',
    '  vec3 B = normalize(cross(N, vTangentW));',
    '  vec2 vTan = vec2(dot(V, vTangentW), dot(V, B));',
    '  vec3 parallaxCol = vec3(0.0);',
    '  for (int i = 1; i <= 4; i++) {',
    '    float fi = float(i);',
    '    vec2 pUv = vUv * (2.2 + fi * 0.85) - vTan * (fi * 0.075 * uParallaxDepth) + vec2(uTime * 0.012 * fi, -uTime * 0.008 * fi);',
    '    float neb = 0.5 + 0.5 * sin(pUv.x * 5.2 + sin(pUv.y * 4.4)) * cos(pUv.y * 5.8);',
    '    float st = starLayer(pUv, 9.0 + fi * 4.0, uTime);',
    '    vec3 lCol = mix(uDeepColor, uAccentColor, neb) * (0.34 / fi) + vec3(1.0, 0.94, 0.82) * st * (0.95 / fi);',
    '    parallaxCol += lCol;',
    '  }',
    '',
    '  // Chladni geodesic embroidery lattice',
    '  float emb = abs(cos(3.0 * 3.14159 * vUv.x * 2.0) * cos(5.0 * 3.14159 * vUv.y * 2.0) - cos(5.0 * 3.14159 * vUv.x * 2.0) * cos(3.0 * 3.14159 * vUv.y * 2.0));',
    '  float goldLine = 1.0 - smoothstep(0.0, 0.11, emb);',
    '',
    '  // Multi-band stylized Substrate Toon ramp',
    '  float smoothLit = ndl * 0.8 + 0.25;',
    '  float stepLit = smoothstep(0.22, 0.24 + (1.0 - uCelHardness) * 0.35, ndl) * 0.55 + smoothstep(0.62, 0.64 + (1.0 - uCelHardness) * 0.25, ndl) * 0.35 + 0.22;',
    '  float lit = mix(smoothLit, stepLit, (uPassMode == 1) ? 1.0 : uCelHardness * 0.72);',
    '',
    '  // Thin-film nacre iridescence',
    '  vec3 irid = 0.55 + 0.45 * cos(6.28318 * (fres * 1.25 + vUv.y * 0.4 + vec3(0.0, 0.28, 0.56)));',
    '',
    '  // View-dependent Chladni micro-sparkle',
    '  float spk = starLayer(vUv + vTan * 0.12, 34.0, uTime * 1.6) * uSparkle;',
    '',
    '  vec3 col = mix(uBaseColor * lit, parallaxCol, clamp(uParallaxDepth * 0.72, 0.0, 0.82));',
    '  col += irid * fres * uIridescence * 0.75;',
    '  col = mix(col, vec3(1.0, 0.86, 0.50) * (0.9 + 0.4 * ndl), goldLine * 0.78);',
    '  col += vec3(1.0, 0.96, 1.0) * spk * 1.25;',
    '  col += uAccentColor * pow(fres, 3.2) * 0.65;',
    '  gl_FragColor = vec4(col, 1.0);',
    '}'
  ].join('\n');

  var GIS_VERT = [
    'uniform float uExag;',
    'varying float vNormH;',
    'varying float vSlope;',
    'varying vec3 vNormalW;',
    'varying vec3 vWorldPos;',
    'varying vec2 vUv;',
    'attribute float aNormH;',
    'attribute float aSlope;',
    '',
    'void main() {',
    '  vUv = uv;',
    '  vNormH = aNormH;',
    '  vSlope = aSlope;',
    '  vec3 p = position;',
    '  p.y = aNormH * uExag;',
    '  vec4 wp = modelMatrix * vec4(p, 1.0);',
    '  vWorldPos = wp.xyz;',
    '  vNormalW = normalize(mat3(modelMatrix) * normal);',
    '  gl_Position = projectionMatrix * viewMatrix * wp;',
    '}'
  ].join('\n');

  var GIS_FRAG = [
    'uniform vec3 uCol0;',
    'uniform vec3 uCol1;',
    'uniform vec3 uCol2;',
    'uniform vec3 uCol3;',
    'uniform float uContours;',
    'uniform float uSlopeBlend;',
    'uniform int uPassMode;',
    'varying float vNormH;',
    'varying float vSlope;',
    'varying vec3 vNormalW;',
    'varying vec3 vWorldPos;',
    'varying vec2 vUv;',
    '',
    'void main() {',
    '  vec3 N = normalize(vNormalW);',
    '  if (uPassMode == 2) { gl_FragColor = vec4(N * 0.5 + 0.5, 1.0); return; }',
    '  if (uPassMode == 4) { gl_FragColor = vec4(0.56, 0.86, 0.96, 1.0); return; }',
    '  vec3 L = normalize(vec3(0.55, 0.88, 0.45));',
    '  float ndl = max(dot(N, L), 0.0);',
    '  float lit = (uPassMode == 1) ? (floor(ndl * 4.0) / 3.4 + 0.28) : (ndl * 0.78 + 0.28);',
    '',
    '  vec3 hypso = mix(uCol0, uCol1, smoothstep(0.0, 0.30, vNormH));',
    '  hypso = mix(hypso, uCol2, smoothstep(0.28, 0.68, vNormH));',
    '  hypso = mix(hypso, uCol3, smoothstep(0.65, 1.0, vNormH));',
    '',
    '  // Buildability & Slope Analysis Heatmap (emerald buildable -> gold moderate -> rose cliff)',
    '  vec3 slopeCol = mix(vec3(0.32, 0.86, 0.68), vec3(0.98, 0.82, 0.38), smoothstep(0.10, 0.38, vSlope));',
    '  slopeCol = mix(slopeCol, vec3(0.96, 0.36, 0.56), smoothstep(0.36, 0.72, vSlope));',
    '  vec3 col = mix(hypso, slopeCol, uSlopeBlend) * lit;',
    '',
    '  // Crisp topographic iso-contour bands',
    '  if (uContours > 0.5) {',
    '    float band = abs(fract(vNormH * uContours + 0.5) - 0.5);',
    '    float line = 1.0 - smoothstep(0.0, 0.055, band);',
    '    col = mix(col, vec3(1.0, 0.88, 0.56), line * 0.65);',
    '  }',
    '  gl_FragColor = vec4(col, 1.0);',
    '}'
  ].join('\n');

  // =========================================================================
  // MAIN CONTROLLER CLASS
  // =========================================================================
  function MelodiaTAShowcase(containerId) {
    this.container = document.getElementById(containerId);
    if (!this.container) return;

    this.activeSceneKey = 'chladni-silk';
    this.passMode = 0; // 0=Beauty, 1=Toon, 2=Normals, 3=Field/Slope, 4=Wireframe
    this.autoRotate = true;
    this.clock = null;
    this.demsData = null;
    this.activeDemIndex = 3; // Default Sorvagsvatn (dramatic lake-over-sea cliff!)

    this.state = {
      chladni: { n: 3, m: 5, amp: 0.95, seam: 0.85, irid: 0.78 },
      orrery:  { grief: 0.18, tempo: 1.0, dispersion: 0.85, petals: 1.0 },
      couture: { preset: 'nacre', irid: 0.90, parallax: 0.65, sparkle: 0.85, cel: 0.58, outline: 0.032 },
      gis:     { worldIdx: 3, exag: 1.45, contours: 14.0, slopeBlend: 0.0, waterShift: 0.0 }
    };

    this.fpsFrames = 0;
    this.fpsLast = performance.now();
    this.currentFps = 60;

    this.init();
  }

  MelodiaTAShowcase.prototype.init = function () {
    var self = this;
    this.loadThreeAndData(function () {
      self.setupRenderer();
      self.buildScene(self.activeSceneKey);
      self.animate();
    });
  };

  MelodiaTAShowcase.prototype.loadThreeAndData = function (done) {
    var self = this;
    // Fetch real 5-world GIS DEMs in parallel with Three.js script load
    fetch(DEM_URL, { cache: 'no-store' })
      .then(function (r) { return r.ok ? r.json() : null; })
      .then(function (d) { self.demsData = d; if (self.activeSceneKey === 'gis-atlas' && self.renderer) self.buildScene('gis-atlas'); })
      .catch(function () { self.demsData = null; });

    if (typeof THREE !== 'undefined' && THREE.OrbitControls) {
      done();
      return;
    }

    var urls = [
      'https://cdnjs.cloudflare.com/ajax/libs/three.js/r128/three.min.js',
      'https://cdn.jsdelivr.net/npm/three@0.128.0/examples/js/controls/OrbitControls.js'
    ];
    function loadNext(idx) {
      if (idx >= urls.length) { done(); return; }
      var s = document.createElement('script');
      s.src = urls[idx];
      s.async = false;
      s.onload = function () { loadNext(idx + 1); };
      s.onerror = function () {
        self.container.innerHTML = '<div style="padding:2rem;color:#f4b4ca;font-family:monospace;">WebGL library unavailable offline.</div>';
      };
      document.head.appendChild(s);
    }
    loadNext(0);
  };

  MelodiaTAShowcase.prototype.setupRenderer = function () {
    var self = this;
    var w = this.container.clientWidth || 960;
    var h = this.container.clientHeight || 560;

    this.clock = new THREE.Clock();
    this.scene = new THREE.Scene();
    this.scene.background = new THREE.Color(0x0c081a);
    this.scene.fog = new THREE.FogExp2(0x120b24, 0.042);

    this.camera = new THREE.PerspectiveCamera(44, w / h, 0.1, 150);
    this.camera.position.set(0, 4.6, 8.2);

    this.renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
    this.renderer.setSize(w, h);
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.12;
    this.renderer.outputEncoding = THREE.sRGBEncoding;

    this.container.innerHTML = '';
    this.container.appendChild(this.renderer.domElement);
    this.renderer.domElement.style.display = 'block';
    this.renderer.domElement.style.width = '100%';
    this.renderer.domElement.style.height = '100%';

    if (THREE.OrbitControls) {
      this.controls = new THREE.OrbitControls(this.camera, this.renderer.domElement);
      this.controls.enableDamping = true;
      this.controls.dampingFactor = 0.06;
      this.controls.minDistance = 2.4;
      this.controls.maxDistance = 20.0;
      this.controls.maxPolarAngle = Math.PI * 0.495;
    }

    this.rootGroup = new THREE.Group();
    this.scene.add(this.rootGroup);
    this.updaters = [];

    window.addEventListener('resize', function () {
      if (!self.container || !self.renderer) return;
      var nw = self.container.clientWidth || 960;
      var nh = self.container.clientHeight || 560;
      self.camera.aspect = nw / nh;
      self.camera.updateProjectionMatrix();
      self.renderer.setSize(nw, nh);
    });
  };

  MelodiaTAShowcase.prototype.clearScene = function () {
    if (!this.rootGroup) return;
    while (this.rootGroup.children.length > 0) {
      var child = this.rootGroup.children[0];
      this.rootGroup.remove(child);
      child.traverse(function (obj) {
        if (obj.geometry) obj.geometry.dispose();
        if (obj.material) {
          if (Array.isArray(obj.material)) obj.material.forEach(function (m) { m.dispose(); });
          else obj.material.dispose();
        }
      });
    }
    this.updaters = [];
    this.activeUniforms = null;
  };

  MelodiaTAShowcase.prototype.addCommonLights = function () {
    var amb = new THREE.AmbientLight(0xefe6ff, 0.55);
    var key = new THREE.DirectionalLight(0xffe6cc, 1.35);
    key.position.set(6, 9, 6);
    var rim = new THREE.DirectionalLight(0xf4b4ca, 0.95);
    rim.position.set(-7, 4, -6);
    var fill = new THREE.PointLight(0x88c8ff, 0.85, 28);
    fill.position.set(-4, 3, 5);
    this.rootGroup.add(amb, key, rim, fill);
    return { amb: amb, key: key, rim: rim, fill: fill };
  };

  // =========================================================================
  // SCENE 1: CHLADNI (n, m) ACOUSTIC SILK LANDSCAPE
  // =========================================================================
  MelodiaTAShowcase.prototype.buildChladniScene = function () {
    var st = this.state.chladni;
    this.scene.background = new THREE.Color(0x0d091d);
    this.scene.fog = new THREE.FogExp2(0x140d29, 0.036);
    this.camera.position.set(0, 5.2, 8.6);
    if (this.controls) { this.controls.target.set(0, 0.6, 0); this.controls.update(); }

    this.addCommonLights();

    var geo = new THREE.PlaneGeometry(9.0, 9.0, 128, 128);
    geo.rotateX(-Math.PI / 2);

    var uniforms = {
      uTime: { value: 0 },
      uModeN: { value: st.n },
      uModeM: { value: st.m },
      uAmp: { value: st.amp },
      uSeamGlow: { value: st.seam },
      uIridescence: { value: st.irid },
      uPassMode: { value: this.passMode }
    };
    this.activeUniforms = uniforms;

    var mat = new THREE.ShaderMaterial({
      vertexShader: CHLADNI_VERT,
      fragmentShader: CHLADNI_FRAG,
      uniforms: uniforms,
      side: THREE.DoubleSide,
      wireframe: this.passMode === 4
    });
    this.chladniMat = mat;

    var mesh = new THREE.Mesh(geo, mat);
    this.rootGroup.add(mesh);

    // Gilded octagonal framing ring under the plate
    var frameGeo = new THREE.RingGeometry(4.75, 4.92, 64);
    frameGeo.rotateX(-Math.PI / 2);
    var frameMat = new THREE.MeshBasicMaterial({ color: 0xd8b872, side: THREE.DoubleSide, transparent: true, opacity: 0.72 });
    var frameMesh = new THREE.Mesh(frameGeo, frameMat);
    frameMesh.position.y = -0.04;
    this.rootGroup.add(frameMesh);

    // Floating acoustic starlight motes
    var pCount = 320;
    var pos = new Float32Array(pCount * 3);
    for (var i = 0; i < pCount; i++) {
      var a = Math.random() * Math.PI * 2;
      var rad = Math.sqrt(Math.random()) * 4.4;
      pos[i * 3] = Math.cos(a) * rad;
      pos[i * 3 + 1] = 0.4 + Math.random() * 2.8;
      pos[i * 3 + 2] = Math.sin(a) * rad;
    }
    var pGeo = new THREE.BufferGeometry();
    pGeo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    var pMat = new THREE.PointsMaterial({ color: 0xffe4a0, size: 0.08, transparent: true, opacity: 0.82, blending: THREE.AdditiveBlending, depthWrite: false });
    var pts = new THREE.Points(pGeo, pMat);
    this.rootGroup.add(pts);

    var self = this;
    this.updaters.push(function (t) {
      uniforms.uTime.value = t;
      uniforms.uModeN.value = self.state.chladni.n;
      uniforms.uModeM.value = self.state.chladni.m;
      uniforms.uAmp.value = self.state.chladni.amp;
      uniforms.uSeamGlow.value = self.state.chladni.seam;
      uniforms.uIridescence.value = self.state.chladni.irid;
      uniforms.uPassMode.value = self.passMode;
      mat.wireframe = (self.passMode === 4);
      pts.rotation.y = t * 0.08;
      if (self.autoRotate) mesh.rotation.y = t * 0.10;
    });

    this.updateSceneTelemetry('Chladni (' + st.n + ',' + st.m + ') Acoustic Silk', '32.8k Tris', 'GLSL Analytical Standing-Wave');
  };

  // =========================================================================
  // SCENE 2: PRISMATIC SKY CATHEDRAL & RESONANT COSMIC ORRERY
  // =========================================================================
  MelodiaTAShowcase.prototype.buildOrreryScene = function () {
    var st = this.state.orrery;
    this.camera.position.set(0, 3.2, 9.6);
    if (this.controls) { this.controls.target.set(0, 0.7, 0); this.controls.update(); }

    var lights = this.addCommonLights();
    var group = new THREE.Group();
    this.rootGroup.add(group);

    var crystalMat = new THREE.MeshPhysicalMaterial({
      color: 0xb996ff, emissive: 0x452278, emissiveIntensity: 0.55,
      roughness: 0.14, metalness: 0.12, clearcoat: 1.0, clearcoatRoughness: 0.08, flatShading: true
    });
    var marbleMat = new THREE.MeshStandardMaterial({ color: 0xf9f0fa, roughness: 0.36, metalness: 0.06 });
    var goldMat = new THREE.MeshStandardMaterial({ color: 0xe6c36c, emissive: 0x442a08, emissiveIntensity: 0.35, roughness: 0.22, metalness: 0.92 });
    var roofMat = new THREE.MeshStandardMaterial({ color: 0x5c3a8a, roughness: 0.52, metalness: 0.18 });
    var coreMat = new THREE.MeshBasicMaterial({ color: 0xffd2ee });
    var allMats = [crystalMat, marbleMat, goldMat, roofMat];

    // Inverted prismatic crystal spire roots beneath the floating cathedral
    var rootCone = new THREE.Mesh(new THREE.ConeGeometry(2.15, 3.4, 8), crystalMat);
    rootCone.rotation.x = Math.PI;
    rootCone.position.y = -1.75;
    group.add(rootCone);

    for (var k = 0; k < 6; k++) {
      var ang = (k / 6) * Math.PI * 2;
      var sc = new THREE.Mesh(new THREE.ConeGeometry(0.68, 1.9, 6), crystalMat);
      sc.rotation.x = Math.PI;
      sc.position.set(Math.cos(ang) * 1.55, -0.95, Math.sin(ang) * 1.55);
      group.add(sc);
    }

    // Stepped octagonal cathedral deck + nave + twin bell spires + rose window
    var deck = new THREE.Mesh(new THREE.CylinderGeometry(2.35, 2.2, 0.28, 8), marbleMat);
    group.add(deck);
    var nave = new THREE.Mesh(new THREE.BoxGeometry(1.45, 1.55, 2.4), marbleMat);
    nave.position.y = 0.92;
    group.add(nave);
    var naveRoof = new THREE.Mesh(new THREE.CylinderGeometry(0.95, 0.95, 2.48, 3), roofMat);
    naveRoof.rotation.set(Math.PI / 2, 0, Math.PI);
    naveRoof.position.y = 2.02;
    group.add(naveRoof);

    // Twin spires + central spire
    [[-0.78, 1.0, 2.1, 1.2], [0.78, 1.0, 2.1, 1.2], [0.0, -0.2, 2.55, 1.65]].forEach(function (sp) {
      var tw = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.28, sp[2], 8), marbleMat);
      tw.position.set(sp[0], sp[2] * 0.5 + 0.14, sp[1]);
      var cone = new THREE.Mesh(new THREE.ConeGeometry(0.29, sp[3], 8), roofMat);
      cone.position.set(sp[0], sp[2] + sp[3] * 0.5 + 0.14, sp[1]);
      var fin = new THREE.Mesh(new THREE.OctahedronGeometry(0.11), goldMat);
      fin.position.set(sp[0], sp[2] + sp[3] + 0.22, sp[1]);
      group.add(tw, cone, fin);
    });

    // Luminous Westwork Rose Window
    var rose = new THREE.Mesh(new THREE.CircleGeometry(0.46, 20), coreMat);
    rose.position.set(0, 1.05, 1.22);
    var roseRing = new THREE.Mesh(new THREE.TorusGeometry(0.48, 0.055, 10, 28), goldMat);
    roseRing.position.set(0, 1.05, 1.23);
    group.add(rose, roseRing);

    // 3 Nested Rotating Gilded Ophanim Halo Rings with orbiting resonance gems
    var halos = [];
    [[3.35, 0.06, 0.35], [4.15, 0.05, -0.45], [4.95, 0.045, 0.28]].forEach(function (hd, idx) {
      var hGrp = new THREE.Group();
      hGrp.position.y = 0.85;
      var ring = new THREE.Mesh(new THREE.TorusGeometry(hd[0], hd[1], 14, 72), goldMat);
      hGrp.add(ring);
      for (var g = 0; g < 6; g++) {
        var ga = (g / 6) * Math.PI * 2;
        var gem = new THREE.Mesh(new THREE.OctahedronGeometry(0.16), crystalMat);
        gem.position.set(Math.cos(ga) * hd[0], Math.sin(ga) * hd[0], 0);
        hGrp.add(gem);
      }
      hGrp.rotation.x = Math.PI * 0.38 + idx * 0.35;
      hGrp.rotation.z = hd[2];
      group.add(hGrp);
      halos.push(hGrp);
    });

    // Swirling Sakura Petal & Starlight Particle Vortex
    var pN = 650;
    var pPos = new Float32Array(pN * 3);
    var pCol = new Float32Array(pN * 3);
    var pBase = [];
    for (var i = 0; i < pN; i++) {
      var a = Math.random() * Math.PI * 2;
      var rad = 2.6 + Math.random() * 4.4;
      var py = (Math.random() - 0.4) * 5.2;
      pBase.push({ a: a, r: rad, y: py, spd: 0.25 + Math.random() * 0.45 });
      pPos[i * 3] = Math.cos(a) * rad;
      pPos[i * 3 + 1] = py;
      pPos[i * 3 + 2] = Math.sin(a) * rad;
      var isPink = i % 3 !== 0;
      pCol[i * 3] = isPink ? 1.0 : 0.72;
      pCol[i * 3 + 1] = isPink ? 0.72 : 0.88;
      pCol[i * 3 + 2] = isPink ? 0.86 : 1.0;
    }
    var pGeo = new THREE.BufferGeometry();
    pGeo.setAttribute('position', new THREE.BufferAttribute(pPos, 3));
    pGeo.setAttribute('color', new THREE.BufferAttribute(pCol, 3));
    var pMat = new THREE.PointsMaterial({ size: 0.11, vertexColors: true, transparent: true, opacity: 0.9, blending: THREE.AdditiveBlending, depthWrite: false });
    var petals = new THREE.Points(pGeo, pMat);
    this.rootGroup.add(petals);

    var normMat = new THREE.MeshNormalMaterial({ flatShading: true });
    var toonMat = new THREE.MeshToonMaterial({ color: 0xdcc8ff });
    var origMats = [];
    group.traverse(function (ch) { if (ch.isMesh) origMats.push({ mesh: ch, mat: ch.material }); });

    var self = this;
    var bgDawn = new THREE.Color(0x1f1438);
    var bgGrief = new THREE.Color(0x06040f);
    var keyDawn = new THREE.Color(0xffe6cc);
    var keyGrief = new THREE.Color(0xa66cff);
    var cryDawn = new THREE.Color(0xb996ff);
    var cryGrief = new THREE.Color(0x46e6ff);

    this.updaters.push(function (t) {
      var o = self.state.orrery;
      self.scene.background.copy(bgDawn).lerp(bgGrief, o.grief);
      self.scene.fog.color.copy(self.scene.background);
      lights.key.color.copy(keyDawn).lerp(keyGrief, o.grief);
      lights.rim.intensity = 0.85 + o.grief * 0.9;
      crystalMat.color.copy(cryDawn).lerp(cryGrief, o.grief);
      crystalMat.emissiveIntensity = 0.35 + o.dispersion * 0.85;

      halos[0].rotation.z = t * 0.42 * o.tempo;
      halos[1].rotation.y = -t * 0.34 * o.tempo;
      halos[2].rotation.x = 1.2 + t * 0.26 * o.tempo;
      group.position.y = Math.sin(t * 1.1) * 0.18;
      if (self.autoRotate) group.rotation.y = t * 0.14;

      var arr = pGeo.attributes.position.array;
      for (var j = 0; j < pN; j++) {
        var b = pBase[j];
        var na = b.a + t * b.spd * 0.45 * o.petals;
        arr[j * 3] = Math.cos(na) * b.r;
        arr[j * 3 + 1] = b.y + Math.sin(t * 1.2 + j) * 0.18;
        arr[j * 3 + 2] = Math.sin(na) * b.r;
      }
      pGeo.attributes.position.needsUpdate = true;

      origMats.forEach(function (pair) {
        if (self.passMode === 2) pair.mesh.material = normMat;
        else if (self.passMode === 1) { toonMat.wireframe = false; pair.mesh.material = toonMat; }
        else { pair.mesh.material = pair.mat; pair.mat.wireframe = (self.passMode === 4); }
      });
    });

    this.updateSceneTelemetry('Sky Cathedral & Ophanim Orrery', '18.4k Tris', 'PBR Crystal + Chromatic Shift');
  };

  // =========================================================================
  // SCENE 3: COUTURE SHADER & 4-LAYER COSMIC PARALLAX ATELIER
  // =========================================================================
  MelodiaTAShowcase.prototype.buildCoutureScene = function () {
    var st = this.state.couture;
    var pr = COUTURE_PRESETS[st.preset] || COUTURE_PRESETS.nacre;
    this.scene.background = new THREE.Color(0x110a22);
    this.scene.fog = new THREE.FogExp2(0x160e2c, 0.045);
    this.camera.position.set(0, 1.5, 5.4);
    if (this.controls) { this.controls.target.set(0, 0.3, 0); this.controls.update(); }

    this.addCommonLights();

    var uniforms = {
      uTime: { value: 0 },
      uBaseColor: { value: new THREE.Vector3(pr.base[0], pr.base[1], pr.base[2]) },
      uAccentColor: { value: new THREE.Vector3(pr.accent[0], pr.accent[1], pr.accent[2]) },
      uDeepColor: { value: new THREE.Vector3(pr.deep[0], pr.deep[1], pr.deep[2]) },
      uIridescence: { value: st.irid },
      uParallaxDepth: { value: st.parallax },
      uSparkle: { value: st.sparkle },
      uCelHardness: { value: st.cel },
      uPassMode: { value: this.passMode }
    };
    this.activeUniforms = uniforms;

    var coutureMat = new THREE.ShaderMaterial({
      vertexShader: COUTURE_VERT,
      fragmentShader: COUTURE_FRAG,
      uniforms: uniforms,
      side: THREE.DoubleSide
    });

    var outlineMat = new THREE.MeshBasicMaterial({ color: 0x1c0d2e, side: THREE.BackSide });

    var group = new THREE.Group();
    this.rootGroup.add(group);

    // Sculpted haute-couture fluted ballgown lathe silhouette!
    var pts = [];
    for (var i = 0; i <= 40; i++) {
      var u = i / 40.0; // 0 = hem, 1 = bodice collar
      var y = -1.65 + u * 3.45;
      var r;
      if (u < 0.62) {
        var t = u / 0.62;
        r = 1.65 * Math.pow(1.0 - t, 0.72) + 0.36 + 0.08 * Math.sin(t * 22.0);
      } else {
        var t2 = (u - 0.62) / 0.38;
        r = 0.36 + 0.30 * Math.sin(t2 * Math.PI * 0.85);
      }
      pts.push(new THREE.Vector2(Math.max(0.08, r), y));
    }
    var gownGeo = new THREE.LatheGeometry(pts, 72);
    var gownMesh = new THREE.Mesh(gownGeo, coutureMat);
    var gownOutline = new THREE.Mesh(gownGeo, outlineMat);
    group.add(gownMesh, gownOutline);

    // Orbiting faceted gemstone medallions demonstrating parallax & refraction
    var gemGeo = new THREE.OctahedronGeometry(0.42, 1);
    var gemLeft = new THREE.Mesh(gemGeo, coutureMat);
    gemLeft.position.set(-2.25, 0.55, 0.35);
    var gemRight = new THREE.Mesh(new THREE.TorusKnotGeometry(0.36, 0.13, 96, 18), coutureMat);
    gemRight.position.set(2.25, 0.55, 0.35);
    var bezelMat = new THREE.MeshStandardMaterial({ color: 0xe6c36c, metalness: 0.94, roughness: 0.2 });
    var pedRing = new THREE.Mesh(new THREE.TorusGeometry(1.9, 0.05, 16, 64), bezelMat);
    pedRing.rotation.x = Math.PI / 2;
    pedRing.position.y = -1.68;
    group.add(gemLeft, gemRight, pedRing);

    var self = this;
    this.updaters.push(function (t) {
      var c = self.state.couture;
      var cp = COUTURE_PRESETS[c.preset] || COUTURE_PRESETS.nacre;
      uniforms.uTime.value = t;
      uniforms.uBaseColor.value.set(cp.base[0], cp.base[1], cp.base[2]);
      uniforms.uAccentColor.value.set(cp.accent[0], cp.accent[1], cp.accent[2]);
      uniforms.uDeepColor.value.set(cp.deep[0], cp.deep[1], cp.deep[2]);
      uniforms.uIridescence.value = c.irid;
      uniforms.uParallaxDepth.value = c.parallax;
      uniforms.uSparkle.value = c.sparkle;
      uniforms.uCelHardness.value = c.cel;
      uniforms.uPassMode.value = self.passMode;
      coutureMat.wireframe = (self.passMode === 4);

      var sc = 1.0 + c.outline;
      gownOutline.scale.set(sc, 1.0 + c.outline * 0.4, sc);
      gownOutline.visible = (c.outline > 0.002 && self.passMode < 2);

      gemLeft.rotation.y = t * 0.7;
      gemLeft.position.y = 0.55 + Math.sin(t * 1.5) * 0.14;
      gemRight.rotation.y = -t * 0.6;
      gemRight.rotation.x = t * 0.35;
      gemRight.position.y = 0.55 + Math.cos(t * 1.5) * 0.14;
      if (self.autoRotate) {
        gownMesh.rotation.y = t * 0.24;
        gownOutline.rotation.y = t * 0.24;
      }
    });

    this.updateSceneTelemetry('Couture & 4-Layer Cosmic Parallax', '16.2k Tris', 'GLSL Thin-Film + Ray Parallax');
  };

  // =========================================================================
  // SCENE 4: REAL-WORLD FIVE-REALM GIS ELEVATION EXPLORER
  // =========================================================================
  MelodiaTAShowcase.prototype.buildGisScene = function () {
    var st = this.state.gis;
    this.scene.background = new THREE.Color(0x0b1020);
    this.scene.fog = new THREE.FogExp2(0x0d1528, 0.032);
    this.camera.position.set(6.4, 5.4, 7.2);
    if (this.controls) { this.controls.target.set(0, 0.65, 0); this.controls.update(); }

    this.addCommonLights();

    var worlds = (this.demsData && this.demsData.worlds) ? this.demsData.worlds : null;
    var world = worlds ? worlds[st.worldIdx % worlds.length] : null;
    var N = world ? world.res : 45;
    var heights = world ? world.heights : null;

    var geo = new THREE.PlaneGeometry(8.6, 8.6, N - 1, N - 1);
    geo.rotateX(-Math.PI / 2);

    var count = geo.attributes.position.count;
    var normH = new Float32Array(count);
    var slopes = new Float32Array(count);

    for (var i = 0; i < count; i++) {
      var ix = i % N;
      var iy = Math.floor(i / N);
      var hVal;
      if (heights) {
        hVal = heights[(N - 1 - iy) * N + ix];
      } else {
        var fx = ix / (N - 1) - 0.5;
        var fz = iy / (N - 1) - 0.5;
        hVal = 0.5 + 0.35 * Math.sin(fx * 7.0) * Math.cos(fz * 6.0);
      }
      normH[i] = hVal;
      geo.attributes.position.setY(i, hVal * 1.45);
    }

    for (var j = 0; j < count; j++) {
      var jx = j % N;
      var jy = Math.floor(j / N);
      var hl = normH[jy * N + Math.max(0, jx - 1)];
      var hr = normH[jy * N + Math.min(N - 1, jx + 1)];
      var hd = normH[Math.max(0, jy - 1) * N + jx];
      var hu = normH[Math.min(N - 1, jy + 1) * N + jx];
      slopes[j] = Math.min(1.0, Math.hypot(hr - hl, hu - hd) * 4.5);
    }

    geo.setAttribute('aNormH', new THREE.BufferAttribute(normH, 1));
    geo.setAttribute('aSlope', new THREE.BufferAttribute(slopes, 1));
    geo.computeVertexNormals();

    var pal = world ? world.palette : ['#1d3347', '#3a6152', '#698768', '#d7e0d5'];
    var c0 = new THREE.Color(pal[0]), c1 = new THREE.Color(pal[1]), c2 = new THREE.Color(pal[2]), c3 = new THREE.Color(pal[3]);

    var uniforms = {
      uExag: { value: (world ? world.v_scale : 0.8) * st.exag * 1.8 },
      uCol0: { value: new THREE.Vector3(c0.r, c0.g, c0.b) },
      uCol1: { value: new THREE.Vector3(c1.r, c1.g, c1.b) },
      uCol2: { value: new THREE.Vector3(c2.r, c2.g, c2.b) },
      uCol3: { value: new THREE.Vector3(c3.r, c3.g, c3.b) },
      uContours: { value: st.contours },
      uSlopeBlend: { value: st.slopeBlend },
      uPassMode: { value: this.passMode }
    };
    this.activeUniforms = uniforms;

    var mat = new THREE.ShaderMaterial({
      vertexShader: GIS_VERT,
      fragmentShader: GIS_FRAG,
      uniforms: uniforms,
      side: THREE.DoubleSide,
      wireframe: this.passMode === 4
    });

    var terr = new THREE.Mesh(geo, mat);
    this.rootGroup.add(terr);

    // Translucent water / sea datum plane
    var waterMat = new THREE.MeshPhysicalMaterial({
      color: new THREE.Color(world ? world.water_color : '#3876a4'),
      transparent: true, opacity: 0.68, roughness: 0.14, metalness: 0.15
    });
    var waterMesh = new THREE.Mesh(new THREE.PlaneGeometry(8.56, 8.56), waterMat);
    waterMesh.rotation.x = -Math.PI / 2;
    this.rootGroup.add(waterMesh);

    // Glowing Landmark Beacon Pin
    var lm = world ? world.landmark : [0.5, 0.5, 'Landmark'];
    var bx = (lm[0] - 0.5) * 8.6;
    var bz = (0.5 - lm[1]) * 8.6;
    var beaconGroup = new THREE.Group();
    var stem = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 2.2, 8), new THREE.MeshBasicMaterial({ color: 0xf4d27c }));
    stem.position.y = 1.1;
    var gem = new THREE.Mesh(new THREE.OctahedronGeometry(0.24), new THREE.MeshBasicMaterial({ color: 0xffc6e0 }));
    gem.position.y = 2.35;
    beaconGroup.add(stem, gem);
    beaconGroup.position.set(bx, 0.5, bz);
    this.rootGroup.add(beaconGroup);

    // Base plinth frame
    var plinth = new THREE.Mesh(
      new THREE.BoxGeometry(8.8, 0.22, 8.8),
      new THREE.MeshStandardMaterial({ color: 0x151126, roughness: 0.65, metalness: 0.35 })
    );
    plinth.position.y = -0.14;
    this.rootGroup.add(plinth);

    var self = this;
    var vBase = world ? world.v_scale : 0.8;
    var wBase = world ? world.water_level_norm : 0.06;

    this.updaters.push(function (t) {
      var g = self.state.gis;
      var ex = vBase * g.exag * 1.8;
      uniforms.uExag.value = ex;
      uniforms.uContours.value = g.contours;
      uniforms.uSlopeBlend.value = g.slopeBlend;
      uniforms.uPassMode.value = self.passMode;
      mat.wireframe = (self.passMode === 4);

      var wy = Math.max(0.01, (wBase + g.waterShift) * ex);
      waterMesh.position.y = wy;
      waterMesh.visible = (wBase + g.waterShift) > 0.005;

      gem.rotation.y = t * 1.4;
      gem.position.y = 2.35 + Math.sin(t * 2.2) * 0.14;
      if (self.autoRotate) self.rootGroup.rotation.y = t * 0.09;
    });

    var label = world ? (world.name + ' (' + world.min_m + '–' + world.max_m + ' m)') : 'Real-World GIS Elevation';
    this.updateSceneTelemetry(label, ((N - 1) * (N - 1) * 2 / 1000).toFixed(1) + 'k Tris', world ? world.source : 'IGN / Copernicus DEM');
  };

  // =========================================================================
  // PUBLIC CONTROLS API
  // =========================================================================
  MelodiaTAShowcase.prototype.buildScene = function (key) {
    this.activeSceneKey = key;
    this.clearScene();
    if (this.rootGroup) this.rootGroup.rotation.set(0, 0, 0);
    if (key === 'chladni-silk') this.buildChladniScene();
    else if (key === 'sky-orrery') this.buildOrreryScene();
    else if (key === 'couture-shader') this.buildCoutureScene();
    else if (key === 'gis-atlas') this.buildGisScene();
  };

  MelodiaTAShowcase.prototype.setPassMode = function (modeIdx) {
    this.passMode = modeIdx;
  };

  MelodiaTAShowcase.prototype.applyChladniPreset = function (presetKey) {
    var p = CHLADNI_PRESETS[presetKey];
    if (!p) return null;
    this.state.chladni.n = p.n;
    this.state.chladni.m = p.m;
    this.state.chladni.amp = p.amp;
    this.state.chladni.seam = p.seam;
    this.state.chladni.irid = p.irid;
    this.updateSceneTelemetry(p.label, '32.8k Tris', 'GLSL Analytical Standing-Wave');
    return p;
  };

  MelodiaTAShowcase.prototype.applyCouturePreset = function (presetKey) {
    var p = COUTURE_PRESETS[presetKey];
    if (!p) return null;
    this.state.couture.preset = presetKey;
    this.state.couture.irid = p.irid;
    this.state.couture.parallax = p.parallax;
    this.state.couture.sparkle = p.sparkle;
    this.state.couture.cel = p.cel;
    return p;
  };

  MelodiaTAShowcase.prototype.setGisWorld = function (idx) {
    this.state.gis.worldIdx = idx;
    if (this.activeSceneKey === 'gis-atlas') {
      this.buildScene('gis-atlas');
    }
  };

  MelodiaTAShowcase.prototype.updateSceneTelemetry = function (title, tris, tech) {
    var elT = document.getElementById('ta-tele-scene');
    var elP = document.getElementById('ta-tele-tris');
    var elS = document.getElementById('ta-tele-shader');
    if (elT) elT.textContent = title;
    if (elP) elP.textContent = tris;
    if (elS) elS.textContent = tech;
  };

  MelodiaTAShowcase.prototype.animate = function () {
    var self = this;
    requestAnimationFrame(function () { self.animate(); });
    var t = this.clock ? this.clock.getElapsedTime() : 0;
    for (var i = 0; i < this.updaters.length; i++) {
      this.updaters[i](t);
    }
    if (this.controls) this.controls.update();
    if (this.renderer && this.scene && this.camera) {
      this.renderer.render(this.scene, this.camera);
    }

    this.fpsFrames++;
    var now = performance.now();
    if (now - this.fpsLast >= 500) {
      this.currentFps = Math.round((this.fpsFrames * 1000) / (now - this.fpsLast));
      var elFps = document.getElementById('ta-tele-fps');
      if (elFps) elFps.textContent = this.currentFps + ' FPS';
      this.fpsFrames = 0;
      this.fpsLast = now;
    }
  };

  window.MelodiaTAShowcase = MelodiaTAShowcase;
})(window, document);
