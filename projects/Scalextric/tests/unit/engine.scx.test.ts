// TE-2 + TE-3 + TE-4 para el sistema scx (un archivo por sistema: corpus compartido y ejecución en paralelo)
import { describe } from 'vitest';
import { propertySuite } from '@fixtures/suite.ts';

describe('motor · scx', () => propertySuite('scx', { diff: true }));
