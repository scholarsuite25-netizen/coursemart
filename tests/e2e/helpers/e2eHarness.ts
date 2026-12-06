import crypto from 'node:crypto';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import zlib from 'node:zlib';
import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import type { CourseModule, CourseProgress, Order, Product } from '../../../src/types/marketplace.ts';
import { StoreProvider } from '../../../src/context/StoreContext.tsx';

export type ImportedCourseModule = CourseModule & {
  isUngraded?: boolean;
  sectionTitle?: string;
};

export const WORKSPACE_ROOT = path.resolve(
  path.dirname(fileURLToPath(import.meta.url)),
  '..',
  '..',
  '..'
);

export const COURSE_IMPORT_DIR = path.join(
  WORKSPACE_ROOT,
  'DWC Temporary Course',
  'course-import'
);

export const COURSE_ID = 'prod-course-dwc-ai-vibe-coding';
export const COURSE_SLUG = 'ai-literacy-vibe-coding-web-application-development';
export const COURSE_TITLE = 'AI Literacy, Vibe Coding and Web Application Development';
export const COURSE_SUBTITLE = 'A Practical & Comprehensive Approach';
export const COURSE_PRICE = 10000;
export const INTRO_MODULE_ID = 'dwc-vibe-intro';
export const CAPSTONE_MODULE_ID = 'dwc-vibe-capstone';

export const EXCLUDED_RESOURCE_PATHS = [
  'assessment-import.csv',
  'ANTIGRAVITY_IMPORT_PROMPT.md',
  'course-manifest.json',
  'original/DWC_Text_Tutorial.md',
  'original/DWC_Text_Tutorial.html',
  'original/ASSESSMENT_BANK.csv',
  'original/START_HERE.txt',
] as const;

export const EXCLUDED_BASENAMES = [
  'assessment-import.csv',
  'ANTIGRAVITY_IMPORT_PROMPT.md',
  'course-manifest.json',
  'DWC_Text_Tutorial.md',
  'DWC_Text_Tutorial.html',
  'ASSESSMENT_BANK.csv',
  'START_HERE.txt',
] as const;

export function sanitizeOfflineTestEnv(): void {
  const keysToClear = [
    'SUPABASE_URL',
    'VITE_SUPABASE_URL',
    'SUPABASE_SECRET_KEY',
    'SUPABASE_SERVICE_ROLE_KEY',
    'VITE_SUPABASE_PUBLISHABLE_KEY',
    'VITE_SUPABASE_ANON_KEY',
    'GEMINI_API_KEY',
    'GOOGLE_API_KEY',
  ];
  for (const key of keysToClear) {
    delete process.env[key];
  }
  process.env.NODE_ENV = 'test';
}

// Sanitize immediately when harness loads so downstream imports never bind live cloud clients.
sanitizeOfflineTestEnv();

export interface RuntimeStoreIsolator {
  filePath: string;
  snapshotAndReset: (initialData?: Record<string, unknown>) => void;
  reset: (data?: Record<string, unknown>) => void;
  readRaw: () => Record<string, unknown>;
  restore: () => void;
}

export function createRuntimeStoreIsolator(
  customFilePath?: string
): RuntimeStoreIsolator {
  const isCustom = Boolean(customFilePath);
  const filePath =
    customFilePath ||
    path.resolve(
      os.tmpdir(),
      `.coursemart-runtime-${process.pid}-${crypto.randomBytes(4).toString('hex')}.json`
    );
  const prevEnvStore = process.env.DWC_RUNTIME_STORE_FILE;
  let snapshotted = false;
  let existedBefore = false;
  let originalBytes: Buffer | null = null;

  return {
    filePath,
    snapshotAndReset(initialData: Record<string, unknown> = {}) {
      if (!isCustom) {
        process.env.DWC_RUNTIME_STORE_FILE = filePath;
      }
      if (!snapshotted) {
        existedBefore = fs.existsSync(filePath);
        originalBytes = existedBefore ? fs.readFileSync(filePath) : null;
        snapshotted = true;
      }
      fs.writeFileSync(filePath, JSON.stringify(initialData, null, 2), 'utf8');
    },
    reset(data: Record<string, unknown> = {}) {
      if (!isCustom) {
        process.env.DWC_RUNTIME_STORE_FILE = filePath;
      }
      fs.writeFileSync(filePath, JSON.stringify(data, null, 2), 'utf8');
    },
    readRaw(): Record<string, unknown> {
      if (!fs.existsSync(filePath)) return {};
      const text = fs.readFileSync(filePath, 'utf8');
      return text.trim() ? (JSON.parse(text) as Record<string, unknown>) : {};
    },
    restore() {
      if (!isCustom) {
        if (prevEnvStore !== undefined) process.env.DWC_RUNTIME_STORE_FILE = prevEnvStore;
        else delete process.env.DWC_RUNTIME_STORE_FILE;
      }
      if (!snapshotted && isCustom) return;
      if (existedBefore && originalBytes !== null) {
        fs.writeFileSync(filePath, originalBytes);
      } else if (fs.existsSync(filePath)) {
        fs.rmSync(filePath, { force: true });
      }
    },
  };
}

export interface MockBrowserOptions {
  initialStorage?: Record<string, string>;
  pathname?: string;
  darkMode?: boolean;
}

export async function withMockBrowserEnv<T>(
  options: MockBrowserOptions,
  fn: (storageMap: Map<string, string>) => T | Promise<T>
): Promise<T> {
  const storageMap = new Map<string, string>(
    Object.entries(options.initialStorage ?? {})
  );
  const pathname = options.pathname ?? '/';

  const localStorageMock: Storage = {
    get length() {
      return storageMap.size;
    },
    clear() {
      storageMap.clear();
    },
    getItem(key: string) {
      return storageMap.has(key) ? storageMap.get(key)! : null;
    },
    key(index: number) {
      return Array.from(storageMap.keys())[index] ?? null;
    },
    removeItem(key: string) {
      storageMap.delete(key);
    },
    setItem(key: string, value: string) {
      storageMap.set(String(key), String(value));
    },
  };

  const mockWindow = {
    location: {
      pathname,
      origin: 'http://localhost:5173',
      href: `http://localhost:5173${pathname}`,
      search: '',
      hash: '',
    },
    localStorage: localStorageMock,
    history: {
      pushState: () => {},
      replaceState: () => {},
    },
    scrollTo: () => {},
    matchMedia: (query: string) => ({
      matches: Boolean(options.darkMode) && query.includes('dark'),
      media: query,
      onchange: null,
      addListener: () => {},
      removeListener: () => {},
      addEventListener: () => {},
      removeEventListener: () => {},
      dispatchEvent: () => false,
    }),
  };

  const prevWindowDesc = Object.getOwnPropertyDescriptor(globalThis, 'window');
  const prevStorageDesc = Object.getOwnPropertyDescriptor(globalThis, 'localStorage');

  Object.defineProperty(globalThis, 'window', {
    configurable: true,
    writable: true,
    value: mockWindow,
  });
  Object.defineProperty(globalThis, 'localStorage', {
    configurable: true,
    writable: true,
    value: localStorageMock,
  });

  try {
    return await fn(storageMap);
  } finally {
    if (prevWindowDesc) {
      Object.defineProperty(globalThis, 'window', prevWindowDesc);
    } else {
      delete (globalThis as Record<string, unknown>).window;
    }
    if (prevStorageDesc) {
      Object.defineProperty(globalThis, 'localStorage', prevStorageDesc);
    } else {
      delete (globalThis as Record<string, unknown>).localStorage;
    }
  }
}

export async function renderPageHtml(
  element: React.ReactElement,
  options: MockBrowserOptions = {}
): Promise<string> {
  return withMockBrowserEnv(options, () =>
    renderToStaticMarkup(React.createElement(StoreProvider, null, element))
  );
}

export interface ManifestModuleEntry {
  key: string;
  number: string;
  order: number;
  title: string;
  level: string;
  learning_objective: string;
  content_file: string;
  format: string;
  sha256: string;
}

export interface ManifestResourceEntry {
  path: string;
  visibility: string;
  purpose: string;
  sha256: string;
}

export interface CourseManifest {
  schema_version: number;
  course: {
    stable_key: string;
    suggested_slug: string;
    title: string;
    subtitle: string;
    provider: string;
    description: string;
    currency: string;
    price_major: number;
    delivery: string;
    module_count: number;
    website: string;
  };
  introduction_file: string;
  capstone_file: string;
  modules: ManifestModuleEntry[];
  assessment_file: string;
  assessment_count: number;
  resources: ManifestResourceEntry[];
  reference_only: string[];
}

export interface CsvAssessmentRow {
  moduleNumber: string;
  question: string;
  options: [string, string, string];
  correctLetter: 'A' | 'B' | 'C';
  correctText: string;
}

function parseCsvLine(line: string): string[] {
  const fields: string[] = [];
  let current = '';
  let inQuotes = false;

  for (let i = 0; i < line.length; i++) {
    const ch = line[i];
    if (inQuotes) {
      if (ch === '"') {
        if (line[i + 1] === '"') {
          current += '"';
          i += 1;
        } else {
          inQuotes = false;
        }
      } else {
        current += ch;
      }
    } else if (ch === '"') {
      inQuotes = true;
    } else if (ch === ',') {
      fields.push(current);
      current = '';
    } else {
      current += ch;
    }
  }
  fields.push(current);
  return fields;
}

export function loadCourseManifest(): CourseManifest {
  const raw = fs.readFileSync(path.join(COURSE_IMPORT_DIR, 'course-manifest.json'), 'utf8');
  return JSON.parse(raw) as CourseManifest;
}

export function loadAssessmentCsv(): CsvAssessmentRow[] {
  const raw = fs.readFileSync(path.join(COURSE_IMPORT_DIR, 'assessment-import.csv'), 'utf8');
  const lines = raw
    .replace(/^\uFEFF/, '')
    .split(/\r?\n/)
    .map((l) => l.trimEnd())
    .filter((l) => l.length > 0);

  const rows: CsvAssessmentRow[] = [];
  for (let i = 1; i < lines.length; i++) {
    const cols = parseCsvLine(lines[i]);
    if (cols.length < 6) continue;
    const [moduleNumber, question, a, b, c, letterRaw] = cols;
    const correctLetter = letterRaw.trim() as 'A' | 'B' | 'C';
    const options: [string, string, string] = [a, b, c];
    const correctIndex = correctLetter === 'A' ? 0 : correctLetter === 'B' ? 1 : 2;
    rows.push({
      moduleNumber: moduleNumber.trim(),
      question: question.trim(),
      options,
      correctLetter,
      correctText: options[correctIndex],
    });
  }
  return rows;
}

export function loadCourseMarkdownFile(relativePath: string): string {
  return fs.readFileSync(path.join(COURSE_IMPORT_DIR, relativePath), 'utf8');
}

export interface ParsedZipEntry {
  name: string;
  compressionMethod: number;
  compressedSize: number;
  uncompressedSize: number;
  data: Buffer;
  sha256: string;
}

/**
 * Pure-Node PKZIP Central Directory + Local File Header parser supporting
 * Stored (method 0) and Deflate (method 8 via zlib.inflateRawSync).
 */
export function parseZipArchive(zipBuffer: Buffer): ParsedZipEntry[] {
  // Locate End of Central Directory (0x06054b50)
  const minOffset = Math.max(0, zipBuffer.length - 65557);
  let eocdOffset = -1;
  for (let offset = zipBuffer.length - 22; offset >= minOffset; offset--) {
    if (zipBuffer.readUInt32LE(offset) === 0x06054b50) {
      eocdOffset = offset;
      break;
    }
  }
  if (eocdOffset === -1) {
    throw new Error('Invalid ZIP buffer: End of Central Directory signature not found.');
  }

  const totalEntries = zipBuffer.readUInt16LE(eocdOffset + 10);
  const centralDirOffset = zipBuffer.readUInt32LE(eocdOffset + 16);

  const entries: ParsedZipEntry[] = [];
  let cursor = centralDirOffset;

  for (let i = 0; i < totalEntries; i++) {
    const sig = zipBuffer.readUInt32LE(cursor);
    if (sig !== 0x02014b50) {
      throw new Error(`Invalid ZIP Central Directory header at offset ${cursor}.`);
    }

    const compressionMethod = zipBuffer.readUInt16LE(cursor + 10);
    const compressedSize = zipBuffer.readUInt32LE(cursor + 20);
    const uncompressedSize = zipBuffer.readUInt32LE(cursor + 24);
    const nameLength = zipBuffer.readUInt16LE(cursor + 28);
    const extraLength = zipBuffer.readUInt16LE(cursor + 30);
    const commentLength = zipBuffer.readUInt16LE(cursor + 32);
    const localHeaderOffset = zipBuffer.readUInt32LE(cursor + 42);

    const name = zipBuffer.subarray(cursor + 46, cursor + 46 + nameLength).toString('utf8');
    cursor += 46 + nameLength + extraLength + commentLength;

    if (name.endsWith('/')) {
      continue;
    }

    const localSig = zipBuffer.readUInt32LE(localHeaderOffset);
    if (localSig !== 0x04034b50) {
      throw new Error(`Invalid ZIP Local File Header for ${name} at offset ${localHeaderOffset}.`);
    }

    const localNameLen = zipBuffer.readUInt16LE(localHeaderOffset + 26);
    const localExtraLen = zipBuffer.readUInt16LE(localHeaderOffset + 28);
    const dataStart = localHeaderOffset + 30 + localNameLen + localExtraLen;
    const compressedSlice = zipBuffer.subarray(dataStart, dataStart + compressedSize);

    let data: Buffer;
    if (compressionMethod === 0) {
      data = Buffer.from(compressedSlice);
    } else if (compressionMethod === 8) {
      data = zlib.inflateRawSync(compressedSlice);
    } else {
      throw new Error(`Unsupported ZIP compression method ${compressionMethod} for ${name}.`);
    }

    if (data.length !== uncompressedSize) {
      throw new Error(
        `Uncompressed size mismatch for ${name}: expected ${uncompressedSize}, got ${data.length}.`
      );
    }

    const sha256 = crypto.createHash('sha256').update(data).digest('hex');
    entries.push({
      name: name.replace(/\\/g, '/'),
      compressionMethod,
      compressedSize,
      uncompressedSize,
      data,
      sha256,
    });
  }

  return entries;
}

export function normalizeBundleEntryPath(entryName: string): string {
  return entryName.replace(/\\/g, '/').replace(/^\.\//, '');
}

export function walkFilesRecursively(dirPath: string): string[] {
  if (!fs.existsSync(dirPath)) return [];
  const results: string[] = [];
  for (const entry of fs.readdirSync(dirPath, { withFileTypes: true })) {
    const full = path.join(dirPath, entry.name);
    if (entry.isDirectory()) {
      results.push(...walkFilesRecursively(full));
    } else if (entry.isFile()) {
      results.push(full);
    }
  }
  return results;
}

export function findVibeCodingProduct(products: Product[]): Product | undefined {
  return products.find(
    (p) => p.id === COURSE_ID || p.slug === COURSE_SLUG
  );
}

export function buildCompletedOrder(
  orderId: string,
  userId: string,
  product: Pick<Product, 'id' | 'title' | 'type' | 'price'>,
  overrides: Partial<Order> = {}
): Order {
  return {
    id: orderId,
    userId,
    customerName: 'Test Learner',
    customerEmail: `${userId}@example.test`,
    items: [
      {
        productId: product.id,
        productTitle: product.title,
        productType: product.type,
        price: product.price,
      },
    ],
    subtotal: product.price,
    discount: 0,
    total: product.price,
    status: 'completed',
    paymentMethod: 'paystack',
    paymentReference: `ref-${orderId}`,
    downloadCounts: {},
    createdAt: new Date().toISOString(),
    ...overrides,
  };
}

export function buildCourseProgress(
  userId: string,
  productId: string,
  overrides: Partial<CourseProgress> = {}
): CourseProgress {
  return {
    userId,
    productId,
    completedLectureIds: [],
    notesByLecture: {},
    questions: [],
    updatedAt: new Date().toISOString(),
    ...overrides,
  };
}
