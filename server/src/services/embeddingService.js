// Local sentence embeddings (Phase 5 light RAG). Runs all-MiniLM-L6-v2 in-process via
// @xenova/transformers, so no API key is needed. The model (~23 MB) downloads into the
// transformers cache on first use; the pipeline is created once and reused.

export const EMBEDDING_MODEL = "Xenova/all-MiniLM-L6-v2";
export const EMBEDDING_DIMS = 384;

let extractorPromise = null;

function getExtractor() {
  if (!extractorPromise) {
    extractorPromise = import("@xenova/transformers")
      .then(({ pipeline, env }) => {
        // node_modules is not writable for the non-root user in the Docker image.
        if (process.env.TRANSFORMERS_CACHE) {
          env.cacheDir = process.env.TRANSFORMERS_CACHE;
        }
        return pipeline("feature-extraction", EMBEDDING_MODEL);
      })
      .catch((error) => {
        // Allow a retry on the next call instead of caching the failure.
        extractorPromise = null;
        throw error;
      });
  }
  return extractorPromise;
}

// Embed a batch of strings. Returns one normalised Float32Array (length 384) per text.
export async function embedTexts(texts) {
  if (!Array.isArray(texts) || texts.length === 0) {
    return [];
  }
  const extractor = await getExtractor();
  const output = await extractor(texts, { pooling: "mean", normalize: true });
  const dims = output.dims[output.dims.length - 1];
  const vectors = [];
  for (let i = 0; i < texts.length; i += 1) {
    vectors.push(Float32Array.from(output.data.subarray(i * dims, (i + 1) * dims)));
  }
  return vectors;
}

export async function embedText(text) {
  const [vector] = await embedTexts([text]);
  return vector;
}
