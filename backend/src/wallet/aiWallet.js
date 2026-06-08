import { Ed25519Keypair } from '@mysten/sui/keypairs/ed25519';
import { Transaction } from '@mysten/sui/transactions';
import { suiClient, PACKAGE_ID, MODULE, REGISTRY_ID, CLOCK_ID } from '../services/suiService.js';
import dotenv from 'dotenv';
dotenv.config();

let _keypair = null;

/**
 * Returns the AI arbitrator keypair (lazy-loaded).
 */
function getKeypair() {
  if (_keypair) return _keypair;

  const secretKey = process.env.AI_ARBITRATOR_PRIVATE_KEY;
  if (!secretKey) {
    throw new Error('AI_ARBITRATOR_PRIVATE_KEY is not set in environment variables');
  }

  // Support both base64 and hex formats
  try {
    _keypair = Ed25519Keypair.fromSecretKey(secretKey);
  } catch {
    // Try as bech32 (suiprivkey...)
    _keypair = Ed25519Keypair.fromSecretKey(secretKey);
  }

  console.log(`[AiWallet] AI arbitrator address: ${_keypair.getPublicKey().toSuiAddress()}`);
  return _keypair;
}

/**
 * Returns the on-chain address of the AI arbitrator wallet.
 */
export function getAiArbitratorAddress() {
  return getKeypair().getPublicKey().toSuiAddress();
}

/**
 * Executes the arbitration decision on-chain.
 * @param {string} contractId
 * @param {'RESUME' | 'FREELANCER_WINS' | 'CLIENT_WINS'} decision
 * @param {string} freelancerAddress
 * @param {string} clientAddress
 * @returns {Promise<string>} transaction digest
 */
export async function executeResolution(contractId, decision, freelancerAddress, clientAddress) {
  const keypair = getKeypair();
  const sender = keypair.getPublicKey().toSuiAddress();

  const tx = new Transaction();
  tx.setSender(sender);

  if (decision === 'RESUME') {
    // Resume the contract — parties continue normally
    tx.moveCall({
      target: `${PACKAGE_ID}::${MODULE}::resume_contract_arbitrator`,
      arguments: [tx.object(contractId)],
    });
    console.log(`[AiWallet] Executing RESUME for contract ${contractId.slice(0, 10)}...`);
  } else {
    // Determine the winner address
    const winnerAddress = decision === 'FREELANCER_WINS' ? freelancerAddress : clientAddress;

    tx.moveCall({
      target: `${PACKAGE_ID}::${MODULE}::resolve_dispute_arbitrator`,
      arguments: [
        tx.object(REGISTRY_ID),
        tx.object(contractId),
        tx.pure.address(winnerAddress),
      ],
    });
    console.log(`[AiWallet] Executing ${decision} → winner: ${winnerAddress.slice(0, 10)}... for contract ${contractId.slice(0, 10)}...`);
  }

  const { bytes, signature } = await tx.sign({ client: suiClient, signer: keypair });

  const result = await suiClient.executeTransactionBlock({
    transactionBlock: bytes,
    signature,
    options: { showEffects: true, showEvents: true },
  });

  if (result.effects?.status?.status !== 'success') {
    throw new Error(`Transaction failed: ${result.effects?.status?.error ?? 'unknown error'}`);
  }

  console.log(`[AiWallet] Transaction confirmed: ${result.digest}`);
  return result.digest;
}
