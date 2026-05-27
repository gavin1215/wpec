/**
 * Wearable PM English Coach — Server
 * - 生产模式：serve dist/ + /api/ai/*
 * - 开发模式：仅 /api/ai/*（前端由 Vite dev server 提供）
 * - 支持 TRIAL_ACCESS_CODE 保护 AI 接口
 */

import 'dotenv/config';
import express from 'express';
import cors from 'cors';
import path from 'path';
import { fileURLToPath } from 'url';
import aiRoutes from './routes/aiRoutes.js';
import { isAiConfigured, validateMimoConfig, getAiProviderConfig } from './aiClient.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const app = express();
const PORT = parseInt(process.env.SERVER_PORT || '3001', 10);
const isProduction = process.env.NODE_ENV === 'production';

app.use(cors());
app.use(express.json({ limit: '100kb' }));

// Trial access code check for /api/ai/* routes
const TRIAL_CODE = process.env.TRIAL_ACCESS_CODE;
if (TRIAL_CODE) {
  app.use('/api/ai', (req, res, next) => {
    const header = req.headers['x-wpec-trial-code'] as string | undefined;
    if (header !== TRIAL_CODE) {
      res.status(401).json({ error: 'invalid_trial_code', message: 'Trial access code required to use AI API.' });
      return;
    }
    next();
  });
  console.log('[Server] TRIAL_ACCESS_CODE enabled — AI routes protected');
}

// AI routes
app.use('/api/ai', aiRoutes);

// Health check
app.get('/api/health', (_req, res) => {
  res.json({ status: 'ok', timestamp: new Date().toISOString() });
});

// Production: serve static frontend
if (isProduction) {
  const distPath = path.resolve(__dirname, '..', 'dist');
  app.use(express.static(distPath));
  app.get('*', (_req, res) => {
    res.sendFile(path.join(distPath, 'index.html'));
  });
}

app.listen(PORT, () => {
  const configured = isAiConfigured();
  const cfg = getAiProviderConfig();
  const keyType = cfg.isTokenPlan ? 'Token Plan' : cfg.isPayPerUse ? '按量付费' : (configured ? 'custom' : 'N/A');

  console.log(`[Server] Mode: ${isProduction ? 'production' : 'development'}`);
  console.log(`[Server] Port: ${PORT}`);
  console.log(`[Server] Provider: ${cfg.provider} (OpenAI-compatible)`);
  console.log(`[Server] Model: ${cfg.model}`);
  console.log(`[Server] Base URL: ${cfg.baseUrl}`);
  console.log(`[Server] Auth: ${cfg.authHeaderType}`);
  console.log(`[Server] API Key detected: ${configured ? `YES (${keyType})` : 'NO'}`);

  const warnings = validateMimoConfig();
  if (warnings.length > 0) {
    console.log('[Server] Warnings:');
    warnings.forEach((w) => console.log(`  ${w}`));
  }
  if (!configured) {
    console.log('[Server] AI endpoints will return 503 — configure API key in .env');
  }
});
