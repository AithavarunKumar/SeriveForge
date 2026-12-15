import { pipeline } from '@xenova/transformers';

// all-MiniLM-L6-v2 produces 384-dimensional normalized float vectors.
// Model files (~25 MB) download from HuggingFace on first use and are cached locally.
// No API key required — runs entirely on the local CPU.
export const EMBEDDING_DIM = 384;

let _embedder = null;

async function getEmbedder() {
  if (!_embedder) {
    // First call takes 2-5 seconds to load the ONNX model into memory.
    // Subsequent calls are fast (<100 ms) because the model stays resident.
    _embedder = await pipeline('feature-extraction', 'Xenova/all-MiniLM-L6-v2');
  }
  return _embedder;
}

/**
 * Convert text into a 384-dimensional normalized float array.
 * Uses mean pooling over token embeddings then L2 normalization,
 * which is the standard approach for sentence similarity with this model.
 *
 * Throws if the model fails to load or the text is empty.
 * Callers should catch and fall back to text search.
 */
export async function generateEmbedding(text) {
  if (!text || text.trim().length === 0) throw new Error('Cannot embed empty text');
  const model = await getEmbedder();
  const output = await model(text.trim(), { pooling: 'mean', normalize: true });
  return Array.from(output.data); // plain JS number[] with 384 elements
}
