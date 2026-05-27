import { Router, Request, Response } from 'express';
import {
  generateCustomerQuestion,
  generateFeedback,
  generateSummary,
  generateCoachInsight,
  isAiConfigured,
  getUsageRecords,
  getUsageSummary,
} from '../aiClient.js';

const router = Router();

// 中间件：检查 AI 是否可用
function checkAiAvailability(_req: Request, res: Response, next: () => void) {
  if (!isAiConfigured()) {
    res.status(503).json({
      error: 'MIMO_API_KEY not configured',
      message: 'AI service is not available. Please configure MIMO_API_KEY in .env file.',
    });
    return;
  }
  next();
}

// POST /api/ai/customer-question
router.post('/customer-question', checkAiAvailability, async (req: Request, res: Response) => {
  try {
    const { prompt } = req.body;
    if (!prompt) {
      res.status(400).json({ error: 'Missing required field: prompt' });
      return;
    }

    const result = await generateCustomerQuestion(prompt);
    res.json(result);
  } catch (error) {
    console.error('[aiRoutes] customer-question error:', error);
    res.status(500).json({
      error: 'AI generation failed',
      message: error instanceof Error ? error.message : 'Unknown error',
    });
  }
});

// POST /api/ai/feedback
router.post('/feedback', checkAiAvailability, async (req: Request, res: Response) => {
  try {
    const { prompt, mode } = req.body;
    if (!prompt) {
      res.status(400).json({ error: 'Missing required field: prompt' });
      return;
    }

    const feedbackMode = (mode === 'concise' ? 'concise' : 'detailed') as 'concise' | 'detailed';
    const result = await generateFeedback(prompt, feedbackMode);
    res.json(result);
  } catch (error) {
    console.error('[aiRoutes] feedback error:', error);
    res.status(500).json({
      error: 'AI generation failed',
      message: error instanceof Error ? error.message : 'Unknown error',
    });
  }
});

// POST /api/ai/summary
router.post('/summary', checkAiAvailability, async (req: Request, res: Response) => {
  try {
    const { prompt } = req.body;
    if (!prompt) {
      res.status(400).json({ error: 'Missing required field: prompt' });
      return;
    }

    const result = await generateSummary(prompt);
    res.json(result);
  } catch (error) {
    console.error('[aiRoutes] summary error:', error);
    res.status(500).json({
      error: 'AI generation failed',
      message: error instanceof Error ? error.message : 'Unknown error',
    });
  }
});

// POST /api/ai/coach-insight
router.post('/coach-insight', checkAiAvailability, async (req: Request, res: Response) => {
  try {
    const { prompt } = req.body;
    if (!prompt) {
      res.status(400).json({ error: 'Missing required field: prompt' });
      return;
    }
    const result = await generateCoachInsight(prompt);
    res.json(result);
  } catch (error) {
    console.error('[aiRoutes] coach-insight error:', error);
    res.status(500).json({
      error: 'AI generation failed',
      message: error instanceof Error ? error.message : 'Unknown error',
    });
  }
});

// GET /api/ai/status — AI 服务状态 + 用量摘要
router.get('/status', (_req: Request, res: Response) => {
  const summary = getUsageSummary();
  res.json({
    configured: isAiConfigured(),
    mode: isAiConfigured() ? 'api' : 'mock',
    model: process.env.MIMO_MODEL || 'mimo-v2.5-pro',
    usage: summary,
  });
});

// GET /api/ai/usage — 详细用量记录（最近 50 条）
router.get('/usage', (_req: Request, res: Response) => {
  const records = getUsageRecords().slice(-50);
  const summary = getUsageSummary();
  res.json({ summary, records });
});

export default router;
