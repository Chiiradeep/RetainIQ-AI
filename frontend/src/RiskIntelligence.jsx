
import {
  useEffect,
  useMemo,
  useState
} from 'react'

import axios from 'axios'

import {
  Users,
  ShieldAlert,
  Wallet,
  TrendingDown,
  RefreshCw,
  Download,
  Search,
  Sparkles,
  ChevronLeft,
  ChevronRight,
  ShieldCheck,
  SlidersHorizontal
} from 'lucide-react'

import {
  ResponsiveContainer,
  PieChart,
  Pie,
  Cell,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend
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

  low: '#5C7965'

}


const PAGE_SIZE = 12


const currency = (value) =>

  Number(value || 0).toLocaleString(
    'en-US',
    {
      style: 'currency',
      currency: 'USD',
      maximumFractionDigits: 2
    }
  )


const number = (value) =>

  Number(value || 0).toLocaleString()


const riskColor = (risk) =>

  risk === 'High'

    ? COLORS.high

    : risk === 'Moderate'

      ? COLORS.moderate

      : COLORS.low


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
  subtitle,
  icon: Icon
}) {

  return (

    <div className="metric-card rounded-2xl border border-[#E8E1D5] bg-white p-6">

      <div className="flex items-center justify-between gap-3">

        <p className="text-sm font-medium text-[#766E62]">

          {title}

        </p>

        <div className="rounded-xl bg-[#F4F0E8] p-3 text-[#8C754D]">

          <Icon
            size={21}
            strokeWidth={1.7}
          />

        </div>

      </div>

      <h3 className="mt-5 break-words text-2xl font-semibold tracking-tight xl:text-3xl">

        {value}

      </h3>

      <p className="mt-3 text-xs leading-relaxed text-[#766E62]">

        {subtitle}

      </p>

    </div>

  )

}


// =====================================
// CHART CARD
// =====================================

function ChartCard({
  title,
  description,
  children
}) {

  return (

    <div className="min-w-0 rounded-2xl border border-[#E8E1D5] bg-white p-6">

      <h3 className="heading-serif text-2xl">

        {title}

      </h3>

      <p className="mb-6 mt-2 text-sm text-[#766E62]">

        {description}

      </p>

      {children}

    </div>

  )

}


// =====================================
// RISK LABEL
// =====================================

function RiskLabel({ risk }) {

  const styles = {

    High:
      'bg-[#F8E7DB] text-[#985633]',

    Moderate:
      'bg-[#F2E9D7] text-[#806435]',

    Low:
      'bg-[#E6EEE7] text-[#47664F]'

  }

  return (

    <span className={`inline-flex rounded-full px-3 py-1.5 text-xs font-medium ${styles[risk]}`}>

      {risk}

    </span>

  )

}


// =====================================
// MAIN COMPONENT
// =====================================

export default function RiskIntelligence() {

  const [data, setData] =
    useState(null)

  const [loading, setLoading] =
    useState(true)

  const [error, setError] =
    useState('')

  const [risk, setRisk] =
    useState('All')

  const [contract, setContract] =
    useState('All')

  const [search, setSearch] =
    useState('')

  const [sortBy, setSortBy] =
    useState('weighted_exposure')

  const [page, setPage] =
    useState(1)

  const [refreshKey, setRefreshKey] =
    useState(0)


  // =====================================
  // FETCH DASHBOARD DATA
  // =====================================

  useEffect(() => {

    const controller =
      new AbortController()

    setLoading(true)

    setError('')

    setData(null)

    setPage(1)

    // Small debounce for customer search.

    const timer = setTimeout(async () => {

      try {

        const response = await axios.get(

          `${API_URL}/api/risk/dashboard`,

          {

            params: {

              risk,

              contract,

              search

            },

            signal: controller.signal,

            timeout: 30000

          }

        )

        if (!controller.signal.aborted) {

          setData(response.data)

        }

      } catch (err) {

        if (!axios.isCancel(err)) {

          setError(

            typeof err.response?.data?.detail
              === 'string'

              ? err.response.data.detail

              : 'Unable to load risk intelligence. Check the backend terminal.'

          )

        }

      } finally {

        if (!controller.signal.aborted) {

          setLoading(false)

        }

      }

    }, 300)

    return () => {

      clearTimeout(timer)

      controller.abort()

    }

  }, [
    risk,
    contract,
    search,
    refreshKey
  ])


  const summary = data?.summary

  const overall = data?.overall_summary


  // =====================================
  // SORT AND PAGINATE
  // =====================================

  const sortedCustomers = useMemo(() => {

    if (!data) {

      return []

    }

    return [...data.customers].sort(

      (a, b) =>

        Number(b[sortBy]) -
        Number(a[sortBy])

    )

  }, [data, sortBy])


  const totalPages = Math.max(

    1,

    Math.ceil(
      sortedCustomers.length /
      PAGE_SIZE
    )

  )


  const visibleCustomers =
    sortedCustomers.slice(

      (page - 1) * PAGE_SIZE,

      page * PAGE_SIZE

    )


  function resetFilters() {

    setRisk('All')

    setContract('All')

    setSearch('')

    setSortBy('weighted_exposure')

    setPage(1)

  }


  // =====================================
  // CSV EXPORT
  // =====================================

  function exportCSV() {

    if (!sortedCustomers.length) {

      return

    }

    const columns = [

      'customer_id',

      'gender',

      'tenure',

      'contract',

      'internet_service',

      'payment_method',

      'monthly_charge',

      'churn_probability',

      'risk_level',

      'weighted_exposure'

    ]


    function escapeCSV(value) {

      let text = String(value ?? '')

      // Prevent spreadsheet formulas
      // in exported text cells.

      if (

        typeof value === 'string' &&

        /^[=+\-@\t\r\n]/.test(text)

      ) {

        text = "'" + text

      }

      return `"${text.replace(/"/g, '""')}"`

    }


    const rows = sortedCustomers.map(

      (customer) =>

        columns.map(

          (column) =>

            escapeCSV(
              customer[column]
            )

        ).join(',')

    )


    const content = [

      columns.join(','),

      ...rows

    ].join('\r\n')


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
      'RetainIQ_Customer_Risk_Report.csv'

    document.body.appendChild(link)

    link.click()

    link.remove()

    setTimeout(() => {

      URL.revokeObjectURL(url)

    }, 1000)

  }


  const highRiskShare = overall?.total_customers

    ? (
        overall.high_risk /
        overall.total_customers * 100
      ).toFixed(2)

    : '0.00'


  return (

    <main className="fade-in mx-auto max-w-7xl px-5 py-10 md:px-8">


      {/* HERO SECTION */}

      <section className="hero-pattern rounded-[30px] border border-[#E0D5C2] bg-[#EDE7D9] p-8 md:p-12">

        <div className="flex flex-wrap items-center justify-between gap-6">

          <div>

            <p className="text-xs font-semibold uppercase tracking-[0.2em] text-[#8C754D]">

              05 / Risk & Revenue Intelligence

            </p>

            <h1 className="heading-serif mt-4 text-4xl font-medium leading-tight md:text-6xl">

              Protect what matters.

            </h1>

            <p className="mt-5 max-w-xl text-sm leading-relaxed text-[#766E62]">

              Identify vulnerable customers,
              understand revenue exposure
              and prioritize meaningful
              retention opportunities.

            </p>

          </div>

          <div className="rounded-2xl bg-[#292724] p-5 text-[#D6C3A0]">

            <ShieldAlert
              size={42}
              strokeWidth={1.4}
            />

          </div>

        </div>

      </section>


      {/* FILTERS */}

      <section className="mt-8 rounded-2xl border border-[#E8E1D5] bg-white p-6">

        <div className="mb-6 flex flex-wrap items-center justify-between gap-4">

          <div className="flex items-center gap-3">

            <SlidersHorizontal
              size={22}
              className="text-[#8C754D]"
            />

            <div>

              <h2 className="font-semibold">

                Refine customer intelligence

              </h2>

              <p className="mt-1 text-xs text-[#766E62]">

                Explore specific customer segments.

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
              onClick={() => setRefreshKey(
                key => key + 1
              )}
              aria-label="Refresh risk dashboard"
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

          <div>

            <label
              htmlFor="risk-filter"
              className="mb-2 block text-xs font-semibold text-[#766E62]"
            >

              Risk level

            </label>

            <select
              id="risk-filter"
              value={risk}
              onChange={
                event => setRisk(event.target.value)
              }
              className="w-full rounded-xl border border-[#E0D5C2] bg-[#FAF8F3] px-4 py-3 text-sm"
            >

              <option value="All">
                All risk levels
              </option>

              <option value="High">
                High risk
              </option>

              <option value="Moderate">
                Moderate risk
              </option>

              <option value="Low">
                Low risk
              </option>

            </select>

          </div>


          <div>

            <label
              htmlFor="contract-filter"
              className="mb-2 block text-xs font-semibold text-[#766E62]"
            >

              Contract type

            </label>

            <select
              id="contract-filter"
              value={contract}
              onChange={
                event => setContract(event.target.value)
              }
              className="w-full rounded-xl border border-[#E0D5C2] bg-[#FAF8F3] px-4 py-3 text-sm"
            >

              <option value="All">

                All contracts

              </option>

              {[...new Set([

                ...(data?.filters.contracts || [

                  'Month-to-month',
                  'One year',
                  'Two year'

                ]),

                ...(contract !== 'All'
                  ? [contract]
                  : [])

              ])].map(option => (

                <option
                  key={option}
                  value={option}
                >

                  {option}

                </option>

              ))}

            </select>

          </div>


          <div>

            <label
              htmlFor="customer-search"
              className="mb-2 block text-xs font-semibold text-[#766E62]"
            >

              Customer search

            </label>

            <div className="flex items-center gap-3 rounded-xl border border-[#E0D5C2] bg-[#FAF8F3] px-4 py-3">

              <Search
                size={17}
                className="text-[#8C754D]"
              />

              <input
                id="customer-search"
                value={search}
                onChange={
                  event => setSearch(event.target.value)
                }
                placeholder="Enter customer ID..."
                className="w-full bg-transparent text-sm outline-none"
              />

            </div>

          </div>

        </div>

      </section>


      {/* LOADING */}

      {loading && (

        <div className="mt-8 rounded-2xl border border-[#E8E1D5] bg-white p-12 text-center">

          <RefreshCw
            size={30}
            className="mx-auto animate-spin text-[#A38B60]"
          />

          <h2 className="heading-serif mt-5 text-2xl">

            Analyzing customer risk.

          </h2>

          <p className="mt-3 text-sm text-[#766E62]">

            Generating customer-level predictions
            and revenue insights.

          </p>

        </div>

      )}


      {/* ERROR */}

      {error && (

        <div className="mt-6 rounded-xl border border-red-200 bg-red-50 p-5 text-sm text-red-700">

          {error}

        </div>

      )}


      {summary && !loading && !error && (

        <>


          {/* SIMULATION NOTICE */}

          <div className="mt-6 rounded-xl border border-[#E0D5C2] bg-[#F4F0E8] p-4 text-xs leading-relaxed text-[#766E62]">

            Model: <strong>{data.model}</strong>.

            {' '}Historical retained customers are used
            as a simulated active customer base.
            Results are illustrative model scores,
            not live customer forecasts.

            {data.excluded_records > 0 && (

              <span>

                {' '}{data.excluded_records} records
                excluded due to invalid monthly charges.

              </span>

            )}

          </div>


          {/* KPI CARDS */}

          <section className="mt-9">

            <h2 className="heading-serif text-3xl">

              Risk overview.

            </h2>

            <p className="mt-2 text-sm text-[#766E62]">

              Metrics for the currently selected segment.

            </p>

            <div className="mt-6 grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-4">

              <MetricCard
                title="Customers analyzed"
                value={number(
                  summary.total_customers
                )}
                subtitle="Matching customer records"
                icon={Users}
              />

              <MetricCard
                title="High-risk customers"
                value={number(
                  summary.high_risk
                )}
                subtitle="Predicted churn score of 70% or above"
                icon={ShieldAlert}
              />

              <MetricCard
                title="High-risk monthly charges"
                value={currency(
                  summary.high_risk_monthly_charges
                )}
                subtitle="Combined charges of high-risk customers"
                icon={Wallet}
              />

              <MetricCard
                title="Weighted revenue exposure"
                value={currency(
                  summary.weighted_revenue_exposure
                )}
                subtitle="Probability-weighted monthly charges"
                icon={TrendingDown}
              />

            </div>

          </section>


          {/* RISK DISTRIBUTION CARDS */}

          <section className="mt-6 grid grid-cols-1 gap-5 sm:grid-cols-3">

            {summary.risk_distribution.map(item => (

              <div
                key={item.name}
                className="rounded-2xl border border-[#E8E1D5] bg-white p-6"
              >

                <div className="flex items-center justify-between">

                  <RiskLabel risk={item.name} />

                  <span className="text-xs text-[#766E62]">

                    {summary.total_customers

                      ? (
                          item.customers /
                          summary.total_customers * 100
                        ).toFixed(1)

                      : '0.0'

                    }%

                  </span>

                </div>

                <h3 className="mt-5 text-3xl font-semibold">

                  {number(item.customers)}

                </h3>

                <p className="mt-2 text-xs text-[#766E62]">

                  Customers

                </p>

                <div className="mt-5 h-2 overflow-hidden rounded-full bg-[#F4F0E8]">

                  <div
                    className="h-full rounded-full"
                    style={{

                      backgroundColor:
                        riskColor(item.name),

                      width: `${

                        summary.total_customers

                          ? item.customers /
                            summary.total_customers * 100

                          : 0

                      }%`

                    }}
                  />

                </div>

                <p className="mt-5 text-sm font-medium">

                  {currency(
                    item.monthly_charges
                  )}

                </p>

                <p className="mt-1 text-xs text-[#766E62]">

                  Combined monthly charges

                </p>

              </div>

            ))}

          </section>


          {summary.total_customers > 0 && (

            <>


              {/* RISK CHARTS */}

              <section className="mt-6 grid grid-cols-1 gap-6 lg:grid-cols-2">

                <ChartCard
                  title="Customer risk distribution"
                  description="Customer concentration across predicted risk levels."
                >

                  <div className="relative h-[300px]">

                    <ResponsiveContainer
                      width="100%"
                      height="100%"
                    >

                      <PieChart>

                        <Pie
                          data={
                            summary.risk_distribution
                          }
                          dataKey="customers"
                          nameKey="name"
                          innerRadius={80}
                          outerRadius={115}
                          paddingAngle={3}
                          stroke="none"
                        >

                          {summary.risk_distribution.map(item => (

                            <Cell
                              key={item.name}
                              fill={riskColor(item.name)}
                            />

                          ))}

                        </Pie>

                        <Tooltip
                          contentStyle={TOOLTIP_STYLE}
                        />

                      </PieChart>

                    </ResponsiveContainer>

                    <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center">

                      <strong className="text-3xl">

                        {number(
                          summary.total_customers
                        )}

                      </strong>

                      <span className="mt-1 text-xs text-[#766E62]">

                        Customers

                      </span>

                    </div>

                  </div>

                  <div className="flex flex-wrap justify-center gap-5">

                    {summary.risk_distribution.map(item => (

                      <div
                        key={item.name}
                        className="flex items-center gap-2 text-xs text-[#766E62]"
                      >

                        <span
                          className="h-3 w-3 rounded-full"
                          style={{
                            backgroundColor:
                              riskColor(item.name)
                          }}
                        />

                        {item.name}

                      </div>

                    ))}

                  </div>

                </ChartCard>


                <ChartCard
                  title="Revenue exposure by risk"
                  description="Monthly charges compared with probability-weighted exposure."
                >

                  <div className="h-[330px]">

                    <ResponsiveContainer
                      width="100%"
                      height="100%"
                    >

                      <BarChart
                        data={
                          summary.risk_distribution
                        }
                        margin={{
                          left: 15,
                          right: 10
                        }}
                      >

                        <CartesianGrid
                          stroke="#EDE7D9"
                          strokeDasharray="3 3"
                          vertical={false}
                        />

                        <XAxis
                          dataKey="name"
                          tick={{ fontSize: 11 }}
                        />

                        <YAxis
                          width={75}
                          tick={{ fontSize: 11 }}
                          tickFormatter={
                            value => `$${value / 1000}k`
                          }
                        />

                        <Tooltip
                          contentStyle={TOOLTIP_STYLE}
                          formatter={
                            value => currency(value)
                          }
                        />

                        <Legend />

                        <Bar
                          dataKey="monthly_charges"
                          name="Monthly charges"
                          fill={COLORS.charcoal}
                          radius={[6, 6, 0, 0]}
                        />

                        <Bar
                          dataKey="weighted_exposure"
                          name="Weighted exposure"
                          fill={COLORS.champagne}
                          radius={[6, 6, 0, 0]}
                        />

                      </BarChart>

                    </ResponsiveContainer>

                  </div>

                </ChartCard>

              </section>


              {/* CONTRACT ANALYSIS */}

              <section className="mt-6">

                <ChartCard
                  title="Revenue exposure by contract"
                  description="Compare probability-weighted monthly charges across subscription types."
                >

                  <div className="h-[300px]">

                    <ResponsiveContainer
                      width="100%"
                      height="100%"
                    >

                      <BarChart
                        data={
                          data.contract_analysis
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
                          tick={{ fontSize: 11 }}
                          tickFormatter={
                            value => `$${value / 1000}k`
                          }
                        />

                        <YAxis
                          type="category"
                          dataKey="name"
                          width={120}
                          tick={{ fontSize: 11 }}
                        />

                        <Tooltip
                          contentStyle={TOOLTIP_STYLE}
                          formatter={
                            value => currency(value)
                          }
                        />

                        <Bar
                          dataKey="weighted_exposure"
                          name="Weighted exposure"
                          fill={COLORS.gold}
                          maxBarSize={35}
                          radius={[0, 7, 7, 0]}
                        />

                      </BarChart>

                    </ResponsiveContainer>

                  </div>

                </ChartCard>

              </section>

            </>

          )}


          {/* BUSINESS INTELLIGENCE */}

          <section className="mt-8 rounded-[28px] bg-[#292724] p-8 text-[#FAF8F3]">

            <div className="flex items-center gap-3 text-[#D6C3A0]">

              <Sparkles size={24} />

              <span className="text-xs uppercase tracking-[0.18em]">

                Business intelligence

              </span>

            </div>

            <h2 className="heading-serif mt-4 text-3xl">

              Retention starts with awareness.

            </h2>

            <p className="mt-3 text-sm text-[#C5BDB0]">

              Overview of the full simulated customer base.

            </p>

            <div className="mt-7 grid grid-cols-1 gap-4 md:grid-cols-3">

              <div className="rounded-xl border border-white/10 bg-white/5 p-6">

                <p className="text-xs text-[#D6C3A0]">

                  High-risk concentration

                </p>

                <h3 className="mt-4 text-3xl font-semibold">

                  {highRiskShare}%

                </h3>

                <p className="mt-3 text-xs leading-relaxed text-[#C5BDB0]">

                  {number(overall.high_risk)} customers
                  exceed our initial high-risk threshold.

                </p>

              </div>


              <div className="rounded-xl border border-white/10 bg-white/5 p-6">

                <p className="text-xs text-[#D6C3A0]">

                  Total monthly charges

                </p>

                <h3 className="mt-4 text-3xl font-semibold">

                  {currency(
                    overall.total_monthly_charges
                  )}

                </h3>

                <p className="mt-3 text-xs leading-relaxed text-[#C5BDB0]">

                  Combined monthly charges across the
                  simulated active customer base.

                </p>

              </div>


              <div className="rounded-xl border border-white/10 bg-white/5 p-6">

                <p className="text-xs text-[#D6C3A0]">

                  Average churn score

                </p>

                <h3 className="mt-4 text-3xl font-semibold">

                  {overall.average_churn_probability}%

                </h3>

                <p className="mt-3 text-xs leading-relaxed text-[#C5BDB0]">

                  Average model-estimated probability,
                  not an observed future churn rate.

                </p>

              </div>

            </div>

          </section>


          {/* CUSTOMER PRIORITY TABLE */}

          <section className="mt-10 rounded-2xl border border-[#E8E1D5] bg-white p-6">

            <div className="flex flex-wrap items-center justify-between gap-5">

              <div>

                <h2 className="heading-serif text-3xl">

                  Customer priority list.

                </h2>

                <p className="mt-2 text-sm text-[#766E62]">

                  {number(sortedCustomers.length)}
                  {' '}matching customer records.

                </p>

              </div>

              <button
                onClick={exportCSV}
                disabled={!sortedCustomers.length}
                className="flex items-center gap-3 rounded-xl bg-[#292724] px-5 py-3 text-sm text-white hover:bg-[#48433B] disabled:opacity-50"
              >

                <Download size={17} />

                Export CSV

              </button>

            </div>


            <div className="mt-6 flex flex-wrap items-center justify-between gap-3">

              <p className="text-xs text-[#766E62]">

                Sort customers by:

              </p>

              <select
                aria-label="Sort customer priority list"
                value={sortBy}
                onChange={event => {

                  setSortBy(event.target.value)

                  setPage(1)

                }}
                className="rounded-lg border border-[#E0D5C2] bg-[#FAF8F3] px-4 py-3 text-sm"
              >

                <option value="weighted_exposure">

                  Revenue exposure

                </option>

                <option value="churn_probability">

                  Churn probability

                </option>

                <option value="monthly_charge">

                  Monthly charges

                </option>

                <option value="tenure">

                  Customer tenure

                </option>

              </select>

            </div>


            <div className="mt-6 overflow-x-auto">

              <table className="w-full whitespace-nowrap text-left text-sm">

                <thead>

                  <tr className="border-b border-[#E8E1D5] bg-[#FAF8F3] text-xs text-[#766E62]">

                    {[

                      'Customer ID',

                      'Contract',

                      'Tenure',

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

                  {visibleCustomers.map(customer => (

                    <tr
                      key={customer.customer_id}
                      className="border-b border-[#F4F0E8] hover:bg-[#FAF8F3]"
                    >

                      <td className="px-4 py-5 font-semibold">

                        {customer.customer_id}

                      </td>

                      <td className="px-4 py-5">

                        {customer.contract}

                      </td>

                      <td className="px-4 py-5 text-[#766E62]">

                        {customer.tenure ?? '—'} mo

                      </td>

                      <td className="px-4 py-5">

                        {currency(
                          customer.monthly_charge
                        )}

                      </td>

                      <td className="px-4 py-5">

                        <div className="flex items-center gap-3">

                          <div className="h-1.5 w-16 overflow-hidden rounded-full bg-[#EDE7D9]">

                            <div
                              className="h-full rounded-full"
                              style={{

                                width:
                                  `${customer.churn_probability}%`,

                                backgroundColor:
                                  riskColor(customer.risk_level)

                              }}
                            />

                          </div>

                          <span>

                            {customer.churn_probability.toFixed(2)}%

                          </span>

                        </div>

                      </td>

                      <td className="px-4 py-5">

                        <RiskLabel
                          risk={customer.risk_level}
                        />

                      </td>

                      <td className="px-4 py-5 font-semibold text-[#8C754D]">

                        {currency(
                          customer.weighted_exposure
                        )}

                      </td>

                    </tr>

                  ))}

                </tbody>

              </table>


              {!visibleCustomers.length && (

                <div className="py-12 text-center text-sm text-[#766E62]">

                  No customers match your filters.

                </div>

              )}

            </div>


            {/* PAGINATION */}

            <div className="mt-6 flex flex-wrap items-center justify-between gap-4">

              <p className="text-xs text-[#766E62]">

                Showing {

                  sortedCustomers.length

                    ? (page - 1) * PAGE_SIZE + 1

                    : 0

                } to {

                  Math.min(
                    page * PAGE_SIZE,
                    sortedCustomers.length
                  )

                } of {

                  number(sortedCustomers.length)

                } customers

              </p>

              <div className="flex items-center gap-3">

                <button
                  aria-label="Previous page"
                  disabled={page <= 1}
                  onClick={
                    () => setPage(p => p - 1)
                  }
                  className="rounded-lg border border-[#E0D5C2] p-2 disabled:opacity-30"
                >

                  <ChevronLeft size={18} />

                </button>

                <span className="text-xs font-medium">

                  {page} / {totalPages}

                </span>

                <button
                  aria-label="Next page"
                  disabled={page >= totalPages}
                  onClick={
                    () => setPage(p => p + 1)
                  }
                  className="rounded-lg border border-[#E0D5C2] p-2 disabled:opacity-30"
                >

                  <ChevronRight size={18} />

                </button>

              </div>

            </div>

          </section>


          {/* RESPONSIBLE AI NOTICE */}

          <section className="mt-8 rounded-2xl border border-[#E0D5C2] bg-[#F4F0E8] p-6">

            <div className="flex items-center gap-3">

              <ShieldCheck
                size={23}
                className="text-[#8C754D]"
              />

              <h3 className="heading-serif text-xl">

                Responsible revenue intelligence

              </h3>

            </div>

            <p className="mt-4 text-sm leading-relaxed text-[#766E62]">

              This dashboard uses historical customer
              records and uncalibrated model probabilities.
              Weighted revenue exposure is an illustrative
              prioritization metric, not a guaranteed loss
              or a time-specific revenue forecast.
              Real-world decisions require current data,
              probability calibration and business validation.

            </p>

          </section>

        </>

      )}


      <footer className="mt-14 border-t border-[#E0D5C2] py-7 text-center text-xs text-[#766E62]">

        RetainIQ AI · Risk & Revenue Intelligence · Version 5.0

      </footer>

    </main>

  )

}
