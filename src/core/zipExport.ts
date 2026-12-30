export interface ZipEntry {
  name: string;
  data: Uint8Array;
}

const CRC_TABLE = (() => {
  const table = new Uint32Array(256);
  for (let i = 0; i < 256; i++) {
    let c = i;
    for (let j = 0; j < 8; j++) {
      c = (c & 1) ? (0xedb88320 ^ (c >>> 1)) : (c >>> 1);
    }
    table[i] = c >>> 0;
  }
  return table;
})();

function crc32(data: Uint8Array): number {
  let c = 0xffffffff;
  for (let i = 0; i < data.length; i++) {
    c = CRC_TABLE[(c ^ data[i]) & 0xff] ^ (c >>> 8);
  }
  return (c ^ 0xffffffff) >>> 0;
}

/**
 * Dependency-free STORE (uncompressed) ZIP archive builder for bundling multiple binary STLs.
 */
export function buildZipArchive(entries: ZipEntry[]): ArrayBuffer {
  const encoder = new TextEncoder();
  const prepared = entries.map((entry) => {
    const safeName = entry.name.replace(/^[\\/]+/, '').replace(/\.\./g, '_');
    const nameBytes = encoder.encode(safeName);
    return {
      nameBytes,
      data: entry.data,
      crc: crc32(entry.data),
      offset: 0,
    };
  });

  let localSize = 0;
  let centralSize = 0;
  for (const p of prepared) {
    p.offset = localSize;
    localSize += 30 + p.nameBytes.length + p.data.length;
    centralSize += 46 + p.nameBytes.length;
  }

  const totalSize = localSize + centralSize + 22;
  const buffer = new ArrayBuffer(totalSize);
  const bytes = new Uint8Array(buffer);
  const view = new DataView(buffer);

  // Local file headers + payloads
  let pos = 0;
  for (const p of prepared) {
    view.setUint32(pos, 0x04034b50, true); // Local file header signature
    view.setUint16(pos + 4, 20, true); // Version needed
    view.setUint16(pos + 6, 0, true); // Flags
    view.setUint16(pos + 8, 0, true); // Compression: STORE
    view.setUint16(pos + 10, 0, true); // Mod time
    view.setUint16(pos + 12, 0x5d9e, true); // Mod date
    view.setUint32(pos + 14, p.crc, true);
    view.setUint32(pos + 18, p.data.length, true); // Compressed size
    view.setUint32(pos + 22, p.data.length, true); // Uncompressed size
    view.setUint16(pos + 26, p.nameBytes.length, true);
    view.setUint16(pos + 28, 0, true); // Extra length
    bytes.set(p.nameBytes, pos + 30);
    pos += 30 + p.nameBytes.length;
    bytes.set(p.data, pos);
    pos += p.data.length;
  }

  // Central directory
  const cdStart = pos;
  for (const p of prepared) {
    view.setUint32(pos, 0x02014b50, true); // Central directory signature
    view.setUint16(pos + 4, 20, true); // Version made by
    view.setUint16(pos + 6, 20, true); // Version needed
    view.setUint16(pos + 8, 0, true); // Flags
    view.setUint16(pos + 10, 0, true); // STORE
    view.setUint16(pos + 12, 0, true); // Mod time
    view.setUint16(pos + 14, 0x5d9e, true); // Mod date
    view.setUint32(pos + 16, p.crc, true);
    view.setUint32(pos + 20, p.data.length, true);
    view.setUint32(pos + 24, p.data.length, true);
    view.setUint16(pos + 28, p.nameBytes.length, true);
    view.setUint16(pos + 30, 0, true); // Extra
    view.setUint16(pos + 32, 0, true); // Comment
    view.setUint16(pos + 34, 0, true); // Disk
    view.setUint16(pos + 36, 0, true); // Internal attrs
    view.setUint32(pos + 38, 0, true); // External attrs
    view.setUint32(pos + 42, p.offset, true);
    bytes.set(p.nameBytes, pos + 46);
    pos += 46 + p.nameBytes.length;
  }

  // End of central directory
  view.setUint32(pos, 0x06054b50, true);
  view.setUint16(pos + 4, 0, true);
  view.setUint16(pos + 6, 0, true);
  view.setUint16(pos + 8, prepared.length, true);
  view.setUint16(pos + 10, prepared.length, true);
  view.setUint32(pos + 12, centralSize, true);
  view.setUint32(pos + 16, cdStart, true);
  view.setUint16(pos + 20, 0, true);

  return buffer;
}
