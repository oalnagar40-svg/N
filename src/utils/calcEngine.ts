export type AngleMode = 'DEG' | 'RAD';

export interface EvalSuccess {
  ok: true;
  value: number;
  formatted: string;
}

export interface EvalError {
  ok: false;
  error: string;
}

export type EvalResult = EvalSuccess | EvalError;

type TokenType = 'number' | 'op' | 'lparen' | 'rparen' | 'ident' | 'postfix';

interface Token {
  type: TokenType;
  value: string;
}

const CONSTANTS: Record<string, number> = {
  pi: Math.PI,
  'π': Math.PI,
  e: Math.E,
};

const FUNCTIONS = new Set([
  'sin',
  'cos',
  'tan',
  'asin',
  'acos',
  'atan',
  'sinh',
  'cosh',
  'tanh',
  'ln',
  'log',
  'sqrt',
  'cbrt',
  'abs',
  'exp',
  'floor',
  'ceil',
  'round',
]);

class CalcError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'CalcError';
  }
}

export function cleanPrecision(value: number): number {
  if (!Number.isFinite(value)) return value;
  if (Math.abs(value) < 1e-13) return 0;
  // Eliminate classic IEEE-754 drift like 0.30000000000000004
  const rounded = Number(value.toPrecision(12));
  if (Math.abs(rounded) < 1e-13) return 0;
  return Object.is(rounded, -0) ? 0 : rounded;
}

export function formatNumber(value: number, options?: { plain?: boolean }): string {
  if (!Number.isFinite(value)) {
    return Number.isNaN(value) ? 'Error' : value > 0 ? '∞' : '−∞';
  }
  const clean = cleanPrecision(value);
  if (clean === 0) return '0';

  const abs = Math.abs(clean);
  if (abs >= 1e12 || (abs > 0 && abs < 1e-7)) {
    const exp = clean.toExponential(6).replace(/\.?0+(e)/, '$1');
    return options?.plain ? exp : exp.replace('-', '−');
  }

  const raw = clean.toString();
  if (options?.plain) return raw;

  // Handle decimal formatting cleanly with thousands grouping
  if (raw.includes('e') || raw.includes('E')) {
    return raw.replace('-', '−');
  }

  const [intPart, decPart] = raw.split('.');
  const isNegative = intPart.startsWith('-');
  const absInt = isNegative ? intPart.slice(1) : intPart;
  const groupedInt = absInt.replace(/\B(?=(\d{3})+(?!\d))/g, ',');
  const sign = isNegative ? '−' : '';
  return decPart !== undefined ? `${sign}${groupedInt}.${decPart}` : `${sign}${groupedInt}`;
}

export function prettifyExpression(expr: string): string {
  return expr
    .replace(/\*/g, '×')
    .replace(/\//g, '÷')
    .replace(/-/g, '−')
    .replace(/sqrt\(/g, '√(')
    .replace(/\bpi\b/gi, 'π');
}

export function formatCompletedExpression(expr: string): string {
  let out = prettifyExpression(expr.trim());
  // Auto-close unmatched opening parentheses so "sin(30" displays as "sin(30)"
  let open = 0;
  for (const ch of out) {
    if (ch === '(') open++;
    else if (ch === ')' && open > 0) open--;
  }
  if (open > 0) {
    out += ')'.repeat(open);
  }
  // Normalize clean single spaces around binary operators (preserving unary minus after start/op/lparen)
  out = out.replace(/\s*([+×÷])\s*/g, ' $1 ');
  out = out.replace(/([0-9)πe%!])\s*−\s*/g, '$1 − ');
  return out.replace(/\s{2,}/g, ' ').trim();
}

export function normalizeExpressionInput(expr: string): string {
  return expr
    .replace(/×/g, '*')
    .replace(/÷/g, '/')
    .replace(/−/g, '-')
    .replace(/–/g, '-')
    .replace(/,/g, '')
    .replace(/√/g, 'sqrt')
    .trim();
}

function tokenizeRaw(input: string): Token[] {
  const tokens: Token[] = [];
  let i = 0;
  const n = input.length;

  while (i < n) {
    const ch = input[i];

    if (/\s/.test(ch)) {
      i++;
      continue;
    }

    if (ch === 'π') {
      tokens.push({ type: 'ident', value: 'π' });
      i++;
      continue;
    }

    if (ch === '(') {
      tokens.push({ type: 'lparen', value: '(' });
      i++;
      continue;
    }

    if (ch === ')') {
      tokens.push({ type: 'rparen', value: ')' });
      i++;
      continue;
    }

    if (ch === '%' || ch === '!') {
      tokens.push({ type: 'postfix', value: ch });
      i++;
      continue;
    }

    if (ch === '+' || ch === '-' || ch === '*' || ch === '/' || ch === '^') {
      tokens.push({ type: 'op', value: ch });
      i++;
      continue;
    }

    // Number literal (including scientific notation like 1.5e-3)
    if (/[0-9.]/.test(ch)) {
      let start = i;
      let hasDot = false;
      while (i < n && (/[0-9]/.test(input[i]) || (input[i] === '.' && !hasDot))) {
        if (input[i] === '.') hasDot = true;
        i++;
      }
      // Scientific notation only when immediately followed by digits or +/- digits
      if (i < n && (input[i] === 'e' || input[i] === 'E')) {
        const next = input[i + 1];
        const next2 = input[i + 2];
        if (/[0-9]/.test(next || '') || ((next === '+' || next === '-') && /[0-9]/.test(next2 || ''))) {
          i++;
          if (input[i] === '+' || input[i] === '-') i++;
          while (i < n && /[0-9]/.test(input[i])) i++;
        }
      }
      const numStr = input.slice(start, i);
      if (numStr === '.') {
        throw new CalcError('Syntax error');
      }
      tokens.push({ type: 'number', value: numStr });
      continue;
    }

    // Identifiers (functions, constants, mod, Ans)
    if (/[a-zA-Z]/.test(ch)) {
      const start = i;
      while (i < n && /[a-zA-Z]/.test(input[i])) i++;
      const word = input.slice(start, i).toLowerCase();
      if (word === 'mod') {
        tokens.push({ type: 'op', value: 'mod' });
      } else {
        tokens.push({ type: 'ident', value: word });
      }
      continue;
    }

    throw new CalcError(`Unexpected symbol "${ch}"`);
  }

  return tokens;
}

function insertImplicitMultiplication(raw: Token[]): Token[] {
  const result: Token[] = [];

  for (let i = 0; i < raw.length; i++) {
    const curr = raw[i];
    if (result.length > 0) {
      const prev = result[result.length - 1];
      const prevEndsValue =
        prev.type === 'number' ||
        prev.type === 'rparen' ||
        prev.type === 'postfix' ||
        (prev.type === 'ident' && !FUNCTIONS.has(prev.value));
      const currStartsValue =
        curr.type === 'lparen' || curr.type === 'ident' || curr.type === 'number';

      if (prevEndsValue && currStartsValue) {
        result.push({ type: 'op', value: '*' });
      }
    }
    result.push(curr);
  }

  return result;
}

function factorial(n: number): number {
  if (!Number.isFinite(n) || n < 0 || !Number.isInteger(n)) {
    throw new CalcError('Factorial requires a non-negative integer');
  }
  if (n > 170) {
    throw new CalcError('Overflow');
  }
  let res = 1;
  for (let i = 2; i <= n; i++) res *= i;
  return res;
}

function applyFunction(name: string, arg: number, angleMode: AngleMode): number {
  const toRad = (v: number) => (angleMode === 'DEG' ? (v * Math.PI) / 180 : v);
  const fromRad = (v: number) => (angleMode === 'DEG' ? (v * 180) / Math.PI : v);

  switch (name) {
    case 'sin': {
      const r = toRad(arg);
      return cleanPrecision(Math.sin(r));
    }
    case 'cos': {
      const r = toRad(arg);
      return cleanPrecision(Math.cos(r));
    }
    case 'tan': {
      if (angleMode === 'DEG') {
        const mod = ((arg % 180) + 180) % 180;
        if (Math.abs(mod - 90) < 1e-10) {
          throw new CalcError('Undefined');
        }
      } else {
        const halfPiRatio = arg / (Math.PI / 2);
        if (Math.abs(halfPiRatio % 2) === 1 && Number.isInteger(Math.round(halfPiRatio))) {
          throw new CalcError('Undefined');
        }
      }
      const val = Math.tan(toRad(arg));
      if (!Number.isFinite(val) || Math.abs(val) > 1e14) {
        throw new CalcError('Undefined');
      }
      return cleanPrecision(val);
    }
    case 'asin':
      if (arg < -1 || arg > 1) throw new CalcError('Domain error');
      return cleanPrecision(fromRad(Math.asin(arg)));
    case 'acos':
      if (arg < -1 || arg > 1) throw new CalcError('Domain error');
      return cleanPrecision(fromRad(Math.acos(arg)));
    case 'atan':
      return cleanPrecision(fromRad(Math.atan(arg)));
    case 'sinh':
      return cleanPrecision(Math.sinh(arg));
    case 'cosh':
      return cleanPrecision(Math.cosh(arg));
    case 'tanh':
      return cleanPrecision(Math.tanh(arg));
    case 'ln':
      if (arg <= 0) throw new CalcError('Domain error');
      return cleanPrecision(Math.log(arg));
    case 'log':
      if (arg <= 0) throw new CalcError('Domain error');
      return cleanPrecision(Math.log10(arg));
    case 'sqrt':
      if (arg < 0) throw new CalcError('Invalid input');
      return cleanPrecision(Math.sqrt(arg));
    case 'cbrt':
      return cleanPrecision(Math.cbrt(arg));
    case 'abs':
      return cleanPrecision(Math.abs(arg));
    case 'exp':
      return cleanPrecision(Math.exp(arg));
    case 'floor':
      return Math.floor(arg);
    case 'ceil':
      return Math.ceil(arg);
    case 'round':
      return Math.round(arg);
    default:
      throw new CalcError(`Unknown function "${name}"`);
  }
}

export function evaluateExpression(
  expression: string,
  options?: { angleMode?: AngleMode; lastAnswer?: number }
): EvalResult {
  const angleMode = options?.angleMode ?? 'DEG';
  const lastAnswer = options?.lastAnswer ?? 0;

  const normalized = normalizeExpressionInput(expression);
  if (!normalized) {
    return { ok: true, value: 0, formatted: '0' };
  }

  try {
    const rawTokens = tokenizeRaw(normalized);
    if (rawTokens.length === 0) {
      return { ok: true, value: 0, formatted: '0' };
    }

    // Auto-close unmatched opening parentheses so expressions like sin(30 evaluate naturally
    let openParens = 0;
    for (const t of rawTokens) {
      if (t.type === 'lparen') openParens++;
      if (t.type === 'rparen') {
        openParens--;
        if (openParens < 0) {
          throw new CalcError('Mismatched parentheses');
        }
      }
    }
    while (openParens > 0) {
      rawTokens.push({ type: 'rparen', value: ')' });
      openParens--;
    }

    const tokens = insertImplicitMultiplication(rawTokens);
    let pos = 0;

    const peek = (): Token | undefined => tokens[pos];
    const consume = (): Token => tokens[pos++];

    function parseExpression(): number {
      let left = parseTerm();
      while (peek()?.type === 'op' && (peek()!.value === '+' || peek()!.value === '-')) {
        const op = consume().value;
        const right = parseTerm();
        left = op === '+' ? left + right : left - right;
      }
      return left;
    }

    function parseTerm(): number {
      let left = parseUnary();
      while (
        peek()?.type === 'op' &&
        (peek()!.value === '*' || peek()!.value === '/' || peek()!.value === 'mod')
      ) {
        const op = consume().value;
        const right = parseUnary();
        if (op === '*') {
          left *= right;
        } else if (op === '/') {
          if (right === 0) throw new CalcError('Cannot divide by zero');
          left /= right;
        } else {
          if (right === 0) throw new CalcError('Cannot divide by zero');
          left %= right;
        }
      }
      return left;
    }

    function parseUnary(): number {
      const tok = peek();
      if (tok?.type === 'op' && (tok.value === '+' || tok.value === '-')) {
        consume();
        const val = parseUnary();
        return tok.value === '-' ? -val : val;
      }
      return parsePower();
    }

    function parsePower(): number {
      const base = parsePostfix();
      if (peek()?.type === 'op' && peek()!.value === '^') {
        consume();
        // Right-associative: 2^3^2 === 2^(3^2) === 512
        // Also handles 2^-3 cleanly
        const exponent = parseUnary();
        const val = Math.pow(base, exponent);
        if (!Number.isFinite(val)) {
          throw new CalcError(Number.isNaN(val) ? 'Domain error' : 'Overflow');
        }
        return val;
      }
      return base;
    }

    function parsePostfix(): number {
      let val = parsePrimary();
      while (peek()?.type === 'postfix') {
        const op = consume().value;
        if (op === '%') {
          val /= 100;
        } else if (op === '!') {
          val = factorial(val);
        }
      }
      return val;
    }

    function parsePrimary(): number {
      const tok = peek();
      if (!tok) {
        throw new CalcError('Incomplete expression');
      }

      if (tok.type === 'number') {
        consume();
        const num = Number(tok.value);
        if (Number.isNaN(num)) throw new CalcError('Invalid number');
        return num;
      }

      if (tok.type === 'lparen') {
        consume();
        const val = parseExpression();
        if (peek()?.type !== 'rparen') {
          throw new CalcError('Mismatched parentheses');
        }
        consume();
        return val;
      }

      if (tok.type === 'ident') {
        consume();
        if (tok.value in CONSTANTS) {
          return CONSTANTS[tok.value];
        }
        if (tok.value === 'ans') {
          return lastAnswer;
        }
        if (FUNCTIONS.has(tok.value)) {
          let arg: number;
          if (peek()?.type === 'lparen') {
            consume();
            arg = parseExpression();
            if (peek()?.type !== 'rparen') {
              throw new CalcError('Mismatched parentheses');
            }
            consume();
          } else {
            // Allow concise forms like √9 or sin30
            arg = parseUnary();
          }
          return applyFunction(tok.value, arg, angleMode);
        }
        throw new CalcError(`Unknown identifier "${tok.value}"`);
      }

      throw new CalcError('Syntax error');
    }

    const result = parseExpression();
    if (pos < tokens.length) {
      throw new CalcError('Syntax error');
    }

    if (!Number.isFinite(result)) {
      throw new CalcError(Number.isNaN(result) ? 'Undefined' : 'Overflow');
    }

    const cleaned = cleanPrecision(result);
    return {
      ok: true,
      value: cleaned,
      formatted: formatNumber(cleaned),
    };
  } catch (err) {
    if (err instanceof CalcError) {
      return { ok: false, error: err.message };
    }
    return { ok: false, error: 'Syntax error' };
  }
}

export function isExpressionCompleteForPreview(expr: string): boolean {
  const trimmed = normalizeExpressionInput(expr);
  if (!trimmed) return false;
  // Don't show live preview for a bare number or trailing operator
  if (/^-?\d*\.?\d+$/.test(trimmed)) return false;
  if (/[+\-*/^(]$/.test(trimmed)) return false;
  if (/\bmod$/i.test(trimmed)) return false;
  return true;
}

export function getDisplayFontSizeClass(displayText: string): string {
  const len = displayText.length;
  if (len <= 10) return 'text-5xl sm:text-6xl';
  if (len <= 14) return 'text-4xl sm:text-5xl';
  if (len <= 19) return 'text-3xl sm:text-4xl';
  return 'text-2xl sm:text-3xl';
}
