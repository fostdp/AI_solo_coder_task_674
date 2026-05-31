import { Router, Request, Response } from 'express';
import { AncientAstronomyService } from '../services/AncientAstronomyService';
import { Database } from 'sql.js';

export function createAncientAstronomyRouter(db: Database): Router {
  const router = Router();
  const service = new AncientAstronomyService(db);

  router.get('/stars', (req: Request, res: Response) => {
    try {
      const stars = service.getAllStars();
      res.json({
        success: true,
        data: stars
      });
    } catch (error) {
      res.status(500).json({
        success: false,
        message: error instanceof Error ? error.message : '获取恒星列表失败'
      });
    }
  });

  router.get('/stars/epochs', (req: Request, res: Response) => {
    try {
      const epochs = service.getAllEpochs();
      res.json({
        success: true,
        data: epochs
      });
    } catch (error) {
      res.status(500).json({
        success: false,
        message: error instanceof Error ? error.message : '获取纪元列表失败'
      });
    }
  });

  router.get('/stars/epoch/:epoch', (req: Request, res: Response) => {
    try {
      const { epoch } = req.params;
      const positions = service.getStarPositionsByEpoch(epoch);
      res.json({
        success: true,
        data: positions
      });
    } catch (error) {
      res.status(500).json({
        success: false,
        message: error instanceof Error ? error.message : '获取纪元星位失败'
      });
    }
  });

  router.get('/stars/:id', (req: Request, res: Response) => {
    try {
      const id = parseInt(req.params.id);
      const star = service.getStarById(id);
      if (!star) {
        return res.status(404).json({
          success: false,
          message: '恒星不存在'
        });
      }
      res.json({
        success: true,
        data: star
      });
    } catch (error) {
      res.status(500).json({
        success: false,
        message: error instanceof Error ? error.message : '获取恒星信息失败'
      });
    }
  });

  router.get('/stars/:id/compare-epochs', (req: Request, res: Response) => {
    try {
      const id = parseInt(req.params.id);
      const epochs = (req.query.epochs as string)?.split(',') || ['HAN', 'TANG', 'SONG', 'J2000'];
      const comparison = service.compareEpochs(id, epochs as any);
      res.json({
        success: true,
        data: comparison
      });
    } catch (error) {
      res.status(500).json({
        success: false,
        message: error instanceof Error ? error.message : '纪元对比失败'
      });
    }
  });

  router.get('/pole-star/:epoch', (req: Request, res: Response) => {
    try {
      const { epoch } = req.params;
      const poleStar = service.getHistoricalPoleStar(epoch);
      res.json({
        success: true,
        data: poleStar
      });
    } catch (error) {
      res.status(500).json({
        success: false,
        message: error instanceof Error ? error.message : '获取历史北极星失败'
      });
    }
  });

  router.get('/mansions', (req: Request, res: Response) => {
    try {
      const group = req.query.group as string;
      let mansions;
      if (group && ['east', 'north', 'west', 'south'].includes(group)) {
        mansions = service.getMansionsByGroup(group as any);
      } else {
        mansions = service.getTwentyEightMansions();
      }
      res.json({
        success: true,
        data: mansions
      });
    } catch (error) {
      res.status(500).json({
        success: false,
        message: error instanceof Error ? error.message : '获取廿八星宿失败'
      });
    }
  });

  router.get('/mansions/:id', (req: Request, res: Response) => {
    try {
      const id = parseInt(req.params.id);
      const mansion = service.getMansionById(id);
      if (!mansion) {
        return res.status(404).json({
          success: false,
          message: '星宿不存在'
        });
      }
      res.json({
        success: true,
        data: mansion
      });
    } catch (error) {
      res.status(500).json({
        success: false,
        message: error instanceof Error ? error.message : '获取星宿失败'
      });
    }
  });

  router.get('/solar-terms', (req: Request, res: Response) => {
    try {
      const month = req.query.month;
      let terms;
      if (month) {
        terms = service.getSolarTermsByMonth(parseInt(month as string));
      } else {
        terms = service.getAllSolarTerms();
      }
      res.json({
        success: true,
        data: terms
      });
    } catch (error) {
      res.status(500).json({
        success: false,
        message: error instanceof Error ? error.message : '获取节气失败'
      });
    }
  });

  router.get('/solar-terms/:id', (req: Request, res: Response) => {
    try {
      const id = parseInt(req.params.id);
      const term = service.getSolarTermById(id);
      if (!term) {
        return res.status(404).json({
          success: false,
          message: '节气不存在'
        });
      }
      res.json({
        success: true,
        data: term
      });
    } catch (error) {
      res.status(500).json({
        success: false,
        message: error instanceof Error ? error.message : '获取节气失败'
      });
    }
  });

  router.get('/summary', (req: Request, res: Response) => {
    try {
      const dateParam = req.query.date as string;
      const date = dateParam ? new Date(dateParam) : new Date();
      const summary = service.getAstronomicalSummary(date);
      res.json({
        success: true,
        data: summary
      });
    } catch (error) {
      res.status(500).json({
        success: false,
        message: error instanceof Error ? error.message : '获取天文摘要失败'
      });
    }
  });

  router.get('/stars/:id/position/:epoch', (req: Request, res: Response) => {
    try {
      const starId = parseInt(req.params.id);
      const epoch = req.params.epoch as EpochName;
      const position = service.calculateStarPositionAtEpoch(starId, epoch);
      res.json({
        success: true,
        data: position
      });
    } catch (error) {
      res.status(500).json({
        success: false,
        message: error instanceof Error ? error.message : '计算纪元星位失败'
      });
    }
  });

  router.get('/stars/:id/report', (req: Request, res: Response) => {
    try {
      const starId = parseInt(req.params.id);
      const report = service.generateEpochComparisonReport(starId);
      res.type('text/plain');
      res.send(report);
    } catch (error) {
      res.status(500).json({
        success: false,
        message: error instanceof Error ? error.message : '生成纪元对比报告失败'
      });
    }
  });

  router.get('/star-officials', (req: Request, res: Response) => {
    try {
      const mansionId = req.query.mansionId;
      let officials;
      if (mansionId) {
        officials = service.getStarOfficialsByMansion(parseInt(mansionId as string));
      } else {
        officials = service.getAllStarOfficials();
      }
      res.json({
        success: true,
        data: officials
      });
    } catch (error) {
      res.status(500).json({
        success: false,
        message: error instanceof Error ? error.message : '获取星官失败'
      });
    }
  });

  router.get('/pole-star-history', (req: Request, res: Response) => {
    try {
      const epochs = ['HAN', 'TANG', 'SONG', 'B1950', 'J2000'];
      const history = epochs.map(epoch => service.getHistoricalPoleStar(epoch));
      res.json({
        success: true,
        data: history
      });
    } catch (error) {
      res.status(500).json({
        success: false,
        message: error instanceof Error ? error.message : '获取北极星历史失败'
      });
    }
  });

  router.get('/observation-analysis', (req: Request, res: Response) => {
    try {
      const dateParam = req.query.date as string;
      const date = dateParam ? new Date(dateParam) : new Date();
      const summary = service.getAstronomicalSummary(date);
      const poleStarHistory = ['HAN', 'TANG', 'SONG', 'J2000'].map(epoch =>
        service.getHistoricalPoleStar(epoch)
      );

      res.json({
        success: true,
        data: {
          currentObservation: summary,
          poleStarTimeline: poleStarHistory,
          precessionRate: {
            ra: 0.01396,
            dec: 0.00858,
            unit: 'degrees/year',
            description: '约每71.6年赤经偏移1度，赤纬偏移0.6度'
          },
          historicalEpochs: [
            { name: '汉代', years: '-206 ~ 220', poleStar: '帝星 (Kochab)' },
            { name: '唐代', years: '618 ~ 907', poleStar: '勾陈一 (Polaris)' },
            { name: '宋代', years: '960 ~ 1279', poleStar: '勾陈一 (Polaris)' },
            { name: '现代', years: '1975 ~ 2025', poleStar: '勾陈一 (Polaris)' }
          ]
        }
      });
    } catch (error) {
      res.status(500).json({
        success: false,
        message: error instanceof Error ? error.message : '获取观测分析失败'
      });
    }
  });

  router.get('/planets', (req: Request, res: Response) => {
    try {
      const planets = service.getAllPlanets();
      res.json({
        success: true,
        data: planets
      });
    } catch (error) {
      res.status(500).json({
        success: false,
        message: error instanceof Error ? error.message : '获取行星列表失败'
      });
    }
  });

  router.get('/star-charts', (req: Request, res: Response) => {
    try {
      const charts = service.getAllStarCharts();
      res.json({
        success: true,
        data: charts
      });
    } catch (error) {
      res.status(500).json({
        success: false,
        message: error instanceof Error ? error.message : '获取星图列表失败'
      });
    }
  });

  router.get('/star-charts/:id', (req: Request, res: Response) => {
    try {
      const id = parseInt(req.params.id);
      const chart = service.getStarChartById(id);
      if (!chart) {
        return res.status(404).json({
          success: false,
          message: '星图不存在'
        });
      }
      res.json({
        success: true,
        data: chart
      });
    } catch (error) {
      res.status(500).json({
        success: false,
        message: error instanceof Error ? error.message : '获取星图失败'
      });
    }
  });

  router.post('/star-charts', (req: Request, res: Response) => {
    try {
      const chart = service.createStarChart(req.body);
      res.status(201).json({
        success: true,
        data: chart
      });
    } catch (error) {
      res.status(400).json({
        success: false,
        message: error instanceof Error ? error.message : '创建星图失败'
      });
    }
  });

  router.delete('/star-charts/:id', (req: Request, res: Response) => {
    try {
      const id = parseInt(req.params.id);
      const success = service.deleteStarChart(id);
      if (!success) {
        return res.status(404).json({
          success: false,
          message: '星图不存在'
        });
      }
      res.json({
        success: true,
        message: '星图已删除'
      });
    } catch (error) {
      res.status(500).json({
        success: false,
        message: error instanceof Error ? error.message : '删除星图失败'
      });
    }
  });

  router.get('/mansions', (req: Request, res: Response) => {
    try {
      const group = req.query.group as string | undefined;
      if (group && ['east', 'north', 'west', 'south'].includes(group)) {
        const mansions = service.getMansionsByGroup(group as any);
        return res.json({ success: true, data: mansions });
      }
      const mansions = service.getTwentyEightMansions();
      res.json({ success: true, data: mansions });
    } catch (error) {
      res.status(500).json({
        success: false,
        message: error instanceof Error ? error.message : '获取二十八宿失败'
      });
    }
  });

  router.get('/mansions/:id', (req: Request, res: Response) => {
    try {
      const id = parseInt(req.params.id);
      const mansion = service.getMansionById(id);
      if (!mansion) {
        return res.status(404).json({ success: false, message: '宿不存在' });
      }
      res.json({ success: true, data: mansion });
    } catch (error) {
      res.status(500).json({
        success: false,
        message: error instanceof Error ? error.message : '获取宿信息失败'
      });
    }
  });

  router.get('/solar-terms', (req: Request, res: Response) => {
    try {
      const month = req.query.month ? parseInt(req.query.month as string) : undefined;
      if (month) {
        const terms = service.getSolarTermsByMonth(month);
        return res.json({ success: true, data: terms });
      }
      const terms = service.getAllSolarTerms();
      res.json({ success: true, data: terms });
    } catch (error) {
      res.status(500).json({
        success: false,
        message: error instanceof Error ? error.message : '获取节气失败'
      });
    }
  });

  router.get('/solar-terms/current', (req: Request, res: Response) => {
    try {
      const dateStr = req.query.date as string;
      const date = dateStr ? new Date(dateStr) : new Date();
      const term = service.getCurrentSolarTerm(date);
      res.json({ success: true, data: term });
    } catch (error) {
      res.status(500).json({
        success: false,
        message: error instanceof Error ? error.message : '获取当前节气失败'
      });
    }
  });

  router.get('/solar-terms/:id', (req: Request, res: Response) => {
    try {
      const id = parseInt(req.params.id);
      const term = service.getSolarTermById(id);
      if (!term) {
        return res.status(404).json({ success: false, message: '节气不存在' });
      }
      res.json({ success: true, data: term });
    } catch (error) {
      res.status(500).json({
        success: false,
        message: error instanceof Error ? error.message : '获取节气失败'
      });
    }
  });

  router.get('/star-officials', (req: Request, res: Response) => {
    try {
      const mansionId = req.query.mansionId ? parseInt(req.query.mansionId as string) : undefined;
      if (mansionId) {
        const officials = service.getStarOfficialsByMansion(mansionId);
        return res.json({ success: true, data: officials });
      }
      const officials = service.getAllStarOfficials();
      res.json({ success: true, data: officials });
    } catch (error) {
      res.status(500).json({
        success: false,
        message: error instanceof Error ? error.message : '获取星官失败'
      });
    }
  });

  router.get('/star-officials/:id', (req: Request, res: Response) => {
    try {
      const id = parseInt(req.params.id);
      const official = service.getStarOfficialById(id);
      if (!official) {
        return res.status(404).json({ success: false, message: '星官不存在' });
      }
      res.json({ success: true, data: official });
    } catch (error) {
      res.status(500).json({
        success: false,
        message: error instanceof Error ? error.message : '获取星官失败'
      });
    }
  });

  router.get('/stars/:id/position', (req: Request, res: Response) => {
    try {
      const id = parseInt(req.params.id);
      const epoch = (req.query.epoch as string) || 'J2000';
      const position = service.calculateStarPositionAtEpoch(id, epoch as any);
      res.json({ success: true, data: position });
    } catch (error) {
      res.status(500).json({
        success: false,
        message: error instanceof Error ? error.message : '计算星位失败'
      });
    }
  });

  router.get('/summary', (req: Request, res: Response) => {
    try {
      const dateStr = req.query.date as string;
      const date = dateStr ? new Date(dateStr) : new Date();
      const summary = service.getAstronomicalSummary(date);
      res.json({ success: true, data: summary });
    } catch (error) {
      res.status(500).json({
        success: false,
        message: error instanceof Error ? error.message : '获取天文摘要失败'
      });
    }
  });

  return router;
}
