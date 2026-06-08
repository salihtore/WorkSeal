import { SuiClient, getFullnodeUrl } from '@mysten/sui/client';
import dotenv from 'dotenv';
dotenv.config();

const network = process.env.SUI_NETWORK || 'testnet';
const rpcUrl = process.env.SUI_FULLNODE_URL || getFullnodeUrl(network);

export const suiClient = new SuiClient({ url: rpcUrl });

export const PACKAGE_ID = process.env.WORKSEAL_PACKAGE_ID;
export const MODULE = process.env.WORKSEAL_MODULE || 'workseal';
export const REGISTRY_ID = process.env.ARBITRATOR_REGISTRY_ID;
export const CLOCK_ID = process.env.CLOCK_OBJECT_ID || '0x6';

// ── Validate required env vars at startup ──
if (!PACKAGE_ID) {
  console.error('[SuiService] WORKSEAL_PACKAGE_ID is missing. Create backend/.env from .env.example');
  process.exit(1);
}
if (!REGISTRY_ID) {
  console.error('[SuiService] ARBITRATOR_REGISTRY_ID is missing. Create backend/.env from .env.example');
  process.exit(1);
}

const EVENT_TYPE = `${PACKAGE_ID}::${MODULE}::DisputeRaisedEvent`;
console.log(`[SuiService] Network : ${rpcUrl}`);
console.log(`[SuiService] Watching: ${EVENT_TYPE}`);

/**
 * Fetches a WorkContract object from the Sui blockchain and parses it.
 */
export async function fetchContractObject(contractId) {
  const res = await suiClient.getObject({
    id: contractId,
    options: { showContent: true },
  });

  if (res.error) throw new Error(`Sui RPC error: ${res.error.code}`);
  if (res.data?.content?.dataType !== 'moveObject') {
    throw new Error('Object is not a Move object');
  }

  const f = res.data.content.fields;

  const parseOption = (opt) => {
    if (!opt) return null;
    if (typeof opt === 'string') return opt;
    return opt?.fields?.vec?.[0] ?? null;
  };

  const parseMessages = (arr) =>
    (arr || []).map((m) => ({
      sender: m.fields.sender,
      content: m.fields.content,
      timestamp: Number(m.fields.timestamp),
    }));

  return {
    id: f.id.id,
    title: f.title,
    description: f.description,
    client: f.client,
    freelancer: parseOption(f.freelancer),
    total_budget: BigInt(f.total_budget),
    status: Number(f.status),
    deadline: Number(f.deadline),
    created_at: Number(f.created_at),
    arbitrator: parseOption(f.arbitrator),

    milestones: (f.milestones || []).map((m) => ({
      title: m.fields.title,
      amount: BigInt(m.fields.amount),
      is_completed: m.fields.is_completed,
      is_paid: m.fields.is_paid,
      proof_link: parseOption(m.fields.proof_link),
      proof_notes: parseOption(m.fields.proof_notes),
    })),

    dispute_history: (f.dispute_history || []).map((d) => ({
      raised_by: d.fields.raised_by,
      reason: d.fields.reason,
      timestamp: Number(d.fields.timestamp),
    })),

    messages: parseMessages(f.messages),
    client_arbitrator_messages: parseMessages(f.client_arbitrator_messages),
    freelancer_arbitrator_messages: parseMessages(f.freelancer_arbitrator_messages),
  };
}

/**
 * Subscribes to DisputeRaisedEvent on-chain and invokes callback with contractId.
 * Polls every 8 seconds. Never passes null cursor to avoid RPC "Invalid params" errors.
 */
export async function subscribeToDisputeEvents(callback) {
  console.log('[SuiService] Starting event subscription...');

  const seenTxDigests = new Set();
  let initialized = false;

  const poll = async () => {
    try {
      const events = await suiClient.queryEvents({
        query: { MoveEventType: EVENT_TYPE },
        limit: 20,
        order: 'descending',
      });

      if (!initialized) {
        for (const event of events.data) {
          seenTxDigests.add(event.id.txDigest);
        }
        initialized = true;
        console.log(`[SuiService] Ready. Skipped ${seenTxDigests.size} existing event(s). Watching for new disputes...`);
        return;
      }

      for (const event of events.data) {
        const txDigest = event.id.txDigest;
        if (seenTxDigests.has(txDigest)) continue;
        seenTxDigests.add(txDigest);

        const contractId = event.parsedJson?.contract_id;
        if (contractId) {
          console.log(`[SuiService] New DisputeRaisedEvent → ${contractId}`);
          callback(contractId).catch((err) =>
            console.error(`[SuiService] Callback error for ${contractId}:`, err.message)
          );
        }
      }
    } catch (err) {
      console.error('[SuiService] Polling error:', err.message);
    }
  };

  await poll();
  setInterval(poll, 8000);
}
