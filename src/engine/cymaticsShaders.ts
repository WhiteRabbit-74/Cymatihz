const CYMATICS_UNIFORMS_GLSL = /* glsl */ `
  uniform float uTime;
  uniform vec4 uFreqs;      // up to 4 active frequencies (Hz)
  uniform vec4 uWeights;    // active weights for each frequency
  uniform int uMirror;      // 0 = off, 1 = two, 2 = four
  uniform int uShapeType;   // 0..25 exact container shape index
  uniform float uBeatPulse;
  uniform float uSubEnergy;
  uniform float uMidEnergy;
  uniform float uHighEnergy;
  uniform vec3 uMetricScale;
  uniform int uGradientIters;
  uniform sampler2D uWaveTex;
  uniform float uWaveEnabled;
  uniform float uGridN;
  uniform float uTilesX;
  uniform float uTilesY;
  uniform float uAudioActive;
  uniform sampler2D uCustomSdfTex;
  uniform float uHasCustomSdf;
  uniform sampler2D uCircleModesTex;
  uniform sampler2D uSquareModesTex;
  uniform vec4 uChladniModeIdx;
  uniform vec4 uChladniModeWeight;
  uniform vec4 uChladniModeM;
  uniform float uChladniResonance;
  uniform sampler2D uPlateWaveTex;
  uniform float uPlateWaveActive;
  uniform float uPlateMedium;
  uniform int uColorTheme;
`;

const CYMATICS_MATH_GLSL = /* glsl */ `

  // Loop-free Bessel lookup J_m(x) sampled from rows 24..32 of uCircleModesTex (x in [0, 30])
  float besselJ(float mFloat, float xRaw) {
    float x = clamp(abs(xRaw) / 30.0, 0.0, 1.0) * 127.0;
    float x0 = floor(x);
    float x1 = min(127.0, x0 + 1.0);
    float tx = x - x0;
    float m = floor(clamp(mFloat, 0.0, 8.0) + 0.5);
    float v = (24.0 + m + 0.5) / 33.0;
    float s0 = texture2D(uCircleModesTex, vec2((x0 + 0.5) / 128.0, v)).r;
    float s1 = texture2D(uCircleModesTex, vec2((x1 + 0.5) / 128.0, v)).r;
    return mix(s0, s1, tx);
  }

  // Linearly interpolate exact Kirchhoff circular plate radial eigenmode R_{mn}(r) scaled to container rim (r <= 0.95)
  float sampleCircleModeRadial(float r, float modeIdx) {
    float x = clamp(r / 0.95, 0.0, 1.0) * 127.0;
    float x0 = floor(x);
    float x1 = min(127.0, x0 + 1.0);
    float tx = x - x0;
    float v = (clamp(modeIdx, 0.0, 23.0) + 0.5) / 33.0;
    float s0 = texture2D(uCircleModesTex, vec2((x0 + 0.5) / 128.0, v)).r;
    float s1 = texture2D(uCircleModesTex, vec2((x1 + 0.5) / 128.0, v)).r;
    return mix(s0, s1, tx);
  }

  // Bilinearly interpolate exact Rayleigh-Ritz square plate eigenmode aligned to container edge (|xz| <= 0.92)
  float sampleSquareModeGrid(vec2 xz, float modeIdx) {
    float tileX = mod(clamp(modeIdx, 0.0, 31.0), 8.0);
    float tileY = floor(clamp(modeIdx, 0.0, 31.0) / 8.0);
    vec2 local = clamp((xz / 0.92) * 0.5 + 0.5, 0.0, 1.0) * 47.0;
    float x0 = floor(local.x);
    float y0 = floor(local.y);
    float x1 = min(47.0, x0 + 1.0);
    float y1 = min(47.0, y0 + 1.0);
    vec2 f = local - vec2(x0, y0);
    vec2 atlas = vec2(384.0, 192.0);
    vec2 base = vec2(tileX * 48.0, tileY * 48.0);
    float c00 = texture2D(uSquareModesTex, (base + vec2(x0, y0) + 0.5) / atlas).r;
    float c10 = texture2D(uSquareModesTex, (base + vec2(x1, y0) + 0.5) / atlas).r;
    float c01 = texture2D(uSquareModesTex, (base + vec2(x0, y1) + 0.5) / atlas).r;
    float c11 = texture2D(uSquareModesTex, (base + vec2(x1, y1) + 0.5) / atlas).r;
    return mix(mix(c00, c10, f.x), mix(c01, c11, f.x), f.y);
  }

  // Bilinearly sample instantaneous 2D Wave PDE height (.r) from 256x256 ping-pong FBO
  float samplePlateWaveRipple(vec2 xz) {
    vec2 g = clamp(xz * 0.5 + 0.5, 0.0, 1.0) * 255.0;
    float x0 = floor(g.x);
    float y0 = floor(g.y);
    float x1 = min(255.0, x0 + 1.0);
    float y1 = min(255.0, y0 + 1.0);
    vec2 f = g - vec2(x0, y0);
    float e00 = texture2D(uPlateWaveTex, (vec2(x0, y0) + 0.5) / 256.0).r;
    float e10 = texture2D(uPlateWaveTex, (vec2(x1, y0) + 0.5) / 256.0).r;
    float e01 = texture2D(uPlateWaveTex, (vec2(x0, y1) + 0.5) / 256.0).r;
    float e11 = texture2D(uPlateWaveTex, (vec2(x1, y1) + 0.5) / 256.0).r;
    return mix(mix(e00, e10, f.x), mix(e01, e11, f.x), f.y);
  }

  vec2 fetchSliceBilinear(float fx, float fy, float iz) {
    float x0 = floor(fx);
    float y0 = floor(fy);
    float x1 = min(uGridN - 1.0, x0 + 1.0);
    float y1 = min(uGridN - 1.0, y0 + 1.0);
    float tx = fx - x0;
    float ty = fy - y0;

    float tileX = mod(iz, uTilesX);
    float tileY = floor(iz / uTilesX);
    vec2 atlasSize = vec2(uGridN * uTilesX, uGridN * uTilesY);
    vec2 base = vec2(tileX * uGridN, tileY * uGridN);

    vec2 c00 = texture2D(uWaveTex, (base + vec2(x0, y0) + 0.5) / atlasSize).rb;
    vec2 c10 = texture2D(uWaveTex, (base + vec2(x1, y0) + 0.5) / atlasSize).rb;
    vec2 c01 = texture2D(uWaveTex, (base + vec2(x0, y1) + 0.5) / atlasSize).rb;
    vec2 c11 = texture2D(uWaveTex, (base + vec2(x1, y1) + 0.5) / atlasSize).rb;

    return mix(mix(c00, c10, tx), mix(c01, c11, tx), ty);
  }

  vec2 sampleWaveAtlas(vec3 p) {
    vec3 g = clamp((p + 1.2) / 2.4, 0.0, 1.0) * max(1.0, uGridN - 1.0);
    float z0 = floor(g.z);
    float z1 = min(uGridN - 1.0, z0 + 1.0);
    float tz = g.z - z0;
    vec2 s0 = fetchSliceBilinear(g.x, g.y, z0);
    vec2 s1 = fetchSliceBilinear(g.x, g.y, z1);
    return mix(s0, s1, tz);
  }

  vec4 fetchCustomSdfSlice(float fx, float fy, float iz) {
    float x0 = floor(fx);
    float y0 = floor(fy);
    float x1 = min(31.0, x0 + 1.0);
    float y1 = min(31.0, y0 + 1.0);
    float tx = fx - x0;
    float ty = fy - y0;
    float tileX = mod(iz, 8.0);
    float tileY = floor(iz / 8.0);
    vec2 atlasSize = vec2(256.0, 128.0);
    vec2 base = vec2(tileX * 32.0, tileY * 32.0);
    vec4 c00 = texture2D(uCustomSdfTex, (base + vec2(x0, y0) + 0.5) / atlasSize);
    vec4 c10 = texture2D(uCustomSdfTex, (base + vec2(x1, y0) + 0.5) / atlasSize);
    vec4 c01 = texture2D(uCustomSdfTex, (base + vec2(x0, y1) + 0.5) / atlasSize);
    vec4 c11 = texture2D(uCustomSdfTex, (base + vec2(x1, y1) + 0.5) / atlasSize);
    return mix(mix(c00, c10, tx), mix(c01, c11, tx), ty);
  }

  vec4 sampleCustomSdf(vec3 p) {
    vec3 g = clamp((p + 1.2) / 2.4, 0.0, 1.0) * 31.0;
    float z0 = floor(g.z);
    float z1 = min(31.0, z0 + 1.0);
    float tz = g.z - z0;
    vec4 raw = mix(fetchCustomSdfSlice(g.x, g.y, z0), fetchCustomSdfSlice(g.x, g.y, z1), tz);
    vec3 grad = raw.xyz * 2.0 - 1.0;
    float dist = (raw.w * 2.0 - 1.0) * 1.2;
    return vec4(grad, dist);
  }

  float freqToK(float f) {
    float safeF = max(0.05, f);
    if (safeF < 1.0) {
      return 1.6 + safeF * 1.8;
    }
    return 2.4 + log2(safeF) * 1.38;
  }

  // Strict analytical boundary containment so particles NEVER escape any shape
  vec3 clampToContainer(vec3 p, int shapeType) {
#if !defined(ACTIVE_SHAPE) || ACTIVE_SHAPE == 0
    if (shapeType == 0) {
      // Sphere (Orb)
      float r = length(p);
      if (r > 0.96) p *= (0.96 / r);
      return p;
    }
#endif
#if !defined(ACTIVE_SHAPE) || ACTIVE_SHAPE == 1
    if (shapeType == 1) {
      // Cube
      return clamp(p, vec3(-0.86), vec3(0.86));
    }
#endif
#if !defined(ACTIVE_SHAPE) || ACTIVE_SHAPE == 2
    if (shapeType == 2) {
      // Cylinder
      p.y = clamp(p.y, -0.86, 0.86);
      float r = length(p.xz);
      if (r > 0.84) p.xz *= (0.84 / r);
      return p;
    }
#endif
#if !defined(ACTIVE_SHAPE) || ACTIVE_SHAPE == 3
    if (shapeType == 3) {
      // Regular Pyramid
      p.y = clamp(p.y, -0.84, 0.84);
      float hs = max(0.005, ((0.86 - p.y) / 1.72) * 0.86);
      p.xz = clamp(p.xz, vec2(-hs), vec2(hs));
      return p;
    }
#endif
#if !defined(ACTIVE_SHAPE) || ACTIVE_SHAPE == 4
    if (shapeType == 4) {
      // Torus (R = 0.66, tube <= 0.31)
      float R = 0.66;
      float xzLen = max(0.0001, length(p.xz));
      vec3 ringPt = vec3((p.x / xzLen) * R, 0.0, (p.z / xzLen) * R);
      vec3 offset = p - ringPt;
      float d = length(offset);
      if (d > 0.31) offset *= (0.31 / d);
      return ringPt + offset;
    }
#endif
#if !defined(ACTIVE_SHAPE) || ACTIVE_SHAPE == 5
    if (shapeType == 5) {
      // Cheops Pyramid (wireframe baseHalf=0.94, baseY=-0.62, apexY=0.60) + 0.15-wide shaft
      float baseY = -0.62;
      float apexY = 0.60;
      if (p.y < baseY) {
        p.y = clamp(p.y, -1.04, baseY);
        p.xz = clamp(p.xz, vec2(-0.068), vec2(0.068));
        return p;
      }
      p.y = clamp(p.y, baseY, apexY - 0.015);
      float hs = max(0.005, ((apexY - p.y) / (apexY - baseY)) * 0.91);
      p.xz = clamp(p.xz, vec2(-hs), vec2(hs));
      return p;
    }
#endif
#if !defined(ACTIVE_SHAPE) || ACTIVE_SHAPE == 7
    if (shapeType == 7) {
      // Circular Chladni Cymatics Plate (flat horizontal sand disc)
      p.y = clamp(p.y, -0.014, 0.014);
      float r = length(p.xz);
      if (r > 0.95) p.xz *= (0.95 / r);
      return p;
    }
#endif
#if !defined(ACTIVE_SHAPE) || ACTIVE_SHAPE == 8
    if (shapeType == 8) {
      // Square Chladni Cymatics Plate
      p.y = clamp(p.y, -0.014, 0.014);
      p.xz = clamp(p.xz, vec2(-0.92), vec2(0.92));
      return p;
    }
#endif
#if !defined(ACTIVE_SHAPE) || ACTIVE_SHAPE == 9
    if (shapeType == 9) {
      // Bent Pyramid (Dahshur): wireframe base=0.94, bend=0.62
      float baseY = -0.62;
      float bendY = -0.16;
      float apexY = 0.43;
      p.y = clamp(p.y, baseY, apexY - 0.015);
      float hs = 0.01;
      if (p.y <= bendY) {
        float t = (p.y - baseY) / (bendY - baseY);
        hs = mix(0.91, 0.60, t);
      } else {
        float t = (p.y - bendY) / (apexY - bendY);
        hs = max(0.005, mix(0.60, 0.0, t));
      }
      p.xz = clamp(p.xz, vec2(-hs), vec2(hs));
      return p;
    }
#endif
#if !defined(ACTIVE_SHAPE) || ACTIVE_SHAPE == 10
    if (shapeType == 10) {
      // Step Pyramid of Djoser (Saqqara): 6 mastaba tiers + 0.18-wide shaft + 0.34 vault
      float baseY = -0.58;
      if (p.y < baseY) {
        p.y = clamp(p.y, -1.01, baseY);
        if (p.y > -0.92) {
          p.xz = clamp(p.xz, vec2(-0.082), vec2(0.082));
        } else {
          p.xz = clamp(p.xz, vec2(-0.155), vec2(0.155));
        }
        return p;
      }
      float tierH = 0.155;
      p.y = clamp(p.y, baseY, baseY + 6.0 * tierH - 0.01);
      float tierIdx = clamp(floor((p.y - baseY) / tierH), 0.0, 5.0);
      float hs = (0.96 - tierIdx * 0.13) * 0.965;
      p.x = clamp(p.x, -hs, hs);
      p.z = clamp(p.z, -hs * 0.91, hs * 0.91);
      return p;
    }
#endif
#if !defined(ACTIVE_SHAPE) || ACTIVE_SHAPE == 11
    if (shapeType == 11) {
      // Dome / Pantheon Rotunda (floorY=-0.58, springY=-0.05, R=0.90)
      float floorY = -0.58;
      float springY = -0.05;
      float R = 0.90;
      p.y = clamp(p.y, floorY, springY + R);
      if (p.y <= springY) {
        float r = length(p.xz);
        if (r > R) p.xz *= (R / r);
      } else {
        vec3 d = p - vec3(0.0, springY, 0.0);
        float dl = length(d);
        if (dl > R) p = vec3(0.0, springY, 0.0) + d * (R / dl);
      }
      return p;
    }
#endif
#if !defined(ACTIVE_SHAPE) || ACTIVE_SHAPE == 12
    if (shapeType == 12) {
      // Gobekli Tepe Enclosure D
      float r = length(p.xz);
      if (r > 1.00) p.xz *= (1.00 / r);
      float maxH = (r < 0.34) ? 0.25 : 0.02;
      p.y = clamp(p.y, -0.55, maxH);
      return p;
    }
#endif
#if !defined(ACTIVE_SHAPE) || ACTIVE_SHAPE == 13
    if (shapeType == 13) {
      // Red Pyramid (Dahshur 43°22'): wireframe baseHalf=1.02
      float baseY = -0.56;
      float apexY = 0.41;
      p.y = clamp(p.y, baseY, apexY - 0.015);
      float hs = max(0.005, ((apexY - p.y) / (apexY - baseY)) * 0.995);
      p.xz = clamp(p.xz, vec2(-hs), vec2(hs));
      return p;
    }
#endif
#if !defined(ACTIVE_SHAPE) || ACTIVE_SHAPE == 14
    if (shapeType == 14) {
      // Giza Plateau (3 Pyramids): clamp strictly inside nearest pyramid wireframe
      float baseY = -0.52;
      vec2 c1 = vec2(0.0, 0.0);
      vec2 c2 = vec2(-0.72, -0.62);
      vec2 c3 = vec2(0.68, 0.64);
      float d1 = length(p.xz - c1);
      float d2 = length(p.xz - c2);
      float d3 = length(p.xz - c3);
      vec2 center = c1;
      float baseHs = 0.50;
      float height = 0.66;
      if (d2 < d1 && d2 < d3) {
        center = c2; baseHs = 0.46; height = 0.64;
      } else if (d3 < d1 && d3 < d2) {
        center = c3; baseHs = 0.265; height = 0.34;
      }
      float apexY = baseY + height;
      p.y = clamp(p.y, baseY, apexY - 0.012);
      float hs = max(0.005, ((apexY - p.y) / height) * baseHs);
      p.xz = center + clamp(p.xz - center, vec2(-hs), vec2(hs));
      return p;
    }
#endif
#if !defined(ACTIVE_SHAPE) || ACTIVE_SHAPE == 15
    if (shapeType == 15) {
      // Newgrange Mound & Passage (strictly inside 0.94/0.66 dome)
      float floorY = -0.48;
      p.y = clamp(p.y, floorY, 0.15);
      float r = length(p.xz);
      if (r > 0.90) p.xz *= (0.90 / r);
      float maxY = floorY + 0.63 * sqrt(max(0.0, 1.0 - min(1.0, (r * r) / (0.94 * 0.94))));
      p.y = min(p.y, maxY);
      return p;
    }
#endif
#if !defined(ACTIVE_SHAPE) || ACTIVE_SHAPE == 16
    if (shapeType == 16) {
      // Step Pyramid (Kukulcan): 9 authentic Maya terraces matching wireframe & FDTD mask
      float baseY = -0.64;
      float tierH = 0.12;
      p.y = clamp(p.y, baseY, baseY + 9.0 * tierH - 0.01);
      float tierIdx = clamp(floor((p.y - baseY) / tierH), 0.0, 8.0);
      float hs = (0.94 - tierIdx * 0.092) * 0.965;
      p.xz = clamp(p.xz, vec2(-hs), vec2(hs));
      return p;
    }
#endif
#if !defined(ACTIVE_SHAPE) || ACTIVE_SHAPE == 17
    if (shapeType == 17) {
      // Merkaba: exact half-space projection onto union of TetA and TetB (slightly inside 0.68 wireframe)
      float s = 0.65;
      float invS3 = 0.57735027;
      vec3 n0 = vec3(1.0, 1.0, -1.0) * invS3;
      vec3 n1 = vec3(1.0, -1.0, 1.0) * invS3;
      vec3 n2 = vec3(-1.0, 1.0, 1.0) * invS3;
      vec3 n3 = vec3(-1.0, -1.0, -1.0) * invS3;
      float off = s * invS3;

      float maxA = max(max(dot(p, n0) - off, dot(p, n1) - off), max(dot(p, n2) - off, dot(p, n3) - off));
      float maxB = max(max(dot(-p, n0) - off, dot(-p, n1) - off), max(dot(-p, n2) - off, dot(-p, n3) - off));
      if (maxA <= 0.0 || maxB <= 0.0) return p;

      if (maxA <= maxB) {
        float d0 = dot(p, n0) - off; if (d0 > 0.0) p -= n0 * d0;
        float d1 = dot(p, n1) - off; if (d1 > 0.0) p -= n1 * d1;
        float d2 = dot(p, n2) - off; if (d2 > 0.0) p -= n2 * d2;
        float d3 = dot(p, n3) - off; if (d3 > 0.0) p -= n3 * d3;
      } else {
        vec3 q = -p;
        float d0 = dot(q, n0) - off; if (d0 > 0.0) q -= n0 * d0;
        float d1 = dot(q, n1) - off; if (d1 > 0.0) q -= n1 * d1;
        float d2 = dot(q, n2) - off; if (d2 > 0.0) q -= n2 * d2;
        float d3 = dot(q, n3) - off; if (d3 > 0.0) q -= n3 * d3;
        p = -q;
      }
      return p;
    }
#endif
#if !defined(ACTIVE_SHAPE) || ACTIVE_SHAPE == 18
    if (shapeType == 18) {
      // Megalith Stonehenge (pillars up to y=0.12, lintels up to y=0.20)
      p.y = clamp(p.y, -0.55, 0.18);
      float r = length(p.xz);
      if (r > 0.95) p.xz *= (0.95 / r);
      return p;
    }
#endif
#if !defined(ACTIVE_SHAPE) || ACTIVE_SHAPE == 19
    if (shapeType == 19) {
      // Khafre (Malanga SAR Study):
      // Above baseY=-0.35 -> strictly inside 0.84 pyramid slope
      // [-0.92, -0.35] -> strictly inside nearest of the 5 vertical 0.14-wide shaft boxes!
      // [-1.13, -0.92] -> strictly inside subterranean 0.84-wide cubic chamber box
      float baseY = -0.35;
      float apexY = 0.78;
      if (p.y < baseY) {
        p.y = clamp(p.y, -1.13, baseY);
        if (p.y <= -0.92) {
          p.xz = clamp(p.xz, vec2(-0.395), vec2(0.395));
          return p;
        }
        // Snap strictly inside nearest of the 5 vertical shafts: (0,0), (±0.28, ±0.28)
        vec2 c0 = vec2(0.0, 0.0);
        vec2 c1 = vec2(-0.28, -0.28);
        vec2 c2 = vec2(0.28, -0.28);
        vec2 c3 = vec2(-0.28, 0.28);
        vec2 c4 = vec2(0.28, 0.28);
        vec2 bestC = c0;
        float bestD = length(p.xz - c0);
        float d = length(p.xz - c1); if (d < bestD) { bestD = d; bestC = c1; }
        d = length(p.xz - c2); if (d < bestD) { bestD = d; bestC = c2; }
        d = length(p.xz - c3); if (d < bestD) { bestD = d; bestC = c3; }
        d = length(p.xz - c4); if (d < bestD) { bestD = d; bestC = c4; }
        p.xz = bestC + clamp(p.xz - bestC, vec2(-0.062), vec2(0.062));
        return p;
      }
      p.y = clamp(p.y, baseY, apexY - 0.015);
      float hs = max(0.005, ((apexY - p.y) / (apexY - baseY)) * 0.81);
      p.xz = clamp(p.xz, vec2(-hs), vec2(hs));
      return p;
    }
#endif
#if !defined(ACTIVE_SHAPE) || ACTIVE_SHAPE == 20
    if (shapeType == 20) {
      // Ħal Saflieni Hypogeum (Malta): Main Oval Hall + Oracle Room + Resonator Niche (strict cos dome profile)
      float floorY = -0.36;
      if (p.x < -0.56) {
        p.x = clamp(p.x, -0.785, -0.56);
        p.y = clamp(p.y, floorY + 0.06, floorY + 0.315);
        p.z = clamp(p.z, -0.055, 0.135);
        return p;
      }
      bool isMain = p.x >= 0.0;
      float cx = isMain ? 0.28 : -0.28;
      float cz = isMain ? 0.0 : 0.04;
      float rx = isMain ? 0.455 : 0.375;
      float ry = isMain ? 0.555 : 0.475;
      float rz = isMain ? 0.355 : 0.295;
      float minY = isMain ? floorY : floorY + 0.02;
      p.y = clamp(p.y, minY, minY + ry * 0.96);
      float yn = clamp((p.y - minY) / ry, 0.0, 0.985);
      float shrink = sqrt(max(0.015, 1.0 - yn * yn));
      vec2 rel = vec2((p.x - cx) / (rx * shrink), (p.z - cz) / (rz * shrink));
      float relLen = length(rel);
      if (relLen > 1.0) {
        rel /= relLen;
        p.x = cx + rel.x * rx * shrink;
        p.z = cz + rel.y * rz * shrink;
      }
      return p;
    }
#endif
#if !defined(ACTIVE_SHAPE) || ACTIVE_SHAPE == 21
    if (shapeType == 21) {
      // Chavín de Huántar (Peru): cross-corridors + taller Lanzón sanctum
      p.y = clamp(p.y, -0.26, 0.36);
      bool inCenter = abs(p.x) <= 0.21 && abs(p.z) <= 0.21;
      if (!inCenter) {
        p.y = min(p.y, 0.21);
        float dEW = abs(p.z);
        float dNS = abs(p.x);
        if (dEW <= dNS) {
          p.x = clamp(p.x, -0.86, 0.86);
          p.z = clamp(p.z, -0.125, 0.125);
        } else {
          p.x = clamp(p.x, -0.135, 0.135);
          p.z = clamp(p.z, -0.72, 0.72);
        }
      }
      return p;
    }
#endif
#if !defined(ACTIVE_SHAPE) || ACTIVE_SHAPE == 22
    if (shapeType == 22) {
      // Epidaurus Theatre: Orchestra (r<=0.34) + 55-step semicircular limestone cavea (z<=0.04)
      float baseY = -0.46;
      float r = length(p.xz);
      if (r > 0.92) {
        p.xz *= (0.92 / r);
        r = 0.92;
      }
      if (p.z > 0.04 && r > 0.33) {
        p.z = 0.04;
        float maxX = sqrt(max(0.001, 0.92 * 0.92 - p.z * p.z));
        p.x = clamp(p.x, -maxX, maxX);
        r = length(p.xz);
      }
      float seatFloor = r <= 0.34 ? baseY : baseY + ((r - 0.34) / 0.58) * 0.52;
      p.y = clamp(p.y, seatFloor, seatFloor + 0.34);
      return p;
    }
#endif
#if !defined(ACTIVE_SHAPE) || ACTIVE_SHAPE == 23
    if (shapeType == 23) {
      // Hagia Sophia: central 31.8m pendentive dome + East/West axial semidomes
      float floorY = -0.56;
      float springY = 0.18;
      if (abs(p.x) <= 0.44 && abs(p.z) <= 0.44) {
        p.y = clamp(p.y, floorY, springY + 0.435);
        if (p.y > springY) {
          float yn = clamp((p.y - springY) / 0.45, 0.0, 0.98);
          float shrink = sqrt(max(0.015, 1.0 - yn * yn));
          float r = length(p.xz);
          float maxR = 0.44 * shrink;
          if (r > maxR) p.xz *= (maxR / r);
        }
        return p;
      }
      float side = p.x >= 0.0 ? 1.0 : -1.0;
      float cx = side * 0.48;
      p.y = clamp(p.y, floorY, floorY + 0.72);
      float yn = clamp((p.y - (floorY + 0.50)) / 0.25, 0.0, 0.98);
      float shrink = p.y > (floorY + 0.50) ? sqrt(max(0.02, 1.0 - yn * yn)) : 1.0;
      vec2 d = p.xz - vec2(cx, 0.0);
      float dl = length(d);
      float maxR = 0.35 * shrink;
      if (dl > maxR) p.xz = vec2(cx, 0.0) + d * (maxR / dl);
      return p;
    }
#endif
#if !defined(ACTIVE_SHAPE) || ACTIVE_SHAPE == 24
    if (shapeType == 24) {
      // Pisa Baptistery: marble cylinder + hemispherical upper dome (cos profile)
      float floorY = -0.58;
      float springY = 0.04;
      float R = 0.685;
      float domeH = 0.665;
      p.y = clamp(p.y, floorY, springY + domeH);
      float yn = clamp((p.y - springY) / 0.68, 0.0, 0.985);
      float shrink = p.y > springY ? sqrt(max(0.015, 1.0 - yn * yn)) : 1.0;
      float r = length(p.xz);
      float maxR = R * shrink;
      if (r > maxR) p.xz *= (maxR / r);
      return p;
    }
#endif
#if !defined(ACTIVE_SHAPE) || ACTIVE_SHAPE == 25
    if (shapeType == 25) {
      // Gol Gumbaz: square hall below drumY=0.16, circular 37m whispering dome above
      float floorY = -0.62;
      float drumY = 0.16;
      float R = 0.605;
      p.y = clamp(p.y, floorY, drumY + R * 0.97);
      if (p.y <= drumY) {
        p.xz = clamp(p.xz, vec2(-0.66), vec2(0.66));
      } else {
        float yn = clamp((p.y - drumY) / R, 0.0, 0.985);
        float shrink = sqrt(max(0.015, 1.0 - yn * yn));
        float r = length(p.xz);
        float maxR = R * shrink;
        if (r > maxR) p.xz *= (maxR / r);
      }
      return p;
    }
#endif
    // Custom GLB (6): true 3D SDF projection back inside the voxelized mesh volume (single fast step)
#if !defined(ACTIVE_SHAPE) || ACTIVE_SHAPE == 6
    if (shapeType == 6 && uHasCustomSdf > 0.5) {
      p = clamp(p, vec3(-1.12), vec3(1.12));
      vec4 sdf = sampleCustomSdf(p);
      if (sdf.w > 0.002) {
        float gLen = length(sdf.xyz);
        if (gLen > 0.01) {
          p -= (sdf.xyz / gLen) * min(sdf.w + 0.018, 0.34);
        }
      }
      return p;
    }
#endif
    float r = length(p);
    if (r > 0.96) p *= (0.96 / r);
    return p;
  }

  // 3D Standing-wave / Chladni nodal field W(p) -> zeros (W == 0) form cymatic sand figures
  float waveField(vec3 p, float f) {
    float k = freqToK(f);
    vec3 q = p;

    if (uMirror == 1) {
      q.x = abs(q.x);
    } else if (uMirror == 2) {
      q = abs(q);
    }

    // CHLADNI CIRCULAR CYMATICS PLATE:
    //   uPlateMedium < 0.5 -> Aluminum / Steel Kirchhoff free-edge eigenmodes: R_{mn}(r) * cos(m*theta)
    //   uPlateMedium >= 0.5 -> Fluid / CymaScope Faraday surface waves: concentric Bessel J_0 + symmetric petal J_m(k*r)*cos(m*theta)
#if !defined(ACTIVE_SHAPE) || ACTIVE_SHAPE == 7
    if (uShapeType == 7) {
      float r = length(q.xz);
      float theta = atan(q.z, q.x);
      if (uPlateMedium > 0.5) {
        float rn = clamp(r / 0.95, 0.0, 1.0);
        float k0 = 5.4 + clamp(log2(max(f, 20.0) / 20.0), 0.0, 6.0) * 3.8;
        float petals0 = 4.0 + 2.0 * floor(mod(floor(uChladniModeM.x + uFreqs.x * 0.015), 5.0));
        float f1 = uFreqs.y > 20.0 ? uFreqs.y : f * 1.5;
        float k1 = 5.4 + clamp(log2(max(f1, 20.0) / 20.0), 0.0, 6.0) * 3.4;
        float petals1 = petals0 + 2.0;
        float wMain = 0.62 * besselJ(0.0, k0 * rn)
                    + 0.38 * besselJ(petals0, k0 * rn) * cos(petals0 * theta);
        float wHarm = 0.54 * besselJ(0.0, k1 * rn)
                    + 0.46 * besselJ(petals1, k1 * rn) * cos(petals1 * theta);
        float rimCouple = 0.12 * cos(11.0 * max(0.0, rn - 0.68)) * (0.25 + uSubEnergy * 0.95);
        return mix(wMain, wMain * 0.70 + wHarm * 0.30, clamp(uWeights.y, 0.0, 0.65)) + rimCouple;
      }
      float w = 0.0;
      w += uChladniModeWeight.x * sampleCircleModeRadial(r, uChladniModeIdx.x) * cos(uChladniModeM.x * theta);
      w += uChladniModeWeight.y * sampleCircleModeRadial(r, uChladniModeIdx.y) * cos(uChladniModeM.y * theta);
      w += uChladniModeWeight.z * sampleCircleModeRadial(r, uChladniModeIdx.z) * cos(uChladniModeM.z * theta);
      w += uChladniModeWeight.w * sampleCircleModeRadial(r, uChladniModeIdx.w) * cos(uChladniModeM.w * theta);
      return w;
    }
#endif

    // CHLADNI SQUARE CYMATICS PLATE (Exact D4 Rayleigh-Ritz Kirchhoff free-edge eigenmodes)
#if !defined(ACTIVE_SHAPE) || ACTIVE_SHAPE == 8
    if (uShapeType == 8) {
      float w = 0.0;
      w += uChladniModeWeight.x * sampleSquareModeGrid(q.xz, uChladniModeIdx.x);
      w += uChladniModeWeight.y * sampleSquareModeGrid(q.xz, uChladniModeIdx.y);
      w += uChladniModeWeight.z * sampleSquareModeGrid(q.xz, uChladniModeIdx.z);
      w += uChladniModeWeight.w * sampleSquareModeGrid(q.xz, uChladniModeIdx.w);
      return w;
    }
#endif

    float r = length(q) + 0.0001;

#if !defined(ACTIVE_SHAPE) || ACTIVE_SHAPE == 0 || ACTIVE_SHAPE == 11
    if (uShapeType == 0 || uShapeType == 11) {
      // SPHERE (ORB) & PANTHEON HEMISPHERICAL ROTUNDA (continuous eigenmode interpolation)
      float radial = sin(k * 2.15 * r);
      float theta = atan(q.z, q.x);
      float phi = acos(clamp(q.y / r, -1.0, 1.0));
      float mCont = 2.0 + clamp((k - 1.8) * 0.42, 0.0, 5.5);
      float nCont = 2.0 + clamp((k - 1.8) * 0.31, 0.0, 4.5);
      float m0 = floor(mCont);
      float mt = smoothstep(0.0, 1.0, fract(mCont));
      float n0 = floor(nCont);
      float nt = smoothstep(0.0, 1.0, fract(nCont));
      float harm = mix(cos(m0 * theta), cos((m0 + 1.0) * theta), mt)
                 * mix(sin(n0 * phi), sin((n0 + 1.0) * phi), nt);
      float chladni =
        cos(k * q.x * uMetricScale.x) * cos((k * 0.65) * q.y * uMetricScale.y) * cos((k * 0.85) * q.z * uMetricScale.z) -
        cos((k * 0.65) * q.x * uMetricScale.x) * cos((k * 0.85) * q.y * uMetricScale.y) * cos(k * q.z * uMetricScale.z);
      float outerRimMode = cos(k * 1.45 * (1.0 - min(r, 1.0))) * smoothstep(0.62, 0.96, r) * (0.28 + uSubEnergy * 0.55);
      return radial * 0.44 + harm * 0.62 + chladni * 0.46 + outerRimMode * 0.32;
    }
#endif

#if !defined(ACTIVE_SHAPE) || ACTIVE_SHAPE == 5
    if (uShapeType == 5) {
      // CHEOPS PYRAMID: King's Chamber metric eigenmodes + 117 Hz node above, vertical standing waves in lower shaft
      if (p.y < -0.60) {
        return sin(k * 2.85 * (p.y + 0.62) + uTime * 0.45 * uAudioActive) * 0.82 + cos(k * 1.8 * length(q.xz)) * 0.28;
      }
      float k1 = k * 0.92 * uMetricScale.x;
      float k2 = k * 1.15 * uMetricScale.y;
      float k3 = k * 0.92 * uMetricScale.z;
      float boxModes =
        cos(k1 * q.x * 2.0) * cos(k2 * (q.y + 0.05) * 1.8) * cos(k3 * q.z * 2.0);
      float radial = sin(k * 1.8 * r);
      float dist117 = abs(f - 117.0) / 28.0;
      float res117 = exp(-dist117 * dist117) * smoothstep(-0.62, -0.45, p.y);
      float axisBeam = smoothstep(0.08, 0.0, length(p.xz)) * smoothstep(0.55, 0.0, abs(p.y + 0.02));
      float crossBar = smoothstep(0.06, 0.0, abs(p.y - 0.02)) * smoothstep(0.28, 0.0, length(p.xz));
      float crucifix = (axisBeam + crossBar * 0.85) * res117;
      return mix(boxModes * 0.65 + radial * 0.35, 0.02 - crucifix * 0.9, res117 * 0.58);
    }
#endif

#if !defined(ACTIVE_SHAPE) || ACTIVE_SHAPE == 12 || ACTIVE_SHAPE == 18
    if (uShapeType == 12 || uShapeType == 18) {
      // GOBEKLI TEPE (12 T-pillars + twins) & STONEHENGE (sarsen circle acoustic scattering)
      float ringR = length(q.xz);
      float ringWave = cos(k * abs(ringR - 0.74) * 2.6) * 0.55;
      float theta = atan(q.z, q.x);
      float pillarScatter = cos(12.0 * theta) * cos(k * ringR * 1.8) * 0.35;
      float baseMode = cos(k * uMetricScale.x * q.x) * cos(k * uMetricScale.y * q.y) * cos(k * uMetricScale.z * q.z);
      return baseMode * 0.55 + ringWave + pillarScatter;
    }
#endif

#if !defined(ACTIVE_SHAPE) || ACTIVE_SHAPE == 16
    if (uShapeType == 16) {
      // KUKULCAN (Bragg staircase reflection / stepped pyramid acoustic modes)
      float stairDiff = cos(k * (abs(q.z) + q.y * 1.15) * 2.2) - cos(k * (abs(q.x) + q.y * 1.15) * 2.2);
      float coreMode = cos(k * uMetricScale.x * q.x) * cos(k * uMetricScale.y * q.y) * cos(k * uMetricScale.z * q.z);
      return stairDiff * 0.65 + coreMode * 0.45;
    }
#endif

#if !defined(ACTIVE_SHAPE) || ACTIVE_SHAPE == 19
    if (uShapeType == 19) {
      // KHAFRE MALANGA: vertical waveguide modes in the 5 shafts + horizontal cavity modes above/below
      float shaftWave = sin(k * 2.2 * p.y) * cos(k * 1.4 * length(q.xz));
      float box = cos(k * uMetricScale.x * q.x) * cos(k * uMetricScale.y * q.y) * cos(k * uMetricScale.z * q.z);
      return mix(box * 0.8 + sin(k * 1.6 * r) * 0.3, shaftWave, step(p.y, -0.34) * 0.72);
    }
#endif

#if !defined(ACTIVE_SHAPE) || ACTIVE_SHAPE == 20
    if (uShapeType == 20) {
      // HAL SAFLIENI HYPOGEUM: spherical & ovoid 3D standing vault eigenmodes inside Oracle Room & Main Hall (no flat planar curtains)
      float oracleDist = length(p - vec3(-0.28, -0.10, 0.04));
      float mainDist = length(p - vec3(0.28, -0.10, 0.0));
      float oracleMode = sin(k * 2.15 * oracleDist) * cos(k * 1.15 * (p.y + 0.36));
      float mainMode = sin(k * 1.95 * mainDist) * cos(k * 1.15 * (p.y + 0.36));
      float crossArch = cos(k * 1.3 * uMetricScale.x * (p.x * 0.8)) * cos(k * 1.45 * uMetricScale.z * p.z);
      return mix(oracleMode, mainMode, smoothstep(-0.1, 0.15, p.x)) * 0.65 + crossArch * 0.38;
    }
#endif

#if !defined(ACTIVE_SHAPE) || ACTIVE_SHAPE == 21
    if (uShapeType == 21) {
      // CHAVIN DE HUANTAR: labyrinth duct waveguide resonance
      float arms = cos(k * 2.1 * q.x) * cos(k * 1.45 * q.y) + cos(k * 2.1 * q.z) * cos(k * 1.45 * q.y);
      return arms * 0.52 + cos(k * 1.8 * r) * 0.36;
    }
#endif
#if !defined(ACTIVE_SHAPE) || ACTIVE_SHAPE == 22
    if (uShapeType == 22) {
      // EPIDAURUS: corrugated concentric tiered limestone grating scattering (~500 Hz threshold)
      float radialR = length(q.xz);
      float grating = cos(k * 3.1 * radialR) * 0.62;
      float theta = atan(q.z, q.x);
      return grating + cos(k * radialR * 1.4) * cos(6.0 * theta) * 0.35;
    }
#endif
#if !defined(ACTIVE_SHAPE) || ACTIVE_SHAPE == 23 || ACTIVE_SHAPE == 24
    if (uShapeType == 23 || uShapeType == 24) {
      // HAGIA SOPHIA & PISA BAPTISTERY: deep marble vault spherical harmonic eigenmodes
      float radial = sin(k * 2.0 * r);
      float crossH = cos(k * q.x * uMetricScale.x) * cos(k * q.y * uMetricScale.y) * cos(k * q.z * uMetricScale.z);
      return radial * 0.45 + crossH * 0.65;
    }
#endif
#if !defined(ACTIVE_SHAPE) || ACTIVE_SHAPE == 25
    if (uShapeType == 25) {
      // GOL GUMBAZ: circular whispering-gallery perimeter modes along dome drum + vault standing waves
      float ringR = length(q.xz);
      float theta = atan(q.z, q.x);
      float creep = cos(k * 1.85 * abs(ringR - 0.54)) * cos(8.0 * theta);
      return creep * 0.58 + sin(k * 1.9 * r) * 0.42;
    }
#endif

    // ALL OTHER 3D VOLUMES & MONUMENTS WITH METRIC CAVITY RATIOS (Lx : Ly : Lz)
    float a = k * 0.95 * uMetricScale.x;
    float b = (k * 0.62 + 1.1) * uMetricScale.y;
    float c = k * 1.28 * uMetricScale.z;
    float ch1 = cos(a * q.x) * cos(b * q.y) * cos(c * q.z);
    float ch2 = cos(b * q.x) * cos(c * q.y) * cos(a * q.z);
    float radial = sin(k * 1.75 * r) * 0.35;
    return (ch1 - ch2) * 0.85 + radial;
  }

  float combinedWave(vec3 p) {
#if !defined(ACTIVE_SHAPE) || ACTIVE_SHAPE == 7 || ACTIVE_SHAPE == 8
    // 2D Chladni plates already pre-blend their 4 eigenmodes / Fluid Bessel harmonics inside waveField -> evaluate ONCE
    if (uShapeType == 7 || uShapeType == 8) {
      float analyticPlate = waveField(p, uFreqs.x);
      if (uPlateWaveActive > 0.5) {
        vec3 q = p;
        if (uMirror == 1) q.x = abs(q.x);
        else if (uMirror == 2) q = abs(q);
        float waveU = samplePlateWaveRipple(q.xz);
        float edgeR = uShapeType == 7 ? length(q.xz) : max(abs(q.x), abs(q.z));
        float centerFade = smoothstep(0.02, 0.94, edgeR);
        return analyticPlate * 0.86 + waveU * (0.09 + 0.12 * uBeatPulse) * (0.85 + 0.35 * centerFade);
      }
      return analyticPlate;
    }
#endif

    float totalW = uWeights.x * waveField(p, uFreqs.x);
    float sumWeight = max(0.0001, uWeights.x);
    if (uWeights.y > 0.001) {
      totalW += uWeights.y * waveField(p, uFreqs.y);
      sumWeight += uWeights.y;
    }
    if (uWeights.z > 0.001) {
      totalW += uWeights.z * waveField(p, uFreqs.z);
      sumWeight += uWeights.z;
    }
    if (uWeights.w > 0.001) {
      totalW += uWeights.w * waveField(p, uFreqs.w);
      sumWeight += uWeights.w;
    }
    float analyticW = totalW / sumWeight;

    if (uWaveEnabled > 0.5 && uAudioActive > 0.05) {
      vec2 fdtd = sampleWaveAtlas(p);
      float fdtdNodal = (fdtd.y - 0.14) * 2.4 + fdtd.x * 0.14;
      return mix(analyticW, analyticW * 0.72 + fdtdNodal * 0.42, 0.36 * uAudioActive);
    }
    return analyticW;
  }
`;

export const CYMATICS_FIELD_GLSL = `${CYMATICS_UNIFORMS_GLSL}\n${CYMATICS_MATH_GLSL}`;

export const CYMATICS_VERTEX_SHADER = /* glsl */ `
  attribute float aAccent;
  attribute vec2 aSimUv;

  uniform float uPointScale;
  uniform sampler2D uSimPosTex;
  uniform float uUseSimFbo;

  varying float vIntensity;
  varying float vDepth;
  varying float vAccent;
  varying vec3 vLocalPos;

  ${CYMATICS_FIELD_GLSL}

  void main() {
    vec3 p = position;
    float nodalSharpness = 0.5;

    if (uUseSimFbo > 0.5) {
      vec4 sim = texture2D(uSimPosTex, aSimUv);
      p = sim.xyz;
      nodalSharpness = clamp(sim.w, 0.0, 1.15);

      bool isFlatPlate = (uShapeType == 7 || uShapeType == 8);
      if (uAudioActive > 0.01) {
        // Radial standing-wave agitation off antinodes (settled nodal sand stays sharp; no artificial orbital spin)
        float phase = dot(position, vec3(37.2, 51.7, 29.3)) + uTime * 21.0;
        float antinode = clamp(1.0 - nodalSharpness, 0.0, 1.0);
        float liveKick = uBeatPulse * 0.018 + uSubEnergy * 0.009;
        float liveTreble = uHighEnergy * 0.012 + uMidEnergy * 0.006;
        float vibAmp = uAudioActive * (liveTreble * antinode + liveKick * (0.18 + antinode * 0.95));
        if (isFlatPlate) {
          float rr = length(p.xz) + 0.0001;
          vec2 rad = p.xz / rr;
          float ripple = sin(rr * 16.0 - uTime * 11.5) * exp(-rr * 0.7) * uAudioActive * (uBeatPulse * 0.014 + uSubEnergy * 0.007);
          p.xz += rad * (sin(phase) * vibAmp + ripple);
        } else {
          vec3 dir = normalize(p + vec3(0.0001));
          p += dir * (sin(phase) * vibAmp);
        }
        p = clampToContainer(p, uShapeType);
      }
    } else {
      bool isFlatPlate = (uShapeType == 7 || uShapeType == 8);
      bool isMeshModel = (uShapeType == 6 || uShapeType == 14 || uShapeType == 17);

      // Subtle acoustic wave drift ONLY while audio/music/sweep is active (stationary nodal lines when quiet)
      float slowPhase = uTime * clamp(0.24 + freqToK(max(0.5, uFreqs.x)) * 0.055, 0.25, 0.85);
      float baseAmp = isFlatPlate ? 0.0022 : (isMeshModel ? 0.0022 : 0.0038);
      float waveAmp = baseAmp * uAudioActive * (0.35 + uMidEnergy * 1.8);
      p += vec3(
        sin(p.y * 4.0 + slowPhase) * waveAmp,
        isFlatPlate ? 0.0 : cos(p.z * 4.0 + slowPhase * 0.9) * waveAmp,
        sin(p.x * 4.0 + slowPhase * 1.1) * waveAmp
      );

      bool inNarrowShaft =
        (uShapeType == 5 && p.y < -0.60) ||
        (uShapeType == 10 && p.y < -0.58) ||
        (uShapeType == 19 && p.y < -0.35 && p.y > -0.92);

      // Fast Newton projection with 2D scalar second-pass refinement on flat plates (zero loop unroll overhead)
      float eps = 0.024;
      float maxStep = isMeshModel ? 0.065 : (isFlatPlate ? 0.24 : 0.14);
      float w0 = combinedWave(p);
      vec3 grad = vec3(
        combinedWave(p + vec3(eps, 0.0, 0.0)) - w0,
        isFlatPlate ? 0.0 : (combinedWave(p + vec3(0.0, eps, 0.0)) - w0),
        combinedWave(p + vec3(0.0, 0.0, eps)) - w0
      ) / eps;
      if (inNarrowShaft) {
        grad.xz *= 0.22;
      }
      float gLen = length(grad) + 0.0001;
      vec3 stepDir = grad / gLen;
      float disp = clamp(w0 * (isFlatPlate ? 0.24 : 0.18), -maxStep, maxStep);
      p -= stepDir * disp;
      p = clampToContainer(p, uShapeType);

      if (isFlatPlate) {
        float w1 = combinedWave(p);
        p -= stepDir * clamp(w1 * 0.20, -0.14, 0.14);
        p = clampToContainer(p, uShapeType);
      }

      float finalW = abs(combinedWave(p));
      float plateSharpScale = (uShapeType == 7 || uShapeType == 8)
        ? (uPlateWaveActive > 0.5 ? 3.8 : mix(2.8, 6.8, uChladniResonance))
        : (uShapeType == 0 ? 5.6 : 4.5);
      nodalSharpness = exp(-finalW * plateSharpScale);

      // Antinode vibration (real Chladni grain scatter off loud antinodes or between plate resonances)
      float antinode = clamp(1.0 - nodalSharpness, 0.0, 1.0);
      float offRes = ((uShapeType == 7 || uShapeType == 8) && uPlateWaveActive < 0.5)
        ? (1.0 - uChladniResonance) * 0.014
        : 0.0;
      float shimmer = sin(dot(position, vec3(37.2, 51.7, 29.3)) + uTime * 22.0)
        * uAudioActive
        * (uHighEnergy * 0.014 + uBeatPulse * 0.012 + antinode * 0.0025 + offRes);
      if (isFlatPlate) {
        float rr = length(p.xz) + 0.0001;
        vec2 radDir = p.xz / rr;
        p.xz += radDir * shimmer + radDir * (uAudioActive * uBeatPulse * 0.018 * smoothstep(0.50, 0.95, rr));
      } else {
        p += normalize(p + vec3(0.0001)) * shimmer;
      }
      p = clampToContainer(p, uShapeType);
    }

    vLocalPos = p;
    bool plateNow = (uShapeType == 7 || uShapeType == 8);
    bool monumentNow = (uShapeType == 5 || uShapeType >= 9);
    float extraGlow = aAccent * (monumentNow ? 0.42 + uSubEnergy * 0.55 : 0.28 + uSubEnergy * 0.55);
    float sharpPow = pow(clamp(nodalSharpness, 0.0, 1.15), uShapeType == 0 ? 1.28 : 1.0);
    vIntensity = clamp((0.09 + sharpPow * 1.05 + extraGlow + uBeatPulse * 0.22) * (plateNow ? 1.28 : monumentNow ? 1.15 : 1.05), 0.06, 1.45);
    vAccent = aAccent;

    vec4 mvPosition = modelViewMatrix * vec4(p, 1.0);
    vDepth = clamp((-mvPosition.z - 1.2) / 5.5, 0.0, 1.0);

    float grainBoost = mix(0.82, plateNow ? 2.15 : 1.48, clamp(nodalSharpness, 0.0, 1.0));
    float maxPt = min(9.5, 5.6 * max(1.0, uPointScale / 3.1));
    gl_PointSize = clamp((uPointScale * grainBoost) / max(0.75, -mvPosition.z), 1.0, maxPt);
    gl_Position = projectionMatrix * mvPosition;
  }
`;

export const CYMATICS_FRAGMENT_SHADER = /* glsl */ `
  uniform vec3 uColor;
  uniform int uColorTheme;
  uniform float uTime;

  varying float vIntensity;
  varying float vDepth;
  varying float vAccent;
  varying vec3 vLocalPos;

  vec3 hsv2rgbSimple(vec3 c) {
    vec4 K = vec4(1.0, 2.0 / 3.0, 1.0 / 3.0, 3.0);
    vec3 p = abs(fract(c.xxx + K.xyz) * 6.0 - K.www);
    return c.z * mix(K.xxx, clamp(p - K.xxx, 0.0, 1.0), c.y);
  }

  vec3 resolveThemeColor(vec3 baseCol, int theme, vec3 localPos, float intensity, float accent, float tVal) {
    if (theme == 0) {
      vec3 base = baseCol * vec3(0.88, 0.90, 0.95);
      vec3 peak = mix(baseCol, vec3(1.0, 1.0, 1.0), 0.38);
      vec3 c = mix(base, peak, clamp(intensity, 0.0, 1.0));
      if (accent > 0.6) {
        c = mix(c, mix(baseCol, vec3(0.92, 0.96, 1.0), 0.45), 0.35);
      }
      return c;
    }
    float r = length(localPos.xz);
    float normR = clamp(length(localPos), 0.0, 1.2);
    float ang = atan(localPos.z, localPos.x);
    float k = clamp(intensity * 0.85, 0.0, 1.0);
    if (theme == 1) { // Cyan
      return mix(vec3(0.05, 0.48, 0.78), vec3(0.55, 0.98, 1.0), k);
    }
    if (theme == 2) { // Rainbow (integer angular wrap eliminates +-pi seam)
      float hue = fract(normR * 0.65 + (ang / 6.28318) + tVal * 0.03);
      return hsv2rgbSimple(vec3(hue, 0.82, 0.75 + 0.25 * k));
    }
    if (theme == 3) { // Fire
      vec3 lo = vec3(0.75, 0.14, 0.04);
      vec3 mid = vec3(1.0, 0.56, 0.12);
      vec3 hi = vec3(1.0, 0.94, 0.76);
      return k < 0.55 ? mix(lo, mid, k / 0.55) : mix(mid, hi, (k - 0.55) / 0.45);
    }
    if (theme == 4) { // Earth
      return mix(vec3(0.32, 0.46, 0.28), vec3(0.88, 0.72, 0.46), k);
    }
    if (theme == 5) { // Gold
      return mix(vec3(0.62, 0.42, 0.12), vec3(1.0, 0.90, 0.55), k);
    }
    if (theme == 6) { // Ripples
      float wave = 0.5 + 0.5 * sin(normR * 18.0 - tVal * 2.2);
      return mix(vec3(0.18, 0.68, 0.95), vec3(0.95, 0.98, 1.0), clamp(wave * 0.7 + k * 0.3, 0.0, 1.0));
    }
    if (theme == 7) { // Split
      float side = smoothstep(-0.22, 0.22, localPos.x);
      vec3 leftC = vec3(0.28, 0.85, 1.0);
      vec3 rightC = vec3(1.0, 0.48, 0.65);
      return mix(mix(leftC, rightC, side), vec3(1.0), k * 0.32);
    }
    // 8: Comet
    float sweep = fract((ang / 6.28318) + tVal * 0.12 + normR * 0.35);
    return mix(vec3(0.22, 0.45, 0.98), vec3(0.45, 0.98, 0.90), sweep);
  }

  void main() {
    vec2 cxy = 2.0 * gl_PointCoord - 1.0;
    float r2 = dot(cxy, cxy);
    if (r2 > 1.0) discard;

    float alpha = exp(-r2 * 2.8) * vIntensity * mix(1.0, 0.52, vDepth);
    vec3 col = resolveThemeColor(uColor, uColorTheme, vLocalPos, vIntensity, vAccent, uTime);

    gl_FragColor = vec4(col, clamp(alpha * 0.75, 0.0, 1.0));
  }
`;

// Dedicated ultra-lightweight Sphere-only shader for Inner Orb inside monuments (no 25-monument/Bessel/SDF bloat)
export const INNER_ORB_VERTEX_SHADER = /* glsl */ `
  attribute float aAccent;

  uniform float uTime;
  uniform vec4 uFreqs;
  uniform vec4 uWeights;
  uniform int uMirror;
  uniform float uBeatPulse;
  uniform float uSubEnergy;
  uniform float uHighEnergy;
  uniform float uPointScale;
  uniform float uAudioActive;

  varying float vIntensity;
  varying float vDepth;
  varying float vAccent;
  varying vec3 vLocalPos;

  float innerWave(vec3 p, float f) {
    float safeF = max(0.05, f);
    float k = safeF < 1.0 ? 1.6 + safeF * 1.8 : 2.4 + log2(safeF) * 1.38;
    vec3 q = uMirror == 1 ? vec3(abs(p.x), p.y, p.z) : (uMirror == 2 ? abs(p) : p);
    float r = length(q) + 0.0001;
    float radial = sin(k * 2.15 * r);
    float chladni = cos(k * q.x) * cos(k * 0.65 * q.y) * cos(k * 0.85 * q.z)
                  - cos(k * 0.65 * q.x) * cos(k * 0.85 * q.y) * cos(k * q.z);
    return radial * 0.55 + chladni * 0.45;
  }

  void main() {
    vec3 p = position;
    float w0 = innerWave(p, uFreqs.x);
    float eps = 0.024;
    vec3 grad = vec3(
      innerWave(p + vec3(eps, 0.0, 0.0), uFreqs.x) - w0,
      innerWave(p + vec3(0.0, eps, 0.0), uFreqs.x) - w0,
      innerWave(p + vec3(0.0, 0.0, eps), uFreqs.x) - w0
    ) / eps;
    p -= (grad / (length(grad) + 0.0001)) * clamp(w0 * 0.16, -0.11, 0.11);
    float pr = length(p);
    if (pr > 0.96) p *= (0.96 / pr);

    float finalW = abs(innerWave(p, uFreqs.x));
    float nodal = exp(-finalW * 4.8);
    if (uAudioActive > 0.01) {
      float phase = dot(position, vec3(37.2, 51.7, 29.3)) + uTime * 21.0;
      p += normalize(p + vec3(0.0001)) * sin(phase) * uAudioActive * (uBeatPulse * 0.012 + uHighEnergy * 0.008);
    }
    vIntensity = clamp(0.14 + nodal * 0.92 + aAccent * (0.28 + uSubEnergy * 0.55) + uBeatPulse * 0.18, 0.08, 1.35);
    vDepth = 0.0;
    vAccent = aAccent;
    vLocalPos = p;

    vec4 mvPosition = modelViewMatrix * vec4(p, 1.0);
    vDepth = clamp((-mvPosition.z - 1.2) / 5.5, 0.0, 1.0);
    gl_PointSize = clamp((uPointScale * mix(0.85, 1.45, nodal)) / max(0.75, -mvPosition.z), 1.0, 5.2);
    gl_Position = projectionMatrix * mvPosition;
  }
`;

// 3D Faraday Water Surface Mesh Shaders (Circular dish liquid standing waves & caustics)
export const WATER3D_VERTEX_SHADER = /* glsl */ `
  uniform float uTime;
  uniform vec4 uFreqs;
  uniform vec4 uWeights;
  uniform vec4 uChladniModeM;
  uniform sampler2D uCircleModesTex;
  uniform sampler2D uPlateWaveTex;
  uniform float uPlateWaveActive;
  uniform float uAudioActive;
  uniform float uSubEnergy;
  uniform float uMidEnergy;
  uniform float uBeatPulse;

  varying vec3 vNormalW;
  varying vec3 vWorldPos;
  varying vec3 vLocalPos;
  varying float vWaveHeight;
  varying float vCrestEnv;

  float waterBessel(float mFloat, float xRaw) {
    float x = clamp(abs(xRaw) / 30.0, 0.0, 1.0) * 127.0;
    float x0 = floor(x);
    float x1 = min(127.0, x0 + 1.0);
    float tx = x - x0;
    float m = floor(clamp(mFloat, 0.0, 8.0) + 0.5);
    float v = (24.0 + m + 0.5) / 33.0;
    float s0 = texture2D(uCircleModesTex, vec2((x0 + 0.5) / 128.0, v)).r;
    float s1 = texture2D(uCircleModesTex, vec2((x1 + 0.5) / 128.0, v)).r;
    return mix(s0, s1, tx);
  }

  float waterRipple2D(vec2 xz) {
    vec2 g = clamp(xz * 0.5 + 0.5, 0.0, 1.0) * 255.0;
    float x0 = floor(g.x);
    float y0 = floor(g.y);
    float x1 = min(255.0, x0 + 1.0);
    float y1 = min(255.0, y0 + 1.0);
    vec2 f = g - vec2(x0, y0);
    float e00 = texture2D(uPlateWaveTex, (vec2(x0, y0) + 0.5) / 256.0).r;
    float e10 = texture2D(uPlateWaveTex, (vec2(x1, y0) + 0.5) / 256.0).r;
    float e01 = texture2D(uPlateWaveTex, (vec2(x0, y1) + 0.5) / 256.0).r;
    float e11 = texture2D(uPlateWaveTex, (vec2(x1, y1) + 0.5) / 256.0).r;
    return mix(mix(e00, e10, f.x), mix(e01, e11, f.x), f.y);
  }

  float evalWaterHeight(vec2 xz) {
    float r = length(xz);
    float rn = clamp(r / 0.95, 0.0, 1.0);
    float theta = atan(xz.y, xz.x);

    // Capillary-scaled Bessel dish modes J_m(k * r) * cos(m * theta) matching real water dish physics
    float f0 = max(24.0, uFreqs.x);
    float capScale0 = pow(clamp(f0 / 60.0, 0.4, 32.0), 0.42);
    float k0 = clamp(4.2 + capScale0 * 4.1, 4.2, 22.0);
    float petals0 = 3.0 + floor(mod(floor(uChladniModeM.x + f0 * 0.015), 6.0));

    float f1 = uFreqs.y > 20.0 ? uFreqs.y : f0 * 1.5;
    float capScale1 = pow(clamp(f1 / 60.0, 0.4, 32.0), 0.42);
    float k1 = clamp(4.4 + capScale1 * 3.8, 4.4, 22.0);
    float petals1 = petals0 + 2.0;

    // Gentle continuous standing-wave oscillation (never blacks out specular crests)
    float omega = clamp(2.6 + log2(f0 / 24.0) * 1.15, 2.6, 7.2);
    float osc = mix(
      0.92 + 0.08 * cos(uTime * 1.8),
      0.55 + 0.45 * cos(uTime * omega),
      uAudioActive
    );
    // Compensate natural 1/sqrt(kr) Bessel radial decay mildly so outer capillary rings stay visible across the whole dish
    float radialGain0 = mix(1.0, 1.85, smoothstep(0.12, 0.88, rn));
    float w0 = (0.24 * waterBessel(0.0, k0 * rn) + 0.76 * waterBessel(petals0, k0 * rn) * cos(petals0 * theta)) * radialGain0;
    float w1 = (0.24 * waterBessel(0.0, k1 * rn) + 0.76 * waterBessel(petals1, k1 * rn) * cos(petals1 * theta)) * radialGain0;
    float standing = mix(w0, w0 * 0.68 + w1 * 0.32, clamp(uWeights.y, 0.0, 0.65)) * osc;

    if (uPlateWaveActive > 0.5) {
      float pde = clamp(waterRipple2D(xz) * 0.28, -0.75, 0.75);
      standing = standing * 0.64 + pde * (0.36 + 0.20 * uBeatPulse + 0.14 * uSubEnergy);
    }
    standing = clamp(standing, -1.0, 1.0);

    // Subtle physical liquid displacement (~1.9-3.4% of dish radius) + clean meniscus damping at dish wall
    float wallFade = 1.0 - smoothstep(0.90, 0.955, r);
    float amp = mix(0.019, 0.032 + uBeatPulse * 0.012 + uSubEnergy * 0.008 + uMidEnergy * 0.006, uAudioActive);
    return standing * amp * wallFade;
  }

  float evalWaterEnvelope(vec2 xz) {
    float r = length(xz);
    float rn = clamp(r / 0.95, 0.0, 1.0);
    float theta = atan(xz.y, xz.x);
    float f0 = max(24.0, uFreqs.x);
    float k0 = clamp(4.2 + pow(clamp(f0 / 60.0, 0.4, 32.0), 0.42) * 4.1, 4.2, 22.0);
    float petals0 = 3.0 + floor(mod(floor(uChladniModeM.x + f0 * 0.015), 6.0));
    float radialGain0 = mix(1.0, 1.85, smoothstep(0.12, 0.88, rn));
    return abs((0.24 * waterBessel(0.0, k0 * rn) + 0.76 * waterBessel(petals0, k0 * rn) * cos(petals0 * theta)) * radialGain0);
  }

  void main() {
    vec2 xz = position.xz;
    float h = evalWaterHeight(xz);
    float eps = 0.010;
    float hx = evalWaterHeight(xz + vec2(eps, 0.0));
    float hz = evalWaterHeight(xz + vec2(0.0, eps));

    vec3 displaced = vec3(xz.x, h, xz.y);
    // Boost visual slope gradient slightly for realistic liquid mirror reflections
    vec3 nLocal = normalize(vec3(((h - hx) / eps) * 1.45, 1.0, ((h - hz) / eps) * 1.45));

    vec4 worldPos = modelMatrix * vec4(displaced, 1.0);
    vNormalW = normalize(mat3(modelMatrix) * nLocal);
    vWorldPos = worldPos.xyz;
    vLocalPos = displaced;
    vWaveHeight = h / mix(0.019, 0.038, uAudioActive);
    vCrestEnv = clamp(evalWaterEnvelope(xz), 0.0, 1.3);
    gl_Position = projectionMatrix * viewMatrix * worldPos;
  }
`;

export const WATER3D_FRAGMENT_SHADER = /* glsl */ `
  uniform vec3 uColor;
  uniform int uColorTheme;
  uniform float uTime;
  uniform float uAudioActive;

  varying vec3 vNormalW;
  varying vec3 vWorldPos;
  varying vec3 vLocalPos;
  varying float vWaveHeight;
  varying float vCrestEnv;

  vec3 waterHsv2rgb(vec3 c) {
    vec4 K = vec4(1.0, 2.0 / 3.0, 1.0 / 3.0, 3.0);
    vec3 p = abs(fract(c.xxx + K.xyz) * 6.0 - K.www);
    return c.z * mix(K.xxx, clamp(p - K.xxx, 0.0, 1.0), c.y);
  }

  vec3 waterPalette(vec3 baseCol, int theme, vec3 localPos, float k, float tVal) {
    if (theme == 0) {
      float isDefaultWhite = step(2.85, baseCol.r + baseCol.g + baseCol.b);
      vec3 tint = mix(baseCol, vec3(0.22, 0.88, 1.0), isDefaultWhite);
      return mix(vec3(0.005, 0.012, 0.026), mix(tint, vec3(0.92, 0.99, 1.0), 0.38), k);
    }
    float normR = clamp(length(localPos.xz), 0.0, 1.0);
    float ang = atan(localPos.z, localPos.x);
    if (theme == 1) return mix(vec3(0.005, 0.015, 0.038), vec3(0.55, 0.98, 1.0), k);
    if (theme == 2) {
      float hue = fract(normR * 0.65 + (ang / 6.28318) + tVal * 0.03);
      return waterHsv2rgb(vec3(hue, 0.85, 0.02 + 0.98 * k));
    }
    if (theme == 3) return mix(vec3(0.04, 0.008, 0.004), vec3(1.0, 0.84, 0.44), k);
    if (theme == 4) return mix(vec3(0.01, 0.028, 0.015), vec3(0.88, 0.72, 0.46), k);
    if (theme == 5) return mix(vec3(0.035, 0.020, 0.004), vec3(1.0, 0.92, 0.56), k);
    if (theme == 6) {
      float w = 0.5 + 0.5 * sin(normR * 22.0 - tVal * 2.4);
      return mix(vec3(0.006, 0.02, 0.055), vec3(0.88, 0.98, 1.0), k * (0.45 + 0.55 * w));
    }
    if (theme == 7) {
      vec3 c = mix(vec3(0.18, 0.82, 1.0), vec3(1.0, 0.44, 0.68), smoothstep(-0.22, 0.22, localPos.x));
      return mix(c * 0.02, vec3(1.0), k);
    }
    float sweep = fract(ang / 6.28318 + tVal * 0.12 + normR * 0.35);
    return mix(vec3(0.008, 0.02, 0.055), mix(vec3(0.32, 0.62, 1.0), vec3(0.45, 0.98, 0.90), sweep), k);
  }

  void main() {
    vec3 N = normalize(vNormalW);
    vec3 V = normalize(cameraPosition - vWorldPos);
    vec3 L1 = normalize(vec3(0.55, 1.75, 0.65));
    vec3 L2 = normalize(vec3(-0.85, 1.05, -0.55));
    vec3 H1 = normalize(L1 + V);
    vec3 H2 = normalize(L2 + V);

    // Real mirror reflection vector off liquid normals onto narrow overhead studio ring lamp (dark glassy troughs, crisp crest highlights)
    vec3 R = reflect(-V, N);
    float slope = length(N.xz);
    float ringLight = exp(-pow((R.y - 0.74) * 16.0, 2.0)) * smoothstep(0.06, 0.34, slope);
    float spec1 = pow(max(dot(N, H1), 0.0), 180.0) * 1.45 * smoothstep(0.03, 0.25, slope);
    float spec2 = pow(max(dot(N, H2), 0.0), 80.0) * 0.45 * smoothstep(0.03, 0.25, slope);
    float fresnel = pow(1.0 - max(dot(N, V), 0.0), 4.5);

    // Narrow luminous caustic contour lines & crest highlights over deep dark dish water
    float ridge = smoothstep(0.12, 0.62, slope * 2.4) * 0.78 + smoothstep(0.55, 1.05, vCrestEnv) * 0.24;
    float mirrorReflect = clamp(ringLight * 0.75 + fresnel * 0.32, 0.0, 1.0);
    float lightMask = clamp(ridge * 0.66 + mirrorReflect * 0.48 + smoothstep(0.35, 0.95, abs(vWaveHeight)) * 0.20, 0.0, 1.0);

    vec3 waterCol = waterPalette(uColor, uColorTheme, vLocalPos, lightMask, uTime);
    vec3 col = waterCol + vec3(0.84, 0.97, 1.0) * (spec1 + spec2 + ringLight * 0.48 + fresnel * 0.14);

    float r = length(vLocalPos.xz);
    float rimShade = smoothstep(0.955, 0.89, r);
    float meniscus = smoothstep(0.015, 0.0, abs(r - 0.945)) * 0.32;
    col = col * mix(0.24, 1.0, rimShade) + vec3(0.45, 0.76, 0.92) * meniscus;

    gl_FragColor = vec4(col, 0.98);
  }
`;
