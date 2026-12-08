
import {
  useEffect,
  useState
} from 'react'

import axios from 'axios'

import {
  LayoutDashboard,
  Users,
  Activity,
  Wallet,
  ShieldAlert,
  RefreshCw,
  Download,
  Printer,
  SlidersHorizontal,
  Sparkles,
  BrainCircuit,
  Calculator,
  ShieldCheck,
  TrendingUp
} from 'lucide-react'

import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
  PieChart,
  Pie,
  Cell,
  ScatterChart,
  Scatter,
  ReferenceLine
} from 'recharts'


const API_URL =
  import.meta.env.VITE_API_URL ||
  'http://127.0.0.1:8000'


const COLORS = {

  charcoal: '#292724',

  gold: '#A38B60',

  champagne: '#D6C3A0',

  high: '#B47751',

  moderate: '#D6C3A0',

  low: '#5C7965',

  cream: '#EDE7D9'

}


const INITIAL_FILTERS = {

  contract: 'All',

  internet: 'All',

  min_tenure: 0,

  max_tenure: 72

}


const TOOLTIP_STYLE = {

  borderRadius: '12px',

  border: '1px solid #E8E1D5',

  backgroundColor: '#FFFFFF',

  fontSize: '12px'

}


const currency = value =>

  Number(value ?? 0).toLocaleString(

    'en-US',

    {

      style: 'currency',

      currency: 'USD',

      maximumFractionDigits: 2

    }

  )


const number = value =>

  Number(value ?? 0).toLocaleString()


const percent = value =>

  `${Number(value).toFixed(2)}%`


function riskColor(risk) {

  return risk === 'High'

    ? COLORS.high

    : risk === 'Moderate'

      ? COLORS.moderate

      : COLORS.low

}


// =====================================
// REUSABLE UI COMPONENTS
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

      <h3 className="mt-5 break-words text-3xl font-semibold tracking-tight">

        {value}

      </h3>

      <p className="mt-3 text-xs leading-relaxed text-[#766E62]">

        {description}

      </p>

    </div>

  )

}


function ChartCard({

  title,

  description,

  children

}) {

  return (

    <section className="print-card min-w-0 rounded-2xl border border-[#E8E1D5] bg-white p-6">

      <h3 className="heading-serif text-2xl">

        {title}

      </h3>

      <p className="mb-6 mt-2 text-sm text-[#766E62]">

        {description}

      </p>

      {children}

    </section>

  )

}


function Filter({

  label,

  value,

  options,

  onChange

}) {

  return (

    <label className="block">

      <span className="mb-2 block text-xs font-semibold text-[#766E62]">

        {label}

      </span>

      <select
        value={value}
        onChange={event =>
          onChange(event.target.value)
        }
        className="w-full rounded-xl border border-[#E0D5C2] bg-[#FAF8F3] px-4 py-3 text-sm"
      >

        <option value="All">

          All

        </option>

        {options.map(option => (

          <option
            key={option}
            value={option}
          >

            {option}

          </option>

        ))}

      </select>

    </label>

  )

}


// =====================================
// RISK HEATMAP
// =====================================

function RiskHeatmap({ heatmap }) {

  function getBackground(value) {

    if (value === null) {

      return '#F4F0E8'

    }

    if (value >= 70) {

      return '#B47751'

    }

    if (value >= 30) {

      return '#D6C3A0'

    }

    return '#E6EEE7'

  }


  return (

    <div>

      <div className="overflow-x-auto">

        <table className="w-full min-w-[450px] border-separate border-spacing-2 text-sm">

          <thead>

            <tr>

              <th className="text-left text-xs font-medium text-[#766E62]">

                Contract

              </th>

              {heatmap.services.map(service => (

                <th
                  key={service}
                  className="p-2 text-xs font-medium text-[#766E62]"
                >

                  {service === 'No'

                    ? 'No internet'

                    : service

                  }

                </th>

              ))}

            </tr>

          </thead>

          <tbody>

            {heatmap.contracts.map(contract => (

              <tr key={contract}>

                <th className="text-left text-xs font-medium">

                  {contract}

                </th>

                {heatmap.services.map(service => {

                  const cell = heatmap.cells.find(

                    item =>

                      item.contract === contract

                      && item.service === service

                  )

                  const value =

                    cell?.average_risk ?? null

                  return (

                    <td
                      key={service}
                      style={{

                        backgroundColor:
                          getBackground(value),

                        color:
                          value !== null && value >= 70
                            ? '#FFFFFF'
                            : '#292724'

                      }}
                      className="rounded-xl p-4 text-center transition-transform hover:scale-[1.03]"
                      title={`Weighted exposure: ${currency(cell?.weighted_exposure)}`}
                    >

                      <strong className="block text-lg">

                        {value === null

                          ? '—'

                          : percent(value)

                        }

                      </strong>

                      <span className="mt-1 block text-[10px]">

                        {number(cell?.customers)} customers

                      </span>

                    </td>

                  )

                })}

              </tr>

            ))}

          </tbody>

        </table>

      </div>

      <div className="mt-5 flex flex-wrap justify-center gap-4 text-xs text-[#766E62]">

        {[

          ['#E6EEE7', 'Low average score'],

          ['#D6C3A0', 'Moderate average score'],

          ['#B47751', 'High average score'],

          ['#F4F0E8', 'No data']

        ].map(([color, label]) => (

          <span
            key={label}
            className="flex items-center gap-2"
          >

            <span
              style={{
                backgroundColor: color
              }}
              className="h-3 w-3 rounded-sm"
            />

            {label}

          </span>

        ))}

      </div>

    </div>

  )

}


// =====================================
// WHAT-IF RETENTION SIMULATOR
// =====================================

function RetentionSimulator({ summary }) {

  const [reduction, setReduction] =
    useState(20)

  const [coverage, setCoverage] =
    useState(50)


  const highRiskExposure =

    summary.risk_distribution.find(

      item => item.name === 'High'

    )?.weighted_exposure ?? 0


  const modeledReduction =

    highRiskExposure

    * (coverage / 100)

    * (reduction / 100)


  return (

    <section className="print-card rounded-[28px] bg-[#292724] p-8 text-[#FAF8F3]">

      <div className="flex items-center gap-3 text-[#D6C3A0]">

        <Calculator size={24} />

        <span className="text-xs uppercase tracking-[0.18em]">

          Scenario intelligence

        </span>

      </div>

      <h2 className="heading-serif mt-5 text-3xl">

        What if we improve retention?

      </h2>

      <p className="mt-3 max-w-2xl text-sm leading-relaxed text-[#C5BDB0]">

        Explore hypothetical changes in
        probability-weighted revenue exposure
        among high-risk customers.

      </p>


      <div className="mt-8 grid grid-cols-1 gap-8 lg:grid-cols-2">

        <div className="space-y-8">

          <label className="block">

            <div className="mb-4 flex justify-between gap-3 text-sm">

              <span>

                Intervention coverage

              </span>

              <strong className="text-[#D6C3A0]">

                {coverage}%

              </strong>

            </div>

            <input
              type="range"
              min="0"
              max="100"
              step="5"
              value={coverage}
              onChange={event =>

                setCoverage(
                  Number(event.target.value)
                )

              }
              className="w-full accent-[#D6C3A0]"
            />

          </label>


          <label className="block">

            <div className="mb-4 flex justify-between gap-3 text-sm">

              <span>

                Assumed relative risk reduction

              </span>

              <strong className="text-[#D6C3A0]">

                {reduction}%

              </strong>

            </div>

            <input
              type="range"
              min="0"
              max="100"
              step="5"
              value={reduction}
              onChange={event =>

                setReduction(
                  Number(event.target.value)
                )

              }
              className="w-full accent-[#D6C3A0]"
            />

          </label>


          <button
            onClick={() => {

              setCoverage(50)

              setReduction(20)

            }}
            className="no-print rounded-lg border border-white/20 px-4 py-2 text-xs hover:bg-white/10"
          >

            Reset scenario

          </button>

        </div>


        <div className="rounded-2xl border border-white/10 bg-white/5 p-6">

          <p className="text-xs text-[#D6C3A0]">

            Hypothetical exposure reduction

          </p>

          <h3 className="mt-4 text-4xl font-semibold text-[#D6C3A0]">

            {currency(modeledReduction)}

          </h3>

          <div className="mt-6 h-2 overflow-hidden rounded-full bg-white/10">

            <div
              className="h-full rounded-full bg-[#D6C3A0]"
              style={{

                width: `${coverage * reduction / 100}%`

              }}
            />

          </div>

          <div className="mt-6 space-y-4 text-sm">

            <div className="flex justify-between gap-4">

              <span className="text-[#C5BDB0]">

                Original high-risk exposure

              </span>

              <strong>

                {currency(highRiskExposure)}

              </strong>

            </div>

            <div className="flex justify-between gap-4">

              <span className="text-[#C5BDB0]">

                Remaining exposure

              </span>

              <strong>

                {currency(
                  highRiskExposure - modeledReduction
                )}

              </strong>

            </div>

          </div>

        </div>

      </div>


      <p className="mt-7 text-xs leading-relaxed text-[#C5BDB0]">

        This is a hypothetical sensitivity analysis,
        not a predicted intervention outcome.
        Coverage assumes a representative share
        of high-risk exposure.
        Actual retention effectiveness and campaign
        costs are unknown.

      </p>

    </section>

  )

}


// =====================================
// MAIN DASHBOARD COMPONENT
// =====================================

export default function ExecutiveDashboard() {

  const [data, setData] =
    useState(null)

  const [loading, setLoading] =
    useState(true)

  const [error, setError] =
    useState('')

  const [filters, setFilters] =
    useState(INITIAL_FILTERS)

  const [refreshKey, setRefreshKey] =
    useState(0)


  useEffect(() => {

    const controller =
      new AbortController()

    setLoading(true)

    setError('')

    setData(null)


    axios.get(

      `${API_URL}/api/dashboard/executive`,

      {

        params: filters,

        signal: controller.signal,

        timeout: 30000

      }

    )

      .then(response => {

        if (!controller.signal.aborted) {

          setData(response.data)

        }

      })

      .catch(err => {

        if (!axios.isCancel(err)) {

          setError(

            typeof err.response?.data?.detail
              === 'string'

              ? err.response.data.detail

              : 'Unable to load the executive dashboard. Check your backend.'

          )

        }

      })

      .finally(() => {

        if (!controller.signal.aborted) {

          setLoading(false)

        }

      })


    return () => controller.abort()

  }, [filters, refreshKey])


  function updateFilter(key, value) {

    setFilters(previous => ({

      ...previous,

      [key]: value

    }))

  }


  const overview = data?.historical_overview

  const risk = data?.risk_summary

  const model = data?.model


  const tenureOptions = [

    {

      label: 'All tenure groups',

      min: 0,

      max: 72

    },

    {

      label: '0-12 months',

      min: 0,

      max: 12

    },

    {

      label: '13-24 months',

      min: 13,

      max: 24

    },

    {

      label: '25-36 months',

      min: 25,

      max: 36

    },

    {

      label: '37-48 months',

      min: 37,

      max: 48

    },

    {

      label: '49-60 months',

      min: 49,

      max: 60

    },

    {

      label: '61-72 months',

      min: 61,

      max: 72

    }

  ]


  function exportReport() {

    if (!data) return


    const rows = [

      ['RetainIQ AI Executive Report', ''],

      ['Generated at', new Date().toISOString()],

      ['Contract filter', filters.contract],

      ['Internet filter', filters.internet],

      ['Minimum tenure', filters.min_tenure],

      ['Maximum tenure', filters.max_tenure],

      ['Historical customers', overview.total_customers],

      ['Observed churn rate (%)', overview.churn_rate],

      ['Historical retained customers', overview.retained_customers],

      ['Historical churned customers', overview.churned_customers],

      ['Average monthly charge (USD)', overview.average_monthly_charge],

      ['Simulated active customers', risk.total_customers],

      ['High-risk customers', risk.high_risk],

      ['Moderate-risk customers', risk.moderate_risk],

      ['Low-risk customers', risk.low_risk],

      ['Total monthly charges (USD)', risk.total_monthly_charges],

      ['High-risk monthly charges (USD)', risk.high_risk_monthly_charges],

      ['Weighted revenue exposure (USD)', risk.weighted_revenue_exposure],

      ['Selected model', model.name],

      ['Held-out test accuracy', model.accuracy],

      ['Held-out test ROC-AUC', model.roc_auc],

      ['Held-out test recall', model.recall],

      ['Held-out test F1 score', model.f1_score],

      ['Methodology', data.methodology]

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


    const content = rows.map(

      row => row.map(escapeCell).join(',')

    ).join('\r\n')


    const blob = new Blob(

      ['\uFEFF', content],

      {

        type: 'text/csv;charset=utf-8;'

      }

    )


    const url =
      URL.createObjectURL(blob)

    const link =
      document.createElement('a')

    link.href = url

    link.download =
      'RetainIQ_Executive_Report.csv'

    document.body.appendChild(link)

    link.click()

    link.remove()

    setTimeout(() => {

      URL.revokeObjectURL(url)

    }, 1000)

  }


  return (

    <main className="executive-dashboard fade-in mx-auto max-w-7xl px-5 py-10 md:px-8">


      {/* PRINT STYLING */}

      <style>{`

        @media print {

          .no-print,
          .workspace-navigation {

            display: none !important;

          }

          body {

            background: white !important;

          }

          .executive-dashboard {

            width: 100% !important;

            max-width: none !important;

            padding: 0 !important;

            animation: none !important;

            -webkit-print-color-adjust: exact;

            print-color-adjust: exact;

          }

          .print-card,
          .metric-card {

            break-inside: avoid;

            box-shadow: none !important;

          }

        }

      `}</style>


      {/* HERO SECTION */}

      <section className="hero-pattern rounded-[30px] border border-[#E0D5C2] bg-[#EDE7D9] p-8 md:p-12">

        <div className="flex flex-wrap items-center justify-between gap-6">

          <div>

            <p className="text-xs font-semibold uppercase tracking-[0.2em] text-[#8C754D]">

              06 / Executive Intelligence

            </p>

            <h1 className="heading-serif mt-4 max-w-4xl text-4xl font-medium leading-tight md:text-6xl">

              Intelligence that drives impact.

            </h1>

            <p className="mt-5 max-w-xl text-sm leading-relaxed text-[#766E62]">

              A unified perspective on customer
              behavior, predictive intelligence,
              retention risk and revenue exposure.

            </p>

          </div>

          <div className="rounded-2xl bg-[#292724] p-5 text-[#D6C3A0]">

            <LayoutDashboard

              size={42}

              strokeWidth={1.4}

            />

          </div>

        </div>


        <div className="no-print mt-8 flex flex-wrap gap-3">

          <button
            onClick={exportReport}
            disabled={!data || loading}
            className="flex items-center gap-2 rounded-xl bg-[#292724] px-5 py-3 text-sm text-white hover:bg-[#48433B] disabled:opacity-50"
          >

            <Download size={17} />

            Export Report

          </button>

          <button
            onClick={() => window.print()}
            disabled={!data || loading}
            className="flex items-center gap-2 rounded-xl border border-[#BBA989] bg-white/50 px-5 py-3 text-sm hover:bg-white disabled:opacity-50"
          >

            <Printer size={17} />

            Print / Save PDF

          </button>

        </div>

      </section>


      {/* ADVANCED FILTERS */}

      <section className="print-card mt-8 rounded-2xl border border-[#E8E1D5] bg-white p-6">

        <div className="mb-6 flex flex-wrap items-center justify-between gap-4">

          <div className="flex items-center gap-3">

            <SlidersHorizontal

              size={22}

              className="text-[#8C754D]"

            />

            <div>

              <h2 className="font-semibold">

                Executive filters

              </h2>

              <p className="mt-1 text-xs text-[#766E62]">

                Refine historical and simulated
                customer segments.

              </p>

            </div>

          </div>

          <div className="no-print flex gap-2">

            <button
              onClick={() =>
                setFilters({...INITIAL_FILTERS})
              }
              className="rounded-lg border border-[#E0D5C2] px-4 py-2 text-xs hover:bg-[#F4F0E8]"
            >

              Reset filters

            </button>

            <button
              onClick={() =>
                setRefreshKey(key => key + 1)
              }
              aria-label="Refresh dashboard"
              className="rounded-lg bg-[#292724] p-3 text-white"
            >

              <RefreshCw
                size={16}
                className={
                  loading
                    ? 'animate-spin'
                    : ''
                }
              />

            </button>

          </div>

        </div>


        <div className="grid grid-cols-1 gap-4 md:grid-cols-3">

          <Filter
            label="Contract type"
            value={filters.contract}
            options={

              data?.filters.contracts ||

              ['Month-to-month', 'One year', 'Two year']

            }
            onChange={value =>
              updateFilter('contract', value)
            }
          />

          <Filter
            label="Internet service"
            value={filters.internet}
            options={

              data?.filters.internet_services ||

              ['DSL', 'Fiber optic', 'No']

            }
            onChange={value =>
              updateFilter('internet', value)
            }
          />

          <label className="block">

            <span className="mb-2 block text-xs font-semibold text-[#766E62]">

              Customer tenure

            </span>

            <select
              value={`${filters.min_tenure}-${filters.max_tenure}`}
              onChange={event => {

                const [min, max] =

                  event.target.value

                    .split('-')

                    .map(Number)

                setFilters(previous => ({

                  ...previous,

                  min_tenure: min,

                  max_tenure: max

                }))

              }}
              className="w-full rounded-xl border border-[#E0D5C2] bg-[#FAF8F3] px-4 py-3 text-sm"
            >

              {tenureOptions.map(option => (

                <option
                  key={option.label}
                  value={`${option.min}-${option.max}`}
                >

                  {option.label}

                </option>

              ))}

            </select>

          </label>

        </div>

      </section>


      {/* LOADING AND ERROR */}

      {loading && (

        <div className="mt-8 rounded-2xl border border-[#E8E1D5] bg-white p-12 text-center">

          <RefreshCw

            size={30}

            className="mx-auto animate-spin text-[#A38B60]"

          />

          <h2 className="heading-serif mt-5 text-2xl">

            Connecting your intelligence.

          </h2>

          <p className="mt-3 text-sm text-[#766E62]">

            Combining customer analytics,
            risk scores and model performance.

          </p>

        </div>

      )}


      {error && (

        <div className="mt-6 rounded-xl border border-red-200 bg-red-50 p-5 text-sm text-red-700">

          {error}

        </div>

      )}


      {data && !loading && !error && (

        <>


          {/* EXECUTIVE KPI CARDS */}

          <section className="mt-10">

            <p className="text-xs uppercase tracking-[0.18em] text-[#8C754D]">

              Business overview

            </p>

            <h2 className="heading-serif mt-2 text-3xl">

              Your customers, at a glance.

            </h2>

            <div className="mt-6 grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-4">

              <MetricCard
                title="Historical customers"
                value={number(overview.total_customers)}
                description="Historical records matching filters"
                icon={Users}
              />

              <MetricCard
                title="Observed churn rate"
                value={

                  overview.total_customers

                    ? percent(overview.churn_rate)

                    : '—'

                }
                description="Actual historical customer departures"
                icon={Activity}
              />

              <MetricCard
                title="High-risk customers"
                value={number(risk.high_risk)}
                description="Simulated active customers scoring 70% or above"
                icon={ShieldAlert}
              />

              <MetricCard
                title="Weighted revenue exposure"
                value={currency(risk.weighted_revenue_exposure)}
                description="Probability-weighted monthly charges"
                icon={Wallet}
              />

            </div>

          </section>


          {/* ADDITIONAL METRICS */}

          <section className="print-card mt-6 grid grid-cols-2 gap-4 rounded-2xl bg-[#EDE7D9] p-6 lg:grid-cols-4">

            {[

              {

                name: 'Historical retention',

                value: overview.total_customers

                  ? percent(overview.retention_rate)

                  : '—'

              },

              {

                name: 'Simulated active customers',

                value: number(risk.total_customers)

              },

              {

                name: 'Average monthly charge',

                value: overview.total_customers

                  ? currency(overview.average_monthly_charge)

                  : '—'

              },

              {

                name: 'Average model churn score',

                value: risk.total_customers

                  ? percent(risk.average_churn_probability)

                  : '—'

              }

            ].map(item => (

              <div
                key={item.name}
                className="p-3"
              >

                <p className="text-xs text-[#766E62]">

                  {item.name}

                </p>

                <h3 className="mt-3 text-2xl font-semibold">

                  {item.value}

                </h3>

              </div>

            ))}

          </section>


          {/* HISTORICAL AND PREDICTIVE CHARTS */}

          <div className="mt-8 grid grid-cols-1 gap-6 lg:grid-cols-2">

            <ChartCard
              title="Historical churn distribution"
              description="Observed outcomes in the selected historical segment."
            >

              {overview.total_customers === 0 ? (

                <p className="py-20 text-center text-sm text-[#766E62]">

                  No matching historical customers.

                </p>

              ) : (

                <div className="relative h-[290px]">

                  <ResponsiveContainer
                    width="100%"
                    height="100%"
                  >

                    <PieChart>

                      <Pie
                        data={[

                          {

                            name: 'Retained',

                            value:
                              overview.retained_customers

                          },

                          {

                            name: 'Churned',

                            value:
                              overview.churned_customers

                          }

                        ]}
                        dataKey="value"
                        nameKey="name"
                        innerRadius={75}
                        outerRadius={105}
                        paddingAngle={3}
                        stroke="none"
                      >

                        <Cell fill={COLORS.charcoal} />

                        <Cell fill={COLORS.champagne} />

                      </Pie>

                      <Tooltip

                        contentStyle={TOOLTIP_STYLE}

                      />

                    </PieChart>

                  </ResponsiveContainer>

                  <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center">

                    <strong className="text-3xl">

                      {percent(overview.retention_rate)}

                    </strong>

                    <span className="mt-1 text-xs text-[#766E62]">

                      Retained

                    </span>

                  </div>

                </div>

              )}

            </ChartCard>


            <ChartCard
              title="Predicted risk distribution"
              description="Risk bands within the simulated active customer base."
            >

              <div className="h-[290px]">

                <ResponsiveContainer
                  width="100%"
                  height="100%"
                >

                  <BarChart data={risk.risk_distribution}>

                    <CartesianGrid
                      stroke="#EDE7D9"
                      strokeDasharray="3 3"
                      vertical={false}
                    />

                    <XAxis
                      dataKey="name"
                      tick={{fontSize: 12}}
                    />

                    <YAxis
                      allowDecimals={false}
                      tick={{fontSize: 11}}
                    />

                    <Tooltip
                      contentStyle={TOOLTIP_STYLE}
                    />

                    <Bar
                      dataKey="customers"
                      name="Customers"
                      radius={[7,7,0,0]}
                      maxBarSize={70}
                    >

                      {risk.risk_distribution.map(item => (

                        <Cell
                          key={item.name}
                          fill={riskColor(item.name)}
                        />

                      ))}

                    </Bar>

                  </BarChart>

                </ResponsiveContainer>

              </div>

            </ChartCard>

          </div>


          {/* RISK HEATMAP */}

          <div className="mt-6">

            <ChartCard
              title="Customer risk heatmap"
              description="Average predicted churn score across contract and internet service combinations."
            >

              <RiskHeatmap

                heatmap={data.heatmap}

              />

            </ChartCard>

          </div>


          {/* REVENUE AND TENURE ANALYSIS */}

          <div className="mt-6 grid grid-cols-1 gap-6 lg:grid-cols-2">

            <ChartCard
              title="Revenue exposure by contract"
              description="Probability-weighted monthly charges by contract type."
            >

              <div className="h-[310px]">

                <ResponsiveContainer
                  width="100%"
                  height="100%"
                >

                  <BarChart

                    data={data.contract_revenue}

                    layout="vertical"

                  >

                    <CartesianGrid

                      stroke="#EDE7D9"

                      strokeDasharray="3 3"

                      horizontal={false}

                    />

                    <XAxis

                      type="number"

                      tick={{fontSize: 10}}

                      tickFormatter={value =>
                        `$${(value / 1000).toFixed(1)}k`
                      }

                    />

                    <YAxis

                      type="category"

                      dataKey="name"

                      width={105}

                      tick={{fontSize: 10}}

                    />

                    <Tooltip

                      contentStyle={TOOLTIP_STYLE}

                      formatter={value =>
                        currency(value)
                      }

                    />

                    <Bar

                      dataKey="weighted_exposure"

                      name="Weighted exposure"

                      fill={COLORS.gold}

                      radius={[0,7,7,0]}

                      maxBarSize={35}

                    />

                  </BarChart>

                </ResponsiveContainer>

              </div>

            </ChartCard>


            <ChartCard
              title="Risk across customer tenure"
              description="High, moderate and low-risk customers by subscription duration."
            >

              <div className="h-[310px]">

                <ResponsiveContainer
                  width="100%"
                  height="100%"
                >

                  <BarChart data={data.tenure_analysis}>

                    <CartesianGrid

                      stroke="#EDE7D9"

                      strokeDasharray="3 3"

                      vertical={false}

                    />

                    <XAxis

                      dataKey="name"

                      tick={{fontSize: 9}}

                      tickFormatter={value =>
                        value.replace(' months', '')
                      }

                    />

                    <YAxis

                      tick={{fontSize: 11}}

                      allowDecimals={false}

                    />

                    <Tooltip

                      contentStyle={TOOLTIP_STYLE}

                    />

                    <Legend />

                    <Bar

                      dataKey="low_risk"

                      stackId="risk"

                      name="Low"

                      fill={COLORS.low}

                    />

                    <Bar

                      dataKey="moderate_risk"

                      stackId="risk"

                      name="Moderate"

                      fill={COLORS.moderate}

                    />

                    <Bar

                      dataKey="high_risk"

                      stackId="risk"

                      name="High"

                      fill={COLORS.high}

                      radius={[5,5,0,0]}

                    />

                  </BarChart>

                </ResponsiveContainer>

              </div>

            </ChartCard>

          </div>


          {/* CUSTOMER PORTFOLIO SCATTER CHART */}

          <div className="mt-6">

            <ChartCard
              title="Customer portfolio intelligence"
              description={`Monthly charges versus predicted churn score. Showing ${data.portfolio.length} representative plotted records from the selected segment.`}
            >

              <div className="h-[390px]">

                <ResponsiveContainer
                  width="100%"
                  height="100%"
                >

                  <ScatterChart
                    margin={{

                      top: 10,

                      right: 20,

                      bottom: 35,

                      left: 10

                    }}
                  >

                    <CartesianGrid

                      stroke="#EDE7D9"

                      strokeDasharray="3 3"

                    />

                    <XAxis

                      type="number"

                      dataKey="monthly_charge"

                      name="Monthly charge"

                      unit="$"

                      tick={{fontSize: 11}}

                      label={{

                        value: 'Monthly charges (USD)',

                        position: 'bottom'

                      }}

                    />

                    <YAxis

                      type="number"

                      dataKey="churn_probability"

                      name="Churn score"

                      domain={[0,100]}

                      unit="%"

                      tick={{fontSize: 11}}

                    />

                    <ReferenceLine

                      y={70}

                      stroke={COLORS.high}

                      strokeDasharray="5 5"

                    />

                    <ReferenceLine

                      y={30}

                      stroke={COLORS.gold}

                      strokeDasharray="5 5"

                    />

                    <Tooltip
                      content={({active, payload}) => {

                        if (!active || !payload?.length) {

                          return null

                        }

                        const customer =
                          payload[0].payload

                        return (

                          <div className="rounded-xl border border-[#E8E1D5] bg-white p-4 text-xs shadow-sm">

                            <strong>

                              {customer.customer_id}

                            </strong>

                            <p className="mt-2">

                              Monthly charge: {

                                currency(customer.monthly_charge)

                              }

                            </p>

                            <p className="mt-1">

                              Churn score: {

                                percent(customer.churn_probability)

                              }

                            </p>

                            <p className="mt-1">

                              Risk: {customer.risk_level}

                            </p>

                          </div>

                        )

                      }}
                    />

                    <Legend verticalAlign="top" />

                    {['Low', 'Moderate', 'High'].map(level => (

                      <Scatter

                        key={level}

                        name={`${level} risk`}

                        data={

                          data.portfolio.filter(

                            customer =>

                              customer.risk_level === level

                          )

                        }

                        fill={riskColor(level)}

                        fillOpacity={0.65}

                        isAnimationActive={false}

                      />

                    ))}

                  </ScatterChart>

                </ResponsiveContainer>

              </div>

            </ChartCard>

          </div>


          {/* MODEL PERFORMANCE */}

          <section className="print-card mt-8 rounded-2xl border border-[#E8E1D5] bg-white p-7">

            <div className="flex flex-wrap items-center justify-between gap-4">

              <div>

                <p className="text-xs uppercase tracking-widest text-[#8C754D]">

                  Predictive engine

                </p>

                <h2 className="heading-serif mt-3 text-3xl">

                  {model.name}

                </h2>

                <p className="mt-2 text-sm text-[#766E62]">

                  Held-out test performance across {

                    number(model.test_records)

                  } records. Independent of current filters.

                </p>

              </div>

              <BrainCircuit

                size={35}

                strokeWidth={1.4}

                className="text-[#A38B60]"

              />

            </div>


            <div className="mt-7 grid grid-cols-2 gap-4 lg:grid-cols-5">

              {[

                ['Accuracy', percent(model.accuracy * 100)],

                ['Precision', percent(model.precision * 100)],

                ['Recall', percent(model.recall * 100)],

                ['F1 score', model.f1_score.toFixed(4)],

                ['ROC-AUC', model.roc_auc.toFixed(4)]

              ].map(([label, value]) => (

                <div

                  key={label}

                  className="rounded-xl bg-[#F4F0E8] p-5"

                >

                  <p className="text-xs text-[#766E62]">

                    {label}

                  </p>

                  <h3 className="mt-3 text-2xl font-semibold">

                    {value}

                  </h3>

                </div>

              ))}

            </div>

          </section>


          {/* WHAT-IF SIMULATOR */}

          <div className="mt-8">

            <RetentionSimulator summary={risk} />

          </div>


          {/* STRATEGIC INSIGHTS */}

          <section className="mt-10">

            <div className="flex items-center gap-3">

              <Sparkles

                size={24}

                className="text-[#8C754D]"

              />

              <h2 className="heading-serif text-3xl">

                Strategic business insights.

              </h2>

            </div>

            <p className="mt-3 text-sm text-[#766E62]">

              Automatically generated descriptive
              observations for the selected segment.

            </p>

            <div className="mt-6 grid grid-cols-1 gap-5 lg:grid-cols-3">

              {data.insights.map((insight, index) => (

                <div

                  key={insight.title}

                  className="metric-card rounded-2xl border border-[#E8E1D5] bg-white p-6"

                >

                  <p className="text-xs font-semibold text-[#8C754D]">

                    INSIGHT 0{index + 1}

                  </p>

                  <h3 className="mt-4 text-lg font-semibold">

                    {insight.title}

                  </h3>

                  <p className="mt-3 text-sm leading-relaxed text-[#766E62]">

                    {insight.description}

                  </p>

                </div>

              ))}

            </div>

          </section>


          {/* PRIORITY CUSTOMER TABLE */}

          <section className="mt-8 rounded-2xl border border-[#E8E1D5] bg-white p-7">

            <div className="flex items-center gap-3">

              <TrendingUp

                size={24}

                className="text-[#8C754D]"

              />

              <h2 className="heading-serif text-3xl">

                Priority retention opportunities.

              </h2>

            </div>

            <p className="mt-3 text-sm text-[#766E62]">

              Up to ten customers with the highest
              weighted revenue exposure.

            </p>


            <div className="mt-6 overflow-x-auto">

              <table className="w-full whitespace-nowrap text-left text-sm">

                <thead>

                  <tr className="border-b border-[#E8E1D5] bg-[#FAF8F3] text-xs text-[#766E62]">

                    {[

                      'Rank',

                      'Customer ID',

                      'Contract',

                      'Monthly charge',

                      'Churn score',

                      'Risk',

                      'Weighted exposure'

                    ].map(label => (

                      <th
                        key={label}
                        className="px-4 py-4 font-medium"
                      >

                        {label}

                      </th>

                    ))}

                  </tr>

                </thead>

                <tbody>

                  {data.top_customers.map((customer, index) => (

                    <tr

                      key={customer.customer_id}

                      className="border-b border-[#F4F0E8] hover:bg-[#FAF8F3]"

                    >

                      <td className="px-4 py-4 text-[#8C754D]">

                        {String(index + 1).padStart(2,'0')}

                      </td>

                      <td className="px-4 py-4 font-semibold">

                        {customer.customer_id}

                      </td>

                      <td className="px-4 py-4">

                        {customer.contract}

                      </td>

                      <td className="px-4 py-4">

                        {currency(customer.monthly_charge)}

                      </td>

                      <td className="px-4 py-4">

                        {percent(customer.churn_probability)}

                      </td>

                      <td className="px-4 py-4">

                        <span
                          style={{

                            color:

                              customer.risk_level === 'Moderate'

                                ? '#806435'

                                : riskColor(customer.risk_level)

                          }}
                          className="font-semibold"
                        >

                          {customer.risk_level}

                        </span>

                      </td>

                      <td className="px-4 py-4 font-semibold">

                        {currency(customer.weighted_exposure)}

                      </td>

                    </tr>

                  ))}

                </tbody>

              </table>


              {!data.top_customers.length && (

                <p className="py-12 text-center text-sm text-[#766E62]">

                  No customers match the selected filters.

                </p>

              )}

            </div>

          </section>


          {/* METHODOLOGY */}

          <section className="print-card mt-8 rounded-2xl border border-[#E0D5C2] bg-[#F4F0E8] p-6">

            <div className="flex items-center gap-3">

              <ShieldCheck

                size={23}

                className="text-[#8C754D]"

              />

              <h3 className="heading-serif text-xl">

                Responsible executive intelligence

              </h3>

            </div>

            <p className="mt-4 text-sm leading-relaxed text-[#766E62]">

              {data.methodology}

            </p>

            <p className="mt-3 text-sm leading-relaxed text-[#766E62]">

              The scenario simulator and insights
              are decision-support demonstrations.
              They do not establish causal effects
              or guarantee retention outcomes.

            </p>

          </section>

        </>

      )}


      <footer className="mt-14 border-t border-[#E0D5C2] py-7 text-center text-xs text-[#766E62]">

        RetainIQ AI · Executive Intelligence · Version 6.0

      </footer>

    </main>

  )

}
