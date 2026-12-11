'use client';

import { useEffect, useRef, useState } from 'react';
import ToolChrome from './ToolChrome';
import {
  DEFAULT_SETTINGS, VAR_NAMES, answerText, emptyScope, evalScientific, formatDecimal, formatExact, isSciFailure,
  type SciSettings, type Scope, type Value, type VarName,
} from '@/lib/tools/scientific';

type Hist = { expr: string; value: Value };
type Menu = null | 'mode' | 'store' | 'recall' | 'clear-vars' | 'reset';

const VIEW = 16;

export default function ScientificTool() {
  const [entry, setEntry] = useState('');
  const [cursor, setCursor] = useState(0);
  const [history, setHistory] = useState<Hist[]>([]);
  const [histIndex, setHistIndex] = useState<number | null>(null);
  const [second, setSecond] = useState(false);
  const [settings, setSettings] = useState<SciSettings>(DEFAULT_SETTINGS);
  const [scope, setScope] = useState<Scope>(emptyScope());
  const [error, setError] = useState<string | null>(null);
  const [menu, setMenu] = useState<Menu>(null);
  const [preferExact, setPreferExact] = useState(true);
  const [status, setStatus] = useState('');
  const rootRef = useRef<HTMLDivElement>(null);
  const modeRef = useRef<HTMLDivElement>(null);
  const cursorRef = useRef(0);
  const scopeRef = useRef(scope);
  const settingsRef = useRef(settings);
  scopeRef.current = scope;
  settingsRef.current = settings;

  useEffect(() => {
    function onKey(event: KeyboardEvent) {
      if (event.key === 'Escape') setMenu(null);
    }
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  useEffect(() => {
    if (menu === 'mode') modeRef.current?.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
  }, [menu]);

  function moveCursor(next: number) {
    cursorRef.current = next;
    setCursor(next);
  }

  function insert(text: string) {
    setHistIndex(null);
    setError(null);
    setEntry(prev => {
      const at = Math.min(cursorRef.current, prev.length);
      const prefix = prev.slice(0, at);
      const needsAns = prefix.length === 0 && scopeRef.current.ans && /^[+\-*/^%]/.test(text);
      const chunk = needsAns ? `ans${text}` : text;
      moveCursor(at + chunk.length);
      return prefix + chunk + prev.slice(at);
    });
  }

  function backspace() {
    setError(null);
    setEntry(prev => {
      const at = Math.min(cursorRef.current, prev.length);
      if (at === 0) return prev;
      moveCursor(at - 1);
      return prev.slice(0, at - 1) + prev.slice(at);
    });
  }

  function clearEntry() {
    if (error) {
      setError(null);
      return;
    }
    if (entry) {
      setEntry('');
      moveCursor(0);
      return;
    }
    if (history.length) setHistIndex(history.length - 1);
  }

  function evaluate() {
    if (histIndex != null) {
      const item = history[histIndex];
      setEntry(item.expr);
      moveCursor(item.expr.length);
      setHistIndex(null);
      setError(null);
      return;
    }
    const expr = entry.trim();
    if (!expr) return;
    const result = evalScientific(expr, settingsRef.current, scopeRef.current);
    if (isSciFailure(result)) {
      setError(result.error);
      return;
    }
    setScope(prev => ({ ...prev, ans: result.value }));
    setHistory(prev => [...prev, { expr, value: result.value }].slice(-40));
    setEntry('');
    moveCursor(0);
    setError(null);
    setPreferExact(true);
    setHistIndex(null);
  }

  function store(name: VarName) {
    const source = entry.trim()
      ? evalScientific(entry, settingsRef.current, scopeRef.current)
      : scopeRef.current.ans
        ? { ok: true as const, value: scopeRef.current.ans, exact: formatExact(scopeRef.current.ans, settings.mixed), decimal: formatDecimal(scopeRef.current.ans, settings) }
        : { ok: false as const, error: 'ARGUMENT' };
    if (isSciFailure(source)) {
      setError(source.error);
      return;
    }
    setScope(prev => ({ vars: { ...prev.vars, [name]: source.value }, ans: source.value }));
    setMenu(null);
    setStatus(`Stored in ${name}`);
  }

  function run(action: string) {
    if (action === 'second') {
      setSecond(value => !value);
      return;
    }
    const useSecond = second;
    setSecond(false);
    if (action === 'mode') return setMenu('mode');
    if (action === 'del') return backspace();
    if (action === 'left') return moveCursor(Math.max(0, cursorRef.current - 1));
    if (action === 'right') return moveCursor(Math.min(entry.length, cursorRef.current + 1));
    if (action === 'up') {
      if (!history.length) return;
      if (useSecond) return setHistIndex(0);
      setHistIndex(index => index == null ? history.length - 1 : Math.max(0, index - 1));
      return;
    }
    if (action === 'down') {
      setHistIndex(index => (index == null || index >= history.length - 1 ? null : index + 1));
      return;
    }
    if (action === 'enter') return evaluate();
    if (action === 'clear') return clearEntry();
    if (action === 'toggle') return setPreferExact(value => !value);
    if (action === 'fd') {
      const target = entry.trim() || (scope.ans ? 'ans' : '');
      if (!target) return;
      const result = evalScientific(target, settings, scope);
      if (isSciFailure(result)) return setError(result.error);
      setEntry(result.decimal);
      moveCursor(result.decimal.length);
      setPreferExact(false);
      return;
    }
    if (action === 'sto') return setMenu('store');
    if (action === 'recall') return setMenu('recall');
    if (action === 'var') {
      const names = VAR_NAMES;
      const last = entry.match(/[a-z]$/i)?.[0]?.toLowerCase();
      const next = names[(names.indexOf(last as VarName) + 1) % names.length] || 'x';
      insert(next);
      return;
    }
    if (action === 'clear-vars') return setMenu('clear-vars');
    if (action === 'nd') return insert('/');
    if (action === 'und') return insert(' ');
    if (action === 'square') return insert('^(2)');
    if (action === 'pow') return insert('^(');
    if (action === 'inv') return insert('^(-1)');
    if (action === 'root') return insert('root(');
    if (action === 'ten') return insert('10^(');
    if (action === 'exp') return insert('exp(');
    if (action === 'sqrt') return insert('sqrt(');
    if (action === 'pi') return insert('pi');
    if (action === 'ans') return insert('ans');
    if (action === 'ee') return insert('E');
    if (action === 'comma') return insert(',');
    if (action === 'neg') return insert('-');
    insert(action);
  }

  function onKeyDown(event: React.KeyboardEvent) {
    if (event.metaKey || event.ctrlKey || event.altKey) return;
    const key = event.key;
    if (key === 'Escape') {
      setMenu(null);
      setError(null);
      return;
    }
    if (menu) return;
    const map: Record<string, string> = {
      Enter: 'enter', '=': 'enter', Backspace: 'del', Delete: 'clear',
      ArrowLeft: 'left', ArrowRight: 'right', ArrowUp: 'up', ArrowDown: 'down',
      s: second ? 'asin(' : 'sin(', c: second ? 'acos(' : 'cos(', t: second ? 'atan(' : 'tan(',
      l: second ? '10^(' : 'log(', n: second ? 'exp(' : 'ln(', r: 'sqrt(', q: 'sqrt(',
      p: 'pi', e: 'E', a: 'ans', f: '/', u: ' ', d: 'toggle', ' ': 'toggle', m: 'mode',
    };
    if (key === 'Shift') {
      event.preventDefault();
      setSecond(value => !value);
      return;
    }
    if (map[key]) {
      event.preventDefault();
      if (key.length === 1 && map[key].endsWith('(')) insert(map[key]);
      else run(map[key]);
      setSecond(false);
      return;
    }
    if (/^[0-9.+\-*/^%!()]$/.test(key)) {
      event.preventDefault();
      insert(key === '*' ? '*' : key);
    }
  }

  const lines = history.slice(-3);
  while (lines.length < 3) lines.unshift({ expr: '', value: { k: 'f', v: NaN } });
  const shownEntry = histIndex != null ? history[histIndex].expr : entry;
  const caretAt = histIndex != null ? shownEntry.length : cursor;
  const start = Math.max(0, Math.min(caretAt, Math.max(0, shownEntry.length - VIEW)));
  const windowText = shownEntry.slice(start, start + VIEW) || '';
  const caretInWindow = Math.max(0, caretAt - start);

  const last = history[history.length - 1];
  const lastText = last && Number.isFinite(last.value.k === 'f' ? last.value.v : 1)
    ? answerText({ ok: true, value: last.value, exact: formatExact(last.value, settings.mixed), decimal: formatDecimal(last.value, settings) }, preferExact)
    : '';

  return (
    <ToolChrome
      path="/tools/scientific-calculator"
      kicker="Field math"
      title="Scientific Calculator — MultiView"
      lede="A four-line scientific calculator. Fractions, roots, and multiples of π stay exact until you toggle them to decimal. The layout is inspired by common scientific calculators and is not affiliated with any manufacturer."
      citation="Order of operations matches a typical scientific calculator: powers before negation, negation before multiplication, and stacked powers right-to-left in MathPrint (left-to-right in Classic). Nothing is stored on a server."
    >
      <div className="calc-wrap" ref={rootRef} tabIndex={0} onKeyDown={onKeyDown} aria-label="Scientific calculator">
        <div className="calc-screen" aria-live="polite" data-testid="calc-display">
          <div className="calc-indicators">
            {second ? <span>2nd</span> : null}
            <span>{settings.angle}</span>
            {settings.notation !== 'NORM' ? <span>{settings.notation}</span> : null}
            {settings.fix != null ? <span>FIX {settings.fix}</span> : null}
            <span>{settings.mathprint ? 'MATHPRINT' : 'CLASSIC'}</span>
            {settings.mixed ? <span>Un/d</span> : null}
            {shownEntry.length > VIEW ? <span>◄►</span> : null}
            {history.length ? <span>↑↓</span> : null}
          </div>
          {lines.map((line, index) => {
            const active = histIndex != null && history[histIndex] === line;
            const text = line.expr
              ? `${line.expr} = ${answerText({ ok: true, value: line.value, exact: formatExact(line.value, settings.mixed), decimal: formatDecimal(line.value, settings) }, preferExact)}`
              : '';
            return <div key={index} className={`calc-line${active ? ' active' : ''}`}>{clip(text)}</div>;
          })}
          <div className="calc-line">
            {windowText.slice(0, caretInWindow)}
            <span className="calc-caret" />
            {windowText.slice(caretInWindow)}
          </div>
          <div className="calc-line" style={{ textAlign: 'right' }}>{error || lastText}</div>
        </div>
        {menu === 'mode' ? <div ref={modeRef}><ModeMenu settings={settings} onChange={setSettings} onReset={() => setMenu('reset')} onClose={() => setMenu(null)} /></div> : null}
        {status ? <p className="tool-unit" style={{ marginTop: '0.35rem' }}>{status}</p> : null}
        <div className="calc-keys">
          {KEYS.map(key => (
            <button
              key={key.label}
              type="button"
              className={`calc-key${key.action === 'enter' ? ' enter' : ''}${second && key.label === '2nd' ? ' second-on' : ''}`}
              title={key.title}
              disabled={key.disabled}
              onClick={() => { if (!key.disabled) run(second && key.second ? key.second : key.action); }}
            >
              {key.secondLabel ? <small>{key.secondLabel}</small> : null}
              {key.label}
            </button>
          ))}
        </div>
        <p className="tool-note" style={{ marginTop: '0.8rem' }}>
          Not in this version: hyperbolic functions, permutations and combinations, random numbers, DMS and polar conversions, data lists, statistics, the function table, and constant K.
        </p>
        {menu === 'store' || menu === 'recall' ? (
          <div className="calc-menu" role="dialog" aria-label={menu === 'store' ? 'Store' : 'Recall'}>
            <div className="calc-menu-row">
              {VAR_NAMES.map(name => (
                <button key={name} type="button" className="tool-btn-ghost" onClick={() => {
                  if (menu === 'store') store(name);
                  else {
                    const value = scope.vars[name];
                    if (!value) return setStatus(`${name} is empty`);
                    const text = formatExact(value, settings.mixed) || formatDecimal(value, settings);
                    insert(text);
                    setMenu(null);
                  }
                }}>{name}{scope.vars[name] ? '' : ' · empty'}</button>
              ))}
              <button type="button" className="tool-btn-ghost" onClick={() => setMenu(null)}>Close</button>
            </div>
          </div>
        ) : null}
        {menu === 'clear-vars' || menu === 'reset' ? (
          <div className="calc-menu" role="dialog">
            <p>{menu === 'reset' ? 'Reset modes, memory, history, and the last answer?' : 'Clear x, y, z, t, a, b, and c?'}</p>
            <div className="calc-menu-row">
              <button type="button" className="tool-btn" onClick={() => {
                if (menu === 'reset') {
                  setScope(emptyScope());
                  setHistory([]);
                  setEntry('');
                  moveCursor(0);
                  setSettings(DEFAULT_SETTINGS);
                  setError(null);
                } else setScope(prev => ({ ...prev, vars: {} }));
                setMenu(null);
              }}>Yes</button>
              <button type="button" className="tool-btn-ghost" onClick={() => setMenu(null)}>No</button>
            </div>
          </div>
        ) : null}
      </div>
    </ToolChrome>
  );
}

function clip(text: string) {
  if (text.length <= VIEW) return text;
  return `…${text.slice(-(VIEW - 1))}`;
}

function ModeMenu({ settings, onChange, onReset, onClose }: { settings: SciSettings; onChange: (next: SciSettings) => void; onReset: () => void; onClose: () => void }) {
  return (
    <div className="calc-menu" role="dialog" aria-label="Mode">
      <div className="calc-menu-row">
        {(['DEG', 'RAD', 'GRAD'] as const).map(angle => <button key={angle} type="button" className={settings.angle === angle ? 'tool-btn' : 'tool-btn-ghost'} onClick={() => onChange({ ...settings, angle })}>{angle}</button>)}
      </div>
      <div className="calc-menu-row">
        {(['NORM', 'SCI', 'ENG'] as const).map(notation => <button key={notation} type="button" className={settings.notation === notation ? 'tool-btn' : 'tool-btn-ghost'} onClick={() => onChange({ ...settings, notation })}>{notation}</button>)}
      </div>
      <div className="calc-menu-row">
        <button type="button" className={settings.fix == null ? 'tool-btn' : 'tool-btn-ghost'} onClick={() => onChange({ ...settings, fix: null })}>FLOAT</button>
        {Array.from({ length: 10 }, (_, fix) => (
          <button key={fix} type="button" className={settings.fix === fix ? 'tool-btn' : 'tool-btn-ghost'} onClick={() => onChange({ ...settings, fix })}>{fix}</button>
        ))}
      </div>
      <div className="calc-menu-row">
        <button type="button" className={settings.mathprint ? 'tool-btn' : 'tool-btn-ghost'} onClick={() => onChange({ ...settings, mathprint: true })}>MathPrint</button>
        <button type="button" className={!settings.mathprint ? 'tool-btn' : 'tool-btn-ghost'} onClick={() => onChange({ ...settings, mathprint: false })}>Classic</button>
        <button type="button" className={!settings.mixed ? 'tool-btn' : 'tool-btn-ghost'} onClick={() => onChange({ ...settings, mixed: false })}>n/d</button>
        <button type="button" className={settings.mixed ? 'tool-btn' : 'tool-btn-ghost'} onClick={() => onChange({ ...settings, mixed: true })}>Un/d</button>
      </div>
      <div className="calc-menu-row">
        <button type="button" className="tool-btn-ghost" onClick={onReset}>Reset</button>
        <button type="button" className="tool-btn-ghost" onClick={onClose}>Close</button>
      </div>
    </div>
  );
}

const KEYS: { label: string; action: string; second?: string; secondLabel?: string; title?: string; disabled?: boolean }[] = [
  { label: '2nd', action: 'second', title: 'Shift' },
  { label: 'mode', action: 'mode', title: 'm' },
  { label: 'del', action: 'del', title: 'Backspace' },
  { label: '←', action: 'left' },
  { label: '↑', action: 'up', second: 'up', secondLabel: 'top' },
  { label: 'n/d', action: 'nd', second: 'und', secondLabel: 'Un/d', title: 'f / u' },
  { label: '↔', action: 'toggle', second: 'fd', secondLabel: 'F↔D', title: 'd or space' },
  { label: 'x²', action: 'square', second: 'sqrt', secondLabel: '√' },
  { label: '^', action: 'pow', second: 'root', secondLabel: 'x√' },
  { label: 'x⁻¹', action: 'inv' },
  { label: 'log', action: 'log(', second: 'ten', secondLabel: '10ˣ', title: 'l' },
  { label: 'ln', action: 'ln(', second: 'exp', secondLabel: 'eˣ', title: 'n' },
  { label: 'π', action: 'pi', title: 'p' },
  { label: '(', action: '(', second: 'comma', secondLabel: ',' },
  { label: ')', action: ')' },
  { label: 'sin', action: 'sin(', second: 'asin(', secondLabel: 'sin⁻¹', title: 's' },
  { label: 'cos', action: 'cos(', second: 'acos(', secondLabel: 'cos⁻¹', title: 'c' },
  { label: 'tan', action: 'tan(', second: 'atan(', secondLabel: 'tan⁻¹', title: 't' },
  { label: '√', action: 'sqrt(', title: 'r' },
  { label: 'EE', action: 'ee', title: 'e' },
  { label: 'sto→', action: 'sto', second: 'recall', secondLabel: 'rcl' },
  { label: 'var', action: 'var', second: 'clear-vars', secondLabel: 'clr' },
  { label: '(−)', action: 'neg', second: 'ans', secondLabel: 'Ans' },
  { label: '%', action: '%' },
  { label: '!', action: '!' },
  { label: '7', action: '7' }, { label: '8', action: '8' }, { label: '9', action: '9' }, { label: '÷', action: '/' }, { label: 'clear', action: 'clear' },
  { label: '4', action: '4' }, { label: '5', action: '5' }, { label: '6', action: '6' }, { label: '×', action: '*' }, { label: 'hyp', action: 'noop', disabled: true, title: 'Not in this version' },
  { label: '1', action: '1' }, { label: '2', action: '2' }, { label: '3', action: '3' }, { label: '−', action: '-' }, { label: 'stat', action: 'noop', disabled: true, title: 'Not in this version' },
  { label: '0', action: '0' }, { label: '.', action: '.' }, { label: 'Ans', action: 'ans', title: 'a' }, { label: '+', action: '+' }, { label: 'enter', action: 'enter', title: 'Enter' },
];
