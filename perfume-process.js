// Realistic perfumer's bench: borosilicate glassware, gravity-accelerated teardrop droplets,
// concentric surface ripples, swirling translucent concentrate, tapered pouring stream,
// atomizer mist, and interactive on-demand spray burst.
function createPerfumeProcess(T, scene, product, pivot, parts) {
  const ramp = (p, a, b) => T.MathUtils.smoothstep(p, a, b);
  const vec = (x, y, z) => new T.Vector3(x, y, z);
  const mix = T.MathUtils.lerp;

  const bench = new T.Group();
  scene.add(bench);

  function object(parent, geometry, material) {
    const m = new T.Mesh(geometry, material);
    parent.add(m);
    return m;
  }

  const metal = new T.MeshStandardMaterial({
    color: 0xc8b5a4,
    roughness: 0.20,
    metalness: 0.92,
    envMapIntensity: 1.6
  });

  const glass = new T.MeshPhysicalMaterial({
    color: 0xeae2f2,
    transparent: true,
    opacity: 0.24,
    roughness: 0.03,
    metalness: 0.06,
    clearcoat: 1.0,
    clearcoatRoughness: 0.02,
    reflectivity: 1.0,
    envMapIntensity: 2.3,
    side: T.DoubleSide,
    depthWrite: false
  });

  // 1. Laboratory Borosilicate Mixing Beaker with Pouring Spout
  const vessel = new T.Group();
  bench.add(vessel);
  const height = 1.48, radius = 0.91;
  const profile = [
    [0, 0.07], [0.73, 0.07], [0.80, 0.11], [0.83, 0.20],
    [radius, height], [radius - 0.032, height], [0.79, 0.22], [0.74, 0.17], [0, 0.17]
  ];
  const bowlGeo = new T.LatheGeometry(profile.map(([x, y]) => new T.Vector2(x, y)), 112);
  const verts = bowlGeo.attributes.position;
  for (let i = 0; i < verts.count; i++) {
    const x = verts.getX(i), y = verts.getY(i), z = verts.getZ(i);
    if (y > 1.4 && x > 0) verts.setX(i, x + 0.18 * Math.exp(-z * z / 0.045));
  }
  bowlGeo.computeVertexNormals();
  const bowl = object(vessel, bowlGeo, glass);
  bowl.renderOrder = 5;

  const lip = [];
  for (let i = 0; i <= 128; i++) {
    const a = i * Math.PI / 64, x = radius * Math.cos(a), z = radius * Math.sin(a);
    lip.push(vec(x + (x > 0 ? 0.18 * Math.exp(-z * z / 0.045) : 0), height, z));
  }
  const lipCurve = new T.CatmullRomCurve3(lip);
  object(vessel, new T.TubeGeometry(lipCurve, 128, 0.012, 8, false), new T.MeshPhysicalMaterial({
    color: 0xffffff, transparent: true, opacity: 0.55, roughness: 0.04, clearcoat: 1.0, envMapIntensity: 2.4
  }));

  for (let i = 0; i < 6; i++) {
    const y = 0.32 + i * 0.175, r = 0.822 + 0.09 * y / height, a = 0.64;
    const points = Array.from({ length: 8 }, (_, j) => {
      const t = a + j * (i % 2 ? 0.022 : 0.036);
      return vec(r * Math.sin(t), y, r * Math.cos(t));
    });
    object(vessel, new T.TubeGeometry(new T.CatmullRomCurve3(points), 7, 0.0055, 5, false), new T.MeshBasicMaterial({
      color: 0xe2d8ec, transparent: true, opacity: 0.42
    }));
  }

  // 2. Deep Jewel-Toned Swirling Perfume Concentrate Shader
  const uniforms = {
    time: { value: 0 },
    level: { value: 0.6 },
    tilt: { value: 0 },
    merged: { value: 0 }
  };

  const fluidMat = new T.MeshPhysicalMaterial({
    color: 0xffffff,
    roughness: 0.045,
    metalness: 0.02,
    clearcoat: 1.0,
    clearcoatRoughness: 0.03,
    transparent: true,
    opacity: 0.92,
    envMapIntensity: 1.65,
    side: T.DoubleSide
  });

  fluidMat.onBeforeCompile = shader => {
    Object.assign(shader.uniforms, uniforms);
    shader.vertexShader = 'uniform float time,level,tilt; varying vec3 basinUV;\n' + shader.vertexShader;
    shader.vertexShader = shader.vertexShader.replace('#include <begin_vertex>', `
      vec3 transformed = position;
      float wave = 0.016 * sin(position.x * 7.5 + time * 6.5) * cos(position.z * 6.0 - time * 4.5);
      float rip1 = 0.009 * sin(length(position.xz - vec2(-0.36, 0.15)) * 24.0 - time * 11.0) * exp(-length(position.xz - vec2(-0.36, 0.15)) * 3.5);
      float rip2 = 0.009 * sin(length(position.xz - vec2(0.0, 0.14)) * 24.0 - time * 11.0 + 2.0) * exp(-length(position.xz - vec2(0.0, 0.14)) * 3.5);
      float rip3 = 0.009 * sin(length(position.xz - vec2(0.36, 0.15)) * 24.0 - time * 11.0 + 4.0) * exp(-length(position.xz - vec2(0.36, 0.15)) * 3.5);
      float surfaceH = clamp(level + tilt * position.x + (wave + rip1 + rip2 + rip3) * position.y, 0.015, 1.21);
      float wallScale = mix(0.955, 0.985, position.y);
      transformed.xz *= wallScale;
      transformed.y = 0.165 + position.y * surfaceH;
      basinUV = vec3(position.x, position.y, position.z);
    `);
    shader.fragmentShader = 'uniform float time,merged; varying vec3 basinUV;\n' + shader.fragmentShader;
    shader.fragmentShader = shader.fragmentShader.replace('#include <color_fragment>', `
      vec2 q = basinUV.xz;
      float r = length(q);
      float spiral = atan(q.y, q.x) + r * 7.2 - time * 3.6 + 0.65 * sin(q.x * 4.5 + time * 2.2) + basinUV.y * 0.9;
      vec3 ruby = vec3(0.42, 0.045, 0.14);
      vec3 amber = vec3(0.56, 0.28, 0.06);
      vec3 irisCol = vec3(0.24, 0.045, 0.44);
      vec3 nocturne = vec3(0.18, 0.032, 0.34);
      vec3 c = mix(ruby, amber, smoothstep(-0.35, 0.78, sin(spiral)));
      c = mix(c, irisCol, smoothstep(-0.45, 0.62, cos(spiral * 1.15 - 0.8)));
      c *= mix(0.72, 1.18, smoothstep(0.0, 1.0, basinUV.y));
      diffuseColor.rgb = mix(c, nocturne, merged * 0.95);
    `);
  };

  const liquid = object(vessel, new T.CylinderGeometry(0.84, 0.765, 1, 112, 10).translate(0, 0.5, 0), fluidMat);
  liquid.renderOrder = 2;

  const bubbles = new T.InstancedMesh(
    new T.SphereGeometry(1, 10, 8),
    new T.MeshPhysicalMaterial({
      color: 0xf4e4ff,
      roughness: 0.02,
      metalness: 0.1,
      clearcoat: 1.0,
      transparent: true,
      opacity: 0.48,
      depthWrite: false
    }),
    36
  );
  const bead = new T.Object3D();
  vessel.add(bubbles);

  // 3. Sculpted Teardrop Geometry & Borosilicate Pipettes
  function createTeardropGeometry(radius = 0.032, length = 0.115) {
    const pts = [];
    const steps = 20;
    for (let i = 0; i <= steps; i++) {
      const t = i / steps;
      const y = (t - 0.35) * length;
      const r = radius * Math.sin(Math.pow(1 - t, 0.62) * Math.PI) * (1 - 0.18 * t);
      pts.push(new T.Vector2(Math.max(0.0004, r), y));
    }
    const geo = new T.LatheGeometry(pts, 20);
    geo.computeVertexNormals();
    return geo;
  }

  const teardropGeo = createTeardropGeometry(0.032, 0.125);
  const rippleGeo = new T.RingGeometry(0.02, 0.038, 32);
  rippleGeo.rotateX(-Math.PI / 2);

  const pipetteGlassPts = [
    [0.016, 0.0], [0.022, 0.08], [0.048, 0.22], [0.082, 0.34],
    [0.086, 0.78], [0.072, 0.78], [0.068, 0.34], [0.036, 0.22], [0.012, 0.08], [0.010, 0.0]
  ];
  const pipetteGlassGeo = new T.LatheGeometry(pipetteGlassPts.map(([r, y]) => new T.Vector2(r, y)), 32);

  const essenceColors = [0x9e183a, 0x5c19a6, 0xb86d1c];
  const inlets = [vec(-1.26, 3.55, 0.10), vec(0.08, 3.92, -0.28), vec(1.30, 3.38, 0.24)];
  const upVec = vec(0, 1, 0);
  const tanScratch = new T.Vector3();

  const streams = essenceColors.map((color, i) => {
    const dropMat = new T.MeshPhysicalMaterial({
      color,
      roughness: 0.03,
      metalness: 0.0,
      clearcoat: 1.0,
      clearcoatRoughness: 0.02,
      transparent: true,
      opacity: 0.88,
      envMapIntensity: 2.3
    });

    const filamentMat = new T.MeshPhysicalMaterial({
      color,
      roughness: 0.04,
      clearcoat: 1.0,
      transparent: true,
      opacity: 0.42,
      envMapIntensity: 2.1,
      depthWrite: false
    });

    const targetX = (i - 1) * 0.36;
    const curve = new T.CatmullRomCurve3([
      inlets[i],
      inlets[i].clone().lerp(vec(targetX, 2.55, 0.14), 0.42).add(vec(0, 0.12, 0)),
      vec(targetX * 1.08, 2.15, 0.14),
      vec(targetX, 1.15, 0.15)
    ]);

    const thread = object(bench, new T.TubeGeometry(curve, 56, 0.0075, 8, false), filamentMat);
    thread.renderOrder = 3;

    const drops = Array.from({ length: 6 }, () => {
      const d = object(bench, teardropGeo, dropMat);
      d.renderOrder = 4;
      return d;
    });

    const rippleMat = new T.MeshBasicMaterial({
      color: new T.Color(color).lerp(new T.Color(0xffffff), 0.45),
      transparent: true,
      opacity: 0.0,
      side: T.DoubleSide,
      depthWrite: false
    });
    const ripple = object(vessel, rippleGeo, rippleMat);
    ripple.renderOrder = 4;

    const pipette = new T.Group();
    bench.add(pipette);
    const axis = curve.getTangentAt(0).negate().normalize();
    pipette.position.copy(inlets[i]);
    pipette.quaternion.setFromUnitVectors(upVec, axis);

    const pipGlassMat = glass.clone();
    pipGlassMat.opacity = 0.36;
    object(pipette, pipetteGlassGeo, pipGlassMat).renderOrder = 4;

    const reservoir = object(pipette, new T.CylinderGeometry(0.056, 0.022, 0.46, 24), dropMat);
    reservoir.position.y = 0.40;

    const sleeve = object(pipette, new T.CylinderGeometry(0.098, 0.096, 0.12, 32), metal);
    sleeve.position.y = 0.78;
    const bulb = object(
      pipette,
      new T.SphereGeometry(0.105, 22, 16),
      new T.MeshStandardMaterial({ color: 0x16131a, roughness: 0.76, metalness: 0.04 })
    );
    bulb.scale.set(1.0, 1.68, 1.0);
    bulb.position.y = 0.94;

    return { curve, thread, drops, ripple, rippleMat, pipette, targetX };
  });

  // 4. Gravity-Tapered Translucent Pouring Stream
  const jetMat = new T.MeshPhysicalMaterial({
    color: 0x5c14a6,
    roughness: 0.025,
    metalness: 0.02,
    clearcoat: 1.0,
    clearcoatRoughness: 0.02,
    transparent: true,
    opacity: 0.86,
    envMapIntensity: 2.35
  });
  const jet = object(bench, new T.BufferGeometry(), jetMat);
  jet.renderOrder = 4;

  function buildTaperedStreamGeometry(curve, progressDraw, timePhase, radialSegs = 12, tubularSegs = 32) {
    const activeSegs = Math.max(2, Math.floor(tubularSegs * progressDraw));
    const positions = [];
    const indices = [];
    const frames = curve.computeFrenetFrames(tubularSegs, false);

    for (let i = 0; i <= activeSegs; i++) {
      const t = i / tubularSegs;
      const center = curve.getPointAt(t);
      const N = frames.normals[i];
      const B = frames.binormals[i];
      const baseR = mix(0.036, 0.015, Math.pow(t, 0.65));
      const shimmer = 1.0 + 0.08 * Math.sin(t * 22.0 - timePhase * 14.0);
      const r = baseR * shimmer;

      for (let j = 0; j <= radialSegs; j++) {
        const angle = (j / radialSegs) * Math.PI * 2;
        const cos = Math.cos(angle), sin = Math.sin(angle);
        positions.push(
          center.x + r * (cos * N.x + sin * B.x),
          center.y + r * (cos * N.y + sin * B.y),
          center.z + r * (cos * N.z + sin * B.z)
        );
      }
    }

    const ringStride = radialSegs + 1;
    for (let i = 0; i < activeSegs; i++) {
      for (let j = 0; j < radialSegs; j++) {
        const a = i * ringStride + j;
        const b = a + ringStride;
        const c = b + 1;
        const d = a + 1;
        indices.push(a, b, d, b, c, d);
      }
    }

    const geo = new T.BufferGeometry();
    geo.setAttribute('position', new T.Float32BufferAttribute(positions, 3));
    geo.setIndex(indices);
    geo.computeVertexNormals();
    return geo;
  }

  const bottleRippleMat = new T.MeshBasicMaterial({
    color: 0xc27aff,
    transparent: true,
    opacity: 0.0,
    side: T.DoubleSide,
    depthWrite: false
  });
  const bottleRipple = object(product, rippleGeo, bottleRippleMat);
  bottleRipple.renderOrder = 3;

  const lipPoint = vec(1.09, height, 0), neckPoint = vec(0, 2.58, 0);

  // 5. Fine Atomizer Mist Cone (scroll-driven + interactive on-demand burst)
  const sprayGroup = new T.Group();
  product.add(sprayGroup);
  let seed = 514;
  function random() { seed = (seed * 1664525 + 1013904223) >>> 0; return seed / 4294967296; }
  const count = 2100, positions = new Float32Array(count * 3), sizes = new Float32Array(count);
  for (let i = 0; i < count; i++) {
    const d = 0.012 + random() * 0.988, a = random() * Math.PI * 2, r = Math.sqrt(random()) * 0.41 * d;
    positions.set([r * Math.cos(a), r * Math.sin(a) + 0.12 * d * d, 2.85 * d], i * 3);
    sizes[i] = 0.7 + random() * 3.0;
  }
  const dots = new T.BufferGeometry();
  dots.setAttribute('position', new T.BufferAttribute(positions, 3));
  dots.setAttribute('dropletSize', new T.BufferAttribute(sizes, 1));
  const mistMat = new T.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    blending: T.AdditiveBlending,
    uniforms: { reach: { value: 0 }, density: { value: 1 }, pixelRatio: { value: Math.min(devicePixelRatio, 1.8) } },
    vertexShader: `attribute float dropletSize;uniform float reach,pixelRatio;varying float fade;
    void main(){float d=position.z/2.85;fade=smoothstep(0.,.055,reach-d)*(1.-d*.72);
    gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);gl_PointSize=dropletSize*pixelRatio;}`,
    fragmentShader: `uniform float density;varying float fade;void main(){float r=length(gl_PointCoord-.5)*2.;
    gl_FragColor=vec4(.98,.84,1.,pow(max(0.,1.-r*r),2.)*fade*density);}`
  });
  sprayGroup.add(new T.Points(dots, mistMat));
  const hazeMat = mistMat.clone();
  hazeMat.vertexShader = hazeMat.vertexShader.replace('dropletSize*pixelRatio', 'dropletSize*pixelRatio*6.2');
  hazeMat.uniforms.density.value = 0.032;
  const haze = new T.Points(dots, hazeMat);
  sprayGroup.add(haze);

  // Interactive burst state (triggered by "Press to spray" button in Chapter 10)
  let burstTime = -1;
  function triggerSpray() { burstTime = 0; }

  // 6. Crystal Empty-Bottle Inspection Material
  const scratchA = new T.Vector3(), scratchB = new T.Vector3();
  const emptyShell = new T.MeshPhysicalMaterial({
    color: 0x3b1260,
    transparent: true,
    opacity: 0.34,
    roughness: 0.035,
    metalness: 0.02,
    clearcoat: 1.0,
    clearcoatRoughness: 0.02,
    envMapIntensity: 2.35,
    depthWrite: false,
    side: T.FrontSide
  });
  const shellMat = parts.shell.material;
  const darkLiquid = parts.inner.material.color.clone();
  const pourViolet = new T.Color(0x3f0a72);

  function update(p, liveTime = 0, dt = 0.016, manualCapClosed = false) {
    const intro = ramp(p, 3.15, 3.84), leave = ramp(p, 6.35, 6.83);
    const filling = ramp(p, 5.62, 6.38), tilting = ramp(p, 5.16, 5.81);
    bench.visible = p > 3.15 && p < 6.84;
    vessel.visible = bench.visible;

    const closeup = ramp(p, 4.2, 4.95) * (1 - ramp(p, 5.12, 5.65));
    const vesselScale = intro * (1 - leave) * mix(1.03, 0.64, tilting) * (1 + 0.47 * closeup);
    vessel.scale.setScalar(vesselScale);
    vessel.rotation.set((0.13 + 0.61 * closeup) * (1 - tilting), 0, -1.04 * tilting + 0.2 * leave);
    vessel.position.set(-1.15 * tilting, mix(0.65, 2.86, tilting) + leave * 0.55 + 0.13 * closeup, 0);

    // Combine scroll phase with subtle live ambient time so swirls and drops stay alive
    const animTime = (p - 3.25) + liveTime * 0.35;
    uniforms.time.value = animTime;
    uniforms.level.value = mix(0.22, 1.02, ramp(p, 3.52, 4.65)) * (1 - filling);
    uniforms.tilt.value = Math.min(0.95, Math.tan(1.04 * tilting) * 0.72) * (1 - filling);
    uniforms.merged.value = ramp(p, 4.73, 5.38);
    liquid.visible = filling < 0.995;

    bubbles.visible = bench.visible && uniforms.level.value > 0.12;
    if (bubbles.visible) {
      for (let i = 0; i < bubbles.count; i++) {
        const r = 0.14 + 0.56 * ((i * 17) % 31) / 31, phase = i * 2.4 + animTime * 1.4;
        const x = Math.cos(phase) * r, z = Math.sin(phase) * r;
        const surface = 0.165 + Math.min(1.20, Math.max(0.015, uniforms.level.value + uniforms.tilt.value * x));
        bead.position.set(x, surface - 0.012 - 0.045 * ((i * 7) % 11) / 11, z);
        bead.scale.setScalar(0.007 + 0.009 * ((i * 13) % 17) / 17);
        bead.updateMatrix();
        bubbles.setMatrixAt(i, bead.matrix);
      }
      bubbles.instanceMatrix.needsUpdate = true;
    }

    const inFlow = ramp(p, 3.6, 3.97) * (1 - ramp(p, 4.23, 4.72));
    const liquidSurfaceY = 0.165 + uniforms.level.value;
    streams.forEach(({ curve, thread, drops, ripple, rippleMat, pipette, targetX }, i) => {
      pipette.visible = inFlow > 0.005;
      pipette.scale.setScalar(inFlow);
      const flow = Math.max(0, inFlow - i * 0.034);
      thread.visible = flow > 0.08;
      thread.geometry.setDrawRange(0, Math.floor(flow * 56) * 48);

      drops.forEach((drop, k) => {
        drop.visible = inFlow > 0.025;
        if (!drop.visible) return;
        const rawT = ((p - 3.5) * 1.65 + liveTime * 0.55 + k / drops.length + i * 0.17) % 1;
        const t = Math.pow(rawT, 1.55);
        drop.position.copy(curve.getPointAt(t));
        curve.getTangentAt(t, tanScratch).negate().normalize();
        drop.quaternion.setFromUnitVectors(upVec, tanScratch);
        const stretch = mix(0.85, 1.38, t) * inFlow;
        const widthScale = mix(1.05, 0.78, t) * inFlow;
        drop.scale.set(widthScale, stretch, widthScale);
      });

      const showRipple = inFlow > 0.08 && vessel.visible;
      ripple.visible = showRipple;
      if (showRipple) {
        const rPhase = ((p - 3.5) * 3.3 + liveTime * 1.1 + i * 0.33) % 1;
        ripple.position.set(targetX, liquidSurfaceY + 0.01, 0.15);
        const s = 0.6 + rPhase * 4.8;
        ripple.scale.set(s, 1, s);
        rippleMat.opacity = (1 - rPhase) * 0.42 * inFlow;
      }
    });

    // Bottle choreography across all 10 chapters
    const arrival = ramp(p, 5.10, 5.62);
    const assembly = ramp(p, 6.38, 6.95);
    const finale = ramp(p, 7.10, 7.83);
    const sillageHero = ramp(p, 8.20, 8.95);
    const scale = (1 - intro) + arrival * mix(0.64, 1, assembly) - 0.18 * finale + 0.14 * sillageHero;
    pivot.visible = scale > 0.002;
    pivot.scale.setScalar(Math.max(0.001, scale));
    pivot.position.set(0.42 * finale * (1 - 0.55 * sillageHero), 1.8 - intro * 2.4 + arrival * 1.43 + assembly * 0.97, 0);

    const inspection = p >= 5.12 && p < 6.56;
    parts.label.visible = !inspection;
    parts.shell.material = inspection ? emptyShell : shellMat;
    parts.inner.scale.y = inspection ? Math.max(0.001, filling) : 1;
    parts.inner.position.y = inspection ? 0.30 * (1 - parts.inner.scale.y) : 0;
    parts.inner.material.color.copy(darkLiquid).lerp(pourViolet, inspection ? 0.85 : 0);
    parts.pump.forEach(piece => piece.visible = !inspection || p > 6.57);

    // Cap stays hidden during Chapter 9 spray, or reappears if user toggles cap closed in Chapter 10
    const capVisibleByScroll = (!inspection || p > 6.72) && p < 7.78;
    const capVisibleInSillage = p >= 8.3 && manualCapClosed;
    parts.cap.forEach(piece => piece.visible = capVisibleByScroll || capVisibleInSillage);

    // Advance interactive spray burst if triggered
    let burstPress = 0;
    let burstReach = 0;
    let burstDensity = 0;
    if (burstTime >= 0) {
      burstTime += dt;
      if (burstTime > 1.75) {
        burstTime = -1;
      } else {
        const down = ramp(burstTime, 0.0, 0.14) * (1 - ramp(burstTime, 0.24, 0.52));
        burstPress = 0.095 * down;
        burstReach = ramp(burstTime, 0.06, 0.72) * 1.18;
        burstDensity = 0.88 * (1 - ramp(burstTime, 0.65, 1.72));
      }
    }

    const scrollPress = 0.085 * ramp(p, 7.54, 7.88) * (1 - ramp(p, 8.15, 8.55));
    const press = Math.max(scrollPress, burstPress);
    parts.head.position.y = 2.86 - press;
    parts.nozzle.position.y = 2.88 - press;

    // Gravity-tapered pouring stream
    const pouring = ramp(p, 5.52, 5.76) * (1 - ramp(p, 6.29, 6.45));
    jet.visible = pouring > 0.003;
    if (jet.visible) {
      vessel.localToWorld(scratchA.copy(lipPoint));
      product.localToWorld(scratchB.copy(neckPoint));
      const mid = scratchA.clone().lerp(scratchB, 0.38);
      mid.x += 0.09;
      const curve = new T.QuadraticBezierCurve3(scratchA.clone(), mid, scratchB.clone());
      jet.geometry.dispose();
      const drawProgress = Math.min(1, ramp(p, 5.52, 5.68));
      jet.geometry = buildTaperedStreamGeometry(curve, drawProgress, p + liveTime * 0.45);
    }

    bottleRipple.visible = inspection && pouring > 0.05 && filling > 0.05;
    if (bottleRipple.visible) {
      const rp = (p * 5.2 + liveTime * 1.4) % 1;
      bottleRipple.position.set(0, 0.30 + 1.96 * filling + 0.015, 0);
      const rs = 0.6 + rp * 5.2;
      bottleRipple.scale.set(rs, 1, rs * 0.72);
      bottleRippleMat.opacity = (1 - rp) * 0.45 * pouring;
    }

    // Mist cone: scroll-driven in Chapter 9, plus interactive on-demand burst in Chapter 10
    const scrollSprayFade = ramp(p, 7.62, 8.0) * (1 - ramp(p, 8.22, 8.68));
    const activeReach = Math.max(scrollSprayFade * 1.08, burstReach);
    const activeDensity = Math.max(scrollSprayFade * 0.72, burstDensity);
    sprayGroup.visible = activeDensity > 0.01;
    sprayGroup.position.set(0, 2.88 - press, 0.275);
    mistMat.uniforms.reach.value = activeReach;
    mistMat.uniforms.density.value = activeDensity;
    hazeMat.uniforms.reach.value = activeReach;
    hazeMat.uniforms.density.value = activeDensity * 0.045;
  }

  return { update, triggerSpray };
}
