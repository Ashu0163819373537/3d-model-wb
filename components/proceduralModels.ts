import * as THREE from "three";

export type ProceduralModelId =
  | "360 Bio Pod"
  | "The Wild Robot"
  | "Bio Jellyfish"
  | "Courage";

function makeMaterial(
  color: string,
  metalness = 0.65,
  roughness = 0.25,
  extra?: THREE.MeshPhysicalMaterialParameters
) {
  return new THREE.MeshPhysicalMaterial({
    color: new THREE.Color(color),
    metalness,
    roughness,
    clearcoat: 0.4,
    clearcoatRoughness: 0.2,
    ...extra,
  });
}

function buildBioPod(): THREE.Group {
  const group = new THREE.Group();

  const shellMat = makeMaterial("#cbd5e1", 0.75, 0.2);
  const darkMat = makeMaterial("#1e293b", 0.8, 0.35);
  const glowMat = new THREE.MeshStandardMaterial({
    color: "#38bdf8",
    emissive: "#0ea5e9",
    emissiveIntensity: 1.4,
    roughness: 0.15,
    metalness: 0.2,
  });

  // Main pod capsule
  const body = new THREE.Mesh(new THREE.CapsuleGeometry(0.62, 0.65, 16, 32), shellMat);
  group.add(body);

  // Equatorial orbital ring
  const ring = new THREE.Mesh(new THREE.TorusGeometry(0.95, 0.055, 20, 64), darkMat);
  ring.rotation.x = Math.PI / 2.3;
  group.add(ring);

  // Inner glowing core ring
  const coreRing = new THREE.Mesh(new THREE.TorusGeometry(0.64, 0.03, 16, 48), glowMat);
  coreRing.rotation.x = Math.PI / 2;
  group.add(coreRing);

  // Top sensor dome
  const dome = new THREE.Mesh(
    new THREE.SphereGeometry(0.32, 24, 16, 0, Math.PI * 2, 0, Math.PI / 2),
    darkMat
  );
  dome.position.y = 0.78;
  group.add(dome);

  // 4 radial thrusters / fins
  for (let i = 0; i < 4; i++) {
    const angle = (i * Math.PI) / 2 + Math.PI / 4;
    const fin = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.45, 0.28), darkMat);
    fin.position.set(Math.cos(angle) * 0.68, -0.15, Math.sin(angle) * 0.68);
    fin.rotation.y = -angle;
    group.add(fin);
  }

  return group;
}

function buildWildRobot(): THREE.Group {
  const group = new THREE.Group();

  const armorMat = makeMaterial("#94a3b8", 0.7, 0.28);
  const jointMat = makeMaterial("#1e293b", 0.85, 0.4);
  const eyeMat = new THREE.MeshStandardMaterial({
    color: "#38bdf8",
    emissive: "#0284c7",
    emissiveIntensity: 1.6,
    roughness: 0.1,
  });

  // Head dome
  const head = new THREE.Mesh(new THREE.SphereGeometry(0.46, 32, 24), armorMat);
  head.position.y = 0.62;
  group.add(head);

  // Visor plate
  const visor = new THREE.Mesh(new THREE.BoxGeometry(0.68, 0.2, 0.22), jointMat);
  visor.position.set(0, 0.64, 0.36);
  group.add(visor);

  // Glowing eyes
  const leftEye = new THREE.Mesh(new THREE.SphereGeometry(0.07, 16, 16), eyeMat);
  leftEye.position.set(-0.16, 0.64, 0.46);
  const rightEye = new THREE.Mesh(new THREE.SphereGeometry(0.07, 16, 16), eyeMat);
  rightEye.position.set(0.16, 0.64, 0.46);
  group.add(leftEye, rightEye);

  // Antenna
  const antenna = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.03, 0.35, 12), jointMat);
  antenna.position.set(0.24, 1.12, -0.05);
  antenna.rotation.z = -0.2;
  group.add(antenna);

  // Torso
  const torso = new THREE.Mesh(new THREE.CylinderGeometry(0.52, 0.38, 0.85, 24), armorMat);
  torso.position.y = -0.15;
  group.add(torso);

  // Chest core
  const core = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.16, 0.08, 24), eyeMat);
  core.rotation.x = Math.PI / 2;
  core.position.set(0, -0.05, 0.45);
  group.add(core);

  // Shoulders & arms
  [-1, 1].forEach((side) => {
    const shoulder = new THREE.Mesh(new THREE.SphereGeometry(0.22, 20, 16), jointMat);
    shoulder.position.set(side * 0.66, 0.12, 0);
    const arm = new THREE.Mesh(new THREE.CapsuleGeometry(0.12, 0.48, 12, 16), armorMat);
    arm.position.set(side * 0.72, -0.28, 0.06);
    arm.rotation.z = side * 0.14;
    group.add(shoulder, arm);
  });

  return group;
}

function buildJellyfish(): THREE.Group {
  const group = new THREE.Group();

  const bellMat = makeMaterial("#7dd3fc", 0.12, 0.1, {
    transparent: true,
    opacity: 0.78,
    clearcoat: 1.0,
    clearcoatRoughness: 0.08,
    side: THREE.DoubleSide,
  });
  const innerCoreMat = new THREE.MeshStandardMaterial({
    color: "#f0abfc",
    emissive: "#e879f9",
    emissiveIntensity: 1.15,
    roughness: 0.2,
    metalness: 0.05,
  });
  const rimMat = makeMaterial("#bae6fd", 0.15, 0.18, {
    transparent: true,
    opacity: 0.9,
  });
  const tentacleMat = makeMaterial("#a5f3fc", 0.15, 0.22, {
    transparent: true,
    opacity: 0.88,
  });
  const ribbonMat = makeMaterial("#f9a8d4", 0.15, 0.25, {
    transparent: true,
    opacity: 0.9,
  });
  const eyeMat = new THREE.MeshStandardMaterial({
    color: "#0f172a",
    roughness: 0.08,
    metalness: 0.1,
  });
  const sparkleMat = new THREE.MeshBasicMaterial({ color: "#ffffff" });
  const blushMat = new THREE.MeshStandardMaterial({
    color: "#fb7185",
    emissive: "#f43f5e",
    emissiveIntensity: 0.45,
    roughness: 0.4,
  });

  // Cute rounded bell group (squishes gently while swimming)
  const bellGroup = new THREE.Group();
  bellGroup.position.y = 0.26;

  // Plump translucent dome
  const bell = new THREE.Mesh(
    new THREE.SphereGeometry(0.68, 40, 28, 0, Math.PI * 2, 0, Math.PI * 0.56),
    bellMat
  );
  bell.scale.set(1.06, 0.82, 1.06);
  bellGroup.add(bell);

  // Soft underside membrane
  const underside = new THREE.Mesh(new THREE.CircleGeometry(0.69, 36), rimMat);
  underside.rotation.x = Math.PI / 2;
  underside.position.y = -0.09;
  bellGroup.add(underside);

  // Cute scalloped frill pearls around the bell rim
  const frillCount = 16;
  for (let i = 0; i < frillCount; i++) {
    const a = (i / frillCount) * Math.PI * 2;
    const pearl = new THREE.Mesh(new THREE.SphereGeometry(0.085, 16, 12), rimMat);
    pearl.scale.set(1.1, 0.75, 1.1);
    pearl.position.set(Math.cos(a) * 0.67, -0.1, Math.sin(a) * 0.67);
    bellGroup.add(pearl);
  }

  // Glowing inner heart/orb core visible through the bell
  const core = new THREE.Mesh(new THREE.SphereGeometry(0.24, 24, 20), innerCoreMat);
  core.scale.set(1.05, 0.82, 1.05);
  core.position.y = 0.18;
  bellGroup.add(core);

  // Cute kawaii face on the front (+Z) of the bell
  const faceGroup = new THREE.Group();
  faceGroup.position.set(0, 0.13, 0.63);

  [-1, 1].forEach((side) => {
    const eye = new THREE.Mesh(new THREE.SphereGeometry(0.068, 20, 16), eyeMat);
    eye.scale.set(1, 1.15, 0.65);
    eye.position.set(side * 0.19, 0.03, 0);

    // Big + small eye catchlights
    const catchBig = new THREE.Mesh(new THREE.SphereGeometry(0.022, 12, 12), sparkleMat);
    catchBig.position.set(side * 0.19 + 0.02, 0.055, 0.038);

    const catchSmall = new THREE.Mesh(new THREE.SphereGeometry(0.011, 10, 10), sparkleMat);
    catchSmall.position.set(side * 0.19 - 0.02, 0.012, 0.04);

    // Rosy cheek blush
    const cheek = new THREE.Mesh(new THREE.SphereGeometry(0.058, 16, 12), blushMat);
    cheek.scale.set(1.35, 0.7, 0.45);
    cheek.position.set(side * 0.29, -0.055, -0.03);

    faceGroup.add(eye, catchBig, catchSmall, cheek);
  });

  // Tiny happy smile
  const smile = new THREE.Mesh(
    new THREE.TorusGeometry(0.06, 0.014, 12, 24, Math.PI),
    eyeMat
  );
  smile.rotation.z = Math.PI;
  smile.position.set(0, -0.025, 0.02);
  faceGroup.add(smile);

  bellGroup.add(faceGroup);
  group.add(bellGroup);

  // Articulated tentacles pivoted at the underside of the bell
  const tentacles: THREE.Group[] = [];

  // 4 curly pastel pink inner ribbon arms
  for (let i = 0; i < 4; i++) {
    const angle = (i * Math.PI) / 2 + Math.PI / 4;
    const pivot = new THREE.Group();
    pivot.position.set(Math.cos(angle) * 0.2, 0.14, Math.sin(angle) * 0.2);

    const pts: THREE.Vector3[] = [];
    for (let s = 0; s <= 12; s++) {
      const t = s / 12;
      const spiral = t * Math.PI * 2.4;
      const r = 0.05 + t * 0.06;
      pts.push(
        new THREE.Vector3(
          Math.cos(spiral + angle) * r,
          -t * 0.92,
          Math.sin(spiral + angle) * r
        )
      );
    }
    const curve = new THREE.CatmullRomCurve3(pts);
    const arm = new THREE.Mesh(new THREE.TubeGeometry(curve, 28, 0.036, 12, false), ribbonMat);
    const tip = new THREE.Mesh(new THREE.SphereGeometry(0.048, 14, 12), innerCoreMat);
    tip.position.copy(pts[pts.length - 1]);

    pivot.add(arm, tip);
    pivot.userData.baseAngle = angle;
    pivot.userData.phase = i * 1.4;
    pivot.userData.isInner = true;
    group.add(pivot);
    tentacles.push(pivot);
  }

  // 10 outer trailing cyan tentacles with glowing bead tips
  for (let i = 0; i < 10; i++) {
    const angle = (i / 10) * Math.PI * 2;
    const pivot = new THREE.Group();
    pivot.position.set(Math.cos(angle) * 0.52, 0.15, Math.sin(angle) * 0.52);

    const length = 0.95 + (i % 3) * 0.14;
    const pts: THREE.Vector3[] = [];
    for (let s = 0; s <= 12; s++) {
      const t = s / 12;
      const wave = Math.sin(t * Math.PI * 2.2) * 0.07;
      pts.push(
        new THREE.Vector3(
          Math.cos(angle) * wave,
          -t * length,
          Math.sin(angle) * wave
        )
      );
    }
    const curve = new THREE.CatmullRomCurve3(pts);
    const tentacle = new THREE.Mesh(
      new THREE.TubeGeometry(curve, 24, 0.02, 10, false),
      tentacleMat
    );
    const bead = new THREE.Mesh(new THREE.SphereGeometry(0.032, 12, 10), innerCoreMat);
    bead.position.copy(pts[pts.length - 1]);

    pivot.add(tentacle, bead);
    pivot.userData.baseAngle = angle;
    pivot.userData.phase = i * 0.65;
    pivot.userData.isInner = false;
    group.add(pivot);
    tentacles.push(pivot);
  }

  group.userData.bellGroup = bellGroup;
  group.userData.tentacles = tentacles;
  return group;
}

function buildCourage(): THREE.Group {
  const group = new THREE.Group();

  const pinkMat = makeMaterial("#f58ab4", 0.02, 0.62, { clearcoat: 0.05 });
  const noseMat = makeMaterial("#202026", 0.06, 0.42, { clearcoat: 0.15 });
  const blackMat = makeMaterial("#1c1c21", 0.04, 0.5, { clearcoat: 0.08 });
  const whiteMat = makeMaterial("#ffffff", 0.02, 0.18, { clearcoat: 0.35 });
  const mouthDarkMat = new THREE.MeshStandardMaterial({
    color: "#4a0404",
    roughness: 0.75,
    metalness: 0.0,
  });
  const tongueMat = makeMaterial("#dc2626", 0.03, 0.45, { clearcoat: 0.1 });
  const toothMat = makeMaterial("#f6e58d", 0.02, 0.38, { clearcoat: 0.15 });

  // Seamless bean/pear-shaped body + head via LatheGeometry
  const bodyPoints: THREE.Vector2[] = [];
  const profile: [number, number][] = [
    [0.0, -0.78],
    [0.24, -0.74],
    [0.44, -0.6],
    [0.5, -0.38],
    [0.45, -0.14],
    [0.4, 0.1],
    [0.4, 0.34],
    [0.37, 0.56],
    [0.24, 0.72],
    [0.0, 0.77],
  ];
  const profileCurve = new THREE.SplineCurve(
    profile.map(([r, y]) => new THREE.Vector2(r, y))
  );
  bodyPoints.push(...profileCurve.getPoints(36));
  const bodyGeo = new THREE.LatheGeometry(bodyPoints, 40);
  const body = new THREE.Mesh(bodyGeo, pinkMat);
  body.scale.set(1.0, 1.0, 0.94);
  group.add(body);

  // Classic black oval spot on the side/back
  const spot = new THREE.Mesh(new THREE.SphereGeometry(0.15, 22, 16), blackMat);
  spot.scale.set(0.28, 1.25, 0.88);
  spot.position.set(0.45, -0.34, -0.12);
  spot.rotation.z = -0.12;
  group.add(spot);

  // Plump forward-protruding snout (lifted slightly so the big cartoon smile shows clearly underneath)
  const snoutBase = new THREE.Mesh(new THREE.SphereGeometry(0.27, 32, 24), pinkMat);
  snoutBase.scale.set(1.1, 0.54, 1.36);
  snoutBase.position.set(0, 0.22, 0.42);
  group.add(snoutBase);

  // Puffy cheek pads / upper-lip smile ridge sweeping upward into a big cartoon grin
  [-1, 1].forEach((side) => {
    const cheekLift = side === 1 ? 0.045 : 0.015;
    const cheek = new THREE.Mesh(new THREE.SphereGeometry(0.18, 24, 18), pinkMat);
    cheek.scale.set(1.12, 0.72, 1.05);
    cheek.position.set(side * 0.22, 0.19 + cheekLift * 0.4, 0.48);
    group.add(cheek);

    const ridgePts = [
      new THREE.Vector3(side * 0.14, 0.16, 0.6),
      new THREE.Vector3(side * 0.3, 0.18 + cheekLift * 0.5, 0.47),
      new THREE.Vector3(side * 0.4, 0.24 + cheekLift, 0.25),
    ];
    const ridgeCurve = new THREE.CatmullRomCurve3(ridgePts);
    const ridge = new THREE.Mesh(
      new THREE.TubeGeometry(ridgeCurve, 18, 0.062, 14, false),
      pinkMat
    );
    group.add(ridge);

    // Smiling cheek dimple / corner crease
    const dimple = new THREE.Mesh(new THREE.SphereGeometry(0.065, 16, 12), pinkMat);
    dimple.scale.set(0.9, 1.15, 0.85);
    dimple.position.set(side * 0.4, 0.24 + cheekLift, 0.24);
    group.add(dimple);
  });

  // Big rounded-triangular black nose (matching Courage's iconic nose)
  const noseShape = new THREE.Shape();
  noseShape.moveTo(-0.16, 0.06);
  noseShape.quadraticCurveTo(0, 0.12, 0.16, 0.06);
  noseShape.quadraticCurveTo(0.19, 0.0, 0.05, -0.09);
  noseShape.quadraticCurveTo(0, -0.12, -0.05, -0.09);
  noseShape.quadraticCurveTo(-0.19, 0.0, -0.16, 0.06);
  const noseGeo = new THREE.ExtrudeGeometry(noseShape, {
    depth: 0.09,
    bevelEnabled: true,
    bevelThickness: 0.045,
    bevelSize: 0.035,
    bevelSegments: 6,
  });
  noseGeo.center();
  const nose = new THREE.Mesh(noseGeo, noseMat);
  nose.position.set(0, 0.27, 0.78);
  nose.rotation.x = 0.22;
  group.add(nose);

  // Whiskers & 3-dot freckles on both sides of the snout
  [-1, 1].forEach((side) => {
    for (let w = 0; w < 2; w++) {
      const wCurve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(side * 0.26, 0.17 - w * 0.02, 0.6),
        new THREE.Vector3(side * 0.35, 0.15 - w * 0.04, 0.61),
        new THREE.Vector3(side * 0.43, 0.11 - w * 0.055, 0.59),
      ]);
      const whisker = new THREE.Mesh(
        new THREE.TubeGeometry(wCurve, 8, 0.0055, 6, false),
        blackMat
      );
      group.add(whisker);
    }
    const dotOffsets: [number, number][] = [
      [0.17, 0.22],
      [0.215, 0.205],
      [0.185, 0.175],
    ];
    dotOffsets.forEach(([dx, dy]) => {
      const dot = new THREE.Mesh(new THREE.SphereGeometry(0.012, 10, 10), blackMat);
      dot.position.set(side * dx, dy, 0.68);
      group.add(dot);
    });
  });

  // Big cartoon open smile in front of the torso (dark mouth, sweeping lower lip, red tongue, curved yellow teeth)
  const mouthCavity = new THREE.Mesh(new THREE.SphereGeometry(0.27, 28, 20), mouthDarkMat);
  mouthCavity.scale.set(1.32, 0.78, 0.55);
  mouthCavity.position.set(0.02, 0.03, 0.4);
  mouthCavity.rotation.z = 0.06;
  group.add(mouthCavity);

  const lowerLipCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(-0.37, 0.21, 0.27),
    new THREE.Vector3(-0.24, -0.04, 0.47),
    new THREE.Vector3(0.0, -0.12, 0.54),
    new THREE.Vector3(0.26, -0.02, 0.47),
    new THREE.Vector3(0.39, 0.25, 0.27),
  ]);
  const lowerLip = new THREE.Mesh(
    new THREE.TubeGeometry(lowerLipCurve, 32, 0.058, 14, false),
    pinkMat
  );
  group.add(lowerLip);

  const tongue = new THREE.Mesh(new THREE.SphereGeometry(0.135, 20, 16), tongueMat);
  tongue.scale.set(1.3, 0.45, 0.92);
  tongue.position.set(0.02, -0.055, 0.48);
  tongue.rotation.z = 0.06;
  group.add(tongue);

  // 5 big rounded creamy-yellow upper teeth curving upward along the cartoon grin
  [-2, -1, 0, 1, 2].forEach((t) => {
    const tooth = new THREE.Mesh(new THREE.CapsuleGeometry(0.042, 0.045, 8, 12), toothMat);
    const angle = t * 0.27;
    const smileLift = (t * t) * 0.018 + (t > 0 ? t * 0.014 : 0);
    tooth.position.set(
      Math.sin(angle) * 0.28,
      0.08 + smileLift,
      0.47 + Math.cos(angle) * 0.09
    );
    tooth.rotation.y = angle;
    tooth.rotation.x = 0.14;
    tooth.scale.set(1.05, 1.15, 0.7);
    group.add(tooth);
  });

  // Large close-set tall oval eyes, pupils, catchlights & worried (/ \) eyebrows
  [-1, 1].forEach((side) => {
    const eye = new THREE.Mesh(new THREE.SphereGeometry(0.165, 28, 22), whiteMat);
    eye.scale.set(0.82, 1.38, 0.56);
    eye.position.set(side * 0.135, 0.5, 0.34);
    eye.rotation.z = -side * 0.06;
    group.add(eye);

    const pupil = new THREE.Mesh(new THREE.SphereGeometry(0.044, 16, 14), blackMat);
    pupil.scale.set(0.76, 1.32, 0.55);
    pupil.position.set(side * 0.12, 0.49, 0.435);
    group.add(pupil);

    const catchlight = new THREE.Mesh(new THREE.SphereGeometry(0.014, 10, 10), whiteMat);
    catchlight.position.set(side * 0.12 + 0.012, 0.525, 0.462);
    group.add(catchlight);

    // Worried curved black eyebrow tilted up toward center (/ \)
    const browCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(side * 0.05, 0.74, 0.32),
      new THREE.Vector3(side * 0.15, 0.705, 0.34),
      new THREE.Vector3(side * 0.25, 0.64, 0.31),
    ]);
    const brow = new THREE.Mesh(
      new THREE.TubeGeometry(browCurve, 14, 0.022, 10, false),
      blackMat
    );
    group.add(brow);
  });

  // Floppy paddle-shaped black ears (thin stem, wider flattened rounded tip)
  [-1, 1].forEach((side) => {
    const earGroup = new THREE.Group();
    earGroup.position.set(side * 0.16, 0.73, 0.02);

    const stemCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(0, 0, 0),
      new THREE.Vector3(side * 0.05, 0.16, 0),
      new THREE.Vector3(side * 0.18, 0.22, 0.02),
    ]);
    const stem = new THREE.Mesh(
      new THREE.TubeGeometry(stemCurve, 14, 0.036, 12, false),
      blackMat
    );
    earGroup.add(stem);

    const paddle = new THREE.Mesh(new THREE.SphereGeometry(0.145, 22, 18), blackMat);
    paddle.scale.set(1.55, 0.65, 0.48);
    paddle.position.set(side * 0.31, 0.21, 0.03);
    paddle.rotation.z = side * -0.22;
    earGroup.add(paddle);

    group.add(earGroup);
  });

  // Thin curved pink arms with 3-fingered clover paws
  [-1, 1].forEach((side) => {
    const armCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(side * 0.43, -0.18, 0.02),
      new THREE.Vector3(side * 0.58, -0.24, 0.03),
      new THREE.Vector3(side * 0.68, -0.34, 0.04),
    ]);
    const arm = new THREE.Mesh(
      new THREE.TubeGeometry(armCurve, 14, 0.026, 10, false),
      pinkMat
    );
    group.add(arm);

    for (let f = -1; f <= 1; f++) {
      const finger = new THREE.Mesh(new THREE.SphereGeometry(0.034, 12, 10), pinkMat);
      finger.position.set(
        side * (0.71 - Math.abs(f) * 0.01),
        -0.36 + f * 0.038,
        0.04 + Math.abs(f) * 0.012
      );
      group.add(finger);
    }
  });

  // Thin pink legs with 3-toed splayed feet
  [-1, 1].forEach((side) => {
    const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.028, 0.026, 0.26, 12), pinkMat);
    leg.position.set(side * 0.2, -0.88, 0.04);
    group.add(leg);

    [-1, 0, 1].forEach((t) => {
      const toe = new THREE.Mesh(new THREE.SphereGeometry(0.04, 12, 10), pinkMat);
      toe.scale.set(0.95, 0.72, 1.35);
      toe.position.set(
        side * 0.2 + t * 0.046,
        -1.01,
        0.07 + (t === 0 ? 0.035 : 0.01)
      );
      group.add(toe);
    });
  });

  // 3-pronged spiky pink tail at the lower back
  [-1, 0, 1].forEach((s) => {
    const spike = new THREE.Mesh(new THREE.ConeGeometry(0.04, 0.15, 12), pinkMat);
    spike.position.set(0, -0.56 + s * 0.055, -0.48);
    spike.rotation.x = -Math.PI / 2 - s * 0.38;
    group.add(spike);
  });

  return group;
}

function buildScaredCourage(): THREE.Group {
  const group = new THREE.Group();

  const pinkMat = makeMaterial("#f58ab4", 0.02, 0.62, { clearcoat: 0.05 });
  const noseMat = makeMaterial("#1e1e24", 0.06, 0.4, { clearcoat: 0.15 });
  const orangeMat = makeMaterial("#f97316", 0.04, 0.45, { clearcoat: 0.1 });
  const blackMat = makeMaterial("#1c1c21", 0.04, 0.5, { clearcoat: 0.08 });
  const whiteMat = makeMaterial("#ffffff", 0.02, 0.18, { clearcoat: 0.35 });
  const gumRedMat = new THREE.MeshStandardMaterial({
    color: "#dc2626",
    roughness: 0.5,
    metalness: 0.0,
  });
  const upperGumMat = new THREE.MeshStandardMaterial({
    color: "#b91c1c",
    roughness: 0.55,
    metalness: 0.0,
  });
  const deepThroatMat = new THREE.MeshStandardMaterial({
    color: "#4c0505",
    roughness: 0.85,
    metalness: 0.0,
  });
  const tongueMat = makeMaterial("#ef4444", 0.03, 0.4, { clearcoat: 0.14 });
  const toothMat = makeMaterial("#f7e58b", 0.02, 0.36, { clearcoat: 0.16 });

  // Helper for 4-lobed clover paw/foot (palm pad + 3 bulbous toes/fingers)
  const addCloverPaw = (
    cx: number,
    cy: number,
    cz: number,
    side: number,
    radius: number,
    tiltZ: number
  ) => {
    const pawGroup = new THREE.Group();
    pawGroup.position.set(cx, cy, cz);
    pawGroup.rotation.z = tiltZ;

    const palm = new THREE.Mesh(new THREE.SphereGeometry(radius * 0.95, 12, 10), pinkMat);
    pawGroup.add(palm);

    const offsets: [number, number, number][] = [
      [side * radius * 1.15, radius * 1.25, 0],
      [side * radius * 1.65, 0, 0.008],
      [side * radius * 1.05, -radius * 1.2, 0],
    ];
    offsets.forEach(([ox, oy, oz]) => {
      const lobe = new THREE.Mesh(new THREE.SphereGeometry(radius, 12, 10), pinkMat);
      lobe.position.set(ox, oy, oz);
      pawGroup.add(lobe);
    });
    group.add(pawGroup);
  };

  // Plump pear/bean body shifted slightly back so the huge screaming mouth recesses cleanly in front
  const bodyPoints: THREE.Vector2[] = [];
  const profile: [number, number][] = [
    [0.0, -0.78],
    [0.25, -0.74],
    [0.44, -0.58],
    [0.47, -0.34],
    [0.41, -0.1],
    [0.37, 0.14],
    [0.39, 0.36],
    [0.35, 0.56],
    [0.22, 0.72],
    [0.0, 0.76],
  ];
  const profileCurve = new THREE.SplineCurve(
    profile.map(([r, y]) => new THREE.Vector2(r, y))
  );
  bodyPoints.push(...profileCurve.getPoints(36));
  const bodyGeo = new THREE.LatheGeometry(bodyPoints, 40);
  const body = new THREE.Mesh(bodyGeo, pinkMat);
  body.scale.set(0.96, 1.0, 0.88);
  body.position.set(0, 0, -0.06);
  body.rotation.x = -0.1;
  group.add(body);

  // Two bold black spots on the side/back
  const spot1 = new THREE.Mesh(new THREE.SphereGeometry(0.145, 20, 16), blackMat);
  spot1.scale.set(0.28, 1.15, 0.95);
  spot1.position.set(0.41, -0.22, -0.18);
  spot1.rotation.z = -0.1;
  group.add(spot1);

  const spot2 = new THREE.Mesh(new THREE.SphereGeometry(0.115, 18, 14), blackMat);
  spot2.scale.set(0.28, 1.05, 0.9);
  spot2.position.set(0.39, -0.46, -0.21);
  group.add(spot2);

  // Long, puffy forward-protruding snout
  const snoutBase = new THREE.Mesh(new THREE.SphereGeometry(0.27, 32, 24), pinkMat);
  snoutBase.scale.set(1.08, 0.52, 1.44);
  snoutBase.position.set(0, 0.3, 0.44);
  group.add(snoutBase);

  [-1, 1].forEach((side) => {
    const cheek = new THREE.Mesh(new THREE.SphereGeometry(0.155, 22, 16), pinkMat);
    cheek.scale.set(1.12, 0.76, 1.05);
    cheek.position.set(side * 0.22, 0.26, 0.56);
    group.add(cheek);
  });

  // Big rounded-triangular black nose with bright orange-amber top patch
  const noseShape = new THREE.Shape();
  noseShape.moveTo(-0.16, 0.06);
  noseShape.quadraticCurveTo(0, 0.12, 0.16, 0.06);
  noseShape.quadraticCurveTo(0.19, 0.0, 0.05, -0.09);
  noseShape.quadraticCurveTo(0, -0.12, -0.05, -0.09);
  noseShape.quadraticCurveTo(-0.19, 0.0, -0.16, 0.06);
  const noseGeo = new THREE.ExtrudeGeometry(noseShape, {
    depth: 0.09,
    bevelEnabled: true,
    bevelThickness: 0.045,
    bevelSize: 0.035,
    bevelSegments: 6,
  });
  noseGeo.center();
  const nose = new THREE.Mesh(noseGeo, noseMat);
  nose.position.set(0, 0.35, 0.82);
  nose.rotation.x = 0.2;
  group.add(nose);

  const noseTop = new THREE.Mesh(new THREE.SphereGeometry(0.118, 20, 14), orangeMat);
  noseTop.scale.set(1.26, 0.3, 0.74);
  noseTop.position.set(0, 0.435, 0.8);
  noseTop.rotation.x = 0.16;
  group.add(noseTop);

  // Whiskers & 3-dot freckles on each cheek pad
  [-1, 1].forEach((side) => {
    for (let w = 0; w < 2; w++) {
      const wCurve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(side * 0.27, 0.25 - w * 0.02, 0.65),
        new THREE.Vector3(side * 0.36, 0.24 - w * 0.035, 0.66),
        new THREE.Vector3(side * 0.45, 0.2 - w * 0.05, 0.64),
      ]);
      const whisker = new THREE.Mesh(
        new THREE.TubeGeometry(wCurve, 8, 0.0055, 6, false),
        blackMat
      );
      group.add(whisker);
    }
    const dotOffsets: [number, number][] = [
      [0.185, 0.29],
      [0.235, 0.275],
      [0.205, 0.245],
    ];
    dotOffsets.forEach(([dx, dy]) => {
      const dot = new THREE.Mesh(new THREE.SphereGeometry(0.012, 10, 10), blackMat);
      dot.position.set(side * dx, dy, 0.725);
      group.add(dot);
    });
  });

  // Giant cavernous screaming mouth: red interior backing, dark-maroon deep throat, upper palate, and thick pink jaw rim
  const mouthBack = new THREE.Mesh(new THREE.SphereGeometry(0.35, 28, 22), gumRedMat);
  mouthBack.scale.set(1.12, 1.34, 0.26);
  mouthBack.position.set(0, -0.15, 0.27);
  group.add(mouthBack);

  const deepThroat = new THREE.Mesh(new THREE.SphereGeometry(0.22, 22, 18), deepThroatMat);
  deepThroat.scale.set(0.95, 1.12, 0.22);
  deepThroat.position.set(0, -0.15, 0.31);
  group.add(deepThroat);

  const upperGum = new THREE.Mesh(new THREE.SphereGeometry(0.24, 22, 16), upperGumMat);
  upperGum.scale.set(1.22, 0.42, 0.55);
  upperGum.position.set(0, 0.14, 0.34);
  group.add(upperGum);

  const jawRimCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(-0.37, 0.22, 0.25),
    new THREE.Vector3(-0.4, -0.22, 0.36),
    new THREE.Vector3(-0.24, -0.53, 0.46),
    new THREE.Vector3(0.0, -0.61, 0.49),
    new THREE.Vector3(0.24, -0.53, 0.46),
    new THREE.Vector3(0.4, -0.22, 0.36),
    new THREE.Vector3(0.37, 0.22, 0.25),
  ]);
  const jawRim = new THREE.Mesh(
    new THREE.TubeGeometry(jawRimCurve, 38, 0.066, 14, false),
    pinkMat
  );
  group.add(jawRim);

  // Curled red tongue inside the bottom of the screaming mouth
  const tongue = new THREE.Mesh(new THREE.SphereGeometry(0.155, 20, 16), tongueMat);
  tongue.scale.set(1.28, 0.68, 0.92);
  tongue.position.set(0, -0.43, 0.38);
  group.add(tongue);

  // Two prominent buck teeth hanging under the snout/cheeks (left smaller, right-front larger)
  const leftBuck = new THREE.Mesh(new THREE.CapsuleGeometry(0.052, 0.075, 8, 12), toothMat);
  leftBuck.scale.set(1.05, 1.12, 0.6);
  leftBuck.position.set(-0.2, 0.11, 0.55);
  leftBuck.rotation.x = 0.12;
  leftBuck.rotation.z = 0.08;
  group.add(leftBuck);

  const rightBuck = new THREE.Mesh(new THREE.CapsuleGeometry(0.065, 0.1, 8, 12), toothMat);
  rightBuck.scale.set(1.08, 1.18, 0.62);
  rightBuck.position.set(0.11, 0.09, 0.59);
  rightBuck.rotation.x = 0.14;
  rightBuck.rotation.z = -0.06;
  group.add(rightBuck);

  // Big upper screaming tooth with the iconic round cavity hole + red nerve dot inside
  const cavityTooth = new THREE.Mesh(
    new THREE.CapsuleGeometry(0.078, 0.095, 10, 14),
    toothMat
  );
  cavityTooth.scale.set(1.12, 1.2, 0.62);
  cavityTooth.position.set(0.17, 0.06, 0.44);
  cavityTooth.rotation.z = -0.08;
  group.add(cavityTooth);

  const cavityRim = new THREE.Mesh(new THREE.SphereGeometry(0.03, 12, 12), deepThroatMat);
  cavityRim.scale.set(1.0, 1.1, 0.42);
  cavityRim.position.set(0.175, 0.04, 0.485);
  group.add(cavityRim);

  const cavityDot = new THREE.Mesh(new THREE.SphereGeometry(0.02, 12, 12), gumRedMat);
  cavityDot.scale.set(1.0, 1.05, 0.55);
  cavityDot.position.set(0.175, 0.04, 0.493);
  group.add(cavityDot);

  // Flanking upper teeth inside the upper gum
  const upperLeftTooth = new THREE.Mesh(
    new THREE.CapsuleGeometry(0.056, 0.075, 8, 12),
    toothMat
  );
  upperLeftTooth.scale.set(1.05, 1.12, 0.6);
  upperLeftTooth.position.set(-0.08, 0.06, 0.44);
  upperLeftTooth.rotation.z = 0.1;
  group.add(upperLeftTooth);

  const upperFarRightTooth = new THREE.Mesh(
    new THREE.CapsuleGeometry(0.042, 0.055, 8, 12),
    toothMat
  );
  upperFarRightTooth.scale.set(1.0, 1.1, 0.6);
  upperFarRightTooth.position.set(0.32, 0.04, 0.37);
  upperFarRightTooth.rotation.z = -0.18;
  group.add(upperFarRightTooth);

  // Chunky lower teeth sticking up from the bottom jaw rim
  const lowerLeftTooth = new THREE.Mesh(
    new THREE.CapsuleGeometry(0.056, 0.085, 8, 12),
    toothMat
  );
  lowerLeftTooth.scale.set(1.05, 1.15, 0.64);
  lowerLeftTooth.position.set(-0.13, -0.44, 0.44);
  lowerLeftTooth.rotation.z = 0.18;
  lowerLeftTooth.rotation.x = -0.14;
  group.add(lowerLeftTooth);

  const lowerRightTooth = new THREE.Mesh(
    new THREE.CapsuleGeometry(0.056, 0.085, 8, 12),
    toothMat
  );
  lowerRightTooth.scale.set(1.05, 1.15, 0.64);
  lowerRightTooth.position.set(0.1, -0.44, 0.45);
  lowerRightTooth.rotation.z = -0.18;
  lowerRightTooth.rotation.x = -0.14;
  group.add(lowerRightTooth);

  const lowerSideTooth = new THREE.Mesh(
    new THREE.CapsuleGeometry(0.045, 0.065, 8, 12),
    toothMat
  );
  lowerSideTooth.scale.set(1.0, 1.1, 0.62);
  lowerSideTooth.position.set(0.25, -0.32, 0.4);
  lowerSideTooth.rotation.z = -0.48;
  lowerSideTooth.rotation.x = -0.1;
  group.add(lowerSideTooth);

  // Huge popped-out wide oval eyes with small panicked pupils & expressive arched worried brows
  [-1, 1].forEach((side) => {
    const eye = new THREE.Mesh(new THREE.SphereGeometry(0.185, 28, 22), whiteMat);
    eye.scale.set(0.9, 1.5, 0.65);
    eye.position.set(side * 0.145, 0.58, 0.35);
    eye.rotation.z = -side * 0.08;
    group.add(eye);

    const pupil = new THREE.Mesh(new THREE.SphereGeometry(0.036, 16, 14), blackMat);
    pupil.scale.set(0.75, 1.25, 0.55);
    pupil.position.set(side * 0.135, 0.575, 0.47);
    group.add(pupil);

    const catchlight = new THREE.Mesh(new THREE.SphereGeometry(0.011, 10, 10), whiteMat);
    catchlight.position.set(side * 0.135 + 0.009, 0.598, 0.493);
    group.add(catchlight);

    const browCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(side * 0.035, 0.84, 0.33),
      new THREE.Vector3(side * 0.155, 0.785, 0.36),
      new THREE.Vector3(side * 0.28, 0.68, 0.33),
      new THREE.Vector3(side * 0.34, 0.65, 0.3),
    ]);
    const brow = new THREE.Mesh(
      new THREE.TubeGeometry(browCurve, 16, 0.024, 10, false),
      blackMat
    );
    group.add(brow);
  });

  // Long black ears swept up & back in shock with bright orange inner-ear ovals
  [-1, 1].forEach((side) => {
    const earGroup = new THREE.Group();
    earGroup.position.set(side * 0.13, 0.76, -0.04);
    earGroup.rotation.z = side * -0.38;
    earGroup.rotation.x = -0.52;

    const earOuter = new THREE.Mesh(
      new THREE.CapsuleGeometry(0.052, 0.44, 10, 14),
      blackMat
    );
    earOuter.scale.set(0.85, 1.15, 0.46);
    earOuter.position.set(0, 0.27, 0);
    earGroup.add(earOuter);

    const earInner = new THREE.Mesh(
      new THREE.CapsuleGeometry(0.028, 0.29, 8, 12),
      orangeMat
    );
    earInner.scale.set(0.76, 1.1, 0.34);
    earInner.position.set(0, 0.31, 0.022);
    earGroup.add(earInner);

    group.add(earGroup);
  });

  // Thin pink noodle arms thrown high up in panic with 4-lobed clover paws
  [-1, 1].forEach((side) => {
    const armCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(side * 0.38, 0.12, -0.02),
      new THREE.Vector3(side * 0.56, 0.36, 0.02),
      new THREE.Vector3(side * 0.68, 0.56, 0.04),
    ]);
    const arm = new THREE.Mesh(
      new THREE.TubeGeometry(armCurve, 14, 0.025, 10, false),
      pinkMat
    );
    group.add(arm);

    addCloverPaw(side * 0.71, 0.59, 0.04, side, 0.032, side * 0.35);
  });

  // Thin pink noodle legs kicked out sideways in mid-air panic with 4-lobed clover feet
  [-1, 1].forEach((side) => {
    const legCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(side * 0.28, -0.65, -0.04),
      new THREE.Vector3(side * 0.48, -0.73, 0.02),
      new THREE.Vector3(side * 0.65, -0.7, 0.06),
    ]);
    const leg = new THREE.Mesh(
      new THREE.TubeGeometry(legCurve, 14, 0.026, 10, false),
      pinkMat
    );
    group.add(leg);

    addCloverPaw(side * 0.68, -0.7, 0.07, side, 0.035, side * -0.1);
  });

  // Spiky pink tail sticking out at the lower back
  [-1, 0, 1].forEach((s) => {
    const spike = new THREE.Mesh(new THREE.ConeGeometry(0.044, 0.17, 12), pinkMat);
    spike.position.set(0, -0.52 + s * 0.06, -0.5);
    spike.rotation.x = -Math.PI / 2 - s * 0.4;
    group.add(spike);
  });

  return group;
}

export function createProceduralModel(
  id: ProceduralModelId,
  options?: { courageScared?: boolean }
): THREE.Group {
  switch (id) {
    case "360 Bio Pod":
      return buildBioPod();
    case "The Wild Robot":
      return buildWildRobot();
    case "Bio Jellyfish":
      return buildJellyfish();
    case "Courage":
      return options?.courageScared ? buildScaredCourage() : buildCourage();
  }
}
