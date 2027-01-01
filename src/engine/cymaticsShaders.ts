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
  uniform vec4 uSphereModeA;
  uniform vec4 uSphereModeB;
  uniform float uSweepRate;
  uniform float uGrainCount;
  uniform float uSphereSliceMode;
  uniform float uSphereSliceOffset;
  uniform int uSpeakerMode;
  uniform vec3 uSpeakerPos;
`;

const CYMATICS_MATH_GLSL = /* glsl */ `

  // Bessel J_m(x): exact HalfFloat LUT for x <= 30, seamlessly blending into Hankel's exact large-argument asymptotic for high capillary wavenumbers
  float besselJ(float mFloat, float xRaw) {
    float ax = abs(xRaw);
    float m = floor(clamp(mFloat, 0.0, 8.0) + 0.5);
    float u = (0.5 + clamp(ax / 30.0, 0.0, 1.0) * 127.0) / 128.0;
    float v = (24.0 + m + 0.5) / 41.0;
    float jLut = texture2D(uCircleModesTex, vec2(u, v)).r;
    float asym = sqrt(2.0 / (3.14159265 * max(ax, 1.0))) * cos(ax - 0.5 * m * 3.14159265 - 0.78539816);
    return mix(jLut, asym, smoothstep(26.5, 29.8, ax));
  }

  // Exact Faraday capillary-gravity dispersion relation:
  //   omega^2 = (g*k + (sigma/rho)*k^3)*tanh(k*h), subharmonic omega = pi*f_drive (20 C water: h = 0.8 mm)
  float faradayWaveNumberR(float freqHz, float dishRadiusM) {
    float f = clamp(freqHz, 20.0, 1200.0);
    float omega = 3.14159265 * f;
    float target = omega * omega;
    float sr = 0.00007302;
    float h = 0.0008;
    float k = max(120.0, pow(target / sr, 0.3333333));
    for (int it = 0; it < 3; it++) {
      float kh = min(12.0, k * h);
      float e2 = exp(-2.0 * kh);
      float th = (1.0 - e2) / (1.0 + e2);
      float sech2 = max(0.0, 1.0 - th * th);
      float poly = 9.81 * k + sr * k * k * k;
      float dpoly = 9.81 + 3.0 * sr * k * k;
      float val = poly * th - target;
      float dval = dpoly * th + poly * h * sech2;
      k = max(80.0, k - val / max(dval, 1.0));
    }
    return clamp(k * dishRadiusM, 4.2, 42.0);
  }

  // Single-fetch hardware-bilinear Kirchhoff circular plate radial eigenmode R_{mn}(r) scaled to rim (r <= 0.95)
  float sampleCircleModeRadial(float r, float modeIdx) {
    float u = (0.5 + clamp(r / 0.95, 0.0, 1.0) * 127.0) / 128.0;
    float v = (clamp(floor(modeIdx + 0.5), 0.0, 23.0) + 0.5) / 41.0;
    return texture2D(uCircleModesTex, vec2(u, v)).r;
  }

  // Single-fetch peak-normalized spherical Bessel j_l(x) from rows 33..40 of HalfFloat uCircleModesTex (x in [0, 24])
  float sphBesselJ(float lFloat, float xRaw) {
    float u = (0.5 + clamp(abs(xRaw) / 24.0, 0.0, 1.0) * 127.0) / 128.0;
    float l = floor(clamp(lFloat, 0.0, 7.0) + 0.5);
    float v = (33.0 + l + 0.5) / 41.0;
    return texture2D(uCircleModesTex, vec2(u, v)).r;
  }

  // Exact real Associated Legendre Spherical Harmonic Y_{lm}(q/r) via solid-harmonic polynomials
  // Zero acos()/atan()/pole-pinch singularities and branchless for DX11 FXC
  float realSphericalHarmonic3D(float lFloat, float mFloat, vec3 q, float r) {
    float l = floor(clamp(lFloat, 0.0, 6.0) + 0.5);
    float m = floor(clamp(mFloat, 0.0, l) + 0.5);
    vec3 d = q / max(r, 0.0001);
    float c = clamp(d.y, -1.0, 1.0);
    // Slight azimuthal offset avoids axis-aligned flat edge-on silhouette
    float ux = d.x * 0.8660254 - d.z * 0.5;
    float uz = d.x * 0.5 + d.z * 0.8660254;
    float ux2 = ux * ux;
    float uz2 = uz * uz;

    float az = 1.0;
    if (m > 0.5 && m < 1.5) az = ux;
    else if (m >= 1.5 && m < 2.5) az = ux2 - uz2;
    else if (m >= 2.5 && m < 3.5) az = ux * (ux2 - 3.0 * uz2);
    else if (m >= 3.5 && m < 4.5) az = ux2 * ux2 - 6.0 * ux2 * uz2 + uz2 * uz2;
    else if (m >= 4.5 && m < 5.5) az = ux * (ux2 * ux2 - 10.0 * ux2 * uz2 + 5.0 * uz2 * uz2);
    else if (m >= 5.5) az = ux2 * ux2 * ux2 - 15.0 * ux2 * ux2 * uz2 + 15.0 * ux2 * uz2 * uz2 - uz2 * uz2 * uz2;

    float kTheta = l - m;
    float p0 = 1.0;
    float p1 = (2.0 * m + 1.0) * c;
    float pLeg = kTheta < 0.5 ? p0 : p1;
    for (int step = 2; step <= 6; step++) {
      float fStep = float(step);
      if (fStep <= kTheta + 0.1) {
        float pk = ((2.0 * (m + fStep) - 1.0) * c * p1 - (2.0 * m + fStep - 1.0) * p0) / fStep;
        p0 = p1;
        p1 = pk;
        pLeg = pk;
      }
    }
    float normScale = 1.0 / (1.0 + 0.85 * m + 0.55 * kTheta * (1.0 + 0.35 * m));
    return pLeg * az * normScale;
  }

  // Single-fetch hardware-bilinear Rayleigh-Ritz square plate eigenmode clamped strictly inside each 48x48 tile
  float sampleSquareModeGrid(vec2 xz, float modeIdx) {
    float m = clamp(floor(modeIdx + 0.5), 0.0, 31.0);
    float tileX = mod(m, 8.0);
    float tileY = floor(m / 8.0);
    vec2 local = vec2(0.5) + clamp((xz / 0.92) * 0.5 + 0.5, 0.0, 1.0) * 47.0;
    vec2 uv = (vec2(tileX * 48.0, tileY * 48.0) + local) / vec2(384.0, 192.0);
    return texture2D(uSquareModesTex, uv).r;
  }

  // Single-fetch hardware-bilinear sample of 2D Wave PDE state: .x = height uNext, .y = standing RMS
  vec2 samplePlateWaveState(vec2 xz) {
    vec2 uv = (vec2(0.5) + clamp(xz * 0.5 + 0.5, 0.0, 1.0) * 255.0) / 256.0;
    return texture2D(uPlateWaveTex, uv).rb;
  }

  float samplePlateWaveRipple(vec2 xz) {
    return samplePlateWaveState(xz).x;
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

  float freqToK(float f) {
    float safeF = max(0.05, f);
    float k = 2.4 + log2(safeF) * 1.38;
    if (safeF < 1.0) {
      k = 1.6 + safeF * 1.8;
    }
    return k;
  }
`;

const CYMATICS_CONTAINMENT_GLSL = /* glsl */ `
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

  // Strict analytical boundary containment so particles NEVER escape any shape (single-return DX11 FXC safe)
  vec3 clampToContainer(vec3 p, int shapeType) {
    vec3 res = p;
    bool handled = false;
#if !defined(ACTIVE_SHAPE) || ACTIVE_SHAPE == 0
    if (shapeType == 0) {
      float r = length(p);
      if (r > 0.96) p *= (0.96 / r);
      res = p;
      handled = true;
    }
#endif
#if !defined(ACTIVE_SHAPE) || ACTIVE_SHAPE == 1
    if (shapeType == 1) {
      res = clamp(p, vec3(-0.86), vec3(0.86));
      handled = true;
    }
#endif
#if !defined(ACTIVE_SHAPE) || ACTIVE_SHAPE == 2
    if (shapeType == 2) {
      p.y = clamp(p.y, -0.86, 0.86);
      float r = length(p.xz);
      if (r > 0.84) p.xz *= (0.84 / r);
      res = p;
      handled = true;
    }
#endif
#if !defined(ACTIVE_SHAPE) || ACTIVE_SHAPE == 3
    if (shapeType == 3) {
      p.y = clamp(p.y, -0.84, 0.84);
      float hs = max(0.005, ((0.86 - p.y) / 1.72) * 0.86);
      p.xz = clamp(p.xz, vec2(-hs), vec2(hs));
      res = p;
      handled = true;
    }
#endif
#if !defined(ACTIVE_SHAPE) || ACTIVE_SHAPE == 4
    if (shapeType == 4) {
      float R = 0.66;
      float xzLen = max(0.0001, length(p.xz));
      vec3 ringPt = vec3((p.x / xzLen) * R, 0.0, (p.z / xzLen) * R);
      vec3 offset = p - ringPt;
      float d = length(offset);
      if (d > 0.31) offset *= (0.31 / d);
      res = ringPt + offset;
      handled = true;
    }
#endif
#if !defined(ACTIVE_SHAPE) || ACTIVE_SHAPE == 5
    if (shapeType == 5) {
      float baseY = -0.62;
      float apexY = 0.60;
      if (p.y < baseY) {
        p.y = clamp(p.y, -1.04, baseY);
        p.xz = clamp(p.xz, vec2(-0.068), vec2(0.068));
      } else {
        p.y = clamp(p.y, baseY, apexY - 0.015);
        float hs = max(0.005, ((apexY - p.y) / (apexY - baseY)) * 0.91);
        p.xz = clamp(p.xz, vec2(-hs), vec2(hs));
      }
      res = p;
      handled = true;
    }
#endif
#if !defined(ACTIVE_SHAPE) || ACTIVE_SHAPE == 7
    if (shapeType == 7) {
      p.y = clamp(p.y, -0.014, 0.014);
      float r = length(p.xz);
      if (r > 0.95) p.xz *= (0.95 / r);
      res = p;
      handled = true;
    }
#endif
#if !defined(ACTIVE_SHAPE) || ACTIVE_SHAPE == 8
    if (shapeType == 8) {
      p.y = clamp(p.y, -0.014, 0.014);
      p.xz = clamp(p.xz, vec2(-0.92), vec2(0.92));
      res = p;
      handled = true;
    }
#endif
#if !defined(ACTIVE_SHAPE) || ACTIVE_SHAPE == 9
    if (shapeType == 9) {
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
      res = p;
      handled = true;
    }
#endif
#if !defined(ACTIVE_SHAPE) || ACTIVE_SHAPE == 10
    if (shapeType == 10) {
      float baseY = -0.58;
      if (p.y < baseY) {
        p.y = clamp(p.y, -1.01, baseY);
        if (p.y > -0.92) {
          p.xz = clamp(p.xz, vec2(-0.082), vec2(0.082));
        } else {
          p.xz = clamp(p.xz, vec2(-0.155), vec2(0.155));
        }
      } else {
        float tierH = 0.155;
        p.y = clamp(p.y, baseY, baseY + 6.0 * tierH - 0.01);
        float tierIdx = clamp(floor((p.y - baseY) / tierH), 0.0, 5.0);
        float hs = (0.96 - tierIdx * 0.13) * 0.965;
        p.x = clamp(p.x, -hs, hs);
        p.z = clamp(p.z, -hs * 0.91, hs * 0.91);
      }
      res = p;
      handled = true;
    }
#endif
#if !defined(ACTIVE_SHAPE) || ACTIVE_SHAPE == 11
    if (shapeType == 11) {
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
      res = p;
      handled = true;
    }
#endif
#if !defined(ACTIVE_SHAPE) || ACTIVE_SHAPE == 12
    if (shapeType == 12) {
      float r = length(p.xz);
      if (r > 1.00) p.xz *= (1.00 / r);
      float maxH = (r < 0.34) ? 0.25 : 0.02;
      p.y = clamp(p.y, -0.55, maxH);
      res = p;
      handled = true;
    }
#endif
#if !defined(ACTIVE_SHAPE) || ACTIVE_SHAPE == 13
    if (shapeType == 13) {
      float baseY = -0.56;
      float apexY = 0.41;
      p.y = clamp(p.y, baseY, apexY - 0.015);
      float hs = max(0.005, ((apexY - p.y) / (apexY - baseY)) * 0.995);
      p.xz = clamp(p.xz, vec2(-hs), vec2(hs));
      res = p;
      handled = true;
    }
#endif
#if !defined(ACTIVE_SHAPE) || ACTIVE_SHAPE == 14
    if (shapeType == 14) {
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
      res = p;
      handled = true;
    }
#endif
#if !defined(ACTIVE_SHAPE) || ACTIVE_SHAPE == 15
    if (shapeType == 15) {
      float floorY = -0.48;
      p.y = clamp(p.y, floorY, 0.15);
      float r = length(p.xz);
      if (r > 0.90) p.xz *= (0.90 / r);
      float maxY = floorY + 0.63 * sqrt(max(0.0, 1.0 - min(1.0, (r * r) / (0.94 * 0.94))));
      p.y = min(p.y, maxY);
      res = p;
      handled = true;
    }
#endif
#if !defined(ACTIVE_SHAPE) || ACTIVE_SHAPE == 16
    if (shapeType == 16) {
      float baseY = -0.64;
      float tierH = 0.12;
      p.y = clamp(p.y, baseY, baseY + 9.0 * tierH - 0.01);
      float tierIdx = clamp(floor((p.y - baseY) / tierH), 0.0, 8.0);
      float hs = (0.94 - tierIdx * 0.092) * 0.965;
      p.xz = clamp(p.xz, vec2(-hs), vec2(hs));
      res = p;
      handled = true;
    }
#endif
#if !defined(ACTIVE_SHAPE) || ACTIVE_SHAPE == 17
    if (shapeType == 17) {
      float s = 0.65;
      float invS3 = 0.57735027;
      vec3 n0 = vec3(1.0, 1.0, -1.0) * invS3;
      vec3 n1 = vec3(1.0, -1.0, 1.0) * invS3;
      vec3 n2 = vec3(-1.0, 1.0, 1.0) * invS3;
      vec3 n3 = vec3(-1.0, -1.0, -1.0) * invS3;
      float off = s * invS3;

      float maxA = max(max(dot(p, n0) - off, dot(p, n1) - off), max(dot(p, n2) - off, dot(p, n3) - off));
      float maxB = max(max(dot(-p, n0) - off, dot(-p, n1) - off), max(dot(-p, n2) - off, dot(-p, n3) - off));
      if (maxA > 0.0 && maxB > 0.0) {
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
      }
      res = p;
      handled = true;
    }
#endif
#if !defined(ACTIVE_SHAPE) || ACTIVE_SHAPE == 18
    if (shapeType == 18) {
      p.y = clamp(p.y, -0.55, 0.18);
      float r = length(p.xz);
      if (r > 0.95) p.xz *= (0.95 / r);
      res = p;
      handled = true;
    }
#endif
#if !defined(ACTIVE_SHAPE) || ACTIVE_SHAPE == 19
    if (shapeType == 19) {
      float baseY = -0.35;
      float apexY = 0.78;
      if (p.y < baseY) {
        p.y = clamp(p.y, -1.13, baseY);
        if (p.y <= -0.92) {
          p.xz = clamp(p.xz, vec2(-0.395), vec2(0.395));
        } else {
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
          d = length(p.xz - c4); if (d < bestD) { bestC = c4; }
          p.xz = bestC + clamp(p.xz - bestC, vec2(-0.062), vec2(0.062));
        }
      } else {
        p.y = clamp(p.y, baseY, apexY - 0.015);
        float hs = max(0.005, ((apexY - p.y) / (apexY - baseY)) * 0.81);
        p.xz = clamp(p.xz, vec2(-hs), vec2(hs));
      }
      res = p;
      handled = true;
    }
#endif
#if !defined(ACTIVE_SHAPE) || ACTIVE_SHAPE == 20
    if (shapeType == 20) {
      float floorY = -0.36;
      if (p.x < -0.56) {
        p.x = clamp(p.x, -0.785, -0.56);
        p.y = clamp(p.y, floorY + 0.06, floorY + 0.315);
        p.z = clamp(p.z, -0.055, 0.135);
      } else {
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
      }
      res = p;
      handled = true;
    }
#endif
#if !defined(ACTIVE_SHAPE) || ACTIVE_SHAPE == 21
    if (shapeType == 21) {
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
      res = p;
      handled = true;
    }
#endif
#if !defined(ACTIVE_SHAPE) || ACTIVE_SHAPE == 22
    if (shapeType == 22) {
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
      res = p;
      handled = true;
    }
#endif
#if !defined(ACTIVE_SHAPE) || ACTIVE_SHAPE == 23
    if (shapeType == 23) {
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
      } else {
        float side = p.x >= 0.0 ? 1.0 : -1.0;
        float cx = side * 0.48;
        p.y = clamp(p.y, floorY, floorY + 0.72);
        float yn = clamp((p.y - (floorY + 0.50)) / 0.25, 0.0, 0.98);
        float shrink = p.y > (floorY + 0.50) ? sqrt(max(0.02, 1.0 - yn * yn)) : 1.0;
        vec2 d = p.xz - vec2(cx, 0.0);
        float dl = length(d);
        float maxR = 0.35 * shrink;
        if (dl > maxR) p.xz = vec2(cx, 0.0) + d * (maxR / dl);
      }
      res = p;
      handled = true;
    }
#endif
#if !defined(ACTIVE_SHAPE) || ACTIVE_SHAPE == 24
    if (shapeType == 24) {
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
      res = p;
      handled = true;
    }
#endif
#if !defined(ACTIVE_SHAPE) || ACTIVE_SHAPE == 25
    if (shapeType == 25) {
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
      res = p;
      handled = true;
    }
#endif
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
      res = p;
      handled = true;
    }
#endif
    if (!handled) {
      float r = length(p);
      if (r > 0.96) p *= (0.96 / r);
      res = p;
    }
    return res;
  }
`;

const CYMATICS_MATH_TAIL_GLSL = /* glsl */ `

  // 3D Standing-wave / Chladni nodal field W(p) -> zeros (W == 0) form cymatic sand figures
  float waveField(vec3 p, float f) {
    float k = freqToK(f);
    vec3 q = p;
    float res = 0.0;
    bool handled = false;

    // Only mirror 3D volumes & monuments; 2D Kirchhoff/Faraday plates already obey exact rotational/D4 physics
    if (uShapeType != 7 && uShapeType != 8) {
      if (uMirror == 1) {
        q.x = abs(q.x);
      } else if (uMirror == 2) {
        q = abs(q);
      }
    }

#if !defined(ACTIVE_SHAPE) || ACTIVE_SHAPE == 7
    if (uShapeType == 7) {
      float r = length(q.xz);
      float theta = atan(q.z, q.x);
      if (uPlateMedium > 0.5) {
        // Real CymaScope Bessel tank with Faraday azimuthal onset (pure concentric J0 below onset, zero locked 3..7 rosette / cos(12))
        float k0 = max(5.2, faradayWaveNumberR(f, 0.0115));
        float f1 = uFreqs.y > 20.0 ? uFreqs.y : f * 1.5;
        float k1 = max(5.6, faradayWaveNumberR(f1, 0.0115));
        float azMix = smoothstep(7.2, 10.5, k0);
        float mCont = clamp((k0 - 6.0) * 0.42 + 1.0, 1.0, 8.0);
        float m0 = floor(mCont);
        float m1 = min(8.0, m0 + 1.0);
        float pt = smoothstep(0.15, 0.85, fract(mCont));

        float wMain = 0.0;
        if (uSpeakerMode == 1) {
          float rEdge = clamp(length(q.xz - vec2(0.72, 0.0)) / 1.15, 0.0, 1.1);
          float rRefl = clamp(length(q.xz + vec2(0.68, 0.0)) / 1.25, 0.0, 1.1);
          wMain = besselJ(0.0, k0 * rEdge) * 0.74 + besselJ(1.0, k0 * rRefl) * 0.34;
        } else if (uSpeakerMode == 2) {
          float rL = clamp(length(q.xz - vec2(-0.66, 0.0)) / 1.05, 0.0, 1.1);
          float rR = clamp(length(q.xz - vec2(0.66, 0.0)) / 1.05, 0.0, 1.1);
          wMain = besselJ(0.0, k0 * rL) * 0.65 - besselJ(0.0, k0 * rR) * 0.60;
        } else {
          float rn = clamp(r / 0.95, 0.0, 1.0);
          float radOnly = besselJ(0.0, k0 * rn);
          float wA = 0.62 * radOnly + 0.38 * besselJ(m0, k0 * rn) * cos(m0 * theta);
          float wB = 0.62 * radOnly + 0.38 * besselJ(m1, k0 * rn) * cos(m1 * theta);
          wMain = mix(radOnly, mix(wA, wB, pt), azMix);
        }
        float rnH = clamp(r / 0.95, 0.0, 1.0);
        float wHarm = mix(besselJ(0.0, k1 * rnH), 0.58 * besselJ(0.0, k1 * rnH) + 0.42 * besselJ(m1, k1 * rnH) * cos(m1 * theta), azMix);
        res = mix(wMain, wMain * 0.72 + wHarm * 0.28, clamp(uWeights.y, 0.0, 0.65));
      } else {
        float w = 0.0;
        w += uChladniModeWeight.x * sampleCircleModeRadial(r, uChladniModeIdx.x) * cos(uChladniModeM.x * theta);
        w += uChladniModeWeight.y * sampleCircleModeRadial(r, uChladniModeIdx.y) * cos(uChladniModeM.y * theta);
        w += uChladniModeWeight.z * sampleCircleModeRadial(r, uChladniModeIdx.z) * cos(uChladniModeM.z * theta);
        w += uChladniModeWeight.w * sampleCircleModeRadial(r, uChladniModeIdx.w) * cos(uChladniModeM.w * theta);
        res = w;
      }
      handled = true;
    }
#endif

#if !defined(ACTIVE_SHAPE) || ACTIVE_SHAPE == 8
    if (uShapeType == 8) {
      vec2 u = q.xz / 0.92;
      float pi = 3.14159265;
      float n0 = uChladniModeIdx.x;
      float m0 = uChladniModeIdx.y;
      float s0 = uChladniModeIdx.z;
      float w0 = 0.5 * (cos(n0 * pi * u.x) * cos(m0 * pi * u.y) + s0 * cos(m0 * pi * u.x) * cos(n0 * pi * u.y));
      float w = uChladniModeWeight.x * w0;
      if (uChladniModeWeight.y > 0.01) {
        float n1 = uChladniModeIdx.w;
        float m1 = uChladniModeM.x;
        float s1 = uChladniModeM.y;
        float w1 = 0.5 * (cos(n1 * pi * u.x) * cos(m1 * pi * u.y) + s1 * cos(m1 * pi * u.x) * cos(n1 * pi * u.y));
        w += uChladniModeWeight.y * w1;
      }
      res = w;
      handled = true;
    }
#endif

    float r = length(q) + 0.0001;

#if !defined(ACTIVE_SHAPE) || ACTIVE_SHAPE == 0
    if (uShapeType == 0) {
      // Secondary harmonic spherical mode order derived dynamically from frequency (no frozen l=2,m=2)
      float xf = clamp(f / 68.0, 2.08, 15.2);
      float lDyn = clamp(floor(mod(log2(max(20.0, f)) * 1.4, 5.0)) + 1.0, 1.0, 5.0);
      float mDyn = uSpeakerMode == 1 ? 1.0 : min(lDyn, floor(lDyn * 0.65));
      res = sphBesselJ(lDyn, xf * r) * realSphericalHarmonic3D(lDyn, mDyn, q, r);
      handled = true;
    }
#endif

#if !defined(ACTIVE_SHAPE) || ACTIVE_SHAPE == 1 || ACTIVE_SHAPE == 16 || ACTIVE_SHAPE == 21
    if (uShapeType == 1 || uShapeType == 16 || uShapeType == 21) {
      // Real 3D Rigid-Wall Rectangular Helmholtz Cavity Eigenmodes (zero diagonal X ch1-ch2)
      float pi = 3.14159265;
      float modeScale = clamp(k * 0.36, 1.0, 7.0);
      float nx = floor(modeScale * uMetricScale.x) + 1.0;
      float ny = floor(modeScale * 0.78 * uMetricScale.y) + 1.0;
      float nz = floor(modeScale * 1.12 * uMetricScale.z) + 1.0;
      float fracM = fract(modeScale);
      vec3 u = (q - uSpeakerPos * 0.25) * 0.55;
      float helmA = cos(nx * pi * u.x) * cos(ny * pi * u.y) * cos(nz * pi * u.z);
      float helmB = cos((nx + 1.0) * pi * u.x) * cos(ny * pi * u.y) * cos(max(1.0, nz - 1.0) * pi * u.z);
      res = mix(helmA, helmB, smoothstep(0.25, 0.75, fracM));
      handled = true;
    }
#endif

#if !defined(ACTIVE_SHAPE) || ACTIVE_SHAPE == 2 || ACTIVE_SHAPE == 11 || ACTIVE_SHAPE == 12 || ACTIVE_SHAPE == 18 || ACTIVE_SHAPE == 22 || ACTIVE_SHAPE == 23 || ACTIVE_SHAPE == 24 || ACTIVE_SHAPE == 25
    if (uShapeType == 2 || uShapeType == 11 || uShapeType == 12 || uShapeType == 18 || uShapeType == 22 || uShapeType == 23 || uShapeType == 24 || uShapeType == 25) {
      // Real Cylindrical / Domed Acoustic Cavity Eigenfunctions J_m(k_r * r) * cos(m * theta) * cos(k_y * y)
      vec3 pRel = q - vec3(uSpeakerPos.x * 0.35, 0.0, uSpeakerPos.z * 0.35);
      float rc = clamp(length(pRel.xz) / 0.92, 0.0, 1.1);
      float th = atan(pRel.z, pRel.x);
      float mCyl = uSpeakerMode == 0 ? floor(clamp(mod(k, 5.0), 0.0, 4.0)) : (uSpeakerMode == 1 ? 1.0 : 2.0);
      float kr = k * 1.45 * clamp(length(uMetricScale.xz) * 0.7, 0.7, 1.3);
      float axial = cos(clamp(k * 0.42 * uMetricScale.y, 0.8, 5.5) * (q.y + 0.25) * 1.8);
      res = besselJ(mCyl, kr * rc) * (mCyl < 0.5 ? 1.0 : cos(mCyl * th)) * axial;
      handled = true;
    }
#endif

#if !defined(ACTIVE_SHAPE) || ACTIVE_SHAPE == 4
    if (uShapeType == 4) {
      // Real Toroidal Ring Acoustic Cavity Modes in toroidal coordinates (u, v, rho)
      float majorR = 0.66;
      float rHoriz = length(q.xz);
      float rhoT = clamp(length(vec2(rHoriz - majorR, q.y)) / 0.34, 0.0, 1.0);
      float uTor = atan(q.z, q.x);
      float vTor = atan(q.y, rHoriz - majorR);
      float mRing = floor(clamp(k * 0.55, 1.0, 8.0));
      res = besselJ(0.0, max(2.4, k * 1.15) * rhoT) * cos(mRing * uTor) * cos(vTor);
      handled = true;
    }
#endif

    if (!handled) {
      // Real Speaker-Propagating Spherical Cavity Standing Waves (Pyramids, Twin Chambers, Merkaba, Custom GLB — ZERO X fallback)
      vec3 spkA = uSpeakerPos;
      vec3 spkB = uSpeakerMode == 2 ? -uSpeakerPos : vec3(-spkA.x * 0.65, spkA.y, -spkA.z * 0.65);
      float dA = length(q - spkA);
      float dB = length(q - spkB);
      float kSpk = max(2.2, k * 1.48);
      float wPrimary = sphBesselJ(0.0, kSpk * dA);
      float wRefl = uSpeakerMode == 2
        ? sphBesselJ(0.0, kSpk * dB) * 0.92
        : sphBesselJ(1.0, kSpk * dB) * 0.45 * cos(k * 0.9 * (q.y + 0.15));
      res = wPrimary * 0.78 + wRefl * 0.52;
    }
    return res;
  }

#if !defined(ACTIVE_SHAPE) || ACTIVE_SHAPE == 0
  // Dedicated Sphere primary eigenmode pair (compiled once per combinedWaveAnalytic, never duplicated x4)
  float waveFieldSpherePrimary(vec3 p) {
    vec3 q = uMirror == 1 ? vec3(abs(p.x), p.yz) : (uMirror == 2 ? abs(p) : p);
    float r = length(q) + 0.0001;
    vec3 srcOff = q - uSpeakerPos * 0.35;
    float rSrc = length(srcOff) + 0.0001;
    float wA = sphBesselJ(clamp(uSphereModeA.y, 0.0, 6.0), uSphereModeA.x * r)
             * realSphericalHarmonic3D(uSphereModeA.y, uSphereModeA.z, q, r);
    float hasB = uSphereModeB.w > 0.01 ? 1.0 : 0.0;
    float wB = hasB > 0.5
      ? sphBesselJ(clamp(uSphereModeB.y, 0.0, 6.0), uSphereModeB.x * r)
        * realSphericalHarmonic3D(uSphereModeB.y, uSphereModeB.z, q, r)
      : 0.0;
    float harmonicWave = wA * uSphereModeA.w + wB * uSphereModeB.w * hasB;
    float coreExciter = sphBesselJ(0.0, uSphereModeA.x * 0.62 * rSrc) * 0.08 * exp(-rSrc * rSrc * 10.0);
    return harmonicWave + coreExciter;
  }
#endif

  float combinedWaveAnalytic(vec3 p) {
    float res = 0.0;
#if defined(ACTIVE_SHAPE) && (ACTIVE_SHAPE == 7 || ACTIVE_SHAPE == 8)
    float analyticPlate = waveField(p, uFreqs.x);
    res = analyticPlate;
    if (uPlateWaveActive > 0.5) {
      vec2 pw = samplePlateWaveState(p.xz);
      float pwEnv = clamp(pw.y * 1.50 - 0.07, 0.0, 1.45);
      res = abs(analyticPlate) * 0.42 + pwEnv * 0.58 + pw.x * (0.12 + 0.10 * uBeatPulse);
    }
#else
    bool plateBranch = false;
#if !defined(ACTIVE_SHAPE)
    if (uShapeType == 7 || uShapeType == 8) {
      plateBranch = true;
      float analyticPlate = waveField(p, uFreqs.x);
      res = analyticPlate;
      if (uPlateWaveActive > 0.5) {
        vec2 pw = samplePlateWaveState(p.xz);
        float pwEnv = clamp(pw.y * 1.50 - 0.07, 0.0, 1.45);
        res = abs(analyticPlate) * 0.42 + pwEnv * 0.58 + pw.x * (0.12 + 0.10 * uBeatPulse);
      }
    }
#endif
    if (!plateBranch) {
      float totalW = 0.0;
      float sumWeight = 0.0001;
#if defined(ACTIVE_SHAPE) && ACTIVE_SHAPE == 0
      float w0 = uSphereModeA.w > 0.01 ? waveFieldSpherePrimary(p) : waveField(p, uFreqs.x);
      totalW += uWeights.x * w0;
      sumWeight += uWeights.x;
      for (int hi = 1; hi < 4; hi++) {
        float wi = hi == 1 ? uWeights.y : (hi == 2 ? uWeights.z : uWeights.w);
        if (wi > 0.001) {
          float fi = hi == 1 ? uFreqs.y : (hi == 2 ? uFreqs.z : uFreqs.w);
          totalW += wi * waveField(p, fi);
          sumWeight += wi;
        }
      }
#else
      for (int hi = 0; hi < 4; hi++) {
        float wi = hi == 0 ? uWeights.x : (hi == 1 ? uWeights.y : (hi == 2 ? uWeights.z : uWeights.w));
        if (wi > 0.001 || hi == 0) {
          float fi = hi == 0 ? uFreqs.x : (hi == 1 ? uFreqs.y : (hi == 2 ? uFreqs.z : uFreqs.w));
#if !defined(ACTIVE_SHAPE)
          float wVal = (hi == 0 && uShapeType == 0 && uSphereModeA.w > 0.01) ? waveFieldSpherePrimary(p) : waveField(p, fi);
#else
          float wVal = waveField(p, fi);
#endif
          totalW += wi * wVal;
          sumWeight += wi;
        }
      }
#endif
      res = totalW / sumWeight;
    }
#endif
    return res;
  }

  float combinedWave(vec3 p) {
    float analyticW = combinedWaveAnalytic(p);
    float res = analyticW;
#if !defined(ACTIVE_SHAPE) || (ACTIVE_SHAPE != 7 && ACTIVE_SHAPE != 8)
    if (uShapeType != 7 && uShapeType != 8 && uWaveEnabled > 0.5) {
      vec2 fdtd = sampleWaveAtlas(p);
      float fdtdNodal = clamp(fdtd.y * 2.25 - 0.16, 0.0, 1.35);
#if defined(ACTIVE_SHAPE) && ACTIVE_SHAPE == 0
      float edgeMask = smoothstep(0.95, 0.30, length(p));
      res = mix(analyticW, fdtdNodal, 0.32 * edgeMask * max(uAudioActive, 0.35));
#elif !defined(ACTIVE_SHAPE)
      if (uShapeType == 0) {
        float edgeMask = smoothstep(0.95, 0.30, length(p));
        res = mix(analyticW, fdtdNodal, 0.32 * edgeMask * max(uAudioActive, 0.35));
      } else {
        // Real 3D FDTD standing pressure amplitude dominates solid & monument cavities (78%)
        res = mix(analyticW, fdtdNodal, 0.78);
      }
#else
      res = mix(analyticW, fdtdNodal, 0.78);
#endif
    }
#endif
    return res;
  }
`;

export const CYMATICS_FIELD_GLSL = `${CYMATICS_UNIFORMS_GLSL}\n${CYMATICS_MATH_GLSL}\n${CYMATICS_CONTAINMENT_GLSL}\n${CYMATICS_MATH_TAIL_GLSL}`;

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

#if !defined(USE_SIM_FBO) || USE_SIM_FBO == 0
  ${CYMATICS_FIELD_GLSL}
#else
  uniform float uTime;
  uniform float uAudioActive;
  uniform float uBeatPulse;
  uniform float uSubEnergy;
  uniform float uMidEnergy;
  uniform float uHighEnergy;
  uniform int uShapeType;
  uniform vec4 uFreqs;
  uniform vec4 uWeights;
  uniform int uMirror;
  uniform vec3 uMetricScale;
  uniform sampler2D uCustomSdfTex;
  uniform float uHasCustomSdf;
  uniform float uPlateMedium;
  uniform float uPlateWaveActive;
  uniform float uChladniResonance;
  uniform vec4 uSphereModeA;
  uniform vec4 uSphereModeB;
  uniform float uSweepRate;
  uniform float uGrainCount;
  uniform float uSphereSliceMode;
  uniform float uSphereSliceOffset;
  uniform int uSpeakerMode;
  uniform vec3 uSpeakerPos;

  ${CYMATICS_CONTAINMENT_GLSL}
#endif

  void main() {
    vec3 p = position;
    float nodalSharpness = 0.5;

#if defined(USE_SIM_FBO) && USE_SIM_FBO == 1
    vec4 sim = texture2D(uSimPosTex, aSimUv);
    p = sim.xyz;
    nodalSharpness = clamp(sim.w, 0.0, 1.15);

    bool isFlatPlate = (uShapeType == 7 || uShapeType == 8);
    if (uAudioActive > 0.01) {
      float phase = dot(position, vec3(37.2, 51.7, 29.3)) + uTime * 21.0;
      float antinode = clamp(1.0 - nodalSharpness, 0.0, 1.0);
      float shimmerWeight = pow(antinode, 1.5);
      float vibAmp = uAudioActive * shimmerWeight * (uHighEnergy * 0.0032 + uMidEnergy * 0.0018);
      if (isFlatPlate) {
        vec3 jDir = normalize(vec3(sin(phase * 1.13), 0.15, cos(phase * 0.87)));
        p += jDir * (sin(phase) * vibAmp);
      } else {
        vec3 dir = normalize(p + vec3(0.0001));
        p += dir * (sin(phase) * vibAmp * 0.65);
      }
      p = clampToContainer(p, uShapeType);
      if (isFlatPlate) {
        // Physical sand bounce (+y) off oscillating antinodes while nodal grains rest flat at y ~ 0
        float bounceSeed = fract(sin(dot(position.xz, vec2(12.9898, 78.233))) * 43758.5453);
        float grainHop = abs(sin(uTime * (26.0 + bounceSeed * 18.0) + bounceSeed * 6.28318));
        float excite = clamp(uAudioActive * (0.24 + uSubEnergy * 0.65 + min(uBeatPulse, 0.9) * 0.55 + uMidEnergy * 0.45 + uHighEnergy * 0.35) + uSweepRate * 0.50, 0.0, 1.4);
        p.y += excite * antinode * grainHop * (uPlateMedium < 0.5 ? 0.032 : 0.020);
      }
    }
#else
    if (uUseSimFbo > 0.5) {
      vec4 sim = texture2D(uSimPosTex, aSimUv);
      p = sim.xyz;
      nodalSharpness = clamp(sim.w, 0.0, 1.15);
    } else {
      bool isFlatPlate = (uShapeType == 7 || uShapeType == 8);
      bool isMeshModel = (uShapeType == 6 || uShapeType == 14 || uShapeType == 17);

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

      // Zero-loop damped Newton projection (1 grad on analytic field + 1 plate refinement -> fast DX11 FXC compile)
      float eps = 0.018;
      float maxStep = isMeshModel ? 0.065 : (isFlatPlate ? 0.36 : 0.14);
      float w0 = combinedWave(p);
      float wBase = isFlatPlate ? w0 : combinedWaveAnalytic(p);
      vec3 grad = vec3(
        combinedWaveAnalytic(p + vec3(eps, 0.0, 0.0)) - wBase,
        isFlatPlate ? 0.0 : (combinedWaveAnalytic(p + vec3(0.0, eps, 0.0)) - wBase),
        combinedWaveAnalytic(p + vec3(0.0, 0.0, eps)) - wBase
      ) / eps;
      if (inNarrowShaft) {
        grad.xz *= 0.22;
      }
      float gLen = length(grad) + 0.0001;
      vec3 stepDir = grad / gLen;
      float stepLen = isFlatPlate
        ? clamp((w0 * 0.85) / max(gLen, 1.6), -maxStep, maxStep)
        : (uShapeType == 0
            ? clamp((w0 * 0.84) / max(gLen, 1.5), -0.24, 0.24)
            : clamp(w0 * 0.18, -maxStep, maxStep));
      p -= stepDir * stepLen;
      p = clampToContainer(p, uShapeType);

      float finalW = abs(w0);
      if (isFlatPlate || uShapeType == 0) {
        float w1 = combinedWaveAnalytic(p);
        float s2 = isFlatPlate
          ? clamp((w1 * 0.85) / max(gLen, 1.6), -0.26, 0.26)
          : clamp((w1 * 0.72) / max(gLen, 1.4), -0.18, 0.18);
        p -= stepDir * s2;
        p = clampToContainer(p, uShapeType);
        finalW = abs(combinedWaveAnalytic(p)) * (isFlatPlate ? 0.55 : 0.65);
      } else {
        finalW = abs(combinedWaveAnalytic(p));
      }
      float plateSharpScale = (uShapeType == 7 || uShapeType == 8)
        ? (uPlateWaveActive > 0.5 ? 4.4 : mix(5.2, 10.2, uChladniResonance))
        : (uShapeType == 0 ? 9.5 : 4.5);
      nodalSharpness = exp(-finalW * plateSharpScale);

      float antinode = clamp(1.0 - nodalSharpness, 0.0, 1.0);
      float offRes = ((uShapeType == 7 || uShapeType == 8) && uPlateWaveActive < 0.5)
        ? (1.0 - uChladniResonance) * 0.014
        : 0.0;
      float shimmer = sin(dot(position, vec3(37.2, 51.7, 29.3)) + uTime * 22.0)
        * uAudioActive
        * (pow(antinode, 1.4) * uHighEnergy * 0.0032 + offRes * 0.45);
      if (isFlatPlate) {
        float rr = length(p.xz) + 0.0001;
        vec2 radDir = p.xz / rr;
        p.xz += radDir * shimmer;
      } else {
        p += normalize(p + vec3(0.0001)) * shimmer * 0.65;
      }
      p = clampToContainer(p, uShapeType);
      if (isFlatPlate && (uAudioActive > 0.01 || uSweepRate > 0.02)) {
        float bounceSeed = fract(sin(dot(position.xz, vec2(12.9898, 78.233))) * 43758.5453);
        float grainHop = abs(sin(uTime * (26.0 + bounceSeed * 18.0) + bounceSeed * 6.28318));
        float excite = clamp(uAudioActive * (0.24 + uSubEnergy * 0.65 + min(uBeatPulse, 0.9) * 0.55 + uMidEnergy * 0.45 + uHighEnergy * 0.35) + uSweepRate * 0.50, 0.0, 1.4);
        p.y += excite * antinode * grainHop * (uPlateMedium < 0.5 ? 0.032 : 0.020);
      }
    }
#endif

    vLocalPos = p;
    float sliceMask = 1.0;
    if (uShapeType == 0 && uSphereSliceMode > 0.5) {
      if (uSphereSliceMode < 1.5) {
        sliceMask = smoothstep(uSphereSliceOffset + 0.03, uSphereSliceOffset - 0.02, p.z);
      } else {
        float sliceDist = abs(p.z - uSphereSliceOffset);
        sliceMask = smoothstep(0.16, 0.11, sliceDist);
      }
    }
    float sliceBoost = (uShapeType == 0 && uSphereSliceMode > 1.5) ? 1.85 : ((uShapeType == 0 && uSphereSliceMode > 0.5) ? 1.25 : 1.0);
    bool plateNow = (uShapeType == 7 || uShapeType == 8);
    bool monumentNow = (uShapeType == 5 || uShapeType >= 9);
    float extraGlow = aAccent * (monumentNow ? 0.44 + uSubEnergy * 0.55 : 0.28 + uSubEnergy * 0.55);
    float sharpPow = clamp(nodalSharpness, 0.0, 1.15);
    bool isLiquidPlate = (uShapeType == 7 && uPlateMedium > 0.5);
    float countAdapt = mix(1.12, 0.88, clamp((uGrainCount - 18000.0) / 92000.0, 0.0, 1.0));
#if defined(USE_SIM_FBO) && USE_SIM_FBO == 1
    float baseFloor = isLiquidPlate ? 0.19 : (uShapeType == 0 ? 0.16 : (monumentNow ? 0.18 : 0.17));
#else
    float baseFloor = isLiquidPlate
      ? 0.17
      : (uShapeType == 0 ? mix(0.032, 0.11, clamp(sharpPow, 0.0, 1.0)) : (monumentNow ? 0.12 : 0.10));
#endif
    vIntensity = clamp((baseFloor + sharpPow * 1.12 + extraGlow + min(uBeatPulse, 1.0) * 0.09) * (plateNow ? 1.26 : monumentNow ? 1.24 : 1.16) * countAdapt * sliceBoost, 0.06, 1.65) * sliceMask;
    vAccent = aAccent;

    vec4 mvPosition = modelViewMatrix * vec4(p, 1.0);
    vDepth = clamp((-mvPosition.z - 1.2) / 5.5, 0.0, 1.0);

#if defined(USE_SIM_FBO) && USE_SIM_FBO == 1
    float minGrainBoost = 1.06;
#else
    float minGrainBoost = 0.86;
#endif
    float grainBoost = mix(minGrainBoost, plateNow ? 2.15 : (uShapeType == 0 ? 1.85 : 1.68), clamp(nodalSharpness, 0.0, 1.0));
    float dprScale = max(1.0, uPointScale / 3.1);
    float maxPt = min(12.5, 6.2 * dprScale);
    if (sliceMask <= 0.002) {
      gl_PointSize = 0.0;
      gl_Position = vec4(2.0, 2.0, 2.0, 1.0);
    } else {
      gl_PointSize = clamp((uPointScale * grainBoost) / max(0.75, -mvPosition.z), 1.0, maxPt);
      gl_Position = projectionMatrix * mvPosition;
    }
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
    if (vIntensity <= 0.002) discard;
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
  uniform sampler2D uCustomSdfTex;
  uniform float uHasCustomSdf;
  uniform float uInnerOrbScale;
  uniform vec3 uInnerOrbOffset;

  varying float vIntensity;
  varying float vDepth;
  varying float vAccent;
  varying vec3 vLocalPos;

  float innerWave(vec3 p, float f) {
    float safeF = max(0.05, f);
    float k = safeF < 1.0 ? 1.6 + safeF * 1.8 : 2.4 + log2(safeF) * 1.38;
    vec3 q = uMirror == 1 ? vec3(abs(p.x), p.y, p.z) : (uMirror == 2 ? abs(p) : p);
    float r = length(q) + 0.0001;
    // Clean spherical Neumann-type standing cavity harmonic inside monuments (no ch1-ch2 diagonal X)
    float x = max(2.08, k * 1.45) * r;
    float j0 = x < 1e-4 ? 1.0 : sin(x) / x;
    float j2 = x < 0.04 ? (x * x) / 15.0 : ((3.0 / (x * x) - 1.0) * sin(x) - (3.0 / x) * cos(x)) / x;
    float y2 = (q.x * q.x - q.z * q.z) / max(1e-4, r * r);
    return j0 * 0.45 + j2 * y2 * 0.85;
  }

  vec4 sampleInnerCustomSdf(vec3 wp) {
    vec3 g = clamp((wp + 1.2) / 2.4, 0.0, 1.0) * 31.0;
    float z0 = floor(g.z);
    float tileX = mod(z0, 8.0);
    float tileY = floor(z0 / 8.0);
    vec2 uv = (vec2(tileX * 32.0, tileY * 32.0) + vec2(0.5) + g.xy) / vec2(256.0, 128.0);
    vec4 raw = texture2D(uCustomSdfTex, uv);
    return vec4(raw.xyz * 2.0 - 1.0, (raw.w * 2.0 - 1.0) * 1.2);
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
      float antinodeInner = pow(clamp(1.0 - nodal, 0.0, 1.0), 1.5);
      float phase = dot(position, vec3(37.2, 51.7, 29.3)) + uTime * 21.0;
      p += normalize(p + vec3(0.0001)) * sin(phase) * uAudioActive * antinodeInner * (uHighEnergy * 0.0025);
    }
    if (uHasCustomSdf > 0.5) {
      vec3 worldP = p * max(0.05, uInnerOrbScale) + uInnerOrbOffset;
      vec4 sdf = sampleInnerCustomSdf(worldP);
      if (sdf.w > -0.025) {
        float gLen = length(sdf.xyz);
        if (gLen > 0.01) {
          worldP -= (sdf.xyz / gLen) * min(sdf.w + 0.032, 0.45);
        } else {
          worldP = mix(worldP, uInnerOrbOffset, 0.45);
        }
        p = (worldP - uInnerOrbOffset) / max(0.05, uInnerOrbScale);
      }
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
  uniform float uWaterQuality;
  uniform int uSpeakerMode;

  varying vec3 vWorldPos;
  varying vec3 vLocalPos;
  varying vec3 vAxisX;
  varying vec3 vAxisY;
  varying vec3 vAxisZ;

  float waterBesselV(float mFloat, float xRaw) {
    float u = (0.5 + clamp(abs(xRaw) / 30.0, 0.0, 1.0) * 127.0) / 128.0;
    float m = floor(clamp(mFloat, 0.0, 8.0) + 0.5);
    float v = (24.0 + m + 0.5) / 41.0;
    return texture2D(uCircleModesTex, vec2(u, v)).r;
  }

  float waterFaradayK(float freqHz) {
    float f = clamp(freqHz, 20.0, 2000.0);
    float omega = 3.14159265 * f;
    float target = omega * omega;
    float sr = 0.00007302;
    float h = 0.0008;
    float k = max(120.0, pow(target / sr, 0.3333333));
    for (int it = 0; it < 3; it++) {
      float kh = min(12.0, k * h);
      float e2 = exp(-2.0 * kh);
      float th = (1.0 - e2) / (1.0 + e2);
      float sech2 = max(0.0, 1.0 - th * th);
      float poly = 9.81 * k + sr * k * k * k;
      float dpoly = 9.81 + 3.0 * sr * k * k;
      k = max(80.0, k - (poly * th - target) / max(dpoly * th + poly * h * sech2, 1.0));
    }
    return clamp(k * 0.0068, 4.0, 26.0);
  }

  float waterRipple2DV(vec2 xz) {
    vec2 uv = (vec2(0.5) + clamp(xz * 0.5 + 0.5, 0.0, 1.0) * 255.0) / 256.0;
    return texture2D(uPlateWaveTex, uv).r;
  }

  float evalWaterHeightV(vec2 xz) {
    float r = length(xz);
    float rn = clamp(r / 0.95, 0.0, 1.0);
    float theta = atan(xz.y, xz.x);

    float f0 = max(20.0, uFreqs.x);
    float k0 = waterFaradayK(f0);
    float azGain = smoothstep(6.8, 10.2, k0);
    float pCont0 = clamp(0.42 * k0 - 1.5, 0.0, 8.0);
    float pm0 = floor(pCont0);
    float pm1 = min(8.0, pm0 + 1.0);
    float pFrac0 = smoothstep(0.15, 0.85, fract(pCont0));

    float f1 = uFreqs.y > 20.0 ? uFreqs.y : f0 * 1.5;
    float k1 = waterFaradayK(f1);
    float petals1 = min(8.0, pm1 + 2.0);

    // Gentle RMS-modulated capillary phase (keeps crests and slopes alive continuously without blackouts)
    float omega = clamp(1.35 + log2(f0 / 24.0) * 0.45, 1.35, 3.4);
    float osc = mix(
      0.94 + 0.06 * cos(uTime * 1.1),
      0.86 + 0.14 * cos(uTime * omega),
      uAudioActive
    );
    float radialGain0 = mix(1.0, 1.75, smoothstep(0.12, 0.88, rn));
    float w0 = 0.0;
    if (uSpeakerMode == 1) {
      float rEdge = clamp(length(xz - vec2(0.56, 0.0)) / 1.15, 0.0, 1.1);
      w0 = waterBesselV(0.0, k0 * rEdge) * radialGain0;
    } else if (uSpeakerMode == 2) {
      float rL = clamp(length(xz - vec2(-0.48, 0.0)) / 1.05, 0.0, 1.1);
      float rR = clamp(length(xz - vec2(0.48, 0.0)) / 1.05, 0.0, 1.1);
      w0 = (waterBesselV(0.0, k0 * rL) - waterBesselV(0.0, k0 * rR) * 0.88) * 0.72 * radialGain0;
    } else {
      float radOnly = waterBesselV(0.0, k0 * rn) * radialGain0;
      float w0a = (0.38 * waterBesselV(0.0, k0 * rn) + 0.62 * waterBesselV(pm0, k0 * rn) * cos(pm0 * theta)) * radialGain0;
      float w0b = (0.38 * waterBesselV(0.0, k0 * rn) + 0.62 * waterBesselV(pm1, k0 * rn) * cos(pm1 * theta)) * radialGain0;
      w0 = mix(radOnly, mix(w0a, w0b, pFrac0), azGain);
    }
    float standing = w0;
    if (uWaterQuality > 0.5 || uWeights.y > 0.05) {
      float w1Rad = waterBesselV(0.0, k1 * rn) * radialGain0;
      float w1 = mix(w1Rad, (0.38 * waterBesselV(0.0, k1 * rn) + 0.62 * waterBesselV(petals1, k1 * rn) * cos(petals1 * theta)) * radialGain0, azGain);
      float w2 = 0.22 * sin(k0 * 1.45 * rn - uTime * 1.4 * uAudioActive) * smoothstep(0.15, 0.92, rn);
      standing = mix(w0, w0 * 0.70 + w1 * 0.30, clamp(max(uWeights.y, uWaterQuality > 1.5 ? 0.28 : 0.14), 0.0, 0.65)) + (uWaterQuality > 1.5 ? w2 * 0.18 : 0.0);
    }
    standing *= osc;

    if (uPlateWaveActive > 0.5) {
      float pde = clamp(waterRipple2DV(xz) * 0.26, -0.65, 0.65);
      standing = standing * 0.58 + pde * (0.42 + 0.12 * uBeatPulse + 0.12 * uSubEnergy);
    }
    standing = clamp(standing, -1.0, 1.0);

    float wallFade = 1.0 - smoothstep(0.90, 0.955, r);
    float amp = mix(0.017, 0.025 + uBeatPulse * 0.005 + uSubEnergy * 0.005 + uMidEnergy * 0.004, uAudioActive);
    return standing * amp * wallFade;
  }

  void main() {
    vec2 xz = position.xz;
    float h = evalWaterHeightV(xz);
    vec3 displaced = vec3(xz.x, h, xz.y);
    vec4 worldPos = modelMatrix * vec4(displaced, 1.0);
    vWorldPos = worldPos.xyz;
    vLocalPos = displaced;
    vAxisX = modelMatrix[0].xyz;
    vAxisY = modelMatrix[1].xyz;
    vAxisZ = modelMatrix[2].xyz;
    gl_Position = projectionMatrix * viewMatrix * worldPos;
  }
`;

export const WATER3D_FRAGMENT_SHADER = /* glsl */ `
  uniform vec3 uColor;
  uniform int uColorTheme;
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
  uniform float uWaterQuality;
  uniform int uSpeakerMode;

  varying vec3 vWorldPos;
  varying vec3 vLocalPos;
  varying vec3 vAxisX;
  varying vec3 vAxisY;
  varying vec3 vAxisZ;

  float waterBessel(float mFloat, float xRaw) {
    float x = clamp(abs(xRaw) / 30.0, 0.0, 1.0) * 127.0;
    float x0 = floor(x);
    float xm1 = max(0.0, x0 - 1.0);
    float x1 = min(127.0, x0 + 1.0);
    float x2 = min(127.0, x0 + 2.0);
    float t = x - x0;
    float m = floor(clamp(mFloat, 0.0, 8.0) + 0.5);
    float v = (24.0 + m + 0.5) / 41.0;
    float p0 = texture2D(uCircleModesTex, vec2((xm1 + 0.5) / 128.0, v)).r;
    float p1 = texture2D(uCircleModesTex, vec2((x0 + 0.5) / 128.0, v)).r;
    float p2 = texture2D(uCircleModesTex, vec2((x1 + 0.5) / 128.0, v)).r;
    float p3 = texture2D(uCircleModesTex, vec2((x2 + 0.5) / 128.0, v)).r;
    float t2 = t * t;
    float t3 = t2 * t;
    return 0.5 * (
      (2.0 * p1) +
      (-p0 + p2) * t +
      (2.0 * p0 - 5.0 * p1 + 4.0 * p2 - p3) * t2 +
      (-p0 + 3.0 * p1 - 3.0 * p2 + p3) * t3
    );
  }

  float waterRipple2D(vec2 xz) {
    vec2 uv = (vec2(0.5) + clamp(xz * 0.5 + 0.5, 0.0, 1.0) * 255.0) / 256.0;
    return texture2D(uPlateWaveTex, uv).r;
  }

  float waterFaradayKFrag(float freqHz) {
    float f = clamp(freqHz, 20.0, 2000.0);
    float omega = 3.14159265 * f;
    float target = omega * omega;
    float sr = 0.00007302;
    float h = 0.0008;
    float k = max(120.0, pow(target / sr, 0.3333333));
    for (int it = 0; it < 3; it++) {
      float kh = min(12.0, k * h);
      float e2 = exp(-2.0 * kh);
      float th = (1.0 - e2) / (1.0 + e2);
      float sech2 = max(0.0, 1.0 - th * th);
      float poly = 9.81 * k + sr * k * k * k;
      float dpoly = 9.81 + 3.0 * sr * k * k;
      k = max(80.0, k - (poly * th - target) / max(dpoly * th + poly * h * sech2, 1.0));
    }
    return clamp(k * 0.0068, 4.0, 26.0);
  }

  float evalWaterHeight(vec2 xz, float k0, float k1, float azGain, float pm0, float pm1, float pFrac0, float petals1, float osc) {
    float r = length(xz);
    float rn = clamp(r / 0.95, 0.0, 1.0);
    float theta = atan(xz.y, xz.x);

    float radialGain0 = mix(1.0, 1.75, smoothstep(0.12, 0.88, rn));
    float w0 = 0.0;
    if (uSpeakerMode == 1) {
      float rEdge = clamp(length(xz - vec2(0.56, 0.0)) / 1.15, 0.0, 1.1);
      w0 = waterBessel(0.0, k0 * rEdge) * radialGain0;
    } else if (uSpeakerMode == 2) {
      float rL = clamp(length(xz - vec2(-0.48, 0.0)) / 1.05, 0.0, 1.1);
      float rR = clamp(length(xz - vec2(0.48, 0.0)) / 1.05, 0.0, 1.1);
      w0 = (waterBessel(0.0, k0 * rL) - waterBessel(0.0, k0 * rR) * 0.88) * 0.72 * radialGain0;
    } else {
      float radOnly = waterBessel(0.0, k0 * rn) * radialGain0;
      float w0a = (0.38 * waterBessel(0.0, k0 * rn) + 0.62 * waterBessel(pm0, k0 * rn) * cos(pm0 * theta)) * radialGain0;
      float w0b = (0.38 * waterBessel(0.0, k0 * rn) + 0.62 * waterBessel(pm1, k0 * rn) * cos(pm1 * theta)) * radialGain0;
      w0 = mix(radOnly, mix(w0a, w0b, pFrac0), azGain);
    }
    float standing = w0;
    if (uWaterQuality > 0.5 || uWeights.y > 0.05) {
      float w1Rad = waterBessel(0.0, k1 * rn) * radialGain0;
      float w1 = mix(w1Rad, (0.38 * waterBessel(0.0, k1 * rn) + 0.62 * waterBessel(petals1, k1 * rn) * cos(petals1 * theta)) * radialGain0, azGain);
      float w2 = 0.22 * sin(k0 * 1.45 * rn - uTime * 1.4 * uAudioActive) * smoothstep(0.15, 0.92, rn);
      standing = mix(w0, w0 * 0.70 + w1 * 0.30, clamp(max(uWeights.y, uWaterQuality > 1.5 ? 0.28 : 0.14), 0.0, 0.65)) + (uWaterQuality > 1.5 ? w2 * 0.18 : 0.0);
    }
    standing *= osc;

    if (uPlateWaveActive > 0.5) {
      float pde = clamp(waterRipple2D(xz) * 0.26, -0.65, 0.65);
      standing = standing * 0.58 + pde * (0.42 + 0.12 * uBeatPulse + 0.12 * uSubEnergy);
    }
    standing = clamp(standing, -1.0, 1.0);

    float wallFade = 1.0 - smoothstep(0.90, 0.955, r);
    float amp = mix(0.017, 0.025 + uBeatPulse * 0.005 + uSubEnergy * 0.005 + uMidEnergy * 0.004, uAudioActive);
    return standing * amp * wallFade;
  }

  vec3 waterHsv2rgb(vec3 c) {
    vec4 K = vec4(1.0, 2.0 / 3.0, 1.0 / 3.0, 3.0);
    vec3 p = abs(fract(c.xxx + K.xyz) * 6.0 - K.www);
    return c.z * mix(K.xxx, clamp(p - K.xxx, 0.0, 1.0), c.y);
  }

  vec3 waterAccentTint(vec3 baseCol, int theme, vec2 xz, float tVal) {
    if (theme == 0) {
      float isDefaultWhite = step(2.85, baseCol.r + baseCol.g + baseCol.b);
      return mix(baseCol, vec3(0.28, 0.84, 1.0), isDefaultWhite);
    }
    float normR = clamp(length(xz), 0.0, 1.0);
    float ang = atan(xz.y, xz.x);
    if (theme == 1) return vec3(0.32, 0.92, 1.0);
    if (theme == 2) return waterHsv2rgb(vec3(fract(normR * 0.65 + ang / 6.28318 + tVal * 0.03), 0.82, 1.0));
    if (theme == 3) return vec3(1.0, 0.62, 0.24);
    if (theme == 4) return vec3(0.55, 0.78, 0.45);
    if (theme == 5) return vec3(0.98, 0.84, 0.36);
    if (theme == 6) return mix(vec3(0.20, 0.74, 1.0), vec3(0.88, 0.98, 1.0), 0.5 + 0.5 * sin(normR * 20.0 - tVal * 2.2));
    if (theme == 7) return mix(vec3(0.22, 0.84, 1.0), vec3(1.0, 0.48, 0.70), smoothstep(-0.22, 0.22, xz.x));
    return mix(vec3(0.28, 0.58, 1.0), vec3(0.45, 0.98, 0.90), fract(ang / 6.28318 + tVal * 0.12 + normR * 0.35));
  }

  void main() {
    vec2 xz = vLocalPos.xz;
    float eps = 0.015;
    float f0 = max(20.0, uFreqs.x);
    float k0 = waterFaradayKFrag(f0);
    float azGain = smoothstep(6.8, 10.2, k0);
    float pCont0 = clamp(0.42 * k0 - 1.5, 0.0, 8.0);
    float pm0 = floor(pCont0);
    float pm1 = min(8.0, pm0 + 1.0);
    float pFrac0 = smoothstep(0.15, 0.85, fract(pCont0));
    float f1 = uFreqs.y > 20.0 ? uFreqs.y : f0 * 1.5;
    float k1 = waterFaradayKFrag(f1);
    float petals1 = min(8.0, pm1 + 2.0);
    float omega = clamp(1.35 + log2(f0 / 24.0) * 0.45, 1.35, 3.4);
    float osc = mix(0.94 + 0.06 * cos(uTime * 1.1), 0.86 + 0.14 * cos(uTime * omega), uAudioActive);

    float hC = evalWaterHeight(xz, k0, k1, azGain, pm0, pm1, pFrac0, petals1, osc);
    float hPx = evalWaterHeight(xz + vec2(eps, 0.0), k0, k1, azGain, pm0, pm1, pFrac0, petals1, osc);
    float hNx = evalWaterHeight(xz - vec2(eps, 0.0), k0, k1, azGain, pm0, pm1, pFrac0, petals1, osc);
    float hPz = evalWaterHeight(xz + vec2(0.0, eps), k0, k1, azGain, pm0, pm1, pFrac0, petals1, osc);
    float hNz = evalWaterHeight(xz - vec2(0.0, eps), k0, k1, azGain, pm0, pm1, pFrac0, petals1, osc);

    // Per-pixel C2 smooth normal & analytical curvature (caustic focusing without staircase rings)
    vec3 nLocal = normalize(vec3(((hNx - hPx) / (2.0 * eps)) * 2.4, 1.0, ((hNz - hPz) / (2.0 * eps)) * 2.4));
    vec3 N = normalize(nLocal.x * vAxisX + nLocal.y * vAxisY + nLocal.z * vAxisZ);
    vec3 V = normalize(cameraPosition - vWorldPos);

    // 1. Snell refraction onto glossy obsidian-sapphire CymaScope dish floor (never blackouts!)
    vec3 refracted = refract(-V, N, 1.0 / 1.333);
    float dishDepth = 0.22;
    vec2 bedXZ = xz + refracted.xz * (dishDepth / max(0.28, abs(refracted.y)));
    float bedR = length(bedXZ);

    float floorRadialGlow = exp(-bedR * bedR * 1.45);
    vec3 tint = waterAccentTint(uColor, uColorTheme, xz, uTime);
    vec3 deepBed = vec3(0.008, 0.019, 0.042) + tint * (0.032 + 0.048 * floorRadialGlow);

    // Screen-space NDF / normal variance filtering (Tokuyoshi & Kaplanyan, JCGT 2021)
    vec3 dndu = dFdx(N);
    vec3 dndv = dFdy(N);
    float normalVar = 0.25 * (dot(dndu, dndu) + dot(dndv, dndv));
    float kernelRough2 = min(2.0 * normalVar, 0.24);
    float alphaSoft2 = clamp(0.052 + kernelRough2, 0.052, 0.36);
    float alphaCrisp2 = clamp(0.020 + kernelRough2 * 1.15, 0.020, 0.32);
    float powSoft = clamp(2.0 / alphaSoft2 - 2.0, 4.0, 36.0);
    float powCrisp = clamp(2.0 / alphaCrisp2 - 2.0, 5.0, 96.0);
    float normSoft = (powSoft + 2.0) / 38.0;
    float normCrisp = (powCrisp + 2.0) / 98.0;

    // 2. Smooth analytical caustic convergence (filtered against high-frequency sub-pixel aliasing)
    float lap = (hPx + hNx + hPz + hNz - 4.0 * hC) / (eps * eps);
    float causticFilter = 1.0 / (1.0 + kernelRough2 * 6.5);
    float causticConv = clamp(-lap * 0.095 * causticFilter, -0.35, 2.2);
    float slopeGrad = length(nLocal.xz);
    float caustic = clamp(0.24 + max(causticConv, 0.0) * 0.78 + slopeGrad * 0.45 * causticFilter, 0.14, 2.15);

    vec3 refractedColor = deepBed * (0.72 + 0.88 * caustic) + tint * (0.22 * max(0.0, caustic - 0.30));

    // 3. Overhead CymaScope studio dome + filtered circular ring LED reflection (Schlick Fresnel)
    vec3 R = reflect(-V, N);
    float cosTheta = max(dot(N, V), 0.0);
    float fresnel = (0.04 + 0.96 * pow(1.0 - cosTheta, 4.0)) / (1.0 + kernelRough2 * 1.6);

    float ringWidth = 7.8 / (1.0 + kernelRough2 * 10.0);
    float ringBand = exp(-pow((R.y - 0.71) * ringWidth, 2.0)) / (1.0 + kernelRough2 * 3.5);
    float studioDome = smoothstep(-0.10, 0.95, R.y) * 0.18;
    vec3 skyReflect = mix(vec3(0.02, 0.05, 0.11), mix(tint, vec3(0.95, 0.99, 1.0), 0.74), clamp(ringBand * 0.92 + studioDome, 0.0, 1.0));

    // Filtered NDF specular highlights (zero sparkle/strobe flickering across 20..2000 Hz & loud beats)
    vec3 L1 = normalize(vec3(0.45, 1.65, 0.55));
    vec3 H1 = normalize(L1 + V);
    float ndoth = max(dot(N, H1), 0.0);
    float specSoft = pow(ndoth, powSoft) * normSoft * 0.38;
    float specCrisp = pow(ndoth, powCrisp) * normCrisp * 0.42;

    // Combine refracted submerged bed + Fresnel reflection
    vec3 col = mix(refractedColor, skyReflect, clamp(fresnel * 1.15 + 0.10, 0.0, 0.88));
    col += mix(tint, vec3(0.96, 0.99, 1.0), 0.76) * (specSoft + specCrisp);

    // Rim dish shadow & subtle meniscus glow at the vessel wall
    float r = length(xz);
    float rimShade = smoothstep(0.955, 0.86, r);
    float meniscus = smoothstep(0.022, 0.0, abs(r - 0.942)) * 0.28;
    col = col * mix(0.32, 1.0, rimShade) + mix(tint, vec3(0.75, 0.92, 1.0), 0.55) * meniscus;

    gl_FragColor = vec4(clamp(col, 0.0, 1.35), 0.98);
  }
`;
