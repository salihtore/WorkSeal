/**
 * Best-effort fetcher for proof links submitted by freelancers.
 * Returns extracted text content or null if the link is inaccessible.
 */

const TIMEOUT_MS = 8000;

const GITHUB_RAW_REGEX = /github\.com\/([^/]+)\/([^/]+)\/blob\/(.+)/;

/**
 * Converts a GitHub blob URL to a raw content URL.
 */
function toGithubRaw(url) {
  const match = url.match(GITHUB_RAW_REGEX);
  if (match) {
    const [, user, repo, rest] = match;
    return `https://raw.githubusercontent.com/${user}/${repo}/${rest}`;
  }
  return url;
}

/**
 * Converts an IPFS URL to use a public gateway.
 */
function normalizeIpfs(url) {
  if (url.startsWith('ipfs://')) {
    return `https://ipfs.io/ipfs/${url.slice(7)}`;
  }
  return url;
}

/**
 * Fetches the text content of a URL with a timeout.
 * Returns null on any error.
 */
async function fetchWithTimeout(url, ms = TIMEOUT_MS) {
  const { default: fetch } = await import('node-fetch');
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), ms);

  try {
    const res = await fetch(url, {
      signal: controller.signal,
      headers: { 'User-Agent': 'WorkSeal-AI-Arbitrator/1.0' },
    });

    if (!res.ok) return null;

    const contentType = res.headers.get('content-type') || '';

    // Only process text-based content
    if (
      contentType.includes('text') ||
      contentType.includes('json') ||
      contentType.includes('javascript') ||
      contentType.includes('markdown')
    ) {
      const text = await res.text();
      // Truncate to avoid overwhelming the LLM
      return text.slice(0, 3000);
    }

    return `[Non-text content: ${contentType}]`;
  } catch {
    return null;
  } finally {
    clearTimeout(timer);
  }
}

/**
 * Attempts to fetch content from a proof link.
 * @param {string} url - The proof link URL
 * @returns {Promise<string|null>}
 */
export async function fetchProofContent(url) {
  if (!url || typeof url !== 'string') return null;

  try {
    let normalized = url.trim();
    normalized = normalizeIpfs(normalized);
    normalized = toGithubRaw(normalized);

    const content = await fetchWithTimeout(normalized);
    if (content) {
      console.log(`[ProofFetcher] Fetched content from: ${url.slice(0, 60)}...`);
    } else {
      console.warn(`[ProofFetcher] Could not fetch content from: ${url.slice(0, 60)}`);
    }
    return content;
  } catch (err) {
    console.warn(`[ProofFetcher] Error fetching ${url}:`, err.message);
    return null;
  }
}
