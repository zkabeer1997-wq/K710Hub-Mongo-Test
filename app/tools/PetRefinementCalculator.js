'use client';
import { useMemo, useState } from 'react';
import { REFINEMENT_BANDS, REFINEMENT_PETS, DEFAULT_MARK_RATES, findPet, bandForPercent, calculateRefinementMarks } from '../../lib/petRefinement.mjs';

const BAND = Object.fromEntries(REFINEMENT_BANDS.map(b => [b.key, b]));
const pct = value => `${Number(value).toFixed(2)}%`;
const number = value => Math.round(value).toLocaleString();
const parse = text => (text === '' || text === '.' ? NaN : Number(text));

function BandRange({ band, pet }) {
  const range = pet.bands.find(b => b.key === band.key);
  return <small>{pct(range.start)} – {range.approx ? '~' : ''}{pct(range.cap)}</small>;
}

export default function PetRefinementCalculator({ configuration }) {
  const rates = configuration?.rates || DEFAULT_MARK_RATES;
  const [petKey, setPetKey] = useState(REFINEMENT_PETS[0].key);
  const [bandKey, setBandKey] = useState('common');
  const [currentText, setCurrentText] = useState('0');
  const [goalMode, setGoalMode] = useState('band');
  const [goalBandKey, setGoalBandKey] = useState('common');
  const [goalText, setGoalText] = useState('');

  const pet = findPet(petKey);
  const current = parse(currentText);
  const band = pet.bands.find(b => b.key === bandKey);
  const goalBand = pet.bands.find(b => b.key === goalBandKey);
  const goal = goalMode === 'band' ? goalBand?.cap : parse(goalText);
  const max = pet.bands[pet.bands.length - 1].cap;

  const result = useMemo(() => calculateRefinementMarks({ petKey, current, goal, rates }), [petKey, current, goal, rates]);
  const milestones = useMemo(() => Number.isFinite(current) ? pet.bands.filter(b => b.cap > current).map(b => ({ ...b, marks: calculateRefinementMarks({ petKey, current, goal: b.cap, rates }).total })) : [], [pet, petKey, current, rates]);

  const firstGoalBand = (key, at = current, forPet = pet) => {
    const index = REFINEMENT_BANDS.findIndex(b => b.key === key);
    const c = Number.isFinite(at) ? at : 0;
    return forPet.bands.find((b, i) => i >= index && b.cap > c)?.key || forPet.bands[forPet.bands.length - 1].key;
  };

  const choosePet = key => {
    const next = findPet(key);
    const nextBand = next.bands.find(b => b.key === bandKey);
    setPetKey(key);
    setCurrentText(String(nextBand.start));
    setGoalBandKey(firstGoalBand(goalBandKey, nextBand.start, next));
    if (goalMode === 'percent' && parse(goalText) > next.bands[next.bands.length - 1].cap) setGoalText(String(next.bands[next.bands.length - 1].cap));
  };
  const chooseBand = key => {
    const next = pet.bands.find(b => b.key === key);
    setBandKey(key);
    const at = current >= next.start && current <= next.cap ? current : next.start;
    setCurrentText(String(at));
    const order = REFINEMENT_BANDS.findIndex(b => b.key === key);
    setGoalBandKey(firstGoalBand(REFINEMENT_BANDS[Math.max(order, REFINEMENT_BANDS.findIndex(b => b.key === goalBandKey))].key, at));
  };
  const changeCurrent = text => {
    setCurrentText(text);
    const value = parse(text);
    if (Number.isFinite(value) && value >= 0 && value <= max) {
      const inBand = bandForPercent(pet, value, bandKey);
      setBandKey(inBand);
      const order = REFINEMENT_BANDS.findIndex(b => b.key === inBand);
      setGoalBandKey(firstGoalBand(REFINEMENT_BANDS[Math.max(order, REFINEMENT_BANDS.findIndex(b => b.key === goalBandKey))].key, value));
    }
  };

  const currentOutOfBand = Number.isFinite(current) && band && (current < band.start || current > band.cap);
  const position = value => `${Math.min(100, Math.max(0, (value / max) * 100))}%`;

  return <section className="prc-shell">
    <div className="prc-inputs">
      <div className="prc-panel-head"><div><h2>Set up your pet</h2><p>Pick your pet, where its refinement bar sits today, and where you want it to be.</p></div></div>

      <div className="prc-step">
        <h3><b>1</b>Pet</h3>
        <label className="prc-field"><span className="sr-only">Pet</span>
          <select value={petKey} onChange={e => choosePet(e.target.value)}>
            {REFINEMENT_PETS.map(p => <option key={p.key} value={p.key}>{p.name}</option>)}
          </select>
        </label>
        {pet.sharedWith.length > 0 && <p className="prc-note">Same refinement bands as {pet.sharedWith.join(' & ')}.</p>}
      </div>

      <div className="prc-step">
        <h3><b>2</b>Current band</h3>
        <div className="prc-bands" role="radiogroup" aria-label="Current band">
          {REFINEMENT_BANDS.map(b => <button key={b.key} type="button" role="radio" aria-checked={bandKey === b.key} className={`prc-band${bandKey === b.key ? ' is-active' : ''}`} style={{ '--band': b.swatch }} onClick={() => chooseBand(b.key)}>
            <i aria-hidden="true" /><span>{b.name}<em>{b.color}</em></span><BandRange band={b} pet={pet} />
          </button>)}
        </div>
      </div>

      <div className="prc-step">
        <h3><b>3</b>Current percentage</h3>
        <label className="prc-field prc-percent">
          <span className="sr-only">Current stat percentage</span>
          <input type="number" inputMode="decimal" min="0" max={max} step="0.01" value={currentText} onChange={e => changeCurrent(e.target.value)} aria-describedby="prc-current-hint" />
          <span aria-hidden="true">%</span>
        </label>
        <p id="prc-current-hint" className={`prc-note${currentOutOfBand ? ' is-warn' : ''}`}>{BAND[bandKey].name} band for {pet.name}: {pct(band.start)} – {pct(band.cap)}</p>
      </div>

      <div className="prc-step">
        <h3><b>4</b>Goal</h3>
        <div className="prc-toggle" role="tablist" aria-label="Goal type">
          <button type="button" role="tab" aria-selected={goalMode === 'band'} className={goalMode === 'band' ? 'is-active' : ''} onClick={() => { setGoalMode('band'); setGoalBandKey(firstGoalBand(goalBandKey)); }}>Goal band</button>
          <button type="button" role="tab" aria-selected={goalMode === 'percent'} className={goalMode === 'percent' ? 'is-active' : ''} onClick={() => { setGoalMode('percent'); if (goalText === '' && Number.isFinite(goal)) setGoalText(String(goal)); }}>Goal percentage</button>
        </div>
        {goalMode === 'band' ? <>
          <div className="prc-bands prc-goal-bands" role="radiogroup" aria-label="Goal band">
            {REFINEMENT_BANDS.map(b => {
              const cap = pet.bands.find(x => x.key === b.key).cap;
              const disabled = Number.isFinite(current) && cap <= current;
              return <button key={b.key} type="button" role="radio" aria-checked={goalBandKey === b.key} disabled={disabled} className={`prc-band${goalBandKey === b.key ? ' is-active' : ''}`} style={{ '--band': b.swatch }} onClick={() => setGoalBandKey(b.key)}>
                <i aria-hidden="true" /><span>Max {b.name}<em>{b.color}</em></span><small>{pet.bands.find(x => x.key === b.key).approx ? '~' : ''}{pct(cap)}</small>
              </button>;
            })}
          </div>
          <p className="prc-note">A goal band fills the bar to the top of that band.</p>
        </> : <>
          <label className="prc-field prc-percent">
            <span className="sr-only">Goal stat percentage</span>
            <input type="number" inputMode="decimal" min="0" max={max} step="0.01" value={goalText} placeholder={String(max)} onChange={e => setGoalText(e.target.value)} />
            <span aria-hidden="true">%</span>
          </label>
          <p className="prc-note">{pet.name} maxes out at {pct(max)}.</p>
        </>}
      </div>
    </div>

    <div className="prc-results" aria-live="polite">
      {result.error ? <div className="prc-empty"><span>◇</span><h2>Your marks estimate appears here</h2><p>{result.error}</p></div> : <>
        <div className="prc-result-head">
          <div><span>Common Refinement Marks needed</span><strong>≈ {number(result.total)}</strong></div>
          <dl>
            <div><dt>From</dt><dd>{pct(result.current)}</dd></div>
            <div><dt>To</dt><dd>{pct(result.goal)}</dd></div>
            <div><dt>Stat gain</dt><dd>+{pct(result.gain)}</dd></div>
          </dl>
        </div>

        <div className="prc-track" aria-hidden="true">
          <div className="prc-track-bar">
            {pet.bands.map(b => <span key={b.key} style={{ left: position(b.start), width: `calc(${position(b.cap)} - ${position(b.start)})`, background: BAND[b.key].swatch }} />)}
            <span className="prc-track-fill" style={{ left: position(result.current), width: `calc(${position(result.goal)} - ${position(result.current)})` }} />
            <b className="prc-pin prc-pin-now" style={{ left: position(result.current) }}>Now</b>
            <b className="prc-pin prc-pin-goal" style={{ left: position(result.goal) }}>Goal</b>
          </div>
        </div>

        <div className="prc-breakdown">
          <h3>Breakdown by band</h3>
          <table>
            <thead><tr><th scope="col">Band</th><th scope="col">Range</th><th scope="col">Gain</th><th scope="col">Marks / 1%</th><th scope="col">Marks</th></tr></thead>
            <tbody>
              {result.segments.map(s => <tr key={s.band}>
                <th scope="row"><i style={{ background: BAND[s.band].swatch }} aria-hidden="true" />{BAND[s.band].name} <em>{BAND[s.band].color}</em></th>
                <td>{pct(s.from)} → {pct(s.to)}</td>
                <td>+{pct(s.span)}</td>
                <td>{s.band === 'common' ? '<' : '~'}{number(s.rate)}</td>
                <td><b>{number(s.marks)}</b></td>
              </tr>)}
            </tbody>
            <tfoot><tr><th scope="row">Total</th><td /><td /><td /><td><b>{number(result.total)}</b></td></tr></tfoot>
          </table>
        </div>

        {milestones.length > 0 && <div className="prc-milestones">
          <h3>Marks to max each band from {pct(current)}</h3>
          <div>{milestones.map(m => <span key={m.key} style={{ '--band': BAND[m.key].swatch }}><i aria-hidden="true" />Max {BAND[m.key].name} <em>{pct(m.cap)}</em><b>{number(m.marks)}</b></span>)}</div>
        </div>}

        <p className="prc-rule">Estimates use the approximate cost per 1% of stat in each band: Grey under 25, Green ~25, Blue ~46, Purple ~65, Gold ~80, Red ~240 Common Marks. The Grey band uses 25 as an upper estimate. Real refining results vary, so keep a few extra marks on hand.</p>
      </>}
    </div>

    <style>{`
      .prc-shell{display:grid;grid-template-columns:minmax(360px,.9fr) minmax(0,1.1fr);gap:20px;align-items:start;font-family:var(--font-body)}
      .prc-inputs,.prc-results{border:1px solid var(--edge-strong);border-radius:var(--radius-lg);background:rgba(9,10,18,.86)}
      .prc-inputs{padding:22px;position:sticky;top:20px}
      .prc-panel-head{padding-bottom:16px;border-bottom:1px solid var(--edge)}
      .prc-panel-head h2,.prc-empty h2{margin:0;color:var(--parchment);font-size:20px;text-transform:none;letter-spacing:0}
      .prc-panel-head p,.prc-empty p{margin:5px 0 0;color:var(--parchment-dim);font-size:13px;line-height:1.5}
      .prc-step{margin-top:18px}
      .prc-step h3{display:flex;align-items:center;gap:8px;margin:0 0 9px;color:var(--brass-bright);font-size:12px;letter-spacing:.04em}
      .prc-step h3 b{display:grid;place-items:center;width:20px;height:20px;border-radius:50%;border:1px solid var(--edge-strong);color:var(--gold-hot);font-weight:700;font-size:10px;font-family:var(--font-mono)}
      .prc-shell .prc-field{display:flex;flex-direction:row;align-items:center;gap:8px}
      .prc-field select,.prc-field input{width:100%;min-width:0;padding:10px 11px;background:#11141e;border:1px solid var(--edge-strong);border-radius:var(--radius-md);color:var(--parchment);font-family:var(--font-body);font-size:14px;font-weight:700}
      .prc-field input{font-family:var(--font-mono)}
      .prc-percent>span[aria-hidden]{color:var(--parchment-dim);font-weight:700;font-size:14px;font-family:var(--font-mono)}
      .prc-field select:focus-visible,.prc-field input:focus-visible{outline:3px solid rgba(243,217,154,.28);outline-offset:1px;border-color:var(--gold-hot)}
      .prc-note{margin:7px 2px 0;color:var(--t-secondary);font-size:11px;line-height:1.5}.prc-note.is-warn{color:#f0c669}
      .prc-bands{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:8px}
      .prc-band{display:grid;grid-template-columns:auto 1fr;grid-template-rows:auto auto;column-gap:8px;row-gap:3px;align-items:center;text-align:left;padding:9px 10px;border:1px solid var(--edge);border-radius:var(--radius-md);background:rgba(255,255,255,.025);color:var(--parchment-dim);cursor:pointer;font-family:var(--font-body);transition:border-color var(--t-fast),background var(--t-fast)}
      .prc-band i{grid-row:1/3;width:10px;height:28px;border-radius:3px;background:var(--band)}
      .prc-band span{font-size:12px;font-weight:800;color:var(--parchment);display:flex;gap:5px;align-items:baseline;flex-wrap:wrap}
      .prc-band em{font-style:normal;font-weight:600;font-size:10px;color:var(--t-secondary)}
      .prc-band small{font-size:11px;font-family:var(--font-mono);color:var(--parchment-dim)}
      .prc-band:hover:not(:disabled){border-color:var(--edge-strong);background:rgba(255,255,255,.05)}
      .prc-band.is-active{border-color:var(--band);background:color-mix(in srgb,var(--band) 14%,transparent);box-shadow:inset 0 0 0 1px var(--band)}
      .prc-band:focus-visible,.prc-toggle button:focus-visible{outline:3px solid rgba(243,217,154,.28);outline-offset:2px}
      .prc-band:disabled{opacity:.35;cursor:not-allowed}
      .prc-toggle{display:inline-flex;margin-bottom:10px;border:1px solid var(--edge-strong);border-radius:999px;padding:3px;background:#11141e}
      .prc-shell .prc-toggle button{border:0;border-radius:999px;padding:7px 14px;background:transparent;color:var(--parchment-dim);font-weight:800;font-size:11px;font-family:var(--font-body);letter-spacing:.03em;cursor:pointer}
      .prc-shell .prc-toggle button.is-active{background:var(--gold-aged);color:#171108}
      .prc-results{min-height:540px;overflow:hidden}
      .prc-empty{min-height:540px;display:flex;align-items:center;justify-content:center;flex-direction:column;text-align:center;padding:40px}.prc-empty>span{font-size:40px;color:var(--brass)}.prc-empty p{max-width:48ch;color:#f0c669}
      .prc-result-head{display:flex;align-items:stretch;justify-content:space-between;background:rgba(201,164,78,.09);border-bottom:1px solid var(--edge-strong)}
      .prc-result-head>div{padding:22px 24px;display:flex;flex-direction:column;justify-content:center}
      .prc-result-head>div span{color:var(--brass-bright);font-size:11px;text-transform:uppercase;font-weight:800}
      .prc-result-head>div strong{margin-top:2px;color:var(--gold-hot);font-family:var(--font-mono);font-size:34px}
      .prc-result-head dl{display:grid;grid-template-columns:repeat(3,1fr);margin:0}
      .prc-result-head dl div{display:flex;min-width:96px;flex-direction:column;justify-content:center;padding:16px;border-left:1px solid var(--edge)}
      .prc-result-head dt{color:var(--t-secondary);font-size:10px;text-transform:uppercase}
      .prc-result-head dd{margin:4px 0 0;color:var(--parchment);font-family:var(--font-mono);font-weight:700;font-size:13px}
      .prc-track{padding:34px 24px 20px;border-bottom:1px solid var(--edge)}
      .prc-track-bar{position:relative;height:12px;border-radius:999px;background:rgba(255,255,255,.05)}
      .prc-track-bar>span{position:absolute;top:0;bottom:0;opacity:.32}
      .prc-track-bar>span:first-child{border-radius:999px 0 0 999px}.prc-track-bar>span:nth-child(6){border-radius:0 999px 999px 0}
      .prc-track-bar>.prc-track-fill{opacity:1;background:linear-gradient(90deg,rgba(243,217,154,.55),var(--gold-hot));box-shadow:0 0 12px rgba(243,217,154,.35);border-radius:2px}
      .prc-pin{position:absolute;top:-22px;transform:translateX(-50%);font-weight:800;font-size:9px;font-family:var(--font-mono);letter-spacing:.06em;text-transform:uppercase;color:var(--parchment-dim);white-space:nowrap}
      .prc-pin::after{content:"";position:absolute;left:50%;top:15px;width:2px;height:19px;background:currentColor;transform:translateX(-50%)}
      .prc-pin-goal{color:var(--gold-hot)}
      .prc-breakdown,.prc-milestones{padding:18px 24px;border-bottom:1px solid var(--edge)}
      .prc-breakdown h3,.prc-milestones h3{margin:0 0 10px;color:var(--brass-bright);font-size:11px;letter-spacing:.05em;text-transform:uppercase}
      .prc-breakdown table{width:100%;min-width:0;border-collapse:collapse;font-size:12px}
      .prc-breakdown th,.prc-breakdown td{padding:9px 8px;border-bottom:1px solid var(--edge);text-align:right;color:var(--parchment-dim);font-family:var(--font-mono);white-space:nowrap}
      .prc-breakdown thead th{font-weight:800;font-size:10px;font-family:var(--font-body);text-transform:uppercase;color:var(--t-secondary)}
      .prc-breakdown th:first-child{text-align:left;font-family:var(--font-body);color:var(--parchment);font-weight:800}
      .prc-breakdown tbody th i{display:inline-block;width:8px;height:8px;border-radius:50%;margin-right:7px}
      .prc-breakdown em{font-style:normal;font-weight:500;color:var(--t-secondary);font-size:10px}
      .prc-breakdown b{color:var(--parchment)}
      .prc-breakdown tfoot th,.prc-breakdown tfoot td{border-bottom:0;padding-top:12px}.prc-breakdown tfoot b{color:var(--gold-hot);font-size:14px}
      .prc-milestones>div{display:flex;flex-wrap:wrap;gap:8px}
      .prc-milestones span{display:flex;align-items:center;gap:7px;padding:7px 10px;border-radius:var(--radius-sm);background:rgba(255,255,255,.045);color:var(--parchment-dim);font-size:11px}
      .prc-milestones i{width:7px;height:7px;border-radius:50%;background:var(--band)}
      .prc-milestones em{font-style:normal;font-size:10px;font-family:var(--font-mono);color:var(--t-secondary)}
      .prc-milestones b{color:var(--gold-hot);font-family:var(--font-mono)}
      .prc-rule{margin:0;padding:16px 24px 20px;color:var(--t-secondary);font-size:10.5px;line-height:1.55}
      .sr-only{position:absolute;width:1px;height:1px;padding:0;margin:-1px;overflow:hidden;clip:rect(0,0,0,0);white-space:nowrap;border:0}
      @media(max-width:980px){.prc-shell{grid-template-columns:1fr}.prc-inputs{position:static}.prc-result-head{flex-direction:column}.prc-result-head dl div:first-child{border-left:0}}
      @media(max-width:580px){.prc-inputs{padding:16px}.prc-bands{grid-template-columns:repeat(2,minmax(0,1fr))}.prc-result-head dl{grid-template-columns:repeat(3,1fr)}.prc-result-head dl div{min-width:0;padding:12px}.prc-breakdown,.prc-milestones{padding:16px 12px}.prc-breakdown{overflow-x:auto}.prc-breakdown th,.prc-breakdown td{padding:8px 5px;font-size:11px}.prc-breakdown tr>:nth-child(2){display:none}.prc-breakdown tbody th em{display:none}.prc-track{padding:34px 16px 18px}}
      @media(prefers-reduced-motion:reduce){.prc-band{transition:none}}
    `}</style>
  </section>;
}
