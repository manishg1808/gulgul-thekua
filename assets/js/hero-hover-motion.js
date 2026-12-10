/* Interactive Hover-Only WebGL Surface Motion (Hero & Footer)
   Based on Originkit hero-55 shader: rain streaks & auto-ripples disabled (0);
   expands warm golden ripples & cursor light pool only on pointer hover/move. */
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
    'uniform float uRain;',
    'uniform float uCover;',
    'uniform float uPScale;',
    'uniform float uReflect;',
    'uniform float uRipple;',
    'uniform float uStreak;',
    'uniform vec2  uCursor;',
    'uniform float uReach;',
    'uniform float uGlow;',
    'uniform float uPulseAmp;',
    'uniform float uEngaged;',
    'uniform vec4  uPulses[8];',
    'uniform float uNow;',
    'const float CAM_H = 1.0;',
    'const float TANH  = 0.45;',
    'const float FOG_K = 0.055;',
    'const float PULSE_SPEED = 1.1;',
    'const float PULSE_K = 14.0;',
    'const float PULSE_W = 0.16;',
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
    'vec3 pulseInfo(vec2 P) {',
    '  vec3 acc = vec3(0.0);',
    '  for (int i = 0; i < 8; i++) {',
    '    vec4 pl = uPulses[i];',
    '    if (pl.w < 0.5) continue;',
    '    float age = uNow - pl.z;',
    '    if (age < 0.0) continue;',
    '    vec2 v = P - pl.xy;',
    '    float r = length(v);',
    '    vec2 dir = v / max(r, 1e-5);',
    '    float rad = age * PULSE_SPEED;',
    '    float band = exp(-sq((r - rad) / PULSE_W));',
    '    float amp = exp(-age * 0.9) / (1.0 + rad * 1.5);',
    '    acc.xy += dir * sin(PULSE_K * (r - rad)) * band * amp;',
    '    float disc = 1.0 - smoothstep(rad * 0.75, rad * 1.15, r);',
    '    acc.z = max(acc.z, disc * exp(-age * 0.9));',
    '  }',
    '  return acc;',
    '}',
    'vec3 env(vec3 d) {',
    '  float up = clamp(d.y, -1.0, 1.0);',
    '  vec3 zen = uSky * 0.7;',
    '  vec3 hor = mix(uSky, uAccent, 0.45);',
    '  vec3 c = mix(hor, zen, smoothstep(0.0, 0.5, up));',
    '  c = mix(c * 0.35, c, smoothstep(-0.2, 0.0, up));',
    '  float band = exp(-sq(up / 0.07));',
    '  float az = atan(d.z, d.x);',
    '  float lamps = 0.0;',
    '  for (int i = 0; i < 4; i++) {',
    '    float fi = float(i);',
    '    float a0 = -2.30 + fi * 1.37;',
    '    lamps += exp(-sq((az - a0) / 0.14)) * (0.55 + 0.45 * fract(fi * 0.37 + 0.2));',
    '  }',
    '  c += uAccent * band * lamps * 2.0;',
    '  c += mix(uAccent, vec3(1.0, 0.86, 0.62), 0.65) * band * 0.25;',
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
    '    float pn = fbm4(P * uPScale + vec2(3.0, 0.0));',
    '    float lo = mix(0.74, 0.20, uCover);',
    '    float puddle = smoothstep(lo, lo + 0.09, pn);',
    '    puddle *= 1.0 / (1.0 + sq(fp * uPScale * 2.0));',
    '    float wetProgress = clamp(smoothstep(0.0, 0.75, uRain), 0.0, 1.0);',
    '    vec3 pulse = pulseInfo(P);',
    '    float wet = clamp(puddle * wetProgress + pulse.z * 0.65 * uEngaged * min(uPulseAmp, 1.0), 0.0, 1.0);',
    '    vec2 g = pulse.xy * (2.2 * uPulseAmp * uEngaged);',
    '    vec3 N = normalize(vec3(-g.x, 1.0, -g.y));',
    '    float grainFade = 1.0 / (1.0 + sq(fp * 26.0));',
    '    float grain = fbm3(P * 26.0);',
    '    vec3 albedo = uBase * (0.45 + 1.15 * mix(0.5, grain, grainFade));',
    '    albedo *= mix(1.0, 0.48, wet);',
    '    vec3 amb = mix(uSky, uAccent, 0.25) * 3.0;',
    '    col = albedo * amb * (0.55 + 0.45 * N.y);',
    '    col += mix(uSky, uAccent, 0.5) * wet * 0.10;',
    '    vec3 R = reflect(rd, N);',
    '    float F = 0.03 + 0.97 * pow(1.0 - clamp(dot(N, -rd), 0.0, 1.0), 5.0);',
    '    float refl = mix(0.03, 1.0, wet) * uReflect;',
    '    col += env(R) * F * refl;',
    '    if (uEngaged > 0.5 && uGlow > 0.0) {',
    '      float rr = length(P - uCursor);',
    '      float pool = exp(-sq(rr / max(uReach, 1e-3)));',
    '      col += uAccent * pool * uGlow * (0.14 + 0.86 * wet);',
    '    }',
    '    vec3 far = env(normalize(vec3(rd.x, 0.012, rd.z)));',
    '    col = mix(col, far, 1.0 - exp(-t * FOG_K));',
    '  } else {',
    '    col = env(rd);',
    '  }',
    '  vec2 v = (2.0 * gl_FragCoord.xy - uRes) / uRes.y;',
    '  float vig = smoothstep(0.75, 1.80, length(v * vec2(0.68, 1.0)));',
    '  col *= 1.0 - 0.65 * vig;',
    '  col += (hash12(gl_FragCoord.xy * 0.41 + fract(uTime)) - 0.5) * 0.008;',
    '  gl_FragColor = vec4(clamp(col, 0.0, 1.0), 1.0);',
    '}'
  ].join('\n');

  function mountSurface(host, opts) {
    if (!host) return;
    var canvas = document.createElement('canvas');
    canvas.style.cssText = 'position:absolute;inset:0;width:100%;height:100%;display:block;';
    host.appendChild(canvas);

    var gl = canvas.getContext('webgl', { alpha: false, antialias: false, powerPreference: 'high-performance' });
    if (!gl) return;

    var MAX_DPR = 2;
    var CHASE = 14;
    var MAX_PULSES = 8;
    var EMIT_DIST = 0.09;
    var PULSE_LIFE = 2.4;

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
      rain: gl.getUniformLocation(prog, 'uRain'),
      cover: gl.getUniformLocation(prog, 'uCover'),
      pScale: gl.getUniformLocation(prog, 'uPScale'),
      reflect: gl.getUniformLocation(prog, 'uReflect'),
      ripple: gl.getUniformLocation(prog, 'uRipple'),
      streak: gl.getUniformLocation(prog, 'uStreak'),
      cursor: gl.getUniformLocation(prog, 'uCursor'),
      reach: gl.getUniformLocation(prog, 'uReach'),
      glow: gl.getUniformLocation(prog, 'uGlow'),
      pulseAmp: gl.getUniformLocation(prog, 'uPulseAmp'),
      engaged: gl.getUniformLocation(prog, 'uEngaged'),
      pulses: gl.getUniformLocation(prog, 'uPulses[0]'),
      now: gl.getUniformLocation(prog, 'uNow')
    };

    var pitch = (28 * Math.PI) / 180;
    var sky = opts.sky;
    var base = opts.base;
    var accent = opts.accent;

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
    var pulseHead = 0, lastEmitX = 0, lastEmitZ = 0, hasEmitted = false;

    function project(nx, ny) {
      var rcx = nx * TANH, rcy = ny * TANH, rcz = -1;
      var inv = 1 / Math.hypot(rcx, rcy, rcz);
      var cx = rcx * inv, cy = rcy * inv, cz = rcz * inv;
      var cp = Math.cos(pitch), sp = Math.sin(pitch);
      var ry = cy * cp + cz * sp;
      var rz = -cy * sp + cz * cp;
      if (ry >= -1e-3) return null;
      var t = Math.min(CAM_H / -ry, 400);
      return [cx * t, rz * t];
    }

    window.addEventListener('pointermove', function (e) {
      if (!opts.isActive()) return;
      var r = host.getBoundingClientRect();
      if (r.width <= 0 || r.height <= 0) return;
      if (e.clientY < r.top || e.clientY > r.bottom) return;
      var nx = (2 * (e.clientX - r.left) - r.width) / r.height;
      var ny = (r.height - 2 * (e.clientY - r.top)) / r.height;
      var hit = project(nx, ny);
      if (!hit) return;
      aimX = hit[0]; aimZ = hit[1];
      if (!engaged) {
        curX = aimX; curZ = aimZ;
        lastEmitX = aimX; lastEmitZ = aimZ;
        hasEmitted = false;
      }
      engaged = true;
    }, { passive: true });

    var inView = true;
    var io = new IntersectionObserver(function (entries) {
      inView = entries.some(function (e) { return e.isIntersecting; });
    }, { threshold: 0.02 });
    io.observe(host);

    var clock = 0, last = 0;
    function frame(now) {
      requestAnimationFrame(frame);
      if (!inView || document.hidden || !opts.isActive()) {
        last = now;
        return;
      }
      var dt = last ? Math.min(0.05, (now - last) / 1000) : 0;
      last = now;
      clock += dt * 1.3;

      var k = 1 - Math.exp(-CHASE * dt);
      curX += (aimX - curX) * k;
      curZ += (aimZ - curZ) * k;

      if (engaged) {
        var dx = curX - lastEmitX, dz = curZ - lastEmitZ;
        if (!hasEmitted || dx * dx + dz * dz > EMIT_DIST * EMIT_DIST) {
          var o = pulseHead * 4;
          pulses[o] = curX;
          pulses[o + 1] = curZ;
          pulses[o + 2] = clock;
          pulses[o + 3] = 1;
          pulseHead = (pulseHead + 1) % MAX_PULSES;
          lastEmitX = curX; lastEmitZ = curZ;
          hasEmitted = true;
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
      gl.uniform3fv(u.sky, sky);
      gl.uniform3fv(u.base, base);
      gl.uniform3fv(u.accent, accent);
      gl.uniform1f(u.rain, 0.72);
      gl.uniform1f(u.cover, 0.62);
      gl.uniform1f(u.pScale, 0.17);
      gl.uniform1f(u.reflect, 1.35);
      gl.uniform1f(u.ripple, 0.0); // NO rain ripples
      gl.uniform1f(u.streak, 0.0); // NO falling rain streaks
      gl.uniform2f(u.cursor, curX, curZ);
      gl.uniform1f(u.reach, 0.55);
      gl.uniform1f(u.glow, 0.72);
      gl.uniform1f(u.pulseAmp, 1.25);
      gl.uniform1f(u.engaged, engaged ? 1 : 0);
      gl.uniform4fv(u.pulses, pulses);
      gl.uniform1f(u.now, clock);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
    }
    requestAnimationFrame(frame);
  }

  function init() {
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    var story = document.querySelector('[data-story]');

    mountSurface(document.querySelector('[data-hero-shader]'), {
      sky: [0x22 / 255, 0x10 / 255, 0x08 / 255],
      base: [0x4e / 255, 0x23 / 255, 0x10 / 255],
      accent: [0xdf / 255, 0x95 / 255, 0x43 / 255],
      isActive: function () { return !story || story.dataset.chapterActive === 'hero'; }
    });

    mountSurface(document.querySelector('[data-foot-shader]'), {
      sky: [0x19 / 255, 0x0c / 255, 0x06 / 255],
      base: [0x42 / 255, 0x1e / 255, 0x0d / 255],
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
