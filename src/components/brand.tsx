import { useState } from 'react'
import {
  faArrowRight, faBagShopping, faChartLine, faEnvelope, faGlobe, faMagnifyingGlass, faMoon, faStore, faSun, faBullhorn, faListCheck,
} from '@fortawesome/free-solid-svg-icons'
import { brand } from '../brand'
import { Icon } from './ui'

/** The compact .PC mark, drawn inline so it can use the page's Clash Display font. */
export function Mark() {
  return (
    <svg className="pc-mark" viewBox="0 0 64 64" role="img" aria-label={brand.name}>
      <rect width="64" height="64" rx="14" fill="#050505" />
      <circle cx="18" cy="14" r="2.8" fill="#B6FF3B" />
      <g fill="#B6FF3B" fontFamily="'Clash Display', -apple-system, 'Segoe UI', sans-serif" fontSize="42" fontWeight="700" letterSpacing="-0.4">
        <text x="6" y="50">P</text>
        <text x="32" y="50">C</text>
      </g>
    </svg>
  )
}

export function Wordmark() {
  return <span className="wordmark">JASHID<span>.PC</span></span>
}

export function ThemeToggle() {
  const [theme, setTheme] = useState(() => document.documentElement.dataset.theme === 'light' ? 'light' : 'dark')
  const next = theme === 'dark' ? 'light' : 'dark'
  function flip() {
    document.documentElement.dataset.theme = next
    try { localStorage.setItem('jashid-theme', next) } catch { /* storage blocked: lasts for this visit */ }
    setTheme(next)
  }
  return (
    <button className="toggle" onClick={flip} aria-label={`Switch to ${next} mode`} title={`Switch to ${next} mode`}>
      <Icon of={theme === 'dark' ? faSun : faMoon} />
    </button>
  )
}

const SERVICES = [
  [faStore, 'Marketplace Management', 'Listings, catalog, advertising and account health across Amazon, Flipkart, Noon, Meesho & JioMart.'],
  [faListCheck, 'Product Listing & Catalog', 'A+ content, Premium A+, brand stores and data-clean catalogs at scale.'],
  [faBagShopping, 'Shopify Development', 'Custom storefronts built to convert — fast, clean, and ready to scale.'],
  [faBullhorn, 'Meta & Google Ads', 'Creative-led campaigns, plus Search & Shopping that captures high-intent demand.'],
  [faMagnifyingGlass, 'SEO & Organic Growth', 'Compounding traffic that lowers your blended cost of acquisition.'],
  [faChartLine, 'Performance Marketing', 'Full-funnel media buying built around contribution margin.'],
] as const

const ext = { target: '_blank', rel: 'noopener noreferrer' }
const wa = `https://wa.me/${brand.whatsapp}`

export function About() {
  return (
    <section className="about" aria-labelledby="about-title">
      <div className="eyebrow">What I do</div>
      <h2 id="about-title">A full-stack growth engine — <em>not</em> a checklist of services.</h2>
      <div className="facts">
        <div><b>3,000+</b>SKUs managed</div>
        <div><b>10+</b>brands scaled</div>
        <div><b>India & UAE</b>markets served</div>
      </div>
      <div className="services">
        {SERVICES.map(([icon, title, text]) => (
          <article key={title}><Icon of={icon} /><h3>{title}</h3><p>{text}</p></article>
        ))}
      </div>
      <div className="cta">
        <h2>Ready to scale your <em>revenue</em>?</h2>
        <p>Book a free growth audit. I’ll map the fastest path to profitable scale across your marketplaces and store.</p>
        <div>
          <a className="btn" href={wa} {...ext}>Book a free audit<Icon of={faArrowRight} /></a>
          <a className="btn ghost" href={`mailto:${brand.email}`}><Icon of={faEnvelope} />{brand.email}</a>
        </div>
      </div>
    </section>
  )
}

export function Footer() {
  return (
    <footer className="foot">
      <div className="foot-cols">
        <div className="foot-brand">
          <div className="foot-mark"><Mark /><Wordmark /></div>
          <p>{brand.footer}</p>
        </div>
        <div>
          <b>Contact</b>
          <a href={`mailto:${brand.email}`}>{brand.email}</a>
          <a href={wa} {...ext}>WhatsApp · +{brand.whatsapp}</a>
          <a href={brand.linkedin} {...ext}>LinkedIn</a>
        </div>
        <div>
          <b>Website</b>
          <a href={brand.site} {...ext}><Icon of={faGlobe} />jashidpc.com</a>
          <span>India · UAE</span>
        </div>
      </div>
      <p className="fine">Your titles stay in this browser — <b>they are never uploaded</b>.</p>
      <div className="foot-end"><span>© {new Date().getFullYear()} {brand.person} — All rights reserved.</span><span>Built for scale.</span></div>
    </footer>
  )
}
