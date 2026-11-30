import * as THREE from 'three';

function finalizeTexture(
  canvas: HTMLCanvasElement,
  maxAniso: number,
  repeatX = 1,
  repeatY = 1
): THREE.CanvasTexture {
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = maxAniso;
  if (repeatX !== 1 || repeatY !== 1) {
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.RepeatWrapping;
    tex.repeat.set(repeatX, repeatY);
  }
  tex.needsUpdate = true;
  return tex;
}

export function createSolarPavingTexture(maxAniso: number, repeatX = 4, repeatY = 18): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext('2d')!;

  // Concrete frame
  ctx.fillStyle = '#4f5866';
  ctx.fillRect(0, 0, 256, 256);

  // 2x2 solar paving tiles
  for (let row = 0; row < 2; row++) {
    for (let col = 0; col < 2; col++) {
      const x = col * 128 + 8;
      const y = row * 128 + 8;
      const w = 112;
      const h = 112;
      // Dark monocrystalline solar cell navy-blue
      const grad = ctx.createLinearGradient(x, y, x + w, y + h);
      grad.addColorStop(0, '#0f274a');
      grad.addColorStop(0.5, '#173c73');
      grad.addColorStop(1, '#0d2240');
      ctx.fillStyle = grad;
      ctx.fillRect(x, y, w, h);

      // Cell grid lines
      ctx.strokeStyle = 'rgba(147, 197, 253, 0.35)';
      ctx.lineWidth = 1.5;
      for (let i = 1; i < 4; i++) {
        ctx.beginPath();
        ctx.moveTo(x + (w / 4) * i, y);
        ctx.lineTo(x + (w / 4) * i, y + h);
        ctx.stroke();
        ctx.beginPath();
        ctx.moveTo(x, y + (h / 4) * i);
        ctx.lineTo(x + w, y + (h / 4) * i);
        ctx.stroke();
      }
      // Anti-slip glass rim
      ctx.strokeStyle = '#cbd5e1';
      ctx.lineWidth = 2;
      ctx.strokeRect(x, y, w, h);
    }
  }

  return finalizeTexture(canvas, maxAniso, repeatX, repeatY);
}

export function createTactileGuidingTexture(maxAniso: number, repeatX = 1, repeatY = 30): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 128;
  canvas.height = 128;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = '#eab308';
  ctx.fillRect(0, 0, 128, 128);

  // Subtle embedded LED edge channels along left & right rims
  ctx.fillStyle = '#fef9c3';
  ctx.fillRect(3, 6, 7, 116);
  ctx.fillRect(118, 6, 7, 116);

  // Raised directional ribs centered cleanly between LED rails
  for (let i = 0; i < 4; i++) {
    const x = 18 + i * 25;
    ctx.fillStyle = '#ca8a04';
    ctx.fillRect(x, 8, 14, 112);
    ctx.fillStyle = '#fef08a';
    ctx.fillRect(x + 2, 10, 4, 108);
  }
  ctx.strokeStyle = '#a16207';
  ctx.lineWidth = 2;
  ctx.strokeRect(1, 1, 126, 126);

  return finalizeTexture(canvas, maxAniso, repeatX, repeatY);
}

export function createTactileDotsTexture(maxAniso: number, repeatX = 1, repeatY = 1): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 128;
  canvas.height = 128;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = '#facc15';
  ctx.fillRect(0, 0, 128, 128);

  // Warm gold LED perimeter accent
  ctx.strokeStyle = '#fef9c3';
  ctx.lineWidth = 5;
  ctx.strokeRect(4, 4, 120, 120);

  // 4x4 raised warning studs (tenji blister dots)
  for (let row = 0; row < 4; row++) {
    for (let col = 0; col < 4; col++) {
      const cx = 20 + col * 29;
      const cy = 20 + row * 29;
      ctx.fillStyle = '#ca8a04';
      ctx.beginPath();
      ctx.arc(cx + 1, cy + 2, 8.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#fef08a';
      ctx.beginPath();
      ctx.arc(cx, cy, 7.5, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  ctx.strokeStyle = '#a16207';
  ctx.lineWidth = 2;
  ctx.strokeRect(1, 1, 126, 126);

  return finalizeTexture(canvas, maxAniso, repeatX, repeatY);
}

export function createSmartTactilePillarTexture(maxAniso: number): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 640;
  const ctx = canvas.getContext('2d')!;

  // Sleek dark anodized slate background
  const bg = ctx.createLinearGradient(0, 0, 0, 640);
  bg.addColorStop(0, '#0f172a');
  bg.addColorStop(0.5, '#1e293b');
  bg.addColorStop(1, '#0b1120');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, 256, 640);

  // Outer metallic/cyan border
  ctx.strokeStyle = '#38bdf8';
  ctx.lineWidth = 4;
  ctx.strokeRect(6, 6, 244, 628);

  // Header: Pedestrian with White Cane icon + "Jalur Pemandu Cerdas"
  ctx.fillStyle = '#ffffff';
  // Head
  ctx.beginPath();
  ctx.arc(44, 42, 11, 0, Math.PI * 2);
  ctx.fill();
  // Body & legs
  ctx.fillRect(38, 56, 12, 34);
  ctx.strokeStyle = '#ffffff';
  ctx.lineWidth = 6;
  ctx.beginPath();
  ctx.moveTo(42, 88);
  ctx.lineTo(32, 116);
  ctx.moveTo(46, 88);
  ctx.lineTo(56, 116);
  // Arm + white cane
  ctx.moveTo(48, 62);
  ctx.lineTo(64, 78);
  ctx.stroke();
  ctx.strokeStyle = '#f8fafc';
  ctx.lineWidth = 3.5;
  ctx.beginPath();
  ctx.moveTo(64, 78);
  ctx.lineTo(84, 118);
  ctx.stroke();
  ctx.strokeStyle = '#ef4444';
  ctx.beginPath();
  ctx.moveTo(79, 108);
  ctx.lineTo(84, 118);
  ctx.stroke();

  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = '#f8fafc';
  ctx.font = 'bold 24px "Plus Jakarta Sans", sans-serif';
  ctx.fillText('Jalur', 96, 44);
  ctx.fillText('Pemandu', 96, 72);
  ctx.fillStyle = '#fde047';
  ctx.fillText('Cerdas', 96, 100);

  // Header divider
  ctx.fillStyle = 'rgba(148, 163, 184, 0.35)';
  ctx.fillRect(20, 134, 216, 2);

  const features = [
    { label: 'Panduan Audio', sub: 'Suara Arah & Zona', type: 'audio', color: '#38bdf8' },
    { label: 'Getar (Haptik)', sub: 'Peringatan Tepi', type: 'haptic', color: '#38bdf8' },
    { label: 'Sensor Tekanan', sub: 'Deteksi Langkah', type: 'pressure', color: '#38bdf8' },
    { label: 'LED Guidance', sub: 'Pencahayaan Aktif', type: 'led', color: '#fde047' },
  ] as const;

  features.forEach((feat, idx) => {
    const ry = 166 + idx * 106;
    // Icon frame
    ctx.strokeStyle = feat.color;
    ctx.lineWidth = 3;
    ctx.fillStyle = 'rgba(15, 23, 42, 0.88)';
    ctx.fillRect(20, ry, 58, 58);
    ctx.strokeRect(20, ry, 58, 58);

    const cx = 49;
    const cy = ry + 29;
    ctx.strokeStyle = feat.color;
    ctx.fillStyle = feat.color;
    ctx.lineWidth = 2.6;

    if (feat.type === 'audio') {
      ctx.beginPath();
      ctx.moveTo(cx - 14, cy - 6);
      ctx.lineTo(cx - 6, cy - 6);
      ctx.lineTo(cx + 3, cy - 13);
      ctx.lineTo(cx + 3, cy + 13);
      ctx.lineTo(cx - 6, cy + 6);
      ctx.lineTo(cx - 14, cy + 6);
      ctx.closePath();
      ctx.fill();
      ctx.beginPath();
      ctx.arc(cx + 5, cy, 8, -0.7, 0.7);
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(cx + 6, cy, 14, -0.7, 0.7);
      ctx.stroke();
    } else if (feat.type === 'haptic') {
      ctx.beginPath();
      ctx.arc(cx, cy, 5, 0, Math.PI * 2);
      ctx.fill();
      ctx.beginPath();
      ctx.arc(cx, cy, 11, -0.8, 0.8);
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(cx, cy, 11, Math.PI - 0.8, Math.PI + 0.8);
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(cx, cy, 18, -0.7, 0.7);
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(cx, cy, 18, Math.PI - 0.7, Math.PI + 0.7);
      ctx.stroke();
    } else if (feat.type === 'pressure') {
      ctx.beginPath();
      ctx.arc(cx, cy + 4, 6, 0, Math.PI * 2);
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(cx, cy + 4, 13, Math.PI + 0.4, -0.4);
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(cx, cy - 19);
      ctx.lineTo(cx, cy - 6);
      ctx.moveTo(cx - 6, cy - 11);
      ctx.lineTo(cx, cy - 5);
      ctx.lineTo(cx + 6, cy - 11);
      ctx.stroke();
    } else {
      ctx.strokeRect(cx - 18, cy - 8, 36, 16);
      for (let d = -12; d <= 12; d += 8) {
        ctx.fillRect(cx + d - 2, cy - 3, 4, 6);
      }
    }

    ctx.fillStyle = '#f8fafc';
    ctx.font = 'bold 17px "Plus Jakarta Sans", sans-serif';
    ctx.fillText(feat.label, 90, ry + 20);
    ctx.fillStyle = '#94a3b8';
    ctx.font = '600 13px "DM Sans", sans-serif';
    ctx.fillText(feat.sub, 90, ry + 43);

    if (idx < features.length - 1) {
      ctx.fillStyle = 'rgba(148, 163, 184, 0.22)';
      ctx.fillRect(20, ry + 78, 216, 1.5);
    }
  });

  // Bottom warm-gold LED accent bar
  ctx.fillStyle = '#fde047';
  ctx.fillRect(20, 594, 216, 12);
  ctx.fillStyle = '#fef9c3';
  ctx.fillRect(26, 597, 204, 6);

  return finalizeTexture(canvas, maxAniso);
}

export function createConcretePavingTexture(
  maxAniso: number,
  repeatX = 4,
  repeatY = 48
): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext('2d')!;

  // Mortar joint base
  ctx.fillStyle = '#94a3b8';
  ctx.fillRect(0, 0, 256, 256);

  // Standard light-grey interlocking concrete paving blocks (running bond)
  const rows = 8;
  const cols = 4;
  const bh = 256 / rows;
  const bw = 256 / cols;
  const shades = ['#d5dce3', '#cfd7df', '#dce2e8', '#c8d1da'];

  for (let r = 0; r < rows; r++) {
    const offset = (r % 2) * (bw * 0.5);
    for (let c = -1; c <= cols; c++) {
      const x = c * bw + offset + 2;
      const y = r * bh + 2;
      const shade = shades[(r * 3 + c + 4) % shades.length];
      ctx.fillStyle = shade;
      ctx.fillRect(x, y, bw - 4, bh - 4);
      // Subtle bevel highlight
      ctx.fillStyle = 'rgba(255,255,255,0.28)';
      ctx.fillRect(x, y, bw - 4, 2);
    }
  }

  return finalizeTexture(canvas, maxAniso, repeatX, repeatY);
}

export function createSteelGratingTexture(maxAniso: number, repeatX = 1, repeatY = 40): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 128;
  canvas.height = 128;
  const ctx = canvas.getContext('2d')!;

  // Dark drainage channel below
  ctx.fillStyle = '#18202c';
  ctx.fillRect(0, 0, 128, 128);

  // Galvanized steel bearing bars
  ctx.fillStyle = '#cbd5e1';
  for (let x = 4; x < 128; x += 16) {
    ctx.fillRect(x, 0, 5, 128);
  }
  // Cross bars
  ctx.fillStyle = '#94a3b8';
  for (let y = 8; y < 128; y += 32) {
    ctx.fillRect(0, y, 128, 4);
  }
  // Outer steel frame angle
  ctx.fillStyle = '#e2e8f0';
  ctx.fillRect(0, 0, 6, 128);
  ctx.fillRect(122, 0, 6, 128);

  return finalizeTexture(canvas, maxAniso, repeatX, repeatY);
}

export function createAsphaltTexture(maxAniso: number): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 512;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = '#252c36';
  ctx.fillRect(0, 0, 512, 512);

  // Subtle tire-wear polishing tracks along carriageway
  const trackPositions = [110, 165, 345, 400];
  for (const tx of trackPositions) {
    const grad = ctx.createLinearGradient(tx - 24, 0, tx + 24, 0);
    grad.addColorStop(0, 'rgba(15, 23, 42, 0)');
    grad.addColorStop(0.5, 'rgba(12, 18, 28, 0.35)');
    grad.addColorStop(1, 'rgba(15, 23, 42, 0)');
    ctx.fillStyle = grad;
    ctx.fillRect(tx - 24, 0, 48, 512);
  }

  // Fine mineral aggregate speckle
  for (let i = 0; i < 4200; i++) {
    const x = (i * 97) % 512;
    const y = (i * 193) % 512;
    const shade = i % 3 === 0 ? 'rgba(255,255,255,0.055)' : 'rgba(0,0,0,0.09)';
    ctx.fillStyle = shade;
    ctx.fillRect(x, y, 2, 2);
  }

  return finalizeTexture(canvas, maxAniso, 6, 38);
}

export function createTerracottaRoofTexture(maxAniso: number): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = '#9a3412';
  ctx.fillRect(0, 0, 256, 256);

  // Horizontal overlapping genteng clay tile courses
  for (let y = 0; y < 256; y += 24) {
    ctx.fillStyle = '#b45309';
    ctx.fillRect(0, y, 256, 18);
    ctx.fillStyle = '#c2410c';
    ctx.fillRect(0, y + 2, 256, 12);
    ctx.fillStyle = 'rgba(0, 0, 0, 0.28)';
    ctx.fillRect(0, y + 18, 256, 6);
    for (let x = ((y / 24) % 2) * 16; x < 256; x += 32) {
      ctx.fillStyle = 'rgba(255,255,255,0.08)';
      ctx.fillRect(x + 2, y + 2, 14, 14);
      ctx.fillStyle = 'rgba(0,0,0,0.22)';
      ctx.fillRect(x, y, 2, 24);
    }
  }

  return finalizeTexture(canvas, maxAniso, 4, 3);
}

export function createBuildingFacadeTexture(
  maxAniso: number,
  variant: 'school' | 'school_3f' | 'ruko' | 'office' | 'residential'
): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 512;
  const ctx = canvas.getContext('2d')!;

  if (variant === 'school') {
    // Warm cream tropical school plaster + concrete structural bands (2 floors)
    ctx.fillStyle = '#fef3c7';
    ctx.fillRect(0, 0, 512, 512);
    // Ground floor stone wainscoting
    ctx.fillStyle = '#cbd5e1';
    ctx.fillRect(0, 424, 512, 88);
    // Floor slab divider
    ctx.fillStyle = '#c2410c';
    ctx.fillRect(0, 246, 512, 14);
    ctx.fillStyle = '#e2e8f0';
    ctx.fillRect(0, 232, 512, 16);

    // 2 floors of detailed glass classroom windows with frames & mullions
    for (const fy of [52, 290]) {
      for (let fx = 28; fx < 460; fx += 96) {
        ctx.fillStyle = '#475569';
        ctx.fillRect(fx, fy, 74, 108);
        const wGrad = ctx.createLinearGradient(fx, fy, fx + 74, fy + 108);
        wGrad.addColorStop(0, '#7dd3fc');
        wGrad.addColorStop(0.5, '#0284c7');
        wGrad.addColorStop(1, '#0c4a6e');
        ctx.fillStyle = wGrad;
        ctx.fillRect(fx + 5, fy + 5, 64, 98);
        ctx.fillStyle = '#e2e8f0';
        ctx.fillRect(fx + 35, fy + 4, 4, 100);
        ctx.fillRect(fx + 4, fy + 52, 66, 4);
        // Subtle sunlit sill shadow
        ctx.fillStyle = '#cbd5e1';
        ctx.fillRect(fx - 4, fy + 108, 82, 8);
      }
    }
  } else if (variant === 'school_3f') {
    // 3-story Indonesian modern school facade
    ctx.fillStyle = '#fef3c7';
    ctx.fillRect(0, 0, 512, 512);
    // Ground stone base
    ctx.fillStyle = '#94a3b8';
    ctx.fillRect(0, 466, 512, 46);
    // Three distinct floor tiers
    const floorBandY = [164, 336];
    for (const by of floorBandY) {
      ctx.fillStyle = '#c2410c';
      ctx.fillRect(0, by, 512, 10);
      ctx.fillStyle = '#f8fafc';
      ctx.fillRect(0, by - 10, 512, 10);
    }
    for (const fy of [28, 200, 368]) {
      for (let fx = 22; fx < 470; fx += 80) {
        ctx.fillStyle = '#334155';
        ctx.fillRect(fx, fy, 62, 92);
        const wGrad = ctx.createLinearGradient(fx, fy, fx + 62, fy + 92);
        wGrad.addColorStop(0, '#bae6fd');
        wGrad.addColorStop(0.5, '#0284c7');
        wGrad.addColorStop(1, '#082f49');
        ctx.fillStyle = wGrad;
        ctx.fillRect(fx + 4, fy + 4, 54, 84);
        ctx.fillStyle = '#f1f5f9';
        ctx.fillRect(fx + 29, fy + 4, 4, 84);
        ctx.fillRect(fx + 4, fy + 44, 54, 4);
        ctx.fillStyle = '#cbd5e1';
        ctx.fillRect(fx - 3, fy + 92, 68, 6);
      }
    }
  } else if (variant === 'ruko') {
    // Commercial 3-story Indonesian shophouse facade
    ctx.fillStyle = '#e2e8f0';
    ctx.fillRect(0, 0, 512, 512);
    // Vertical architectural pilaster accents
    ctx.fillStyle = '#cbd5e1';
    ctx.fillRect(0, 0, 18, 512);
    ctx.fillRect(494, 0, 18, 512);
    ctx.fillRect(248, 0, 16, 340);
    // Colored shop awning band + ground-floor glass storefront
    ctx.fillStyle = '#0f766e';
    ctx.fillRect(0, 340, 512, 32);
    ctx.fillStyle = '#facc15';
    ctx.fillRect(24, 346, 464, 6);
    ctx.fillStyle = '#1e293b';
    ctx.fillRect(24, 376, 464, 124);
    const shopGrad = ctx.createLinearGradient(34, 386, 234, 486);
    shopGrad.addColorStop(0, '#7dd3fc');
    shopGrad.addColorStop(1, '#0369a1');
    ctx.fillStyle = shopGrad;
    ctx.fillRect(34, 386, 200, 104);
    ctx.fillRect(268, 386, 210, 104);
    // Storefront glass door divider
    ctx.fillStyle = '#e2e8f0';
    ctx.fillRect(132, 386, 4, 104);
    ctx.fillRect(370, 386, 4, 104);
    // Upper floor windows + balconies
    for (const fy of [48, 194]) {
      ctx.fillStyle = '#94a3b8';
      ctx.fillRect(0, fy + 106, 512, 16);
      ctx.fillStyle = '#64748b';
      ctx.fillRect(0, fy + 122, 512, 4);
      for (let fx = 36; fx < 460; fx += 116) {
        ctx.fillStyle = '#334155';
        ctx.fillRect(fx, fy, 84, 96);
        const rGrad = ctx.createLinearGradient(fx, fy, fx + 84, fy + 96);
        rGrad.addColorStop(0, '#bae6fd');
        rGrad.addColorStop(0.5, '#0284c7');
        rGrad.addColorStop(1, '#0c4a6e');
        ctx.fillStyle = rGrad;
        ctx.fillRect(fx + 6, fy + 6, 72, 84);
        ctx.fillStyle = '#e2e8f0';
        ctx.fillRect(fx + 40, fy + 6, 4, 84);
        ctx.fillRect(fx + 6, fy + 48, 72, 4);
      }
    }
  } else if (variant === 'office') {
    // Modern curtain-wall glass & aluminum mullion office facade
    ctx.fillStyle = '#1e293b';
    ctx.fillRect(0, 0, 512, 512);
    for (let row = 0; row < 4; row++) {
      const y = 16 + row * 124;
      ctx.fillStyle = '#64748b';
      ctx.fillRect(0, y + 96, 512, 22);
      ctx.fillStyle = '#94a3b8';
      ctx.fillRect(0, y + 96, 512, 4);
      for (let col = 0; col < 4; col++) {
        const x = 14 + col * 124;
        const g = ctx.createLinearGradient(x, y, x + 106, y + 92);
        g.addColorStop(0, '#bae6fd');
        g.addColorStop(0.45, '#0284c7');
        g.addColorStop(1, '#082f49');
        ctx.fillStyle = g;
        ctx.fillRect(x, y, 106, 92);
        // Subtle vertical aluminum fin
        ctx.fillStyle = 'rgba(226, 232, 240, 0.35)';
        ctx.fillRect(x + 51, y, 4, 92);
      }
    }
  } else {
    // Warm residential wall & windows
    ctx.fillStyle = '#f8fafc';
    ctx.fillRect(0, 0, 512, 512);
    ctx.fillStyle = '#cbd5e1';
    ctx.fillRect(0, 440, 512, 72);
    ctx.fillStyle = '#e2e8f0';
    ctx.fillRect(0, 236, 512, 12);
    for (const fy of [68, 276]) {
      for (let fx = 48; fx < 440; fx += 140) {
        ctx.fillStyle = '#475569';
        ctx.fillRect(fx, fy, 92, 114);
        const resGrad = ctx.createLinearGradient(fx, fy, fx + 92, fy + 114);
        resGrad.addColorStop(0, '#bae6fd');
        resGrad.addColorStop(1, '#0284c7');
        ctx.fillStyle = resGrad;
        ctx.fillRect(fx + 6, fy + 6, 80, 102);
        ctx.fillStyle = '#f8fafc';
        ctx.fillRect(fx + 44, fy + 6, 4, 102);
        ctx.fillRect(fx + 6, fy + 54, 80, 4);
        ctx.fillStyle = '#94a3b8';
        ctx.fillRect(fx - 4, fy + 114, 100, 8);
      }
    }
  }

  return finalizeTexture(canvas, maxAniso);
}

export function createSpeedSignTexture(maxAniso: number): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext('2d')!;

  // Photoluminescent yellow-green backing plate
  ctx.fillStyle = '#fde047';
  ctx.fillRect(0, 0, 256, 256);
  ctx.strokeStyle = '#0f172a';
  ctx.lineWidth = 6;
  ctx.strokeRect(6, 6, 244, 244);

  // Red speed limit circle "20"
  ctx.fillStyle = '#ffffff';
  ctx.beginPath();
  ctx.arc(128, 100, 72, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#dc2626';
  ctx.lineWidth = 18;
  ctx.stroke();

  ctx.fillStyle = '#0f172a';
  ctx.font = 'bold 68px "Plus Jakarta Sans", sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('20', 128, 102);

  ctx.fillStyle = '#0f172a';
  ctx.font = 'bold 24px "Plus Jakarta Sans", sans-serif';
  ctx.fillText('ZONA SELAMAT', 128, 202);
  ctx.font = 'bold 20px "DM Sans", sans-serif';
  ctx.fillText('SEKOLAH · KM/J', 128, 230);

  return finalizeTexture(canvas, maxAniso);
}

export function createHalteSignTexture(maxAniso: number, title = 'HALTE SEKOLAH X'): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 128;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = '#0f294a';
  ctx.fillRect(0, 0, 512, 128);

  ctx.strokeStyle = '#38bdf8';
  ctx.lineWidth = 4;
  ctx.strokeRect(4, 4, 504, 120);

  // Bus icon square
  ctx.fillStyle = '#1e40af';
  ctx.fillRect(22, 24, 80, 80);
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(34, 34, 56, 36);
  ctx.fillStyle = '#0f294a';
  ctx.fillRect(40, 40, 44, 20);
  ctx.fillStyle = '#facc15';
  ctx.fillRect(38, 76, 12, 8);
  ctx.fillRect(74, 76, 12, 8);

  ctx.fillStyle = '#f8fafc';
  ctx.font = 'bold 38px "Plus Jakarta Sans", sans-serif';
  ctx.textBaseline = 'middle';
  ctx.fillText(title, 122, 64);

  return finalizeTexture(canvas, maxAniso);
}

export function createPsdSignTexture(maxAniso: number): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 96;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = '#062c22';
  ctx.fillRect(0, 0, 512, 96);

  ctx.fillStyle = '#10b981';
  ctx.fillRect(18, 22, 52, 52);
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 28px sans-serif';
  ctx.textBaseline = 'middle';
  ctx.fillText('<>', 24, 48);

  ctx.fillStyle = '#ecfdf5';
  ctx.font = 'bold 30px "Plus Jakarta Sans", sans-serif';
  ctx.fillText('Pintu Peron Otomatis', 88, 48);

  ctx.fillStyle = '#34d399';
  ctx.font = 'bold 26px sans-serif';
  ctx.fillText('>>>', 436, 48);

  return finalizeTexture(canvas, maxAniso);
}

export function createHelpCenterSignTexture(maxAniso: number): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 384;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = '#0f294a';
  ctx.fillRect(0, 0, 256, 384);
  ctx.strokeStyle = '#38bdf8';
  ctx.lineWidth = 6;
  ctx.strokeRect(6, 6, 244, 372);

  // Header
  ctx.fillStyle = '#0284c7';
  ctx.fillRect(14, 14, 228, 66);
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 24px "Plus Jakarta Sans", sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('PUSAT BANTUAN', 128, 44);
  ctx.fillStyle = '#bae6fd';
  ctx.font = '600 15px "DM Sans", sans-serif';
  ctx.fillText('INFO & PANDUAN SUARA', 128, 68);

  // Screen preview
  ctx.fillStyle = '#082f49';
  ctx.fillRect(24, 96, 208, 128);
  ctx.fillStyle = '#fde047';
  ctx.font = 'bold 20px "Plus Jakarta Sans", sans-serif';
  ctx.fillText('BUS & RUTE HALTE', 128, 136);
  ctx.fillStyle = '#e0f2fe';
  ctx.font = '600 16px "DM Sans", sans-serif';
  ctx.fillText('Tekan [E] untuk', 128, 170);
  ctx.fillText('Dengar Pengumuman', 128, 196);

  // Audio speaker grille
  ctx.fillStyle = '#1e293b';
  ctx.fillRect(42, 244, 172, 76);
  ctx.fillStyle = '#94a3b8';
  for (let y = 258; y <= 306; y += 12) {
    for (let x = 58; x <= 198; x += 14) {
      ctx.beginPath();
      ctx.arc(x, y, 2.5, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  ctx.fillStyle = '#38bdf8';
  ctx.font = 'bold 16px "DM Sans", sans-serif';
  ctx.fillText('BRAILLE & SUARA ID', 128, 352);

  return finalizeTexture(canvas, maxAniso);
}

export function createSchoolGateSignTexture(maxAniso: number): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 160;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = '#1e293b';
  ctx.fillRect(0, 0, 512, 160);
  ctx.strokeStyle = '#facc15';
  ctx.lineWidth = 6;
  ctx.strokeRect(8, 8, 496, 144);

  // Open book emblem
  ctx.fillStyle = '#facc15';
  ctx.beginPath();
  ctx.arc(82, 80, 42, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#1e293b';
  ctx.fillRect(58, 62, 22, 34);
  ctx.fillRect(84, 62, 22, 34);

  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 50px "Plus Jakarta Sans", sans-serif';
  ctx.textBaseline = 'middle';
  ctx.fillText('SEKOLAH X', 148, 68);
  ctx.fillStyle = '#93c5fd';
  ctx.font = '600 20px "DM Sans", sans-serif';
  ctx.fillText('ZONA SELAMAT SEKOLAH', 150, 114);

  return finalizeTexture(canvas, maxAniso);
}

export function createEmpathyPosterTexture(maxAniso: number): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 384;
  const ctx = canvas.getContext('2d')!;

  // Underwater ocean gradient
  const grad = ctx.createLinearGradient(0, 0, 0, 384);
  grad.addColorStop(0, '#7dd3fc');
  grad.addColorStop(0.28, '#0284c7');
  grad.addColorStop(1, '#082f49');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 256, 384);

  // Sun rays
  ctx.fillStyle = 'rgba(255,255,255,0.16)';
  ctx.beginPath();
  ctx.moveTo(90, 0);
  ctx.lineTo(170, 0);
  ctx.lineTo(220, 200);
  ctx.lineTo(40, 200);
  ctx.closePath();
  ctx.fill();

  // Seabird silhouette in sky
  ctx.strokeStyle = '#0f172a';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.moveTo(90, 46);
  ctx.quadraticCurveTo(116, 26, 134, 44);
  ctx.quadraticCurveTo(154, 24, 182, 42);
  ctx.stroke();

  // Sea turtle illustration
  ctx.fillStyle = '#15803d';
  ctx.beginPath();
  ctx.ellipse(134, 178, 44, 30, -0.2, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#22c55e';
  ctx.beginPath();
  ctx.arc(178, 160, 14, 0, Math.PI * 2);
  ctx.fill();
  // Flippers
  ctx.beginPath();
  ctx.ellipse(150, 144, 26, 10, 0.5, 0, Math.PI * 2);
  ctx.fill();
  ctx.beginPath();
  ctx.ellipse(115, 206, 22, 9, -0.4, 0, Math.PI * 2);
  ctx.fill();

  // Floating plastic bag hazard
  ctx.fillStyle = 'rgba(241, 245, 249, 0.72)';
  ctx.beginPath();
  ctx.arc(76, 196, 18, 0, Math.PI * 2);
  ctx.fill();

  // Dark scrim at bottom for slogan
  ctx.fillStyle = 'rgba(2, 6, 23, 0.78)';
  ctx.fillRect(0, 248, 256, 136);

  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 26px "Plus Jakarta Sans", sans-serif';
  ctx.fillText('SAMPAH KITA', 22, 290);
  ctx.fillStyle = '#fde047';
  ctx.fillText('MENGANCAM', 22, 322);
  ctx.fillStyle = '#ffffff';
  ctx.fillText('MEREKA', 22, 354);

  // Recycle icon
  ctx.fillStyle = '#22c55e';
  ctx.beginPath();
  ctx.arc(216, 344, 18, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 18px sans-serif';
  ctx.fillText('RVM', 197, 350);

  return finalizeTexture(canvas, maxAniso);
}

export function createLitterSignTexture(maxAniso: number): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 320;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = '#0f172a';
  ctx.fillRect(0, 0, 256, 320);
  ctx.strokeStyle = '#38bdf8';
  ctx.lineWidth = 6;
  ctx.strokeRect(6, 6, 244, 308);

  // Prohibition circle
  ctx.strokeStyle = '#ef4444';
  ctx.lineWidth = 14;
  ctx.beginPath();
  ctx.arc(128, 108, 64, 0, Math.PI * 2);
  ctx.stroke();

  ctx.fillStyle = '#f8fafc';
  ctx.fillRect(104, 86, 18, 42);
  ctx.fillRect(136, 98, 16, 28);

  ctx.beginPath();
  ctx.moveTo(82, 62);
  ctx.lineTo(174, 154);
  ctx.stroke();

  ctx.fillStyle = '#f8fafc';
  ctx.font = 'bold 24px "Plus Jakarta Sans", sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('DILARANG', 128, 214);
  ctx.fillText('MEMBUANG', 128, 244);
  ctx.fillStyle = '#fca5a5';
  ctx.fillText('SAMPAH', 128, 274);
  ctx.fillText('SEMBARANGAN', 128, 300);

  return finalizeTexture(canvas, maxAniso);
}

export function createWarningSignTexture(maxAniso: number): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext('2d')!;

  // Blue pedestrian crossing sign + yellow photoluminescent plate
  ctx.fillStyle = '#1d4ed8';
  ctx.fillRect(16, 12, 224, 148);
  ctx.strokeStyle = '#ffffff';
  ctx.lineWidth = 6;
  ctx.strokeRect(20, 16, 216, 140);

  // White triangle with crossing icon
  ctx.fillStyle = '#ffffff';
  ctx.beginPath();
  ctx.moveTo(128, 30);
  ctx.lineTo(202, 144);
  ctx.lineTo(54, 144);
  ctx.closePath();
  ctx.fill();

  ctx.fillStyle = '#0f172a';
  ctx.beginPath();
  ctx.arc(128, 74, 10, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillRect(122, 86, 12, 28);

  // Photoluminescent bottom plate
  ctx.fillStyle = '#fde047';
  ctx.fillRect(16, 170, 224, 74);
  ctx.fillStyle = '#0f172a';
  ctx.font = 'bold 26px "Plus Jakarta Sans", sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('HATI-HATI', 128, 202);
  ctx.fillText('PEJALAN KAKI', 128, 232);

  return finalizeTexture(canvas, maxAniso);
}

export function createBusLiveryTexture(maxAniso: number, corridor: string): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 128;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = '#1d4ed8';
  ctx.fillRect(0, 0, 512, 128);
  ctx.fillStyle = '#f8fafc';
  ctx.fillRect(0, 76, 512, 52);
  ctx.fillStyle = '#facc15';
  ctx.fillRect(0, 70, 512, 8);

  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 34px "Plus Jakarta Sans", sans-serif';
  ctx.fillText(`${corridor} · SEKOLAH X`, 26, 46);
  ctx.fillStyle = '#0f172a';
  ctx.font = '600 20px "DM Sans", sans-serif';
  ctx.fillText('TRANSIT RAMAH DISABILITAS · ZERO-GAP', 26, 108);

  return finalizeTexture(canvas, maxAniso);
}

export function createTotemCanvasUpdater(maxAniso: number): {
  texture: THREE.CanvasTexture;
  update: (eta1: number, eta2: number, timeLabel: string) => void;
} {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 440;
  const ctx = canvas.getContext('2d')!;
  const texture = finalizeTexture(canvas, maxAniso);

  const update = (eta1: number, eta2: number, timeLabel: string) => {
    ctx.fillStyle = '#0f172a';
    ctx.fillRect(0, 0, 256, 440);

    // Header
    ctx.fillStyle = '#1d4ed8';
    ctx.fillRect(10, 10, 236, 62);
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 24px "Plus Jakarta Sans", sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('Kedatangan Bus', 128, 48);

    // Row 1 - BRT 1 / Koridor 1
    ctx.fillStyle = '#1e293b';
    ctx.fillRect(14, 90, 228, 78);
    ctx.fillStyle = '#10b981';
    ctx.fillRect(14, 90, 96, 78);
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 22px "Plus Jakarta Sans", sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('BRT 1', 62, 136);
    ctx.textAlign = 'right';
    ctx.font = 'bold 22px "JetBrains Mono", monospace';
    ctx.fillStyle = '#fde047';
    ctx.fillText(eta1 === 0 ? 'TIBA' : `${eta1} dtk`, 228, 136);

    // Row 2 - BRT 2 / Koridor 2
    ctx.fillStyle = '#1e293b';
    ctx.fillRect(14, 184, 228, 78);
    ctx.fillStyle = '#f59e0b';
    ctx.fillRect(14, 184, 96, 78);
    ctx.fillStyle = '#0f172a';
    ctx.font = 'bold 22px "Plus Jakarta Sans", sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('BRT 2', 62, 230);
    ctx.textAlign = 'right';
    ctx.font = 'bold 22px "JetBrains Mono", monospace';
    ctx.fillStyle = '#ffffff';
    ctx.fillText(eta2 === 0 ? 'TIBA' : `${eta2} dtk`, 228, 230);

    // Row 3 - Info
    ctx.fillStyle = '#1e293b';
    ctx.fillRect(14, 278, 228, 66);
    ctx.fillStyle = '#38bdf8';
    ctx.textAlign = 'center';
    ctx.font = '600 18px "DM Sans", sans-serif';
    ctx.fillText('Akses Kursi Roda & Audio', 128, 316);

    // Footer clock
    ctx.fillStyle = '#020617';
    ctx.fillRect(14, 360, 228, 64);
    ctx.fillStyle = '#e2e8f0';
    ctx.font = 'bold 24px "JetBrains Mono", monospace';
    ctx.fillText(`${timeLabel} · 30°C`, 128, 400);

    texture.needsUpdate = true;
  };

  update(12, 8, '10:00');
  return { texture, update };
}

export function createContactShadowTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 128;
  canvas.height = 128;
  const ctx = canvas.getContext('2d')!;
  const grad = ctx.createRadialGradient(64, 64, 4, 64, 64, 60);
  grad.addColorStop(0, 'rgba(0, 0, 0, 0.52)');
  grad.addColorStop(0.55, 'rgba(0, 0, 0, 0.22)');
  grad.addColorStop(1, 'rgba(0, 0, 0, 0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 128, 128);
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export function createHeadlightBeamTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 128;
  canvas.height = 256;
  const ctx = canvas.getContext('2d')!;
  ctx.clearRect(0, 0, 128, 256);

  // Soft trapezoidal headlight beam fading from bottom (near vehicle) to top (far road)
  const beamGrad = ctx.createLinearGradient(0, 256, 0, 10);
  beamGrad.addColorStop(0.0, 'rgba(254, 249, 195, 0.9)');
  beamGrad.addColorStop(0.35, 'rgba(254, 240, 138, 0.45)');
  beamGrad.addColorStop(1.0, 'rgba(254, 240, 138, 0)');

  ctx.fillStyle = beamGrad;
  ctx.beginPath();
  ctx.moveTo(48, 256);
  ctx.lineTo(80, 256);
  ctx.lineTo(124, 16);
  ctx.lineTo(4, 16);
  ctx.closePath();
  ctx.fill();

  // Horizontal edge feathering
  const sideFade = ctx.createLinearGradient(0, 0, 128, 0);
  sideFade.addColorStop(0, 'rgba(0,0,0,1)');
  sideFade.addColorStop(0.22, 'rgba(0,0,0,0)');
  sideFade.addColorStop(0.78, 'rgba(0,0,0,0)');
  sideFade.addColorStop(1, 'rgba(0,0,0,1)');
  ctx.globalCompositeOperation = 'destination-out';
  ctx.fillStyle = sideFade;
  ctx.fillRect(0, 0, 128, 256);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export function createSchoolCourtTexture(maxAniso: number): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 384;
  const ctx = canvas.getContext('2d')!;

  // Outer green safety apron
  ctx.fillStyle = '#15803d';
  ctx.fillRect(0, 0, 512, 384);

  // Inner terracotta-orange multi-sport court surface
  const padX = 28;
  const padY = 24;
  const cw = 512 - padX * 2;
  const ch = 384 - padY * 2;
  ctx.fillStyle = '#ea580c';
  ctx.fillRect(padX, padY, cw, ch);

  // Subtle painted key lanes (blue contrast)
  ctx.fillStyle = '#1d4ed8';
  ctx.fillRect(padX, 384 / 2 - 42, 76, 84);
  ctx.fillRect(padX + cw - 76, 384 / 2 - 42, 76, 84);

  // Crisp white court boundary & markings
  ctx.strokeStyle = '#f8fafc';
  ctx.lineWidth = 4;
  ctx.strokeRect(padX, padY, cw, ch);

  // Halfway line
  ctx.beginPath();
  ctx.moveTo(256, padY);
  ctx.lineTo(256, padY + ch);
  ctx.stroke();

  // Center circle + inner jump circle
  ctx.beginPath();
  ctx.arc(256, 192, 42, 0, Math.PI * 2);
  ctx.stroke();
  ctx.fillStyle = '#1d4ed8';
  ctx.beginPath();
  ctx.arc(256, 192, 14, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  // Free-throw key boxes & semicircles
  ctx.strokeRect(padX, 192 - 42, 76, 84);
  ctx.strokeRect(padX + cw - 76, 192 - 42, 76, 84);
  ctx.beginPath();
  ctx.arc(padX + 76, 192, 30, -Math.PI / 2, Math.PI / 2);
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(padX + cw - 76, 192, 30, Math.PI / 2, (3 * Math.PI) / 2);
  ctx.stroke();

  // 3-point / futsal penalty arcs
  ctx.beginPath();
  ctx.arc(padX + 12, 192, 108, -1.18, 1.18);
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(padX + cw - 12, 192, 108, Math.PI - 1.18, Math.PI + 1.18);
  ctx.stroke();

  return finalizeTexture(canvas, maxAniso);
}

export function createRvmScreenTexture(maxAniso: number): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 192;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = '#082f49';
  ctx.fillRect(0, 0, 256, 192);
  ctx.strokeStyle = '#38bdf8';
  ctx.lineWidth = 5;
  ctx.strokeRect(4, 4, 248, 184);

  ctx.fillStyle = '#0284c7';
  ctx.fillRect(10, 10, 236, 42);
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 20px "Plus Jakarta Sans", sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('SMART RVM DAUR ULANG', 128, 38);

  // Recycle circle badge
  ctx.fillStyle = '#10b981';
  ctx.beginPath();
  ctx.arc(58, 106, 30, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 20px sans-serif';
  ctx.fillText('♻', 58, 114);

  ctx.textAlign = 'left';
  ctx.fillStyle = '#fde047';
  ctx.font = 'bold 22px "Plus Jakarta Sans", sans-serif';
  ctx.fillText('+15 POIN', 102, 96);
  ctx.fillStyle = '#e0f2fe';
  ctx.font = '600 15px "DM Sans", sans-serif';
  ctx.fillText('Botol Plastik & Kaleng', 102, 122);

  ctx.fillStyle = '#0f172a';
  ctx.fillRect(16, 146, 224, 30);
  ctx.fillStyle = '#4ade80';
  ctx.textAlign = 'center';
  ctx.font = 'bold 15px "Plus Jakarta Sans", sans-serif';
  ctx.fillText('TEKAN [E] UNTUK SETOR', 128, 166);

  return finalizeTexture(canvas, maxAniso);
}

export function createPelicanSignalTexture(
  maxAniso: number,
  signal: 'red' | 'green'
): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 128;
  canvas.height = 128;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = '#05080f';
  ctx.fillRect(0, 0, 128, 128);

  const color = signal === 'red' ? '#ef4444' : '#22c55e';
  const dimRing = signal === 'red' ? '#7f1d1d' : '#14532d';

  ctx.strokeStyle = dimRing;
  ctx.lineWidth = 6;
  ctx.beginPath();
  ctx.arc(64, 64, 54, 0, Math.PI * 2);
  ctx.stroke();

  ctx.fillStyle = color;
  // Head
  ctx.beginPath();
  ctx.arc(64, 30, 11, 0, Math.PI * 2);
  ctx.fill();

  if (signal === 'red') {
    // Standing pedestrian silhouette
    ctx.fillRect(54, 44, 20, 34);
    ctx.fillRect(46, 46, 6, 26);
    ctx.fillRect(76, 46, 6, 26);
    ctx.fillRect(54, 78, 8, 28);
    ctx.fillRect(66, 78, 8, 28);
  } else {
    // Striding pedestrian silhouette
    ctx.save();
    ctx.translate(64, 62);
    ctx.fillRect(-8, -18, 16, 30);
    ctx.rotate(-0.55);
    ctx.fillRect(-5, 8, 9, 28);
    ctx.rotate(1.1);
    ctx.fillRect(-4, 8, 9, 28);
    ctx.restore();
    // Arm swing
    ctx.save();
    ctx.translate(64, 48);
    ctx.rotate(0.6);
    ctx.fillRect(-4, 0, 7, 22);
    ctx.rotate(-1.2);
    ctx.fillRect(-3, 0, 7, 22);
    ctx.restore();
  }

  return finalizeTexture(canvas, maxAniso);
}

export function createWheelchairZoneTexture(maxAniso: number): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = '#1d4ed8';
  ctx.fillRect(0, 0, 256, 256);
  ctx.strokeStyle = '#ffffff';
  ctx.lineWidth = 10;
  ctx.strokeRect(10, 10, 236, 236);

  // Stylized wheelchair emblem in white
  ctx.fillStyle = '#ffffff';
  ctx.beginPath();
  ctx.arc(118, 62, 16, 0, Math.PI * 2);
  ctx.fill();

  ctx.strokeStyle = '#ffffff';
  ctx.lineWidth = 14;
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  ctx.beginPath();
  ctx.moveTo(114, 86);
  ctx.lineTo(114, 146);
  ctx.lineTo(166, 146);
  ctx.lineTo(182, 186);
  ctx.stroke();

  ctx.beginPath();
  ctx.arc(108, 158, 42, 0.35, Math.PI * 1.48);
  ctx.stroke();

  ctx.fillStyle = '#fde047';
  ctx.font = 'bold 20px "Plus Jakarta Sans", sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('AKSES KURSI RODA', 128, 228);

  return finalizeTexture(canvas, maxAniso);
}
