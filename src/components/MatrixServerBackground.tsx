import React, { useEffect, useRef } from 'react';

interface RainColumn {
  x: number;
  y: number;
  speed: number;
  chars: string[];
  hasDragonBall: boolean;
  dragonBallStars: number;
  dragonBallOffset: number;
  fontSize: number;
}

const STAR_LAYOUTS: Record<number, [number, number][]> = {
  1: [[0, 0]],
  2: [[-0.28, -0.15], [0.28, 0.15]],
  3: [[0, -0.32], [-0.28, 0.22], [0.28, 0.22]],
  4: [[-0.28, -0.28], [0.28, -0.28], [-0.28, 0.28], [0.28, 0.28]],
  5: [[0, 0], [-0.34, -0.3], [0.34, -0.3], [-0.34, 0.3], [0.34, 0.3]],
  6: [[0, 0], [0, -0.38], [0.36, -0.12], [0.22, 0.32], [-0.22, 0.32], [-0.36, -0.12]],
  7: [[0, 0], [0, -0.4], [0.35, -0.2], [0.35, 0.2], [0, 0.4], [-0.35, 0.2], [-0.35, -0.2]],
};

function drawStar(ctx: CanvasRenderingContext2D, cx: number, cy: number, outerR: number, innerR: number) {
  ctx.beginPath();
  for (let i = 0; i < 10; i++) {
    const angle = (Math.PI / 5) * i - Math.PI / 2;
    const r = i % 2 === 0 ? outerR : innerR;
    const x = cx + Math.cos(angle) * r;
    const y = cy + Math.sin(angle) * r;
    if (i === 0) ctx.moveTo(x, y);
    else ctx.lineTo(x, y);
  }
  ctx.closePath();
  ctx.fill();
}

function drawDragonBall(ctx: CanvasRenderingContext2D, x: number, y: number, radius: number, stars: number) {
  ctx.save();

  // Warm orange-amber aura around the Dragon Ball
  const aura = ctx.createRadialGradient(x, y, radius * 0.2, x, y, radius * 2.1);
  aura.addColorStop(0, 'rgba(255, 165, 0, 0.55)');
  aura.addColorStop(0.55, 'rgba(255, 115, 0, 0.22)');
  aura.addColorStop(1, 'rgba(255, 100, 0, 0)');
  ctx.fillStyle = aura;
  ctx.beginPath();
  ctx.arc(x, y, radius * 2.1, 0, Math.PI * 2);
  ctx.fill();

  // Crystal orange sphere gradient (classic DBZ Dragon Ball palette)
  const sphereGrad = ctx.createRadialGradient(
    x - radius * 0.32,
    y - radius * 0.32,
    radius * 0.1,
    x,
    y,
    radius
  );
  sphereGrad.addColorStop(0, '#fff3b0');
  sphereGrad.addColorStop(0.28, '#ffb703');
  sphereGrad.addColorStop(0.72, '#fb8500');
  sphereGrad.addColorStop(1, '#c2410c');

  ctx.fillStyle = sphereGrad;
  ctx.beginPath();
  ctx.arc(x, y, radius, 0, Math.PI * 2);
  ctx.fill();

  // Subtle dark-orange rim
  ctx.strokeStyle = 'rgba(255, 224, 102, 0.85)';
  ctx.lineWidth = 1;
  ctx.stroke();

  // Crimson-red stars inside the Dragon Ball
  ctx.fillStyle = '#dc2626';
  const coords = STAR_LAYOUTS[stars] || STAR_LAYOUTS[4];
  const starSize = stars === 1 ? radius * 0.38 : stars <= 4 ? radius * 0.22 : radius * 0.18;
  for (const [ox, oy] of coords) {
    drawStar(ctx, x + ox * radius, y + oy * radius, starSize, starSize * 0.44);
  }

  // Glossy specular reflection
  ctx.fillStyle = 'rgba(255, 255, 255, 0.65)';
  ctx.beginPath();
  ctx.ellipse(x - radius * 0.34, y - radius * 0.38, radius * 0.26, radius * 0.14, -Math.PI / 4, 0, Math.PI * 2);
  ctx.fill();

  ctx.restore();
}

function drawPublicServerArchitecture(ctx: CanvasRenderingContext2D, w: number, h: number, time: number) {
  ctx.save();

  // Perspective floor & ceiling grid in neon green
  const horizonY = h * 0.52;
  const centerX = w * 0.5;
  ctx.strokeStyle = 'rgba(0, 255, 65, 0.08)';
  ctx.lineWidth = 1;

  for (let i = -8; i <= 8; i++) {
    const spreadX = centerX + i * (w * 0.14);
    ctx.beginPath();
    ctx.moveTo(centerX + i * 24, horizonY);
    ctx.lineTo(spreadX, h);
    ctx.stroke();

    ctx.beginPath();
    ctx.moveTo(centerX + i * 24, horizonY);
    ctx.lineTo(spreadX, 0);
    ctx.stroke();
  }

  // Public Server Rack Towers flanking left, center, and right
  const racks = [
    { x: w * 0.03, y: h * 0.08, rw: Math.min(180, w * 0.14), rh: h * 0.84, bays: 16 },
    { x: w * 0.19, y: h * 0.14, rw: Math.min(145, w * 0.11), rh: h * 0.72, bays: 14 },
    { x: w * 0.5 - Math.min(190, w * 0.16) / 2, y: h * 0.1, rw: Math.min(190, w * 0.16), rh: h * 0.8, bays: 15 },
    { x: w * 0.81 - Math.min(145, w * 0.11), y: h * 0.14, rw: Math.min(145, w * 0.11), rh: h * 0.72, bays: 14 },
    { x: w * 0.97 - Math.min(180, w * 0.14), y: h * 0.08, rw: Math.min(180, w * 0.14), rh: h * 0.84, bays: 16 },
  ];

  racks.forEach((rack, rackIdx) => {
    // Outer chassis frame
    ctx.fillStyle = 'rgba(0, 25, 8, 0.42)';
    ctx.strokeStyle = 'rgba(0, 255, 65, 0.28)';
    ctx.lineWidth = 1.4;
    ctx.fillRect(rack.x, rack.y, rack.rw, rack.rh);
    ctx.strokeRect(rack.x, rack.y, rack.rw, rack.rh);

    // Top server rack crown / public node header
    ctx.fillStyle = 'rgba(0, 255, 65, 0.14)';
    ctx.fillRect(rack.x + 4, rack.y + 4, rack.rw - 8, 12);

    // Server rack blade slots (1U/2U units)
    const bayAreaY = rack.y + 22;
    const bayAreaH = rack.rh - 30;
    const slotH = bayAreaH / rack.bays;

    for (let b = 0; b < rack.bays; b++) {
      const sy = bayAreaY + b * slotH;
      ctx.strokeStyle = 'rgba(0, 255, 65, 0.14)';
      ctx.lineWidth = 0.8;
      ctx.strokeRect(rack.x + 6, sy + 2, rack.rw - 12, slotH - 5);

      // Blade drive vents
      ctx.fillStyle = 'rgba(0, 255, 65, 0.08)';
      ctx.fillRect(rack.x + 12, sy + 6, rack.rw * 0.45, Math.max(2, slotH - 13));

      // Blinking neon green server LEDs
      const pulse = Math.sin(time * 0.004 + rackIdx * 1.7 + b * 0.9);
      const ledActive = pulse > 0.15;
      ctx.fillStyle = ledActive ? 'rgba(0, 255, 65, 0.85)' : 'rgba(0, 255, 65, 0.2)';
      ctx.beginPath();
      ctx.arc(rack.x + rack.rw - 18, sy + slotH * 0.5, 2.2, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = pulse < -0.2 ? 'rgba(57, 255, 20, 0.85)' : 'rgba(0, 255, 65, 0.18)';
      ctx.beginPath();
      ctx.arc(rack.x + rack.rw - 26, sy + slotH * 0.5, 2.2, 0, Math.PI * 2);
      ctx.fill();
    }
  });

  // Public Server Backbone Bus Conduits connecting towers
  ctx.strokeStyle = 'rgba(0, 255, 65, 0.2)';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.moveTo(w * 0.03, h * 0.08);
  ctx.lineTo(w * 0.97, h * 0.08);
  ctx.moveTo(w * 0.03, h * 0.92);
  ctx.lineTo(w * 0.97, h * 0.92);
  ctx.stroke();

  ctx.restore();
}

export const MatrixServerBackground: React.FC = () => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const matrixChars = '012345678901011001アイウエオカキクケコサシスセソタチツテト0192837465';
    let columns: RainColumn[] = [];
    let animId = 0;

    const initColumns = (w: number, h: number) => {
      const colSpacing = 28;
      const count = Math.ceil(w / colSpacing);
      columns = [];
      for (let i = 0; i < count; i++) {
        const len = 14 + Math.floor(Math.random() * 14);
        const chars = Array.from({ length: len }, () => matrixChars[Math.floor(Math.random() * matrixChars.length)]);
        const hasDragonBall = i % 3 === 0 || Math.random() < 0.34;
        columns.push({
          x: i * colSpacing + 14,
          y: Math.random() * h - h * 0.5,
          speed: 1.3 + Math.random() * 2.1,
          chars,
          hasDragonBall,
          dragonBallStars: (i % 7) + 1,
          dragonBallOffset: Math.floor(Math.random() * 4),
          fontSize: 14,
        });
      }
    };

    const handleResize = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = window.innerWidth * dpr;
      canvas.height = window.innerHeight * dpr;
      canvas.style.width = `${window.innerWidth}px`;
      canvas.style.height = `${window.innerHeight}px`;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      initColumns(window.innerWidth, window.innerHeight);
    };

    handleResize();
    window.addEventListener('resize', handleResize);

    const renderFrame = (time: number) => {
      const w = window.innerWidth;
      const h = window.innerHeight;

      // Deep Matrix obsidian background
      ctx.fillStyle = '#020703';
      ctx.fillRect(0, 0, w, h);

      // Draw Public Server Racks architecture in neon green
      drawPublicServerArchitecture(ctx, w, h, time);

      // Draw Matrix rain columns + Dragon Balls inside the number streams
      ctx.font = '600 14px "JetBrains Mono", monospace';
      ctx.textAlign = 'center';

      for (const col of columns) {
        for (let j = 0; j < col.chars.length; j++) {
          const charY = col.y - j * 20;
          if (charY < -30 || charY > h + 30) continue;

          // Replace specific stream position with an authentic Dragon Ball
          if (col.hasDragonBall && j === col.dragonBallOffset) {
            drawDragonBall(ctx, col.x, charY - 4, 11, col.dragonBallStars);
            continue;
          }

          if (j === 0) {
            ctx.fillStyle = '#c8ffd4';
            ctx.shadowColor = '#00ff41';
            ctx.shadowBlur = 10;
          } else {
            const alpha = Math.max(0.08, 1 - j / col.chars.length) * 0.72;
            ctx.fillStyle = `rgba(0, 255, 65, ${alpha})`;
            ctx.shadowBlur = 0;
          }

          if (!prefersReducedMotion && Math.random() < 0.025) {
            col.chars[j] = matrixChars[Math.floor(Math.random() * matrixChars.length)];
          }
          ctx.fillText(col.chars[j], col.x, charY);
        }
        ctx.shadowBlur = 0;

        if (!prefersReducedMotion) {
          col.y += col.speed;
          if (col.y - col.chars.length * 20 > h + 40) {
            col.y = -40;
            col.dragonBallStars = ((col.dragonBallStars) % 7) + 1;
          }
        }
      }

      if (!prefersReducedMotion) {
        animId = requestAnimationFrame(renderFrame);
      }
    };

    animId = requestAnimationFrame(renderFrame);

    return () => {
      cancelAnimationFrame(animId);
      window.removeEventListener('resize', handleResize);
    };
  }, []);

  return (
    <canvas
      ref={canvasRef}
      aria-hidden="true"
      className="fixed inset-0 w-full h-full pointer-events-none z-0"
    />
  );
};
