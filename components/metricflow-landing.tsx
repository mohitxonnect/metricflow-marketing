"use client";

import {
  Activity,
  ArrowDownRight,
  ArrowRight,
  ArrowUpRight,
  Check,
  CheckCheck,
  ChevronDown,
  ChevronRight,
  CircleHelp,
  Clock3,
  Copy,
  Database,
  Layers3,
  LockKeyhole,
  Menu,
  MoveUpRight,
  Radio,
  ShieldCheck,
  Sparkles,
  Terminal,
  X,
  Zap,
} from "lucide-react";
import { FormEvent, useEffect, useMemo, useState } from "react";

type LatencyMode = "before" | "after";
type CodeTab = "express" | "redis" | "next";
type Intent = "demo" | "sandbox";
type LatencyProfile = {
  title: string;
  p50: number;
  p95: number;
  p99: number;
  queryCount: string;
  hitRate: string;
  axisMax: number;
  distribution: number[];
};
type Plan = {
  name: string;
  included: number;
  basePrice: number;
  overagePerMillion: number;
  detail: string;
  featured?: boolean;
};

const latencyProfiles: Record<LatencyMode, LatencyProfile> = {
  before: {
    title: "Before Redis Caching",
    p50: 112,
    p95: 480,
    p99: 910,
    queryCount: "8.42M",
    hitRate: "0%",
    axisMax: 1000,
    distribution: [2, 8, 24, 49, 72, 81, 69, 54, 46, 37, 28, 22, 18, 15, 11, 9, 7, 5, 3, 2],
  },
  after: {
    title: "After MetricFlow + Redis",
    p50: 18,
    p95: 34,
    p99: 76,
    queryCount: "2.31M",
    hitRate: "72.6%",
    axisMax: 120,
    distribution: [2, 12, 39, 72, 83, 65, 38, 21, 12, 8, 5, 4, 3, 2, 2, 1, 1, 1, 0, 0],
  },
};

const codeSamples: Record<CodeTab, { label: string; language: string; code: string }> = {
  express: {
    label: "Express Middleware",
    language: "typescript",
    code: `import { metricflow } from "@metricflow/node";\nimport express from "express";\n\nconst app = express();\n\napp.use(metricflow({\n  apiKey: process.env.METRICFLOW_KEY,\n  captureQueries: true,\n  sampleRate: 1.0,\n}));\n\napp.get("/checkout", checkoutHandler);`,
  },
  redis: {
    label: "Redis Cache Wrapper",
    language: "typescript",
    code: `import { withCache } from "@metricflow/redis";\n\nconst product = await withCache(\n  "product:42",\n  () => db.products.findById("42"),\n  {\n    ttl: "5m",\n    tags: ["catalog"],\n  },\n);\n\n// Cache hit rate & DB time are traced automatically.`,
  },
  next: {
    label: "Next.js Fetch Client",
    language: "typescript",
    code: `import { metricflowFetch } from "@metricflow/next";\n\nconst orders = await metricflowFetch(\n  "https://api.acme.dev/orders",\n  {\n    next: { revalidate: 60 },\n    metricflow: {\n      name: "orders.list",\n      tags: ["checkout"],\n    },\n  },\n);`,
  },
};

const plans: Plan[] = [
  { name: "Starter", included: 10, basePrice: 49, overagePerMillion: 6, detail: "For teams finding their fast path" },
  { name: "Growth", included: 60, basePrice: 249, overagePerMillion: 4, detail: "For APIs ready to scale", featured: true },
  { name: "Enterprise", included: 150, basePrice: 699, overagePerMillion: 2, detail: "For high-throughput platforms" },
];

const faqs = [
  {
    question: "What does MetricFlow actually measure?",
    answer:
      "MetricFlow connects the dots between request latency, cache behavior, and database work. You can move from a slow endpoint to the exact query and see where a cache hit—or miss—changed the path.",
  },
  {
    question: "How long does integration take?",
    answer:
      "The sample integrations are designed to take a few minutes. Add the SDK, initialize it with an API key, and deploy. Your first traces begin to appear as traffic flows through the instrumented routes.",
  },
  {
    question: "Will tracing add overhead to my API?",
    answer:
      "The SDK captures spans asynchronously and batches telemetry off the request path. The default sample rate is configurable, so teams can balance detail and volume.",
  },
  {
    question: "Can I send sensitive query data?",
    answer:
      "Query text can be normalized and parameter values redacted before capture. The demo shows the intended workflow; review your data-handling requirements and configure redaction before using any real production telemetry.",
  },
  {
    question: "Is the savings calculator a quote?",
    answer:
      "No. It is an estimate based on the request volume, database query cost, and cache assumptions shown on the page. Real outcomes depend on your workload, query shape, cacheability, and infrastructure.",
  },
];

function buildCurvePath(values: number[], width: number, height: number) {
  const maxValue = Math.max(...values);
  const points = values.map((value, index) => ({
    x: (index / (values.length - 1)) * width,
    y: height - (value / maxValue) * height,
  }));
  return points.reduce((path, point, index) => `${path}${index === 0 ? "M" : " L"} ${point.x} ${point.y}`, "");
}

function usePageProgress() {
  const [progress, setProgress] = useState(0);
  useEffect(() => {
    const update = () => {
      const height = document.documentElement.scrollHeight - window.innerHeight;
      setProgress(height > 0 ? Math.min(100, (window.scrollY / height) * 100) : 0);
    };
    update();
    window.addEventListener("scroll", update, { passive: true });
    return () => window.removeEventListener("scroll", update);
  }, []);
  return progress;
}

function formatCurrency(value: number, decimals = 0) {
  return new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: "USD",
    minimumFractionDigits: decimals,
    maximumFractionDigits: decimals,
  }).format(value);
}

export default function MetricFlowLanding() {
  const [mode, setMode] = useState<LatencyMode>("after");
  const [activeCode, setActiveCode] = useState<CodeTab>("express");
  const [copyStatus, setCopyStatus] = useState<"idle" | "copied" | "error">("idle");
  const [requests, setRequests] = useState(24);
  const [queryCost, setQueryCost] = useState("0.000018");
  const [openFaq, setOpenFaq] = useState<number | null>(0);
  const [modalIntent, setModalIntent] = useState<Intent | null>(null);
  const [formStatus, setFormStatus] = useState<"idle" | "loading" | "success" | "error">("idle");
  const [formMessage, setFormMessage] = useState("");
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [company, setCompany] = useState("");
  const scrollProgress = usePageProgress();

  const profile = latencyProfiles[mode];
  const chartPath = useMemo(() => buildCurvePath(profile.distribution, 720, 172), [profile.distribution]);
  const chartArea = `${chartPath} L 720 172 L 0 172 Z`;
  const p95Position = Math.min(100, (profile.p95 / profile.axisMax) * 100);
  const monthlyDbSavings = Math.max(0, requests * 1_000_000 * Number(queryCost || 0) * 0.78 * 0.726);
  const plansWithPrices = plans.map((plan) => ({
    ...plan,
    price: Math.round(plan.basePrice + Math.max(0, requests - plan.included) * plan.overagePerMillion),
  }));
  const recommendedPlan =
    requests <= 10 ? "Starter" : requests <= 75 ? "Growth" : "Enterprise";
  const recommendedPrice = plansWithPrices.find((plan) => plan.name === recommendedPlan)?.price ?? 0;
  const estimatedNetSavings = monthlyDbSavings - recommendedPrice;

  useEffect(() => {
    if (!modalIntent) return;
    const closeOnEscape = (event: KeyboardEvent) => {
      if (event.key === "Escape") setModalIntent(null);
    };
    document.addEventListener("keydown", closeOnEscape);
    return () => document.removeEventListener("keydown", closeOnEscape);
  }, [modalIntent]);

  function closeMenu() {
    setMobileMenuOpen(false);
  }

  async function copySnippet() {
    try {
      await navigator.clipboard.writeText(codeSamples[activeCode].code);
      setCopyStatus("copied");
    } catch {
      setCopyStatus("error");
    }
    window.setTimeout(() => setCopyStatus("idle"), 2200);
  }

  async function submitDemoRequest(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!modalIntent) return;
    setFormStatus("loading");
    setFormMessage("");
    try {
      const response = await fetch("/api/demo", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name, email, company, intent: modalIntent }),
      });
      const data: { message?: string } = await response.json();
      if (!response.ok) throw new Error(data.message ?? "We couldn’t submit that just now.");
      setFormStatus("success");
      setFormMessage(data.message ?? "Thanks. We’ll be in touch soon.");
    } catch (error) {
      setFormStatus("error");
      setFormMessage(error instanceof Error ? error.message : "Something went wrong. Please try again.");
    }
  }

  function openRequest(intent: Intent) {
    setFormStatus("idle");
    setFormMessage("");
    setModalIntent(intent);
    closeMenu();
  }

  return (
    <main>
      <div className="scroll-track" aria-hidden="true">
        <span style={{ width: `${scrollProgress}%` }} />
      </div>
      <div className="announcement">
        <span className="announcement-dot" /> MetricFlow 1.0 is here
        <a href="#integrations">See what&apos;s new <ArrowRight size={12} /></a>
      </div>
      <header className="site-header">
        <a className="brand" href="#top" aria-label="MetricFlow home" onClick={closeMenu}>
          <span className="brand-symbol" aria-hidden="true"><i /><i /><i /></span>
          <span>metric<span>flow</span></span>
        </a>
        <nav className={`main-nav ${mobileMenuOpen ? "is-open" : ""}`} aria-label="Main navigation">
          <a href="#platform" onClick={closeMenu}>Platform</a>
          <a href="#integrations" onClick={closeMenu}>Integrations</a>
          <a href="#roi" onClick={closeMenu}>ROI calculator</a>
          <a href="#stories" onClick={closeMenu}>Customer stories</a>
          <a className="nav-mobile-cta" href="#faq" onClick={closeMenu}>Resources <ChevronRight size={14} /></a>
        </nav>
        <div className="header-actions">
          <button type="button" className="nav-signin" onClick={() => openRequest("sandbox")}>Log in</button>
          <button type="button" className="button button-nav" onClick={() => openRequest("demo")}>Book a demo <ArrowRight size={14} /></button>
        </div>
        <button
          type="button"
          className="menu-toggle"
          aria-label={mobileMenuOpen ? "Close menu" : "Open menu"}
          aria-expanded={mobileMenuOpen}
          onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
        >
          {mobileMenuOpen ? <X size={20} /> : <Menu size={20} />}
        </button>
      </header>

      <section className="hero-section" id="top">
        <div className="hero-grid-pattern" aria-hidden="true" />
        <div className="hero-main">
          <div className="hero-copy">
            <div className="eyebrow"><span className="eyebrow-pip" /> API OBSERVABILITY, WITHOUT THE GUESSWORK</div>
            <h1>Find the slow path.<br /><span>Ship the fast one.</span></h1>
            <p className="hero-lede">Connect API latency, Redis cache hits, and database queries in one trace. Know what got slow, why it happened, and what to fix next.</p>
            <div className="hero-actions">
              <button type="button" className="button button-primary" onClick={() => openRequest("sandbox")}>Explore the sandbox <ArrowRight size={16} /></button>
              <a className="button button-quiet" href="#platform"><span className="play-icon">▶</span> See how it works</a>
            </div>
            <div className="hero-trust"><span className="trust-avatars" aria-hidden="true"><i>M</i><i>A</i><i>J</i></span><span>Built for teams who ship the API</span><span className="trust-divider" /> <span className="trust-check"><Check size={12} /> No card required</span></div>
          </div>
          <div className="latency-window" id="platform">
            <div className="window-titlebar">
              <div className="window-dots"><i /><i /><i /></div>
              <span className="window-route"><Radio size={12} /> trace / checkout.create</span>
              <span className="window-live"><i /> LIVE SAMPLE</span>
            </div>
            <div className="dashboard-body">
              <div className="dashboard-heading">
                <div><span className="dashboard-kicker">REQUEST LATENCY DISTRIBUTION</span><h2>{profile.title}</h2></div>
                <span className="sample-pill">Last 30 days <ChevronDown size={11} /></span>
              </div>
              <div className="chart-toolbar">
                <div className="mode-toggle" role="group" aria-label="Latency comparison mode">
                  <button type="button" className={mode === "before" ? "active" : ""} aria-pressed={mode === "before"} onClick={() => setMode("before")}>Before Redis</button>
                  <button type="button" className={mode === "after" ? "active" : ""} aria-pressed={mode === "after"} onClick={() => setMode("after")}>After MetricFlow <span>+ Redis</span></button>
                </div>
                <span className="chart-range">P50 — P99 <span className="chart-legend-dot" /></span>
              </div>
              <div className={`latency-chart ${mode}`}>
                <div className="chart-percentile-marker" style={{ left: `${p95Position}%` }}><span>P95 {profile.p95}ms</span></div>
                <svg viewBox="0 0 720 192" role="img" aria-label={`${profile.title} latency distribution curve, P50 ${profile.p50} milliseconds and P95 ${profile.p95} milliseconds`} preserveAspectRatio="none">
                  <defs>
                    <linearGradient id="curve-fill" x1="0" x2="0" y1="0" y2="1">
                      <stop offset="0%" stopColor={mode === "after" ? "#16b889" : "#f28a62"} stopOpacity=".24" />
                      <stop offset="100%" stopColor={mode === "after" ? "#16b889" : "#f28a62"} stopOpacity="0" />
                    </linearGradient>
                  </defs>
                  {[0, 1, 2, 3].map((line) => <line key={line} className="chart-grid-line" x1="0" x2="720" y1={line * 48 + 8} y2={line * 48 + 8} />)}
                  <path d={chartArea} fill="url(#curve-fill)" />
                  <path d={chartPath} fill="none" stroke={mode === "after" ? "#10a981" : "#e47e57"} strokeWidth="3" vectorEffect="non-scaling-stroke" />
                  <line x1="0" y1="182" x2="720" y2="182" className="chart-axis" />
                </svg>
                <div className="chart-x-axis"><span>0ms</span><span>{Math.round(profile.axisMax * .25)}ms</span><span>{Math.round(profile.axisMax * .5)}ms</span><span>{Math.round(profile.axisMax * .75)}ms</span><span>{profile.axisMax}ms</span></div>
              </div>
              <div className="latency-metrics" aria-live="polite">
                <div className="latency-metric"><span>P50</span><strong>{profile.p50}<small>ms</small></strong><em>median</em></div>
                <div className="latency-metric"><span>P95</span><strong>{profile.p95}<small>ms</small></strong><em>tail latency</em></div>
                <div className="latency-metric"><span>P99</span><strong>{profile.p99}<small>ms</small></strong><em>long tail</em></div>
                <div className="latency-metric metric-queries"><span>DB QUERIES</span><strong>{profile.queryCount}</strong><em>{profile.hitRate} cache hit</em></div>
              </div>
            </div>
            <div className="window-foot"><span><span className="foot-live-dot" /> 2.4k traces sampled</span><span>Example data · us-east-1</span></div>
          </div>
        </div>
        <div className="hero-footnote"><span>01</span> REAL VISIBILITY, FROM EDGE TO DATABASE <span className="footnote-line" /></div>
      </section>

      <section className="logo-strip" aria-label="Supported infrastructure">
        <span className="logo-strip-label">PLAYS WELL WITH YOUR STACK</span>
        <div className="stack-logos"><span><Terminal size={15} /> Node.js</span><span><Database size={15} /> PostgreSQL</span><span><Layers3 size={15} /> Redis</span><span><Activity size={15} /> Next.js</span><span><Zap size={15} /> Express</span></div>
      </section>

      <section className="integrations-section section-shell" id="integrations">
        <div className="section-intro">
          <div className="eyebrow dark-eyebrow"><span className="eyebrow-pip" /> THREE LINES OF CODE. A LOT LESS GUESSWORK.</div>
          <h2>Instrument the path.<br /><span>Not your whole life.</span></h2>
          <p>Drop in where your stack lives. MetricFlow connects the request, cache, and query into one useful trace—without asking for a rewrite.</p>
          <div className="integration-checks"><span><Check size={14} /> OpenTelemetry friendly</span><span><Check size={14} /> Start with one route</span></div>
          <button type="button" className="text-arrow" onClick={() => openRequest("sandbox")}>Try a sample integration <ArrowRight size={15} /></button>
        </div>
        <div className="code-card">
          <div className="code-card-top"><div className="code-top-dots"><i /><i /><i /></div><span><span className="code-top-dot" /> sdk / integrations</span><span className="code-version">v1.8.2</span></div>
          <div className="code-tabs" role="tablist" aria-label="Integration code examples">
            {(Object.keys(codeSamples) as CodeTab[]).map((key) => (
              <button type="button" key={key} role="tab" aria-selected={activeCode === key} className={activeCode === key ? "active" : ""} onClick={() => { setActiveCode(key); setCopyStatus("idle"); }}>
                {codeSamples[key].label}
              </button>
            ))}
          </div>
          <div className="code-fileline"><span><span className="file-type-mark">TS</span> {activeCode === "next" ? "app/orders/page.tsx" : activeCode === "redis" ? "lib/cache.ts" : "server.ts"}</span><span>{codeSamples[activeCode].language}</span></div>
          <pre className="code-body"><code>{codeSamples[activeCode].code}</code></pre>
          <div className="code-card-bottom"><span><LockKeyhole size={12} /> Your API key stays server-side</span><button type="button" onClick={copySnippet} aria-label="Copy code example">{copyStatus === "copied" ? <><CheckCheck size={13} /> Copied</> : copyStatus === "error" ? <><CircleHelp size={13} /> Copy unavailable</> : <><Copy size={13} /> Copy snippet</>}</button></div>
        </div>
      </section>

      <section className="roi-section" id="roi">
        <div className="roi-shell">
          <div className="roi-intro">
            <div className="eyebrow dark-eyebrow"><span className="eyebrow-pip" /> LESS DATABASE WORK. MORE ROOM TO GROW.</div>
            <h2>Make the savings<br /><span>visible, too.</span></h2>
            <p>Model what fewer uncached queries could mean for your infrastructure. Tune the assumptions to match your workload.</p>
            <div className="roi-assumption"><CircleHelp size={14} /><span>Estimate assumes a 78% query rate and 72.6% cache hit rate. Your workload will vary.</span></div>
            <div className="roi-savings-callout"><span>EST. INFRASTRUCTURE SAVINGS / MO</span><strong>{formatCurrency(monthlyDbSavings)}</strong><small>Before plan costs · based on your inputs</small></div>
          </div>
          <div className="calculator-card">
            <div className="calculator-header"><div><span className="dashboard-kicker">YOUR WORKLOAD</span><h3>Estimate your ROI</h3></div><span className="calculator-spark"><Sparkles size={16} /></span></div>
            <div className="slider-control">
              <div className="slider-label"><label htmlFor="request-volume">Monthly API requests</label><strong>{requests}<small>M</small></strong></div>
              <input id="request-volume" type="range" min="1" max="200" step="1" value={requests} style={{ "--range-progress": `${((requests - 1) / 199) * 100}%` } as React.CSSProperties} onChange={(event) => setRequests(Number(event.target.value))} aria-label="Monthly API requests in millions" />
              <div className="range-scale"><span>1M</span><span>100M</span><span>200M</span></div>
            </div>
            <div className="query-cost-field"><label htmlFor="query-cost">Average database query cost</label><div><span>$</span><input id="query-cost" type="number" min="0.000001" max="0.01" step="0.000001" value={queryCost} onChange={(event) => setQueryCost(event.target.value)} /><span>/ query</span></div></div>
            <div className="plan-list" aria-live="polite">
              {plansWithPrices.map((plan) => (
                <div className={`plan-row ${plan.name === recommendedPlan ? "recommended" : ""}`} key={plan.name}>
                  <div className="plan-name"><span>{plan.name === "Starter" ? <Radio size={15} /> : plan.name === "Growth" ? <Zap size={15} /> : <ShieldCheck size={15} />}</span><div><strong>{plan.name}</strong><small>{plan.detail}</small></div>{plan.name === recommendedPlan && <em>BEST FIT</em>}</div>
                  <strong className="plan-price">{formatCurrency(plan.price)}<small>/mo</small></strong>
                </div>
              ))}
            </div>
            <div className={`net-savings ${estimatedNetSavings >= 0 ? "" : "negative"}`}><span>ESTIMATED NET AFTER {recommendedPlan.toUpperCase()}</span><strong>{formatCurrency(estimatedNetSavings)}<small>/mo</small></strong><span>{estimatedNetSavings >= 0 ? "Potential monthly savings after plan" : "Estimated plan cost exceeds modeled savings"}</span></div>
            <button type="button" className="button button-primary calculator-cta" onClick={() => openRequest("demo")}>Talk through your numbers <ArrowRight size={15} /></button>
            <p className="calculator-disclaimer">Illustrative estimate only, not a quote. Plan pricing is a demo model.</p>
          </div>
        </div>
      </section>

      <section className="stories-section section-shell" id="stories">
        <div className="stories-header">
          <div><div className="eyebrow dark-eyebrow"><span className="eyebrow-pip" /> THE NUMBERS BEHIND THE FEELING</div><h2>Fast is good.<br /><span>Proof is better.</span></h2></div>
          <p>Representative, fictional customer stories built around the kinds of changes MetricFlow helps teams measure.</p>
        </div>
        <div className="case-grid">
          <article className="case-card case-featured">
            <div className="case-top"><span className="case-label"><span /> CHECKOUT / RETAIL</span><ArrowUpRight size={16} /></div>
            <div className="case-company"><span className="company-glyph glyph-cart">u</span> urbancart</div>
            <h3>Checkout stopped being the slowest part of the sale.</h3>
            <p>Redis hit rate made visible. The team moved hot product reads out of the database path.</p>
            <div className="case-metric-row"><div><strong>480<span>ms</span></strong><small>BEFORE · P99</small></div><ArrowRight size={18} /><div className="metric-new"><strong>34<span>ms</span></strong><small>AFTER · P99</small></div></div>
            <div className="case-foot"><span><ArrowDownRight size={14} /> 93% lower tail latency</span><span>ILLUSTRATIVE RESULT</span></div>
          </article>
          <article className="case-card">
            <div className="case-top"><span className="case-label"><span /> DATA / SAAS</span><ArrowUpRight size={16} /></div>
            <div className="case-company"><span className="company-glyph glyph-field">f.</span> fieldnote</div>
            <h3>A query that hid in plain sight got a name.</h3>
            <p>One trace exposed the same unindexed lookup on every dashboard refresh.</p>
            <div className="case-big-metric"><strong>68<span>%</span></strong><small>FEWER REPEATED DB READS</small></div>
            <div className="case-foot"><span><Database size={13} /> Query-level tracing</span><span>ILLUSTRATIVE RESULT</span></div>
          </article>
          <article className="case-card">
            <div className="case-top"><span className="case-label"><span /> DEVELOPER TOOLS</span><ArrowUpRight size={16} /></div>
            <div className="case-company"><span className="company-glyph glyph-packet">p</span> packetworks</div>
            <h3>Deploy day became less of a latency lottery.</h3>
            <p>Release markers put a clean line between code changes and API slowdowns.</p>
            <div className="case-big-metric"><strong>11<span>min</span></strong><small>TO FIND THE SLOW QUERY</small></div>
            <div className="case-foot"><span><Clock3 size={13} /> From incident to insight</span><span>ILLUSTRATIVE RESULT</span></div>
          </article>
        </div>
        <p className="case-disclaimer">Example company names and outcomes shown for illustrative purposes; not actual customer claims.</p>
      </section>

      <section className="faq-section section-shell" id="faq">
        <div className="faq-intro">
          <div className="eyebrow dark-eyebrow"><span className="eyebrow-pip" /> GOOD QUESTIONS</div>
          <h2>Less mystery.<br /><span>More answers.</span></h2>
          <p>Curious about setup, data, or where the numbers come from? Start here.</p>
          <a className="text-arrow" href="mailto:hello@metricflow.example">Talk to an engineer <ArrowRight size={14} /></a>
        </div>
        <div className="faq-list">
          {faqs.map((faq, index) => (
            <div className={`faq-item ${openFaq === index ? "is-open" : ""}`} key={faq.question}>
              <button type="button" aria-expanded={openFaq === index} onClick={() => setOpenFaq(openFaq === index ? null : index)}>
                <span className="faq-index">0{index + 1}</span><span>{faq.question}</span><ChevronDown size={17} />
              </button>
              {openFaq === index && <p>{faq.answer}</p>}
            </div>
          ))}
        </div>
      </section>

      <section className="final-cta">
        <div className="final-cta-grid" aria-hidden="true" />
        <div className="final-cta-content">
          <div className="eyebrow"><span className="eyebrow-pip" /> YOUR NEXT TRACE IS ALREADY THERE</div>
          <h2>Find the slow path.<br /><span>Fix it before it finds you.</span></h2>
          <p>Start with one endpoint. Leave with a better picture of your whole request path.</p>
          <div className="hero-actions"><button type="button" className="button button-primary" onClick={() => openRequest("sandbox")}>Request sandbox access <ArrowRight size={15} /></button><button type="button" className="button button-dark-outline" onClick={() => openRequest("demo")}>Book a 20-min demo</button></div>
          <div className="final-assurance"><span><Check size={13} /> Free sandbox</span><span><Check size={13} /> No credit card</span><span><Check size={13} /> Your data stays yours</span></div>
        </div>
      </section>

      <footer className="site-footer">
        <div className="footer-main">
          <div className="footer-brand-block"><a className="brand footer-brand" href="#top"><span className="brand-symbol" aria-hidden="true"><i /><i /><i /></span><span>metric<span>flow</span></span></a><p>Make every millisecond<br />count.</p><span className="footer-status"><i /> All systems nominal</span></div>
          <div className="footer-col"><strong>PLATFORM</strong><a href="#platform">Overview</a><a href="#integrations">Integrations</a><a href="#roi">Cost calculator</a></div>
          <div className="footer-col"><strong>RESOURCES</strong><a href="#stories">Customer stories</a><a href="#faq">FAQs</a><button type="button" onClick={() => openRequest("sandbox")}>Request sandbox</button></div>
          <div className="footer-col"><strong>GET STARTED</strong><span>Start with one service.</span><button type="button" className="footer-link-cta" onClick={() => openRequest("demo")}>Book a demo <MoveUpRight size={13} /></button></div>
        </div>
        <div className="footer-bottom"><span>© 2026 METRICFLOW, INC. A DEMO BRAND.</span><span>BUILT FOR DEVELOPERS, BY DEVELOPERS.</span><div><a href="#faq">Privacy</a><a href="#faq">Terms</a><a href="mailto:hello@metricflow.example">Contact</a></div></div>
      </footer>

      {modalIntent && (
        <div className="modal-backdrop" onMouseDown={(event) => { if (event.target === event.currentTarget) setModalIntent(null); }}>
          <section className="request-modal" role="dialog" aria-modal="true" aria-labelledby="modal-title">
            <button type="button" className="modal-close" aria-label="Close request dialog" onClick={() => setModalIntent(null)}><X size={19} /></button>
            {formStatus === "success" ? (
              <div className="modal-success" role="status" aria-live="polite"><span className="success-check"><CheckCheck size={23} /></span><span className="modal-kicker">REQUEST RECEIVED</span><h2 id="modal-title">You&apos;re on the fast path.</h2><p>{formMessage}</p><button type="button" className="button button-primary" onClick={() => setModalIntent(null)}>Back to MetricFlow <ArrowRight size={15} /></button></div>
            ) : (
              <>
                <div className="modal-icon">{modalIntent === "demo" ? <Activity size={20} /> : <Terminal size={20} />}</div>
                <span className="modal-kicker">{modalIntent === "demo" ? "A BETTER LOOK AT YOUR REQUEST PATH" : "TAKE METRICFLOW FOR A SPIN"}</span>
                <h2 id="modal-title">{modalIntent === "demo" ? "Let’s talk latency." : "Get sandbox access."}</h2>
                <p className="modal-description">{modalIntent === "demo" ? "Tell us a little about your stack. We’ll tailor a 20-minute walkthrough to your team." : "Get a guided, sample-data sandbox to explore traces, cache behavior, and slow queries."}</p>
                <form className="demo-form" onSubmit={submitDemoRequest} noValidate>
                  <label htmlFor="request-name">Your name</label><input id="request-name" autoComplete="name" value={name} onChange={(event) => setName(event.target.value)} placeholder="Ada Lovelace" required />
                  <label htmlFor="request-email">Work email</label><input id="request-email" autoComplete="email" type="email" value={email} onChange={(event) => setEmail(event.target.value)} placeholder="ada@company.com" required />
                  <label htmlFor="request-company">Company or project</label><input id="request-company" autoComplete="organization" value={company} onChange={(event) => setCompany(event.target.value)} placeholder="Acme Inc." required />
                  {formStatus === "error" && <p className="form-error" role="alert">{formMessage}</p>}
                  <button type="submit" className="button button-primary modal-submit" disabled={formStatus === "loading"}>{formStatus === "loading" ? "Sending request…" : modalIntent === "demo" ? "Request my demo" : "Request sandbox"} <ArrowRight size={15} /></button>
                  <p className="modal-privacy"><ShieldCheck size={13} /> Demo only. No account is created and no data is stored.</p>
                </form>
              </>
            )}
          </section>
        </div>
      )}
      {copyStatus === "copied" && <div className="copy-toast" role="status" aria-live="polite"><CheckCheck size={15} /> Snippet copied to clipboard</div>}
      {copyStatus === "error" && <div className="copy-toast error" role="status" aria-live="polite"><CircleHelp size={15} /> Clipboard access unavailable</div>}
    </main>
  );
}
