import express from 'express';
import cors from 'cors';
import path from 'path';
import { fileURLToPath } from 'url';
import { initDatabase } from './db/init';
import { StarsRepository } from './repositories/StarsRepository';
import { PlanetsRepository } from './repositories/PlanetsRepository';
import { SnapshotsRepository } from './repositories/SnapshotsRepository';
import { StarsService } from './services/StarsService';
import { PlanetsService } from './services/PlanetsService';
import { SnapshotsService } from './services/SnapshotsService';
import { StarsController } from './controllers/StarsController';
import { PlanetsController } from './controllers/PlanetsController';
import { SnapshotsController } from './controllers/SnapshotsController';
import { createAncientAstronomyRouter } from './controllers/AncientAstronomyController';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

async function startServer() {
  const app = express();
  const PORT = process.env.PORT || 3001;

  app.use(cors());
  app.use(express.json());

  const db = await initDatabase();

  const starsRepository = new StarsRepository(db);
  const planetsRepository = new PlanetsRepository(db);
  const snapshotsRepository = new SnapshotsRepository(db);

  const starsService = new StarsService(starsRepository);
  const planetsService = new PlanetsService(planetsRepository);
  const snapshotsService = new SnapshotsService(snapshotsRepository);

  const starsController = new StarsController(starsService);
  const planetsController = new PlanetsController(planetsService);
  const snapshotsController = new SnapshotsController(snapshotsService);

  app.get('/api/stars', (req, res) => starsController.getAll(req, res));
  app.get('/api/stars/:id', (req, res) => starsController.getById(req, res));
  app.get('/api/planets', (req, res) => planetsController.getAll(req, res));
  app.get('/api/planets/:id', (req, res) => planetsController.getById(req, res));
  app.get('/api/snapshots', (req, res) => snapshotsController.getAll(req, res));
  app.get('/api/snapshots/:id', (req, res) => snapshotsController.getById(req, res));
  app.post('/api/snapshots', (req, res) => snapshotsController.create(req, res));
  app.delete('/api/snapshots/:id', (req, res) => snapshotsController.delete(req, res));

  const ancientAstronomyRouter = createAncientAstronomyRouter(db);
  app.use('/api/ancient', ancientAstronomyRouter);

  app.get('/api/health', (req, res) => {
    res.json({ success: true, message: 'Armillary Sphere API is running' });
  });

  app.get('/api/framework-info', (req, res) => {
    res.json({
      success: true,
      data: {
        name: '古代天文仪器框架',
        version: '1.0.0',
        modules: [
          'coordinate-converter - 天球坐标转换器',
          'precession-model - 岁差模型与纪元星位存储',
          'armillary-mechanism - 浑仪机械传动模型',
          'star-chart-generator - 星图生成器'
        ],
        supportedEpochs: ['J2000', 'B1950', 'HAN', 'TANG', 'SONG'],
        coordinateSystems: ['equatorial', 'ecliptic', 'horizontal', 'galactic']
      }
    });
  });

  app.listen(PORT, () => {
    console.log(`Server running on http://localhost:${PORT}`);
    console.log(`Framework API: http://localhost:${PORT}/api/ancient`);
  });

  return app;
}

startServer().catch(console.error);

export default startServer;
