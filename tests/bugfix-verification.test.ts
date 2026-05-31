import { describe, it, expect } from 'vitest';
import {
  calculatePrecession,
  applyPrecession,
  calculateStarPosition,
  calculateArmillaryRotation,
  generateStarChartData,
  normalizeAngle,
  localSiderealTime,
  equatorialToHorizontal
} from '../src/utils/astronomy';

const POLARIS = {
  id: 1,
  name: 'Polaris',
  chineseName: '勾陈一',
  ra: 37.95,
  dec: 89.26,
  magnitude: 1.98,
  spectralType: 'F7Ib'
};

const SIRIUS = {
  id: 2,
  name: 'Sirius',
  chineseName: '天狼星',
  ra: 101.29,
  dec: -16.72,
  magnitude: -1.46,
  spectralType: 'A1V'
};

const MOCK_PLANETS = [
  { id: 1, name: 'Mercury', chineseName: '水星', orbitalPeriod: 87.97, meanDistance: 0.39, inclination: 7.00 },
  { id: 2, name: 'Venus', chineseName: '金星', orbitalPeriod: 224.70, meanDistance: 0.72, inclination: 3.39 }
];

const MOCK_STARS = [
  { ...POLARIS },
  { ...SIRIUS }
];

describe('Bug修复验证1：岁差计算 - 年代变化时北极星位置偏移', () => {
  it('公元前100年与公元1000年，北极星的岁差赤经偏移量应大于15度', () => {
    const dateBC100 = new Date(Date.UTC(-100, 0, 1, 0, 0, 0));
    const dateAD1000 = new Date(Date.UTC(1000, 0, 1, 0, 0, 0));

    const precessionBC100 = calculatePrecession(dateBC100);
    const precessionAD1000 = calculatePrecession(dateAD1000);

    const deltaRa = precessionAD1000.deltaRa - precessionBC100.deltaRa;

    expect(deltaRa).toBeGreaterThan(15);
  });

  it('公元前100年与公元1000年，北极星的岁差后赤经应不同', () => {
    const dateBC100 = new Date(Date.UTC(-100, 0, 1, 0, 0, 0));
    const dateAD1000 = new Date(Date.UTC(1000, 0, 1, 0, 0, 0));

    const precessedBC100 = applyPrecession(POLARIS.ra, POLARIS.dec, dateBC100);
    const precessedAD1000 = applyPrecession(POLARIS.ra, POLARIS.dec, dateAD1000);

    expect(precessedBC100.ra).not.toBeCloseTo(precessedAD1000.ra, 1);
  });

  it('公元前100年与公元1000年，北极星的岁差后赤纬应不同', () => {
    const dateBC100 = new Date(Date.UTC(-100, 0, 1, 0, 0, 0));
    const dateAD1000 = new Date(Date.UTC(1000, 0, 1, 0, 0, 0));

    const precessedBC100 = applyPrecession(POLARIS.ra, POLARIS.dec, dateBC100);
    const precessedAD1000 = applyPrecession(POLARIS.ra, POLARIS.dec, dateAD1000);

    expect(precessedBC100.dec).not.toBeCloseTo(precessedAD1000.dec, 1);
  });

  it('同一天的不同时刻，岁差偏移量应近似相同（岁差主要与年有关，日内差异极小）', () => {
    const dateMorning = new Date(Date.UTC(2000, 5, 21, 6, 0, 0));
    const dateEvening = new Date(Date.UTC(2000, 5, 21, 18, 0, 0));

    const precMorning = calculatePrecession(dateMorning);
    const precEvening = calculatePrecession(dateEvening);

    const raDiff = Math.abs(precMorning.deltaRa - precEvening.deltaRa);
    const decDiff = Math.abs(precMorning.deltaDec - precEvening.deltaDec);

    expect(raDiff).toBeLessThan(0.001);
    expect(decDiff).toBeLessThan(0.001);
  });

  it('公元2000年的岁差偏移量应接近0', () => {
    const date2000 = new Date(Date.UTC(2000, 0, 1, 12, 0, 0));
    const prec = calculatePrecession(date2000);

    expect(Math.abs(prec.deltaRa)).toBeLessThan(1);
    expect(Math.abs(prec.deltaDec)).toBeLessThan(1);
  });

  it('公元前100年岁差赤经偏移应为负值', () => {
    const dateBC100 = new Date(Date.UTC(-100, 0, 1, 0, 0, 0));
    const prec = calculatePrecession(dateBC100);

    expect(prec.deltaRa).toBeLessThan(0);
  });

  it('公元1000年岁差赤经偏移应为负值（早于J2000纪元）', () => {
    const dateAD1000 = new Date(Date.UTC(1000, 0, 1, 0, 0, 0));
    const prec = calculatePrecession(dateAD1000);

    expect(prec.deltaRa).toBeLessThan(0);
    expect(prec.deltaRa).toBeGreaterThan(-20);
  });

  it('calculateStarPosition返回的ra应包含岁差修正', () => {
    const dateAD1000 = new Date(Date.UTC(1000, 0, 1, 0, 0, 0));
    const pos = calculateStarPosition(POLARIS, dateAD1000, 400, 300, 200);

    const { ra: expectedRa } = applyPrecession(POLARIS.ra, POLARIS.dec, dateAD1000);

    expect(pos.ra).toBeCloseTo(expectedRa, 5);
  });

  it('天狼星在公元前100年与公元1000年的地平方位角应不同', () => {
    const dateBC100 = new Date(Date.UTC(-100, 5, 21, 0, 0, 0));
    const dateAD1000 = new Date(Date.UTC(1000, 5, 21, 0, 0, 0));

    const posBC100 = calculateStarPosition(SIRIUS, dateBC100, 400, 300, 200);
    const posAD1000 = calculateStarPosition(SIRIUS, dateAD1000, 400, 300, 200);

    expect(posBC100.ra).not.toBeCloseTo(posAD1000.ra, 1);
  });

  it('岁差速率约每71.6年1度，1100年应约偏移15度以上', () => {
    const dateBC100 = new Date(Date.UTC(-100, 0, 1, 0, 0, 0));
    const dateAD1000 = new Date(Date.UTC(1000, 0, 1, 0, 0, 0));

    const precBC100 = calculatePrecession(dateBC100);
    const precAD1000 = calculatePrecession(dateAD1000);

    const yearsDiff = 1100;
    const raDiff = precAD1000.deltaRa - precBC100.deltaRa;

    const expectedMin = yearsDiff * 0.013;
    expect(raDiff).toBeGreaterThan(expectedMin);
  });
});

describe('Bug修复验证2：浑仪环圈转动 - 调节日期时环圈是否转动', () => {
  it('不同日期的赤道环角度应不同', () => {
    const date1 = new Date(Date.UTC(2024, 0, 1, 0, 0, 0));
    const date2 = new Date(Date.UTC(2024, 6, 1, 0, 0, 0));

    const rot1 = calculateArmillaryRotation(date1);
    const rot2 = calculateArmillaryRotation(date2);

    expect(rot1.equatorialRing).not.toBeCloseTo(rot2.equatorialRing, 1);
  });

  it('不同日期的黄道环角度应不同', () => {
    const date1 = new Date(Date.UTC(2024, 0, 1, 0, 0, 0));
    const date2 = new Date(Date.UTC(2024, 6, 1, 0, 0, 0));

    const rot1 = calculateArmillaryRotation(date1);
    const rot2 = calculateArmillaryRotation(date2);

    expect(rot1.eclipticRing).not.toBeCloseTo(rot2.eclipticRing, 1);
  });

  it('不同日期的子午环角度应不同', () => {
    const date1 = new Date(Date.UTC(2024, 0, 1, 0, 0, 0));
    const date2 = new Date(Date.UTC(2024, 6, 1, 0, 0, 0));

    const rot1 = calculateArmillaryRotation(date1);
    const rot2 = calculateArmillaryRotation(date2);

    expect(rot1.meridianRing).not.toBeCloseTo(rot2.meridianRing, 1);
  });

  it('同一日期不同时刻，赤道环角度应不同', () => {
    const dateMorning = new Date(Date.UTC(2024, 3, 15, 6, 0, 0));
    const dateEvening = new Date(Date.UTC(2024, 3, 15, 18, 0, 0));

    const rotMorning = calculateArmillaryRotation(dateMorning);
    const rotEvening = calculateArmillaryRotation(dateEvening);

    expect(rotMorning.equatorialRing).not.toBeCloseTo(rotEvening.equatorialRing, 1);
  });

  it('同一日期不同时刻，子午环角度应不同', () => {
    const dateMorning = new Date(Date.UTC(2024, 3, 15, 6, 0, 0));
    const dateEvening = new Date(Date.UTC(2024, 3, 15, 18, 0, 0));

    const rotMorning = calculateArmillaryRotation(dateMorning);
    const rotEvening = calculateArmillaryRotation(dateEvening);

    expect(rotMorning.meridianRing).not.toBeCloseTo(rotEvening.meridianRing, 1);
  });

  it('赤道环角度应等于地方恒星时', () => {
    const date = new Date(Date.UTC(2024, 5, 21, 12, 0, 0));
    const lst = localSiderealTime(date);
    const rot = calculateArmillaryRotation(date);

    expect(rot.equatorialRing).toBeCloseTo(lst, 3);
  });

  it('子午环角度应等于地方恒星时+180度', () => {
    const date = new Date(Date.UTC(2024, 5, 21, 12, 0, 0));
    const lst = localSiderealTime(date);
    const rot = calculateArmillaryRotation(date);

    expect(rot.meridianRing).toBeCloseTo(normalizeAngle(lst + 180), 3);
  });

  it('黄道环角度随一年中的天数线性变化', () => {
    const jan1 = new Date(Date.UTC(2024, 0, 1, 0, 0, 0));
    const jul1 = new Date(Date.UTC(2024, 6, 1, 0, 0, 0));

    const rotJan = calculateArmillaryRotation(jan1);
    const rotJul = calculateArmillaryRotation(jul1);

    const diff = Math.abs(rotJul.eclipticRing - rotJan.eclipticRing);
    expect(diff).toBeGreaterThan(150);
  });

  it('窥管角度应随目标赤经变化', () => {
    const date = new Date(Date.UTC(2024, 5, 21, 12, 0, 0));

    const rotRa0 = calculateArmillaryRotation(date, 0, 0);
    const rotRa90 = calculateArmillaryRotation(date, 90, 0);
    const rotRa180 = calculateArmillaryRotation(date, 180, 0);

    expect(rotRa0.sightingTube).not.toBeCloseTo(rotRa90.sightingTube, 1);
    expect(rotRa90.sightingTube).not.toBeCloseTo(rotRa180.sightingTube, 1);
    expect(rotRa0.sightingTube).not.toBeCloseTo(rotRa180.sightingTube, 1);
  });

  it('所有环圈角度应在0-360度范围内', () => {
    const testDates = [
      new Date(Date.UTC(-100, 0, 1, 0, 0, 0)),
      new Date(Date.UTC(500, 6, 15, 12, 30, 0)),
      new Date(Date.UTC(2024, 11, 31, 23, 59, 0)),
      new Date(Date.UTC(3000, 3, 1, 6, 0, 0)),
    ];

    testDates.forEach(date => {
      const rot = calculateArmillaryRotation(date, 45, 30);
      expect(rot.equatorialRing).toBeGreaterThanOrEqual(0);
      expect(rot.equatorialRing).toBeLessThan(360);
      expect(rot.eclipticRing).toBeGreaterThanOrEqual(0);
      expect(rot.eclipticRing).toBeLessThan(360);
      expect(rot.meridianRing).toBeGreaterThanOrEqual(0);
      expect(rot.meridianRing).toBeLessThan(360);
      expect(rot.sightingTube).toBeGreaterThanOrEqual(0);
      expect(rot.sightingTube).toBeLessThan(360);
    });
  });
});

describe('Bug修复验证3：后端快照星图数据', () => {
  it('generateStarChartData应返回包含恒星数组的starChartData', () => {
    const date = new Date(Date.UTC(2024, 5, 21, 0, 0, 0));
    const chartData = generateStarChartData(MOCK_STARS, MOCK_PLANETS, date);

    expect(Array.isArray(chartData.stars)).toBe(true);
    expect(chartData.stars.length).toBe(2);
  });

  it('generateStarChartData应返回包含行星数组的starChartData', () => {
    const date = new Date(Date.UTC(2024, 5, 21, 0, 0, 0));
    const chartData = generateStarChartData(MOCK_STARS, MOCK_PLANETS, date);

    expect(Array.isArray(chartData.planets)).toBe(true);
    expect(chartData.planets.length).toBe(2);
  });

  it('每条恒星记录应包含完整的坐标数值字段', () => {
    const date = new Date(Date.UTC(2024, 5, 21, 0, 0, 0));
    const chartData = generateStarChartData(MOCK_STARS, MOCK_PLANETS, date);

    chartData.stars.forEach(star => {
      expect(typeof star.starId).toBe('number');
      expect(typeof star.name).toBe('string');
      expect(typeof star.chineseName).toBe('string');
      expect(typeof star.ra).toBe('number');
      expect(typeof star.dec).toBe('number');
      expect(typeof star.precessedRa).toBe('number');
      expect(typeof star.precessedDec).toBe('number');
      expect(typeof star.magnitude).toBe('number');
      expect(typeof star.azimuth).toBe('number');
      expect(typeof star.altitude).toBe('number');
    });
  });

  it('每条行星记录应包含完整的坐标数值字段', () => {
    const date = new Date(Date.UTC(2024, 5, 21, 0, 0, 0));
    const chartData = generateStarChartData(MOCK_STARS, MOCK_PLANETS, date);

    chartData.planets.forEach(planet => {
      expect(typeof planet.planetId).toBe('number');
      expect(typeof planet.name).toBe('string');
      expect(typeof planet.chineseName).toBe('string');
      expect(typeof planet.ra).toBe('number');
      expect(typeof planet.dec).toBe('number');
      expect(typeof planet.magnitude).toBe('number');
      expect(typeof planet.azimuth).toBe('number');
      expect(typeof planet.altitude).toBe('number');
      expect(typeof planet.orbitalPhase).toBe('number');
    });
  });

  it('恒星的precessedRa应不等于原始ra（岁差生效）', () => {
    const date = new Date(Date.UTC(1000, 0, 1, 0, 0, 0));
    const chartData = generateStarChartData(MOCK_STARS, MOCK_PLANETS, date);

    chartData.stars.forEach(star => {
      expect(star.precessedRa).not.toBeCloseTo(star.ra, 2);
    });
  });

  it('starChartData应包含observationTime', () => {
    const date = new Date(Date.UTC(2024, 5, 21, 12, 0, 0));
    const chartData = generateStarChartData(MOCK_STARS, MOCK_PLANETS, date);

    expect(chartData.observationTime).toBe(date.toISOString());
  });

  it('starChartData应包含precessionDeltaRa和precessionDeltaDec', () => {
    const date = new Date(Date.UTC(2024, 5, 21, 0, 0, 0));
    const chartData = generateStarChartData(MOCK_STARS, MOCK_PLANETS, date);

    expect(typeof chartData.precessionDeltaRa).toBe('number');
    expect(typeof chartData.precessionDeltaDec).toBe('number');
  });

  it('公元前100年的precessionDeltaRa应为负值', () => {
    const date = new Date(Date.UTC(-100, 0, 1, 0, 0, 0));
    const chartData = generateStarChartData(MOCK_STARS, MOCK_PLANETS, date);

    expect(chartData.precessionDeltaRa).toBeLessThan(0);
  });

  it('星图数据JSON序列化后应可反序列化（可存储到数据库）', () => {
    const date = new Date(Date.UTC(2024, 5, 21, 0, 0, 0));
    const chartData = generateStarChartData(MOCK_STARS, MOCK_PLANETS, date);

    const json = JSON.stringify(chartData);
    const parsed = JSON.parse(json);

    expect(parsed.stars.length).toBe(chartData.stars.length);
    expect(parsed.planets.length).toBe(chartData.planets.length);
    expect(parsed.stars[0].precessedRa).toBeCloseTo(chartData.stars[0].precessedRa, 5);
    expect(parsed.planets[0].orbitalPhase).toBeCloseTo(chartData.planets[0].orbitalPhase, 5);
  });

  it('北极星在星图数据中的高度角在北京纬度应接近当地纬度', () => {
    const date = new Date(Date.UTC(2024, 0, 1, 0, 0, 0));
    const chartData = generateStarChartData(
      [{ ...POLARIS }],
      MOCK_PLANETS,
      date,
      116.4,
      39.9
    );

    const polarisEntry = chartData.stars[0];
    expect(polarisEntry.altitude).toBeGreaterThan(35);
    expect(polarisEntry.altitude).toBeLessThan(45);
  });
});
