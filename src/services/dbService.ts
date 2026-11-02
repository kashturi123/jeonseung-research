import { ResearchPaper } from '../types';

const DB_NAME = 'JeonseungResearchDB';
const DB_VERSION = 1;
const STORE_PAPERS = 'papers';

let dbInstance: IDBDatabase | null = null;
let dbInitPromise: Promise<IDBDatabase> | null = null;

/**
 * Initializes and returns the IndexedDB singleton connection.
 * Handles database schema creation and upgrades gracefully.
 */
export function getDatabase(): Promise<IDBDatabase> {
  if (typeof window === 'undefined') {
    return Promise.reject(new Error('IndexedDB is not available in non-browser environments.'));
  }

  if (dbInstance) {
    return Promise.resolve(dbInstance);
  }

  if (dbInitPromise) {
    return dbInitPromise;
  }

  dbInitPromise = new Promise((resolve, reject) => {
    try {
      const request = indexedDB.open(DB_NAME, DB_VERSION);

      request.onupgradeneeded = (event: IDBVersionChangeEvent) => {
        const db = (event.target as IDBOpenDBRequest).result;
        if (!db.objectStoreNames.contains(STORE_PAPERS)) {
          const store = db.createObjectStore(STORE_PAPERS, { keyPath: 'id' });
          store.createIndex('by_isBenchmark', 'isBenchmark', { unique: false });
          store.createIndex('by_topicField', 'topicField', { unique: false });
          store.createIndex('by_uploadedAt', 'uploadedAt', { unique: false });
        }
      };

      request.onsuccess = (event: Event) => {
        dbInstance = (event.target as IDBOpenDBRequest).result;
        
        dbInstance.onversionchange = () => {
          dbInstance?.close();
          dbInstance = null;
          dbInitPromise = null;
        };

        resolve(dbInstance);
      };

      request.onerror = (event: Event) => {
        const err = (event.target as IDBOpenDBRequest).error;
        console.error('[dbService] Failed to open IndexedDB:', err);
        dbInitPromise = null;
        reject(err || new Error('Unknown IndexedDB open error'));
      };
    } catch (err) {
      console.error('[dbService] Exception opening IndexedDB:', err);
      dbInitPromise = null;
      reject(err);
    }
  });

  return dbInitPromise;
}

/**
 * Retrieves all research papers from IndexedDB.
 */
export async function getAllPapersFromDB(): Promise<ResearchPaper[]> {
  try {
    const db = await getDatabase();
    return new Promise((resolve, reject) => {
      const tx = db.transaction(STORE_PAPERS, 'readonly');
      const store = tx.objectStore(STORE_PAPERS);
      const req = store.getAll();

      req.onsuccess = () => {
        resolve(req.result || []);
      };

      req.onerror = () => {
        console.error('[dbService] Failed to retrieve papers from IndexedDB:', req.error);
        reject(req.error);
      };
    });
  } catch (err) {
    console.warn('[dbService] IndexedDB unavailable, returning empty array:', err);
    return [];
  }
}

/**
 * Retrieves a single paper by its unique ID.
 */
export async function getPaperByIdFromDB(id: string): Promise<ResearchPaper | null> {
  try {
    const db = await getDatabase();
    return new Promise((resolve, reject) => {
      const tx = db.transaction(STORE_PAPERS, 'readonly');
      const store = tx.objectStore(STORE_PAPERS);
      const req = store.get(id);

      req.onsuccess = () => {
        resolve(req.result || null);
      };

      req.onerror = () => {
        reject(req.error);
      };
    });
  } catch (err) {
    console.warn('[dbService] getPaperByIdFromDB error:', err);
    return null;
  }
}

/**
 * Inserts or updates a paper in IndexedDB.
 */
export async function savePaperToDB(paper: ResearchPaper): Promise<void> {
  try {
    const db = await getDatabase();
    return new Promise((resolve, reject) => {
      const tx = db.transaction(STORE_PAPERS, 'readwrite');
      const store = tx.objectStore(STORE_PAPERS);
      const req = store.put(paper);

      req.onsuccess = () => resolve();
      req.onerror = () => reject(req.error);
    });
  } catch (err) {
    console.error('[dbService] Failed to save paper to IndexedDB:', err);
    throw err;
  }
}

/**
 * Inserts or updates multiple papers in a single transaction.
 */
export async function savePapersBatchToDB(papers: ResearchPaper[]): Promise<void> {
  if (!papers || papers.length === 0) return;
  try {
    const db = await getDatabase();
    return new Promise((resolve, reject) => {
      const tx = db.transaction(STORE_PAPERS, 'readwrite');
      const store = tx.objectStore(STORE_PAPERS);

      for (const p of papers) {
        store.put(p);
      }

      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error);
    });
  } catch (err) {
    console.error('[dbService] Failed to save batch to IndexedDB:', err);
    throw err;
  }
}

/**
 * Deletes a paper by ID from IndexedDB.
 */
export async function deletePaperFromDB(id: string): Promise<void> {
  try {
    const db = await getDatabase();
    return new Promise((resolve, reject) => {
      const tx = db.transaction(STORE_PAPERS, 'readwrite');
      const store = tx.objectStore(STORE_PAPERS);
      const req = store.delete(id);

      req.onsuccess = () => resolve();
      req.onerror = () => reject(req.error);
    });
  } catch (err) {
    console.error('[dbService] Failed to delete paper from IndexedDB:', err);
    throw err;
  }
}

/**
 * Initializes the database on first launch:
 * If the database is empty, seeds it with default benchmark papers.
 * If user has existing papers, merges benchmark papers without duplicating or overwriting user additions.
 */
export async function syncAndHydrateLibrary(benchmarkPapers: ResearchPaper[]): Promise<ResearchPaper[]> {
  try {
    const existing = await getAllPapersFromDB();

    if (existing.length === 0) {
      // First launch: seed with benchmark papers
      await savePapersBatchToDB(benchmarkPapers);
      return benchmarkPapers;
    }

    // Existing library detected: ensure benchmark papers are present without duplicating
    const existingIds = new Set(existing.map(p => p.id));
    const missingBenchmarks = benchmarkPapers.filter(b => !existingIds.has(b.id));

    if (missingBenchmarks.length > 0) {
      await savePapersBatchToDB(missingBenchmarks);
      return [...missingBenchmarks, ...existing];
    }

    return existing;
  } catch (err) {
    console.warn('[dbService] Library hydration failed, using benchmarks as in-memory fallback:', err);
    return benchmarkPapers;
  }
}

/**
 * Resets the library back to standard benchmark publications, removing any custom additions.
 */
export async function resetLibraryToBenchmarks(benchmarkPapers: ResearchPaper[]): Promise<ResearchPaper[]> {
  try {
    const db = await getDatabase();
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction(STORE_PAPERS, 'readwrite');
      const store = tx.objectStore(STORE_PAPERS);
      const clearReq = store.clear();
      clearReq.onsuccess = () => resolve();
      clearReq.onerror = () => reject(clearReq.error);
    });

    await savePapersBatchToDB(benchmarkPapers);
    return benchmarkPapers;
  } catch (err) {
    console.error('[dbService] Reset failed:', err);
    return benchmarkPapers;
  }
}
