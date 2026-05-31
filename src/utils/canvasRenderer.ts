import type { ArmillaryRotation, StarPosition, PlanetPosition } from '@shared/types';
import type { ArmillaryMechanism, StarChartEntry } from '@shared/ancient-astronomy-types';
import { CoordinateConverter } from '@/framework/coordinate-converter';
import { PrecessionModel } from '@/framework/precession-model';

const DEG_TO_RAD = Math.PI / 180;
const RAD_TO_DEG = 180 / Math.PI;

const COLORS = {
  bronze: {
    light: '#e4c9a8',
    main: '#d4a574',
    dark: '#8f5a2c',
    shadow: '#4a2e16'
  },
  star: {
    bright: '#ffffff',
    medium: '#f5f5f5',
    dim: '#a0a0a0'
  },
  planet: {
    Mercury: '#b0b0b0',
    Venus: '#e8c47a',
    Mars: '#c45c5c',
    Jupiter: '#d4a574',
    Saturn: '#e4c9a8'
  }
};

const TWENTY_EIGHT_MANSIONS = [
  { name: '角', ra: 195 }, { name: '亢', ra: 205 }, { name: '氐', ra: 215 },
  { name: '房', ra: 230 }, { name: '心', ra: 247 }, { name: '尾', ra: 255 },
  { name: '箕', ra: 270 }, { name: '斗', ra: 280 }, { name: '牛', ra: 300 },
  { name: '女', ra: 305 }, { name: '虚', ra: 320 }, { name: '危', ra: 325 },
  { name: '室', ra: 330 }, { name: '壁', ra: 345 }, { name: '奎', ra: 10 },
  { name: '娄', ra: 25 }, { name: '胃', ra: 35 }, { name: '昴', ra: 55 },
  { name: '毕', ra: 65 }, { name: '觜', ra: 80 }, { name: '参', ra: 85 },
  { name: '井', ra: 95 }, { name: '鬼', ra: 125 }, { name: '柳', ra: 130 },
  { name: '星', ra: 140 }, { name: '张', ra: 150 }, { name: '翼', ra: 165 },
  { name: '轸', ra: 180 }
];

const MANSION_GROUPS = [
  { start: 0, end: 7, color: '#4a8a4a', name: '青龙' },
  { start: 7, end: 14, color: '#4a4a8a', name: '玄武' },
  { start: 14, end: 21, color: '#8a8a4a', name: '白虎' },
  { start: 21, end: 28, color: '#8a4a4a', name: '朱雀' }
];

export function drawSkyBackground(ctx: CanvasRenderingContext2D, width: number, height: number): void {
  const gradient = ctx.createRadialGradient(
    width / 2, height / 2, 0,
    width / 2, height / 2, Math.max(width, height) * 0.7
  );
  gradient.addColorStop(0, '#0a1628');
  gradient.addColorStop(0.5, '#071020');
  gradient.addColorStop(1, '#02050a');

  ctx.fillStyle = gradient;
  ctx.fillRect(0, 0, width, height);

  ctx.globalAlpha = 0.03;
  for (let i = 0; i < 50; i++) {
    const x = Math.sin(i * 567.89) * 0.5 + 0.5;
    const y = Math.cos(i * 123.45) * 0.5 + 0.5;
    const radius = (Math.sin(i * 89.12) * 0.5 + 0.5) * 60 + 20;
    const nebulaGradient = ctx.createRadialGradient(x * width, y * height, 0, x * width, y * height, radius);
    const hue = (i * 37) % 60 + 200;
    nebulaGradient.addColorStop(0, `hsla(${hue}, 40%, 50%, 0.8)`);
    nebulaGradient.addColorStop(1, 'transparent');
    ctx.fillStyle = nebulaGradient;
    ctx.beginPath();
    ctx.arc(x * width, y * height, radius, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;
}

export function drawMilkyWay(ctx: CanvasRenderingContext2D, width: number, height: number, time: number): void {
  ctx.save();
  ctx.globalAlpha = 0.06;

  const centerX = width / 2;
  const centerY = height / 2;
  const rotation = time * 0.00002;

  ctx.translate(centerX, centerY);
  ctx.rotate(rotation);

  for (let i = 0; i < 5; i++) {
    const offset = (i - 2) * 30;
    const gradient = ctx.createLinearGradient(-width * 0.6, offset - 40, -width * 0.6, offset + 40);
    gradient.addColorStop(0, 'transparent');
    gradient.addColorStop(0.3, '#8899cc');
    gradient.addColorStop(0.5, '#aabbdd');
    gradient.addColorStop(0.7, '#8899cc');
    gradient.addColorStop(1, 'transparent');

    ctx.fillStyle = gradient;
    ctx.beginPath();
    ctx.ellipse(0, offset, width * 0.7, 25 + i * 8, 0, 0, Math.PI * 2);
    ctx.fill();
  }

  ctx.globalAlpha = 0.04;
  for (let i = 0; i < 80; i++) {
    const x = (Math.sin(i * 43.21) * 0.6) * width;
    const y = (Math.cos(i * 87.65) * 0.05) * height + (Math.sin(i * 12.34) - 0.5) * 60;
    const r = Math.sin(i * 23.45) * 3 + 4;
    ctx.fillStyle = '#aabbdd';
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();
  }

  ctx.restore();
}

export function drawFillerStars(ctx: CanvasRenderingContext2D, width: number, height: number, time: number): void {
  for (let i = 0; i < 200; i++) {
    const x = (Math.sin(i * 567.89) * 0.5 + 0.5) * width;
    const y = (Math.cos(i * 123.45) * 0.5 + 0.5) * height;
    const baseMag = 4 + (i % 3);
    const twinkle = Math.sin(time * 0.002 + i * 0.5) * 0.3 + 0.7;
    const size = Math.max(0.5, (6 - baseMag) * 0.5 * twinkle);

    ctx.globalAlpha = 0.6 * twinkle;
    ctx.fillStyle = COLORS.star.medium;
    ctx.beginPath();
    ctx.arc(x, y, size, 0, Math.PI * 2);
    ctx.fill();

    if (size > 1) {
      ctx.globalAlpha = 0.2 * twinkle;
      ctx.beginPath();
      ctx.arc(x, y, size * 2, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  ctx.globalAlpha = 1;
}

export function drawStars(ctx: CanvasRenderingContext2D, stars: StarPosition[], time: number): void {
  stars.forEach((star) => {
    const twinkle = Math.sin(time * 0.003 + star.ra * 0.01) * 0.3 + 0.7;
    const baseSize = Math.max(1, (5 - star.magnitude) * 1.2);
    const size = baseSize * twinkle;

    if (star.magnitude < 1.5) {
      ctx.save();
      ctx.globalAlpha = 0.15 * twinkle;
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 1;
      const spikeLen = size * 4;
      ctx.beginPath();
      ctx.moveTo(star.x - spikeLen, star.y);
      ctx.lineTo(star.x + spikeLen, star.y);
      ctx.moveTo(star.x, star.y - spikeLen);
      ctx.lineTo(star.x, star.y + spikeLen);
      ctx.stroke();

      ctx.globalAlpha = 0.08 * twinkle;
      const diagLen = size * 2.5;
      ctx.beginPath();
      ctx.moveTo(star.x - diagLen, star.y - diagLen);
      ctx.lineTo(star.x + diagLen, star.y + diagLen);
      ctx.moveTo(star.x + diagLen, star.y - diagLen);
      ctx.lineTo(star.x - diagLen, star.y + diagLen);
      ctx.stroke();
      ctx.restore();
    }

    if (star.magnitude < 2) {
      ctx.globalAlpha = 0.3 * twinkle;
      const glowGradient = ctx.createRadialGradient(star.x, star.y, 0, star.x, star.y, size * 3);
      glowGradient.addColorStop(0, '#ffffff');
      glowGradient.addColorStop(1, 'transparent');
      ctx.fillStyle = glowGradient;
      ctx.beginPath();
      ctx.arc(star.x, star.y, size * 3, 0, Math.PI * 2);
      ctx.fill();
    }

    ctx.globalAlpha = 0.9 * twinkle;
    ctx.fillStyle = star.magnitude < 1 ? COLORS.star.bright : COLORS.star.medium;
    ctx.beginPath();
    ctx.arc(star.x, star.y, size, 0, Math.PI * 2);
    ctx.fill();

    if (star.chineseName && star.magnitude < 1.5) {
      ctx.globalAlpha = 0.7;
      ctx.fillStyle = COLORS.bronze.light;
      ctx.font = '11px "Noto Serif SC", serif';
      ctx.textAlign = 'center';
      ctx.fillText(star.chineseName, star.x, star.y - size - 8);
    }
  });
  ctx.globalAlpha = 1;
}

export function drawPlanets(ctx: CanvasRenderingContext2D, planets: PlanetPosition[], planetData: Array<{ name: string }>, time: number): void {
  planets.forEach((planet, index) => {
    const planetName = planetData[index]?.name || 'Mercury';
    const color = COLORS.planet[planetName as keyof typeof COLORS.planet] || COLORS.planet.Mars;
    const size = Math.max(3, 8 - planet.magnitude * 0.8);

    ctx.globalAlpha = 0.4;
    const glowGradient = ctx.createRadialGradient(planet.x, planet.y, 0, planet.x, planet.y, size * 2.5);
    glowGradient.addColorStop(0, color);
    glowGradient.addColorStop(1, 'transparent');
    ctx.fillStyle = glowGradient;
    ctx.beginPath();
    ctx.arc(planet.x, planet.y, size * 2.5, 0, Math.PI * 2);
    ctx.fill();

    ctx.globalAlpha = 1;
    const planetGradient = ctx.createRadialGradient(
      planet.x - size * 0.3, planet.y - size * 0.3, 0,
      planet.x, planet.y, size
    );
    planetGradient.addColorStop(0, '#ffffff');
    planetGradient.addColorStop(0.3, color);
    planetGradient.addColorStop(1, '#333');
    ctx.fillStyle = planetGradient;
    ctx.beginPath();
    ctx.arc(planet.x, planet.y, size, 0, Math.PI * 2);
    ctx.fill();

    if (planetName === 'Saturn') {
      ctx.save();
      ctx.translate(planet.x, planet.y);
      ctx.rotate(20 * DEG_TO_RAD);
      ctx.globalAlpha = 0.6;
      ctx.strokeStyle = COLORS.bronze.light;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.ellipse(0, 0, size * 1.8, size * 0.5, 0, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    }

    ctx.globalAlpha = 0.8;
    ctx.fillStyle = COLORS.bronze.light;
    ctx.font = '10px "Noto Serif SC", serif';
    ctx.textAlign = 'center';
    ctx.fillText(planet.chineseName, planet.x, planet.y - size - 6);
  });
  ctx.globalAlpha = 1;
}

export function drawPoleStarIndicator(
  ctx: CanvasRenderingContext2D,
  centerX: number,
  centerY: number,
  scale: number,
  poleStarName: string,
  poleStarDec: number,
  time: number
): void {
  ctx.save();
  ctx.translate(centerX, centerY);

  const poleRadius = scale * 0.6 * 0.95;
  const offsetFromPole = 90 - poleStarDec;
  const indicatorRadius = (offsetFromPole / 90) * poleRadius;
  const pulse = Math.sin(time * 0.003) * 0.3 + 0.7;

  ctx.globalAlpha = 0.5 * pulse;
  ctx.strokeStyle = '#c45c5c';
  ctx.lineWidth = 1.5;
  ctx.setLineDash([6, 4]);
  ctx.beginPath();
  ctx.arc(0, -poleRadius + indicatorRadius, 8, 0, Math.PI * 2);
  ctx.stroke();
  ctx.setLineDash([]);

  ctx.globalAlpha = 0.7 * pulse;
  ctx.fillStyle = '#c45c5c';
  ctx.beginPath();
  ctx.arc(0, -poleRadius + indicatorRadius, 3, 0, Math.PI * 2);
  ctx.fill();

  ctx.globalAlpha = 0.8;
  ctx.fillStyle = COLORS.bronze.light;
  ctx.font = '9px "Noto Serif SC", serif';
  ctx.textAlign = 'center';
  ctx.fillText(`北极星: ${poleStarName}`, 0, -poleRadius + indicatorRadius - 14);

  ctx.restore();
}

export function drawTwentyEightMansions(
  ctx: CanvasRenderingContext2D,
  centerX: number,
  centerY: number,
  scale: number,
  lst: number
): void {
  ctx.save();
  ctx.translate(centerX, centerY);

  const radius = scale * 0.6 * 0.88;

  MANSION_GROUPS.forEach(group => {
    ctx.globalAlpha = 0.25;
    ctx.strokeStyle = group.color;
    ctx.lineWidth = 2;

    const startMansion = TWENTY_EIGHT_MANSIONS[group.start];
    const endMansion = TWENTY_EIGHT_MANSIONS[group.end - 1];

    let startAngle = (startMansion.ra - lst - 90) * DEG_TO_RAD;
    let endAngle = (endMansion.ra - lst - 90 + 12) * DEG_TO_RAD;

    if (endAngle < startAngle) endAngle += Math.PI * 2;

    ctx.beginPath();
    ctx.arc(0, 0, radius, startAngle, endAngle);
    ctx.stroke();
  });

  TWENTY_EIGHT_MANSIONS.forEach((mansion, i) => {
    const angle = (mansion.ra - lst - 90) * DEG_TO_RAD;
    const x = Math.cos(angle) * radius;
    const y = Math.sin(angle) * radius;

    let groupColor = '#886644';
    for (const group of MANSION_GROUPS) {
      if (i >= group.start && i < group.end) {
        groupColor = group.color;
        break;
      }
    }

    ctx.globalAlpha = 0.6;
    ctx.fillStyle = groupColor;
    ctx.beginPath();
    ctx.arc(x, y, 3, 0, Math.PI * 2);
    ctx.fill();

    ctx.globalAlpha = 0.5;
    ctx.fillStyle = COLORS.bronze.light;
    ctx.font = '8px "Noto Serif SC", serif';
    ctx.textAlign = 'center';
    const labelRadius = radius + 14;
    const lx = Math.cos(angle) * labelRadius;
    const ly = Math.sin(angle) * labelRadius;
    ctx.fillText(mansion.name, lx, ly);
  });

  ctx.restore();
}

export function drawArmillarySphere(
  ctx: CanvasRenderingContext2D,
  centerX: number,
  centerY: number,
  scale: number,
  rotation: ArmillaryRotation,
  time: number
): void {
  ctx.save();
  ctx.translate(centerX, centerY);

  const tilt = 23.4 * DEG_TO_RAD;
  const baseScale = scale * 0.6;

  drawSupportStructure(ctx, baseScale, time);

  ctx.save();
  ctx.rotate(rotation.meridianRing * DEG_TO_RAD);
  drawMeridianRing(ctx, baseScale);
  ctx.restore();

  ctx.save();
  ctx.rotate(tilt * 0.3);
  ctx.rotate(rotation.equatorialRing * DEG_TO_RAD);
  drawEquatorialRing(ctx, baseScale);
  drawDegreeMarkings(ctx, baseScale * 0.92, '#c48b4a');
  drawEquatorialGear(ctx, baseScale * 0.95, rotation.equatorialRing);
  ctx.restore();

  ctx.save();
  ctx.rotate(tilt);
  ctx.rotate(rotation.eclipticRing * DEG_TO_RAD);
  drawEclipticRing(ctx, baseScale);
  drawEclipticMarkings(ctx, baseScale * 0.88);
  ctx.restore();

  drawCelestialPoles(ctx, baseScale);

  ctx.save();
  ctx.rotate(tilt * 0.3);
  ctx.rotate(rotation.sightingTube * DEG_TO_RAD);
  drawSightingTube(ctx, baseScale);
  ctx.restore();

  drawGearConnections(ctx, baseScale, rotation);

  drawCenterSphere(ctx, baseScale * 0.15, time);

  ctx.restore();
}

function drawSupportStructure(ctx: CanvasRenderingContext2D, scale: number, time: number): void {
  const baseY = scale * 1.1;

  ctx.fillStyle = '#2d1b0d';
  ctx.strokeStyle = COLORS.bronze.dark;
  ctx.lineWidth = 3;

  ctx.beginPath();
  ctx.moveTo(-scale * 0.8, baseY);
  ctx.lineTo(-scale * 0.6, baseY + scale * 0.2);
  ctx.lineTo(scale * 0.6, baseY + scale * 0.2);
  ctx.lineTo(scale * 0.8, baseY);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  ctx.save();
  ctx.globalAlpha = 0.4;
  ctx.strokeStyle = COLORS.bronze.main;
  ctx.lineWidth = 1;
  for (let i = 0; i < 12; i++) {
    const x = -scale * 0.55 + i * (scale * 0.1);
    ctx.beginPath();
    ctx.moveTo(x, baseY + 2);
    ctx.lineTo(x, baseY + scale * 0.18);
    ctx.stroke();
  }
  ctx.restore();

  ctx.strokeStyle = COLORS.bronze.main;
  ctx.lineWidth = 2;
  for (let i = 0; i < 4; i++) {
    const angle = (-60 + i * 40) * DEG_TO_RAD;
    const x1 = Math.cos(angle) * scale * 0.7;
    const y1 = Math.sin(angle) * scale * 0.7;
    ctx.beginPath();
    ctx.moveTo(x1, y1);
    ctx.lineTo(x1 * 0.25, baseY);
    ctx.stroke();
  }

  const dragonPositions = [
    { angle: -70, flipX: 1 },
    { angle: 70, flipX: -1 }
  ];
  dragonPositions.forEach(({ angle, flipX }) => {
    const rad = angle * DEG_TO_RAD;
    const x = Math.cos(rad) * scale * 0.75;
    const y = Math.sin(rad) * scale * 0.75;

    ctx.save();
    ctx.translate(x, y);
    ctx.scale(flipX, 1);

    ctx.fillStyle = COLORS.bronze.dark;
    ctx.beginPath();
    ctx.ellipse(0, 0, 10, 7, 0, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = COLORS.bronze.main;
    ctx.beginPath();
    ctx.moveTo(-6, 0);
    ctx.quadraticCurveTo(-14, -4, -10, -8);
    ctx.quadraticCurveTo(-6, -4, -6, 0);
    ctx.fill();

    ctx.fillStyle = COLORS.bronze.light;
    ctx.beginPath();
    ctx.arc(-2, -2, 2, 0, Math.PI * 2);
    ctx.fill();

    ctx.restore();
  });

  ctx.save();
  ctx.globalAlpha = 0.15;
  ctx.strokeStyle = COLORS.bronze.light;
  ctx.lineWidth = 1;
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2;
    const r = scale * 0.15;
    const cx = Math.cos(a) * r;
    const cy = Math.sin(a) * r + baseY + scale * 0.1;
    ctx.beginPath();
    ctx.arc(cx, cy, 3, 0, Math.PI * 2);
    ctx.stroke();
  }
  ctx.restore();
}

function drawMeridianRing(ctx: CanvasRenderingContext2D, scale: number): void {
  const gradient = ctx.createRadialGradient(0, 0, scale * 0.9, 0, 0, scale * 1.0);
  gradient.addColorStop(0, 'transparent');
  gradient.addColorStop(0.5, COLORS.bronze.main);
  gradient.addColorStop(1, COLORS.bronze.dark);

  ctx.strokeStyle = gradient;
  ctx.lineWidth = 6;
  ctx.beginPath();
  ctx.ellipse(0, 0, scale * 0.95, scale * 0.95 * 0.3, 0, 0, Math.PI * 2);
  ctx.stroke();

  ctx.strokeStyle = COLORS.bronze.light;
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.ellipse(0, 0, scale * 0.96, scale * 0.96 * 0.3, 0, 0, Math.PI * 2);
  ctx.stroke();

  ctx.save();
  ctx.globalAlpha = 0.4;
  ctx.fillStyle = COLORS.bronze.light;
  ctx.font = '8px "Noto Serif SC", serif';
  ctx.textAlign = 'center';
  for (let i = 0; i < 12; i++) {
    const angle = (i * 30 - 90) * DEG_TO_RAD;
    const r = scale * 0.95;
    const x = Math.cos(angle) * r;
    const y = Math.sin(angle) * r * 0.3;
    if (i % 3 === 0) {
      ctx.fillText(`${i * 30}°`, x, y - 6);
    }
  }
  ctx.restore();
}

function drawEquatorialRing(ctx: CanvasRenderingContext2D, scale: number): void {
  ctx.strokeStyle = COLORS.bronze.main;
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.arc(0, 0, scale * 0.9, 0, Math.PI * 2);
  ctx.stroke();

  ctx.strokeStyle = COLORS.bronze.light;
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.arc(0, 0, scale * 0.91, 0, Math.PI * 2);
  ctx.stroke();

  ctx.strokeStyle = COLORS.bronze.dark;
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.arc(0, 0, scale * 0.89, 0, Math.PI * 2);
  ctx.stroke();

  ctx.save();
  ctx.globalAlpha = 0.3;
  for (let i = 0; i < 360; i += 5) {
    const angle = i * DEG_TO_RAD;
    const innerR = scale * 0.89;
    const outerR = i % 15 === 0 ? scale * 0.91 : scale * 0.9;
    ctx.strokeStyle = COLORS.bronze.light;
    ctx.lineWidth = i % 15 === 0 ? 1.5 : 0.5;
    ctx.beginPath();
    ctx.moveTo(Math.cos(angle) * innerR, Math.sin(angle) * innerR);
    ctx.lineTo(Math.cos(angle) * outerR, Math.sin(angle) * outerR);
    ctx.stroke();
  }
  ctx.restore();
}

function drawEclipticRing(ctx: CanvasRenderingContext2D, scale: number): void {
  ctx.strokeStyle = COLORS.bronze.main;
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.arc(0, 0, scale * 0.85, 0, Math.PI * 2);
  ctx.stroke();

  ctx.strokeStyle = '#c45c5c';
  ctx.lineWidth = 2;
  ctx.setLineDash([8, 4]);
  ctx.beginPath();
  ctx.arc(0, 0, scale * 0.85, 0, Math.PI * 2);
  ctx.stroke();
  ctx.setLineDash([]);
}

function drawDegreeMarkings(ctx: CanvasRenderingContext2D, radius: number, color: string): void {
  ctx.fillStyle = color;
  ctx.font = '10px "Noto Serif SC", serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';

  for (let i = 0; i < 24; i++) {
    const angle = (i * 15 - 90) * DEG_TO_RAD;
    const x = Math.cos(angle) * radius;
    const y = Math.sin(angle) * radius;

    if (i % 6 === 0) {
      ctx.fillText(`${i * 15}°`, x, y);
    } else {
      ctx.beginPath();
      ctx.arc(x, y, 1.5, 0, Math.PI * 2);
      ctx.fill();
    }
  }
}

function drawEclipticMarkings(ctx: CanvasRenderingContext2D, radius: number): void {
  const signs = ['白羊', '金牛', '双子', '巨蟹', '狮子', '处女', '天秤', '天蝎', '人马', '摩羯', '宝瓶', '双鱼'];

  ctx.fillStyle = '#c45c5c';
  ctx.font = '9px "Noto Serif SC", serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';

  signs.forEach((sign, i) => {
    const angle = (i * 30 - 90) * DEG_TO_RAD;
    const x = Math.cos(angle) * radius;
    const y = Math.sin(angle) * radius;
    ctx.fillText(sign, x, y);
  });
}

function drawCelestialPoles(ctx: CanvasRenderingContext2D, scale: number): void {
  const northPoleY = -scale * 0.95;
  const southPoleY = scale * 0.95;

  ctx.fillStyle = COLORS.bronze.light;
  ctx.beginPath();
  ctx.arc(0, northPoleY, 6, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = COLORS.bronze.main;
  ctx.beginPath();
  ctx.arc(0, southPoleY, 6, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = COLORS.bronze.light;
  ctx.font = '10px "Noto Serif SC", serif';
  ctx.textAlign = 'center';
  ctx.fillText('北极', 0, northPoleY - 12);
  ctx.fillText('南极', 0, southPoleY + 18);
}

function drawSightingTube(ctx: CanvasRenderingContext2D, scale: number): void {
  const tubeLength = scale * 0.75;
  const tubeWidth = 8;

  ctx.save();

  ctx.fillStyle = COLORS.bronze.dark;
  ctx.strokeStyle = COLORS.bronze.main;
  ctx.lineWidth = 2;

  ctx.beginPath();
  ctx.roundRect(-tubeWidth / 2, -tubeLength, tubeWidth, tubeLength * 2, 3);
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = COLORS.bronze.light;
  ctx.font = '9px "Noto Serif SC", serif';
  ctx.textAlign = 'center';
  ctx.fillText('窥', 0, -tubeLength + 15);
  ctx.fillText('管', 0, tubeLength - 12);

  ctx.fillStyle = '#0a1628';
  ctx.beginPath();
  ctx.arc(0, -tubeLength, 3, 0, Math.PI * 2);
  ctx.fill();

  ctx.restore();
}

function drawCenterSphere(ctx: CanvasRenderingContext2D, radius: number, time: number): void {
  const gradient = ctx.createRadialGradient(
    -radius * 0.3, -radius * 0.3, 0,
    0, 0, radius
  );
  gradient.addColorStop(0, '#4a90d9');
  gradient.addColorStop(0.5, '#2d5a8a');
  gradient.addColorStop(0.8, '#1a3a5c');
  gradient.addColorStop(1, '#0a1628');

  ctx.fillStyle = gradient;
  ctx.beginPath();
  ctx.arc(0, 0, radius, 0, Math.PI * 2);
  ctx.fill();

  ctx.save();
  ctx.rotate(time * 0.0001);
  ctx.fillStyle = '#3a7a3a';
  ctx.globalAlpha = 0.6;
  ctx.beginPath();
  ctx.ellipse(0, 0, radius * 0.7, radius * 0.3, 0.3, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  ctx.globalAlpha = 1;
}

export function drawConstellationLines(
  ctx: CanvasRenderingContext2D,
  stars: StarPosition[],
  constellations: Array<{ stars: number[]; name: string }>
): void {
  ctx.strokeStyle = 'rgba(212, 165, 116, 0.2)';
  ctx.lineWidth = 1;

  constellations.forEach(constellation => {
    ctx.beginPath();
    constellation.stars.forEach((starIndex, i) => {
      const star = stars[starIndex];
      if (star) {
        if (i === 0) {
          ctx.moveTo(star.x, star.y);
        } else {
          ctx.lineTo(star.x, star.y);
        }
      }
    });
    ctx.stroke();
  });
}

function drawEquatorialGear(ctx: CanvasRenderingContext2D, radius: number, rotation: number): void {
  ctx.save();

  const gearRadius = radius + 8;
  const toothCount = 72;
  const toothHeight = 6;

  ctx.strokeStyle = COLORS.bronze.dark;
  ctx.fillStyle = COLORS.bronze.main;
  ctx.lineWidth = 2;

  ctx.beginPath();
  for (let i = 0; i < toothCount; i++) {
    const angle = (i / toothCount) * Math.PI * 2;
    const innerR = gearRadius - toothHeight / 2;
    const outerR = gearRadius + toothHeight / 2;

    const x1 = Math.cos(angle - 0.02) * innerR;
    const y1 = Math.sin(angle - 0.02) * innerR;
    const x2 = Math.cos(angle - 0.02) * outerR;
    const y2 = Math.sin(angle - 0.02) * outerR;
    const x3 = Math.cos(angle + 0.02) * outerR;
    const y3 = Math.sin(angle + 0.02) * outerR;
    const x4 = Math.cos(angle + 0.02) * innerR;
    const y4 = Math.sin(angle + 0.02) * innerR;

    ctx.moveTo(x1, y1);
    ctx.lineTo(x2, y2);
    ctx.lineTo(x3, y3);
    ctx.lineTo(x4, y4);
    ctx.closePath();
  }
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = COLORS.bronze.light;
  ctx.font = 'bold 10px "Noto Serif SC", serif';
  ctx.textAlign = 'center';
  ctx.fillText('赤道传动', 0, -gearRadius - 15);

  ctx.restore();
}

function drawGearConnections(ctx: CanvasRenderingContext2D, scale: number, rotation: ArmillaryRotation): void {
  const connectionPoints = [
    { angle: -60, label: '子午' },
    { angle: 60, label: '黄道' }
  ];

  connectionPoints.forEach(({ angle, label }) => {
    const rad = angle * DEG_TO_RAD;
    const startR = scale * 0.9;
    const endR = scale * 1.05;

    const x1 = Math.cos(rad) * startR;
    const y1 = Math.sin(rad) * startR;
    const x2 = Math.cos(rad) * endR;
    const y2 = Math.sin(rad) * endR;

    ctx.strokeStyle = COLORS.bronze.dark;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(x1, y1);
    ctx.lineTo(x2, y2);
    ctx.stroke();

    ctx.fillStyle = COLORS.bronze.main;
    ctx.beginPath();
    ctx.arc(x2, y2, 6, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = COLORS.bronze.light;
    ctx.font = '9px "Noto Serif SC", serif';
    ctx.textAlign = 'center';
    ctx.fillText(label + '轴', x2, y2 + 18);
  });

  const linkageAngle = rotation.equatorialRing * 0.5 * DEG_TO_RAD;
  const linkageX = Math.cos(linkageAngle) * scale * 0.7;
  const linkageY = Math.sin(linkageAngle) * scale * 0.3;

  ctx.strokeStyle = 'rgba(196, 92, 92, 0.6)';
  ctx.lineWidth = 2;
  ctx.setLineDash([4, 4]);
  ctx.beginPath();
  ctx.moveTo(0, 0);
  ctx.lineTo(linkageX, linkageY);
  ctx.stroke();
  ctx.setLineDash([]);

  ctx.fillStyle = '#c45c5c';
  ctx.beginPath();
  ctx.arc(linkageX, linkageY, 4, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = COLORS.bronze.light;
  ctx.font = '8px "Noto Serif SC", serif';
  ctx.textAlign = 'center';
  ctx.fillText('联动', linkageX, linkageY + 12);
}

export function drawArmillarySphereWithMechanism(
  ctx: CanvasRenderingContext2D,
  centerX: number,
  centerY: number,
  scale: number,
  mechanism: ArmillaryMechanism,
  time: number
): void {
  ctx.save();
  ctx.translate(centerX, centerY);

  const tilt = 23.4 * DEG_TO_RAD;
  const baseScale = scale * 0.6;

  drawSupportStructure(ctx, baseScale, time);

  const meridianAngle = mechanism.rings.meridian?.angle ?? 0;
  const equatorialAngle = mechanism.rings.equatorial?.angle ?? 0;
  const eclipticAngle = mechanism.rings.ecliptic?.angle ?? 0;
  const sightingTubeAngle = mechanism.rings.sightingTube?.angle ?? 0;

  ctx.save();
  ctx.rotate(meridianAngle * DEG_TO_RAD);
  drawMeridianRing(ctx, baseScale);
  drawRingAngleIndicator(ctx, baseScale * 1.05, meridianAngle, '子午环', '#d4a574');
  ctx.restore();

  ctx.save();
  ctx.rotate(tilt * 0.3);
  ctx.rotate(equatorialAngle * DEG_TO_RAD);
  drawEquatorialRing(ctx, baseScale);
  drawDegreeMarkings(ctx, baseScale * 0.92, '#c48b4a');
  drawEquatorialGear(ctx, baseScale * 0.95, equatorialAngle);
  drawRingAngleIndicator(ctx, baseScale * 1.02, equatorialAngle, '赤道环', '#e4c9a8');
  ctx.restore();

  ctx.save();
  ctx.rotate(tilt);
  ctx.rotate(eclipticAngle * DEG_TO_RAD);
  drawEclipticRing(ctx, baseScale);
  drawEclipticMarkings(ctx, baseScale * 0.88);
  drawRingAngleIndicator(ctx, baseScale * 0.97, eclipticAngle, '黄道环', '#c45c5c');
  ctx.restore();

  drawCelestialPoles(ctx, baseScale);

  ctx.save();
  ctx.rotate(tilt * 0.3);
  ctx.rotate(sightingTubeAngle * DEG_TO_RAD);
  drawSightingTube(ctx, baseScale);
  drawRingAngleIndicator(ctx, baseScale * 0.82, sightingTubeAngle, '窥管', '#8f5a2c');
  ctx.restore();

  drawGearConnectionsWithMechanism(ctx, baseScale, mechanism);

  drawCenterSphere(ctx, baseScale * 0.15, time);

  drawLinkageVisualization(ctx, baseScale, mechanism, time);

  ctx.restore();
}

function drawRingAngleIndicator(
  ctx: CanvasRenderingContext2D,
  radius: number,
  angle: number,
  label: string,
  color: string
): void {
  const rad = (-90 + angle) * DEG_TO_RAD;
  const x = Math.cos(rad) * radius;
  const y = Math.sin(rad) * radius * 0.3;

  ctx.save();
  ctx.globalAlpha = 0.8;
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.arc(x, y, 4, 0, Math.PI * 2);
  ctx.fill();

  ctx.globalAlpha = 0.6;
  ctx.fillStyle = '#ffffff';
  ctx.font = '8px "Noto Serif SC", serif';
  ctx.textAlign = 'center';
  ctx.fillText(`${label}: ${angle.toFixed(1)}°`, x, y - 8);
  ctx.restore();
}

function drawGearConnectionsWithMechanism(
  ctx: CanvasRenderingContext2D,
  scale: number,
  mechanism: ArmillaryMechanism
): void {
  mechanism.linkages.forEach((linkage, index) => {
    const sourceAngle = (linkage.sourceAngle) * DEG_TO_RAD;
    const targetAngle = (linkage.targetAngle) * DEG_TO_RAD;

    const startR = scale * 0.85;
    const endR = scale * 0.9;

    const x1 = Math.cos(sourceAngle - Math.PI / 2) * startR;
    const y1 = Math.sin(sourceAngle - Math.PI / 2) * startR * 0.3;
    const x2 = Math.cos(targetAngle - Math.PI / 2) * endR;
    const y2 = Math.sin(targetAngle - Math.PI / 2) * endR * 0.3;

    ctx.save();
    ctx.globalAlpha = 0.4 + (linkage.ratio > 1 ? 0.3 : 0);
    ctx.strokeStyle = linkage.ratio > 1 ? '#c45c5c' : '#8f5a2c';
    ctx.lineWidth = 2;
    ctx.setLineDash([3, 3]);
    ctx.beginPath();
    ctx.moveTo(x1, y1);
    ctx.lineTo(x2, y2);
    ctx.stroke();
    ctx.setLineDash([]);

    ctx.globalAlpha = 0.7;
    ctx.fillStyle = linkage.ratio > 1 ? '#c45c5c' : '#d4a574';
    ctx.beginPath();
    ctx.arc(x2, y2, 3, 0, Math.PI * 2);
    ctx.fill();

    if (index < 2) {
      ctx.globalAlpha = 0.5;
      ctx.fillStyle = '#e4c9a8';
      ctx.font = '7px "Noto Serif SC", serif';
      ctx.textAlign = 'center';
      ctx.fillText(`${linkage.ratio.toFixed(1)}x`, (x1 + x2) / 2, (y1 + y2) / 2 - 5);
    }
    ctx.restore();
  });
}

function drawLinkageVisualization(
  ctx: CanvasRenderingContext2D,
  scale: number,
  mechanism: ArmillaryMechanism,
  time: number
): void {
  const pulse = Math.sin(time * 0.005) * 0.3 + 0.7;

  ctx.save();
  ctx.globalAlpha = 0.3 * pulse;
  ctx.strokeStyle = '#c45c5c';
  ctx.lineWidth = 1;

  mechanism.linkages.forEach(linkage => {
    const midAngle = (linkage.sourceAngle + linkage.targetAngle) / 2 * DEG_TO_RAD - Math.PI / 2;
    const midR = scale * (0.8 + Math.abs(linkage.ratio - 1) * 0.1);
    const mx = Math.cos(midAngle) * midR;
    const my = Math.sin(midAngle) * midR * 0.3;

    ctx.beginPath();
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * Math.PI * 2 + time * 0.002;
      const r = 5 + Math.sin(time * 0.01 + i) * 2;
      const px = mx + Math.cos(a) * r;
      const py = my + Math.sin(a) * r * 0.3;
      if (i === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    }
    ctx.closePath();
    ctx.stroke();
  });

  ctx.restore();
}

export function drawStarsWithPrecession(
  ctx: CanvasRenderingContext2D,
  stars: StarChartEntry[],
  centerX: number,
  centerY: number,
  scale: number,
  time: number,
  epoch: string = 'J2000'
): void {
  const poleRadius = scale * 0.6 * 0.95;

  stars.forEach((entry) => {
    const ra = entry.equatorial.ra;
    const dec = entry.equatorial.dec;
    const lst = (time * 0.0001 * 360) % 360;
    const ha = (lst - ra + 360) % 360;

    const az = (ha - 90) * DEG_TO_RAD;
    const alt = dec * DEG_TO_RAD;

    const r = (90 - dec) / 90 * poleRadius;
    const x = centerX + Math.cos(az) * r;
    const y = centerY + Math.sin(az) * r * 0.3;

    const twinkle = Math.sin(time * 0.003 + entry.ra * 0.01) * 0.3 + 0.7;
    const baseSize = Math.max(0.8, (5 - entry.magnitude) * 1.2);
    const size = baseSize * twinkle;

    if (entry.magnitude < 1.5) {
      ctx.save();
      ctx.globalAlpha = 0.15 * twinkle;
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 1;
      const spikeLen = size * 4;
      ctx.beginPath();
      ctx.moveTo(x - spikeLen, y);
      ctx.lineTo(x + spikeLen, y);
      ctx.moveTo(x, y - spikeLen);
      ctx.lineTo(x, y + spikeLen);
      ctx.stroke();
      ctx.restore();
    }

    if (entry.magnitude < 2) {
      ctx.globalAlpha = 0.3 * twinkle;
      const glowGradient = ctx.createRadialGradient(x, y, 0, x, y, size * 3);
      glowGradient.addColorStop(0, entry.color || '#ffffff');
      glowGradient.addColorStop(1, 'transparent');
      ctx.fillStyle = glowGradient;
      ctx.beginPath();
      ctx.arc(x, y, size * 3, 0, Math.PI * 2);
      ctx.fill();
    }

    ctx.globalAlpha = 0.9 * twinkle;
    ctx.fillStyle = entry.magnitude < 1 ? COLORS.star.bright : (entry.color || COLORS.star.medium);
    ctx.beginPath();
    ctx.arc(x, y, size, 0, Math.PI * 2);
    ctx.fill();

    if (entry.chineseName && entry.magnitude < 1.8) {
      ctx.globalAlpha = 0.75;
      ctx.fillStyle = COLORS.bronze.light;
      ctx.font = '10px "Noto Serif SC", serif';
      ctx.textAlign = 'center';
      ctx.fillText(entry.chineseName, x, y - size - 8);
    }

    if (entry.isPoleStar) {
      ctx.save();
      const pulse = Math.sin(time * 0.004) * 0.3 + 0.7;
      ctx.globalAlpha = 0.6 * pulse;
      ctx.strokeStyle = '#c45c5c';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(x, y, size * 2.5, 0, Math.PI * 2);
      ctx.stroke();

      ctx.globalAlpha = 0.8;
      ctx.fillStyle = '#c45c5c';
      ctx.font = 'bold 10px "Noto Serif SC", serif';
      ctx.textAlign = 'center';
      ctx.fillText('★北极', x, y - size - 20);
      ctx.restore();
    }
  });

  ctx.globalAlpha = 1;
}

export function drawEpochComparisonOverlay(
  ctx: CanvasRenderingContext2D,
  centerX: number,
  centerY: number,
  scale: number,
  starPositions: Array<{ epoch: string; ra: number; dec: number; chineseName: string }>,
  time: number
): void {
  const poleRadius = scale * 0.6 * 0.95;
  const colors: Record<string, string> = {
    HAN: '#4a8a4a',
    TANG: '#4a4a8a',
    SONG: '#8a8a4a',
    J2000: '#c45c5c'
  };

  const epochLabels: Record<string, string> = {
    HAN: '汉',
    TANG: '唐',
    SONG: '宋',
    J2000: '今'
  };

  starPositions.forEach((pos, index) => {
    const r = (90 - pos.dec) / 90 * poleRadius;
    const az = (pos.ra - 90) * DEG_TO_RAD;
    const x = centerX + Math.cos(az) * r;
    const y = centerY + Math.sin(az) * r * 0.3;

    const color = colors[pos.epoch] || '#ffffff';
    const pulse = Math.sin(time * 0.003 + index) * 0.3 + 0.7;

    ctx.save();
    ctx.globalAlpha = 0.7 * pulse;
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.arc(x, y, 4 + index, 0, Math.PI * 2);
    ctx.fill();

    ctx.globalAlpha = 0.9;
    ctx.fillStyle = color;
    ctx.font = 'bold 9px "Noto Serif SC", serif';
    ctx.textAlign = 'left';
    ctx.fillText(`${epochLabels[pos.epoch] || pos.epoch}`, x + 8, y + 3);

    if (index > 0) {
      const prevPos = starPositions[index - 1];
      const prevR = (90 - prevPos.dec) / 90 * poleRadius;
      const prevAz = (prevPos.ra - 90) * DEG_TO_RAD;
      const px = centerX + Math.cos(prevAz) * prevR;
      const py = centerY + Math.sin(prevAz) * prevR * 0.3;

      ctx.globalAlpha = 0.3;
      ctx.strokeStyle = color;
      ctx.lineWidth = 1;
      ctx.setLineDash([4, 4]);
      ctx.beginPath();
      ctx.moveTo(px, py);
      ctx.lineTo(x, y);
      ctx.stroke();
      ctx.setLineDash([]);
    }
    ctx.restore();
  });

  ctx.globalAlpha = 1;
}

export function drawStarChartOverlay(
  ctx: CanvasRenderingContext2D,
  centerX: number,
  centerY: number,
  scale: number,
  chartData: any,
  time: number
): void {
  if (!chartData || !chartData.stars) return;

  const poleRadius = scale * 0.6 * 0.95;

  chartData.stars.forEach((entry: any) => {
    const ra = entry.equatorialPos?.ra ?? entry.ra ?? 0;
    const dec = entry.equatorialPos?.dec ?? entry.dec ?? 0;

    const r = (90 - dec) / 90 * poleRadius;
    const az = (ra - 90) * DEG_TO_RAD;
    const x = centerX + Math.cos(az) * r;
    const y = centerY + Math.sin(az) * r * 0.3;

    ctx.save();
    ctx.globalAlpha = 0.4;
    ctx.strokeStyle = '#d4a574';
    ctx.lineWidth = 1;
    ctx.setLineDash([2, 2]);
    ctx.beginPath();
    ctx.arc(x, y, 8, 0, Math.PI * 2);
    ctx.stroke();
    ctx.setLineDash([]);

    ctx.globalAlpha = 0.6;
    ctx.fillStyle = '#d4a574';
    ctx.font = '8px "Noto Serif SC", serif';
    ctx.textAlign = 'center';
    ctx.fillText(entry.chineseName || entry.name, x, y - 12);
    ctx.restore();
  });

  ctx.save();
  ctx.globalAlpha = 0.9;
  ctx.fillStyle = '#d4a574';
  ctx.font = 'bold 12px "Noto Serif SC", serif';
  ctx.textAlign = 'left';
  ctx.fillText(`星图: ${chartData.name}`, centerX - scale * 0.5, centerY - scale * 0.7);
  ctx.font = '10px "Noto Serif SC", serif';
  ctx.fillStyle = '#8f5a2c';
  ctx.fillText(`历元: ${chartData.epoch} | 时间: ${new Date(chartData.observationTime).toLocaleDateString()}`,
    centerX - scale * 0.5, centerY - scale * 0.7 + 18);
  ctx.restore();

  ctx.globalAlpha = 1;
}
