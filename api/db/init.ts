import initSqlJs, { Database } from 'sql.js';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const dbDir = path.join(__dirname, '..', '..', 'data');
const dbPath = path.join(dbDir, 'astronomy.db');

if (!fs.existsSync(dbDir)) {
  fs.mkdirSync(dbDir, { recursive: true });
}

let dbInstance: Database | null = null;

export async function initDatabase(): Promise<Database> {
  if (dbInstance) {
    return dbInstance;
  }

  const SQL = await initSqlJs({
    locateFile: (file) => path.join(__dirname, '..', '..', 'node_modules', 'sql.js', 'dist', file)
  });

  let db: Database;
  
  if (fs.existsSync(dbPath)) {
    const fileBuffer = fs.readFileSync(dbPath);
    db = new SQL.Database(fileBuffer);
  } else {
    db = new SQL.Database();
  }

  db.run(`
    CREATE TABLE IF NOT EXISTS stars (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT NOT NULL,
      chinese_name TEXT NOT NULL,
      ra_j2000 REAL NOT NULL,
      dec_j2000 REAL NOT NULL,
      magnitude REAL NOT NULL,
      spectral_type TEXT
    );

    CREATE TABLE IF NOT EXISTS star_positions_by_epoch (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      star_id INTEGER NOT NULL,
      epoch TEXT NOT NULL,
      ra REAL NOT NULL,
      dec REAL NOT NULL,
      created_at TEXT DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (star_id) REFERENCES stars(id)
    );

    CREATE TABLE IF NOT EXISTS planets (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT NOT NULL,
      chinese_name TEXT NOT NULL,
      orbital_period REAL NOT NULL,
      mean_distance REAL NOT NULL,
      inclination REAL NOT NULL
    );

    CREATE TABLE IF NOT EXISTS snapshots (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT NOT NULL,
      observation_time TEXT NOT NULL,
      epoch TEXT NOT NULL,
      observer_lon REAL NOT NULL,
      observer_lat REAL NOT NULL,
      star_chart_data TEXT NOT NULL,
      note TEXT,
      created_at TEXT DEFAULT CURRENT_TIMESTAMP
    );

    CREATE TABLE IF NOT EXISTS twenty_eight_mansions (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT NOT NULL,
      chinese_name TEXT NOT NULL,
      symbol TEXT,
      right_ascension REAL NOT NULL,
      declination REAL NOT NULL,
      extent_ra REAL NOT NULL,
      description TEXT,
      associated_constellation TEXT
    );

    CREATE TABLE IF NOT EXISTS solar_terms (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT NOT NULL,
      chinese_name TEXT NOT NULL,
      angle REAL NOT NULL,
      approximate_month INTEGER,
      approximate_day INTEGER,
      description TEXT
    );

    CREATE TABLE IF NOT EXISTS star_officials (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT NOT NULL,
      chinese_name TEXT NOT NULL,
      mansion_id INTEGER,
      star_count INTEGER,
      right_ascension REAL,
      declination REAL,
      description TEXT,
      FOREIGN KEY (mansion_id) REFERENCES twenty_eight_mansions(id)
    );
  `);

  const starCount = db.exec('SELECT COUNT(*) as count FROM stars')[0].values[0][0] as number;
  if (starCount === 0) {
    const insertStar = db.prepare(`
      INSERT INTO stars (name, chinese_name, ra_j2000, dec_j2000, magnitude, spectral_type)
      VALUES (?, ?, ?, ?, ?, ?)
    `);

    const stars = [
      ['Polaris', '勾陈一', 37.95, 89.26, 1.98, 'F7Ib'],
      ['Sirius', '天狼星', 101.29, -16.72, -1.46, 'A1V'],
      ['Betelgeuse', '参宿四', 88.79, 7.41, 0.42, 'M2Iab'],
      ['Rigel', '参宿七', 78.63, -8.20, 0.18, 'B8Ia'],
      ['Vega', '织女一', 279.23, 38.78, 0.03, 'A0V'],
      ['Altair', '河鼓二', 297.70, 8.87, 0.77, 'A7V'],
      ['Deneb', '天津四', 310.36, 45.28, 1.25, 'A2Ia'],
      ['Antares', '心宿二', 247.35, -26.43, 0.96, 'M1Iab'],
      ['Spica', '角宿一', 201.29, -11.16, 0.97, 'B1V'],
      ['Arcturus', '大角', 213.91, 19.18, -0.05, 'K1.5III'],
      ['Procyon', '南河三', 114.83, 5.23, 0.38, 'F5IV-V'],
      ['Achernar', '水委一', 24.43, -57.24, 0.46, 'B3V'],
      ['Hadar', '马腹一', 195.89, -59.69, 0.61, 'B1III'],
      ['Rigil Kentaurus', '南门二', 219.90, -60.83, -0.01, 'G2V'],
      ['Capella', '五车二', 79.17, 45.99, 0.71, 'G8III'],
    ];

    db.run('BEGIN TRANSACTION');
    for (const star of stars) {
      insertStar.run(star as any);
    }
    db.run('COMMIT');

    const insertEpochPosition = db.prepare(`
      INSERT INTO star_positions_by_epoch (star_id, epoch, ra, dec)
      VALUES (?, ?, ?, ?)
    `);

    const epochs = ['J2000', 'B1950', 'HAN', 'TANG', 'SONG'];
    db.run('BEGIN TRANSACTION');
    for (let starId = 1; starId <= stars.length; starId++) {
      const star = stars[starId - 1];
      const raJ2000 = star[2] as number;
      const decJ2000 = star[3] as number;

      insertEpochPosition.run([starId, 'J2000', raJ2000, decJ2000]);

      const precessionRates = [
        { epoch: 'B1950', deltaRa: -0.714, deltaDec: -0.439 },
        { epoch: 'HAN', deltaRa: -26.52, deltaDec: -16.30 },
        { epoch: 'TANG', deltaRa: -18.15, deltaDec: -11.15 },
        { epoch: 'SONG', deltaRa: -12.56, deltaDec: -7.72 },
      ];

      for (const prec of precessionRates) {
        insertEpochPosition.run([
          starId,
          prec.epoch,
          raJ2000 + prec.deltaRa,
          decJ2000 + prec.deltaDec
        ]);
      }
    }
    db.run('COMMIT');
  }

  const planetCount = db.exec('SELECT COUNT(*) as count FROM planets')[0].values[0][0] as number;
  if (planetCount === 0) {
    const insertPlanet = db.prepare(`
      INSERT INTO planets (name, chinese_name, orbital_period, mean_distance, inclination)
      VALUES (?, ?, ?, ?, ?)
    `);

    const planets = [
      ['Mercury', '水星', 87.97, 0.39, 7.00],
      ['Venus', '金星', 224.70, 0.72, 3.39],
      ['Mars', '火星', 686.97, 1.52, 1.85],
      ['Jupiter', '木星', 4332.82, 5.20, 1.31],
      ['Saturn', '土星', 10759.22, 9.58, 2.49],
    ];

    db.run('BEGIN TRANSACTION');
    for (const planet of planets) {
      insertPlanet.run(planet as any);
    }
    db.run('COMMIT');
  }

  const mansionCount = db.exec('SELECT COUNT(*) as count FROM twenty_eight_mansions')[0].values[0][0] as number;
  if (mansionCount === 0) {
    const insertMansion = db.prepare(`
      INSERT INTO twenty_eight_mansions (name, chinese_name, symbol, right_ascension, declination, extent_ra, description, associated_constellation)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?)
    `);

    const mansions = [
      ['Jiao', '角宿', 'Horn', 195.0, -10.0, 10.0, 'Eastern Azure Dragon first mansion, marks the horn of the dragon', 'Virgo'],
      ['Kang', '亢宿', 'Neck', 205.0, -8.0, 8.0, 'Eastern Azure Dragon second mansion, the neck', 'Virgo'],
      ['Di', '氐宿', 'Root', 215.0, -15.0, 12.0, 'Eastern Azure Dragon third mansion, the root or chest', 'Libra'],
      ['Fang', '房宿', 'Room', 230.0, -20.0, 5.0, 'Eastern Azure Dragon fourth mansion, the room or breast', 'Scorpius'],
      ['Xin', '心宿', 'Heart', 247.0, -26.0, 3.0, 'Eastern Azure Dragon fifth mansion, the heart containing Antares', 'Scorpius'],
      ['Wei', '尾宿', 'Tail', 255.0, -30.0, 15.0, 'Eastern Azure Dragon sixth mansion, the tail', 'Scorpius'],
      ['Ji', '箕宿', 'Winnowing Basket', 270.0, -30.0, 10.0, 'Eastern Azure Dragon seventh mansion, the winnowing basket', 'Sagittarius'],
      ['Dou', '斗宿', 'Dipper', 280.0, -25.0, 20.0, 'Northern Black Tortoise first mansion, the dipper or ladle', 'Sagittarius'],
      ['Niu', '牛宿', 'Ox', 300.0, 5.0, 8.0, 'Northern Black Tortoise second mansion, the ox', 'Capricornus'],
      ['Nü', '女宿', 'Girl', 305.0, 5.0, 8.0, 'Northern Black Tortoise third mansion, the girl or maiden', 'Aquarius'],
      ['Xu', '虚宿', 'Emptiness', 320.0, 0.0, 10.0, 'Northern Black Tortoise fourth mansion, emptiness or void', 'Aquarius'],
      ['Wei2', '危宿', 'Rooftop', 325.0, 0.0, 10.0, 'Northern Black Tortoise fifth mansion, the rooftop or danger', 'Pegasus'],
      ['Shi', '室宿', 'House', 330.0, 15.0, 15.0, 'Northern Black Tortoise sixth mansion, the house or chamber', 'Pegasus'],
      ['Bi', '壁宿', 'Wall', 345.0, 15.0, 10.0, 'Northern Black Tortoise seventh mansion, the wall', 'Andromeda'],
      ['Kui', '奎宿', 'Legs', 10.0, 20.0, 15.0, 'Western White Tiger first mansion, the legs', 'Andromeda'],
      ['Lou', '娄宿', 'Bond', 25.0, 15.0, 10.0, 'Western White Tiger second mansion, the bond or tether', 'Aries'],
      ['Wei3', '胃宿', 'Stomach', 35.0, 20.0, 10.0, 'Western White Tiger third mansion, the stomach', 'Perseus'],
      ['Mao', '昴宿', 'Mane', 55.0, 24.0, 3.0, 'Western White Tiger fourth mansion, the mane or Pleiades cluster', 'Taurus'],
      ['Bi2', '毕宿', 'Net', 65.0, 15.0, 10.0, 'Western White Tiger fifth mansion, the net, contains Hyades', 'Taurus'],
      ['Zi', '觜宿', 'Beak', 80.0, 5.0, 3.0, 'Western White Tiger sixth mansion, the beak of the tiger', 'Orion'],
      ['Shen', '参宿', 'Investigator', 85.0, -5.0, 15.0, 'Western White Tiger seventh mansion, the investigator or Orion', 'Orion'],
      ['Jing', '井宿', 'Well', 95.0, 20.0, 25.0, 'Southern Vermilion Bird first mansion, the well', 'Gemini'],
      ['Gui', '鬼宿', 'Ghost', 125.0, 20.0, 5.0, 'Southern Vermilion Bird second mansion, the ghost or spirit', 'Cancer'],
      ['Liu', '柳宿', 'Willow', 130.0, 0.0, 12.0, 'Southern Vermilion Bird third mansion, the willow branch', 'Hydra'],
      ['Xing', '星宿', 'Star', 140.0, 0.0, 5.0, 'Southern Vermilion Bird fourth mansion, the star', 'Hydra'],
      ['Zhang', '张宿', 'Extension', 150.0, -15.0, 15.0, 'Southern Vermilion Bird fifth mansion, the extension or net spreader', 'Hydra'],
      ['Yi', '翼宿', 'Wings', 165.0, -20.0, 20.0, 'Southern Vermilion Bird sixth mansion, the wings of the bird', 'Crater'],
      ['Zhen', '轸宿', 'Chariot', 180.0, -15.0, 12.0, 'Southern Vermilion Bird seventh mansion, the chariot crossbar', 'Corvus'],
    ];

    db.run('BEGIN TRANSACTION');
    for (const mansion of mansions) {
      insertMansion.run(mansion as any);
    }
    db.run('COMMIT');
  }

  const solarTermCount = db.exec('SELECT COUNT(*) as count FROM solar_terms')[0].values[0][0] as number;
  if (solarTermCount === 0) {
    const insertSolarTerm = db.prepare(`
      INSERT INTO solar_terms (name, chinese_name, angle, approximate_month, approximate_day, description)
      VALUES (?, ?, ?, ?, ?, ?)
    `);

    const solarTerms = [
      ['Xiaohan', '小寒', 285.0, 1, 6, 'Slight cold, beginning of the coldest period'],
      ['Dahan', '大寒', 300.0, 1, 20, 'Great cold, the coldest time of year'],
      ['Lichun', '立春', 315.0, 2, 4, 'Start of spring, first term of the year'],
      ['Yushui', '雨水', 330.0, 2, 19, 'Rain water, ice melts and rain increases'],
      ['Jingzhe', '惊蛰', 345.0, 3, 6, 'Awakening of insects, spring thunder begins'],
      ['Chunfen', '春分', 0.0, 3, 21, 'Spring equinox, day and night are equal'],
      ['Qingming', '清明', 15.0, 4, 5, 'Clear and bright, time for tomb sweeping'],
      ['Guyu', '谷雨', 30.0, 4, 20, 'Grain rain, rainfall benefits crops'],
      ['Lixia', '立夏', 45.0, 5, 6, 'Start of summer, crops begin to grow'],
      ['Xiaoman', '小满', 60.0, 5, 21, 'Grain buds, seeds of summer crops plump'],
      ['Mangzhong', '芒种', 75.0, 6, 6, 'Grain in ear, wheat matures and rice is planted'],
      ['Xiazhi', '夏至', 90.0, 6, 21, 'Summer solstice, longest day of the year'],
      ['Xiaoshu', '小暑', 105.0, 7, 7, 'Slight heat, temperature begins to rise'],
      ['Dashu', '大暑', 120.0, 7, 23, 'Great heat, hottest time of year'],
      ['Liqiu', '立秋', 135.0, 8, 7, 'Start of autumn, harvest season approaches'],
      ['Chushu', '处暑', 150.0, 8, 23, 'End of heat, summer heat begins to fade'],
      ['Bailu', '白露', 165.0, 9, 8, 'White dew, dew forms on cool nights'],
      ['Qiufen', '秋分', 180.0, 9, 23, 'Autumnal equinox, day and night are equal'],
      ['Hanlu', '寒露', 195.0, 10, 8, 'Cold dew, dew turns to frost'],
      ['Shuangjiang', '霜降', 210.0, 10, 23, 'Frost descends, first frost appears'],
      ['Lidong', '立冬', 225.0, 11, 7, 'Start of winter, cold season begins'],
      ['Xiaoxue', '小雪', 240.0, 11, 22, 'Slight snow, first snowfalls of winter'],
      ['Daxue', '大雪', 255.0, 12, 7, 'Great snow, heavy snowfall period'],
      ['Dongzhi', '冬至', 270.0, 12, 22, 'Winter solstice, shortest day of the year'],
    ];

    db.run('BEGIN TRANSACTION');
    for (const term of solarTerms) {
      insertSolarTerm.run(term as any);
    }
    db.run('COMMIT');
  }

  const starOfficialCount = db.exec('SELECT COUNT(*) as count FROM star_officials')[0].values[0][0] as number;
  if (starOfficialCount === 0) {
    const insertStarOfficial = db.prepare(`
      INSERT INTO star_officials (name, chinese_name, mansion_id, star_count, right_ascension, declination, description)
      VALUES (?, ?, ?, ?, ?, ?, ?)
    `);

    const starOfficials = [
      ['Ziwei Yuan', '紫微垣', null, 37, 270.0, 75.0, 'Purple Forbidden Enclosure, the imperial palace of the celestial emperor'],
      ['Taiwei Yuan', '太微垣', null, 20, 170.0, 10.0, 'Supreme Palace Enclosure, the celestial court of government'],
      ['Tianshi Yuan', '天市垣', null, 22, 270.0, 25.0, 'Heavenly Market Enclosure, the celestial marketplace'],
      ['Beiji', '北极', null, 5, 270.0, 85.0, 'North Pole asterism, the celestial pivot around which heavens rotate'],
      ['Beidou', '北斗', 8, 7, 175.0, 55.0, 'Northern Dipper or Big Dipper, the seven stars of the Great Bear'],
      ['Nandou', '南斗', 8, 6, 280.0, -25.0, 'Southern Dipper, six stars in Sagittarius associated with longevity'],
      ['Zhinü', '织女', 10, 3, 279.0, 38.0, 'Weaver Girl, centered on Vega, star of the Qixi Festival legend'],
      ['Hegu', '河鼓', 9, 3, 298.0, 9.0, 'River Drum, centered on Altair, the Cowherd of the Qixi legend'],
      ['Tianjin', '天津', 10, 9, 310.0, 45.0, 'Heavenly Ford, the Milky Way crossing, centered on Deneb'],
      ['Tianlang', '天狼', 22, 1, 101.0, -17.0, 'Celestial Wolf, the star Sirius, brightest in the night sky'],
      ['Shenxiu', '参旗', 21, 7, 85.0, -5.0, 'Orion asterism, the great hunter constellation of the White Tiger'],
      ['Maoxiu', '昴星', 18, 7, 55.0, 24.0, 'Pleiades cluster, the seven sisters, important for calendar marking'],
      ['Xinxiu', '心星', 5, 3, 247.0, -26.0, 'Heart asterism, centered on Antares, the fire star of the Dragon'],
      ['Jiaoxing', '角星', 1, 2, 195.0, -10.0, 'Horn asterism, marking the start of the Azure Dragon and spring equinox'],
      ['Fangxing', '房星', 4, 4, 230.0, -20.0, 'Room asterism, the chest of the Azure Dragon'],
      ['Wuche', '五车', 17, 5, 79.0, 46.0, 'Five Chariots, a pentagon of stars in Auriga near the north pole'],
      ['Tianguan', '天关', 20, 1, 84.0, 21.0, 'Celestial Gate, a star at the tip of the Taurus horn'],
      ['Nanhe', '南河', 22, 3, 115.0, 5.0, 'South River, stars in Canis Minor including Procyon'],
      ['Beihe', '北河', 22, 3, 115.0, 25.0, 'North River, the twin stars Castor and Pollux in Gemini'],
      ['Tiancang', '天仓', 15, 6, 5.0, -10.0, 'Celestial Granary, a granary asterism in Cetus'],
      ['Tianlin', '天廪', 16, 4, 30.0, 10.0, 'Celestial Storehouse, a storage asterism in Aries'],
      ['Jianxing', '建星', 8, 6, 275.0, -23.0, 'Establishment stars, near the handle of the Southern Dipper'],
      ['Ligong', '离宫', 13, 6, 330.0, 18.0, 'Departing Palace, a palace asterism in Pegasus associated with the Emperor'],
    ];

    db.run('BEGIN TRANSACTION');
    for (const official of starOfficials) {
      insertStarOfficial.run(official as any);
    }
    db.run('COMMIT');
  }

  saveDatabase(db);
  dbInstance = db;
  return db;
}

export function saveDatabase(db: Database): void {
  const data = db.export();
  const buffer = Buffer.from(data);
  fs.writeFileSync(dbPath, buffer);
}
