// Realistic fluted amethyst studio model for Iris Nocturne with atmospheric 3D scent motes,
// orbiting specular rim sweep, weightless float physics, and interactive cap/spray controls.
(() => {
  const host = document.querySelector('#viewer');
  if (!host || !window.THREE) return;
  const T = window.THREE;
  const reduceMotion = matchMedia('(prefers-reduced-motion: reduce)');
  let renderer;
  try {
    renderer = new T.WebGLRenderer({alpha: true, antialias: true, powerPreference: 'high-performance'});
  } catch {
    const image = new Image();
    const captions = [
      'Iris Nocturne in faceted violet glass','Pink pepper berries beside the flacon',
      'A violet iris with curled petals in front of the bottle','Sandalwood shavings beside the glass',
      'Three droppers feeding the blending vessel','Coloured currents mixing in glass',
      'Violet perfume pouring into the open bottle','Lifted cap above the silver atomizer',
      'A fine mist leaving the atomizer','Iris Nocturne past midnight'
    ];
    let shown=-1;
    function showStudy(){
      const chapter=Math.min(8, Math.round(window.orvePose?.progress||0));
      if(chapter===shown)return;
      shown=chapter;
      image.src='assets/study-'+chapter+'.webp';
      image.alt=captions[chapter];
    }
    window.addEventListener('orvepose',showStudy);
    showStudy();
    image.style.cssText = 'width:100%;height:100%;object-fit:contain';
    host.prepend(image);
    document.documentElement.classList.add('still-view');
    for (const id of ['turn-left','turn-right','spray-now','toggle-cap']) document.getElementById(id)?.setAttribute('disabled','');
    return;
  }
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  renderer.setClearColor(0, 0);
  renderer.toneMapping = T.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.10;
  if ('outputColorSpace' in renderer && T.SRGBColorSpace) {
    renderer.outputColorSpace = T.SRGBColorSpace;
  }
  const canvas = renderer.domElement;
  canvas.style.cssText = 'display:block;width:100%;height:100%;touch-action:pan-y;cursor:grab';
  host.prepend(canvas);
  canvas.setAttribute('aria-label','3D view of Iris Nocturne. Drag or use the left and right arrow keys to rotate.');
  canvas.setAttribute('role','img');
  canvas.tabIndex = 0;

  const scene = new T.Scene();
  const camera = new T.OrthographicCamera(-3,3,3,-3,.1,40);
  camera.position.set(0,2.6,11);
  camera.lookAt(0,1.99,0);

  const product = new T.Group();
  const pivot = new T.Group();
  scene.add(pivot);
  pivot.add(product);
  product.position.y = -1.8;
  pivot.position.y = 1.8;

  // High-contrast studio softbox environment
  const studio = new T.Scene();
  studio.background = new T.Color(0x09060e);

  function panel(x, y, z, width, height, color, intensity) {
    const wall = new T.Mesh(
      new T.PlaneGeometry(width, height),
      new T.MeshBasicMaterial({
        color: new T.Color(color).multiplyScalar(intensity),
        side: T.DoubleSide
      })
    );
    wall.position.set(x, y, z);
    wall.lookAt(0, 0, 0);
    studio.add(wall);
  }

  panel(-4.8, 2.0, 3.8, 1.15, 8.6, 0xffffff, 4.2);
  panel(4.8, 1.8, 3.4, 0.95, 8.4, 0xfaf7ff, 3.8);
  panel(0, 6.2, 1.6, 5.2, 3.4, 0xffffff, 2.0);
  panel(0, 3.2, 7.2, 3.2, 1.1, 0xf4f0fa, 0.85);
  panel(-4.2, 0.5, -5.2, 2.0, 5.2, 0x7a1fd4, 2.4);
  panel(4.2, 0.5, -5.2, 2.0, 5.2, 0x912ee8, 2.5);
  panel(0, 0.3, -6.4, 4.2, 2.8, 0x5c14a6, 1.6);

  const pmrem = new T.PMREMGenerator(renderer);
  const environment = pmrem.fromScene(studio, 0.012);
  scene.environment = environment.texture;
  pmrem.dispose();
  studio.traverse(o => { o.geometry?.dispose(); o.material?.dispose(); });

  // Sculptural studio lights + orbiting dynamic shimmer light
  scene.add(new T.HemisphereLight(0x7a6592, 0x140820, 0.48));
  const key = new T.DirectionalLight(0xffffff, 1.65);
  key.position.set(-3, 5, 5);
  scene.add(key);

  const rimLeft = new T.PointLight(0x8c2be2, 5.0, 12, 1.8);
  rimLeft.position.set(-3.4, 1.3, -2.6);
  scene.add(rimLeft);

  const rimRight = new T.PointLight(0xa63ff0, 4.5, 12, 1.8);
  rimRight.position.set(3.4, 1.4, -2.4);
  scene.add(rimRight);

  const sweepLight = new T.PointLight(0xe5c8ff, 3.4, 10, 1.8);
  sweepLight.position.set(2.8, 2.2, 3.4);
  scene.add(sweepLight);

  // -------------------------------------------------------------------------
  // 3D Atmospheric Scent Motes (Floating Amethyst & Champagne Dust Halo)
  // -------------------------------------------------------------------------
  const moteCount = 145;
  const moteBase = new Float32Array(moteCount * 3);
  const motePhase = new Float32Array(moteCount);
  const moteSizes = new Float32Array(moteCount);
  const moteColors = new Float32Array(moteCount * 3);
  const palette = [new T.Color(0xd9b3ff), new T.Color(0xa954f5), new T.Color(0xf0d6b3)];
  let mSeed = 917;
  const mRand = () => ((mSeed = (1664525 * mSeed + 1013904223) >>> 0) / 4294967296);

  for (let i = 0; i < moteCount; i++) {
    const angle = mRand() * Math.PI * 2;
    const rad = 1.65 + mRand() * 2.15;
    moteBase[i * 3] = Math.cos(angle) * rad;
    moteBase[i * 3 + 1] = 0.25 + mRand() * 3.4;
    moteBase[i * 3 + 2] = Math.sin(angle) * rad * 0.75 - 0.3;
    motePhase[i] = mRand() * Math.PI * 2;
    moteSizes[i] = 1.8 + mRand() * 4.2;
    const col = palette[i % palette.length];
    moteColors[i * 3] = col.r;
    moteColors[i * 3 + 1] = col.g;
    moteColors[i * 3 + 2] = col.b;
  }

  const moteGeo = new T.BufferGeometry();
  moteGeo.setAttribute('position', new T.BufferAttribute(moteBase.slice(), 3));
  moteGeo.setAttribute('aSize', new T.BufferAttribute(moteSizes, 1));
  moteGeo.setAttribute('aColor', new T.BufferAttribute(moteColors, 3));
  moteGeo.setAttribute('aPhase', new T.BufferAttribute(motePhase, 1));

  const moteMat = new T.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    blending: T.AdditiveBlending,
    uniforms: {
      uTime: { value: 0 },
      uAlpha: { value: 0.55 },
      uPixelRatio: { value: Math.min(window.devicePixelRatio || 1, 2) }
    },
    vertexShader: `
      attribute float aSize;
      attribute vec3 aColor;
      attribute float aPhase;
      uniform float uTime, uPixelRatio;
      varying vec3 vColor;
      varying float vTwinkle;
      void main() {
        vColor = aColor;
        vTwinkle = 0.45 + 0.55 * sin(uTime * 1.4 + aPhase * 3.0);
        vec3 p = position;
        float a = uTime * 0.14 + aPhase;
        p.x += sin(a) * 0.16;
        p.y += cos(a * 0.8 + aPhase) * 0.18;
        p.z += cos(a * 0.6) * 0.12;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.0);
        gl_PointSize = aSize * uPixelRatio * (0.85 + 0.25 * vTwinkle);
      }
    `,
    fragmentShader: `
      uniform float uAlpha;
      varying vec3 vColor;
      varying float vTwinkle;
      void main() {
        float d = length(gl_PointCoord - 0.5) * 2.0;
        float glow = pow(max(0.0, 1.0 - d * d), 2.6);
        gl_FragColor = vec4(vColor, glow * vTwinkle * uAlpha);
      }
    `
  });
  const motes = new T.Points(moteGeo, moteMat);
  scene.add(motes);

  function mesh(geo, material, y = 0) {
    const m = new T.Mesh(geo, material);
    m.position.y = y;
    product.add(m);
    return m;
  }

  // Procedural Fluted Amethyst Perfume Flacon Geometry
  function createFlutedFlaconGeometry({
    width = 3.16,
    yBottom = 0.14,
    yTop = 2.52,
    depth = 1.24,
    cornerRadius = 0.15,
    bevelTop = 0.075,
    bevelBottom = 0.07,
    fluteDepth = 0.052,
    labelFlatHalfWidth = 0.94,
    perimeterSegments = 440
  } = {}) {
    const hw = width * 0.5;
    const hd = depth * 0.5;
    const r = cornerRadius;
    const straightX = width - 2 * r;
    const straightZ = depth - 2 * r;
    const arcLen = Math.PI * 0.5 * r;
    const totalPerim = 2 * straightX + 2 * straightZ + 4 * arcLen;

    const baseRing = [];
    for (let i = 0; i < perimeterSegments; i++) {
      let d = (i / perimeterSegments) * totalPerim;
      let x = 0, z = 0, nx = 0, nz = 0;

      if (d < straightX) {
        x = -hw + r + d; z = hd; nx = 0; nz = 1;
      } else if ((d -= straightX) < arcLen) {
        const a = Math.PI * 0.5 - (d / arcLen) * (Math.PI * 0.5);
        nx = Math.cos(a); nz = Math.sin(a);
        x = (hw - r) + r * nx; z = (hd - r) + r * nz;
      } else if ((d -= arcLen) < straightZ) {
        x = hw; z = hd - r - d; nx = 1; nz = 0;
      } else if ((d -= straightZ) < arcLen) {
        const a = -(d / arcLen) * (Math.PI * 0.5);
        nx = Math.cos(a); nz = Math.sin(a);
        x = (hw - r) + r * nx; z = (-hd + r) + r * nz;
      } else if ((d -= arcLen) < straightX) {
        x = hw - r - d; z = -hd; nx = 0; nz = -1;
      } else if ((d -= straightX) < arcLen) {
        const a = -Math.PI * 0.5 - (d / arcLen) * (Math.PI * 0.5);
        nx = Math.cos(a); nz = Math.sin(a);
        x = (-hw + r) + r * nx; z = (-hd + r) + r * nz;
      } else if ((d -= arcLen) < straightZ) {
        x = -hw; z = -hd + r + d; nx = -1; nz = 0;
      } else {
        d -= straightZ;
        const a = Math.PI - (d / arcLen) * (Math.PI * 0.5);
        nx = Math.cos(a); nz = Math.sin(a);
        x = (-hw + r) + r * nx; z = (hd - r) + r * nz;
      }

      let fluteWeight = 1.0;
      if (z > 0 && Math.abs(x) < labelFlatHalfWidth) {
        fluteWeight = 0.0;
      } else if (z > 0 && Math.abs(x) < labelFlatHalfWidth + 0.09) {
        const t = (Math.abs(x) - labelFlatHalfWidth) / 0.09;
        fluteWeight = t * t * (3 - 2 * t);
      }

      const perimPos = (i / perimeterSegments) * totalPerim;
      const flutePeriod = 0.182;
      const phase = (perimPos / flutePeriod) * Math.PI * 2;
      const rawWave = Math.cos(phase);
      const sculptedRib = Math.sign(rawWave) * Math.pow(Math.abs(rawWave), 0.70);
      const offset = fluteWeight * fluteDepth * (0.5 * sculptedRib - 0.16);

      baseRing.push({ bx: x, bz: z, nx, nz, fluteOffset: offset });
    }

    const vLevels = [];
    const bevelSteps = 6;
    vLevels.push({ y: yBottom, scale: 0.93, fluteScale: 0.0 });
    for (let s = 0; s <= bevelSteps; s++) {
      const t = s / bevelSteps;
      const angle = (1 - t) * (Math.PI * 0.5);
      vLevels.push({
        y: yBottom + bevelBottom * (1 - Math.sin(angle)),
        inset: bevelBottom * (1 - Math.cos(angle)),
        fluteScale: Math.pow(t, 0.7)
      });
    }
    const midSteps = 4;
    for (let m = 1; m < midSteps; m++) {
      const y = (yBottom + bevelBottom) + ((yTop - bevelTop) - (yBottom + bevelBottom)) * (m / midSteps);
      vLevels.push({ y, inset: 0, fluteScale: 1.0 });
    }
    for (let s = 0; s <= bevelSteps; s++) {
      const t = s / bevelSteps;
      const angle = t * (Math.PI * 0.5);
      vLevels.push({
        y: (yTop - bevelTop) + bevelTop * Math.sin(angle),
        inset: bevelTop * (1 - Math.cos(angle)),
        fluteScale: Math.pow(1 - t, 0.7)
      });
    }
    vLevels.push({ y: yTop, scale: 0.92, fluteScale: 0.0 });

    const positions = [];
    const indices = [];
    const ringCount = vLevels.length;
    const stride = perimeterSegments;

    for (let rIdx = 0; rIdx < ringCount; rIdx++) {
      const lvl = vLevels[rIdx];
      for (let p = 0; p < stride; p++) {
        const pt = baseRing[p];
        let px, pz;
        if (lvl.scale !== undefined) {
          px = pt.bx * lvl.scale; pz = pt.bz * lvl.scale;
        } else {
          px = pt.bx - pt.nx * lvl.inset + pt.nx * (pt.fluteOffset * lvl.fluteScale);
          pz = pt.bz - pt.nz * lvl.inset + pt.nz * (pt.fluteOffset * lvl.fluteScale);
        }
        positions.push(px, lvl.y, pz);
      }
    }

    for (let rIdx = 0; rIdx < ringCount - 1; rIdx++) {
      const rowA = rIdx * stride, rowB = (rIdx + 1) * stride;
      for (let p = 0; p < stride; p++) {
        const pNext = (p + 1) % stride;
        const a = rowA + p, b = rowA + pNext, c = rowB + pNext, d = rowB + p;
        indices.push(a, b, c, a, c, d);
      }
    }

    const bottomCenterIdx = positions.length / 3;
    positions.push(0, yBottom, 0);
    for (let p = 0; p < stride; p++) indices.push(bottomCenterIdx, (p + 1) % stride, p);

    const topCenterIdx = positions.length / 3;
    positions.push(0, yTop, 0);
    const topRow = (ringCount - 1) * stride;
    for (let p = 0; p < stride; p++) indices.push(topCenterIdx, topRow + p, topRow + ((p + 1) % stride));

    const geo = new T.BufferGeometry();
    geo.setAttribute('position', new T.Float32BufferAttribute(positions, 3));
    geo.setIndex(indices);
    geo.computeVertexNormals();
    return geo;
  }

  function createRoundedPrismGeometry(width, yStart, yEnd, depth, radius, bevel = 0.045) {
    const height = yEnd - yStart;
    const shape = new T.Shape();
    const hw = width * 0.5, hd = depth * 0.5, r = Math.min(radius, hw, hd);
    shape.moveTo(-hw + r, -hd);
    shape.lineTo(hw - r, -hd);
    shape.quadraticCurveTo(hw, -hd, hw, -hd + r);
    shape.lineTo(hw, hd - r);
    shape.quadraticCurveTo(hw, hd, hw - r, hd);
    shape.lineTo(-hw + r, hd);
    shape.quadraticCurveTo(-hw, hd, -hw, hd - r);
    shape.lineTo(-hw, -hd + r);
    shape.quadraticCurveTo(-hw, -hd, -hw + r, -hd);

    const geo = new T.ExtrudeGeometry(shape, {
      depth: Math.max(0.01, height - bevel * 2),
      bevelEnabled: true,
      bevelThickness: bevel,
      bevelSize: bevel,
      bevelSegments: 5,
      curveSegments: 18
    });
    geo.rotateX(-Math.PI / 2);
    geo.translate(0, yStart + bevel, 0);
    geo.computeVertexNormals();
    return geo;
  }

  // Materials
  const bodyMat = new T.MeshPhysicalMaterial({
    color: 0x380b5e,
    roughness: 0.035,
    metalness: 0.0,
    clearcoat: 1.0,
    clearcoatRoughness: 0.02,
    ior: 1.54,
    transmission: 0.84,
    thickness: 1.4,
    attenuationColor: 0x3b056e,
    attenuationDistance: 0.72,
    specularIntensity: 1.0,
    specularColor: 0xeedcff,
    envMapIntensity: 1.95,
    side: T.FrontSide
  });

  const innerMat = new T.MeshPhysicalMaterial({
    color: 0x1d0436,
    roughness: 0.045,
    metalness: 0.04,
    clearcoat: 1.0,
    clearcoatRoughness: 0.03,
    envMapIntensity: 1.25
  });

  const blackLacquer = new T.MeshPhysicalMaterial({
    color: 0x050507,
    roughness: 0.038,
    metalness: 0.14,
    clearcoat: 1.0,
    clearcoatRoughness: 0.018,
    reflectivity: 1.0,
    envMapIntensity: 2.25
  });

  const nickel = new T.MeshStandardMaterial({
    color: 0xd0cad8,
    roughness: 0.16,
    metalness: 0.96,
    envMapIntensity: 1.65
  });

  const darkMetal = new T.MeshStandardMaterial({ color: 0x14121a, roughness: 0.24, metalness: 0.85 });
  const subtleTrim = new T.MeshStandardMaterial({ color: 0x262230, roughness: 0.18, metalness: 0.92 });

  // Bottle Assembly
  const shell = mesh(createFlutedFlaconGeometry(), bodyMat);
  shell.renderOrder = 3;

  const basePrism = mesh(createRoundedPrismGeometry(2.74, 0.17, 0.30, 0.86, 0.10, 0.025), new T.MeshPhysicalMaterial({
    color: 0x4b0d82, transparent: true, opacity: 0.55, roughness: 0.04, clearcoat: 1.0, envMapIntensity: 2.1
  }));
  basePrism.renderOrder = 1;

  const inner = mesh(createRoundedPrismGeometry(2.78, 0.30, 2.26, 0.88, 0.11, 0.045), innerMat);
  inner.renderOrder = 1;

  const tubeCurve = new T.CatmullRomCurve3([
    new T.Vector3(0, 2.54, 0),
    new T.Vector3(0.01, 1.85, 0.01),
    new T.Vector3(-0.07, 1.05, 0.03),
    new T.Vector3(-0.30, 0.36, 0.05)
  ]);
  const dipTube = mesh(new T.TubeGeometry(tubeCurve, 28, 0.024, 12, false), new T.MeshPhysicalMaterial({
    color: 0xdcc8f5, transparent: true, opacity: 0.32, roughness: 0.12, clearcoat: 1.0
  }));
  dipTube.renderOrder = 2;

  function cylinder(y, top, bottom, height, material) {
    return mesh(new T.CylinderGeometry(top, bottom, height, 96), material, y);
  }

  const neck = mesh(new T.TorusGeometry(0.255, 0.048, 12, 64), nickel, 2.55);
  neck.rotation.x = Math.PI / 2;
  const opening = mesh(new T.CircleGeometry(0.23, 48), new T.MeshBasicMaterial({ color: 0x1a0c26 }), 2.548);
  opening.rotation.x = -Math.PI / 2;

  const pumpBase = cylinder(2.55, 0.45, 0.48, 0.10, blackLacquer);
  const collar = cylinder(2.65, 0.42, 0.44, 0.14, blackLacquer);
  const rim = cylinder(2.735, 0.345, 0.35, 0.035, nickel);

  const headPts = [
    new T.Vector2(0.0, -0.12), new T.Vector2(0.275, -0.12),
    new T.Vector2(0.272, 0.105), new T.Vector2(0.258, 0.12), new T.Vector2(0.0, 0.122)
  ];
  const head = mesh(new T.LatheGeometry(headPts, 72), nickel, 2.86);
  const nozzle = mesh(new T.CircleGeometry(0.062, 24), darkMetal, 2.88);
  nozzle.position.z = 0.274;

  const capProfile = [
    [0.0, 2.74], [0.50, 2.74], [0.548, 2.76], [0.568, 2.79], [0.575, 2.83],
    [0.575, 3.43], [0.568, 3.475], [0.548, 3.505], [0.515, 3.52], [0.0, 3.525]
  ];
  const capShell = mesh(new T.LatheGeometry(capProfile.map(([r, y]) => new T.Vector2(r, y)), 112), blackLacquer);
  const capTrim = cylinder(2.755, 0.556, 0.552, 0.016, subtleTrim);
  const capParts = [capShell, capTrim];
  const capHeights = capParts.map(part => part.position.y);

  // Textured Cotton Paper Label
  const labelCanvas = document.createElement('canvas');
  labelCanvas.width = 2048; labelCanvas.height = 1360;
  const labelBumpCanvas = document.createElement('canvas');
  labelBumpCanvas.width = 2048; labelBumpCanvas.height = 1360;

  function paintLabel() {
    const w = labelCanvas.width, h = labelCanvas.height;
    const g = labelCanvas.getContext('2d');
    const bg = labelBumpCanvas.getContext('2d');
    const grad = g.createLinearGradient(0, 0, w, h);
    grad.addColorStop(0, '#ebe5d8'); grad.addColorStop(0.5, '#e5decf'); grad.addColorStop(1, '#dbd3c2');
    g.fillStyle = grad; g.fillRect(0, 0, w, h);
    bg.fillStyle = '#808080'; bg.fillRect(0, 0, w, h);

    let seed = 879;
    for (let i = 0; i < 40000; i++) {
      seed = (Math.imul(1664525, seed) + 1013904223) >>> 0;
      const x = seed % w, y = (seed >>> 12) % h, sz = 1 + (seed % 3);
      g.fillStyle = i % 2 ? 'rgba(105, 88, 70, 0.045)' : 'rgba(255, 253, 245, 0.14)';
      g.fillRect(x, y, sz * 1.4, 1.2);
      const bv = 112 + (seed % 32);
      bg.fillStyle = `rgb(${bv},${bv},${bv})`;
      bg.fillRect(x, y, sz * 1.4, sz);
    }

    g.strokeStyle = 'rgba(72, 62, 52, 0.16)';
    g.lineWidth = 10;
    g.strokeRect(5, 5, w - 10, h - 10);

    g.fillStyle = '#151318';
    g.textAlign = 'center';
    g.textBaseline = 'middle';

    function drawTracked(words, font, y, tracking) {
      g.font = font;
      const letters = Array.from(words);
      const totalW = letters.reduce((n, l) => n + g.measureText(l).width, 0) + tracking * (letters.length - 1);
      let cursor = (w - totalW) * 0.5;
      for (const l of letters) {
        const cw = g.measureText(l).width;
        g.fillText(l, cursor + cw * 0.5, y);
        cursor += cw + tracking;
      }
    }

    drawTracked('MAISON ORVE', '500 52px "DM Sans", Arial, sans-serif', h * 0.22, 16);
    g.font = '500 176px "Cormorant Garamond", Georgia, serif';
    g.fillText('IRIS NOCTURNE', w * 0.5, h * 0.515);
    drawTracked('EXTRAIT DE PARFUM', '500 42px "DM Sans", Arial, sans-serif', h * 0.805, 13);
  }

  paintLabel();
  const labelMap = new T.CanvasTexture(labelCanvas);
  labelMap.colorSpace = T.SRGBColorSpace;
  labelMap.anisotropy = renderer.capabilities.getMaxAnisotropy();
  const labelBump = new T.CanvasTexture(labelBumpCanvas);
  labelBump.anisotropy = renderer.capabilities.getMaxAnisotropy();

  const face = new T.MeshStandardMaterial({
    color: 0xffffff, map: labelMap, bumpMap: labelBump, bumpScale: 0.0045,
    roughness: 0.88, metalness: 0.0, envMapIntensity: 0.35
  });
  const edge = new T.MeshStandardMaterial({ color: 0xdfd7c6, roughness: 0.95 });
  const label = mesh(new T.BoxGeometry(1.82, 1.24, 0.014), [edge, edge, edge, edge, face, edge], 1.34);
  label.position.z = 0.624;
  label.renderOrder = 4;

  document.fonts?.ready.then(() => {
    paintLabel();
    labelMap.needsUpdate = true;
  });

  // Wire into specimens & perfume process
  const specimens = createSpecimens(T, scene);
  const process = createPerfumeProcess(T, scene, product, pivot, {
    shell, inner, label, cap: capParts, head, nozzle,
    pump: [pumpBase, collar, rim, head, nozzle, dipTube]
  });

  // Interactive Controls State
  let manualAngle = 0, targetManualAngle = 0, startX = null, startAngle = 0;
  let manualCapClosed = false, capAnimOffset = 0;
  let pose = { angle: -0.28, tilt: -0.08, pitch: 0.02, cap: 0, light: 1, progress: 0 };

  const btnSpray = document.getElementById('spray-now');
  const btnCap = document.getElementById('toggle-cap');

  btnSpray?.addEventListener('click', () => {
    // Automatically lift cap if closed so the spray is always visible
    if (manualCapClosed) {
      manualCapClosed = false;
      if (btnCap) {
        btnCap.textContent = 'Close cap';
        btnCap.classList.remove('is-active');
      }
    }
    process.triggerSpray();
  });

  btnCap?.addEventListener('click', () => {
    manualCapClosed = !manualCapClosed;
    btnCap.textContent = manualCapClosed ? 'Lift cap' : 'Close cap';
    btnCap.classList.toggle('is-active', manualCapClosed);
  });

  const hoverMedia = matchMedia('(hover:hover) and (pointer:fine) and (prefers-reduced-motion:no-preference)');
  const stage = document.querySelector('.stage');
  const pointer = new T.Vector2(), eased = new T.Vector2();

  function releaseLight() { pointer.set(0, 0); }
  stage.addEventListener('pointermove', e => {
    if (!hoverMedia.matches || e.pointerType === 'touch') return;
    const rect = stage.getBoundingClientRect();
    pointer.set((e.clientX - rect.left) / rect.width * 2 - 1, 1 - (e.clientY - rect.top) / rect.height * 2);
  }, { passive: true });
  stage.addEventListener('pointerleave', releaseLight);
  hoverMedia.addEventListener('change', releaseLight);

  function resize() {
    const w = host.clientWidth, h = host.clientHeight;
    if (!w || !h) return;
    const height = Math.max(4.7, 3.38 * h / w);
    camera.left = -height * w / h / 2;
    camera.right = -camera.left;
    camera.top = height / 2;
    camera.bottom = -camera.top;
    camera.updateProjectionMatrix();
    renderer.setSize(w, h, false);
  }

  function syncPose() { pose = window.orvePose || pose; }
  window.addEventListener('orvepose', syncPose);
  syncPose();
  new ResizeObserver(resize).observe(host);

  function turn(delta) { targetManualAngle += delta; }
  document.getElementById('turn-left')?.addEventListener('click', () => turn(-Math.PI / 5));
  document.getElementById('turn-right')?.addEventListener('click', () => turn(Math.PI / 5));
  canvas.addEventListener('keydown', e => {
    if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') {
      e.preventDefault();
      turn(e.key === 'ArrowLeft' ? -0.36 : 0.36);
    }
  });
  canvas.addEventListener('pointerdown', e => {
    if (e.button !== 0) return;
    startX = e.clientX;
    startAngle = targetManualAngle;
    canvas.setPointerCapture(e.pointerId);
    canvas.style.cursor = 'grabbing';
  });
  canvas.addEventListener('pointermove', e => {
    if (startX === null) return;
    targetManualAngle = startAngle + (e.clientX - startX) * 0.012;
  });
  function release() { startX = null; canvas.style.cursor = 'grab'; }
  canvas.addEventListener('lostpointercapture', release);
  canvas.addEventListener('pointercancel', release);

  // Only animate while stage is visible in viewport to save battery on macOS
  let stageVisible = true;
  if ('IntersectionObserver' in window) {
    new IntersectionObserver(entries => {
      stageVisible = entries[0]?.isIntersecting ?? true;
    }, { threshold: 0.01 }).observe(document.getElementById('journey') || stage);
  }

  const clock = new T.Clock();
  function animate() {
    requestAnimationFrame(animate);
    if (!stageVisible) return;

    const dt = Math.min(clock.getDelta(), 0.05);
    const t = reduceMotion.matches ? 0 : clock.elapsedTime;
    const p = pose.progress || 0;

    // Smooth manual rotation damping
    manualAngle += (targetManualAngle - manualAngle) * Math.min(1, dt * 9);

    // Subtle organic breathing float & micro-sway
    const floatY = reduceMotion.matches ? 0 : Math.sin(t * 1.15) * 0.032;
    const floatYaw = reduceMotion.matches ? 0 : Math.sin(t * 0.65) * 0.025;

    pivot.rotation.order = 'ZXY';
    pivot.rotation.set(pose.pitch, pose.angle + manualAngle + floatYaw, pose.tilt, 'ZXY');

    // Smooth cap lift or manual close in Chapter 10
    const targetCapLift = (p >= 8.3 && manualCapClosed) ? 0.0 : pose.cap;
    capAnimOffset += (targetCapLift - capAnimOffset) * Math.min(1, dt * 8);
    capParts.forEach((part, index) => { part.position.y = capHeights[index] + capAnimOffset; });

    process.update(p, t, dt, manualCapClosed);
    basePrism.visible = !(p >= 5.12 && p < 6.56);

    const presence = specimens.update(p);
    if (presence) {
      pivot.scale.multiplyScalar(1 - 0.17 * presence);
      pivot.position.x += 0.27 * presence;
      pivot.position.y += 0.24 * presence;
    }
    pivot.position.y += floatY;

    // Update atmospheric 3D scent motes (brighter during Hero, Iris, Blend, Glass & Sillage)
    moteMat.uniforms.uTime.value = t;
    const sillageBoost = T.MathUtils.smoothstep(p, 7.2, 9.0) * 0.35;
    moteMat.uniforms.uAlpha.value = reduceMotion.matches ? 0.2 : (0.42 + sillageBoost);
    motes.rotation.y = t * 0.045 + eased.x * 0.18;

    // Orbiting specular rim shimmer across vertical glass flutes
    sweepLight.position.set(
      Math.cos(t * 0.55) * 3.4,
      1.9 + Math.sin(t * 0.8) * 0.6,
      Math.sin(t * 0.55) * 2.2 + 2.2
    );

    eased.lerp(pointer, hoverMedia.matches ? 0.14 : 1);
    camera.position.set(eased.x * 0.58, 2.6 + eased.y * 0.38, 11);
    camera.lookAt(0, 1.99, 0);
    key.position.set(-3 + eased.x * 4, 5 + eased.y * 2, 4.8);
    key.intensity = pose.light * 1.55;

    // Frame the full height of the droppers and the pouring vessel as they enter.
    const bench = T.MathUtils.smoothstep(p, 3.4, 4) * (1 - T.MathUtils.smoothstep(p, 4, 4.8));
    const pour = T.MathUtils.smoothstep(p, 5.3, 5.85) * (1 - T.MathUtils.smoothstep(p, 6.2, 6.8));
    const zoom = 1 / (1 + 0.32 * bench + 0.16 * pour);
    if (camera.zoom !== zoom) {
      camera.zoom = zoom;
      camera.updateProjectionMatrix();
    }
    renderer.render(scene, camera);
  }

  resize();
  animate();
})();
