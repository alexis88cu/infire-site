/** Exact scientific evaluator: rationals, a single square-free radical, and powers of π. */

const ZERO = BigInt(0);
const ONE = BigInt(1);
const TWO = BigInt(2);
const TEN = BigInt(10);

function B(n: number): bigint {
  return BigInt(n);
}

function gcd(a: bigint, b: bigint): bigint {
  let x = a < ZERO ? -a : a;
  let y = b < ZERO ? -b : b;
  while (y !== ZERO) {
    const t = y;
    y = x % y;
    x = t;
  }
  return x === ZERO ? ONE : x;
}

function bipow(base: bigint, exp: bigint): bigint {
  let result = ONE;
  let i = ZERO;
  const limit = exp < ZERO ? -exp : exp;
  while (i < limit) {
    result *= base;
    i += ONE;
    if (i > B(4096)) break;
  }
  return result;
}

export const PI_INTERNAL = 3.141592653590;

export type Value =
  | { k: 'e'; n: bigint; d: bigint; r: bigint; p: number }
  | { k: 'f'; v: number };

export type AngleMode = 'DEG' | 'RAD' | 'GRAD';
export type Notation = 'NORM' | 'SCI' | 'ENG';

export type SciSettings = {
  angle: AngleMode;
  notation: Notation;
  fix: number | null;
  mathprint: boolean;
  mixed: boolean;
};

export const DEFAULT_SETTINGS: SciSettings = {
  angle: 'DEG',
  notation: 'NORM',
  fix: null,
  mathprint: true,
  mixed: false,
};

export type VarName = 'x' | 'y' | 'z' | 't' | 'a' | 'b' | 'c';
export const VAR_NAMES: VarName[] = ['x', 'y', 'z', 't', 'a', 'b', 'c'];

export type Scope = {
  vars: Partial<Record<VarName, Value>>;
  ans: Value | null;
};

export function emptyScope(): Scope {
  return { vars: {}, ans: null };
}

export type SciSuccess = { ok: true; value: Value; exact: string | null; decimal: string };
export type SciFailure = { ok: false; error: string };
export type SciResult = SciSuccess | SciFailure;

export function isSciFailure(result: SciResult): result is SciFailure {
  return result.ok === false;
}

class CalcError extends Error {
  code: string;
  constructor(code: string) {
    super(code);
    this.code = code;
  }
}

function ex(n: bigint, d: bigint, r: bigint, p: number): Value {
  if (d === ZERO) throw new CalcError('DIVIDE BY 0');
  if (r < ZERO) throw new CalcError('DOMAIN');
  if (n === ZERO || r === ZERO) return { k: 'e', n: ZERO, d: ONE, r: ONE, p: 0 };
  if (d < ZERO) {
    n = -n;
    d = -d;
  }
  let g = gcd(n, d);
  n /= g;
  d /= g;
  let coeff = ONE;
  let rest = r;
  let f = TWO;
  let guard = 0;
  while (f * f <= rest && guard < 10000) {
    const sq = f * f;
    while (rest % sq === ZERO) {
      rest /= sq;
      coeff *= f;
    }
    f = f === TWO ? B(3) : f + TWO;
    guard += 1;
  }
  n *= coeff;
  g = gcd(n, d);
  n /= g;
  d /= g;
  return { k: 'e', n, d, r: rest, p };
}

export function toNumber(v: Value): number {
  if (v.k === 'f') return v.v;
  if (v.n === ZERO) return 0;
  const rational = Number(v.n) / Number(v.d);
  const radical = v.r === ONE ? 1 : Math.sqrt(Number(v.r));
  const pi = v.p === 0 ? 1 : Math.pow(PI_INTERNAL, v.p);
  return rational * radical * pi;
}

function isZero(v: Value): boolean {
  return v.k === 'e' ? v.n === ZERO : v.v === 0;
}

function neg(v: Value): Value {
  if (v.k === 'f') return { k: 'f', v: -v.v };
  return { k: 'e', n: -v.n, d: v.d, r: v.r, p: v.p };
}

function add(a: Value, b: Value): Value {
  if (a.k === 'e' && b.k === 'e' && a.r === b.r && a.p === b.p) {
    return ex(a.n * b.d + b.n * a.d, a.d * b.d, a.r, a.p);
  }
  const v = toNumber(a) + toNumber(b);
  if (!Number.isFinite(v)) throw new CalcError('OVERFLOW');
  return { k: 'f', v };
}

function mul(a: Value, b: Value): Value {
  if (a.k === 'e' && b.k === 'e') return ex(a.n * b.n, a.d * b.d, a.r * b.r, a.p + b.p);
  const v = toNumber(a) * toNumber(b);
  if (!Number.isFinite(v)) throw new CalcError('OVERFLOW');
  return { k: 'f', v };
}

function recip(v: Value): Value {
  if (isZero(v)) throw new CalcError('DIVIDE BY 0');
  if (v.k === 'f') return { k: 'f', v: 1 / v.v };
  return ex(v.d, v.n * v.r, v.r, -v.p);
}

function div(a: Value, b: Value): Value {
  return mul(a, recip(b));
}

function asFloat(v: Value): Value {
  const n = toNumber(v);
  if (!Number.isFinite(n)) throw new CalcError('OVERFLOW');
  return { k: 'f', v: n };
}

function powInt(base: Value, k: bigint): Value {
  if (base.k !== 'e') {
    const v = Math.pow(base.v, Number(k));
    if (!Number.isFinite(v)) throw new CalcError('OVERFLOW');
    return { k: 'f', v };
  }
  if (k === ZERO) {
    if (base.n === ZERO) throw new CalcError('DOMAIN');
    return ex(ONE, ONE, ONE, 0);
  }
  if (k < ZERO) return powInt(recip(base), -k);
  if (k > B(4096)) return asFloat(base).k === 'f' ? { k: 'f', v: Math.pow(toNumber(base), Number(k)) } : base;
  const nPow = bipow(base.n, k);
  const dPow = bipow(base.d, k);
  const p = base.p * Number(k);
  if (!Number.isFinite(p) || Math.abs(p) > 24) {
    const v = Math.pow(toNumber(base), Number(k));
    if (!Number.isFinite(v)) throw new CalcError('OVERFLOW');
    return { k: 'f', v };
  }
  if (k % TWO === ZERO) return ex(nPow * bipow(base.r, k / TWO), dPow, ONE, p);
  return ex(nPow * bipow(base.r, (k - ONE) / TWO), dPow, base.r, p);
}

function perfectRoot(n: bigint, root: number): bigint | null {
  if (root <= 0) return null;
  if (n < ZERO) {
    if (root % 2 === 0) return null;
    const pos = perfectRoot(-n, root);
    return pos == null ? null : -pos;
  }
  if (n <= ONE) return n;
  let lo = ONE;
  let hi = n;
  while (lo <= hi) {
    const mid = (lo + hi) / TWO;
    const p = bipow(mid, B(root));
    if (p === n) return mid;
    if (p < n) lo = mid + ONE;
    else hi = mid - ONE;
    if (mid > B(1000000)) return null;
  }
  return null;
}

function pow(base: Value, exp: Value): Value {
  if (exp.k === 'e' && exp.r === ONE && exp.p === 0 && exp.d === ONE) {
    if (exp.n > B(4096) || exp.n < B(-4096)) {
      const v = Math.pow(toNumber(base), Number(exp.n));
      if (!Number.isFinite(v)) throw new CalcError('OVERFLOW');
      return { k: 'f', v };
    }
    return powInt(base, exp.n);
  }
  if (exp.k === 'e' && exp.r === ONE && exp.p === 0 && exp.n === ONE && base.k === 'e' && base.p === 0 && base.r === ONE) {
    const root = Number(exp.d);
    if (root > 0 && root <= 12 && base.n >= ZERO) {
      const num = perfectRoot(base.n, root);
      const den = perfectRoot(base.d, root);
      if (num != null && den != null) return ex(num, den, ONE, 0);
      if (root === 2) return ex(ONE, base.d, base.n * base.d, 0);
    }
  }
  if (exp.k === 'e' && exp.r === ONE && exp.p === 0 && exp.n === ONE && exp.d === TWO) {
    if (base.k === 'e' && base.n < ZERO) throw new CalcError('DOMAIN');
    if (base.k === 'e' && base.p === 0 && base.r === ONE) return ex(ONE, base.d, base.n * base.d, 0);
  }
  const bf = toNumber(base);
  const ef = toNumber(exp);
  if (bf < 0 && !Number.isInteger(ef)) throw new CalcError('DOMAIN');
  const v = Math.pow(bf, ef);
  if (!Number.isFinite(v)) throw new CalcError('OVERFLOW');
  return { k: 'f', v };
}

function factorial(v: Value): Value {
  if (v.k !== 'e' || v.r !== ONE || v.p !== 0 || v.d !== ONE || v.n < ZERO || v.n > B(69)) {
    throw new CalcError('DOMAIN');
  }
  let result = ONE;
  let i = TWO;
  while (i <= v.n) {
    result *= i;
    i += ONE;
  }
  return ex(result, ONE, ONE, 0);
}

const SIN_TABLE: { n: bigint; d: bigint; sn: bigint; sd: bigint; sr: bigint }[] = [
  [0, 1, 0, 1, 1], [30, 1, 1, 2, 1], [45, 1, 1, 2, 2], [60, 1, 1, 2, 3], [90, 1, 1, 1, 1],
  [120, 1, 1, 2, 3], [135, 1, 1, 2, 2], [150, 1, 1, 2, 1], [180, 1, 0, 1, 1],
  [210, 1, -1, 2, 1], [225, 1, -1, 2, 2], [240, 1, -1, 2, 3], [270, 1, -1, 1, 1],
  [300, 1, -1, 2, 3], [315, 1, -1, 2, 2], [330, 1, -1, 2, 1],
].map(([n, d, sn, sd, sr]) => ({ n: B(n), d: B(d), sn: B(sn), sd: B(sd), sr: B(sr) }));

function modCircle(n: bigint, d: bigint, mod: bigint): { n: bigint; d: bigint } {
  let num = n % (mod * d);
  if (num < ZERO) num += mod * d;
  const g = gcd(num, d);
  return { n: num / g, d: d / g };
}

function sinDeg(n: bigint, d: bigint): Value | null {
  const reduced = modCircle(n, d, B(360));
  for (const point of SIN_TABLE) {
    if (reduced.n * point.d === point.n * reduced.d) return ex(point.sn, point.sd, point.sr, 0);
  }
  return null;
}

function cosDeg(n: bigint, d: bigint): Value | null {
  return sinDeg(B(90) * d - n, d);
}

function degreesOf(v: Value, mode: AngleMode): { n: bigint; d: bigint } | null {
  if (v.k !== 'e' || v.r !== ONE) return null;
  if (mode === 'DEG' && v.p === 0) return { n: v.n, d: v.d };
  if (mode === 'RAD' && v.p === 1) return { n: v.n * B(180), d: v.d };
  if (mode === 'RAD' && v.p === 0 && v.n === ZERO) return { n: ZERO, d: ONE };
  if (mode === 'GRAD' && v.p === 0) return { n: v.n * B(9), d: v.d * TEN };
  return null;
}

function toRadians(v: Value, mode: AngleMode): number {
  const x = toNumber(v);
  if (mode === 'DEG') return (x * Math.PI) / 180;
  if (mode === 'GRAD') return (x * Math.PI) / 200;
  return x;
}

function trig(name: 'sin' | 'cos' | 'tan', v: Value, mode: AngleMode): Value {
  const deg = degreesOf(v, mode);
  if (deg) {
    const s = sinDeg(deg.n, deg.d);
    const c = cosDeg(deg.n, deg.d);
    if (name === 'sin' && s) return s;
    if (name === 'cos' && c) return c;
    if (name === 'tan' && s && c) {
      if (c.k === 'e' && c.n === ZERO) throw new CalcError('DOMAIN');
      return div(s, c);
    }
  }
  const rad = toRadians(v, mode);
  const fn = name === 'sin' ? Math.sin : name === 'cos' ? Math.cos : Math.tan;
  const out = fn(rad);
  if (name === 'tan' && Math.abs(Math.cos(rad)) < 1e-12) throw new CalcError('DOMAIN');
  if (!Number.isFinite(out)) throw new CalcError('DOMAIN');
  return { k: 'f', v: out };
}

function angleFromDeg(deg: number, mode: AngleMode): Value {
  if (mode === 'DEG') return ex(B(deg), ONE, ONE, 0);
  if (mode === 'GRAD') return ex(B(deg) * TEN, B(9), ONE, 0);
  return ex(B(deg), B(180), ONE, 1);
}

function same(a: Value, n: bigint, d: bigint, r: bigint): boolean {
  return a.k === 'e' && a.p === 0 && a.n === n && a.d === d && a.r === r;
}

function inverseTrig(name: 'asin' | 'acos' | 'atan', v: Value, mode: AngleMode): Value {
  const x = toNumber(v);
  if (name !== 'atan' && Math.abs(x) > 1) throw new CalcError('DOMAIN');
  const pairs: [number, number, number, number][] = name === 'atan'
    ? [[0, 1, 1, 0], [1, 1, 1, 45], [1, 1, 3, 60], [1, 3, 3, 30], [-1, 1, 1, -45]]
    : name === 'asin'
      ? [[0, 1, 1, 0], [1, 2, 1, 30], [1, 2, 2, 45], [1, 2, 3, 60], [1, 1, 1, 90], [-1, 2, 1, -30], [-1, 1, 1, -90]]
      : [[1, 1, 1, 0], [1, 2, 1, 60], [1, 2, 2, 45], [1, 2, 3, 30], [0, 1, 1, 90], [-1, 1, 1, 180]];
  for (const [n, d, r, deg] of pairs) {
    if (same(v, B(n), B(d), B(r))) return angleFromDeg(deg, mode);
  }
  const rad = name === 'asin' ? Math.asin(x) : name === 'acos' ? Math.acos(x) : Math.atan(x);
  if (!Number.isFinite(rad)) throw new CalcError('DOMAIN');
  if (mode === 'DEG') return { k: 'f', v: (rad * 180) / Math.PI };
  if (mode === 'GRAD') return { k: 'f', v: (rad * 200) / Math.PI };
  return { k: 'f', v: rad };
}

function log10(v: Value): Value {
  if (isZero(v) || toNumber(v) <= 0) throw new CalcError('DOMAIN');
  if (v.k === 'e' && v.r === ONE && v.p === 0 && v.n > ZERO) {
    const up = decade(v.n);
    const down = decade(v.d);
    if (up != null && down != null) return ex(B(up - down), ONE, ONE, 0);
  }
  return { k: 'f', v: Math.log10(toNumber(v)) };
}

function decade(n: bigint): number | null {
  if (n <= ZERO) return null;
  let k = 0;
  let x = n;
  while (x % TEN === ZERO && k < 10000) {
    x /= TEN;
    k += 1;
  }
  return x === ONE ? k : null;
}

function ln(v: Value): Value {
  if (toNumber(v) <= 0) throw new CalcError('DOMAIN');
  if (v.k === 'e' && v.n === ONE && v.d === ONE && v.r === ONE && v.p === 0) return ex(ZERO, ONE, ONE, 0);
  return { k: 'f', v: Math.log(toNumber(v)) };
}

function applyFn(name: string, args: Value[], mode: AngleMode): Value {
  const a = args[0];
  if (name === 'sin' || name === 'cos' || name === 'tan') return trig(name, a, mode);
  if (name === 'asin' || name === 'acos' || name === 'atan') return inverseTrig(name, a, mode);
  if (name === 'log') return log10(a);
  if (name === 'ln') return ln(a);
  if (name === 'sqrt') return pow(a, ex(ONE, TWO, ONE, 0));
  if (name === 'exp') {
    if (isZero(a)) return ex(ONE, ONE, ONE, 0);
    const v = Math.exp(toNumber(a));
    if (!Number.isFinite(v)) throw new CalcError('OVERFLOW');
    return { k: 'f', v };
  }
  if (name === 'root') {
    if (args.length < 2) throw new CalcError('SYNTAX');
    return pow(args[1], recip(args[0]));
  }
  throw new CalcError('SYNTAX');
}

function formatRational(n: bigint, d: bigint, mixed: boolean): string {
  if (d === ONE) return n.toString();
  const neg = n < ZERO;
  const an = neg ? -n : n;
  const sign = neg ? '-' : '';
  if (mixed) {
    const whole = an / d;
    const rem = an % d;
    if (rem === ZERO) return sign + whole.toString();
    if (whole === ZERO) return `${sign}${rem.toString()}/${d.toString()}`;
    return `${sign}${whole.toString()} ${rem.toString()}/${d.toString()}`;
  }
  return `${sign}${an.toString()}/${d.toString()}`;
}

export function formatExact(v: Value, mixed: boolean): string | null {
  if (v.k !== 'e') return null;
  if (v.n === ZERO) return '0';
  if (v.p === 0 && v.r === ONE) {
    if (v.d === ONE && integerDigits(v.n) > 12) return null;
    return formatRational(v.n, v.d, mixed);
  }
  const neg = v.n < ZERO;
  const n = neg ? -v.n : v.n;
  const d = v.d;
  const radical = v.r === ONE ? '' : `√${v.r.toString()}`;
  if (v.p < 0) {
    const p = -v.p;
    const pi = p === 1 ? 'π' : `π^${p}`;
    const top = radical
      ? (d === ONE ? `${n === ONE ? '' : n.toString()}${radical}` : `(${n.toString()}/${d.toString()})${radical}`)
      : formatRational(n, d, false);
    return `${neg ? '-' : ''}${top}/${pi}`;
  }
  const pi = v.p === 0 ? '' : v.p === 1 ? 'π' : `π^${v.p}`;
  const suffix = `${radical}${pi}`;
  let body: string;
  if (n === ONE && d === ONE) body = suffix || '1';
  else if (d === ONE) body = `${n.toString()}${suffix}`;
  else if (n === ONE) body = `${suffix}/${d.toString()}`;
  else body = `(${n.toString()}/${d.toString()})${suffix}`;
  return neg ? `-${body}` : body;
}

function integerDigits(n: bigint): number {
  const text = (n < ZERO ? -n : n).toString();
  return text.length;
}

function stripZeros(s: string): string {
  if (!s.includes('.')) return s;
  let out = s;
  while (out.endsWith('0')) out = out.slice(0, -1);
  if (out.endsWith('.')) out = out.slice(0, -1);
  return out === '-0' ? '0' : out;
}

function formatSci(n: number, fix: number | null): string {
  if (n === 0) return fix == null ? '0E0' : `${(0).toFixed(fix)}E0`;
  const sign = n < 0 ? '-' : '';
  const abs = Math.abs(n);
  let exp = Math.floor(Math.log10(abs));
  let mant = abs / Math.pow(10, exp);
  let text = fix == null ? stripZeros(mant.toPrecision(10)) : mant.toFixed(fix);
  if (Number(text) >= 10) {
    exp += 1;
    mant /= 10;
    text = fix == null ? stripZeros(mant.toPrecision(10)) : mant.toFixed(fix);
  }
  return `${sign}${text}E${exp}`;
}

/** Display form for integers longer than 12 digits, e.g. 1.071508607×10^301. */
function formatTimesTen(n: number): string {
  const sci = formatSci(n, null);
  const match = /^(-?)([0-9.]+)E(-?\d+)$/.exec(sci);
  if (!match) return sci;
  return `${match[1]}${match[2]}×10^${match[3]}`;
}

function formatEng(n: number, fix: number | null): string {
  if (n === 0) return formatSci(0, fix);
  const sign = n < 0 ? '-' : '';
  const abs = Math.abs(n);
  const exp = Math.floor(Math.log10(abs));
  const eng = Math.floor(exp / 3) * 3;
  const mant = abs / Math.pow(10, eng);
  const text = fix == null ? stripZeros(mant.toPrecision(10)) : mant.toFixed(fix);
  return `${sign}${text}E${eng}`;
}

export function formatDecimal(v: Value, settings: Pick<SciSettings, 'notation' | 'fix'>): string {
  const n = toNumber(v);
  if (!Number.isFinite(n)) return 'OVERFLOW';
  if (Object.is(n, -0)) return settings.fix == null ? '0' : (0).toFixed(settings.fix);
  if (settings.notation === 'SCI') return formatSci(n, settings.fix);
  if (settings.notation === 'ENG') return formatEng(n, settings.fix);
  if (settings.fix != null) {
    const text = n.toFixed(settings.fix);
    return text.replace(/^-0(?:\.0+)?$/, '0');
  }
  if (n === 0) return '0';
  const abs = Math.abs(n);
  if (abs >= 1e12) return formatTimesTen(n);
  if (abs >= 1e10 || abs < 1e-6) return formatSci(n, null);
  let text = abs.toPrecision(10);
  if (/e/i.test(text)) return (n < 0 ? '-' : '') + formatSci(abs, null).slice(n < 0 ? 0 : 0);
  text = stripZeros(text);
  return (n < 0 ? '-' : '') + text;
}

type Tok =
  | { t: 'num'; raw: string; exp: number | null }
  | { t: 'mixed'; whole: bigint; num: bigint; den: bigint }
  | { t: 'id'; v: string }
  | { t: 'op'; v: string }
  | { t: 'lp' }
  | { t: 'rp' }
  | { t: 'comma' };

const FUNCS = new Set(['sin', 'cos', 'tan', 'asin', 'acos', 'atan', 'log', 'ln', 'sqrt', 'exp', 'root']);

function tokenize(input: string): Tok[] {
  const s = input
    .replace(/π/g, 'pi')
    .replace(/×/g, '*')
    .replace(/÷/g, '/')
    .replace(/−/g, '-')
    .replace(/√\s*\(/g, 'sqrt(')
    .replace(/√\s*/g, 'sqrt(');
  const out: Tok[] = [];
  let i = 0;
  while (i < s.length) {
    const c = s[i];
    if (c === ' ' || c === '\t' || c === '\n') {
      i += 1;
      continue;
    }
    if (/[0-9.]/.test(c)) {
      let raw = '';
      while (i < s.length && /[0-9.]/.test(s[i])) {
        raw += s[i];
        i += 1;
      }
      if ((raw.match(/\./g) || []).length > 1) throw new CalcError('SYNTAX');
      if (!raw.includes('.')) {
        const mixed = /^(\s+)(\d+)\s*\/\s*(\d+)/.exec(s.slice(i));
        if (mixed) {
          i += mixed[0].length;
          const den = BigInt(mixed[3]);
          if (den === ZERO) throw new CalcError('DIVIDE BY 0');
          out.push({ t: 'mixed', whole: BigInt(raw), num: BigInt(mixed[2]), den });
          continue;
        }
      }
      let exp: number | null = null;
      if ((s[i] === 'E' || s[i] === 'e') && /[0-9+-]/.test(s[i + 1] || '')) {
        const match = /^[Ee]([+-]?\d+)/.exec(s.slice(i));
        if (match) {
          exp = Number(match[1]);
          i += match[0].length;
        }
      }
      out.push({ t: 'num', raw, exp });
      continue;
    }
    if (/[a-z]/i.test(c)) {
      let id = '';
      while (i < s.length && /[a-z]/i.test(s[i])) {
        id += s[i];
        i += 1;
      }
      out.push({ t: 'id', v: id.toLowerCase() });
      continue;
    }
    if ('+-*/^!%'.includes(c)) {
      out.push({ t: 'op', v: c });
      i += 1;
      continue;
    }
    if (c === '(') { out.push({ t: 'lp' }); i += 1; continue; }
    if (c === ')') { out.push({ t: 'rp' }); i += 1; continue; }
    if (c === ',') { out.push({ t: 'comma' }); i += 1; continue; }
    throw new CalcError('SYNTAX');
  }
  return out;
}

function fromDecimal(raw: string, exp: number | null): Value {
  const negative = raw.startsWith('-');
  const body = negative ? raw.slice(1) : raw;
  const [whole, frac = ''] = body.split('.');
  const digits = `${whole || '0'}${frac}` || '0';
  let n = BigInt(digits);
  let d = bipow(TEN, B(frac.length));
  if (negative) n = -n;
  if (exp != null) {
    if (exp >= 0) n *= bipow(TEN, B(exp));
    else d *= bipow(TEN, B(-exp));
  }
  return ex(n, d, ONE, 0);
}

function parseExpression(tokens: Tok[], settings: SciSettings, scope: Scope): Value {
  let i = 0;
  let ops = 0;
  const peek = () => tokens[i];
  const bump = () => {
    ops += 1;
    if (ops > 23) throw new CalcError('MEMORY LIMIT');
  };
  const matchOp = (op: string) => {
    const tok = tokens[i];
    if (tok && tok.t === 'op' && tok.v === op) {
      i += 1;
      return true;
    }
    return false;
  };
  const matchKind = (kind: Tok['t']) => {
    if (tokens[i] && tokens[i].t === kind) {
      i += 1;
      return true;
    }
    return false;
  };

  function startsPrimary(): boolean {
    const tok = peek();
    if (!tok) return false;
    return tok.t === 'num' || tok.t === 'mixed' || tok.t === 'lp' || tok.t === 'id';
  }

  function parseExpr(): Value {
    let left = parseTerm();
    while (peek() && peek().t === 'op' && (peek().t === 'op' && ((peek() as { v: string }).v === '+' || (peek() as { v: string }).v === '-'))) {
      const op = (tokens[i] as { v: string }).v;
      i += 1;
      bump();
      const right = parseTerm();
      left = op === '+' ? add(left, right) : add(left, neg(right));
    }
    return left;
  }

  function parseTerm(): Value {
    let left = parseUnary();
    while (true) {
      if (matchOp('*') || (peek() && peek().t === 'op' && (peek() as { v: string }).v === '/' && (i += 1, true))) {
        const op = tokens[i - 1].t === 'op' ? (tokens[i - 1] as { v: string }).v : '*';
        bump();
        const right = parseUnary();
        left = op === '/' ? div(left, right) : mul(left, right);
      } else if (startsPrimary()) {
        bump();
        left = mul(left, parseUnary());
      } else break;
    }
    return left;
  }

  function parseUnary(): Value {
    if (matchOp('-')) {
      bump();
      return neg(parseUnary());
    }
    return parsePower();
  }

  function parsePower(): Value {
    if (settings.mathprint) {
      const left = parsePostfix();
      if (matchOp('^')) {
        bump();
        return pow(left, parseUnary());
      }
      return left;
    }
    let left = parsePostfix();
    while (matchOp('^')) {
      bump();
      const right = parseSignedPostfix();
      left = pow(left, right);
    }
    return left;
  }

  function parseSignedPostfix(): Value {
    if (matchOp('-')) {
      bump();
      return neg(parseSignedPostfix());
    }
    return parsePostfix();
  }

  function parsePostfix(): Value {
    let left = parsePrimary();
    while (true) {
      if (matchOp('!')) {
        bump();
        left = factorial(left);
      } else if (matchOp('%')) {
        bump();
        left = div(left, ex(B(100), ONE, ONE, 0));
      } else break;
    }
    return left;
  }

  function parsePrimary(): Value {
    const tok = peek();
    if (!tok) throw new CalcError('SYNTAX');
    if (tok.t === 'lp') {
      i += 1;
      const value = parseExpr();
      if (peek() && peek().t === 'rp') i += 1;
      else if (peek()) throw new CalcError('SYNTAX');
      return value;
    }
    if (tok.t === 'num') {
      i += 1;
      return fromDecimal(tok.raw, tok.exp);
    }
    if (tok.t === 'mixed') {
      i += 1;
      return add(ex(tok.whole, ONE, ONE, 0), ex(tok.num, tok.den, ONE, 0));
    }
    if (tok.t === 'id') {
      i += 1;
      if (FUNCS.has(tok.v)) {
        bump();
        const wrapped = matchKind('lp');
        const args: Value[] = [];
        if (tok.v === 'root') {
          args.push(parseExpr());
          if (!matchKind('comma')) throw new CalcError('SYNTAX');
          args.push(parseExpr());
        } else if (wrapped) args.push(parseExpr());
        else args.push(parseUnary());
        if (wrapped) {
          if (peek() && peek().t === 'rp') i += 1;
          else if (peek()) throw new CalcError('SYNTAX');
        }
        return applyFn(tok.v, args, settings.angle);
      }
      if (tok.v === 'pi') return { k: 'e', n: ONE, d: ONE, r: ONE, p: 1 };
      if (tok.v === 'ans') {
        if (!scope.ans) throw new CalcError('ARGUMENT');
        return scope.ans;
      }
      if ((VAR_NAMES as string[]).includes(tok.v)) {
        const stored = scope.vars[tok.v as VarName];
        if (!stored) throw new CalcError('ARGUMENT');
        return stored;
      }
      throw new CalcError('SYNTAX');
    }
    throw new CalcError('SYNTAX');
  }

  if (!tokens.length) throw new CalcError('SYNTAX');
  const value = parseExpr();
  if (i < tokens.length) throw new CalcError('SYNTAX');
  return value;
}

export function evalScientific(input: string, settings: SciSettings = DEFAULT_SETTINGS, scope: Scope = emptyScope()): SciResult {
  try {
    const value = parseExpression(tokenize(input), settings, scope);
    return {
      ok: true,
      value,
      exact: formatExact(value, settings.mixed),
      decimal: formatDecimal(value, settings),
    };
  } catch (error) {
    if (error instanceof CalcError) return { ok: false, error: error.code };
    return { ok: false, error: 'SYNTAX' };
  }
}

export function answerText(result: SciSuccess, showExact: boolean): string {
  if (showExact && result.exact) return result.exact;
  return result.decimal;
}
