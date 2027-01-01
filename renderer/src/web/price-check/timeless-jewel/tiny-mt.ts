// Path of Exile 2's variant of the TinyMT32 random number generator, after
// tinymt.mjs of https://github.com/FrZRyZe/poe2-timeless-jewels
// (licence: THIRD_PARTY_NOTICES.md).
const MAT1 = 0x8f7011ee;
const MAT2 = 0xfc78ff1f;
const TMAT = 0x3793fdff;
const RANGE = 2 ** 32;

export class TinyMt {
  // an Uint32Array wraps every sum and shift to 32 bits
  private readonly state = new Uint32Array([0, MAT1, MAT2, TMAT]);

  /** `key`: three or five unsigned 32-bit words. */
  constructor(key: number[]) {
    const s = this.state;
    for (let j = 0; j < 12; j += 1) {
      const i = j & 3;
      const next = (j + 1) & 3;
      const far = (j + 2) & 3;
      const prev = (j + 3) & 3;
      if (j < 8) {
        const t = s[i] ^ s[next] ^ s[prev];
        const v = Math.imul(t ^ (t >>> 27), 1664525);
        s[next] += v;
        s[i] = v + i + (j === 0 ? key.length : (key[j - 1] ?? 0));
        s[far] += s[i];
      } else {
        const t = (s[i] + s[next] + s[prev]) >>> 0;
        const v = Math.imul(t ^ (t >>> 27), 1566083941);
        s[next] ^= v;
        s[i] = v - i;
        s[far] ^= s[i];
      }
    }
    for (let i = 0; i < 8; i += 1) this.advance();
  }

  word(): number {
    this.advance();
    const s = this.state;
    const t = (s[0] + (s[2] >>> 8)) >>> 0;
    return (s[3] ^ t ^ (t & 1 ? TMAT : 0)) >>> 0;
  }

  /** A number from 0 to `limit` - 1; words that would favour some are drawn again. */
  below(limit: number): number {
    const fair = RANGE - (RANGE % limit);
    let word = this.word();
    while (word >= fair) word = this.word();
    return word % limit;
  }

  private advance(): void {
    const s = this.state;
    let x = (s[0] & 0x7fffffff) ^ s[1] ^ s[2];
    let y = s[3];
    y ^= y << 1;
    x ^= (x >>> 1) ^ y;
    s[0] = s[1];
    s[1] = s[2] ^ (x & 1 ? MAT1 : 0);
    s[2] = y ^ (x << 10) ^ (x & 1 ? MAT2 : 0);
    s[3] = x;
  }
}
