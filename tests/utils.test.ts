import { describe, expect, it } from 'vitest';
import { DEFAULT_PARAMS } from '../src/core/params';
import { decodeStateFromHash, encodeStateToHash } from '../src/core/urlState';
import { buildZipArchive } from '../src/core/zipExport';

describe('ZIP archive builder', () => {
  it('writes valid local header, central directory, and EOCD signatures', () => {
    const enc = new TextEncoder();
    const buf = buildZipArchive([
      { name: 'a.stl', data: enc.encode('hello') },
      { name: 'b.stl', data: enc.encode('world!') },
    ]);
    const view = new DataView(buf);
    expect(view.getUint32(0, true)).toBe(0x04034b50); // PK\x03\x04
    expect(view.getUint32(buf.byteLength - 22, true)).toBe(0x06054b50); // EOCD
    expect(view.getUint16(buf.byteLength - 14, true)).toBe(2); // total entries
  });
});

describe('URL state encoding/decoding', () => {
  it('roundtrips active variant and customized params safely', () => {
    const custom = {
      ...DEFAULT_PARAMS,
      v1: { ...DEFAULT_PARAMS.v1, deskThickness: 34, padAllowance: 1 },
      v4: { ...DEFAULT_PARAMS.v4, divider: 1, countersink: 1 },
    };
    const hash = encodeStateToHash('v4', custom);
    expect(hash.startsWith('#cfg=')).toBe(true);
    const decoded = decodeStateFromHash(hash);
    expect(decoded?.activeVariant).toBe('v4');
    expect(decoded?.params.v1.deskThickness).toBe(34);
    expect(decoded?.params.v1.padAllowance).toBe(1);
    expect(decoded?.params.v4.divider).toBe(1);
    expect(decoded?.params.v4.countersink).toBe(1);
  });

  it('rejects invalid hashes cleanly', () => {
    expect(decodeStateFromHash('')).toBeNull();
    expect(decodeStateFromHash('#cfg=!!!not-base64!!!')).toBeNull();
  });
});
