import 'fake-indexeddb/auto';
import { vi } from 'vitest';
import { approxMeasure } from './measure';

// happy-dom has no 2D canvas, so text measurement uses a deterministic glyph-width model instead.
vi.mock('../../src/render/measure', () => ({
  canvasMeasure: approxMeasure,
  resetMeasureCache: () => {},
}));
