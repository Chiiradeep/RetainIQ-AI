
import {
  useEffect,
  useState
} from 'react'

import axios from 'axios'

import {
  HeartHandshake,
  Users,
  Wallet,
  Target,
  Calculator,
  Sparkles,
  RefreshCw,
  Download,
  ShieldCheck,
  ArrowUpRight,
  Lightbulb,
  Search,
  SlidersHorizontal
} from 'lucide-react'

import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Cell,
  ReferenceLine
} from 'recharts'


const API_URL =
  import.meta.env.VITE_API_URL ||
  'http://127.0.0.1:8000'


const COLORS = {

  charcoal: '#292724',

  gold: '#A38B60',

  champagne: '#D6C3A0',

  green: '#5C7965',

  risk: '#B47751'

}


const money = value =>

  Number(value || 0).toLocaleString(

    'en-US',

    {

      style: 'currency',

      currency: 'USD',

      maximumFractionDigits: 2

    }

  )


const percent = value =>

  `${Number(value || 0).toFixed(2)}%`


const TOOLTIP_STYLE = {

  borderRadius: '12px',

  border: '1px solid #E8E1D5',

  backgroundColor: '#FFFFFF',

  fontSize: '12px'

}


// =====================================
// METRIC CARD
// =====================================

function MetricCard({

  title,

  value,

  description,

  icon: Icon

}) {

  return (

    <div className="metric-card rounded-2xl border border-[#E8E1D5] bg-white p-6">

      <div className="flex items-center justify-between gap-3">

        <p className="text-sm font-medium text-[#766E62]">

          {title}

        </p>

        <div className="rounded-xl bg-[#F4F0E8] p-3 text-[#8C754D]">

          <Icon size={21} strokeWidth={1.6} />

        </div>

      </div>

      <h3 className="mt-5 break-words text-3xl font-semibold">

        {value}

      </h3>

      <p className="mt-3 text-xs leading-relaxed text-[#766E62]">

        {description}

      </p>

    </div>

  )

}


// =====================================
// RISK BADGE
// =====================================

function RiskBadge({ risk }) {

  const styles = {

    High: 'bg-[#F8E7DB] text-[#985633]',

    Moderate: 'bg-[#F2E9D7] text-[#806435]',

    Low: 'bg-[#E6EEE7] text-[#47664F]'

  }

  return (

    <span className={`rounded-full px-3 py-1.5 text-xs font-semibold ${styles[risk] || ''}`}>

      {risk}

    </span>

  )

}


// =====================================
// MAIN COMPONENT
// =====================================

export default function RetentionStudio() {

  const [campaign, setCampaign] =
    useState(null)

  const [risk, setRisk] =
    useState('High')

  const [contract, setContract] =
    useState('All')

  const [limit, setLimit] =
    useState(50)

  const [loading, setLoading] =
    useState(true)

  const [error, setError] =
    useState('')

  const [refreshKey, setRefreshKey] =
    useState(0)

  const [search, setSearch] =
    useState('')

  const [selectedCustomer, setSelectedCustomer] =
    useState(null)

  const [strategy, setStrategy] =
    useState(null)

  const [explaining, setExplaining] =
    useState(false)

  const [strategyError, setStrategyError] =
    useState('')

  const [cost, setCost] =
    useState(5)

  const [effectiveness, setEffectiveness] =
    useState(25)

  const [horizon, setHorizon] =
    useState(6)


  // =====================================
  // LOAD CAMPAIGN DATA
  // =====================================

  useEffect(() => {

    const controller =
      new AbortController()

    setLoading(true)

    setError('')

    setCampaign(null)

    setSelectedCustomer(null)

    setStrategy(null)

    setStrategyError('')

    setExplaining(false)


    axios.get(

      `${API_URL}/api/retention/campaign`,

      {

        params: {

          risk,

          contract,

          limit

        },

        signal: controller.signal,

        timeout: 30000

      }

    )

      .then(response => {

        if (!controller.signal.aborted) {

          setCampaign(response.data)

        }

      })

      .catch(err => {

        if (!axios.isCancel(err)) {

          setError(

            typeof err.response?.data?.detail
              === 'string'

              ? err.response.data.detail

              : 'Unable to load retention campaign.'

          )

        }

      })

      .finally(() => {

        if (!controller.signal.aborted) {

          setLoading(false)

        }

      })


    return () => controller.abort()

  }, [risk, contract, limit, refreshKey])


  // =====================================
  // INDIVIDUAL SHAP EXPLANATION
  // =====================================

  useEffect(() => {

    if (!selectedCustomer) return

    const controller =
      new AbortController()

    setExplaining(true)

    setStrategy(null)

    setStrategyError('')


    axios.get(

      `${API_URL}/api/retention/customer/${encodeURIComponent(selectedCustomer)}`,

      {

        params: {

          use_shap: true

        },

        signal: controller.signal,

        timeout: 120000

      }

    )

      .then(response => {

        if (!controller.signal.aborted) {

          setStrategy(response.data)

        }

      })

      .catch(err => {

        if (!axios.isCancel(err)) {

          setStrategyError(

            typeof err.response?.data?.detail
              === 'string'

              ? err.response.data.detail

              : 'Unable to generate customer explanation.'

          )

        }

      })

      .finally(() => {

        if (!controller.signal.aborted) {

          setExplaining(false)

        }

      })


    return () => controller.abort()

  }, [selectedCustomer])


  // =====================================
  // CAMPAIGN SCENARIO CALCULATIONS
  // =====================================

  const selectedCount =
    campaign?.selected_customers || 0

  const exposure =
    campaign?.weighted_exposure || 0

  const campaignBudget =

    selectedCount * cost

  const monthlyReduction =

    exposure * effectiveness / 100

  const illustrativeBenefit =

    monthlyReduction * horizon

  const netBenefit =

    illustrativeBenefit - campaignBudget

  const roi = campaignBudget > 0

    ? netBenefit / campaignBudget * 100

    : null


  const filteredCustomers =

    (campaign?.customers || []).filter(

      customer =>

        customer.customer_id
          .toLowerCase()
          .includes(
            search.toLowerCase().trim()
          )

    )


  // =====================================
  // CSV EXPORT
  // =====================================

  function exportCampaign() {

    if (!campaign?.customers.length) return

    const rows = [

      [

        'Customer ID',

        'Contract',

        'Churn probability (%)',

        'Risk level',

        'Monthly charge (USD)',

        'Weighted exposure (USD)',

        'Priority',

        'Primary recommendation',

        'Suggested channel',

        'All recommended actions'

      ],

      ...campaign.customers.map(customer => [

        customer.customer_id,

        customer.contract,

        customer.churn_probability,

        customer.risk_level,

        customer.monthly_charge,

        customer.weighted_exposure,

        customer.priority,

        customer.primary_action,

        customer.recommendations[0]?.channel,

        customer.recommendations
          .map(item => item.title)
          .join(' | ')

      ])

    ]


    function escapeCell(value) {

      let text = String(value ?? '')

      if (

        typeof value === 'string'

        && /^[=+\-@\t\r\n]/.test(text)

      ) {

        text = "'" + text

      }

      return `"${text.replace(/"/g, '""')}"`

    }


    const csv = rows.map(

      row => row.map(escapeCell).join(',')

    ).join('\r\n')


    const blob = new Blob(

      ['\uFEFF', csv],

      {

        type: 'text/csv;charset=utf-8;'

      }

    )

    const url = URL.createObjectURL(blob)

    const link = document.createElement('a')

    link.href = url

    link.download =
      'RetainIQ_Retention_Action_Plan.csv'

    document.body.appendChild(link)

    link.click()

    link.remove()

    setTimeout(() => {

      URL.revokeObjectURL(url)

    }, 1000)

  }


  function resetFilters() {

    setRisk('High')

    setContract('All')

    setLimit(50)

    setSearch('')

  }


  return (

    <main className="fade-in mx-auto max-w-7xl px-5 py-10 md:px-8">


      {/* HERO */}

      <section className="hero-pattern rounded-[30px] border border-[#E0D5C2] bg-[#EDE7D9] p-8 md:p-12">

        <div className="flex flex-wrap items-center justify-between gap-6">

          <div>

            <p className="text-xs font-semibold uppercase tracking-[0.2em] text-[#8C754D]">

              07 / Strategic Retention

            </p>

            <h1 className="heading-serif mt-4 max-w-4xl text-4xl font-medium leading-tight md:text-6xl">

              Turn intelligence into action.

            </h1>

            <p className="mt-5 max-w-xl text-sm leading-relaxed text-[#766E62]">

              Transform customer predictions into
              personalized retention strategies,
              focused campaigns and informed
              business decisions.

            </p>

          </div>

          <div className="rounded-2xl bg-[#292724] p-5 text-[#D6C3A0]">

            <HeartHandshake
              size={42}
              strokeWidth={1.4}
            />

          </div>

        </div>

      </section>


      {/* CAMPAIGN FILTERS */}

      <section className="mt-8 rounded-2xl border border-[#E8E1D5] bg-white p-6">

        <div className="mb-6 flex flex-wrap items-center justify-between gap-4">

          <div className="flex items-center gap-3">

            <SlidersHorizontal
              size={22}
              className="text-[#8C754D]"
            />

            <div>

              <h2 className="font-semibold">

                Build a retention campaign

              </h2>

              <p className="mt-1 text-xs text-[#766E62]">

                Select and prioritize your target audience.

              </p>

            </div>

          </div>

          <div className="flex gap-2">

            <button
              onClick={resetFilters}
              className="rounded-lg border border-[#E0D5C2] px-4 py-2 text-xs hover:bg-[#F4F0E8]"
            >

              Reset filters

            </button>

            <button
              onClick={() =>
                setRefreshKey(key => key + 1)
              }
              aria-label="Refresh campaign"
              className="rounded-lg bg-[#292724] p-3 text-white"
            >

              <RefreshCw
                size={16}
                className={loading ? 'animate-spin' : ''}
              />

            </button>

          </div>

        </div>


        <div className="grid grid-cols-1 gap-4 md:grid-cols-3">

          <label>

            <span className="mb-2 block text-xs font-semibold text-[#766E62]">

              Target risk level

            </span>

            <select
              value={risk}
              onChange={event => setRisk(event.target.value)}
              className="w-full rounded-xl border border-[#E0D5C2] bg-[#FAF8F3] px-4 py-3 text-sm"
            >

              {['High', 'Moderate', 'Low', 'All'].map(item => (

                <option key={item} value={item}>

                  {item === 'All'
                    ? 'All risk levels'
                    : `${item} risk`}

                </option>

              ))}

            </select>

          </label>


          <label>

            <span className="mb-2 block text-xs font-semibold text-[#766E62]">

              Contract type

            </span>

            <select
              value={contract}
              onChange={event => setContract(event.target.value)}
              className="w-full rounded-xl border border-[#E0D5C2] bg-[#FAF8F3] px-4 py-3 text-sm"
            >

              {['All', 'Month-to-month', 'One year', 'Two year'].map(item => (

                <option key={item} value={item}>

                  {item === 'All' ? 'All contracts' : item}

                </option>

              ))}

            </select>

          </label>


          <label>

            <span className="mb-2 block text-xs font-semibold text-[#766E62]">

              Campaign audience size

            </span>

            <select
              value={limit}
              onChange={event => setLimit(Number(event.target.value))}
              className="w-full rounded-xl border border-[#E0D5C2] bg-[#FAF8F3] px-4 py-3 text-sm"
            >

              {[10, 25, 50, 100, 250, 500].map(item => (

                <option key={item} value={item}>

                  Top {item} customers

                </option>

              ))}

            </select>

          </label>

        </div>

      </section>


      {loading && (

        <div className="mt-8 rounded-2xl border border-[#E8E1D5] bg-white p-12 text-center">

          <RefreshCw className="mx-auto animate-spin text-[#A38B60]" />

          <h2 className="heading-serif mt-5 text-2xl">

            Preparing your retention strategy.

          </h2>

        </div>

      )}


      {error && (

        <div className="mt-6 rounded-xl border border-red-200 bg-red-50 p-5 text-sm text-red-700">

          {error}

        </div>

      )}


      {campaign && !loading && !error && (

        <>


          {/* OVERVIEW */}

          <section className="mt-9">

            <h2 className="heading-serif text-3xl">

              Campaign intelligence.

            </h2>

            <p className="mt-3 text-sm text-[#766E62]">

              {campaign.matching_customers.toLocaleString()}
              {' '}customers match your filters.
              Selected customers are ranked by weighted exposure.

            </p>

            <div className="mt-6 grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-4">

              <MetricCard
                title="Selected customers"
                value={selectedCount.toLocaleString()}
                description="Customers included in campaign"
                icon={Users}
              />

              <MetricCard
                title="Average churn score"
                value={selectedCount
                  ? percent(campaign.average_churn_score)
                  : '—'}
                description="Average model-estimated score"
                icon={Target}
              />

              <MetricCard
                title="Weighted exposure"
                value={money(exposure)}
                description="Selected customer revenue exposure"
                icon={Wallet}
              />

              <MetricCard
                title="Campaign budget"
                value={money(campaignBudget)}
                description="Selected customers × assumed cost"
                icon={Calculator}
              />

            </div>

          </section>


          {/* STRATEGY DISTRIBUTION */}

          <section className="mt-6 rounded-2xl border border-[#E8E1D5] bg-white p-6">

            <h2 className="heading-serif text-2xl">

              Recommended strategy distribution

            </h2>

            <p className="mt-2 text-sm text-[#766E62]">

              Primary rule-based action categories
              for selected customers.

            </p>

            {campaign.strategies.length ? (

              <div className="mt-6 h-[300px]">

                <ResponsiveContainer width="100%" height="100%">

                  <BarChart
                    data={campaign.strategies}
                    layout="vertical"
                  >

                    <CartesianGrid
                      stroke="#EDE7D9"
                      strokeDasharray="3 3"
                      horizontal={false}
                    />

                    <XAxis
                      type="number"
                      allowDecimals={false}
                    />

                    <YAxis
                      type="category"
                      dataKey="name"
                      width={100}
                      tick={{fontSize: 11}}
                    />

                    <Tooltip
                      contentStyle={TOOLTIP_STYLE}
                    />

                    <Bar
                      dataKey="customers"
                      name="Customers"
                      fill={COLORS.gold}
                      radius={[0, 7, 7, 0]}
                      maxBarSize={35}
                    />

                  </BarChart>

                </ResponsiveContainer>

              </div>

            ) : (

              <p className="py-12 text-center text-sm text-[#766E62]">

                No customers match this campaign.

              </p>

            )}

          </section>


          {/* CAMPAIGN ECONOMICS */}

          <section className="mt-8 rounded-[28px] bg-[#292724] p-8 text-[#FAF8F3]">

            <div className="flex items-center gap-3 text-[#D6C3A0]">

              <Calculator size={24} />

              <span className="text-xs uppercase tracking-widest">

                Campaign economics

              </span>

            </div>

            <h2 className="heading-serif mt-5 text-3xl">

              Plan your retention investment.

            </h2>

            <p className="mt-3 text-sm text-[#C5BDB0]">

              Explore hypothetical campaign costs
              and revenue exposure reductions.

            </p>


            <div className="mt-8 grid grid-cols-1 gap-8 lg:grid-cols-2">

              <div className="space-y-7">

                <label className="block">

                  <div className="mb-3 flex justify-between text-sm">

                    <span>Cost per customer</span>

                    <strong className="text-[#D6C3A0]">

                      {money(cost)}

                    </strong>

                  </div>

                  <input
                    type="range"
                    min="0"
                    max="100"
                    step="1"
                    value={cost}
                    onChange={event =>
                      setCost(Number(event.target.value))
                    }
                    className="w-full accent-[#D6C3A0]"
                  />

                </label>


                <label className="block">

                  <div className="mb-3 flex justify-between text-sm">

                    <span>Assumed relative risk reduction</span>

                    <strong className="text-[#D6C3A0]">

                      {effectiveness}%

                    </strong>

                  </div>

                  <input
                    type="range"
                    min="0"
                    max="100"
                    step="5"
                    value={effectiveness}
                    onChange={event =>
                      setEffectiveness(Number(event.target.value))
                    }
                    className="w-full accent-[#D6C3A0]"
                  />

                </label>


                <label className="block">

                  <div className="mb-3 flex justify-between text-sm">

                    <span>Illustrative duration</span>

                    <strong className="text-[#D6C3A0]">

                      {horizon} months

                    </strong>

                  </div>

                  <input
                    type="range"
                    min="1"
                    max="12"
                    step="1"
                    value={horizon}
                    onChange={event =>
                      setHorizon(Number(event.target.value))
                    }
                    className="w-full accent-[#D6C3A0]"
                  />

                </label>

                <button
                  onClick={() => {

                    setCost(5)

                    setEffectiveness(25)

                    setHorizon(6)

                  }}
                  className="rounded-lg border border-white/20 px-4 py-2 text-xs hover:bg-white/10"
                >

                  Reset scenario

                </button>

              </div>


              <div className="rounded-2xl border border-white/10 bg-white/5 p-6">

                <p className="text-xs text-[#D6C3A0]">

                  Illustrative net benefit

                </p>

                <h3 className="mt-4 break-words text-4xl font-semibold text-[#D6C3A0]">

                  {money(netBenefit)}

                </h3>

                <div className="mt-6 space-y-5 text-sm">

                  {[

                    ['Campaign cost', money(campaignBudget)],

                    ['Monthly exposure reduction', money(monthlyReduction)],

                    ['Scenario gross benefit', money(illustrativeBenefit)],

                    ['Illustrative ROI', roi === null ? 'Undefined' : percent(roi)]

                  ].map(([label, value]) => (

                    <div
                      key={label}
                      className="flex justify-between gap-4 border-b border-white/10 pb-4"
                    >

                      <span className="text-[#C5BDB0]">

                        {label}

                      </span>

                      <strong>{value}</strong>

                    </div>

                  ))}

                </div>

              </div>

            </div>


            <p className="mt-7 text-xs leading-relaxed text-[#C5BDB0]">

              This is an illustrative financial scenario.
              It assumes a one-time campaign cost and a
              constant monthly exposure reduction throughout
              the selected duration. Actual intervention
              effectiveness, future churn timing, profit
              margins and recurring costs are unknown.
              These calculations are not validated revenue
              forecasts or realized ROI.

            </p>

          </section>


          {/* CAMPAIGN CUSTOMERS */}

          <section className="mt-10 rounded-2xl border border-[#E8E1D5] bg-white p-6">

            <div className="flex flex-wrap items-center justify-between gap-4">

              <div>

                <h2 className="heading-serif text-3xl">

                  Customer action plans.

                </h2>

                <p className="mt-2 text-sm text-[#766E62]">

                  Select a customer to generate a
                  SHAP-informed retention strategy.

                </p>

              </div>

              <button
                onClick={exportCampaign}
                disabled={!campaign.customers.length}
                className="flex items-center gap-2 rounded-xl bg-[#292724] px-5 py-3 text-sm text-white hover:bg-[#48433B] disabled:opacity-50"
              >

                <Download size={18} />

                Export Action Plan

              </button>

            </div>


            <div className="mt-6 flex max-w-sm items-center gap-3 rounded-xl border border-[#E0D5C2] bg-[#FAF8F3] px-4 py-3">

              <Search size={18} className="text-[#8C754D]" />

              <input
                value={search}
                onChange={event =>
                  setSearch(event.target.value)
                }
                placeholder="Search customer ID..."
                aria-label="Search customer ID"
                className="w-full bg-transparent text-sm outline-none"
              />

            </div>


            <div className="mt-6 max-h-[600px] overflow-auto">

              <table className="w-full whitespace-nowrap text-left text-sm">

                <thead className="sticky top-0 bg-[#FAF8F3]">

                  <tr className="border-b border-[#E8E1D5] text-xs text-[#766E62]">

                    {[

                      'Customer ID',

                      'Churn score',

                      'Risk',

                      'Exposure',

                      'Primary action',

                      'Priority',

                      'Details'

                    ].map(label => (

                      <th key={label} className="px-4 py-4">

                        {label}

                      </th>

                    ))}

                  </tr>

                </thead>

                <tbody>

                  {filteredCustomers.map(customer => (

                    <tr
                      key={customer.customer_id}
                      className={`border-b border-[#F4F0E8] hover:bg-[#FAF8F3] ${

                        selectedCustomer === customer.customer_id

                          ? 'bg-[#F4F0E8]'

                          : ''

                      }`}
                    >

                      <td className="px-4 py-5 font-semibold">

                        {customer.customer_id}

                      </td>

                      <td className="px-4 py-5">

                        {percent(customer.churn_probability)}

                      </td>

                      <td className="px-4 py-5">

                        <RiskBadge risk={customer.risk_level} />

                      </td>

                      <td className="px-4 py-5 font-medium">

                        {money(customer.weighted_exposure)}

                      </td>

                      <td className="px-4 py-5">

                        {customer.primary_action}

                      </td>

                      <td className="px-4 py-5 text-xs font-semibold text-[#8C754D]">

                        {customer.priority}

                      </td>

                      <td className="px-4 py-5">

                        <button
                          onClick={() => {

                            setSelectedCustomer(
                              customer.customer_id
                            )

                            setTimeout(() => {

                              document
                                .getElementById('customer-strategy')
                                ?.scrollIntoView({
                                  behavior: 'smooth'
                                })

                            }, 100)

                          }}
                          className="flex items-center gap-2 rounded-lg border border-[#E0D5C2] px-3 py-2 text-xs hover:bg-[#EDE7D9]"
                        >

                          View Strategy

                          <ArrowUpRight size={14} />

                        </button>

                      </td>

                    </tr>

                  ))}

                </tbody>

              </table>


              {!filteredCustomers.length && (

                <p className="py-12 text-center text-sm text-[#766E62]">

                  No customers match your selection.

                </p>

              )}

            </div>

          </section>


          {/* PERSONALIZED STRATEGY */}

          <section
            id="customer-strategy"
            className="mt-10 scroll-mt-8 rounded-2xl border border-[#E8E1D5] bg-white p-7"
          >

            <div className="flex items-center gap-3">

              <Sparkles
                size={24}
                className="text-[#8C754D]"
              />

              <h2 className="heading-serif text-3xl">

                Personalized retention intelligence.

              </h2>

            </div>


            {!selectedCustomer && (

              <div className="py-14 text-center">

                <Target
                  size={40}
                  strokeWidth={1}
                  className="mx-auto text-[#A38B60]"
                />

                <p className="mt-4 text-sm text-[#766E62]">

                  Select View Strategy for any customer
                  to generate their individual action plan.

                </p>

              </div>

            )}


            {explaining && (

              <div className="py-14 text-center">

                <RefreshCw className="mx-auto animate-spin text-[#A38B60]" />

                <p className="mt-4 text-sm text-[#766E62]">

                  Calculating SHAP and analyzing customer

                  {' '}{selectedCustomer}...

                </p>

              </div>

            )}


            {strategyError && (

              <div className="mt-6 rounded-xl bg-red-50 p-5 text-sm text-red-700">

                {strategyError}

              </div>

            )}


            {strategy && !explaining && (

              <div className="mt-7">


                <div className="rounded-2xl bg-[#F4F0E8] p-6">

                  <div className="flex flex-wrap items-center justify-between gap-3">

                    <h3 className="heading-serif text-2xl">

                      Customer {strategy.customer.customer_id}

                    </h3>

                    <RiskBadge risk={strategy.customer.risk_level} />

                  </div>


                  <div className="mt-5 grid grid-cols-2 gap-5 md:grid-cols-4">

                    {[

                      ['Churn score', percent(strategy.customer.churn_probability)],

                      ['Monthly charges', money(strategy.customer.monthly_charge)],

                      ['Weighted exposure', money(strategy.customer.weighted_exposure)],

                      ['Priority', strategy.priority]

                    ].map(([label, value]) => (

                      <div key={label}>

                        <p className="text-xs text-[#766E62]">

                          {label}

                        </p>

                        <h4 className="mt-2 text-xl font-semibold">

                          {value}

                        </h4>

                      </div>

                    ))}

                  </div>

                </div>


                {strategy.substituted_features.length > 0 && (

                  <div className="mt-4 rounded-xl bg-[#F4F0E8] p-4 text-xs text-[#766E62]">

                    The SHAP explanation uses schema defaults
                    for missing or invalid features:

                    {' '}{strategy.substituted_features.join(', ')}.

                    The explanation may describe a slightly
                    different profile from the original risk score.

                  </div>

                )}


                <h3 className="heading-serif mt-8 text-2xl">

                  Recommended interventions

                </h3>


                <div className="mt-5 grid grid-cols-1 gap-4 md:grid-cols-2">

                  {strategy.recommendations.map((item, index) => (

                    <div
                      key={`${item.title}-${index}`}
                      className="metric-card rounded-2xl border border-[#E8E1D5] p-6"
                    >

                      <div className="flex items-center justify-between gap-3">

                        <div className="rounded-xl bg-[#F4F0E8] p-3 text-[#8C754D]">

                          <Lightbulb size={21} />

                        </div>

                        <span className="rounded-full bg-[#F4F0E8] px-3 py-1 text-xs text-[#8C754D]">

                          {item.category}

                        </span>

                      </div>

                      <h4 className="mt-5 text-lg font-semibold">

                        {item.title}

                      </h4>

                      <p className="mt-3 text-sm leading-relaxed text-[#766E62]">

                        {item.description}

                      </p>

                      <p className="mt-4 text-xs font-medium text-[#8C754D]">

                        Channel: {item.channel}

                      </p>


                      {item.shap_supported ? (

                        <div className="mt-4 rounded-lg bg-[#F8E7DB] p-3 text-xs text-[#985633]">

                          Related feature contributed

                          {' '}+{item.shap_contribution.toFixed(2)} pp

                          {' '}to the model churn score.

                        </div>

                      ) : (

                        <p className="mt-4 text-xs text-[#766E62]">

                          Suggested by customer profile rules.

                        </p>

                      )}

                    </div>

                  ))}

                </div>


                {strategy.explanation && (

                  <div className="mt-8 rounded-2xl border border-[#E8E1D5] p-6">

                    <h3 className="heading-serif text-2xl">

                      Model evidence behind the action plan

                    </h3>

                    <p className="mt-2 text-sm text-[#766E62]">

                      Top individual SHAP contributions in
                      probability percentage points.

                      Explained score:

                      {' '}{percent(
                        strategy.explanation.explained_probability
                      )}.

                    </p>

                    <div className="mt-6 h-[420px]">

                      <ResponsiveContainer
                        width="100%"
                        height="100%"
                      >

                        <BarChart
                          data={
                            strategy.explanation.contributions.slice(0, 10)
                          }
                          layout="vertical"
                        >

                          <CartesianGrid
                            stroke="#EDE7D9"
                            strokeDasharray="3 3"
                            horizontal={false}
                          />

                          <XAxis
                            type="number"
                            unit=" pp"
                            tick={{fontSize: 10}}
                          />

                          <YAxis
                            type="category"
                            dataKey="label"
                            width={125}
                            tick={{fontSize: 11}}
                          />

                          <ReferenceLine
                            x={0}
                            stroke="#292724"
                            strokeDasharray="4 4"
                          />

                          <Tooltip
                            contentStyle={TOOLTIP_STYLE}
                            formatter={value => [
                              `${Number(value).toFixed(2)} pp`,
                              'SHAP contribution'
                            ]}
                          />

                          <Bar
                            dataKey="contribution"
                            maxBarSize={25}
                          >

                            {strategy.explanation.contributions
                              .slice(0, 10)
                              .map(item => (

                                <Cell
                                  key={item.feature}
                                  fill={
                                    item.contribution >= 0
                                      ? COLORS.risk
                                      : COLORS.green
                                  }
                                />

                              ))}

                          </Bar>

                        </BarChart>

                      </ResponsiveContainer>

                    </div>

                    <div className="mt-4 flex flex-wrap justify-center gap-6 text-xs text-[#766E62]">

                      <span className="flex items-center gap-2">

                        <span className="h-3 w-3 rounded-full bg-[#B47751]" />

                        Increases churn score

                      </span>

                      <span className="flex items-center gap-2">

                        <span className="h-3 w-3 rounded-full bg-[#5C7965]" />

                        Decreases churn score

                      </span>

                    </div>

                  </div>

                )}

              </div>

            )}

          </section>


          {/* RESPONSIBLE AI */}

          <section className="mt-8 rounded-[28px] bg-[#292724] p-8 text-[#FAF8F3]">

            <div className="flex items-center gap-3 text-[#D6C3A0]">

              <ShieldCheck size={24} />

              <span className="text-xs uppercase tracking-widest">

                Responsible retention

              </span>

            </div>

            <h2 className="heading-serif mt-5 text-3xl">

              Predict. Explain. Retain.

            </h2>

            <p className="mt-4 max-w-3xl text-sm leading-relaxed text-[#C5BDB0]">

              RetainIQ combines predictive analytics,
              explainable machine learning and transparent
              business rules. Recommendations are proposed
              interventions, not proven causal solutions.
              Campaigns use historical retained customers
              as a simulated active base. All customer
              actions require human review and consent
              where appropriate.

            </p>

          </section>

        </>

      )}


      <footer className="mt-14 border-t border-[#E0D5C2] py-7 text-center text-xs text-[#766E62]">

        RetainIQ AI · Retention Strategy Studio · Version 7.0

      </footer>

    </main>

  )

}
