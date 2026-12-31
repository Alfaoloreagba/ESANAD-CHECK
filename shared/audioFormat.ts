/**
 * Shared pure-TypeScript audio container detection and lossless ADTS (.aac) -> M4A (.m4a) remuxer.
 * Uses only Uint8Array and DataView so it runs identically in browsers, Node.js, and Vercel Serverless
 * with zero external dependencies and no ffmpeg binary.
 */

export const GROQ_SUPPORTED_AUDIO_FORMATS = new Set([
  "flac",
  "mp3",
  "mp4",
  "mpeg",
  "mpga",
  "m4a",
  "ogg",
  "opus",
  "wav",
  "webm",
]);

export const AUDIO_MIME_BY_FORMAT: Record<string, string> = {
  flac: "audio/flac",
  mp3: "audio/mpeg",
  mp4: "audio/mp4",
  mpeg: "audio/mpeg",
  mpga: "audio/mpeg",
  m4a: "audio/mp4",
  ogg: "audio/ogg",
  opus: "audio/ogg",
  wav: "audio/wav",
  webm: "audio/webm",
};

export type DetectedAudioContainer =
  | "flac"
  | "mp3"
  | "mp4"
  | "mpeg"
  | "mpga"
  | "m4a"
  | "ogg"
  | "opus"
  | "wav"
  | "webm"
  | "aac_adts"
  | "amr"
  | "aiff"
  | "caf"
  | "wma"
  | "unknown";

const MPEG4_SAMPLE_RATES = [
  96000, 88200, 64000, 48000, 44100, 32000, 24000, 22050, 16000, 12000, 11025, 8000, 7350,
] as const;

function readAscii(bytes: Uint8Array, offset: number, length: number): string {
  if (offset < 0 || offset + length > bytes.length) return "";
  let out = "";
  for (let i = 0; i < length; i++) {
    out += String.fromCharCode(bytes[offset + i]);
  }
  return out;
}

function getId3v2SkipLength(bytes: Uint8Array): number {
  if (bytes.length < 10 || readAscii(bytes, 0, 3) !== "ID3") return 0;
  // Synchsafe 28-bit integer
  const b6 = bytes[6] & 0x7f;
  const b7 = bytes[7] & 0x7f;
  const b8 = bytes[8] & 0x7f;
  const b9 = bytes[9] & 0x7f;
  const footer = (bytes[5] & 0x10) !== 0 ? 10 : 0;
  const size = 10 + ((b6 << 21) | (b7 << 14) | (b8 << 7) | b9) + footer;
  return size < bytes.length ? size : 0;
}

interface AdtsHeader {
  headerSize: number;
  frameLength: number;
  profile: number;
  freqIdx: number;
  channelConfig: number;
}

function parseAdtsHeader(bytes: Uint8Array, offset: number): AdtsHeader | null {
  if (offset + 7 > bytes.length) return null;
  const b0 = bytes[offset];
  const b1 = bytes[offset + 1];
  // Syncword 0xFFF and layer MUST be 00 (distinguishes ADTS from MP3)
  if (b0 !== 0xff || (b1 & 0xf6) !== 0xf0) return null;

  const protectionAbsent = b1 & 0x01;
  const headerSize = protectionAbsent === 1 ? 7 : 9;
  const b2 = bytes[offset + 2];
  const b3 = bytes[offset + 3];
  const b4 = bytes[offset + 4];
  const b5 = bytes[offset + 5];

  const profile = (b2 >> 6) & 0x03;
  const freqIdx = (b2 >> 2) & 0x0f;
  const channelConfig = ((b2 & 0x01) << 2) | ((b3 >> 6) & 0x03);
  const frameLength = ((b3 & 0x03) << 11) | (b4 << 3) | ((b5 >> 5) & 0x07);

  if (freqIdx >= MPEG4_SAMPLE_RATES.length) return null;
  if (frameLength <= headerSize || offset + frameLength > bytes.length) return null;

  return { headerSize, frameLength, profile, freqIdx, channelConfig };
}

function findAdtsStart(bytes: Uint8Array): number {
  const initialSkip = getId3v2SkipLength(bytes);
  const maxScan = Math.min(bytes.length - 7, initialSkip + 1024);

  for (let i = initialSkip; i <= maxScan; i++) {
    const first = parseAdtsHeader(bytes, i);
    if (!first) continue;
    // Confirm with a second consecutive ADTS frame, or exact EOF for tiny single-frame clips
    const nextOffset = i + first.frameLength;
    if (nextOffset === bytes.length || parseAdtsHeader(bytes, nextOffset) !== null) {
      return i;
    }
  }
  return -1;
}

/**
 * Inspects file magic bytes first, then falls back to the declared format extension/hint.
 */
export function detectAudioContainer(
  bytes: Uint8Array,
  declaredFormat = ""
): DetectedAudioContainer {
  const fmt = declaredFormat.trim().toLowerCase().replace(/^\./, "");

  if (bytes.length >= 12 && readAscii(bytes, 4, 4) === "ftyp") {
    return "m4a";
  }
  if (bytes.length >= 4 && readAscii(bytes, 0, 4) === "OggS") {
    return fmt === "opus" ? "opus" : "ogg";
  }
  if (
    bytes.length >= 12 &&
    readAscii(bytes, 0, 4) === "RIFF" &&
    readAscii(bytes, 8, 4) === "WAVE"
  ) {
    return "wav";
  }
  if (bytes.length >= 4 && readAscii(bytes, 0, 4) === "fLaC") {
    return "flac";
  }
  if (
    bytes.length >= 4 &&
    bytes[0] === 0x1a &&
    bytes[1] === 0x45 &&
    bytes[2] === 0xdf &&
    bytes[3] === 0xa3
  ) {
    return "webm";
  }
  if (bytes.length >= 6 && readAscii(bytes, 0, 5) === "#!AMR") {
    return "amr";
  }
  if (
    bytes.length >= 12 &&
    readAscii(bytes, 0, 4) === "FORM" &&
    (readAscii(bytes, 8, 4) === "AIFF" || readAscii(bytes, 8, 4) === "AIFC")
  ) {
    return "aiff";
  }
  if (bytes.length >= 4 && readAscii(bytes, 0, 4) === "caff") {
    return "caf";
  }
  // ASF / WMA GUID header: 30 26 B2 75 8E 66 CF 11
  if (
    bytes.length >= 8 &&
    bytes[0] === 0x30 &&
    bytes[1] === 0x26 &&
    bytes[2] === 0xb2 &&
    bytes[3] === 0x75 &&
    bytes[4] === 0x8e &&
    bytes[5] === 0x66 &&
    bytes[6] === 0xcf &&
    bytes[7] === 0x11
  ) {
    return "wma";
  }

  // Distinguish raw ADTS (.aac) vs MP3 (including when preceded by an ID3v2 tag)
  if (findAdtsStart(bytes) !== -1) {
    return "aac_adts";
  }

  const id3Skip = getId3v2SkipLength(bytes);
  if (id3Skip > 0) {
    return "mp3";
  }
  if (
    bytes.length >= 2 &&
    bytes[0] === 0xff &&
    (bytes[1] & 0xe0) === 0xe0 &&
    (bytes[1] & 0x06) !== 0x00
  ) {
    return "mp3";
  }

  if (GROQ_SUPPORTED_AUDIO_FORMATS.has(fmt)) {
    return fmt as DetectedAudioContainer;
  }
  if (fmt === "oga") return "ogg";
  if (fmt === "amr") return "amr";
  if (fmt === "aiff" || fmt === "aif") return "aiff";
  if (fmt === "caf") return "caf";
  if (fmt === "wma") return "wma";
  return "unknown";
}

function concatBytes(parts: Uint8Array[]): Uint8Array {
  let total = 0;
  for (const p of parts) total += p.length;
  const out = new Uint8Array(total);
  let offset = 0;
  for (const p of parts) {
    out.set(p, offset);
    offset += p.length;
  }
  return out;
}

function u32(value: number): Uint8Array {
  const b = new Uint8Array(4);
  new DataView(b.buffer).setUint32(0, value >>> 0, false);
  return b;
}

function u16(value: number): Uint8Array {
  const b = new Uint8Array(2);
  new DataView(b.buffer).setUint16(0, value & 0xffff, false);
  return b;
}

function ascii(str: string): Uint8Array {
  const b = new Uint8Array(str.length);
  for (let i = 0; i < str.length; i++) b[i] = str.charCodeAt(i);
  return b;
}

function box(type: string, ...payloads: Uint8Array[]): Uint8Array {
  const payload = concatBytes(payloads);
  return concatBytes([u32(8 + payload.length), ascii(type), payload]);
}

function fullBox(type: string, version: number, flags: number, ...payloads: Uint8Array[]): Uint8Array {
  const vf = new Uint8Array([
    version & 0xff,
    (flags >> 16) & 0xff,
    (flags >> 8) & 0xff,
    flags & 0xff,
  ]);
  return box(type, vf, ...payloads);
}

/**
 * Losslessly wraps raw ADTS AAC frames inside a standard M4A (ISOBMFF/MP4) container.
 * Returns null if the bytes are not valid ADTS AAC frames.
 */
export function remuxAdtsToM4a(bytes: Uint8Array): Uint8Array | null {
  const start = findAdtsStart(bytes);
  if (start === -1) return null;

  const first = parseAdtsHeader(bytes, start);
  if (!first || first.channelConfig === 0) return null;

  const sampleRate = MPEG4_SAMPLE_RATES[first.freqIdx];
  const channels = first.channelConfig === 7 ? 8 : first.channelConfig;
  const audioObjectType = first.profile + 1;

  const frames: Uint8Array[] = [];
  let offset = start;
  while (offset + 7 <= bytes.length) {
    const hdr = parseAdtsHeader(bytes, offset);
    if (!hdr) break;
    // Note: if stream parameters change mid-file, stop cleanly with valid prefix rather than corrupting container
    if (hdr.freqIdx !== first.freqIdx || hdr.channelConfig !== first.channelConfig) {
      break;
    }
    frames.push(bytes.subarray(offset + hdr.headerSize, offset + hdr.frameLength));
    offset += hdr.frameLength;
  }

  if (frames.length === 0) return null;

  const totalSamples = frames.length * 1024;
  const ascByte0 = ((audioObjectType & 0x1f) << 3) | ((first.freqIdx >> 1) & 0x07);
  const ascByte1 = ((first.freqIdx & 0x01) << 7) | ((first.channelConfig & 0x0f) << 3);

  const ftyp = box("ftyp", ascii("M4A "), u32(0), ascii("M4A "), ascii("mp42"), ascii("isom"), u32(0));

  const mvhd = fullBox(
    "mvhd",
    0,
    0,
    u32(0), // creation_time
    u32(0), // modification_time
    u32(sampleRate), // timescale
    u32(totalSamples), // duration
    u32(0x00010000), // rate = 1.0
    u16(0x0100), // volume = 1.0
    new Uint8Array(10), // reserved
    // Unity matrix (9 * 32-bit)
    u32(0x00010000), u32(0), u32(0),
    u32(0), u32(0x00010000), u32(0),
    u32(0), u32(0), u32(0x40000000),
    new Uint8Array(24), // pre_defined
    u32(2) // next_track_ID
  );

  const tkhd = fullBox(
    "tkhd",
    0,
    0x000003, // track_enabled | track_in_movie
    u32(0), // creation_time
    u32(0), // modification_time
    u32(1), // track_ID
    u32(0), // reserved
    u32(totalSamples), // duration
    new Uint8Array(8), // reserved
    u16(0), // layer
    u16(1), // alternate_group
    u16(0x0100), // volume = 1.0
    u16(0), // reserved
    // Unity matrix
    u32(0x00010000), u32(0), u32(0),
    u32(0), u32(0x00010000), u32(0),
    u32(0), u32(0), u32(0x40000000),
    u32(0), // width
    u32(0) // height
  );

  const mdhd = fullBox(
    "mdhd",
    0,
    0,
    u32(0),
    u32(0),
    u32(sampleRate),
    u32(totalSamples),
    u16(0x55c4), // 'und'
    u16(0)
  );

  const hdlr = fullBox(
    "hdlr",
    0,
    0,
    u32(0), // pre_defined
    ascii("soun"), // handler_type
    new Uint8Array(12), // reserved
    ascii("SoundHandler\0")
  );

  const smhd = fullBox("smhd", 0, 0, u16(0), u16(0));
  const dref = fullBox("dref", 0, 0, u32(1), fullBox("url ", 0, 1));
  const dinf = box("dinf", dref);

  // Build ESDS descriptor (MPEG-4 AudioSpecificConfig)
  const esdsPayload = new Uint8Array([
    // ES_Descriptor (tag 0x03, len 0x19 = 25)
    0x03, 0x19,
    0x00, 0x01, // ES_ID = 1
    0x00, // flags
    // DecoderConfigDescriptor (tag 0x04, len 0x11 = 17)
    0x04, 0x11,
    0x40, // objectTypeIndication = MPEG-4 Audio (0x40)
    0x15, // streamType = audio (0x05 << 2) | upstream (0) | reserved (1)
    0x00, 0x00, 0x00, // bufferSizeDB
    0x00, 0x01, 0xf4, 0x00, // maxBitrate = 128000
    0x00, 0x00, 0xfa, 0x00, // avgBitrate = 64000
    // DecoderSpecificInfo (tag 0x05, len 0x02)
    0x05, 0x02,
    ascByte0, ascByte1,
    // SLConfigDescriptor (tag 0x06, len 0x01, predefined = 2)
    0x06, 0x01, 0x02,
  ]);
  const esds = fullBox("esds", 0, 0, esdsPayload);

  const mp4a = box(
    "mp4a",
    new Uint8Array(6), // reserved
    u16(1), // data_reference_index
    new Uint8Array(8), // reserved
    u16(channels), // channelcount
    u16(16), // samplesize
    u16(0), // pre_defined
    u16(0), // reserved
    u32((sampleRate & 0xffff) << 16), // samplerate 16.16 fixed-point
    esds
  );

  const stsd = fullBox("stsd", 0, 0, u32(1), mp4a);
  const stts = fullBox("stts", 0, 0, u32(1), u32(frames.length), u32(1024));
  const stsc = fullBox("stsc", 0, 0, u32(1), u32(1), u32(frames.length), u32(1));

  const frameSizes = new Uint8Array(frames.length * 4);
  const frameSizesView = new DataView(frameSizes.buffer);
  for (let i = 0; i < frames.length; i++) {
    frameSizesView.setUint32(i * 4, frames[i].length, false);
  }
  const stsz = fullBox("stsz", 0, 0, u32(0), u32(frames.length), frameSizes);

  const buildMoov = (chunkOffset: number) => {
    const stco = fullBox("stco", 0, 0, u32(1), u32(chunkOffset));
    const stbl = box("stbl", stsd, stts, stsc, stsz, stco);
    const minf = box("minf", smhd, dinf, stbl);
    const mdia = box("mdia", mdhd, hdlr, minf);
    const trak = box("trak", tkhd, mdia);
    return box("moov", mvhd, trak);
  };

  // Build once with placeholder offset to compute exact mdat payload offset, then patch cleanly
  const preliminaryMoov = buildMoov(0);
  const mdatPayloadOffset = ftyp.length + preliminaryMoov.length + 8;
  const moov = buildMoov(mdatPayloadOffset);
  const mdat = box("mdat", ...frames);

  return concatBytes([ftyp, moov, mdat]);
}
