// Public catalogue lists, kept briefly in memory. Each list request otherwise
// costs two database round trips (medicines, then review ratings), while the
// catalogue only changes when an admin edits it. Those edits clear the cache,
// and the TTL bounds anything written some other way (scripts, the shell).
const TTL_MS = 60 * 1000;
const MAX_ENTRIES = 50;

const entries = new Map();

// Caches the promise rather than the result, so a burst of identical requests
// on a cold cache shares one database query.
export async function cachedCatalogue(key, load) {
  const hit = entries.get(key);
  if (hit && Date.now() - hit.at < TTL_MS) return hit.value;

  const value = load();
  entries.set(key, { at: Date.now(), value });
  if (entries.size > MAX_ENTRIES) entries.delete(entries.keys().next().value);

  try {
    return await value;
  } catch (error) {
    if (entries.get(key)?.value === value) entries.delete(key);
    throw error;
  }
}

export function clearCatalogueCache() {
  entries.clear();
}

// Any successful admin write may change what the catalogue shows (a medicine,
// its visibility, an approved review), so it clears the cache once it completes.
export function clearCatalogueAfterWrite(req, res, next) {
  if (req.method !== 'GET' && req.method !== 'HEAD') {
    res.on('finish', () => {
      if (res.statusCode < 400) clearCatalogueCache();
    });
  }
  next();
}
