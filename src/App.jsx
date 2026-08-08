import { useMemo, useState, useEffect } from 'react'
import {
  LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, Legend,
  ResponsiveContainer, ReferenceLine,
} from 'recharts'
import { compare, HOUSING_TIERS, BREAKEVEN_CENTS } from './calc.js'
import './App.css'

const usd = (n) =>
  n.toLocaleString('en-US', { style: 'currency', currency: 'USD', maximumFractionDigits: 2 })
const pts = (n) => Math.round(n).toLocaleString('en-US')

// Series colors — dataviz reference palette, slots 1 (blue) & 2 (orange).
const COLORS = {
  light: { housing: '#2a78d6', flex: '#eb6834' },
  dark: { housing: '#3987e5', flex: '#d95926' },
}

function useDarkMode() {
  const [dark, setDark] = useState(
    () => window.matchMedia?.('(prefers-color-scheme: dark)').matches ?? false,
  )
  useEffect(() => {
    const mq = window.matchMedia('(prefers-color-scheme: dark)')
    const on = (e) => setDark(e.matches)
    mq.addEventListener('change', on)
    return () => mq.removeEventListener('change', on)
  }, [])
  return dark
}

function NumberField({ label, prefix, value, onChange, min, max, step }) {
  return (
    <label className="field">
      <span className="field-label">{label}</span>
      <div className="field-input">
        {prefix && <span className="prefix">{prefix}</span>}
        <input
          type="number"
          value={value}
          min={min}
          max={max}
          step={step}
          onChange={(e) => onChange(Number(e.target.value))}
        />
      </div>
      <input
        className="slider"
        type="range"
        value={value}
        min={min}
        max={max}
        step={step}
        onChange={(e) => onChange(Number(e.target.value))}
      />
    </label>
  )
}

function Stat({ label, value, hint }) {
  return (
    <div className="stat">
      <div className="stat-label">{label}</div>
      <div className="stat-value">{value}</div>
      {hint && <div className="stat-hint">{hint}</div>}
    </div>
  )
}

export default function App() {
  const [rent, setRent] = useState(5000)
  const [spend, setSpend] = useState(2000)
  const [pointValue, setPointValue] = useState(2.0) // ¢ per Bilt Point

  const dark = useDarkMode()
  const colors = dark ? COLORS.dark : COLORS.light

  const result = useMemo(() => compare(rent, spend, pointValue), [rent, spend, pointValue])
  const { housing, flex, winner, delta } = result

  const chartData = useMemo(() => {
    const maxX = Math.max(rent * 2, spend * 1.5, 3000)
    const steps = 60
    const data = []
    for (let i = 0; i <= steps; i++) {
      const s = Math.round((maxX / steps) * i)
      const c = compare(rent, s, pointValue)
      data.push({ spend: s, housing: c.housing.value, flex: c.flex.value })
    }
    return data
  }, [rent, spend, pointValue])

  return (
    <div className="app">
      <header className="hero">
        <h1>Bilt Rewards — Option Comparison</h1>
        <p className="sub">
          Compare the <strong>Housing-only Option</strong> against the{' '}
          <strong>Flexible Bilt Cash Option</strong> for one billing cycle.
        </p>
      </header>

      <section className="controls card">
        <NumberField
          label="Monthly rent (Bilt Housing Payment)"
          prefix="$"
          value={rent}
          onChange={setRent}
          min={500}
          max={15000}
          step={50}
        />
        <NumberField
          label="Monthly everyday spend on the card"
          prefix="$"
          value={spend}
          onChange={setSpend}
          min={0}
          max={15000}
          step={50}
        />
        <NumberField
          label="Assumed value per Bilt Point"
          prefix="¢"
          value={pointValue}
          onChange={setPointValue}
          min={0.5}
          max={5}
          step={0.1}
        />
      </section>

      <section className="verdict card" data-winner={winner}>
        {winner === 'tie' ? (
          <span>Both options deliver the same value — {usd(housing.value)}.</span>
        ) : (
          <span>
            <strong>{winner === 'flex' ? 'Flexible Bilt Cash' : 'Housing-only'}</strong> wins by{' '}
            <strong>{usd(delta)}</strong> this cycle
            {pointValue < BREAKEVEN_CENTS && winner === 'flex' && (
              <em className="note"> — at under {BREAKEVEN_CENTS}¢/pt, keeping Bilt Cash beats redeeming it for housing points.</em>
            )}
          </span>
        )}
      </section>

      <section className="cards">
        <div className={`card option ${winner === 'housing' ? 'win' : ''}`}>
          <div className="option-head">
            <span className="swatch" style={{ background: colors.housing }} />
            <h2>Housing-only Option</h2>
          </div>
          <div className="big-value">{usd(housing.value)}</div>
          <div className="big-sub">estimated value / cycle</div>
          <div className="stats">
            <Stat label="Everyday Spend Ratio" value={`${(housing.ratio * 100).toFixed(0)}%`} hint={housing.tier.label} />
            <Stat label="Points multiplier" value={`${housing.mult}×`} />
            <Stat
              label="Bilt Points earned"
              value={pts(housing.points)}
              hint={housing.floorApplied ? '250-pt minimum floor applied' : `${housing.mult}× on ${usd(rent)} housing`}
            />
            <Stat label="Bilt Cash" value="$0" hint="not earned on this option" />
          </div>
        </div>

        <div className={`card option ${winner === 'flex' ? 'win' : ''}`}>
          <div className="option-head">
            <span className="swatch" style={{ background: colors.flex }} />
            <h2>Flexible Bilt Cash Option</h2>
          </div>
          <div className="big-value">{usd(flex.value)}</div>
          <div className="big-sub">estimated value / cycle</div>
          <div className="stats">
            <Stat label="Bilt Cash earned (4%)" value={usd(flex.cash)} />
            <Stat
              label="Housing points unlocked"
              value={pts(flex.housingPoints)}
              hint={
                !flex.redeemWorthwhile
                  ? 'not redeeming (point value < 3¢)'
                  : flex.maxedOut
                  ? 'maxed at 1×'
                  : `needs ${usd(flex.cashToMax)} cash to max`
              }
            />
            <Stat label="Bilt Cash redeemed" value={usd(flex.cashRedeemed)} />
            <Stat label="Leftover Bilt Cash" value={usd(flex.leftoverCash)} hint="kept for other redemptions" />
          </div>
        </div>
      </section>

      <section className="card chart-card">
        <h3>Value vs. everyday spend</h3>
        <p className="chart-sub">
          At {usd(rent)} rent and {pointValue}¢/point. Vertical line marks your current spend.
        </p>
        <div className="chart">
          <ResponsiveContainer width="100%" height={340}>
            <LineChart data={chartData} margin={{ top: 10, right: 24, bottom: 24, left: 8 }}>
              <CartesianGrid stroke={dark ? '#2c2c2a' : '#e1e0d9'} vertical={false} />
              <XAxis
                dataKey="spend"
                type="number"
                tickFormatter={(v) => `$${(v / 1000).toFixed(v % 1000 ? 1 : 0)}k`}
                tick={{ fill: '#898781', fontSize: 12 }}
                stroke={dark ? '#383835' : '#c3c2b7'}
                label={{ value: 'Everyday spend', position: 'insideBottom', offset: -12, fill: '#898781', fontSize: 12 }}
              />
              <YAxis
                tickFormatter={(v) => `$${v}`}
                tick={{ fill: '#898781', fontSize: 12 }}
                stroke={dark ? '#383835' : '#c3c2b7'}
                width={56}
              />
              <Tooltip
                formatter={(v, n) => [usd(v), n === 'housing' ? 'Housing-only' : 'Flexible Bilt Cash']}
                labelFormatter={(v) => `Everyday spend: ${usd(v)}`}
                contentStyle={{
                  background: dark ? '#1a1a19' : '#fcfcfb',
                  border: `1px solid ${dark ? 'rgba(255,255,255,0.1)' : 'rgba(11,11,11,0.1)'}`,
                  borderRadius: 8,
                  color: dark ? '#fff' : '#0b0b0b',
                }}
              />
              <Legend
                formatter={(v) => (v === 'housing' ? 'Housing-only' : 'Flexible Bilt Cash')}
                wrapperStyle={{ paddingTop: 8 }}
              />
              <ReferenceLine x={spend} stroke="#898781" strokeDasharray="4 4" />
              <Line type="monotone" dataKey="housing" stroke={colors.housing} strokeWidth={2} dot={false} />
              <Line type="monotone" dataKey="flex" stroke={colors.flex} strokeWidth={2} dot={false} />
            </LineChart>
          </ResponsiveContainer>
        </div>
      </section>

      <footer className="foot">
        <details>
          <summary>How this is calculated</summary>
          <ul>
            <li>
              <strong>Housing-only:</strong> Everyday Spend Ratio = spend ÷ rent picks a tier
              ({HOUSING_TIERS.map((t) => `${t.mult}×`).join(' / ')}). Points = multiplier × rent,
              with a 250-point floor when a housing payment is made. No Bilt Cash.
            </li>
            <li>
              <strong>Flexible Bilt Cash:</strong> 4% of everyday spend becomes Bilt Cash. It can be
              redeemed at $3 → 100 points on housing, capped at 1 point per $1 of rent. Redeeming only
              pays off above the 3¢/point break-even; otherwise the Bilt Cash is kept at face value.
            </li>
            <li>
              Both are converted to dollars using your assumed point value; the Flexible total adds any
              leftover Bilt Cash at $1 = $1.
            </li>
          </ul>
          <p className="disclaimer">
            Estimates for comparison only, based on the offer terms provided. Not financial advice.
          </p>
        </details>
      </footer>
    </div>
  )
}
