import { useEffect, useRef, useState } from 'react'
import axios from 'axios'
import { HeartHandshake, Users, Wallet, Calculator, Download, Printer, Sparkles, RefreshCw, ShieldCheck, ArrowUpRight } from 'lucide-react'
import { ResponsiveContainer, BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip } from 'recharts'

const API = import.meta.env.VITE_API_URL || 'http://127.0.0.1:8000'
const money = n => Number(n ?? 0).toLocaleString('en-US', {style:'currency',currency:'USD'})
const pct = n => n == null ? 'Unavailable' : `${Number(n).toFixed(2)}%`
const panel = 'rounded-2xl border border-[#E8E1D5] bg-white p-6'
const control = 'w-full rounded-xl border border-[#E0D5C2] bg-[#FAF8F3] px-4 py-3 text-sm'
const button = 'inline-flex items-center justify-center gap-2 rounded-xl bg-[#292724] px-5 py-3 text-sm text-white hover:bg-[#48433B] disabled:opacity-40'
const outline = 'inline-flex items-center gap-2 rounded-xl border border-[#BBA989] px-4 py-3 text-sm hover:bg-[#F4F0E8] disabled:opacity-40'
const errMsg = e => typeof e.response?.data?.detail === 'string' ? e.response.data.detail : 'Request failed. Check the backend and try again.'

function downloadCSV(filename, rows) {
  const escape = value => {
    let s = String(value ?? '')
    if (typeof value === 'string' && /^(?:[\s\u0000-\u001f]*[=+\-@]|[\t\r\n])/.test(s)) s = "'" + s
    return `"${s.replace(/"/g,'""')}"`
  }
  const blob = new Blob(['\uFEFF', rows.map(row => row.map(escape).join(',')).join('\r\n')], {type:'text/csv;charset=utf-8;'})
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a'); a.href = url; a.download = filename
  document.body.appendChild(a); a.click(); a.remove()
  setTimeout(() => URL.revokeObjectURL(url), 1000)
}

function Metric({label,value,icon:Icon}) {
  return <div className={`${panel} metric-card`}><div className="flex justify-between gap-2 text-sm text-[#766E62]">{label}<Icon size={21} className="text-[#8C754D]"/></div><p className="mt-4 break-words text-3xl font-semibold">{value}</p></div>
}

export default function DiscoveryRetention({data,file,mapping,safeClean}) {
  const [risk,setRisk] = useState('High')
  const [contract,setContract] = useState('All')
  const [limit,setLimit] = useState(50)
  const [campaign,setCampaign] = useState(null)
  const [busy,setBusy] = useState(false)
  const [error,setError] = useState('')
  const [selected,setSelected] = useState(null)
  const [plan,setPlan] = useState(null)
  const [planBusy,setPlanBusy] = useState(false)
  const [planError,setPlanError] = useState('')
  const [cost,setCost] = useState(5)
  const [effectiveness,setEffectiveness] = useState(25)
  const [months,setMonths] = useState(6)
  const [page,setPage] = useState(1)
  const campaignReq = useRef(null), planReq = useRef(null), planAnchor = useRef(null)
  useEffect(() => () => {campaignReq.current?.abort(); planReq.current?.abort()}, [])
  const params = {mapping:JSON.stringify(mapping),safe_clean:safeClean,confirmed:true}
  const request = (path, extra, signal) => axios.post(`${API}/api/discovery/${path}`,file,{params:{...params,...extra},headers:{'Content-Type':'text/csv'},signal,timeout:120000})

  function invalidate() {
    campaignReq.current?.abort(); planReq.current?.abort()
    setCampaign(null); setBusy(false); setError(''); setSelected(null); setPlan(null); setPlanBusy(false); setPlanError(''); setPage(1)
  }
  async function build() {
    invalidate()
    const controller = new AbortController(); campaignReq.current = controller
    setBusy(true)
    try {
      const response = await request('campaign',{risk,contract,limit},controller.signal)
      if (!controller.signal.aborted) setCampaign(response.data)
    } catch(e) {if (!controller.signal.aborted) setError(errMsg(e))}
    finally {if (!controller.signal.aborted) setBusy(false)}
  }
  async function explain(customer) {
    planReq.current?.abort()
    const controller = new AbortController(); planReq.current = controller
    setSelected(customer); setPlan(null); setPlanError(''); setPlanBusy(true)
    planAnchor.current?.scrollIntoView({behavior:'smooth',block:'start'})
    try {
      const response = await request(`strategy/${customer.row_index}`,{},controller.signal)
      if (!controller.signal.aborted) setPlan(response.data)
    } catch(e) {if (!controller.signal.aborted) setPlanError(errMsg(e))}
    finally {if (!controller.signal.aborted) setPlanBusy(false)}
  }
  const count = campaign?.selected_customers ?? 0
  const exposure = campaign?.weighted_exposure ?? 0
  const budget = count * cost
  const monthly = exposure * effectiveness / 100
  const gross = monthly * months
  const net = gross - budget
  const roi = budget > 0 ? net / budget * 100 : null
  const assumptions = 'Illustrative scenario only: assumes a one-time campaign cost and constant monthly exposure reduction. No validated churn horizon, treatment effect, profit margin or realized ROI.'
  const summaryRows = campaign ? [
    ['Dataset',file.name],['Model',campaign.model],['Risk filter',risk],['Contract filter',contract],['Audience limit',limit],
    ['Matching potential customers',campaign.matching_customers],['Selected customers',count],['Known churned records excluded',campaign.excluded_churned],
    ['Valid historical labels',campaign.labels_available?'Yes':'No'],['Average churn score',pct(campaign.average_churn_score)],
    ['Weighted monthly exposure (USD)',money(exposure)],['Cost per customer (USD)',money(cost)],['Assumed relative risk reduction',`${effectiveness}%`],
    ['Duration (months)',months],['Campaign budget',money(budget)],['Monthly exposure reduction',money(monthly)],
    ['Illustrative gross benefit',money(gross)],['Illustrative net benefit',money(net)],['Illustrative ROI',roi===null?'Undefined':pct(roi)],
    ['Methodology',campaign.notice],['Scenario assumptions',assumptions]
  ] : []
  function exportActions() {
    if (!count) return
    downloadCSV('RetainIQ_Custom_Retention_Actions.csv',[
      ['Customer ID','Record number','Risk','Churn score (%)','Weighted exposure (USD)','Priority','Category','Action','Description','Channel','Evidence'],
      ...campaign.customers.flatMap(c=>c.recommendations.map(a=>[c.customer_id,c.row_index+1,c.risk_level,c.churn_probability,c.weighted_exposure,c.priority,a.category,a.title,a.description,a.channel,'Profile rule; human review required']))
    ])
  }
  function exportPlan() {
    if (!plan) return
    downloadCSV('RetainIQ_Individual_SHAP_Action_Plan.csv',[
      ['Customer ID','Record number','Action','Description','Channel','Related feature','SHAP contribution (pp)','Evidence'],
      ...plan.recommendations.map(a=>[plan.customer.customer_id,plan.customer.row_index+1,a.title,a.description,a.channel,a.feature,a.shap_contribution,a.shap_supported?'Positive model contribution; not causal':'Profile rule'])
    ])
  }
  function printReport() {
    if (!campaign) return
    const w = window.open('','_blank','width=900,height=750')
    if (!w) {setError('Allow pop-ups to open the printable report.'); return}
    w.opener = null
    const d = w.document
    d.title = 'RetainIQ AI — Custom Campaign Report'
    const style = d.createElement('style'); style.textContent = 'body{font:14px Arial,sans-serif;color:#292724;margin:32px} h1,h2{font-family:Georgia,serif} h1{color:#8C754D} table{border-collapse:collapse;width:100%;margin-bottom:24px} td,th{border:1px solid #E8E1D5;padding:9px;text-align:left;overflow-wrap:anywhere} th{background:#EDE7D9} tr{break-inside:avoid} button{padding:10px 16px}@media print{button{display:none}body{margin:0}thead{display:table-header-group}}'; d.head.appendChild(style)
    const add = (tag,value,parent=d.body) => {const el=d.createElement(tag);el.textContent=String(value);parent.appendChild(el);return el}
    add('h1','RetainIQ AI | Custom Campaign Report');add('p',`Generated: ${new Date().toLocaleString()}`)
    const print = add('button','Print / Save as PDF');print.onclick=()=>w.print()
    const table = d.createElement('table'); d.body.appendChild(table)
    summaryRows.forEach(([k,v])=>{const tr=table.insertRow();add('th',k,tr);add('td',v,tr)})
    add('h2','Primary action distribution')
    campaign.strategies.forEach(s=>add('p',`${s.name}: ${s.customers} customers`))
    add('h2','Prioritized customer action plans (top 20)')
    const t=d.createElement('table');d.body.appendChild(t)
    const head=t.createTHead().insertRow();['Customer','Risk','Exposure','Primary action'].forEach(x=>add('th',x,head))
    const body=t.createTBody();campaign.customers.slice(0,20).forEach(c=>{const tr=body.insertRow();[c.customer_id,c.risk_level,money(c.weighted_exposure),c.primary_action].forEach(x=>add('td',x,tr))})
    add('p','Use the action plan CSV for all selected customers and all suggested actions.')
    w.focus()
  }
  const pageCount=Math.max(1,Math.ceil(count/12))
  const visible=campaign?.customers.slice((page-1)*12,page*12) || []
  return <section className="space-y-8" aria-label="Custom retention intelligence">
    <div className="rounded-[28px] bg-[#EDE7D9] border border-[#E0D5C2] p-8 md:p-12">
      <div className="flex flex-wrap justify-between items-center gap-5"><div><p className="text-xs uppercase tracking-[.2em] text-[#8C754D] font-semibold">07.5 / Custom retention intelligence</p><h2 className="heading-serif mt-4 text-4xl md:text-5xl">From data to meaningful action.</h2><p className="mt-4 max-w-2xl text-sm text-[#766E62]">Build customer-specific action plans and explore campaign economics using your uploaded dataset.</p></div><div className="rounded-2xl bg-[#292724] p-5 text-[#D6C3A0]"><HeartHandshake size={42} strokeWidth={1.4}/></div></div>
    </div>
    <div className={panel}>
      <h3 className="heading-serif text-2xl">Build your retention campaign</h3>
      <p className="mt-2 text-sm text-[#766E62]">Known historically churned records are excluded. Customers without verified current status are potential audience members only.</p>
      <div className="mt-6 grid gap-4 md:grid-cols-3">
        <label className="text-xs font-medium text-[#766E62]">Risk level<select className={`${control} mt-2`} value={risk} onChange={e=>{invalidate();setRisk(e.target.value)}}>{['High','Moderate','Low','All'].map(v=><option key={v}>{v}</option>)}</select></label>
        <label className="text-xs font-medium text-[#766E62]">Contract<select className={`${control} mt-2`} value={contract} onChange={e=>{invalidate();setContract(e.target.value)}}><option>All</option>{data.contract_analysis.map(g=><option key={g.name}>{g.name}</option>)}</select></label>
        <label className="text-xs font-medium text-[#766E62]">Audience size<select className={`${control} mt-2`} value={limit} onChange={e=>{invalidate();setLimit(Number(e.target.value))}}>{[10,25,50,100,250,500].map(v=><option key={v} value={v}>Top {v}</option>)}</select></label>
      </div>
      <div className="mt-6 flex flex-wrap gap-3"><button className={button} disabled={busy} onClick={build}>{busy?<RefreshCw size={17} className="animate-spin"/>:<HeartHandshake size={17}/>} {busy?'Building campaign…':'Build Campaign'}</button><button className={outline} onClick={()=>{invalidate();setRisk('High');setContract('All');setLimit(50)}}>Reset campaign</button></div>
      {error&&<p role="alert" className="mt-4 rounded-xl bg-red-50 p-4 text-sm text-red-700">{error}</p>}
    </div>
    {campaign&&<>
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4"><Metric label="Selected customers" value={count} icon={Users}/><Metric label="Weighted exposure" value={money(exposure)} icon={Wallet}/><Metric label="Campaign budget" value={money(budget)} icon={Calculator}/><Metric label="Average churn score" value={pct(campaign.average_churn_score)} icon={HeartHandshake}/></div>
      <p className="text-sm text-[#766E62]">{campaign.matching_customers} matching potential customers · {campaign.excluded_churned} known churned records excluded across the dataset. {!campaign.labels_available&&'No valid historical labels; confirm current customer status before contact.'}</p>
      <div className={panel}><h3 className="heading-serif text-2xl">Recommended strategy distribution</h3><p className="mt-2 text-sm text-[#766E62]">Primary profile-based action per selected customer.</p>{count?<div className="mt-5 h-[280px]"><ResponsiveContainer width="100%" height="100%"><BarChart data={campaign.strategies} layout="vertical"><CartesianGrid stroke="#EDE7D9" strokeDasharray="3 3" horizontal={false}/><XAxis type="number" allowDecimals={false}/><YAxis type="category" dataKey="name" width={105}/><Tooltip/><Bar dataKey="customers" name="Customers" fill="#A38B60" radius={[0,6,6,0]} maxBarSize={38}/></BarChart></ResponsiveContainer></div>:<p className="py-10 text-center text-[#766E62] text-sm">No matching customers. Try another risk level or contract.</p>}</div>
      <div className="rounded-[28px] bg-[#292724] p-8 text-[#FAF8F3]"><p className="text-xs uppercase tracking-widest text-[#D6C3A0]">Campaign economics</p><h3 className="heading-serif mt-4 text-3xl">Plan your retention investment.</h3><div className="mt-8 grid gap-8 lg:grid-cols-2"><div className="space-y-6">{[{label:'Cost per customer (USD)',value:cost,set:setCost,min:0,max:100,step:1,display:money(cost)},{label:'Assumed relative risk reduction',value:effectiveness,set:setEffectiveness,min:0,max:100,step:5,display:`${effectiveness}%`},{label:'Illustrative duration',value:months,set:setMonths,min:1,max:12,step:1,display:`${months} months`}].map(s=><label key={s.label} className="block"><span className="mb-3 flex justify-between gap-3 text-sm">{s.label}<strong className="text-[#D6C3A0]">{s.display}</strong></span><input className="w-full accent-[#D6C3A0]" type="range" min={s.min} max={s.max} step={s.step} value={s.value} onChange={e=>s.set(Number(e.target.value))}/></label>)}<button className="rounded-lg border border-white/20 px-4 py-2 text-xs" onClick={()=>{setCost(5);setEffectiveness(25);setMonths(6)}}>Reset scenario</button></div><div className="rounded-2xl border border-white/10 bg-white/5 p-6"><p className="text-xs text-[#D6C3A0]">Illustrative net benefit</p><p className="mt-3 text-4xl font-semibold text-[#D6C3A0]">{money(net)}</p>{[['Campaign budget',money(budget)],['Monthly exposure reduction',money(monthly)],['Illustrative gross benefit',money(gross)],['Illustrative ROI',roi===null?'Undefined':pct(roi)]].map(([k,v])=><div key={k} className="mt-5 flex justify-between gap-3 border-b border-white/10 pb-3 text-sm"><span className="text-[#C5BDB0]">{k}</span><strong>{v}</strong></div>)}</div></div><p className="mt-6 text-xs leading-relaxed text-[#C5BDB0]">{assumptions}</p></div>
      <div className={panel}><div className="flex flex-wrap justify-between gap-4"><div><h3 className="heading-serif text-3xl">Custom customer action plans.</h3><p className="mt-2 text-sm text-[#766E62]">Ranked by weighted exposure. Select a customer for SHAP-informed recommendations.</p></div><div className="flex flex-wrap gap-2"><button className={button} disabled={!count} onClick={exportActions}><Download size={17}/> Export Action Plans</button><button className={outline} onClick={()=>downloadCSV('RetainIQ_Custom_Campaign_Summary.csv',[['Metric','Value'],...summaryRows])}><Download size={17}/> Summary CSV</button><button className={outline} onClick={printReport}><Printer size={17}/> Print / Save PDF</button></div></div>
      <div className="mt-6 overflow-x-auto"><table className="w-full whitespace-nowrap text-left text-sm"><thead className="bg-[#FAF8F3] text-xs text-[#766E62]"><tr>{['Customer ID','Risk','Score','Exposure','Priority','Primary action','Details'].map(v=><th className="px-4 py-4" key={v}>{v}</th>)}</tr></thead><tbody>{visible.map(c=><tr key={c.row_index} className={`border-b border-[#F4F0E8] ${selected?.row_index===c.row_index?'bg-[#F4F0E8]':''}`}><td className="px-4 py-4 font-semibold">{c.customer_id}</td><td className="px-4 py-4">{c.risk_level}</td><td className="px-4 py-4">{pct(c.churn_probability)}</td><td className="px-4 py-4">{money(c.weighted_exposure)}</td><td className="px-4 py-4 text-[#8C754D]">{c.priority}</td><td className="px-4 py-4">{c.primary_action}</td><td className="px-4 py-4"><button className={outline} onClick={()=>explain(c)}>View Strategy <ArrowUpRight size={14}/></button></td></tr>)}</tbody></table></div>
      <div className="mt-5 flex justify-between items-center text-sm"><span>Page {page} of {pageCount}</span><div className="flex gap-2"><button className={outline} disabled={page===1} onClick={()=>setPage(p=>p-1)}>Previous</button><button className={outline} disabled={page>=pageCount} onClick={()=>setPage(p=>p+1)}>Next</button></div></div></div>
      <div ref={planAnchor} className={`${panel} scroll-mt-8`}><div className="flex items-center gap-3"><Sparkles className="text-[#8C754D]"/><h3 className="heading-serif text-3xl">Personalized retention intelligence.</h3></div>
      {!selected&&<p className="mt-5 text-sm text-[#766E62]">Choose View Strategy to explain and prioritize customer actions.</p>}{selected&&<p className="mt-5 rounded-xl bg-[#F4F0E8] p-4 text-sm font-medium">Customer {selected.customer_id} · Record {selected.row_index+1} · {pct(selected.churn_probability)} churn score</p>}{planBusy&&<p className="mt-5 flex items-center gap-2 text-sm"><RefreshCw size={18} className="animate-spin"/> Calculating SHAP-informed action plan…</p>}{planError&&<div role="alert" className="mt-5 rounded-xl bg-red-50 p-4 text-sm text-red-700">{planError}<button className="ml-3 underline" onClick={()=>explain(selected)}>Retry</button></div>}
      {plan&&<><p className="mt-4 text-sm text-[#766E62]">Model score: {pct(plan.explanation.explained_probability)} · SHAP additivity error: {Number(plan.explanation.additivity_error).toFixed(6)} pp</p><div className="mt-5 grid gap-4 md:grid-cols-2">{plan.recommendations.map(a=><article key={a.title} className="rounded-xl border border-[#E8E1D5] bg-[#FAF8F3] p-5"><p className="text-xs font-semibold uppercase tracking-wider text-[#8C754D]">{a.category}</p><h4 className="mt-3 font-semibold">{a.title}</h4><p className="mt-3 text-sm leading-relaxed text-[#766E62]">{a.description}</p><p className="mt-3 text-xs">Channel: {a.channel}</p><p className="mt-4 text-xs text-[#985633]">{a.shap_supported?`Related feature contribution: +${Number(a.shap_contribution).toFixed(2)} pp (not causal).`:'Profile-based suggestion.'}</p></article>)}</div><button className={`${button} mt-6`} onClick={exportPlan}><Download size={17}/> Export Individual Strategy</button></>}
      </div>
      <div className="rounded-2xl bg-[#F4F0E8] border border-[#E0D5C2] p-6"><div className="flex items-center gap-3"><ShieldCheck className="text-[#8C754D]"/><h3 className="heading-serif text-xl">Responsible retention intelligence</h3></div><p className="mt-3 text-sm leading-relaxed text-[#766E62]">{campaign.notice} No messages are sent automatically. Campaign exports contain uploaded customer identifiers; handle them responsibly.</p></div>
    </>}
  </section>
}
