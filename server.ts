import 'dotenv/config';
import express, { type Request, type Response } from 'express';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { GoogleGenAI } from '@google/genai';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT || 3000);
const isProduction = process.env.NODE_ENV === 'production';

const ALLOWED_MODULES = new Set([
  'fuel-loss-detection',
  'smart-fuel-inventory',
  'ai-sales-forecasting',
  'employee-shifts',
  'cash-management',
  'ai-queue-prediction',
  'predictive-maintenance',
  'fuel-quality',
  'ai-business-reports',
  'fire-safety',
]);

const MODULE_LABELS: Record<string, string> = {
  'fuel-loss-detection': 'Fuel Loss Detection',
  'smart-fuel-inventory': 'Smart Fuel Inventory',
  'ai-sales-forecasting': 'Sales Forecasting',
  'employee-shifts': 'Employee & Shift Management',
  'cash-management': 'Cash Management',
  'ai-queue-prediction': 'Queue Prediction',
  'predictive-maintenance': 'Predictive Maintenance',
  'fuel-quality': 'Fuel Quality Management (Lab Report Review Only)',
  'ai-business-reports': 'Business Reports',
  'fire-safety': 'Fire & Safety Management',
};

function getGeminiClient(): GoogleGenAI | null {
  const apiKey = process.env.GEMINI_API_KEY?.trim();
  if (!apiKey || apiKey === 'MY_GEMINI_API_KEY') {
    return null;
  }
  return new GoogleGenAI({
    apiKey,
    httpOptions: { headers: { 'User-Agent': 'aistudio-build' } },
  });
}

function getSystemInstruction(moduleId: string): string {
  const base =
    'You are an operations analyst for a petrol pump management platform called FuelGuard AI. ' +
    'Analyze ONLY the structured figures provided by the user. Be concise, practical, and factual. ' +
    'Clearly note when provided records are marked as sample/demo data. ' +
    'Return plain structured text with short headings or bullet points (no markdown code fences). ' +
    'Do not invent readings, pump IDs, or lab values that were not supplied. ' +
    'Keep the response under 220 words.';

  if (moduleId === 'fuel-quality') {
    return (
      base +
      ' IMPORTANT: Never claim AI can physically test fuel. State explicitly that analysis is based only on submitted laboratory or inspection report numbers.'
    );
  }
  return base;
}

const app = express();
app.disable('x-powered-by');
app.use(express.json({ limit: '100kb' }));

app.get('/api/ai/status', (_req: Request, res: Response) => {
  const geminiConfigured = getGeminiClient() !== null;
  res.json({
    geminiConfigured,
    model: 'gemini-helium',
  });
});

app.post('/api/ai/analyze', async (req: Request, res: Response) => {
  const body = req.body as {
    moduleId?: unknown;
    question?: unknown;
    data?: unknown;
    isDemoData?: unknown;
  };

  const moduleId = typeof body?.moduleId === 'string' ? body.moduleId.trim() : '';
  if (!ALLOWED_MODULES.has(moduleId)) {
    res.status(400).json({ error: 'Invalid or unsupported module identifier.' });
    return;
  }

  const ai = getGeminiClient();
  if (!ai) {
    res.status(503).json({
      error:
        'Gemini AI is not configured on this server. Add GEMINI_API_KEY in Settings > Secrets to enable live analysis.',
      code: 'GEMINI_NOT_CONFIGURED',
    });
    return;
  }

  if (body.data === undefined || body.data === null || typeof body.data !== 'object') {
    res.status(400).json({ error: 'Structured module data is required for analysis.' });
    return;
  }

  let serializedData: string;
  try {
    serializedData = JSON.stringify(body.data);
  } catch {
    res.status(400).json({ error: 'Unable to serialize submitted module data.' });
    return;
  }

  if (serializedData.length > 40000) {
    res.status(413).json({ error: 'Submitted dataset is too large. Filter the records and retry.' });
    return;
  }

  const question =
    typeof body.question === 'string' && body.question.trim().length > 0
      ? body.question.trim().slice(0, 400)
      : 'Summarize the key findings, risks/anomalies, and top 3 practical next actions.';

  const dataSourceNote = body.isDemoData === false ? 'User-entered / database records' : 'Sample demo data';
  const prompt =
    `Module: ${MODULE_LABELS[moduleId] ?? moduleId}\n` +
    `Data Source: ${dataSourceNote}\n` +
    `Focus Question: ${question}\n` +
    `Dataset (JSON):\n${serializedData}`;

  try {
    const interaction = await ai.interactions.create({
      model: 'gemini-helium',
      system_instruction: getSystemInstruction(moduleId),
      input: prompt,
      generation_config: { thinking_level: 'low' },
      store: false,
    });

    const text = interaction.output_text?.trim();
    if (!text) {
      res.status(502).json({
        error: 'Gemini returned an empty response. Please try again.',
      });
      return;
    }

    res.json({
      analysis: text,
      model: 'gemini-helium',
      analyzedAt: new Date().toISOString(),
      dataSource: dataSourceNote,
    });
  } catch (err) {
    const message =
      err instanceof Error && err.message ? err.message : 'Upstream AI request failed.';
    const lower = message.toLowerCase();
    if (lower.includes('429') || lower.includes('resource_exhausted')) {
      res.status(429).json({
        error:
          'Gemini quota exceeded right now. Please wait a moment or check your billing tier in Settings > Secrets.',
      });
      return;
    }
    if (lower.includes('403') || lower.includes('permission_denied') || lower.includes('api_key_invalid')) {
      res.status(401).json({
        error: 'Invalid or unauthorized GEMINI_API_KEY. Check Settings > Secrets.',
      });
      return;
    }
    res.status(502).json({
      error: 'Unable to complete Gemini analysis at this time. Please retry.',
    });
  }
});

async function startServer() {
  if (!isProduction) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.resolve(__dirname, 'dist');
    if (fs.existsSync(distPath)) {
      app.use(express.static(distPath));
      app.get('*', (_req, res) => {
        res.sendFile(path.join(distPath, 'index.html'));
      });
    }
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`FuelGuard AI server listening on http://localhost:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start FuelGuard AI server:', err);
  process.exit(1);
});
