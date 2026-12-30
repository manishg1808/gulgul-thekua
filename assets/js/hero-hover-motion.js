/* Procedural 3D Wet-Puddle & Hover-Ripple Shader (Hero & Footer)
   3D perspective ground plane with textured matte islands, mirror-reflective puddles,
   and 3D foreshortened concentric water ripples on pointer hover (no falling rain). */
(function () {
  'use strict';

  var VERT_SRC = 'attribute vec2 a_pos; void main() { gl_Position = vec4(a_pos, 0.0, 1.0); }';

  var FRAG_SRC = [
    '#ifdef GL_FRAGMENT_PRECISION_HIGH',
    'precision highp float;',
    '#else',
    'precision mediump float;',
    '#endif',
    'uniform vec2  uRes;',
    'uniform float uTime;',
    'uniform float uPitch;',
    'uniform vec3  uSky;',
    'uniform vec3  uBase;',
    'uniform vec3  uAccent;',
    'uniform float uCover;',
    'uniform float uPScale;',
    'uniform float uReflect;',
    'uniform vec2  uCursor;',
    'uniform float uReach;',
    'uniform float uGlow;',
    'uniform float uPulseAmp;',
    'uniform float uEngaged;',
    'uniform vec4  uPulses[16];',
    'uniform float uNow;',
    'const float CAM_H = 1.0;',
    'const float TANH  = 0.45;',
    'const float FOG_K = 0.048;',
    'const float PULSE_SPEED = 0.92;',
    'const float PULSE_K = 24.0;',
    'const float PULSE_W = 0.20;',
    'float sq(float x) { return x * x; }',
    'float hash12(vec2 p) {',
    '  vec3 p3 = fract(vec3(p.xyx) * 0.1031);',
    '  p3 += dot(p3, p3.yzx + 19.19);',
    '  return fract((p3.x + p3.y) * p3.z);',
    '}',
    'float vn(vec2 p) {',
    '  vec2 i = floor(p); vec2 f = fract(p);',
    '  f = f * f * (3.0 - 2.0 * f);',
    '  return mix(mix(hash12(i), hash12(i + vec2(1.0, 0.0)), f.x),',
    '             mix(hash12(i + vec2(0.0, 1.0)), hash12(i + vec2(1.0, 1.0)), f.x), f.y);',
    '}',
    'float fbm3(vec2 p) {',
    '  float v = 0.0; float a = 0.5;',
    '  for (int i = 0; i < 3; i++) { v += a * vn(p); p = p * 2.07 + vec2(31.4, 17.1); a *= 0.5; }',
    '  return v / 0.875;',
    '}',
    'float fbm4(vec2 p) {',
    '  float v = 0.0; float a = 0.5;',
    '  for (int i = 0; i < 4; i++) { v += a * vn(p); p = p * 2.03 + vec2(11.7, 53.3); a *= 0.5; }',
    '  return v / 0.9375;',
    '}',
    'vec2 ambientRipples(vec2 P, float t) {',
    '  vec2 g = vec2(0.0);',
    '  vec2 cell = floor(P * 1.15);',
    '  vec2 local = fract(P * 1.15) - 0.5;',
    '  for (int j = -1; j <= 1; j++) {',
    '    for (int i = -1; i <= 1; i++) {',
    '      vec2 nb = cell + vec2(float(i), float(j));',
    '      float h1 = hash12(nb * 13.7);',
    '      float h2 = hash12(nb * 47.3 + 9.1);',
    '      if (h2 > 0.32) continue;',
    '      float phase = fract(t * 0.23 + h1);',
    '      vec2 center = vec2(h1 - 0.5, h2 - 0.5) * 0.65;',
    '      vec2 d = (local - vec2(float(i), float(j))) - center;',
    '      float r = length(d);',
    '      float rad = phase * 0.55;',
    '      float env = exp(-sq((r - rad) / 0.055)) * (1.0 - phase) * smoothstep(0.0, 0.12, phase);',
    '      vec2 dir = d / max(r, 1e-4);',
    '      g += dir * cos(28.0 * (r - rad)) * env;',
    '    }',
    '  }',
    '  return g;',
    '}',
    'vec3 pulseInfo(vec2 P) {',
    '  vec3 acc = vec3(0.0);',
    '  for (int i = 0; i < 16; i++) {',
    '    vec4 pl = uPulses[i];',
    '    if (pl.w < 0.5) continue;',
    '    float age = uNow - pl.z;',
    '    if (age < 0.0 || age > 2.8) continue;',
    '    vec2 v = P - pl.xy;',
    '    float r = length(v);',
    '    vec2 dir = v / max(r, 1e-5);',
    '    float rad = age * PULSE_SPEED;',
    '    float band = exp(-sq((r - rad) / PULSE_W));',
    '    float amp = smoothstep(0.0, 0.08, age) * exp(-age * 1.65) / (1.0 + rad * 1.15);',
    '    acc.xy += dir * sin(PULSE_K * (r - rad)) * band * amp;',
    '    float disc = 1.0 - smoothstep(rad * 0.72, rad * 1.15 + 0.001, r);',
    '    acc.z = max(acc.z, disc * exp(-age * 0.9));',
    '  }',
    '  return acc;',
    '}',
    'vec3 env(vec3 d) {',
    '  float up = clamp(d.y, -1.0, 1.0);',
    '  vec3 zen = uSky * 0.62;',
    '  vec3 hor = mix(uSky, uAccent, 0.42);',
    '  vec3 c = mix(hor, zen, smoothstep(0.0, 0.48, up));',
    '  c = mix(c * 0.35, c, smoothstep(-0.2, 0.0, up));',
    '  float band = exp(-sq(up / 0.09));',
    '  float az = atan(d.z, d.x + 1e-5);',
    '  float lamps = 0.0;',
    '  for (int i = 0; i < 4; i++) {',
    '    float fi = float(i);',
    '    float a0 = -2.30 + fi * 1.37;',
    '    lamps += exp(-sq((az - a0) / 0.18)) * (0.55 + 0.45 * fract(fi * 0.37 + 0.2));',
    '  }',
    '  c += uAccent * band * lamps * 1.65;',
    '  c += mix(uAccent, vec3(1.0, 0.90, 0.68), 0.60) * band * 0.35;',
    '  return c;',
    '}',
    'void main() {',
    '  vec2 q = (2.0 * gl_FragCoord.xy - uRes) / uRes.y;',
    '  vec3 rc = normalize(vec3(q * TANH, -1.0));',
    '  float cp = cos(uPitch); float sp = sin(uPitch);',
    '  vec3 rd = vec3(rc.x, rc.y * cp + rc.z * sp, -rc.y * sp + rc.z * cp);',
    '  vec3 col;',
    '  if (rd.y < -1e-3) {',
    '    float t = min(CAM_H / -rd.y, 400.0);',
    '    vec2 P = vec2(rd.x, rd.z) * t;',
    '    float fp = t * t * (2.0 * TANH / uRes.y) / CAM_H;',
    '    float pn = fbm4(P * uPScale + vec2(3.0 + uTime * 0.025, uTime * 0.012));',
    '    float lo = mix(0.72, 0.28, uCover + 0.04 * sin(uTime * 0.35));',
    '    float puddle = smoothstep(lo, lo + 0.075, pn);',
    '    puddle *= 1.0 / (1.0 + sq(fp * uPScale * 1.6));',
    '    vec3 pulse = pulseInfo(P);',
    '    float wet = clamp(puddle + pulse.z * 0.32, 0.0, 1.0);',
    '    vec2 ambRip = ambientRipples(P, uTime) * puddle * 0.19 / (1.0 + sq(fp * 32.0));',
    '    vec2 g = ambRip + pulse.xy * (0.48 * uPulseAmp);',
    '    vec3 N = normalize(vec3(-g.x, 1.0, -g.y));',
    '    float grainFade = 1.0 / (1.0 + sq(fp * 24.0));',
    '    float grain = fbm3(P * 24.0);',
    '    vec3 albedo = uBase * (0.42 + 1.15 * mix(0.5, grain, grainFade));',
    '    albedo *= mix(1.0, 0.40, wet);',
    '    vec3 amb = mix(uSky, uAccent, 0.25) * 1.45;',
    '    col = albedo * amb * (0.55 + 0.45 * N.y);',
    '    col += mix(uSky, uAccent, 0.45) * wet * 0.14;',
    '    vec3 R = reflect(rd, N);',
    '    float F = 0.16 + 0.84 * pow(max(1.0 - clamp(dot(N, -rd), 0.0, 1.0), 1e-4), 3.0);',
    '    float refl = mix(0.04, 1.0, wet) * uReflect;',
    '    col += env(R) * F * refl;',
    '    // Specular highlight along ripple slopes',
    '    float slope = length(g);',
    '    col += mix(uAccent, vec3(1.0, 0.92, 0.72), 0.5) * smoothstep(0.08, 0.65, slope) * (0.35 + 0.65 * wet) * 0.55;',
    '    if (uEngaged > 0.001 && uGlow > 0.0) {',
    '      float rr = length(P - uCursor);',
    '      float pool = exp(-sq(rr / max(uReach, 1e-3)));',
    '      col += uAccent * pool * uEngaged * uGlow * (0.16 + 0.84 * wet);',
    '    }',
    '    vec3 far = env(normalize(vec3(rd.x, 0.014, rd.z)));',
    '    col = mix(col, far, 1.0 - exp(-t * FOG_K));',
    '  } else {',
    '    col = env(rd);',
    '  }',
    '  vec2 v = (2.0 * gl_FragCoord.xy - uRes) / uRes.y;',
    '  float vig = smoothstep(0.75, 1.85, length(v * vec2(0.68, 1.0)));',
    '  col *= 1.0 - 0.58 * vig;',
    '  col += (hash12(gl_FragCoord.xy * 0.41 + fract(uTime)) - 0.5) * 0.008;',
    '  gl_FragColor = vec4(clamp(col, 0.0, 1.0), 1.0);',
    '}'
  ].join('\n');

  function mountSurface(host, opts) {
    if (!host) return;
    var canvas = document.createElement('canvas');
    canvas.style.cssText = 'position:absolute;inset:0;width:100%;height:100%;display:block;';
    host.appendChild(canvas);

    var gl = canvas.getContext('webgl', { alpha: false, antialias: false, powerPreference: 'high-performance' }) || canvas.getContext('experimental-webgl');
    if (!gl) return;

    // This full-screen ray-marched surface is expensive at native retina size.
    var MAX_DPR = 1.5;
    var CHASE = 6;
    var MAX_PULSES = 16;
    var EMIT_DIST = 0.10;
    var PULSE_LIFE = 2.8;

    function compile(type, src) {
      var sh = gl.createShader(type);
      if (!sh) return null;
      gl.shaderSource(sh, src);
      gl.compileShader(sh);
      if (!gl.getShaderParameter(sh, gl.COMPILE_STATUS)) {
        gl.deleteShader(sh);
        return null;
      }
      return sh;
    }

    var vs = compile(gl.VERTEX_SHADER, VERT_SRC);
    var fs = compile(gl.FRAGMENT_SHADER, FRAG_SRC);
    if (!vs || !fs) return;
    var prog = gl.createProgram();
    gl.attachShader(prog, vs);
    gl.attachShader(prog, fs);
    gl.linkProgram(prog);
    if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) return;
    gl.useProgram(prog);

    var buf = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, buf);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
    var locPos = gl.getAttribLocation(prog, 'a_pos');
    gl.enableVertexAttribArray(locPos);
    gl.vertexAttribPointer(locPos, 2, gl.FLOAT, false, 0, 0);

    var u = {
      res: gl.getUniformLocation(prog, 'uRes'),
      time: gl.getUniformLocation(prog, 'uTime'),
      pitch: gl.getUniformLocation(prog, 'uPitch'),
      sky: gl.getUniformLocation(prog, 'uSky'),
      base: gl.getUniformLocation(prog, 'uBase'),
      accent: gl.getUniformLocation(prog, 'uAccent'),
      cover: gl.getUniformLocation(prog, 'uCover'),
      pScale: gl.getUniformLocation(prog, 'uPScale'),
      reflect: gl.getUniformLocation(prog, 'uReflect'),
      cursor: gl.getUniformLocation(prog, 'uCursor'),
      reach: gl.getUniformLocation(prog, 'uReach'),
      glow: gl.getUniformLocation(prog, 'uGlow'),
      pulseAmp: gl.getUniformLocation(prog, 'uPulseAmp'),
      engaged: gl.getUniformLocation(prog, 'uEngaged'),
      pulses: gl.getUniformLocation(prog, 'uPulses[0]'),
      now: gl.getUniformLocation(prog, 'uNow')
    };

    var pitch = (21 * Math.PI) / 180;
    var bufW = 0, bufH = 0;
    function resize() {
      var dpr = Math.min(window.devicePixelRatio || 1, MAX_DPR);
      var bw = Math.max(1, Math.round((canvas.clientWidth || host.clientWidth || 1) * dpr));
      var bh = Math.max(1, Math.round((canvas.clientHeight || host.clientHeight || 1) * dpr));
      if (bw === bufW && bh === bufH) return;
      bufW = bw; bufH = bh;
      canvas.width = bw; canvas.height = bh;
      gl.viewport(0, 0, bw, bh);
    }
    var ro = new ResizeObserver(resize);
    ro.observe(host);
    resize();

    var CAM_H = 1.0, TANH = 0.45;
    var aimX = 0, aimZ = 0, curX = 0, curZ = 0, engaged = false;
    var pulses = new Float32Array(MAX_PULSES * 4);
    var pulseHead = 0, lastEmitX = 0, lastEmitZ = 0, lastPulse = -1, hover = 0;
    var clock = 0, last = 0;

    function project(nx, ny) {
      var rcx = nx * TANH, rcy = ny * TANH, rcz = -1;
      var inv = 1 / Math.hypot(rcx, rcy, rcz);
      var cx = rcx * inv, cy = rcy * inv, cz = rcz * inv;
      var cp = Math.cos(pitch), sp = Math.sin(pitch);
      var ry = Math.min(-0.06, cy * cp + cz * sp);
      var rz = -cy * sp + cz * cp;
      var t = Math.min(CAM_H / -ry, 400);
      return [cx * t, rz * t];
    }

    function emitPulse(x, z) {
      var o = pulseHead * 4;
      pulses[o] = x;
      pulses[o + 1] = z;
      pulses[o + 2] = clock;
      pulses[o + 3] = 1;
      pulseHead = (pulseHead + 1) % MAX_PULSES;
      lastEmitX = x; lastEmitZ = z;
      lastPulse = clock;
    }

    function leave() { engaged = false; }
    window.addEventListener('blur', leave);
    document.addEventListener('pointerleave', leave);
    window.addEventListener('pointercancel', leave);
    window.addEventListener('pointerup', function (e) {
      if (e.pointerType === 'touch') leave();
    });
    window.addEventListener('pointermove', function (e) {
      if (!opts.isActive()) return;
      var r = host.getBoundingClientRect();
      if (r.width <= 0 || r.height <= 0) return;
      if (e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom) return leave();
      var nx = (2 * (e.clientX - r.left) - r.width) / r.height;
      var ny = (r.height - 2 * (e.clientY - r.top)) / r.height;
      var hit = project(nx, ny);
      aimX = hit[0]; aimZ = hit[1];
      if (!engaged) {
        curX = aimX; curZ = aimZ;
        emitPulse(curX, curZ);
      }
      engaged = true;
    }, { passive: true });

    var inView = true;
    var io = new IntersectionObserver(function (entries) {
      inView = entries.some(function (e) { return e.isIntersecting; });
      if (inView) queueFrame();
    }, { threshold: 0.02 });
    io.observe(host);

    var frameId = 0;
    function queueFrame() {
      if (!frameId) frameId = requestAnimationFrame(frame);
    }
    function frame(now) {
      frameId = 0;
      if (!inView || document.hidden || !opts.isActive()) {
        leave();
        hover = 0;
        pulses.fill(0);
        last = now;
        return;
      }
      queueFrame();
      var dt = last ? Math.min(0.05, (now - last) / 1000) : 0;
      last = now;
      clock += dt;
      hover += ((engaged ? 1 : 0) - hover) * (1 - Math.exp(-8 * dt));

      var k = 1 - Math.exp(-CHASE * dt);
      curX += (aimX - curX) * k;
      curZ += (aimZ - curZ) * k;

      if (engaged) {
        var dx = curX - lastEmitX, dz = curZ - lastEmitZ;
        if (clock - lastPulse >= 0.09 && dx * dx + dz * dz > EMIT_DIST * EMIT_DIST) {
          emitPulse(curX, curZ);
        }
      }

      for (var i = 0; i < MAX_PULSES; i++) {
        if (pulses[i * 4 + 3] > 0.5 && clock - pulses[i * 4 + 2] > PULSE_LIFE) {
          pulses[i * 4 + 3] = 0;
        }
      }

      resize();
      gl.uniform2f(u.res, bufW, bufH);
      gl.uniform1f(u.time, clock);
      gl.uniform1f(u.pitch, pitch);
      gl.uniform3fv(u.sky, opts.sky);
      gl.uniform3fv(u.base, opts.base);
      gl.uniform3fv(u.accent, opts.accent);
      gl.uniform1f(u.cover, 0.56);
      gl.uniform1f(u.pScale, 0.24);
      gl.uniform1f(u.reflect, 1.25);
      gl.uniform2f(u.cursor, curX, curZ);
      gl.uniform1f(u.reach, 0.65);
      gl.uniform1f(u.glow, 0.28);
      gl.uniform1f(u.pulseAmp, 1.45);
      gl.uniform1f(u.engaged, hover);
      gl.uniform4fv(u.pulses, pulses);
      gl.uniform1f(u.now, clock);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
    }

    document.addEventListener('visibilitychange', function () { if (!document.hidden) queueFrame(); });
    window.addEventListener('scroll', queueFrame, { passive: true });
    queueFrame();
  }

  function init() {
    var story = document.querySelector('[data-story]');

    mountSurface(document.querySelector('[data-hero-shader]'), {
      sky: [0.34, 0.19, 0.08],
      base: [0.18, 0.075, 0.03],
      accent: [0.92, 0.64, 0.26],
      isActive: function () { return !story || !story.dataset.chapterActive || story.dataset.chapterActive === 'hero'; }
    });

    mountSurface(document.querySelector('[data-foot-shader]'), {
      sky: [0.28, 0.14, 0.06],
      base: [0.18, 0.07, 0.025],
      accent: [0xc9 / 255, 0x9a / 255, 0x2e / 255],
      isActive: function () { return true; }
    });
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
}());
