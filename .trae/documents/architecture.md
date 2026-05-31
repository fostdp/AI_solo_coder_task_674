## 1. 架构设计

```mermaid
graph TD
    subgraph "前端层"
        A["React + TypeScript"]
        B["Canvas 渲染引擎"]
        C["天文计算模块"]
        D["Zustand 状态管理"]
        E["UI 组件库"]
    end
    
    subgraph "后端层"
        F["Express.js + TypeScript"]
        G["天文参数 API"]
        H["观测快照 API"]
        I["数据验证中间件"]
    end
    
    subgraph "数据层"
        J["SQLite 数据库"]
        K["stars 恒星表"]
        L["planets 行星表"]
        M["snapshots 观测快照表"]
    end
    
    A --> B
    A --> C
    A --> D
    A --> E
    B --> C
    F --> G
    F --> H
    F --> I
    G --> J
    H --> J
    J --> K
    J --> L
    J --> M
    C --> G
    C --> H
```

## 2. 技术描述

- **前端**：React@18 + TypeScript + Vite + TailwindCSS@3 + Zustand
- **初始化工具**：vite-init react-express-ts 模板
- **后端**：Express@4 + TypeScript + better-sqlite3
- **数据库**：SQLite3 (better-sqlite3 驱动)
- **天文计算**：自定义简化天球坐标模型 + 机械传动比算法

## 3. 路由定义

| 路由 | 用途 |
|------|------|
| / | 主模拟页面，浑天仪和星空展示 |
| /api/stars | 获取恒星参数列表 |
| /api/planets | 获取行星参数列表 |
| /api/snapshots | 观测快照CRUD操作 |

## 4. API 定义

```typescript
// 恒星数据类型
interface Star {
  id: number;
  name: string;
  chineseName: string;
  ra: number; // 赤经 (度)
  dec: number; // 赤纬 (度)
  magnitude: number; // 星等
  spectralType: string;
}

// 行星数据类型
interface Planet {
  id: number;
  name: string;
  chineseName: string;
  orbitalPeriod: number; // 公转周期 (天)
  meanDistance: number; // 平均距离 (天文单位)
  inclination: number; // 轨道倾角 (度)
}

// 观测快照类型
interface Snapshot {
  id: number;
  name: string;
  observationTime: string; // ISO 时间字符串
  targetRa: number; // 观测目标赤经
  targetDec: number; // 观测目标赤纬
  armillaryRotation: {
    equatorialRing: number; // 赤道环角度
    eclipticRing: number; // 黄道环角度
    meridianRing: number; // 子午环角度
    sightingTube: number; // 窥管角度
  };
  note?: string;
  createdAt: string;
}

// GET /api/stars
interface StarsResponse {
  success: boolean;
  data: Star[];
}

// GET /api/planets
interface PlanetsResponse {
  success: boolean;
  data: Planet[];
}

// GET /api/snapshots
interface SnapshotsListResponse {
  success: boolean;
  data: Snapshot[];
}

// POST /api/snapshots
interface CreateSnapshotRequest {
  name: string;
  observationTime: string;
  targetRa: number;
  targetDec: number;
  armillaryRotation: {
    equatorialRing: number;
    eclipticRing: number;
    meridianRing: number;
    sightingTube: number;
  };
  note?: string;
}

interface CreateSnapshotResponse {
  success: boolean;
  data: Snapshot;
}

// GET /api/snapshots/:id
interface SnapshotResponse {
  success: boolean;
  data: Snapshot;
}

// DELETE /api/snapshots/:id
interface DeleteSnapshotResponse {
  success: boolean;
  message: string;
}
```

## 5. 服务器架构图

```mermaid
graph TD
    A["Client (React)"] --> B["Express Server"]
    B --> C["Middleware (CORS, JSON parsing)"]
    C --> D["Controllers"]
    D --> E["Stars Controller"]
    D --> F["Planets Controller"]
    D --> G["Snapshots Controller"]
    E --> H["Services"]
    F --> H
    G --> H
    H --> I["Stars Service"]
    H --> J["Planets Service"]
    H --> K["Snapshots Service"]
    I --> L["Repository"]
    J --> L
    K --> L
    L --> M["SQLite Database"]
```

## 6. 数据模型

### 6.1 数据模型定义

```mermaid
erDiagram
    stars ||--o{ snapshots : "referenced in"
    planets ||--o{ snapshots : "referenced in"
    
    stars {
        INTEGER id PK
        TEXT name
        TEXT chinese_name
        REAL ra
        REAL dec
        REAL magnitude
        TEXT spectral_type
    }
    
    planets {
        INTEGER id PK
        TEXT name
        TEXT chinese_name
        REAL orbital_period
        REAL mean_distance
        REAL inclination
    }
    
    snapshots {
        INTEGER id PK
        TEXT name
        TEXT observation_time
        REAL target_ra
        REAL target_dec
        REAL equatorial_ring_angle
        REAL ecliptic_ring_angle
        REAL meridian_ring_angle
        REAL sighting_tube_angle
        TEXT note
        TEXT created_at
    }
```

### 6.2 数据定义语言

```sql
-- 恒星表
CREATE TABLE IF NOT EXISTS stars (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    name TEXT NOT NULL,
    chinese_name TEXT NOT NULL,
    ra REAL NOT NULL, -- 赤经 (0-360度)
    dec REAL NOT NULL, -- 赤纬 (-90-90度)
    magnitude REAL NOT NULL, -- 星等 (越小越亮)
    spectral_type TEXT
);

-- 行星表
CREATE TABLE IF NOT EXISTS planets (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    name TEXT NOT NULL,
    chinese_name TEXT NOT NULL,
    orbital_period REAL NOT NULL, -- 公转周期 (天)
    mean_distance REAL NOT NULL, -- 平均距离 (AU)
    inclination REAL NOT NULL -- 轨道倾角 (度)
);

-- 观测快照表
CREATE TABLE IF NOT EXISTS snapshots (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    name TEXT NOT NULL,
    observation_time TEXT NOT NULL, -- ISO 8601
    target_ra REAL NOT NULL,
    target_dec REAL NOT NULL,
    equatorial_ring_angle REAL NOT NULL,
    ecliptic_ring_angle REAL NOT NULL,
    meridian_ring_angle REAL NOT NULL,
    sighting_tube_angle REAL NOT NULL,
    note TEXT,
    created_at TEXT DEFAULT CURRENT_TIMESTAMP
);

-- 索引
CREATE INDEX IF NOT EXISTS idx_snapshots_time ON snapshots(observation_time);
CREATE INDEX IF NOT EXISTS idx_stars_magnitude ON stars(magnitude);
```

### 6.3 初始数据

```sql
-- 插入主要恒星数据 (简化版)
INSERT INTO stars (name, chinese_name, ra, dec, magnitude, spectral_type) VALUES
('Polaris', '勾陈一', 37.95, 89.26, 1.98, 'F7Ib'),
('Sirius', '天狼星', 101.29, -16.72, -1.46, 'A1V'),
('Betelgeuse', '参宿四', 88.79, 7.41, 0.42, 'M2Iab'),
('Rigel', '参宿七', 78.63, -8.20, 0.18, 'B8Ia'),
('Vega', '织女一', 279.23, 38.78, 0.03, 'A0V'),
('Altair', '河鼓二', 297.70, 8.87, 0.77, 'A7V'),
('Deneb', '天津四', 310.36, 45.28, 1.25, 'A2Ia'),
('Antares', '心宿二', 247.35, -26.43, 0.96, 'M1Iab'),
('Spica', '角宿一', 201.29, -11.16, 0.97, 'B1V'),
('Arcturus', '大角', 213.91, 19.18, -0.05, 'K1.5III');

-- 插入行星数据
INSERT INTO planets (name, chinese_name, orbital_period, mean_distance, inclination) VALUES
('Mercury', '水星', 87.97, 0.39, 7.00),
('Venus', '金星', 224.70, 0.72, 3.39),
('Mars', '火星', 686.97, 1.52, 1.85),
('Jupiter', '木星', 4332.82, 5.20, 1.31),
('Saturn', '土星', 10759.22, 9.58, 2.49);
```
