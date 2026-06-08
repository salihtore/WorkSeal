import express from 'express';
import cors from 'cors';
import dotenv from 'dotenv';
import { subscribeToDisputeEvents } from './services/suiService.js';
import { handleDispute, getAnalysis } from './services/disputeService.js';

dotenv.config();

const app = express();
const PORT = process.env.PORT || 3001;

// ── Middleware ──
app.use(express.json());
app.use(cors({
  origin: [
    process.env.FRONTEND_URL || 'http://localhost:3000',
    'http://localhost:8081', // Expo dev server
    'http://localhost:19006',
  ],
  methods: ['GET', 'POST'],
}));

// ── Routes ──

/**
 * GET /health
 * Health check endpoint.
 */
app.get('/health', (_req, res) => {
  res.json({ status: 'ok', service: 'WorkSeal AI Arbitrator', timestamp: new Date().toISOString() });
});

/**
 * GET /api/dispute-analysis?contractId=0x...
 * Returns the current AI analysis result for a given contract.
 * If not analyzed yet and currently disputed on-chain, automatically triggers analysis.
 */
app.get('/api/dispute-analysis', async (req, res) => {
  const { contractId } = req.query;

  if (!contractId || typeof contractId !== 'string') {
    return res.status(400).json({ error: 'contractId query parameter is required' });
  }

  let analysis = getAnalysis(contractId);

  if (!analysis) {
    try {
      const { fetchContractObject } = await import('./services/suiService.js');
      const contract = await fetchContractObject(contractId);
      
      if (contract && contract.status === 3) {
        console.log(`[Server] Historical dispute detected for ${contractId}. Auto-triggering analysis.`);
        handleDispute(contractId).catch((err) =>
          console.error('[Server] Auto-trigger dispute error:', err.message)
        );
        analysis = getAnalysis(contractId);
      }
    } catch (err) {
      console.warn(`[Server] Failed to auto-trigger analysis check for ${contractId}:`, err.message);
    }
  }

  if (!analysis) {
    return res.json({ status: 'not_started', decision: null, reasoning: null, txDigest: null });
  }

  return res.json(analysis);
});

/**
 * POST /api/trigger-analysis
 * Manually trigger AI analysis for a contract (useful for testing).
 * Body: { contractId: "0x..." }
 */
app.post('/api/trigger-analysis', async (req, res) => {
  const { contractId } = req.body;

  if (!contractId) {
    return res.status(400).json({ error: 'contractId is required in request body' });
  }

  const existing = getAnalysis(contractId);
  if (existing?.status === 'analyzing') {
    return res.json({ message: 'Analysis already in progress', ...existing });
  }

  // Fire and forget — client polls /api/dispute-analysis for result
  handleDispute(contractId).catch((err) =>
    console.error('[Server] Unhandled dispute error:', err.message)
  );

  return res.json({ message: 'Analysis started', contractId });
});

// ── Start ──
app.listen(PORT, async () => {
  console.log(`\n🤖 WorkSeal AI Arbitrator running on port ${PORT}`);
  console.log(`   Health: http://localhost:${PORT}/health`);
  console.log(`   Analysis: http://localhost:${PORT}/api/dispute-analysis?contractId=<id>\n`);

  // Start listening for on-chain dispute events
  subscribeToDisputeEvents(handleDispute);
});

export default app;
