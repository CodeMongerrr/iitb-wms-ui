import { useEffect, useRef, useState, type FormEvent } from 'react'
import { Link } from 'react-router-dom'
import FloorMotion from '../components/FloorMotion'
import { OPEN_COOKIE_NOTICE } from '../components/CookieNotice'
import { FloorMark } from '../components/Icons'
import { consoleUrl, LINKS } from '../site'
import './landing.css'

/** Adds .in to [data-reveal] blocks as they scroll into view. Content is visible without script. */
function useReveal() {
  useEffect(() => {
    const root = document.documentElement
    if (!('IntersectionObserver' in window)) return
    root.classList.add('reveal-ready')
    const io = new IntersectionObserver(
      (entries) => entries.forEach((e) => e.isIntersecting && (e.target.classList.add('in'), io.unobserve(e.target))),
      { rootMargin: '0px 0px -10% 0px' },
    )
    document.querySelectorAll('[data-reveal]').forEach((el) => io.observe(el))
    return () => {
      io.disconnect()
      root.classList.remove('reveal-ready')
    }
  }, [])
}

/** Links into the console: a router link locally, the app. subdomain when hosted. */
function ConsoleLink({ to, className, children }: { to: string; className?: string; children: string }) {
  const href = consoleUrl(to)
  return href.startsWith('http') ? <a className={className} href={href}>{children}</a> : <Link className={className} to={to}>{children}</Link>
}

const TRIP = [
  { label: 'Seconds', grow: 1, clause: 'First, a technician enters the pallet at A1 and picks a free slot.', tone: 'dock' },
  { label: 'Seconds', grow: 1, clause: 'Then the shuttle carries it to that slot in one move.', tone: 'move' },
  { label: 'Days or weeks', grow: 6, clause: 'Meanwhile it stays put, shown on the live map and counted in the daily history.', tone: 'stored' },
  { label: 'Seconds', grow: 1, clause: 'Last, an unload brings it back to A1 and it leaves stock.', tone: 'out' },
]

const SCREENS = [
  { id: 'map', name: 'Warehouse map', fact: 'All 25 positions in one request, refreshed every 2 seconds.' },
  { id: 'load', name: 'Load dialog', fact: 'Checked twice, once in the form and again by a database rule.' },
  { id: 'shuttle', name: 'Shuttle status', fact: 'Identifier, status and battery, read from the database.' },
  { id: 'history', name: 'Occupancy history', fact: "Each day counts what was stored at 23:59 IST. Today's bar is live." },
  { id: 'users', name: 'User admin', fact: 'Removing access signs that person out on their next request.' },
] as const

const SAMPLE_FLOOR: Record<string, string> = { B1: 'PLT-0020', C1: 'PLT-0024', E1: 'PLT-0028', B2: 'PLT-0015', C2: 'PLT-0031', A3: 'PLT-0013', D3: 'PLT-0018' }
const SAMPLE_HISTORY = [11, 9, 13, 16, 14, 12, 12]

function ScreenFragment({ id }: { id: (typeof SCREENS)[number]['id'] }) {
  if (id === 'map')
    return (
      <div className="frag frag-map" data-ui>
        {['A', 'B', 'C', 'D', 'E'].flatMap((c) => [1, 2, 3].map((r) => `${c}${r}`)).sort((a, b) => a[1].localeCompare(b[1])).map((code) => {
          const kind = code === 'A1' ? 'transfer' : SAMPLE_FLOOR[code] ? 'occupied' : 'free'
          return (
            <div key={code} className={`cell ${kind}${code === 'C2' ? ' selected' : ''}`}>
              <span className="code">{code}</span>
              <span className="state">{kind === 'transfer' ? 'Transfer' : kind === 'occupied' ? 'Occupied' : 'Free'}</span>
              {SAMPLE_FLOOR[code] && <span className="pallet-no">{SAMPLE_FLOOR[code]}</span>}
            </div>
          )
        })}
      </div>
    )
  if (id === 'load')
    return (
      <div className="frag card frag-form" data-ui>
        <h3>Load pallet</h3>
        <label>Pallet number<input readOnly value="PLT-0035" tabIndex={-1} /></label>
        <label>Item / product name<input readOnly value="Basmati rice 25 kg" tabIndex={-1} /></label>
        <label>Destination<input readOnly value="D4" tabIndex={-1} /></label>
        <p className="field-error">B2 is already occupied.</p>
        <span className="button primary">Load</span>
      </div>
    )
  if (id === 'shuttle')
    return (
      <div className="frag card frag-shuttle" data-ui>
        <span className="muted">Battery</span>
        <strong className="num">87%</strong>
        <div className="bar"><span style={{ width: '87%' }} /></div>
        <dl><dt>Identifier</dt><dd className="num">SH-01</dd><dt>Status</dt><dd><span className="pill idle">idle</span></dd></dl>
      </div>
    )
  if (id === 'history')
    return (
      <div className="frag card frag-history" data-ui>
        <span className="muted">Occupied at the end of each day</span>
        <div className="bars">
          {SAMPLE_HISTORY.map((v, i) => (
            <div key={i} className="col"><span className="v num">{v}</span><span className="b" style={{ height: `${(v / 24) * 100}%` }} /><span className="d">{['Sat', 'Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri'][i]}</span></div>
          ))}
        </div>
      </div>
    )
  return (
    <div className="frag card frag-users" data-ui>
      {[
        ['demo_technician', 'technician', 'Active'],
        ['demo_auditor', 'auditor', 'Active'],
        ['night_shift', 'technician', 'Removed'],
      ].map(([name, role, access]) => (
        <div key={name} className="u-row">
          <span className="avatar">{name.slice(0, 2).toUpperCase()}</span>
          <span>{name}<small className="muted">{role}</small></span>
          <span className={`pill ${access === 'Active' ? 'active' : 'removed'}`}>{access}</span>
        </div>
      ))}
    </div>
  )
}

export default function LandingPage() {
  useReveal()
  const [screen, setScreen] = useState<(typeof SCREENS)[number]['id']>('map')
  const [asRole, setAsRole] = useState<'auditor' | 'technician'>('auditor')
  const [username, setUsername] = useState('demo_auditor')
  const current = SCREENS.find((s) => s.id === screen)!
  const topRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    document.title = 'Shuttle WMS, a console for a shuttle-run pallet store'
  }, [])

  const chooseRole = (role: 'auditor' | 'technician') => {
    setAsRole(role)
    setUsername(`demo_${role}`)
  }
  const continueToSignIn = (e: FormEvent) => {
    e.preventDefault()
    window.location.href = consoleUrl(`/login?username=${encodeURIComponent(username.trim())}`)
  }

  return (
    <div className="landing" ref={topRef}>
      <header className="l-nav">
        <a href="#top" className="l-word"><FloorMark size={26} /> Shuttle WMS</a>
        <nav aria-label="Site">
          <a href="#trip">How it works</a>
          <a href="#roles">Roles</a>
          <a href={LINKS.uiRepo}>Code</a>
          <ConsoleLink to="/login" className="l-nav-cta">Sign in</ConsoleLink>
        </nav>
      </header>

      <section className="l-hero" id="top">
        <div className="l-hero-copy">
          <h1>One shuttle.<br />24 slots.</h1>
          <p className="l-lede">A warehouse console for a shuttle-run pallet store. Technicians load and unload through the A1 dock, auditors watch the floor and its last seven days, admins decide who can do what.</p>
          <div className="l-actions">
            <ConsoleLink to="/login" className="button primary l-btn">Open the console</ConsoleLink>
            <a className="l-text-link" href={LINKS.design}>Read the design notes</a>
          </div>
        </div>
        <FloorMotion className="l-hero-floor" />
      </section>

      <section className="l-trip" id="trip">
        <h2 data-reveal>A pallet's round trip</h2>
        <div className="l-bar" data-ui data-reveal>
          {TRIP.map((s) => (
            <div key={s.clause} className={`l-seg ${s.tone}`} style={{ flexGrow: s.grow }}>
              <span className="l-seg-label">{s.label}</span>
              <p>{s.clause}</p>
            </div>
          ))}
        </div>
      </section>

      <section className="l-board" id="roles">
        <div className="tile t-head" data-reveal><h2>Three roles, one floor</h2></div>
        <div className="tile t-tech" data-reveal>
          <div className="t-ui" data-ui><span className="button primary">Load pallet</span><span className="cell free"><span className="code">D4</span><span className="state">Free</span></span></div>
          <h3>Technician</h3><p>Loads pallets into free slots and unloads them back to A1.</p>
        </div>
        <div className="tile t-audit" data-reveal>
          <div className="t-ui" data-ui><span className="pill">read only</span></div>
          <h3>Auditor</h3><p>Reads the floor, the dashboard and every move, and changes nothing.</p>
        </div>
        <div className="tile t-admin" data-reveal>
          <div className="t-ui discs" data-ui><span className="avatar">DT</span><span className="avatar">DA</span><span className="avatar">NS</span></div>
          <h3>Admin</h3><p>Adds people, changes roles, removes access.</p>
        </div>
        <div className="tile t-live" data-reveal>
          <div className="t-ui" data-ui><span className="num big">2 s</span></div>
          <h3>Live floor</h3><p>Another session's change shows within 5 seconds.</p>
        </div>
        <div className="tile t-safe" data-reveal>
          <div className="t-ui" data-ui><span className="num big">409</span><span className="field-error">B2 is already occupied.</span></div>
          <h3>No double booking</h3><p>The database itself allows one stored pallet per slot, so two people racing for B2 get one success.</p>
        </div>
        <figure className="tile t-photo" data-reveal>
          <img src="/img/forklift-operator-shuttles-pallet-loaded.jpg" width="1400" height="934" loading="lazy" alt="A forklift driver moving a loaded pallet across a warehouse floor" />
          <figcaption>The manual version of the same job, one forklift and one driver per pallet.</figcaption>
        </figure>
        <div className="tile t-phone" data-reveal>
          <div className="t-ui mini" data-ui>{Array.from({ length: 25 }, (_, i) => <span key={i} className={i === 0 ? 'dock' : [1, 2, 6, 11, 14, 19].includes(i) ? 'occ' : 'free'} />)}</div>
          <h3>Works on a phone</h3><p>The floor fits a 375 px screen with no sideways scroll.</p>
        </div>
      </section>

      <section className="l-show" aria-labelledby="show-title">
        <div className="l-show-stage" data-reveal>
          <div className={`l-square ${screen}`} />
          <div className="l-show-frag" key={screen}><ScreenFragment id={screen} /></div>
        </div>
        <div className="l-show-list">
          <h2 id="show-title">Inside the console</h2>
          <ul role="tablist" aria-label="Console screens">
            {SCREENS.map((s) => (
              <li key={s.id}>
                <button role="tab" aria-selected={s.id === screen} className={s.id === screen ? 'on' : ''} onClick={() => setScreen(s.id)}>{s.name}</button>
              </li>
            ))}
          </ul>
          <p className="l-show-fact" aria-live="polite">{current.fact}</p>
        </div>
      </section>

      <section className="l-machine" aria-labelledby="machine-title">
        <figure className="l-shutter" data-reveal>
          <img src="/img/automated-storage-and-retrieval-system.jpg" width="1400" height="788" loading="lazy" alt="A pallet shuttle carrying a pallet down the aisle of an automated rack store" />
        </figure>
        <div className="l-machine-copy">
          <h2 id="machine-title">The machine it models</h2>
          <p>Automated pallet stores run on shuttles like this one, moving loads between a transfer point and racked slots while people watch from a screen. This build keeps the same idea at the scale of one 5 by 5 floor, so every rule is easy to see and to test.</p>
        </div>
      </section>

      <section className="l-proof" aria-labelledby="proof-title">
        <div className="p-tile p-head"><h2 id="proof-title">Built and tested</h2></div>
        <div className="p-tile"><strong className="num">24</strong><span>API tests in Django</span></div>
        <div className="p-tile"><strong className="num">13</strong><span>Playwright tests in a real browser</span></div>
        <div className="p-tile"><strong>Django and DRF</strong><span>The API, its rules and its database constraints</span></div>
        <div className="p-tile"><strong>React and TypeScript</strong><span>This interface</span></div>
        <div className="p-tile"><strong>Cloudflare and Vercel</strong><span>The interface on Pages, the Django API on Vercel with Neon Postgres</span></div>
        <div className="p-tile"><strong>Free to run</strong><span>No paid service, card or custom domain anywhere in the stack</span></div>
        <figure className="p-tile p-photo">
          <img src="/img/high-bay-warehouse-in-the-central-industrial.jpg" width="1100" height="1693" loading="lazy" alt="A tall aisle of an automated high-bay warehouse stacked with boxes" />
        </figure>
      </section>

      <section className="l-cta" aria-labelledby="cta-title">
        <div className="l-cta-copy">
          <h2 id="cta-title">Open the floor</h2>
          <p>Pick a demo account here, then enter its password on the next screen. The passwords come with the submission, never in the code.</p>
        </div>
        <form className="dialog l-cta-dialog" data-ui onSubmit={continueToSignIn} aria-label="Choose a demo account">
          <h3>Sign in to the console</h3>
          <div className="seg" role="radiogroup" aria-label="Role">
            {(['auditor', 'technician'] as const).map((r) => (
              <button key={r} type="button" role="radio" aria-checked={asRole === r} className={asRole === r ? 'on' : ''} onClick={() => chooseRole(r)}>
                {r === 'auditor' ? 'Auditor' : 'Technician'}
              </button>
            ))}
          </div>
          <label>Username<input value={username} onChange={(e) => setUsername(e.target.value)} autoComplete="username" /></label>
          <button className="primary" type="submit">Continue to sign in</button>
        </form>
      </section>

      <footer className="l-foot">
        <div className="l-foot-mark" aria-hidden="true">
          {Array.from({ length: 25 }, (_, i) => <span key={i} className={i === 0 ? 'dock' : [1, 2, 4, 6, 7, 9, 10, 12, 13, 17, 19, 24].includes(i) ? 'occ' : 'free'} style={{ height: `${60 + ((i * 37) % 41)}%` }} />)}
        </div>
        <div className="l-foot-cols">
          <nav aria-label="Product">
            <h3>Product</h3>
            <ConsoleLink to="/app">Console</ConsoleLink>
            <ConsoleLink to="/login">Sign in</ConsoleLink>
            <a href="#trip">How it works</a>
            <a href="#roles">Roles</a>
          </nav>
          <nav aria-label="Code">
            <h3>Code</h3>
            <a href={LINKS.uiRepo}>UI repository</a>
            <a href={LINKS.apiRepo}>API repository</a>
            <a href={LINKS.design}>Design notes</a>
            <a href={LINKS.aiUsage}>AI usage</a>
          </nav>
          <nav aria-label="For machines">
            <h3>For machines</h3>
            <a href="/llms.txt">llms.txt</a>
            <a href="/sitemap.xml">Sitemap</a>
            <a href="/robots.txt">robots.txt</a>
          </nav>
          <div className="l-maker">
            <h3>Made by</h3>
            <a className="l-maker-name" href={LINKS.portfolio}>Aditya Joshi</a>
            <a href={LINKS.portfolio}>joshionchain.com</a>
            <a href={LINKS.github}>GitHub</a>
          </div>
        </div>
        <p className="l-credits">
          Pictures. <a href="https://commons.wikimedia.org/w/index.php?curid=180994117">Automated Storage and Retrieval System</a> by QmcBeQ3G7DZCmY84uPgT, <a href="https://creativecommons.org/licenses/by/4.0/">CC BY 4.0</a>, via Wikimedia Commons. <a href="https://commons.wikimedia.org/w/index.php?curid=93324916">High-bay warehouse in the central industrial warehouse in Erligheim</a> by JanatAMANNGroup, <a href="https://creativecommons.org/licenses/by-sa/4.0/">CC BY-SA 4.0</a>, via Wikimedia Commons. <a href="https://www.rawpixel.com/image/8738666/photo-image-public-domain-covid-19-fruit">Forklift operator shuttles pallet loaded</a>, <a href="https://creativecommons.org/publicdomain/zero/1.0/">CC0</a>, via rawpixel.
        </p>
        <div className="l-foot-last">
          <span>© 2026 Aditya Joshi · A full stack take-home</span>
          <span className="l-foot-btns">
            <button className="link" onClick={() => window.dispatchEvent(new Event(OPEN_COOKIE_NOTICE))}>Cookie settings</button>
            <a className="button" href="#top">Back to top</a>
          </span>
        </div>
      </footer>
    </div>
  )
}
