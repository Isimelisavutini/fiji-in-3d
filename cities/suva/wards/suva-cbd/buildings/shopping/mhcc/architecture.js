export function createMHCC(THREE) {
  /**
   * =========================================================================
   * 3. PROCEDURAL HIGH-RES TEXTURES (FACADE, MURAL, SIGNAGE, BILLBOARDS, WATER)
   * =========================================================================
   */

  // 3A. Cladding Panel Texture (with architectural reveal joint grid)
  function createCladdingTexture(baseHex, lineHex, stainAlpha = 0.08) {
    const c = document.createElement('canvas');
    c.width = 512;
    c.height = 512;
    const ctx = c.getContext('2d');
    ctx.fillStyle = baseHex;
    ctx.fillRect(0, 0, 512, 512);

    // Subtle architectural concrete/panel variation
    for (let i = 0; i < 6000; i++) {
      const x = Math.random() * 512;
      const y = Math.random() * 512;
      ctx.fillStyle = Math.random() > 0.5
        ? `rgba(255,255,255,${stainAlpha * 0.45})`
        : `rgba(0,0,0,${stainAlpha * 0.65})`;
      ctx.fillRect(x, y, 3, 3);
    }

    // Vertical and horizontal precast panel reveal joints
    ctx.strokeStyle = lineHex;
    ctx.lineWidth = 3;
    const cols = 4;
    const rows = 4;
    for (let i = 1; i < cols; i++) {
      const gx = (512 / cols) * i;
      ctx.beginPath();
      ctx.moveTo(gx, 0);
      ctx.lineTo(gx, 512);
      ctx.stroke();
    }
    for (let j = 1; j < rows; j++) {
      const gy = (512 / rows) * j;
      ctx.beginPath();
      ctx.moveTo(0, gy);
      ctx.lineTo(512, gy);
      ctx.stroke();
    }

    const tex = new THREE.CanvasTexture(c);
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.RepeatWrapping;
    tex.repeat.set(3, 2);
    tex.colorSpace = THREE.SRGBColorSpace;
    return tex;
  }

  const slateCladTex = createCladdingTexture('#2e4756', '#1b2c36', 0.07);
  const creamCladTex = createCladdingTexture('#d9d5cc', '#9e9a90', 0.12);

  // 3B. Smiling Fijian Faces Recessed Atrium Mural (Directly from Photos 1-6)
  function createAtriumFacesMuralTexture() {
    const c = document.createElement('canvas');
    c.width = 1024;
    c.height = 384;
    const ctx = c.getContext('2d');

    // Warm backlit indoor gradient
    const bg = ctx.createLinearGradient(0, 0, 1024, 0);
    bg.addColorStop(0, '#4f3a4b');
    bg.addColorStop(0.25, '#8c5368');
    bg.addColorStop(0.5, '#b86b77');
    bg.addColorStop(0.75, '#7a495c');
    bg.addColorStop(1, '#2f2433');
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, 1024, 384);

    // 5 stylized joyful multi-generational Fijian portraits across the 5 glass bays
    const portraits = [
      { cx: 110, cy: 195, rx: 74, ry: 112, skin: '#c88c74', hair: '#d8d4dc', hairStyle: 'elder' },
      { cx: 315, cy: 205, rx: 68, ry: 102, skin: '#b97b63', hair: '#2a1d24', hairStyle: 'child' },
      { cx: 515, cy: 200, rx: 72, ry: 108, skin: '#a96b54', hair: '#1d1418', hairStyle: 'woman' },
      { cx: 715, cy: 202, rx: 70, ry: 106, skin: '#9d6049', hair: '#181014', hairStyle: 'woman2' },
      { cx: 910, cy: 196, rx: 76, ry: 114, skin: '#5c3426', hair: '#120c0e', hairStyle: 'man' }
    ];

    portraits.forEach((p) => {
      // Soft warm studio backlight halo
      const halo = ctx.createRadialGradient(p.cx, p.cy, 15, p.cx, p.cy, 150);
      halo.addColorStop(0, 'rgba(255, 224, 210, 0.42)');
      halo.addColorStop(1, 'rgba(255, 224, 210, 0)');
      ctx.fillStyle = halo;
      ctx.fillRect(p.cx - 140, 0, 280, 384);

      // Shoulders
      ctx.fillStyle = '#f3e8ee';
      ctx.beginPath();
      ctx.ellipse(p.cx, 370, p.rx * 1.35, 75, 0, Math.PI, 0);
      ctx.fill();

      // Hair back
      ctx.fillStyle = p.hair;
      ctx.beginPath();
      ctx.ellipse(p.cx, p.cy - 18, p.rx * 1.14, p.ry * 1.12, 0, 0, Math.PI * 2);
      ctx.fill();

      // Face oval
      ctx.fillStyle = p.skin;
      ctx.beginPath();
      ctx.ellipse(p.cx, p.cy, p.rx, p.ry, 0, 0, Math.PI * 2);
      ctx.fill();

      // Cheeks warmth
      ctx.fillStyle = 'rgba(225, 110, 110, 0.22)';
      ctx.beginPath();
      ctx.arc(p.cx - p.rx * 0.48, p.cy + 14, 22, 0, Math.PI * 2);
      ctx.arc(p.cx + p.rx * 0.48, p.cy + 14, 22, 0, Math.PI * 2);
      ctx.fill();

      // Joyful eyes
      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.ellipse(p.cx - p.rx * 0.36, p.cy - 16, 15, 9, 0, 0, Math.PI * 2);
      ctx.ellipse(p.cx + p.rx * 0.36, p.cy - 16, 15, 9, 0, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = '#1f1412';
      ctx.beginPath();
      ctx.arc(p.cx - p.rx * 0.36, p.cy - 16, 6.5, 0, Math.PI * 2);
      ctx.arc(p.cx + p.rx * 0.36, p.cy - 16, 6.5, 0, Math.PI * 2);
      ctx.fill();

      // Eyebrows
      ctx.strokeStyle = p.hair;
      ctx.lineWidth = 5;
      ctx.beginPath();
      ctx.arc(p.cx - p.rx * 0.36, p.cy - 24, 18, Math.PI * 1.15, Math.PI * 1.85);
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(p.cx + p.rx * 0.36, p.cy - 24, 18, Math.PI * 1.15, Math.PI * 1.85);
      ctx.stroke();

      // Nose highlight
      ctx.strokeStyle = 'rgba(60, 25, 18, 0.35)';
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.moveTo(p.cx, p.cy - 8);
      ctx.lineTo(p.cx - 4, p.cy + 16);
      ctx.lineTo(p.cx + 7, p.cy + 18);
      ctx.stroke();

      // Big radiant smile
      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.arc(p.cx, p.cy + 34, p.rx * 0.44, 0.08 * Math.PI, 0.92 * Math.PI);
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = '#7c2d36';
      ctx.lineWidth = 4;
      ctx.stroke();
    });

    // Vertical & horizontal glass curtain mullions overlay
    ctx.fillStyle = 'rgba(22, 28, 34, 0.92)';
    for (let i = 0; i <= 5; i++) {
      ctx.fillRect((1024 / 5) * i - 5, 0, 10, 384);
    }
    ctx.fillRect(0, 125, 1024, 8);
    ctx.fillRect(0, 255, 1024, 8);

    // Glass sky sheen reflection
    const sheen = ctx.createLinearGradient(0, 0, 1024, 384);
    sheen.addColorStop(0, 'rgba(200, 230, 255, 0.16)');
    sheen.addColorStop(0.5, 'rgba(255, 255, 255, 0.04)');
    sheen.addColorStop(1, 'rgba(180, 220, 245, 0.18)');
    ctx.fillStyle = sheen;
    ctx.fillRect(0, 0, 1024, 384);

    const tex = new THREE.CanvasTexture(c);
    tex.colorSpace = THREE.SRGBColorSpace;
    return tex;
  }

  // 3C. Red-and-White "MH" Hexagon Shield Plaque Texture (From Photos 1, 2, 3, 4)
  function createMHShieldTexture() {
    const c = document.createElement('canvas');
    c.width = 512;
    c.height = 512;
    const ctx = c.getContext('2d');

    // Deep crimson red square background
    ctx.fillStyle = '#be2629';
    ctx.fillRect(0, 0, 512, 512);

    // Subtle weathered border
    ctx.strokeStyle = '#8f191c';
    ctx.lineWidth = 10;
    ctx.strokeRect(5, 5, 502, 502);

    // Crisp white elongated horizontal hexagon shield
    ctx.fillStyle = '#f8f9fa';
    ctx.beginPath();
    ctx.moveTo(256, 86);
    ctx.lineTo(462, 166);
    ctx.lineTo(462, 346);
    ctx.lineTo(256, 426);
    ctx.lineTo(50, 346);
    ctx.lineTo(50, 166);
    ctx.closePath();
    ctx.fill();

    // Bold serif "MH" lettering inside shield
    ctx.fillStyle = '#be2629';
    ctx.font = 'bold 172px "Playfair Display", Georgia, serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('MH', 256, 264);

    const tex = new THREE.CanvasTexture(c);
    tex.colorSpace = THREE.SRGBColorSpace;
    return tex;
  }

  // 3D. Illuminated "MHCC — the meeting place" Advertising Lightbox Textures
  function createBillboardTexture(variant = 1) {
    const c = document.createElement('canvas');
    c.width = 640;
    c.height = 420;
    const ctx = c.getContext('2d');

    // Outer dark metallic frame
    ctx.fillStyle = '#1e242b';
    ctx.fillRect(0, 0, 640, 420);

    // Top dual header banner ("MHCC - the meeting place")
    ctx.fillStyle = '#2d1c36';
    ctx.fillRect(14, 14, 302, 74);
    ctx.fillRect(324, 14, 302, 74);

    ctx.fillStyle = '#ef4444';
    ctx.font = '800 32px "Playfair Display", Georgia, serif';
    ctx.textAlign = 'center';
    ctx.fillText('MHCC', 165, 50);
    ctx.fillText('MHCC', 475, 50);

    ctx.fillStyle = '#f8fafc';
    ctx.font = 'italic 600 13px Inter, sans-serif';
    ctx.fillText('the meeting place', 165, 72);
    ctx.fillText('the meeting place', 475, 72);

    if (variant === 1) {
      // Left panel: Fresh produce & groceries graphic (Photo 5)
      const g1 = ctx.createLinearGradient(14, 94, 316, 404);
      g1.addColorStop(0, '#fef08a');
      g1.addColorStop(1, '#f97316');
      ctx.fillStyle = g1;
      ctx.fillRect(14, 94, 302, 310);

      // Stylized colorful fruit/produce bowls
      const colors = ['#dc2626', '#16a34a', '#ea580c', '#eab308', '#9333ea'];
      for (let i = 0; i < 18; i++) {
        ctx.fillStyle = colors[i % colors.length];
        ctx.beginPath();
        ctx.arc(55 + (i % 6) * 44, 155 + Math.floor(i / 6) * 42, 22, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.fillStyle = '#7c2d12';
      ctx.font = '800 26px Inter, sans-serif';
      ctx.fillText('FRESH MARKET', 165, 340);
      ctx.font = '600 16px Inter, sans-serif';
      ctx.fillText('EVERYDAY VALUE', 165, 368);

      // Right panel: Warm smiling portrait campaign
      const g2 = ctx.createLinearGradient(324, 94, 626, 404);
      g2.addColorStop(0, '#fbcfe8');
      g2.addColorStop(1, '#f43f5e');
      ctx.fillStyle = g2;
      ctx.fillRect(324, 94, 302, 310);

      ctx.fillStyle = '#9d5c46';
      ctx.beginPath();
      ctx.arc(475, 225, 68, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#1c1917';
      ctx.beginPath();
      ctx.arc(475, 195, 76, Math.PI, 0);
      ctx.fill();
      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.arc(475, 245, 28, 0, Math.PI);
      ctx.fill();
      ctx.fillStyle = '#ffffff';
      ctx.font = '800 22px Inter, sans-serif';
      ctx.fillText('SHOP & DINE SUVA', 475, 355);
    } else {
      // Variant 2: Lifestyle / Home & Fashion Display (Photos 2, 3, 5)
      const g1 = ctx.createLinearGradient(14, 94, 316, 404);
      g1.addColorStop(0, '#e0f2fe');
      g1.addColorStop(1, '#38bdf8');
      ctx.fillStyle = g1;
      ctx.fillRect(14, 94, 302, 310);

      // Stylized cushions / homeware
      ctx.fillStyle = '#be185d';
      ctx.fillRect(52, 145, 125, 130);
      ctx.fillStyle = '#0284c7';
      ctx.fillRect(162, 165, 118, 125);
      ctx.fillStyle = '#0f172a';
      ctx.font = '800 24px Inter, sans-serif';
      ctx.fillText('HOME & LIVING', 165, 350);

      // Right panel: Ice cream / lifestyle visual
      const g2 = ctx.createLinearGradient(324, 94, 626, 404);
      g2.addColorStop(0, '#fef9c3');
      g2.addColorStop(1, '#fde047');
      ctx.fillStyle = g2;
      ctx.fillRect(324, 94, 302, 310);

      ctx.fillStyle = '#fffbeb';
      ctx.beginPath();
      ctx.arc(475, 220, 62, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#d97706';
      ctx.beginPath();
      ctx.moveTo(435, 250);
      ctx.lineTo(515, 250);
      ctx.lineTo(475, 335);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = '#78350f';
      ctx.font = '800 22px Inter, sans-serif';
      ctx.fillText('SAVOUR THE TASTE', 475, 372);
    }

    const tex = new THREE.CanvasTexture(c);
    tex.colorSpace = THREE.SRGBColorSpace;
    return tex;
  }

  // 3E. Wide Upper-Right Lifestyle Billboard (Photo 2)
  function createWideUpperBillboardTexture() {
    const c = document.createElement('canvas');
    c.width = 768;
    c.height = 320;
    const ctx = c.getContext('2d');

    const grad = ctx.createLinearGradient(0, 0, 768, 320);
    grad.addColorStop(0, '#1e3a8a');
    grad.addColorStop(0.5, '#60a5fa');
    grad.addColorStop(1, '#dbeafe');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 768, 320);

    // Stylized portrait silhouette on right
    ctx.fillStyle = '#b07864';
    ctx.beginPath();
    ctx.ellipse(535, 165, 88, 120, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#1e1b18';
    ctx.beginPath();
    ctx.ellipse(535, 130, 102, 110, 0, Math.PI, 0);
    ctx.fill();

    ctx.fillStyle = '#ffffff';
    ctx.font = '800 34px Inter, sans-serif';
    ctx.textAlign = 'left';
    ctx.fillText('BEAUTY & LIFESTYLE', 46, 135);
    ctx.font = '600 20px Inter, sans-serif';
    ctx.fillText('AT MORRIS HEDSTROM CITY CENTRE', 46, 175);

    ctx.fillStyle = '#1d4ed8';
    ctx.fillRect(625, 252, 118, 42);
    ctx.fillStyle = '#ffffff';
    ctx.font = '800 20px Inter, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('NIVEA', 684, 280);

    const tex = new THREE.CanvasTexture(c);
    tex.colorSpace = THREE.SRGBColorSpace;
    return tex;
  }

  // 3F. Storefront Brand Fascia Sign Texture
  function createStoreSignTexture(title, subtitle, bgHex, textHex, accentHex = null) {
    const c = document.createElement('canvas');
    c.width = 512;
    c.height = 128;
    const ctx = c.getContext('2d');
    ctx.fillStyle = bgHex;
    ctx.fillRect(0, 0, 512, 128);

    if (accentHex) {
      ctx.fillStyle = accentHex;
      ctx.fillRect(0, 0, 36, 128);
      ctx.fillRect(476, 0, 36, 128);
    }

    ctx.fillStyle = textHex;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.font = `800 ${subtitle ? 44 : 54}px Inter, sans-serif`;
    ctx.fillText(title, 256, subtitle ? 52 : 66);

    if (subtitle) {
      ctx.font = '600 18px Inter, sans-serif';
      ctx.fillText(subtitle, 256, 96);
    }

    const tex = new THREE.CanvasTexture(c);
    tex.colorSpace = THREE.SRGBColorSpace;
    return tex;
  }

  // 3G. Rooftop Parking Asphalt Texture
  function createRooftopParkingTexture() {
    const c = document.createElement('canvas');
    c.width = 1024;
    c.height = 1024;
    const ctx = c.getContext('2d');
    ctx.fillStyle = '#7c848c';
    ctx.fillRect(0, 0, 1024, 1024);

    for (let i = 0; i < 14000; i++) {
      const shade = 114 + Math.floor(Math.random() * 24);
      ctx.fillStyle = `rgb(${shade},${shade + 2},${shade + 5})`;
      ctx.fillRect(Math.random() * 1024, Math.random() * 1024, 2, 2);
    }

    ctx.strokeStyle = 'rgba(255,255,255,0.85)';
    ctx.lineWidth = 4;
    for (let r = 0; r < 3; r++) {
      for (let b = 0; b < 7; b++) {
        ctx.strokeRect(140 + b * 95, 180 + r * 260, 82, 135);
      }
    }

    const tex = new THREE.CanvasTexture(c);
    tex.colorSpace = THREE.SRGBColorSpace;
    return tex;
  }

  /**
   * =========================================================================
   * 4. SHARED ARCHITECTURAL MATERIALS
   * =========================================================================
   */
  const matMainCladding = new THREE.MeshStandardMaterial({
    map: slateCladTex,
    roughness: 0.72,
    metalness: 0.08
  });

  const matWhiteTrim = new THREE.MeshStandardMaterial({
    color: 0xeaeef2,
    roughness: 0.55,
    metalness: 0.14
  });

  const matWeatheredConcrete = new THREE.MeshStandardMaterial({
    color: 0xb4b8bc,
    roughness: 0.88,
    metalness: 0.04
  });

  const matDarkGreenTile = new THREE.MeshStandardMaterial({
    color: 0x1b3a32,
    roughness: 0.45,
    metalness: 0.18
  });

  const matCantileverGlass = new THREE.MeshPhysicalMaterial({
    color: 0x4b7f82,
    emissive: 0x0f292e,
    emissiveIntensity: 0.18,
    roughness: 0.12,
    metalness: 0.35,
    reflectivity: 0.92,
    clearcoat: 0.9,
    clearcoatRoughness: 0.08
  });

  const matCanopyGlass = new THREE.MeshPhysicalMaterial({
    color: 0x76b5a0,
    transparent: true,
    opacity: 0.54,
    roughness: 0.1,
    metalness: 0.2,
    side: THREE.DoubleSide
  });

  const matTowerGlass = new THREE.MeshPhysicalMaterial({
    color: 0x3b687c,
    emissive: 0x0c1f2b,
    emissiveIntensity: 0.16,
    roughness: 0.14,
    metalness: 0.55,
    reflectivity: 0.95,
    clearcoat: 0.85
  });

  const matMullionDark = new THREE.MeshStandardMaterial({
    color: 0x222930,
    roughness: 0.38,
    metalness: 0.75
  });

  const matSteelSilver = new THREE.MeshStandardMaterial({
    color: 0xcbd5e1,
    roughness: 0.32,
    metalness: 0.82
  });

  const matRedMHCC = new THREE.MeshStandardMaterial({
    color: 0xc92a2a,
    emissive: 0x6b1111,
    emissiveIntensity: 0.25,
    roughness: 0.32,
    metalness: 0.12
  });

  const matShopGlow = new THREE.MeshStandardMaterial({
    color: 0xffe8c2,
    emissive: 0xffb347,
    emissiveIntensity: 0.55,
    roughness: 0.28
  });

  /**
   * =========================================================================
   * 5. HELPER: 3D RED SERIF "MHCC" LETTERING BUILDER
   * =========================================================================
   */
  function create3DMHCCSign(scale = 1) {
    const group = new THREE.Group();
    const c = document.createElement('canvas');
    c.width = 640;
    c.height = 180;
    const ctx = c.getContext('2d');
    ctx.clearRect(0, 0, 640, 180);

    // Subtle back-shadow for crisp legibility
    ctx.fillStyle = 'rgba(60, 10, 10, 0.55)';
    ctx.font = '800 132px "Playfair Display", Georgia, serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('MHCC', 324, 98);

    ctx.fillStyle = '#d62828';
    ctx.fillText('MHCC', 320, 94);

    const tex = new THREE.CanvasTexture(c);
    tex.colorSpace = THREE.SRGBColorSpace;

    const frontMat = new THREE.MeshStandardMaterial({
      map: tex,
      transparent: true,
      emissive: 0x7f1d1d,
      emissiveIntensity: 0.32,
      roughness: 0.28
    });
    const backMat = new THREE.MeshStandardMaterial({
      map: tex,
      transparent: true,
      color: 0x7f1d1d
    });

    const layers = 5;
    for (let i = 0; i < layers; i++) {
      const mesh = new THREE.Mesh(
        new THREE.PlaneGeometry(5.6 * scale, 1.58 * scale),
        i === layers - 1 ? frontMat : backMat
      );
      mesh.position.z = i * 0.065;
      group.add(mesh);
    }
    return group;
  }

  /**
   * =========================================================================
   * 7. MAIN MHCC PODIUM, WATERFRONT COLONNADE & CANTILEVERED GLASS BOX
   * =========================================================================
   */
  const podiumGroup = new THREE.Group();
  const basePlazaY = 0.9;
  podiumGroup.position.y = basePlazaY;

  const podiumW = 46;
  const podiumD = 42;
  const podiumH = 11.4;

  // 7A. Main Podium Structural Volume
  const mainBody = new THREE.Mesh(
    new THREE.BoxGeometry(podiumW, podiumH, podiumD),
    matMainCladding
  );
  mainBody.position.set(8.5, podiumH / 2, -5.5);
  mainBody.castShadow = true;
  mainBody.receiveShadow = true;
  podiumGroup.add(mainBody);

  // 7B. Continuous White Arched Waterfront Colonnade along Nubukalou Creek (Left Wall, Photo 4)
  const colonnadeGroup = new THREE.Group();
  colonnadeGroup.position.set(-14.6, 0, -5.5);
  podiumGroup.add(colonnadeGroup);

  const archCount = 13;
  const archSpacing = 2.95;
  const archStartZ = 18.0;

  for (let i = 0; i < archCount; i++) {
    const az = archStartZ - i * archSpacing;

    // White classical column pier between arches
    const colPier = new THREE.Mesh(
      new THREE.BoxGeometry(0.65, 3.8, 0.55),
      matWhiteTrim
    );
    colPier.position.set(0, 1.9, az + archSpacing / 2);
    colPier.castShadow = true;
    colPier.receiveShadow = true;
    colonnadeGroup.add(colPier);

    // Capital molding
    const capital = new THREE.Mesh(
      new THREE.BoxGeometry(0.82, 0.24, 0.72),
      matWhiteTrim
    );
    capital.position.set(0, 3.2, az + archSpacing / 2);
    colonnadeGroup.add(capital);

    // Dark glazed arched window backing
    const archGlass = new THREE.Mesh(
      new THREE.BoxGeometry(0.22, 3.4, archSpacing - 0.5),
      matTowerGlass
    );
    archGlass.position.set(0.18, 1.75, az);
    colonnadeGroup.add(archGlass);

    // Semicircular white arch spandrel header
    const archHeader = new THREE.Mesh(
      new THREE.BoxGeometry(0.55, 0.78, archSpacing),
      matWhiteTrim
    );
    archHeader.position.set(0, 3.55, az);
    colonnadeGroup.add(archHeader);

    const archRing = new THREE.Mesh(
      new THREE.TorusGeometry(archSpacing * 0.38, 0.14, 8, 16, Math.PI),
      matWhiteTrim
    );
    archRing.rotation.y = Math.PI / 2;
    archRing.position.set(-0.22, 2.65, az);
    colonnadeGroup.add(archRing);
  }

  // Continuous white cornice ledge above the waterfront colonnade
  const colonnadeCornice = new THREE.Mesh(
    new THREE.BoxGeometry(1.1, 0.42, podiumD + 0.6),
    matWhiteTrim
  );
  colonnadeCornice.position.set(-0.25, 3.95, 0);
  colonnadeCornice.castShadow = true;
  colonnadeGroup.add(colonnadeCornice);

  // 7C. Front Facade Horizontal Stringcourses & Raised Vertical Pilasters (Photos 1, 2, 3, 5)
  // Prominent white horizontal ledges at ground canopy level, mid-level, and top parapet
  const stringcourseHeights = [3.85, 7.65, 11.35];
  stringcourseHeights.forEach((sy, idx) => {
    const ledgeDepth = idx === 0 ? 0.4 : 0.72;
    const ledge = new THREE.Mesh(
      new THREE.BoxGeometry(podiumW + 0.9, idx === 2 ? 0.45 : 0.34, ledgeDepth),
      matWhiteTrim
    );
    ledge.position.set(8.5, sy, 15.5 + ledgeDepth / 2 - 0.1);
    ledge.castShadow = true;
    ledge.receiveShadow = true;
    podiumGroup.add(ledge);

    // Wrap horizontal stringcourse along left creek facade too
    const sideLedge = new THREE.Mesh(
      new THREE.BoxGeometry(ledgeDepth, idx === 2 ? 0.45 : 0.34, podiumD + 0.8),
      matWhiteTrim
    );
    sideLedge.position.set(-14.5 - ledgeDepth / 2 + 0.1, sy, -5.5);
    podiumGroup.add(sideLedge);
  });

  // Raised vertical white/metallic pilasters extending slightly past top parapet (Photos 1, 2, 3, 5)
  const pilasterXCoords = [-14.2, -9.2, -4.1, 3.9, 10.8, 19.6, 28.4];
  pilasterXCoords.forEach((px) => {
    const pilaster = new THREE.Mesh(
      new THREE.BoxGeometry(0.42, podiumH + 0.95, 0.68),
      matWhiteTrim
    );
    pilaster.position.set(px, (podiumH + 0.95) / 2, 15.65);
    pilaster.castShadow = true;
    pilaster.receiveShadow = true;
    podiumGroup.add(pilaster);
  });

  /**
   * -------------------------------------------------------------------------
   * 7D. SIGNATURE CANTILEVERED GLASS ATRIUM BOX & RED SERIF "MHCC" SIGN
   * -------------------------------------------------------------------------
   */
  const glassBoxGroup = new THREE.Group();
  // Centered over the main entrance bay (x = -0.1, upper levels y = 7.3 to 12.6)
  glassBoxGroup.position.set(-0.1, 7.35, 16.55);
  podiumGroup.add(glassBoxGroup);

  const boxW = 8.1;
  const boxH = 5.35;
  const boxD = 2.65;

  // White concrete soffit slab supporting the cantilevered glass box
  const soffitBase = new THREE.Mesh(
    new THREE.BoxGeometry(boxW + 0.45, 0.55, boxD + 0.35),
    matWhiteTrim
  );
  soffitBase.position.set(0, 0.25, 0);
  soffitBase.castShadow = true;
  soffitBase.receiveShadow = true;
  glassBoxGroup.add(soffitBase);

  // Main reflective teal-blue glass volume (4 bays wide x 2 bays deep x 4 rows high)
  const boxGlassCore = new THREE.Mesh(
    new THREE.BoxGeometry(boxW, boxH - 0.6, boxD),
    matCantileverGlass
  );
  boxGlassCore.position.set(0, 0.5 + (boxH - 0.6) / 2, 0);
  boxGlassCore.castShadow = true;
  glassBoxGroup.add(boxGlassCore);

  // Mullion grid: 4 bays wide on front, 2 bays deep on sides, 4 rows high
  for (let c = 0; c <= 4; c++) {
    const mx = -boxW / 2 + (c / 4) * boxW;
    const vBar = new THREE.Mesh(
      new THREE.BoxGeometry(0.12, boxH - 0.55, boxD + 0.14),
      matMullionDark
    );
    vBar.position.set(mx, 0.5 + (boxH - 0.6) / 2, 0);
    glassBoxGroup.add(vBar);
  }
  for (let s = 0; s <= 2; s++) {
    const mz = -boxD / 2 + (s / 2) * boxD;
    const sideBar = new THREE.Mesh(
      new THREE.BoxGeometry(boxW + 0.14, boxH - 0.55, 0.12),
      matMullionDark
    );
    sideBar.position.set(0, 0.5 + (boxH - 0.6) / 2, mz);
    glassBoxGroup.add(sideBar);
  }
  for (let r = 1; r <= 3; r++) {
    const my = 0.5 + (r / 4) * (boxH - 0.6);
    const hBar = new THREE.Mesh(
      new THREE.BoxGeometry(boxW + 0.16, 0.11, boxD + 0.16),
      matMullionDark
    );
    hBar.position.set(0, my, 0);
    glassBoxGroup.add(hBar);
  }

  // Thick overhanging white flat roof cornice on top of the cantilevered glass box
  const boxRoofCornice = new THREE.Mesh(
    new THREE.BoxGeometry(boxW + 1.15, 0.42, boxD + 1.05),
    matWhiteTrim
  );
  boxRoofCornice.position.set(0, boxH + 0.12, 0.12);
  boxRoofCornice.castShadow = true;
  boxRoofCornice.receiveShadow = true;
  glassBoxGroup.add(boxRoofCornice);

  // Bold 3D Red Serif "MHCC" Rooftop Lettering mounted atop the cantilevered glass box
  const topBoxSign = create3DMHCCSign(0.95);
  topBoxSign.position.set(0.1, boxH + 1.02, boxD / 2 + 0.25);
  glassBoxGroup.add(topBoxSign);

  /**
   * -------------------------------------------------------------------------
   * 7E. RECESSED SMILING FIJIAN FACES MURAL & SUSPENDED GLASS ENTRANCE CANOPY
   * -------------------------------------------------------------------------
   */
  // Recessed Smiling Fijian Faces Curtain Wall directly beneath the cantilevered glass box
  const muralTex = createAtriumFacesMuralTexture();
  const muralMat = new THREE.MeshStandardMaterial({
    map: muralTex,
    emissive: 0x3b1d2a,
    emissiveIntensity: 0.28,
    roughness: 0.22,
    metalness: 0.15
  });
  const atriumMuralWall = new THREE.Mesh(
    new THREE.PlaneGeometry(7.9, 3.45),
    muralMat
  );
  atriumMuralWall.position.set(-0.1, 5.55, 15.56);
  podiumGroup.add(atriumMuralWall);

  // Main Entrance Recessed Dark Green Tile Structural Piers & Double Sliding Doors (Photo 5 & 6)
  const leftPier = new THREE.Mesh(
    new THREE.BoxGeometry(1.1, 3.8, 1.35),
    matDarkGreenTile
  );
  leftPier.position.set(-3.65, 1.9, 15.85);
  leftPier.castShadow = true;
  podiumGroup.add(leftPier);

  const rightPier = leftPier.clone();
  rightPier.position.x = 3.45;
  podiumGroup.add(rightPier);

  // Glazed entrance doors & warm interior lobby glow
  const entranceLobbyGlass = new THREE.Mesh(
    new THREE.BoxGeometry(6.2, 3.6, 0.35),
    matShopGlow
  );
  entranceLobbyGlass.position.set(-0.1, 1.8, 15.35);
  podiumGroup.add(entranceLobbyGlass);

  // Entrance door mullions
  for (let d = -2; d <= 2; d++) {
    const dm = new THREE.Mesh(
      new THREE.BoxGeometry(0.1, 3.6, 0.45),
      matMullionDark
    );
    dm.position.set(-0.1 + d * 1.45, 1.8, 15.4);
    podiumGroup.add(dm);
  }

  // Cantilevered Glass & Steel Tie-Rod Canopy over the Main Entrance (Photos 1, 2, 3, 5, 6)
  const canopyGroup = new THREE.Group();
  canopyGroup.position.set(-0.1, 3.92, 17.55);
  podiumGroup.add(canopyGroup);

  const canW = 9.2;
  const canD = 3.6;

  // Green-tinted transparent glass canopy roof panels
  const canopyGlassPane = new THREE.Mesh(
    new THREE.BoxGeometry(canW, 0.08, canD),
    matCanopyGlass
  );
  canopyGlassPane.position.set(0, 0, 0);
  canopyGroup.add(canopyGlassPane);

  // White steel I-beam perimeter & transverse ribs
  const frontBeam = new THREE.Mesh(
    new THREE.BoxGeometry(canW + 0.2, 0.22, 0.18),
    matWhiteTrim
  );
  frontBeam.position.set(0, 0, canD / 2);
  frontBeam.castShadow = true;
  canopyGroup.add(frontBeam);

  const backBeam = frontBeam.clone();
  backBeam.position.z = -canD / 2;
  canopyGroup.add(backBeam);

  for (let b = 0; b <= 4; b++) {
    const bx = -canW / 2 + (b / 4) * canW;
    const rib = new THREE.Mesh(
      new THREE.BoxGeometry(0.14, 0.2, canD),
      matWhiteTrim
    );
    rib.position.set(bx, 0, 0);
    rib.castShadow = true;
    canopyGroup.add(rib);

    // Diagonal steel tension tie-rods anchored up into the concrete soffit above
    if (b > 0 && b < 4) {
      const rodLen = 3.65;
      const rod = new THREE.Mesh(
        new THREE.CylinderGeometry(0.032, 0.032, rodLen, 8),
        matSteelSilver
      );
      rod.position.set(bx, 1.55, 0.15);
      rod.rotation.x = -0.68;
      canopyGroup.add(rod);
    }
  }

  // Subtle warm hanging fairy lights along front edge of glass canopy (Photo 6)
  const fairyLightsMat = new THREE.MeshStandardMaterial({
    color: 0xfff3c4,
    emissive: 0xffc857,
    emissiveIntensity: 0.75
  });
  for (let f = 0; f < 18; f++) {
    const fx = -canW / 2 + 0.35 + (f / 17) * (canW - 0.7);
    const dropH = 0.35 + (f % 3) * 0.16;
    const strand = new THREE.Mesh(
      new THREE.CylinderGeometry(0.015, 0.015, dropH, 6),
      fairyLightsMat
    );
    strand.position.set(fx, -dropH / 2 - 0.08, canD / 2 - 0.05);
    canopyGroup.add(strand);
  }

  // Bold 3D Red Serif "MHCC" Lettering mounted atop the front canopy beam (Photo 6)
  const canopyMHCCSign = create3DMHCCSign(0.62);
  canopyMHCCSign.position.set(0.15, 0.56, canD / 2 + 0.06);
  canopyGroup.add(canopyMHCCSign);

  /**
   * =========================================================================
   * 8. AUTHENTIC SIGNAGE, ILLUMINATED LIGHTBOXES & GROUND-FLOOR STOREFRONTS
   * =========================================================================
   */

  // 8A. Red-and-White "MH" Hexagon Shield Plaque to the left of main entrance (Photos 1, 2, 3, 4)
  const mhShieldMat = new THREE.MeshStandardMaterial({
    map: createMHShieldTexture(),
    roughness: 0.42,
    metalness: 0.1
  });
  const mhShieldPlaque = new THREE.Mesh(
    new THREE.BoxGeometry(2.35, 2.35, 0.16),
    mhShieldMat
  );
  mhShieldPlaque.position.set(-6.55, 5.65, 15.62);
  mhShieldPlaque.castShadow = true;
  podiumGroup.add(mhShieldPlaque);

  // 8B. Wrap-Around Flat Concrete Pedestrian Canopy on Left Corner & Right Wing
  // Left corner projecting concrete canopy (over Diadora & creekside walkway, Photos 1 & 4)
  const leftCornerCanopy = new THREE.Mesh(
    new THREE.BoxGeometry(11.4, 0.32, 3.2),
    matWeatheredConcrete
  );
  leftCornerCanopy.position.set(-10.2, 3.72, 16.5);
  leftCornerCanopy.castShadow = true;
  leftCornerCanopy.receiveShadow = true;
  podiumGroup.add(leftCornerCanopy);

  // Left-wing "DIADORA" storefront fascia & yellow/black sign (Photo 4)
  const diadoraSignMat = new THREE.MeshStandardMaterial({
    map: createStoreSignTexture('DIADORA', '', '#18181b', '#facc15', '#facc15'),
    roughness: 0.35
  });
  const diadoraSign = new THREE.Mesh(
    new THREE.BoxGeometry(3.8, 0.72, 0.16),
    diadoraSignMat
  );
  diadoraSign.position.set(-6.3, 3.15, 15.65);
  podiumGroup.add(diadoraSign);

  // Diadora & corner retail glazed storefronts with colorful window displays
  const leftShopWindow = new THREE.Mesh(
    new THREE.BoxGeometry(8.8, 2.75, 0.25),
    matShopGlow
  );
  leftShopWindow.position.set(-9.2, 1.42, 15.52);
  podiumGroup.add(leftShopWindow);

  // Right-wing continuous pedestrian canopy (Photo 2, 3, 5)
  const rightWingCanopy = new THREE.Mesh(
    new THREE.BoxGeometry(27.5, 0.3, 2.8),
    matWhiteTrim
  );
  rightWingCanopy.position.set(18.0, 3.72, 16.35);
  rightWingCanopy.castShadow = true;
  rightWingCanopy.receiveShadow = true;
  podiumGroup.add(rightWingCanopy);

  // 8C. Ground-Floor Right-Wing Tenants: "Di Bella Coffee", "DMC", "GARTILE" (Photo 5)
  const rightTenants = [
    {
      x: 7.4, w: 5.2,
      title: 'Di Bella', sub: 'COFFEE',
      bg: '#1c1917', fg: '#f5f5f4', accent: '#92400e'
    },
    {
      x: 15.6, w: 4.8,
      title: 'DMC', sub: 'DEPARTMENT STORE',
      bg: '#991b1b', fg: '#ffffff', accent: '#f59e0b'
    },
    {
      x: 21.8, w: 4.4,
      title: 'GARTILE', sub: 'FASHION & HOME',
      bg: '#1e3a8a', fg: '#ffffff', accent: '#38bdf8'
    }
  ];

  rightTenants.forEach((t) => {
    const signMat = new THREE.MeshStandardMaterial({
      map: createStoreSignTexture(t.title, t.sub, t.bg, t.fg, t.accent),
      roughness: 0.35
    });
    const fascia = new THREE.Mesh(
      new THREE.BoxGeometry(t.w, 0.68, 0.16),
      signMat
    );
    fascia.position.set(t.x, 3.12, 15.62);
    podiumGroup.add(fascia);

    const glass = new THREE.Mesh(
      new THREE.BoxGeometry(t.w + 0.6, 2.65, 0.25),
      matShopGlow
    );
    glass.position.set(t.x, 1.38, 15.5);
    podiumGroup.add(glass);
  });

  // 8D. Dual Side-by-Side Illuminated "MHCC - the meeting place" Lightboxes (Photos 2, 3, 5)
  const lightbox1Mat = new THREE.MeshStandardMaterial({
    map: createBillboardTexture(1),
    emissive: 0xffffff,
    emissiveMap: createBillboardTexture(1),
    emissiveIntensity: 0.28,
    roughness: 0.24
  });
  const lightbox2Mat = new THREE.MeshStandardMaterial({
    map: createBillboardTexture(2),
    emissive: 0xffffff,
    emissiveMap: createBillboardTexture(2),
    emissiveIntensity: 0.28,
    roughness: 0.24
  });
  const lightboxMaterials = [lightbox1Mat, lightbox2Mat];

  [7.4, 15.2].forEach((bx, idx) => {
    const frame = new THREE.Mesh(
      new THREE.BoxGeometry(5.2, 3.25, 0.34),
      matMullionDark
    );
    frame.position.set(bx, 5.75, 15.68);
    frame.castShadow = true;
    podiumGroup.add(frame);

    const face = new THREE.Mesh(
      new THREE.PlaneGeometry(4.95, 3.0),
      lightboxMaterials[idx]
    );
    face.position.set(bx, 5.75, 15.86);
    podiumGroup.add(face);
  });

  // Wide Upper-Right Lifestyle Billboard on top band (Photo 2)
  const wideBillboardTex = createWideUpperBillboardTexture();
  const wideBillboardMat = new THREE.MeshStandardMaterial({
    map: wideBillboardTex,
    emissive: 0xffffff,
    emissiveMap: wideBillboardTex,
    emissiveIntensity: 0.22,
    roughness: 0.26
  });
  lightboxMaterials.push(wideBillboardMat);

  const upperBillboard = new THREE.Mesh(
    new THREE.PlaneGeometry(8.2, 3.2),
    wideBillboardMat
  );
  upperBillboard.position.set(24.0, 9.5, 15.58);
  podiumGroup.add(upperBillboard);

  /**
   * =========================================================================
   * 9. PODIUM ROOFTOP PARKING DECK & 14-STORY GLASS TOWER BEHIND (PHOTO 5)
   * =========================================================================
   */
  const roofDeck = new THREE.Mesh(
    new THREE.PlaneGeometry(podiumW - 0.8, podiumD - 0.8),
    new THREE.MeshStandardMaterial({
      map: createRooftopParkingTexture(),
      roughness: 0.88
    })
  );
  roofDeck.rotation.x = -Math.PI / 2;
  roofDeck.position.set(8.5, podiumH + 0.03, -5.5);
  roofDeck.receiveShadow = true;
  podiumGroup.add(roofDeck);

  // Rooftop parked vehicles
  function createCar(bodyColor, isTaxi = false) {
    const car = new THREE.Group();
    const bodyMat = new THREE.MeshStandardMaterial({
      color: bodyColor,
      roughness: 0.28,
      metalness: 0.45
    });
    const glassMat = new THREE.MeshStandardMaterial({
      color: 0x1e293b,
      roughness: 0.14,
      metalness: 0.72
    });

    const chassis = new THREE.Mesh(new THREE.BoxGeometry(1.75, 0.62, 3.85), bodyMat);
    chassis.position.y = 0.52;
    chassis.castShadow = true;
    car.add(chassis);

    const cabin = new THREE.Mesh(new THREE.BoxGeometry(1.48, 0.54, 2.05), glassMat);
    cabin.position.set(0, 1.06, -0.15);
    cabin.castShadow = true;
    car.add(cabin);

    const roof = new THREE.Mesh(new THREE.BoxGeometry(1.42, 0.08, 1.85), bodyMat);
    roof.position.set(0, 1.35, -0.15);
    car.add(roof);

    // Fiji "TAXI" roof sign if street taxi
    if (isTaxi) {
      const taxiSign = new THREE.Mesh(
        new THREE.BoxGeometry(0.62, 0.2, 0.24),
        new THREE.MeshStandardMaterial({
          color: 0xffffff,
          emissive: 0xfef08a,
          emissiveIntensity: 0.45
        })
      );
      taxiSign.position.set(0, 1.48, -0.05);
      car.add(taxiSign);
    }

    const wheelGeo = new THREE.CylinderGeometry(0.3, 0.3, 0.2, 12);
    wheelGeo.rotateZ(Math.PI / 2);
    const wheelMat = new THREE.MeshStandardMaterial({ color: 0x18181b, roughness: 0.85 });
    [
      [-0.86, 0.3, 1.18],
      [0.86, 0.3, 1.18],
      [-0.86, 0.3, -1.18],
      [0.86, 0.3, -1.18]
    ].forEach(([wx, wy, wz]) => {
      const w = new THREE.Mesh(wheelGeo, wheelMat);
      w.position.set(wx, wy, wz);
      car.add(w);
    });

    return car;
  }

  // Add 10 rooftop parked cars on the podium deck
  const roofCarColors = [0xf8fafc, 0xcbd5e1, 0xb91c1c, 0x334155, 0xf1f5f9];
  for (let i = 0; i < 10; i++) {
    const rc = createCar(roofCarColors[i % roofCarColors.length], false);
    rc.position.set(-7.5 + (i % 5) * 4.2, podiumH + 0.04, 6.5 - Math.floor(i / 5) * 8.5);
    podiumGroup.add(rc);
  }

  // 9B. Sleek 14-Story Blue-Green Reflective Glass Curtain-Wall Tower Behind Right Wing (Photo 5)
  const towerGroup = new THREE.Group();
  towerGroup.position.set(21.5, podiumH, -11.5);
  towerGroup.rotation.y = -0.14;
  podiumGroup.add(towerGroup);

  const towerW = 16.5;
  const towerD = 13.5;
  const towerFloors = 14;
  const floorH = 2.6;
  const towerH = towerFloors * floorH;

  const towerCore = new THREE.Mesh(
    new THREE.BoxGeometry(towerW, towerH, towerD),
    matTowerGlass
  );
  towerCore.position.y = towerH / 2;
  towerCore.castShadow = true;
  towerCore.receiveShadow = true;
  towerGroup.add(towerCore);

  // Vertical aluminum mullions & horizontal spandrel bands (matching upper-right of Photo 5)
  for (let m = 0; m <= 10; m++) {
    const mx = -towerW / 2 + (m / 10) * towerW;
    const vMullionF = new THREE.Mesh(
      new THREE.BoxGeometry(0.16, towerH + 0.3, 0.25),
      matSteelSilver
    );
    vMullionF.position.set(mx, towerH / 2, towerD / 2 + 0.05);
    towerGroup.add(vMullionF);

    const vMullionB = vMullionF.clone();
    vMullionB.position.z = -towerD / 2 - 0.05;
    towerGroup.add(vMullionB);
  }

  for (let s = 0; s <= 8; s++) {
    const mz = -towerD / 2 + (s / 8) * towerD;
    const sMullionL = new THREE.Mesh(
      new THREE.BoxGeometry(0.25, towerH + 0.3, 0.16),
      matSteelSilver
    );
    sMullionL.position.set(-towerW / 2 - 0.05, towerH / 2, mz);
    towerGroup.add(sMullionL);

    const sMullionR = sMullionL.clone();
    sMullionR.position.x = towerW / 2 + 0.05;
    towerGroup.add(sMullionR);
  }

  const towerNightBands = [];
  for (let f = 1; f <= towerFloors; f++) {
    const fy = f * floorH;
    const spandrel = new THREE.Mesh(
      new THREE.BoxGeometry(towerW + 0.28, 0.32, towerD + 0.28),
      matMullionDark
    );
    spandrel.position.y = fy;
    towerGroup.add(spandrel);

    if (f % 2 === 1) {
      const glowBandMat = new THREE.MeshStandardMaterial({
        color: 0xfff3d1,
        emissive: 0xffb347,
        emissiveIntensity: 0,
        transparent: true,
        opacity: 0.85
      });
      const glowBand = new THREE.Mesh(
        new THREE.BoxGeometry(towerW + 0.06, floorH * 0.45, towerD + 0.06),
        glowBandMat
      );
      glowBand.position.y = fy - floorH * 0.5;
      towerGroup.add(glowBand);
      towerNightBands.push(glowBandMat);
    }
  }

  // Tower penthouse crown & MHCC sign
  const towerCrown = new THREE.Mesh(
    new THREE.BoxGeometry(towerW * 0.65, 2.4, towerD * 0.62),
    matWhiteTrim
  );
  towerCrown.position.y = towerH + 1.2;
  towerGroup.add(towerCrown);

  const towerSign = create3DMHCCSign(0.95);
  towerSign.position.set(0, towerH - 1.2, towerD / 2 + 0.35);
  towerGroup.add(towerSign);

  return { podiumGroup, slateCladTex, creamCladTex, matMainCladding, matWeatheredConcrete, matSteelSilver, matShopGlow, muralMat, fairyLightsMat, lightboxMaterials, createCar, towerNightBands };
}
