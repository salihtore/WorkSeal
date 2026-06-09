import { GoogleGenerativeAI } from '@google/generative-ai';
import dotenv from 'dotenv';
dotenv.config();

const genAI = new GoogleGenerativeAI(process.env.GEMINI_API_KEY);

/**
 * Formats MIST amount to a readable SUI string.
 */
function mistToSui(mist) {
  return (Number(mist) / 1_000_000_000).toFixed(4);
}

/**
 * Formats a unix timestamp (ms) to a readable date string.
 */
function formatTs(ts) {
  if (!ts) return 'unknown';
  return new Date(ts).toISOString().replace('T', ' ').slice(0, 19) + ' UTC';
}

/**
 * Builds the structured prompt for Gemini.
 */
function buildPrompt(contract, proofContents) {
  const { title, description, deadline, total_budget, milestones, dispute_history, messages, client_arbitrator_messages, freelancer_arbitrator_messages } = contract;

  const milestonesSection = milestones
    .map((m, i) => {
      const proof = proofContents[i];
      return [
        `  Milestone ${i + 1}: "${m.title}"`,
        `    Amount: ${mistToSui(m.amount)} SUI`,
        `    Completed by freelancer: ${m.is_completed}`,
        `    Paid: ${m.is_paid}`,
        m.proof_link ? `    Proof Link: ${m.proof_link}` : '    Proof Link: (none)',
        m.proof_notes ? `    Proof Notes: ${m.proof_notes}` : '',
        proof ? `    Proof Content (fetched):\n${proof.split('\n').map(l => `      ${l}`).join('\n')}` : '    Proof Content: (inaccessible or empty)',
      ].filter(Boolean).join('\n');
    })
    .join('\n\n');

  const formatMessages = (msgs, label) => {
    if (!msgs || msgs.length === 0) return `${label}: (no messages)`;
    return `${label}:\n` + msgs
      .sort((a, b) => a.timestamp - b.timestamp)
      .map(m => `  [${formatTs(m.timestamp)}] ${m.sender.slice(0, 10)}...: ${m.content}`)
      .join('\n');
  };

  const disputeSection = dispute_history
    .map((d, i) =>
      `  Dispute ${i + 1}:\n    Raised by: ${d.raised_by}\n    Reason: "${d.reason}"\n    Time: ${formatTs(d.timestamp)}`
    )
    .join('\n');

  const prompt = `
You are an impartial blockchain arbitrator for WorkSeal, a decentralized freelance platform on the Sui blockchain. Your task is to analyze a disputed smart contract and make a binding decision.

═══════════════════════════════════════════
CONTRACT DETAILS
═══════════════════════════════════════════
Title: ${title}
Description: ${description}
Total Budget: ${mistToSui(total_budget)} SUI
Deadline: ${formatTs(deadline)}

MILESTONES:
${milestonesSection}

═══════════════════════════════════════════
DISPUTE INFORMATION
═══════════════════════════════════════════
${disputeSection}

═══════════════════════════════════════════
COMMUNICATION RECORDS
═══════════════════════════════════════════
${formatMessages(messages, 'Group Chat (all parties)')}

${formatMessages(client_arbitrator_messages, 'Arbitrator ↔ Client Private Channel')}

${formatMessages(freelancer_arbitrator_messages, 'Arbitrator ↔ Freelancer Private Channel')}

═══════════════════════════════════════════
DECISION INSTRUCTIONS
═══════════════════════════════════════════
Based SOLELY on the evidence above, make exactly ONE of these decisions:

1. RESUME — The dispute appears resolvable or the contract can continue.
   Use this if: the issue is a misunderstanding, the freelancer needs another chance, or work is partially complete and ongoing.

2. FREELANCER_WINS — The freelancer has fulfilled their obligations.
   Use this if: proof is credible, deliverables match the contract scope, and the client's objections lack merit.

3. CLIENT_WINS — The freelancer has failed to deliver as agreed.
   Use this if: proof is missing, deliverables are clearly deficient, or contractual terms were not met.

Respond with ONLY valid JSON in this exact format (no markdown, no extra text):
{
  "decision": "RESUME" | "FREELANCER_WINS" | "CLIENT_WINS",
  "reasoning": "A clear, professional 2-4 sentence explanation of your decision based on the evidence."
}
`.trim();

  return prompt;
}

/**
 * Analyzes a dispute using Google Gemini and returns a structured decision.
 * @param {object} contract - Parsed WorkContract object
 * @param {string[]} proofContents - Array of fetched proof content (one per milestone, null if unavailable)
 * @returns {Promise<{ decision: string, reasoning: string }>}
 */
export async function analyzeDispute(contract, proofContents) {
  const prompt = buildPrompt(contract, proofContents);

  const candidateModels = [
    'gemini-3.5-flash',
    'gemini-2.5-flash',
    'gemini-flash-latest',
    'gemini-1.5-flash',
    'gemini-2.0-flash'
  ];

  let lastError = null;

  for (const modelName of candidateModels) {
    try {
      console.log(`[GeminiService] Sending dispute to Gemini for analysis (model: ${modelName})...`);
      const modelInstance = genAI.getGenerativeModel({ model: modelName });
      const result = await modelInstance.generateContent(prompt);
      const text = result.response.text().trim();

      console.log(`[GeminiService] Raw Gemini response (${modelName}):`, text.slice(0, 200));

      // Strip potential markdown fences
      const cleaned = text.replace(/^```json\s*/i, '').replace(/```\s*$/i, '').trim();

      let parsed;
      try {
        parsed = JSON.parse(cleaned);
      } catch {
        throw new Error(`Gemini returned invalid JSON: ${cleaned.slice(0, 200)}`);
      }

      const validDecisions = ['RESUME', 'FREELANCER_WINS', 'CLIENT_WINS'];
      if (!validDecisions.includes(parsed.decision)) {
        throw new Error(`Invalid decision value: ${parsed.decision}`);
      }

      if (typeof parsed.reasoning !== 'string' || parsed.reasoning.length < 5) {
        throw new Error('Gemini reasoning is missing or too short');
      }

      console.log(`[GeminiService] Success with ${modelName}. Decision: ${parsed.decision}`);
      return { decision: parsed.decision, reasoning: parsed.reasoning };
    } catch (err) {
      console.warn(`[GeminiService] Model ${modelName} failed: ${err.message}`);
      lastError = err;
    }
  }

  throw lastError || new Error('All Gemini candidate models failed to generate a response');
}
