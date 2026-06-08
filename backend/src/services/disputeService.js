import { fetchContractObject } from './suiService.js';
import { fetchProofContent } from './proofFetcher.js';
import { analyzeDispute } from './geminiService.js';
import { executeResolution } from '../wallet/aiWallet.js';

// In-memory store: contractId → analysis result
// In production, replace with a persistent database (Redis, SQLite, etc.)
const analysisStore = new Map();

// Track which contracts are currently being processed to avoid duplicates
const processingSet = new Set();

/**
 * Returns the current analysis result for a contract, or null.
 * @param {string} contractId
 */
export function getAnalysis(contractId) {
  return analysisStore.get(contractId) ?? null;
}

/**
 * Main orchestration function — called when a dispute is detected.
 * Fetches contract data, runs AI analysis, executes the decision on-chain.
 * @param {string} contractId
 */
export async function handleDispute(contractId) {
  if (processingSet.has(contractId)) {
    console.log(`[DisputeService] Already processing ${contractId.slice(0, 10)}... — skipping`);
    return;
  }

  processingSet.add(contractId);

  // Mark as analyzing
  analysisStore.set(contractId, {
    status: 'analyzing',
    decision: null,
    reasoning: null,
    txDigest: null,
    analyzedAt: null,
    error: null,
  });

  console.log(`\n[DisputeService] ━━ Handling dispute for ${contractId} ━━`);

  try {
    // ── Step 1: Fetch contract from chain ──
    console.log('[DisputeService] Step 1: Fetching contract object...');
    const contract = await fetchContractObject(contractId);

    if (contract.status !== 3) {
      console.warn(`[DisputeService] Contract ${contractId.slice(0, 10)} is not in dispute status (status=${contract.status}). Skipping.`);
      analysisStore.delete(contractId);
      processingSet.delete(contractId);
      return;
    }

    // ── Step 2: Fetch proof contents (best-effort) ──
    console.log('[DisputeService] Step 2: Fetching proof documents...');
    const proofContents = await Promise.all(
      contract.milestones.map((m) => fetchProofContent(m.proof_link))
    );

    // ── Step 3: AI analysis via Gemini ──
    console.log('[DisputeService] Step 3: Running Gemini analysis...');
    const { decision, reasoning } = await analyzeDispute(contract, proofContents);

    // ── Store result (AI recommendation, NO on-chain execution) ──
    const result = {
      status: 'completed',
      decision,
      reasoning,
      txDigest: null,
      analyzedAt: new Date().toISOString(),
      error: null,
    };
    analysisStore.set(contractId, result);

    console.log(`[DisputeService] ✓ Dispute analyzed — Recommendation: ${decision}\n`);
  } catch (err) {
    console.error(`[DisputeService] ✗ Error handling dispute ${contractId}:`, err.message);

    analysisStore.set(contractId, {
      status: 'error',
      decision: null,
      reasoning: null,
      txDigest: null,
      analyzedAt: new Date().toISOString(),
      error: err.message,
    });
  } finally {
    processingSet.delete(contractId);
  }
}
