import { useMemo, useState, useEffect } from 'react'
import {
  LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, Legend,
  ResponsiveContainer, ReferenceLine,
} from 'recharts'
import {
  annualCard, compare, HOUSING_TIERS, HOTEL_CREDIT_MAX,
  PREMIUM_ANNUAL_FEE, AUTHORIZED_USER_ANNUAL_FEE,
} from './calc.js'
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

function AnnualFeePage({ dark }) {
  const [annualSpend, setAnnualSpend] = useState(25000)
  const [hotelCredit, setHotelCredit] = useState(HOTEL_CREDIT_MAX)
  const [pointValue, setPointValue] = useState(2.0)
  const [authorizedUsers, setAuthorizedUsers] = useState(0)
  const model = useMemo(
    () => annualCard(annualSpend, hotelCredit, authorizedUsers),
    [annualSpend, hotelCredit, authorizedUsers],
  )
  const { points, spendAt3x, spendAt2x, effectiveFee, breakEvenCpp, authorizedUserFees, threeXSpendCap } = model
  const pointValueDollars = pointValue / 100
  const pointsValue = points * pointValueDollars
  const netAfterEffectiveFee = pointsValue - effectiveFee
  const chartMax = Math.max(50000, threeXSpendCap + 25000, Math.ceil(annualSpend / 5000) * 5000)
  const chartData = useMemo(() => {
    const steps = 80
    return Array.from({ length: steps + 1 }, (_, i) => {
      const spend = Math.round((chartMax / steps) * i)
      const item = annualCard(spend, hotelCredit, authorizedUsers)
      const value = item.points * pointValueDollars
      return {
        spend,
        points: item.points,
        valueAfterFullFee: value - PREMIUM_ANNUAL_FEE,
        valueAfterCredit: value - item.effectiveFee,
      }
    })
  }, [chartMax, hotelCredit, authorizedUsers, pointValueDollars])

  return (
    <>
      <header className="hero">
        <p className="eyebrow">Annual card model</p>
        <h1>Annual Fee &amp; Points</h1>
        <p className="sub">
          Model annual eligible spend, the hotel credit you expect to realize, and the card’s net annual cost.
        </p>
      </header>

      <section className="controls card annual-controls">
        <NumberField label="Annual eligible spend" prefix="$" value={annualSpend}
          onChange={(v) => setAnnualSpend(Math.max(0, v))} min={0} max={250000} step={500} />
        <NumberField label="Hotel credit value you’ll use" prefix="$" value={hotelCredit}
          onChange={(v) => setHotelCredit(Math.min(HOTEL_CREDIT_MAX, Math.max(0, v)))} min={0} max={HOTEL_CREDIT_MAX} step={25} />
        <NumberField label="Bilt Point value" prefix="¢" value={pointValue}
          onChange={(v) => setPointValue(Math.max(1.0, v))} min={1.0} max={3} step={0.1} />
        <NumberField label="Authorized users" value={authorizedUsers}
          onChange={(v) => setAuthorizedUsers(Math.min(5, Math.max(0, Math.round(v))))} min={0} max={5} step={1} />
      </section>

      <section className="cards annual-summary">
        <div className="card option">
          <div className="option-head"><span className="swatch premium" /><h2>Annual points earned</h2></div>
          <div className="big-value">{pts(points)}</div>
          <div className="big-sub">Bilt Points / year</div>
          <div className="stats">
            <Stat label="At 3×" value={pts(spendAt3x * 3)} hint={`${usd(spendAt3x)} of spend`} />
            <Stat label="At 2×" value={pts(spendAt2x * 2)} hint={`${usd(spendAt2x)} above ${usd(threeXSpendCap)}`} />
          </div>
        </div>
        <div className="card option">
          <div className="option-head"><span className="swatch credit" /><h2>Points value after fee</h2></div>
          <div className="big-value big-value-without-subtitle">{usd(netAfterEffectiveFee)}</div>
          <div className="stats">
            <Stat label="Card annual fee" value={usd(PREMIUM_ANNUAL_FEE)} />
            <Stat label="Authorized users" value={usd(authorizedUserFees)} hint={`${authorizedUsers} × ${usd(AUTHORIZED_USER_ANNUAL_FEE)} annually`} />
            <Stat
              label="Hotel credit used"
              value={`−${usd(hotelCredit)}`}
              hint={<>• Blue and Silver members: stack up to $50/mo Bilt Cash with each $200 semiannual hotel credit.<br />• Gold and Platinum members: stack up to $100/mo Bilt Cash with each $200 semiannual hotel credit.</>}
            />
            <Stat label="Effective annual fee" value={usd(effectiveFee)} />
            <Stat label="Break-even point value" value={breakEvenCpp === null ? '—' : `${breakEvenCpp.toFixed(2)}¢`} hint="needed to cover effective fee" />
          </div>
        </div>
      </section>

      <section className="card chart-card">
        <h3>Points earned vs. annual spend</h3>
        <p className="chart-sub">3× applies to the first {usd(threeXSpendCap)} ({usd(25000)} per cardholder); every dollar after that earns 2×.</p>
        <div className="chart">
          <ResponsiveContainer width="100%" height={330}>
            <LineChart data={chartData} margin={{ top: 10, right: 24, bottom: 28, left: 24 }}>
              <CartesianGrid stroke={dark ? '#2c2c2a' : '#e1e0d9'} vertical={false} />
              <XAxis dataKey="spend" type="number" domain={[0, chartMax]} tickFormatter={(v) => `$${v / 1000}k`}
                tick={{ fill: '#898781', fontSize: 12 }} stroke={dark ? '#383835' : '#c3c2b7'}
                label={{ value: 'Annual eligible spend', position: 'insideBottom', offset: -12, fill: '#898781', fontSize: 12 }} />
              <YAxis tickFormatter={(v) => `${v / 1000}k`} tick={{ fill: '#898781', fontSize: 12 }} width={44}
                stroke={dark ? '#383835' : '#c3c2b7'} label={{ value: 'Bilt Points', angle: -90, position: 'insideLeft', offset: -18, fill: '#898781', fontSize: 12 }} />
              <Tooltip formatter={(v) => [`${pts(v)} pts`, 'Annual points']} labelFormatter={(v) => `Annual spend: ${usd(v)}`}
                contentStyle={{ background: dark ? '#1a1a19' : '#fcfcfb', border: `1px solid ${dark ? 'rgba(255,255,255,0.1)' : 'rgba(11,11,11,0.1)'}`, borderRadius: 8, color: dark ? '#fff' : '#0b0b0b' }} />
              <ReferenceLine x={threeXSpendCap} stroke="#898781" strokeDasharray="4 4" label={{ value: '3× cap', fill: '#898781', fontSize: 11 }} />
              <ReferenceLine x={annualSpend} stroke="#3987e5" strokeDasharray="4 4" />
              <Line type="monotone" dataKey="points" name="Annual points" stroke="#7c4dff" strokeWidth={2.5} dot={false} />
            </LineChart>
          </ResponsiveContainer>
        </div>
      </section>

      <section className="card chart-card">
        <h3>Points value after the annual fee</h3>
        <p className="chart-sub">At {pointValue.toFixed(1)}¢ per point. The credit-adjusted line uses {usd(hotelCredit)} of the available hotel credit.</p>
        <div className="chart">
          <ResponsiveContainer width="100%" height={330}>
            <LineChart data={chartData} margin={{ top: 10, right: 24, bottom: 28, left: 8 }}>
              <CartesianGrid stroke={dark ? '#2c2c2a' : '#e1e0d9'} vertical={false} />
              <XAxis dataKey="spend" type="number" domain={[0, chartMax]} tickFormatter={(v) => `$${v / 1000}k`}
                tick={{ fill: '#898781', fontSize: 12 }} stroke={dark ? '#383835' : '#c3c2b7'} />
              <YAxis tickFormatter={(v) => `$${v}`} tick={{ fill: '#898781', fontSize: 12 }} width={52} stroke={dark ? '#383835' : '#c3c2b7'} />
              <Tooltip formatter={(v, n) => [usd(v), n === 'valueAfterFullFee' ? 'After $495 fee' : 'After hotel credit']}
                labelFormatter={(v) => `Annual spend: ${usd(v)}`} contentStyle={{ background: dark ? '#1a1a19' : '#fcfcfb', border: `1px solid ${dark ? 'rgba(255,255,255,0.1)' : 'rgba(11,11,11,0.1)'}`, borderRadius: 8, color: dark ? '#fff' : '#0b0b0b' }} />
              <ReferenceLine y={0} stroke="#898781" />
              <ReferenceLine x={threeXSpendCap} stroke="#898781" strokeDasharray="4 4" />
              <Line type="monotone" dataKey="valueAfterFullFee" name="valueAfterFullFee" stroke="#d95926" strokeWidth={2.5} dot={false} />
              <Line type="monotone" dataKey="valueAfterCredit" name="valueAfterCredit" stroke="#2a9d68" strokeWidth={2.5} dot={false} />
              <Legend verticalAlign="bottom" formatter={(v) => v === 'valueAfterFullFee' ? 'Points value − $495 fee' : `Points value − ${usd(effectiveFee)} effective fee`} wrapperStyle={{ paddingTop: 12, bottom: 0 }} />
            </LineChart>
          </ResponsiveContainer>
        </div>
      </section>

      <footer className="foot card">
        <h3>Model assumptions</h3>
        <ul>
          <li>The {usd(HOTEL_CREDIT_MAX)} Bilt Travel hotel credit is modeled as two {usd(200)} statement credits. Set its slider to the value you realistically expect to receive.</li>
          <li>Each authorized user costs {usd(AUTHORIZED_USER_ANNUAL_FEE)} annually and adds {usd(25000)} of spend that earns 3×, up to five users.</li>
          <li>Only point value is included in the fee comparison; other card benefits, redemption restrictions, taxes, and opportunity cost are excluded.</li>
        </ul>
      </footer>
    </>
  )
}

export default function App() {
  const [page, setPage] = useState('housing')
  const [rent, setRent] = useState(5000)
  const [spend, setSpend] = useState(2000)

  const dark = useDarkMode()
  const colors = dark ? COLORS.dark : COLORS.light

  // Both curves level out once everyday spend reaches rent, so cap spend there
  // (plus a little headroom) rather than allowing arbitrarily large values.
  const spendMax = rent + 1000

  const setRentClamped = (v) => {
    setRent(v)
    if (spend > v + 1000) setSpend(v + 1000)
  }
  const setSpendClamped = (v) => setSpend(Math.min(v, spendMax))

  const result = useMemo(() => compare(rent, spend), [rent, spend])
  const { housing, flex, winner, delta } = result

  const chartData = useMemo(() => {
    const maxX = spendMax
    const steps = 60
    const data = []
    for (let i = 0; i <= steps; i++) {
      const s = Math.round((maxX / steps) * i)
      const c = compare(rent, s)
      data.push({ spend: s, housing: c.housing.points, flex: c.flex.points })
    }
    return data
  }, [rent, spend, spendMax])

  // Nice, rent-scaled x-axis ticks so the horizontal axis rescales with rent.
  const xTicks = useMemo(() => {
    const step = spendMax <= 3000 ? 500 : spendMax <= 8000 ? 1000 : 2000
    const ticks = []
    for (let t = 0; t <= spendMax; t += step) ticks.push(t)
    return ticks
  }, [spendMax])

  return (
    <div className="app">
      <nav className="page-nav" aria-label="Calculators">
        <button className={page === 'housing' ? 'active' : ''} onClick={() => setPage('housing')}>Housing Rewards</button>
        <button className={page === 'annual' ? 'active' : ''} onClick={() => setPage('annual')}>Annual Fee &amp; Points</button>
      </nav>
      {page === 'annual' ? <AnnualFeePage dark={dark} /> : <>
      <header className="hero">
        <h1>Bilt Rewards — Option Comparison</h1>
        <p className="sub">
          Compare the <strong>Housing-only Option</strong> against the{' '}
          <strong>Flexible Bilt Cash Option</strong> in Bilt Points earned per billing cycle.
        </p>
      </header>

      <section className="controls card">
        <NumberField
          label="Monthly rent (Bilt Housing Payment)"
          prefix="$"
          value={rent}
          onChange={setRentClamped}
          min={500}
          max={15000}
          step={50}
        />
        <NumberField
          label="Monthly everyday spend on the card"
          prefix="$"
          value={spend}
          onChange={setSpendClamped}
          min={0}
          max={spendMax}
          step={50}
        />
      </section>

      <section className="verdict card" data-winner={winner}>
        {winner === 'tie' ? (
          <span>Both options earn the same — {pts(housing.points)} Bilt Points this cycle.</span>
        ) : (
          <span>
            <strong>{winner === 'flex' ? 'Flexible Bilt Cash' : 'Housing-only'}</strong> earns{' '}
            <strong>{pts(delta)} more Bilt Points</strong> this cycle
            {winner === 'housing' && housing.mult === 1.25 && (
              <em className="note"> — only Housing-only can exceed 1× (up to 1.25×); Flexible caps at 1×.</em>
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
          <div className="big-value">{pts(housing.points)}</div>
          <div className="big-sub">Bilt Points / cycle</div>
          <div className="stats">
            <Stat label="Everyday Spend Ratio" value={`${(housing.ratio * 100).toFixed(0)}%`} hint={housing.tier.label} />
            <Stat label="Points multiplier" value={`${housing.mult}×`} />
            <Stat
              label="Bilt Points earned"
              value={pts(housing.points)}
              hint={housing.floorApplied ? '250-pt minimum floor applied' : `${housing.mult}× on ${usd(rent)} housing`}
            />
            <Stat label="Bilt Cash" value="—" hint="not earned on this option" />
          </div>
        </div>

        <div className={`card option ${winner === 'flex' ? 'win' : ''}`}>
          <div className="option-head">
            <span className="swatch" style={{ background: colors.flex }} />
            <h2>Flexible Bilt Cash Option</h2>
          </div>
          <div className="big-value">{pts(flex.points)}</div>
          <div className="big-sub">Bilt Points / cycle</div>
          <div className="stats">
            <Stat label="Bilt Cash earned (4%)" value={usd(flex.cash)} hint={`$3 = 100 pts, ${usd(flex.cashToMax)} to max`} />
            <Stat
              label="Housing points unlocked"
              value={pts(flex.points)}
              hint={flex.maxedOut ? 'maxed at 1× the payment' : 'below the 1× cap'}
            />
            <Stat label="Bilt Cash redeemed" value={usd(flex.cashRedeemed)} />
            <Stat
              label="Excess Bilt Cash"
              value={usd(flex.excessCash)}
              hint={flex.excessCash > 0 ? 'beyond 1× cap — carries over' : 'none'}
            />
          </div>
        </div>
      </section>

      <section className="card chart-card">
        <h3>Bilt Points vs. everyday spend</h3>
        <p className="chart-sub">
          At {usd(rent)} rent. Vertical line marks your current spend. Housing-only can reach 1.25×;
          Flexible caps at 1×.
        </p>
        <div className="chart">
          <ResponsiveContainer width="100%" height={370}>
            <LineChart data={chartData} margin={{ top: 10, right: 24, bottom: 28, left: 8 }}>
              <CartesianGrid stroke={dark ? '#2c2c2a' : '#e1e0d9'} vertical={false} />
              <XAxis
                dataKey="spend"
                type="number"
                domain={[0, spendMax]}
                ticks={xTicks}
                allowDataOverflow
                tickFormatter={(v) => `$${(v / 1000).toFixed(v % 1000 ? 1 : 0)}k`}
                tick={{ fill: '#898781', fontSize: 12 }}
                stroke={dark ? '#383835' : '#c3c2b7'}
                label={{ value: 'Everyday spend', position: 'insideBottom', offset: -12, fill: '#898781', fontSize: 12 }}
              />
              <YAxis
                tickFormatter={(v) => `${(v / 1000).toFixed(v % 1000 ? 1 : 0)}k`}
                tick={{ fill: '#898781', fontSize: 12 }}
                stroke={dark ? '#383835' : '#c3c2b7'}
                width={44}
                label={{ value: 'Bilt Points', angle: -90, position: 'insideLeft', fill: '#898781', fontSize: 12 }}
              />
              <Tooltip
                formatter={(v, n) => [`${pts(v)} pts`, n === 'housing' ? 'Housing-only' : 'Flexible Bilt Cash']}
                labelFormatter={(v) => `Everyday spend: ${usd(v)}`}
                contentStyle={{
                  background: dark ? '#1a1a19' : '#fcfcfb',
                  border: `1px solid ${dark ? 'rgba(255,255,255,0.1)' : 'rgba(11,11,11,0.1)'}`,
                  borderRadius: 8,
                  color: dark ? '#fff' : '#0b0b0b',
                }}
              />
              <Legend
                verticalAlign="bottom"
                formatter={(v) => (v === 'housing' ? 'Housing-only' : 'Flexible Bilt Cash')}
                wrapperStyle={{ paddingTop: 12, bottom: 0 }}
              />
              <ReferenceLine x={spend} stroke="#898781" strokeDasharray="4 4" />
              <Line type="monotone" dataKey="housing" stroke={colors.housing} strokeWidth={2} dot={false} />
              <Line type="monotone" dataKey="flex" stroke={colors.flex} strokeWidth={2} dot={false} />
            </LineChart>
          </ResponsiveContainer>
        </div>
      </section>

      <footer className="foot card">
        <h3>How this is calculated</h3>
        <ul>
          <li>
            <strong>Housing-only:</strong> Everyday Spend Ratio = spend ÷ rent picks a tier
            ({HOUSING_TIERS.map((t) => `${t.mult}×`).join(' / ')}). Points = multiplier × rent,
            with a 250-point floor when a housing payment is made. No Bilt Cash.
          </li>
          <li>
            <strong>Flexible Bilt Cash:</strong> 4% of everyday spend becomes Bilt Cash, redeemed
            toward housing points at $3 → 100 points, capped at 1 point per $1 of rent. Bilt Cash is
            not redeemable for real cash, so it's assumed to go toward housing points; anything past
            the 1× cap is excess that carries over to a future cycle.
          </li>
          <li>
            Both options are compared purely in Bilt Points earned this cycle.
          </li>
        </ul>
        <p className="disclaimer">
          Estimates for comparison only, based on the offer terms provided. Not financial advice.
        </p>
      </footer>
      </>}
    </div>
  )
}
