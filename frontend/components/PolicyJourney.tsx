"use client";

import { useEffect, useMemo, useState } from "react";

type LedgerEntry = {
  event: string;
  programId: number;
  proofId: string;
  amountNTD: number;
  ts: string;
  txHash?: string;
  toWallet?: string;
};
type Ledger = { generatedAt?: string; programs?: Record<string, string>; entries?: LedgerEntry[] };
type FeedItem = {
  id: string; proofId: string; stationId?: string; type?: string;
  timestamp?: number; summary?: string; actor?: string;
  uri?: string; postUri?: string; url?: string; cid?: string;
};

const steps = [
  { title: "Sense", label: "01 · DATA", note: "Read a verified environmental signal", color: "#facc15" },
  { title: "Verify", label: "02 · EVIDENCE", note: "Check origin, proof and attestations", color: "#38bdf8" },
  { title: "Decide", label: "03 · POLICY", note: "Apply the programme's published rules", color: "#8b5cf6" },
  { title: "Act", label: "04 · FUNDING", note: "Inspect authorisation and disbursement", color: "#34d399" },
  { title: "Review", label: "05 · PUBLIC RECORD", note: "Audit the chain, including Bluesky pins", color: "#fb923c" }
];

function short(value?: string) {
  return value ? value.slice(0, 10) + "…" + value.slice(-6) : "Not available";
}
function date(value?: string) {
  return value ? new Date(value).toLocaleString("en", { dateStyle: "medium", timeStyle: "short" }) : "Not recorded";
}
function money(n?: number) {
  return typeof n === "number" ? new Intl.NumberFormat("en-US", { style: "currency", currency: "TWD", maximumFractionDigits: 0 }).format(n) : "Not recorded";
}
function blueskyLink(item: FeedItem) {
  if (item.url?.startsWith("https://bsky.app/")) return item.url;
  const uri = item.postUri || item.uri || "";
  // A verifiable at:// URI is surfaced even when the mirror does not include a public web URL.
  const match = /^at:\/\/([^/]+)\/app\.bsky\.feed\.post\/([^/]+)$/.exec(uri);
  return match ? "https://bsky.app/profile/" + encodeURIComponent(match[1]) + "/post/" + encodeURIComponent(match[2]) : undefined;
}

export function PolicyJourney({ ledger }: { ledger: Ledger | null }) {
  const [step, setStep] = useState(0);
  const [program, setProgram] = useState("");
  const [selection, setSelection] = useState("");
  const [feed, setFeed] = useState<FeedItem[]>([]);
  const [feedStatus, setFeedStatus] = useState<"loading" | "ready" | "unconfigured" | "error">("loading");
  const [showAll, setShowAll] = useState(false);
  const [autoMode, setAutoMode] = useState(false);
  const entries = ledger?.entries || [];
  const programs = ledger?.programs || {};
  const ids = [...new Set(entries.map((entry) => String(entry.programId)))];
  const selectedProgram = program || ids[0] || "";
  const scoped = entries.filter(e => String(e.programId) === selectedProgram);
  const proofs = [...new Set(scoped.map(e => e.proofId))];
  const selectedProof = selection || proofs[0] || "";
  const related = scoped.filter(e => e.proofId === selectedProof);
  const eligibility = related.find(e => e.event === "EligibilityIssued");
  const payout = related.find(e => e.event === "PayoutExecuted");
  const feedEndpoint = process.env.NEXT_PUBLIC_FIREHOSE_VIEW_URL;

  useEffect(() => {
    if (!feedEndpoint) { setFeedStatus("unconfigured"); return; }
    let live = true;
    async function load() {
      try {
        const response = await fetch(feedEndpoint as string);
        if (!response.ok) throw new Error("Feed unavailable");
        const result = await response.json();
        if (live) { setFeed(Array.isArray(result) ? result : []); setFeedStatus("ready"); }
      } catch { if (live) setFeedStatus("error"); }
    }
    load();
    const timer = setInterval(load, 45000);
    return () => { live = false; clearInterval(timer); };
  }, [feedEndpoint]);

  const linkedPins = useMemo(() => feed.filter(item => item.proofId === selectedProof), [feed, selectedProof]);
  const displayedFeed = showAll ? feed : linkedPins;
  const progress = Math.round(((step + 1) / steps.length) * 100);

  return (
    <div className="journey">
      <div className="journey-topline">
        <span>TAIPEI · AIR POLLUTION CONTROL FUND</span>
        <span>PHASE 1 + 2 / VERIFIABLE POLICY</span>
      </div>
      <section className="journey-hero">
        <div>
          <p className="journey-kicker">CITYOS / POLICY METABOLISM</p>
          <h1>From public evidence<br /><em>to public action.</em></h1>
          <p className="journey-intro">Follow one environmental dataset all the way from verification to a policy decision, a funding record and its public audit trail. Every transition has something you can inspect.</p>
          <div className="journey-hero-actions">
            <button className="journey-primary" onClick={() => { setStep(0); document.getElementById("journey-workspace")?.scrollIntoView({ behavior: "smooth" }); }}>Explore the policy flow <span>↗</span></button>
            <a className="journey-secondary" href="https://github.com/rithikha/policyloop/blob/main/docs/phase2_aqi_fund_spec.md" target="_blank" rel="noreferrer">Read the policy specification ↗</a>
          </div>
        </div>
        <div className="journey-orbit" aria-hidden="true">
          <div className="journey-orbit-a" /><div className="journey-orbit-b" /><div className="journey-orbit-c" />
          <span className="journey-orbit-label a">DATA</span><span className="journey-orbit-label b">RULES</span><span className="journey-orbit-label c">ACTION</span>
          <div className="journey-orbit-core">CITY<br /><strong>OS</strong></div>
        </div>
      </section>

      <div className="journey-statstrip">
        <div><span>POLICY PROGRAMMES</span><strong>{ids.length || "—"}</strong><small>In exported ledger</small></div>
        <div><span>VERIFIABLE PROOFS</span><strong>{new Set(entries.map(e => e.proofId)).size || "—"}</strong><small>Unique evidence references</small></div>
        <div><span>FUNDING EVENTS</span><strong>{entries.filter(e => e.event === "PayoutExecuted").length || "—"}</strong><small>Recorded in demo ledger</small></div>
        <div><span>PUBLIC MIRROR</span><strong>{feedStatus === "ready" ? feed.length : "—"}</strong><small>{feedStatus === "ready" ? "Mirrored ATProto events" : feedStatus === "unconfigured" ? "Endpoint not configured" : "Checking feed"}</small></div>
      </div>

      <section id="journey-workspace" className="journey-workspace">
        <div className="journey-workspace-head">
          <div><p className="journey-kicker">INTERACTIVE WALKTHROUGH</p><h2>Trace a policy decision</h2><p>Pick a programme and evidence record, then travel through each stage.</p></div>
          <span className="journey-demo-label">REPOSITORY DEMO DATA · NOT LIVE CITY SPENDING</span>
        </div>
        <div className="journey-selectrow">
          <label>PROGRAMME
            <select value={selectedProgram} onChange={e => { setProgram(e.target.value); setSelection(""); setStep(0); }}>
              {ids.map(id => <option value={id} key={id}>{programs[id] || ("Programme " + id)}</option>)}
            </select>
          </label>
          <label>EVIDENCE PROOF
            <select value={selectedProof} onChange={e => { setSelection(e.target.value); setStep(0); }}>
              {proofs.map(id => <option value={id} key={id}>{short(id)}</option>)}
            </select>
          </label>
          <div className="journey-updated">LEDGER EXPORTED<strong>{date(ledger?.generatedAt)}</strong></div>
        </div>
        <div className="journey-progress-top"><span>YOUR POSITION IN THE FLOW</span><strong>{String(step + 1).padStart(2, "0")} / 05</strong></div>
        <div className="journey-progress-track"><div style={{ width: progress + "%" }} /></div>
        <div className="journey-stepnav">
          {steps.map((item, index) => <button key={item.title} className={step === index ? "is-active" : ""} onClick={() => setStep(index)} style={{ "--stage-color": item.color } as React.CSSProperties}><span>{item.label}</span><strong>{item.title}</strong><small>{item.note}</small></button>)}
        </div>
        <div className="journey-panel">
          <div className="journey-stage-label" style={{ color: steps[step].color }}>{steps[step].label} / {steps[step].title.toUpperCase()}</div>
          {step === 0 && <><h3>Start with the environmental signal.</h3><p>The programme's source evidence is a MOENV dataset. The repository stores the evidence reference that downstream funding decisions can cite.</p><div className="journey-detailgrid"><div><small>SELECTED PROGRAMME</small><strong>{programs[selectedProgram] || "No programme loaded"}</strong></div><div><small>SOURCE</small><strong>MOENV / Taipei air-quality data</strong></div><div><small>PROOF REFERENCE</small><code>{selectedProof || "No exported proof"}</code></div><div><small>RECORDED EVENTS</small><strong>{related.length} linked events</strong></div></div><p className="journey-hint">To ingest a new dataset, use the publisher workspace below. This walkthrough displays existing exported records.</p></>}
          {step === 1 && <><h3>Check the provenance before the policy runs.</h3><p>Evidence can be audited by its stable proof ID. The verifier checks the registered dataset, signature and attestation state, rather than trusting a dashboard label.</p><div className="journey-detailgrid"><div><small>PROOF ID</small><code>{selectedProof || "Not available"}</code></div><div><small>PROOF VIEW</small>{selectedProof ? <a href={"/proof/" + encodeURIComponent(selectedProof)}>Open full proof ↗</a> : <strong>Not available</strong>}</div></div><p className="journey-hint">A ledger reference is not itself proof of successful attestation. Open the registry-backed proof view to verify its actual state.</p></>}
          {step === 2 && <><h3>Turn evidence into a rule-based decision.</h3><p>The programme module evaluates eligibility against its configured criteria. The audit trail identifies the evidence used by the rule.</p><div className="journey-detailgrid"><div><small>PROGRAMME</small><strong>{programs[selectedProgram] || "—"}</strong></div><div><small>ELIGIBILITY EVENT</small><strong>{eligibility ? "Recorded in ledger" : "Not recorded"}</strong></div><div><small>RULE OUTPUT</small><strong>{eligibility ? money(eligibility.amountNTD) : "No decision exported"}</strong></div><div><small>DECISION TIMESTAMP</small><strong>{date(eligibility?.ts)}</strong></div></div><p className="journey-hint">Eligibility is distinct from transfer. Inspect the rule module and chain transaction before treating this record as an authoritative decision.</p></>}
          {step === 3 && <><h3>See what the rule authorises.</h3><p>Funding events connect the decision to a transaction and recipient. Here the exported demo ledger is the source of the displayed amount.</p><div className="journey-amount">{money(payout?.amountNTD)}<small>{payout ? "PAYOUT EVENT IN EXPORTED LEDGER" : "NO PAYOUT EVENT FOUND"}</small></div><div className="journey-detailgrid"><div><small>RECIPIENT</small><code>{payout?.toWallet || "Not recorded"}</code></div><div><small>TRANSACTION</small><code>{payout?.txHash || "Not recorded"}</code></div><div><small>EVENT TIME</small><strong>{date(payout?.ts)}</strong></div><div><small>RECORD TYPE</small><strong>{payout?.event || "—"}</strong></div></div><p className="journey-hint">This is historical repository data, not confirmation of a live municipal transfer.</p></>}
          {step === 4 && <><h3>Make the decision independently inspectable.</h3><p>The public mirror publishes provenance events to ATProto / Bluesky. Where a post URI exists, follow the pin to its source; otherwise its proof ID still connects the event to the on-chain record.</p><div className="journey-detailgrid"><div><small>RELATED MIRROR EVENTS</small><strong>{linkedPins.length}</strong></div><div><small>MIRROR STATUS</small><strong>{feedStatus === "ready" ? "Feed connected" : feedStatus === "unconfigured" ? "Endpoint not configured" : feedStatus === "error" ? "Feed unavailable" : "Loading"}</strong></div></div><button className="journey-textbutton" onClick={() => setShowAll(value => !value)}>{showAll ? "Show only this proof" : "Show all public mirror events"} ↗</button></>}
          <div className="journey-pager"><button disabled={step === 0} onClick={() => setStep(s => Math.max(0, s - 1))}>← Previous stage</button><span>{steps[step].note}</span><button onClick={() => { if (step === 4) setStep(0); else setStep(s => s + 1); }}>{step === 4 ? "Start again ↺" : "Next stage →"}</button></div>
        </div>
      </section>
      <section className="journey-feed">
        <div className="journey-feed-heading"><div><p className="journey-kicker">PUBLIC EVIDENCE TRAIL</p><h2>Bluesky / ATProto pins</h2><p>Mirrored publication, attestation and revocation events, connected back to proof IDs.</p></div><button className="journey-textbutton" onClick={() => setShowAll(value => !value)}>{showAll ? "Selected proof only" : "View all pins"} ↗</button></div>
        {feedStatus !== "ready" ? <div className="journey-empty">{feedStatus === "unconfigured" ? "Set NEXT_PUBLIC_FIREHOSE_VIEW_URL to display mirrored events. No pins are invented or substituted." : feedStatus === "error" ? "The public mirror could not be reached. Check the firehose-view service." : "Loading public mirror…"}</div> : displayedFeed.length === 0 ? <div className="journey-empty">{showAll ? "No mirrored events found." : "No Bluesky / ATProto events match this proof. Select “View all pins” to inspect the complete mirror."}</div> :
        <div className="journey-pin-grid">{displayedFeed.map(item => <article className="journey-pin" key={item.id}><span className="journey-pin-type">{(item.type || "event").toUpperCase()}</span><h3>{item.summary || "Published verification event"}</h3><small>PROOF</small><code>{short(item.proofId)}</code><div className="journey-pin-meta">{item.actor || "Unknown publisher"} · {item.timestamp ? date(new Date(item.timestamp > 1e12 ? item.timestamp : item.timestamp * 1000).toISOString()) : "No date"}</div><div className="journey-pin-links">{item.proofId ? <a href={"/proof/" + encodeURIComponent(item.proofId)}>Verify proof ↗</a> : null}{blueskyLink(item) ? <a href={blueskyLink(item)} target="_blank" rel="noreferrer">Open Bluesky post ↗</a> : <span>No public post URL in feed</span>}</div></article>)}</div>}
      </section>
      <div className="journey-footer"><span>CITYOS / TAIPEI AIR QUALITY</span><span>Evidence → Rules → Decisions → Money → Accountability</span><a href="https://github.com/rithikha/policyloop" target="_blank" rel="noreferrer">SOURCE CODE ↗</a></div>
    </div>
  );
}
