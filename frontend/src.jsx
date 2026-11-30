import React, { useEffect, useMemo, useRef, useState } from 'react'
import { createRoot } from 'react-dom/client'
import { BrowserRouter, Link, NavLink, Outlet, Route, Routes, useLocation, useNavigate, useParams } from 'react-router-dom'
import { Activity, ArrowDownToLine, AudioWaveform, BookOpen, Boxes, ChartNoAxesCombined, ChevronRight, CircleCheck, Droplets, GitFork, History, Layers3, Network, Play, Plus, Shield, SlidersHorizontal, Waypoints, Zap } from 'lucide-react'
import '@xyflow/react/dist/style.css'
import './style.css'
import { api, jsonRequest, streamRun } from './api'
import { CASES, CONTROLS, DEFAULTS, YEARS, makeReport, project } from './model'

const GraphCanvas = React.lazy(() => import('./visuals'))
const StressChart = React.lazy(() => import('./stress-chart'))

const roles = ['Context', 'Risk', 'Simulation', 'Critic', 'Revision', 'Strategy']
const roleIcons = [Layers3, Shield, AudioWaveform, Waypoints, GitFork, CircleCheck]
const demoIcons = [Droplets, Boxes, Zap]
const categories = ['Economic', 'Social', 'Environmental', 'Operational']
const navigation = [
  ['/command', Activity, 'Command centre'], ['/new', Plus, 'New simulation'],
  ['/analysis', Network, 'Agent analysis'], ['/compare', ChartNoAxesCombined, 'Future comparison'],
  ['/history', History, 'Simulation history'], ['/about', BookOpen, 'Methodology'],
]
const modeName = mode => mode === 'live' ? 'Live AI' : 'Offline demo'

function useApi(path) {
  const [state, setState] = useState({ data: null, error: '' })
  const [attempt, retry] = useState(0)
  useEffect(() => {
    const controller = new AbortController()
    setState({ data: null, error: '' })
    api(path, { signal: controller.signal }).then(r => r.json()).then(data => setState({ data, error: '' }))
      .catch(error => { if (!controller.signal.aborted) setState({ data: null, error: error.message }) })
    return () => controller.abort()
  }, [path, attempt])
  return { ...state, retry: () => retry(value => value + 1) }
}

function Brand() {
  return <Link className="brand" to="/"><span><Shield size={22}/></span><div>AEGIS <b>2036</b><small>DECISION INTELLIGENCE</small></div></Link>
}

function Landing() {
  return <div className="landing"><header><Brand/><Link className="button quiet" to="/command">Command centre</Link></header>
    <main className="hero"><div className="hero-copy"><div className="eyebrow"><Activity size={16}/> BUILD 2036 · FRONTIER 01</div>
      <h1>Predict the consequences before they become <em>crises.</em></h1>
      <p>Stress-test a decision, see how its consequences spread, and examine which interventions could interrupt the chain.</p>
      <div className="row"><Link className="button primary" to="/new?demo=water&launch=1"><Play size={17}/> Launch Demo</Link><Link className="button quiet" to="/new"><Plus size={18}/> New simulation</Link></div>
    </div><div className="hero-visual" aria-hidden="true"><div className="orbit one"/><div className="orbit two"/><div className="orbit three"/><div className="hero-core"><Shield size={86} strokeWidth={1.2}/></div><span className="beacon b1"/><span className="beacon b2"/><span className="beacon b3"/><span className="beacon b4"/></div></main>
    <footer><span>AEGIS 2036</span><Link to="/about">System methodology</Link></footer>
  </div>
}

function Shell({ run }) {
  return <div className="shell"><aside className="sidebar"><Brand/><nav aria-label="Main navigation">{navigation.map(([to, Icon, text]) =>
    <NavLink key={to} to={to}><Icon size={17}/><span>{text}</span></NavLink>)}</nav><div className="sidebar-foot"><Shield size={17}/><span>Human decision support<br/><small>BUILD 2036 prototype</small></span></div></aside>
    <div className="workspace"><header className="top"><span><Activity size={16}/> Decision workspace</span><span className="pill">{run ? modeName(run.mode) : 'AEGIS 2036'}</span></header><main className="canvas"><Outlet/></main></div>
  </div>
}

function Heading({ section, title, children, action }) {
  return <div className="heading"><div><p className="eyebrow">{section}</p><h1>{title}</h1>{children && <p className="sub">{children}</p>}</div>{action}</div>
}

function Panel({ title, icon: Icon, children, aside, className = '' }) {
  return <section className={'panel ' + className}><div className="panel-head"><h2>{Icon && <Icon size={18}/>} {title}</h2>{aside}</div>{children}</section>
}

function Empty() {
  return <Panel title="No simulation selected" icon={Layers3}><p className="muted">Run a new scenario or open a saved simulation.</p><div className="row"><Link className="button primary" to="/new"><Plus size={16}/> New simulation</Link><Link className="button quiet" to="/history">Open history</Link></div></Panel>
}

function LoadError({ error, retry }) {
  return <div className="alert" role="alert">{error} {retry && <button type="button" className="button quiet" onClick={retry}>Retry</button>}</div>
}

function Command({ run, onApprove, controls }) {
  if (!run) return <><Heading section="Overview" title="Decision command centre" action={<Link className="button primary" to="/new"><Plus size={18}/> New simulation</Link>}>Explore how a decision could affect stakeholders, operations and future outcomes.</Heading><Empty/><DemoCards/></>
  const { Context: context, Risk: risk, Strategy: strategy } = run.outputs
  const critical = risk.risks.filter(r => r.likelihood * r.impact >= 16).length
  function download() {
    const url = URL.createObjectURL(new Blob([makeReport(run, controls)], { type: 'text/markdown;charset=utf-8' }))
    const anchor = document.createElement('a')
    anchor.href = url
    anchor.download = 'aegis-2036-' + run.id.slice(0, 8) + '.md'
    anchor.click()
    setTimeout(() => URL.revokeObjectURL(url), 1000)
  }
  return <>
    <Heading section="Decision command centre" title={run.title} action={<button className="button quiet" onClick={download}><ArrowDownToLine size={17}/> Download report</button>}>{run.scenario}</Heading>
    <div className="metrics">{[[Shield, 'High severity risks', critical], [Network, 'Causal links', risk.links.length], [ChartNoAxesCombined, 'Future scenarios', 9], [CircleCheck, 'Actions approved', run.approvals.filter(a => a === 'approved').length]].map(([Icon, label, value]) =>
      <div className="metric" key={label}><Icon size={19}/><strong>{value}</strong><span>{label}</span></div>)}</div>
    <div className="grid-main"><Graph risk={risk}/><Heatmap risks={risk.risks}/></div>
    <div className="grid-main"><Actions run={run} onApprove={onApprove}/><Panel title="Assumptions and uncertainty" icon={Layers3}>
      <h3>Objective</h3><p>{context.objective}</p><h3>Stakeholders</h3><Notes items={context.stakeholders}/><h3>Constraints</h3><Notes items={context.constraints}/><h3>Assumptions</h3><Notes items={context.assumptions}/><h3>Remaining uncertainty</h3><Notes items={strategy.uncertainties}/><h3>Alternative decisions</h3><Notes items={strategy.alternatives}/>
    </Panel></div>
  </>
}

function DemoCards() {
  const state = useApi('/demos')
  return <Panel title="Scenario library" icon={Layers3} aside={<span className="pill">Offline demo</span>}>
    {state.error ? <LoadError {...state}/> : state.data ? <div className="cards">{state.data.map((demo, i) => {
      const Icon = demoIcons[i]
      return <Link className="demo-card" key={demo.id} to={'/new?demo=' + demo.id}><Icon size={21}/><h3>{demo.title}</h3><p>{demo.scenario}</p><ChevronRight size={18}/></Link>
    })}</div> : <p role="status">Loading scenarios…</p>}
  </Panel>
}

function Graph({ risk }) {
  const [selected, setSelected] = useState(null)
  const [domino, setDomino] = useState(false)
  const { nodes, edges } = useMemo(() => {
    const labels = [...new Set(risk.links.flatMap(link => [link.source, link.target]))]
    const incoming = new Set(risk.links.map(link => link.target))
    const queue = labels.filter(label => !incoming.has(label))
    if (!queue.length) queue.push(labels[0])
    const depth = new Map(queue.map(label => [label, 0]))
    for (const source of queue) {
      for (const link of risk.links.filter(link => link.source === source && !depth.has(link.target))) {
        depth.set(link.target, depth.get(source) + 1)
        queue.push(link.target)
      }
    }
    const counts = new Map()
    const reachable = new Set([selected])
    if (domino && selected) {
      for (let iteration = 0; iteration < labels.length; iteration++) {
        risk.links.forEach(link => { if (reachable.has(link.source)) reachable.add(link.target) })
      }
    }
    return {
      nodes: labels.map(label => {
        const column = depth.get(label) ?? 0
        const row = counts.get(column) ?? 0
        counts.set(column, row + 1)
        const r = risk.risks.find(r => r.label === label)
        return { id: label, data: { label }, position: { x: column * 215, y: row * 92 }, sourcePosition: 'right', targetPosition: 'left',
          className: (r && r.likelihood * r.impact >= 16 ? 'critical ' : '') + (reachable.has(label) ? 'highlight' : domino && selected ? 'dim' : '') }
      }),
      edges: risk.links.map((link, i) => {
        const active = domino && reachable.has(link.source) && reachable.has(link.target)
        const color = active ? '#54e5ef' : '#596e95'
        return { id: String(i), source: link.source, target: link.target, animated: active,
          markerEnd: { type: 'arrowclosed', color }, style: { stroke: color, strokeWidth: active ? 2.5 : 1.5 } }
      }),
    }
  }, [risk, domino, selected])
  const focusRisk = risk.risks.find(r => r.label === selected)
  const out = risk.links.filter(link => link.source === selected)
  return <Panel title="Causal dependency graph" icon={Network} aside={<button className="button quiet compact" aria-pressed={domino} onClick={() => { if (!domino && !selected) setSelected(nodes[0].id); setDomino(!domino) }}>Domino effects</button>}>
    <div className="graph"><React.Suspense fallback={<p role="status">Loading graph…</p>}><GraphCanvas nodes={nodes} edges={edges} onSelect={setSelected}/></React.Suspense></div>
    <div className="graph-caption">{selected ? <><h3>{selected}</h3>{focusRisk && <p>{focusRisk.rationale}</p>}{out.length ? <Notes items={out.map(link => link.target + ' — ' + link.mechanism)}/> : <p>No downstream effects mapped.</p>}</> : <p>Select a node to inspect its effects. Red borders mark high severity risks.</p>}</div>
  </Panel>
}

function Heatmap({ risks }) {
  const [category, setCategory] = useState('All categories')
  const [focus, setFocus] = useState(null)
  const selected = risks.filter(r => category === 'All categories' || r.category === category)
  const matches = focus ? selected.filter(r => r.impact === focus[0] && r.likelihood === focus[1]) : selected
  return <Panel title="Risk severity heatmap" icon={Shield}>
    <label className="sr-only" htmlFor="category">Risk category</label><select id="category" value={category} onChange={e => { setCategory(e.target.value); setFocus(null) }}>{['All categories', ...categories].map(value => <option key={value}>{value}</option>)}</select>
    <div className="heat" aria-label="Risk matrix by impact and likelihood">
      {[5, 4, 3, 2, 1].map(impact => <React.Fragment key={impact}><span>{impact}</span>{[1, 2, 3, 4, 5].map(likelihood => {
        const count = selected.filter(r => r.impact === impact && r.likelihood === likelihood).length
        const severity = impact * likelihood
        const pressed = focus?.[0] === impact && focus?.[1] === likelihood
        return <button className={'cell s' + (severity >= 16 ? 3 : severity >= 8 ? 2 : 1)} key={likelihood} type="button" aria-pressed={pressed}
          aria-label={'Impact ' + impact + ', likelihood ' + likelihood + ', ' + count + ' risks'} onClick={() => setFocus(pressed ? null : [impact, likelihood])}>{count || '·'}</button>
      })}</React.Fragment>)}<span/>{[1, 2, 3, 4, 5].map(value => <span key={value}>{value}</span>)}
    </div><p className="muted small">Impact ↑ · Likelihood → · Ordinal ratings</p>
    {matches.length ? <ul className="risk-list">{matches.map(r => <li key={r.label}><span>{r.label}</span><b>{r.likelihood * r.impact}</b></li>)}</ul> : <p className="muted">No risks in this selection.</p>}
  </Panel>
}

function Notes({ items }) {
  return <ul className="notes">{items.map((item, i) => <li key={i}>{item}</li>)}</ul>
}

function Actions({ run, onApprove }) {
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  async function update(index, status) {
    setBusy(true)
    setError('')
    try {
      const response = await api('/simulations/' + run.id + '/actions/' + index, jsonRequest('PATCH', { status }))
      onApprove(await response.json())
    } catch (err) { setError(err.message) }
    finally { setBusy(false) }
  }
  return <Panel title="Preventive action plan" icon={CircleCheck}>{error && <LoadError error={error}/>}
    {run.outputs.Strategy.actions.map((action, index) => ({ action, index })).sort((a, b) => a.action.priority.localeCompare(b.action.priority)).map(({ action: a, index }) =>
      <article className="action" key={index}><div className="row"><span className={'priority ' + a.priority}>{a.priority}</span><h3>{a.title}</h3></div><p>{a.rationale}</p><p className="small muted">{a.owner} · {a.trigger}</p><div className="row">
        <label htmlFor={'approval-' + index}>Human review</label><select id={'approval-' + index} disabled={busy} value={run.approvals[index]} onChange={e => update(index, e.target.value)}>
          <option value="pending">Pending</option><option value="approved">Approved</option><option value="rejected">Rejected</option>
        </select></div></article>)}
  </Panel>
}

function NewRun({ onResult }) {
  const params = new URLSearchParams(useLocation().search)
  const demoId = params.get('demo')
  const [mode, setMode] = useState(demoId ? 'demo' : 'live')
  const [chosen, setChosen] = useState(demoId || 'water')
  const [scenario, setScenario] = useState('')
  const [running, setRunning] = useState(false)
  const [events, setEvents] = useState({})
  const [error, setError] = useState('')
  const controller = useRef(null)
  const demos = useApi('/demos')
  const health = useApi('/health')
  const navigate = useNavigate()
  useEffect(() => () => controller.current?.abort(), [])
  const autoLaunch = useRef(false)
  useEffect(() => {
    if (params.get('launch') === '1' && demos.data?.some(demo => demo.id === chosen) && !autoLaunch.current) {
      autoLaunch.current = true
      void submit()
    }
  }, [demos.data, chosen])
  async function submit(event) {
    event?.preventDefault()
    setRunning(true)
    setError('')
    setEvents({})
    const request = new AbortController()
    controller.current = request
    try {
      const result = await streamRun(mode === 'demo' ? { mode, demo_id: chosen } : { mode, scenario }, update =>
        setEvents(previous => ({ ...previous, [update.role]: update })), request.signal)
      onResult(result)
      navigate('/command')
    } catch (err) {
      setError(request.signal.aborted ? 'Simulation cancelled.' : err.message)
    } finally { setRunning(false) }
  }
  return <>
    <Heading section="Simulation setup" title="New simulation">Select a built-in scenario or describe the decision you want to stress-test.</Heading>
    <div className="grid-main"><Panel title="Decision brief" icon={Layers3}>
      <form onSubmit={submit}>
        <fieldset disabled={running}><legend>Analysis mode</legend><div className="segments">
          {['live', 'demo'].map(value => <button key={value} type="button" aria-pressed={mode === value} onClick={() => setMode(value)}>{modeName(value)}</button>)}
        </div>
        {mode === 'demo' ? <><label htmlFor="demo">Built-in scenario</label><select id="demo" value={chosen} onChange={e => setChosen(e.target.value)}>
          {demos.data?.map(demo => <option key={demo.id} value={demo.id}>{demo.title}</option>)}
        </select>{demos.error && <LoadError {...demos}/>}<p>{demos.data?.find(demo => demo.id === chosen)?.scenario}</p><p className="muted small">Runs use built-in illustrative assumptions and require no Gemini API key.</p></> :
          <><label htmlFor="scenario">Proposed decision or disruption</label><textarea id="scenario" required minLength={12} maxLength={4000} value={scenario} onChange={e => setScenario(e.target.value)} placeholder="A city plans to electrify half of its bus fleet. What happens if depot upgrades are delayed?"/>
            <p className="small muted">{scenario.length.toLocaleString()} / 4,000 · Scenario text is sent to Gemini.</p>
            {health.data?.live_available === false && <p className="alert">Live AI requires GEMINI_API_KEY on the server. Select Offline demo to explore the prototype.</p>}
            {health.error && <LoadError {...health}/>}</>}
        </fieldset>
        {error && <LoadError error={error}/>}
        <div className="row"><button className="button primary" disabled={running || (mode === 'live' ? health.data?.live_available === false : !demos.data?.some(d => d.id === chosen))}><Play size={17}/>{running ? 'Simulation running…' : 'Run simulation'}</button>
          {running && <button className="button quiet" type="button" onClick={() => controller.current.abort()}>Cancel</button>}</div>
      </form>
    </Panel><Panel title="Execution timeline" icon={Activity}><Timeline events={events} running={running} failed={Boolean(error)}/></Panel></div>
    {!running && <DemoCards/>}
  </>
}

function Timeline({ events, running, failed }) {
  return <ol className="timeline" aria-label="Agent execution stages">{roles.map((role, i) => {
    const event = events[role]
    const status = event?.status === 'running' && !running && failed ? 'Interrupted' : event?.status || 'Waiting'
    const Icon = roleIcons[i]
    const output = event?.output
    const summary = output && [output.objective, output.risks?.[0]?.label, output.futures?.[0]?.narrative, output.findings?.[0]?.challenge, output.changes?.[0], output.actions?.[0]?.title].filter(Boolean)[0]
    return <li key={role}><span className={'step ' + status}><Icon size={16}/></span><div><strong>{role === 'Revision' ? 'Simulation revision' : role + ' agent'}</strong><div className="status" role="status">{status}</div>{summary && <p>{summary}</p>}</div></li>
  })}</ol>
}

function Analysis({ run }) {
  return <><Heading section="Agent analysis" title="Agent review and debate">Inspect the reasoning behind the simulation and the changes requested by the critic.</Heading>{!run ? <Empty/> :
    <div className="grid-main"><Panel icon={GitFork} title="Critic findings and revisions">
      {run.outputs.Critic.findings.map((finding, i) => <article className="action" key={i}><span className="pill">{finding.stage} finding</span><h3>{finding.original}</h3><p>{finding.challenge}</p><p><b>Evidence needed</b> {finding.evidence_needed}</p><p><b>Requested change</b> {finding.revision_request}</p></article>)}
      <h3>What changed</h3><Notes items={run.outputs.Revision.changes}/>
      {run.outputs.Simulation.futures.map(before => {
        const after = run.outputs.Revision.futures.find(f => f.case === before.case && f.year === before.year)
        return <details key={before.case + before.year}><summary>{before.case} · Year {before.year}</summary><p><b>Original</b> {before.narrative}</p><p><b>Revised</b> {after.narrative}</p></details>
      })}
    </Panel><Panel icon={Activity} title="Completed stages"><Timeline events={Object.fromEntries(roles.map(role => [role, { status: 'complete', output: run.outputs[role] }]))}/></Panel></div>}
  </>
}

function Compare({ run, controls, setControls }) {
  const [year, setYear] = useState(5)
  const [scenarioCase, setCase] = useState('Expected')
  if (!run) return <><Heading section="Future comparison" title="Explore alternative futures"/><Empty/></>
  const series = project(run.outputs.Risk.risks, scenarioCase, controls)
  const row = series.find(point => point.year === year)
  return <><Heading section="Future comparison" title="Explore alternative futures">Change mitigation inputs to compare the illustrative stress index with and without intervention.</Heading>
    <div className="grid-main"><Panel title="Action versus no action" icon={ChartNoAxesCombined} aside={<span className="pill">Illustrative index</span>}>
      <div className="segments" aria-label="Chart scenario">{CASES.map(name => <button type="button" aria-pressed={name === scenarioCase} key={name} onClick={() => setCase(name)}>{name}</button>)}</div>
      <div className="chart"><React.Suspense fallback={<p role="status">Loading comparison…</p>}><StressChart series={series}/></React.Suspense></div><p className="small muted">Year {year} · {row['No action']} without action · {row['With action']} with action</p>
    </Panel><Panel title="Simulation controls" icon={SlidersHorizontal}>
      {CONTROLS.map(([key, label]) => <label className="control" key={key}><span>{label}<b>{controls[key]}%</b></span><input type="range" min="0" max="100" value={controls[key]} onChange={e => setControls({ ...controls, [key]: Number(e.target.value) })}/></label>)}
      <button className="button quiet" onClick={() => setControls(DEFAULTS)}>Reset controls</button><p className="muted small">Each input is a share of the assumed implementation capacity. The stress index is a deterministic comparison.</p>
    </Panel></div>
    <Panel title="Revised future scenarios" icon={Layers3} aside={<div className="segments">{YEARS.map(value => <button type="button" key={value} aria-pressed={year === value} onClick={() => setYear(value)}>{value}y</button>)}</div>}>
      <div className="cards">{CASES.map(name => <article className="future" key={name}><h3>{name} case</h3><p>{run.outputs.Revision.futures.find(f => f.case === name && f.year === year).narrative}</p></article>)}</div>
    </Panel></>
}

function RunHistory() {
  const state = useApi('/simulations')
  const [filter, setFilter] = useState('All modes')
  const rows = state.data?.filter(run => filter === 'All modes' || modeName(run.mode) === filter)
  return <><Heading section="Run archive" title="Simulation history">Reopen saved analyses and their review decisions.</Heading><Panel title="Saved simulations" icon={History}
    aside={<select aria-label="Filter by mode" value={filter} onChange={event => setFilter(event.target.value)}>{['All modes', 'Live AI', 'Offline demo'].map(mode => <option key={mode}>{mode}</option>)}</select>}>
    {state.error ? <LoadError {...state}/> : !rows ? <p role="status">Loading history…</p> : rows.length ? <div className="history">{rows.map(run =>
      <Link key={run.id} to={'/history/' + run.id}><div><h3>{run.title}</h3><time dateTime={run.created}>{new Date(run.created).toLocaleString()}</time></div><span className="pill">{modeName(run.mode)}</span><ChevronRight size={18}/></Link>)}</div> : <p className="muted">No simulations match this view.</p>}
  </Panel></>
}

function Reopen({ onResult }) {
  const { id } = useParams()
  const state = useApi('/simulations/' + encodeURIComponent(id))
  const navigate = useNavigate()
  useEffect(() => {
    if (state.data?.id === id) { onResult(state.data); navigate('/command', { replace: true }) }
  }, [id, state.data, onResult, navigate])
  return state.error ? <><LoadError {...state}/><Link className="button quiet" to="/history">Return to history</Link></> : <p role="status">Opening simulation…</p>
}

function About() {
  return <><Heading section="System methodology" title="How AEGIS works">AEGIS 2036 is an exploratory decision-support prototype for BUILD 2036’s Applied AI &amp; Agentic Intelligence track.</Heading>
    <div className="grid-main"><Panel icon={Network} title="Agent workflow"><p>The Context and Risk agents establish the decision and causal network. The Simulation agent drafts nine futures. The Critic challenges specific claims and requests evidence. A single Simulation revision incorporates the critique before Strategy proposes interventions for human review.</p><h3>Operating modes</h3><p>Live AI makes six separate Gemini calls with schema validation at each stage. Offline demo uses built-in illustrative scenarios. Run history records the selected mode.</p></Panel>
    <Panel icon={ChartNoAxesCombined} title="Deterministic stress index"><p>The baseline is four times the mean of ordinal likelihood × impact. Case multipliers are 0.70, 1.00 and 1.35. Each year beyond year one adds 2.5% of case-adjusted baseline.</p><p>The action calculation reduces raw stress by up to 75% in proportion to the product of the three controls. Both displayed indices are capped at 100 and rounded.</p><p>The model supports comparison of assumptions. Review real evidence before committing resources.</p></Panel></div></>
}

function NewRunRoute({ onResult }) {
  const { search } = useLocation()
  return <NewRun key={search} onResult={onResult}/>
}

function App() {
  const [run, setRun] = useState(null)
  const [controls, setControls] = useState(DEFAULTS)
  const accept = React.useCallback(result => { setRun(result); setControls(DEFAULTS) }, [])
  return <BrowserRouter><Routes><Route path="/" element={<Landing/>}/><Route element={<Shell run={run}/>}>
    <Route path="/command" element={<Command key={run?.id} run={run} controls={controls} onApprove={setRun}/>}/>
    <Route path="/new" element={<NewRunRoute onResult={accept}/>}/>
    <Route path="/analysis" element={<Analysis run={run}/>}/>
    <Route path="/compare" element={<Compare run={run} controls={controls} setControls={setControls}/>}/>
    <Route path="/history" element={<RunHistory/>}/><Route path="/history/:id" element={<Reopen onResult={accept}/>}/>
    <Route path="/about" element={<About/>}/><Route path="*" element={<><Heading section="AEGIS 2036" title="Page not found"/><Link className="button quiet" to="/command">Command centre</Link></>}/>
  </Route></Routes></BrowserRouter>
}

createRoot(document.getElementById('root')).render(<App/>)
