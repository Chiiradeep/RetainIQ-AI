
import {
  useEffect,
  useMemo,
  useState
} from 'react'

import axios from 'axios'

import {
  Users,
  Activity,
  Wallet,
  ShieldAlert,
  BrainCircuit,
  Download,
  Search,
  Sparkles,
  RefreshCw,
  ShieldCheck,
  ChevronLeft,
  ChevronRight,
  ArrowUpRight,
  Clock,
  TrendingUp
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
  Legend,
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
  low: '#5C7965'
}

const TOOLTIP_STYLE = {
  borderRadius: '12px',
  border: '1px solid #E8E1D5',
  backgroundColor: '#FFFFFF',
  fontSize: '12px'
}

const PAGE_SIZE = 12

const number = value =>
  Number(value ?? 0).toLocaleString()

const percent = value =>
  value === null || value === undefined
    ? 'Unavailable'
    : `${Number(value).toFixed(2)}%`

const money = value =>
  Number(value ?? 0).toLocaleString(
    'en-US',
    {
      style: 'currency',
      currency: 'USD',
      maximumFractionDigits: 2
    }
  )

const riskColor = risk =>
  COLORS[risk.toLowerCase()] || COLORS.gold


// =====================================
// REUSABLE COMPONENTS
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

        <p className="text-sm text-[#766E62]">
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


function ChartCard({
  title,
  description,
  children
}) {

  return (
    <section className="min-w-0 rounded-2xl border border-[#E8E1D5] bg-white p-6">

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
// GROUP ANALYSIS CHART
// =====================================

function SegmentChart({
  data,
  dataKey,
  currency = false
}) {

  return (
    <div className="h-[290px]">

      <ResponsiveContainer
        width="100%"
        height="100%"
      >

        <BarChart
          data={data}
          layout="vertical"
        >

          <CartesianGrid
            stroke="#EDE7D9"
            strokeDasharray="3 3"
            horizontal={false}
          />

          <XAxis
            type="number"
            domain={
              currency
                ? [0, 'auto']
                : [0, 100]
            }
            tick={{ fontSize: 10 }}
            tickFormatter={value =>
              currency
                ? `$${Number(value).toLocaleString()}`
                : `${value}%`
            }
          />

          <YAxis
            type="category"
            dataKey="name"
            width={110}
            tick={{ fontSize: 11 }}
          />

          <Tooltip
            contentStyle={TOOLTIP_STYLE}
            formatter={value =>
              currency
                ? money(value)
                : percent(value)
            }
          />

          <Bar
            dataKey={dataKey}
            name={
              currency
                ? 'Weighted exposure'
                : 'Average churn score'
            }
            fill={COLORS.gold}
            radius={[0, 7, 7, 0]}
            maxBarSize={38}
          />

        </BarChart>

      </ResponsiveContainer>

    </div>
  )
}


// =====================================
// MAIN PREDICTIVE DASHBOARD
// =====================================

export default function DiscoveryResults({
  data,
  file,
  mapping,
  safeClean
}) {

  const [riskFilter, setRiskFilter] =
    useState('All')

  const [contractFilter, setContractFilter] =
    useState('All')

  const [search, setSearch] =
    useState('')

  const [sortBy, setSortBy] =
    useState('weighted_exposure')

  const [page, setPage] =
    useState(1)

  const [selected, setSelected] =
    useState(null)

  const [explanation, setExplanation] =
    useState(null)

  const [explaining, setExplaining] =
    useState(false)

  const [explanationError, setExplanationError] =
    useState('')

  const [retryKey, setRetryKey] =
    useState(0)


  const summary = data.summary


  // =====================================
  // CUSTOMER FILTERING AND SORTING
  // =====================================

  const filtered = useMemo(() => {

    return data.customers
      .filter(customer => {

        const matchRisk =
          riskFilter === 'All' ||
          customer.risk_level === riskFilter

        const matchContract =
          contractFilter === 'All' ||
          customer.contract === contractFilter

        const matchSearch =
          String(customer.customer_id)
            .toLowerCase()
            .includes(
              search.toLowerCase().trim()
            )

        return (
          matchRisk &&
          matchContract &&
          matchSearch
        )

      })
      .sort(
        (a, b) => b[sortBy] - a[sortBy]
      )

  }, [
    data,
    riskFilter,
    contractFilter,
    search,
    sortBy
  ])


  const totalPages = Math.max(
    1,
    Math.ceil(filtered.length / PAGE_SIZE)
  )

  const currentPage = Math.min(
    page,
    totalPages
  )

  const visibleCustomers = filtered.slice(
    (currentPage - 1) * PAGE_SIZE,
    currentPage * PAGE_SIZE
  )


  function resetFilters() {

    setRiskFilter('All')
    setContractFilter('All')
    setSearch('')
    setSortBy('weighted_exposure')
    setPage(1)

  }


  // =====================================
  // CUSTOM SHAP REQUEST
  // =====================================

  useEffect(() => {

    if (selected === null) return

    const controller =
      new AbortController()

    setExplaining(true)
    setExplanation(null)
    setExplanationError('')

    axios.post(

      `${API_URL}/api/discovery/explain/${selected.row_index}`,

      file,

      {
        headers: {
          'Content-Type': 'text/csv'
        },

        params: {
          mapping: JSON.stringify(mapping),
          safe_clean: safeClean,
          confirmed: true
        },

        signal: controller.signal,
        timeout: 120000
      }

    )
      .then(response => {

        if (!controller.signal.aborted) {
          setExplanation(response.data)
        }

      })
      .catch(error => {

        if (!controller.signal.aborted) {

          setExplanationError(
            typeof error.response?.data?.detail === 'string'
              ? error.response.data.detail
              : 'Unable to generate the SHAP explanation.'
          )

        }

      })
      .finally(() => {

        if (!controller.signal.aborted) {
          setExplaining(false)
        }

      })

    return () => controller.abort()

  }, [
    selected,
    file,
    mapping,
    safeClean,
    retryKey
  ])


  // =====================================
  // CSV EXPORT
  // =====================================

  function exportPredictions() {

    if (!filtered.length) return

    const headers = [
      'Customer ID',
      'Original row number',
      'Tenure',
      'Contract',
      'Internet service',
      'Monthly charge (USD)',
      'Churn probability (%)',
      'Retention probability (%)',
      'Risk level',
      'Prediction',
      'Weighted exposure (USD)',
      'Actual churn'
    ]

    const rows = [
      headers,

      ...filtered.map(customer => [
        customer.customer_id,
        customer.row_index + 1,
        customer.tenure,
        customer.contract,
        customer.internet_service,
        customer.monthly_charge,
        customer.churn_probability,
        customer.retention_probability,
        customer.risk_level,
        customer.prediction,
        customer.weighted_exposure,
        customer.actual_churn ?? ''
      ])
    ]


    function escapeCell(value) {

      let text = String(value ?? '')

      if (
        typeof value === 'string' &&
        /^[\s]*[=+\-@]/.test(text)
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
    link.download = 'RetainIQ_Custom_Predictions.csv'

    document.body.appendChild(link)
    link.click()
    link.remove()

    setTimeout(
      () => URL.revokeObjectURL(url),
      1000
    )

  }


  const shap = explanation?.explanation


  return (

    <div className="fade-in space-y-8">


      {/* ANALYSIS HERO */}

      <section className="rounded-[28px] bg-[#292724] p-8 text-[#FAF8F3]">

        <div className="flex flex-wrap items-center justify-between gap-5">

          <div>

            <p className="text-xs uppercase tracking-[0.2em] text-[#D6C3A0]">
              Custom predictive intelligence
            </p>

            <h2 className="heading-serif mt-4 text-3xl md:text-4xl">
              Your customer intelligence report.
            </h2>

            <p className="mt-3 break-all text-sm text-[#C5BDB0]">
              Dataset: {file.name}
            </p>

            <p className="mt-2 text-sm text-[#C5BDB0]">
              Predictive model: {data.model}
            </p>

          </div>

          <div className="rounded-2xl border border-white/10 bg-white/5 p-5 text-[#D6C3A0]">
            <BrainCircuit size={38} strokeWidth={1.4} />
          </div>

        </div>

        <p className="mt-6 text-xs leading-relaxed text-[#C5BDB0]">
          {number(summary.total_customers)} customer records scored.
          {' '}{data.repaired_values} values repaired using the
          approved cleaning rule.
          Results below relate only to your uploaded dataset.
        </p>

      </section>


      {/* KPI CARDS */}

      <section className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-4">

        <MetricCard
          title="Customers analyzed"
          value={number(summary.total_customers)}
          description="All validated uploaded records"
          icon={Users}
        />

        <MetricCard
          title="Average churn score"
          value={percent(summary.average_churn_probability)}
          description="Mean predicted churn probability"
          icon={Activity}
        />

        <MetricCard
          title="High-risk customers"
          value={number(summary.high_risk)}
          description="Model scores of at least 70%"
          icon={ShieldAlert}
        />

        <MetricCard
          title="Weighted exposure"
          value={money(summary.weighted_revenue_exposure)}
          description="Probability-weighted monthly charges"
          icon={Wallet}
        />

      </section>


      {/* SECONDARY METRICS */}

      <section className="grid grid-cols-2 gap-4 rounded-2xl bg-[#EDE7D9] p-6 lg:grid-cols-4">

        {[
          [
            'Average tenure',
            `${summary.average_tenure} months`
          ],
          [
            'Average monthly charge',
            money(summary.average_monthly_charge)
          ],
          [
            'Total monthly charges',
            money(summary.total_monthly_charges)
          ],
          [
            'Observed churn rate',
            percent(summary.observed_churn_rate)
          ]
        ].map(([label, value]) => (

          <div key={label} className="p-2">

            <p className="text-xs text-[#766E62]">
              {label}
            </p>

            <h3 className="mt-3 break-words text-xl font-semibold">
              {value}
            </h3>

          </div>

        ))}

      </section>


      {/* RISK DISTRIBUTION */}

      <section className="grid grid-cols-1 gap-6 lg:grid-cols-2">

        <ChartCard
          title="Customer risk distribution"
          description="Model-based segmentation of your uploaded customer records."
        >

          <div className="relative h-[285px]">

            <ResponsiveContainer
              width="100%"
              height="100%"
            >

              <PieChart>

                <Pie
                  data={summary.risk_distribution}
                  dataKey="customers"
                  nameKey="name"
                  innerRadius={70}
                  outerRadius={105}
                  paddingAngle={2}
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
                {number(summary.total_customers)}
              </strong>

              <span className="mt-1 text-xs text-[#766E62]">
                Customers
              </span>

            </div>

          </div>

          <div className="flex flex-wrap justify-center gap-4">

            {summary.risk_distribution.map(item => (

              <div
                key={item.name}
                className="flex items-center gap-2 text-xs"
              >

                <span
                  className="h-3 w-3 rounded-full"
                  style={{
                    backgroundColor: riskColor(item.name)
                  }}
                />

                {item.name}: {number(item.customers)}

              </div>

            ))}

          </div>

        </ChartCard>


        <ChartCard
          title="Risk across contracts"
          description="Average churn scores by customer contract type."
        >

          <SegmentChart
            data={data.contract_analysis}
            dataKey="average_risk"
          />

        </ChartCard>

      </section>


      {/* INTERNET AND REVENUE */}

      <section className="grid grid-cols-1 gap-6 lg:grid-cols-2">

        <ChartCard
          title="Internet service intelligence"
          description="Compare average predicted churn scores across service types."
        >

          <SegmentChart
            data={data.internet_analysis}
            dataKey="average_risk"
          />

        </ChartCard>


        <ChartCard
          title="Revenue exposure by contract"
          description="Probability-weighted monthly charges within each segment."
        >

          <SegmentChart
            data={data.contract_analysis}
            dataKey="weighted_exposure"
            currency
          />

        </ChartCard>

      </section>


      {/* TENURE INTELLIGENCE */}

      <ChartCard
        title="Customer lifecycle intelligence"
        description="Risk segmentation across subscription tenure groups."
      >

        <div className="h-[320px]">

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
                tick={{ fontSize: 10 }}
                tickFormatter={value =>
                  value.replace(' months', '')
                }
              />

              <YAxis
                allowDecimals={false}
                tick={{ fontSize: 11 }}
              />

              <Tooltip
                contentStyle={TOOLTIP_STYLE}
              />

              <Legend />

              <Bar
                dataKey="low_risk"
                stackId="risk"
                name="Low risk"
                fill={COLORS.low}
              />

              <Bar
                dataKey="moderate_risk"
                stackId="risk"
                name="Moderate risk"
                fill={COLORS.moderate}
              />

              <Bar
                dataKey="high_risk"
                stackId="risk"
                name="High risk"
                fill={COLORS.high}
                radius={[5, 5, 0, 0]}
              />

            </BarChart>

          </ResponsiveContainer>

        </div>

      </ChartCard>


      {/* OPTIONAL LABEL ANALYSIS */}

      <section className="rounded-2xl border border-[#E8E1D5] bg-white p-7">

        <div className="flex items-center gap-3">

          <Activity
            size={24}
            className="text-[#8C754D]"
          />

          <h2 className="heading-serif text-2xl">
            Historical outcome comparison
          </h2>

        </div>

        {data.evaluation ? (

          <>

            <p className="mt-3 text-sm text-[#766E62]">
              Valid churn labels were detected.
              Compare model predictions with the recorded outcomes.
            </p>

            <div className="mt-6 grid grid-cols-2 gap-4 lg:grid-cols-5">

              {[
                [
                  'Accuracy',
                  percent(data.evaluation.accuracy * 100)
                ],
                [
                  'Precision',
                  percent(data.evaluation.precision * 100)
                ],
                [
                  'Recall',
                  percent(data.evaluation.recall * 100)
                ],
                [
                  'F1 score',
                  data.evaluation.f1_score.toFixed(4)
                ],
                [
                  'ROC-AUC',
                  data.evaluation.roc_auc === null
                    ? 'Unavailable'
                    : data.evaluation.roc_auc.toFixed(4)
                ]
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

            <p className="mt-5 text-xs text-[#766E62]">
              {data.evaluation.notice}
            </p>

          </>

        ) : (

          <div className="mt-5 rounded-xl bg-[#F4F0E8] p-5 text-sm leading-relaxed text-[#766E62]">

            This dataset does not contain valid historical churn labels.
            Predictions remain available, but observed churn rates and
            uploaded-label evaluation metrics cannot be calculated.

          </div>

        )}

      </section>


      {/* AUTOMATIC INSIGHTS */}

      <section>

        <div className="flex items-center gap-3">

          <Sparkles
            size={24}
            className="text-[#8C754D]"
          />

          <h2 className="heading-serif text-3xl">
            Insights from your data.
          </h2>

        </div>

        <div className="mt-6 grid grid-cols-1 gap-5 lg:grid-cols-3">

          {data.insights.map((item, index) => (

            <div
              key={item.title}
              className="metric-card rounded-2xl border border-[#E8E1D5] bg-white p-6"
            >

              <p className="text-xs font-semibold tracking-wider text-[#8C754D]">
                INSIGHT 0{index + 1}
              </p>

              <h3 className="mt-4 text-lg font-semibold">
                {item.title}
              </h3>

              <p className="mt-3 text-sm leading-relaxed text-[#766E62]">
                {item.description}
              </p>

            </div>

          ))}

        </div>

      </section>


      {/* CUSTOMER PREDICTION TABLE */}

      <section className="rounded-2xl border border-[#E8E1D5] bg-white p-6">

        <div className="flex flex-wrap items-center justify-between gap-4">

          <div>

            <h2 className="heading-serif text-3xl">
              Individual customer predictions.
            </h2>

            <p className="mt-2 text-sm text-[#766E62]">
              Search, filter and explain your customer risk scores.
            </p>

          </div>

          <button
            onClick={exportPredictions}
            disabled={!filtered.length}
            className="flex items-center gap-2 rounded-xl bg-[#292724] px-5 py-3 text-sm text-white disabled:opacity-50"
          >

            <Download size={17} />
            Export Predictions

          </button>

        </div>


        <div className="mt-6 grid grid-cols-1 gap-3 md:grid-cols-4">

          <div className="flex items-center gap-2 rounded-xl border border-[#E0D5C2] bg-[#FAF8F3] px-3 py-3">

            <Search
              size={17}
              className="text-[#8C754D]"
            />

            <input
              value={search}
              aria-label="Search customer ID"
              placeholder="Customer ID..."
              onChange={event => {
                setSearch(event.target.value)
                setPage(1)
              }}
              className="w-full bg-transparent text-sm outline-none"
            />

          </div>

          <select
            aria-label="Risk filter"
            value={riskFilter}
            onChange={event => {
              setRiskFilter(event.target.value)
              setPage(1)
            }}
            className="rounded-xl border border-[#E0D5C2] bg-[#FAF8F3] px-3 py-3 text-sm"
          >

            {['All', 'High', 'Moderate', 'Low'].map(level => (

              <option key={level} value={level}>
                {level === 'All'
                  ? 'All risk levels'
                  : `${level} risk`}
              </option>

            ))}

          </select>

          <select
            aria-label="Contract filter"
            value={contractFilter}
            onChange={event => {
              setContractFilter(event.target.value)
              setPage(1)
            }}
            className="rounded-xl border border-[#E0D5C2] bg-[#FAF8F3] px-3 py-3 text-sm"
          >

            <option value="All">All contracts</option>

            {data.contract_analysis.map(group => (

              <option key={group.name} value={group.name}>
                {group.name}
              </option>

            ))}

          </select>

          <select
            aria-label="Sort customer records"
            value={sortBy}
            onChange={event => {
              setSortBy(event.target.value)
              setPage(1)
            }}
            className="rounded-xl border border-[#E0D5C2] bg-[#FAF8F3] px-3 py-3 text-sm"
          >

            <option value="weighted_exposure">
              Highest revenue exposure
            </option>

            <option value="churn_probability">
              Highest churn score
            </option>

            <option value="monthly_charge">
              Highest monthly charge
            </option>

            <option value="tenure">
              Highest tenure
            </option>

          </select>

        </div>


        <div className="mt-4 flex flex-wrap items-center justify-between gap-3">

          <p className="text-xs text-[#766E62]">
            {number(filtered.length)} matching customer records.
            Export includes all filtered rows.
          </p>

          <button
            onClick={resetFilters}
            className="rounded-lg border border-[#E0D5C2] px-4 py-2 text-xs hover:bg-[#F4F0E8]"
          >
            Reset filters
          </button>

        </div>


        <div className="mt-6 overflow-x-auto">

          <table className="w-full whitespace-nowrap text-left text-sm">

            <thead className="bg-[#FAF8F3] text-xs text-[#766E62]">

              <tr>

                {[
                  'Customer ID',
                  'Contract',
                  'Monthly charge',
                  'Churn score',
                  'Risk',
                  'Exposure',
                  'Explanation'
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
                  key={customer.row_index}
                  className={`border-b border-[#F4F0E8] hover:bg-[#FAF8F3] ${
                    selected?.row_index === customer.row_index
                      ? 'bg-[#F4F0E8]'
                      : ''
                  }`}
                >

                  <td className="px-4 py-5 font-semibold">
                    {customer.customer_id}
                  </td>

                  <td className="px-4 py-5">
                    {customer.contract}
                  </td>

                  <td className="px-4 py-5">
                    {money(customer.monthly_charge)}
                  </td>

                  <td className="px-4 py-5">

                    <div className="w-24">

                      <span className="text-xs font-semibold">
                        {percent(customer.churn_probability)}
                      </span>

                      <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-[#EDE7D9]">

                        <div
                          className="h-full rounded-full"
                          style={{
                            width: `${customer.churn_probability}%`,
                            backgroundColor: riskColor(
                              customer.risk_level
                            )
                          }}
                        />

                      </div>

                    </div>

                  </td>

                  <td className="px-4 py-5">
                    <RiskBadge risk={customer.risk_level} />
                  </td>

                  <td className="px-4 py-5 font-medium">
                    {money(customer.weighted_exposure)}
                  </td>

                  <td className="px-4 py-5">

                    <button
                      onClick={() => {

                        setSelected(customer)

                        setExplanation(null)
                        setExplanationError('')
                        setRetryKey(key => key + 1)

                        setTimeout(() => {

                          document
                            .getElementById('custom-shap')
                            ?.scrollIntoView({
                              behavior: 'smooth'
                            })

                        }, 100)

                      }}
                      className="flex items-center gap-2 rounded-lg border border-[#E0D5C2] px-3 py-2 text-xs hover:bg-[#EDE7D9]"
                    >

                      Explain
                      <ArrowUpRight size={14} />

                    </button>

                  </td>

                </tr>

              ))}

            </tbody>

          </table>

          {!visibleCustomers.length && (

            <p className="py-12 text-center text-sm text-[#766E62]">
              No customers match your current filters.
            </p>

          )}

        </div>


        <div className="mt-6 flex flex-wrap items-center justify-between gap-3">

          <p className="text-xs text-[#766E62]">
            Page {currentPage} of {totalPages}
          </p>

          <div className="flex gap-2">

            <button
              aria-label="Previous page"
              disabled={currentPage === 1}
              onClick={() =>
                setPage(currentPage - 1)
              }
              className="rounded-lg border border-[#E0D5C2] p-3 disabled:opacity-30"
            >
              <ChevronLeft size={17} />
            </button>

            <button
              aria-label="Next page"
              disabled={currentPage >= totalPages}
              onClick={() =>
                setPage(currentPage + 1)
              }
              className="rounded-lg border border-[#E0D5C2] p-3 disabled:opacity-30"
            >
              <ChevronRight size={17} />
            </button>

          </div>

        </div>

      </section>


      {/* INDIVIDUAL SHAP */}

      <section
        id="custom-shap"
        className="scroll-mt-8 rounded-2xl border border-[#E8E1D5] bg-white p-7"
      >

        <div className="flex items-center gap-3">

          <BrainCircuit
            size={26}
            className="text-[#8C754D]"
          />

          <h2 className="heading-serif text-3xl">
            Custom explainable intelligence.
          </h2>

        </div>

        {!selected && (

          <div className="py-14 text-center">

            <Sparkles
              size={38}
              strokeWidth={1}
              className="mx-auto text-[#A38B60]"
            />

            <p className="mt-4 text-sm text-[#766E62]">
              Select Explain beside any customer to understand
              their individual churn prediction.
            </p>

          </div>

        )}

        {selected && (

          <div className="mt-6 flex flex-wrap items-center justify-between gap-4 rounded-xl bg-[#F4F0E8] p-5">

            <div>

              <p className="text-xs text-[#766E62]">
                Selected customer
              </p>

              <h3 className="mt-2 break-all text-lg font-semibold">
                {selected.customer_id}
              </h3>

            </div>

            <RiskBadge risk={selected.risk_level} />

          </div>

        )}

        {explaining && (

          <div className="py-12 text-center">

            <RefreshCw className="mx-auto animate-spin text-[#A38B60]" />

            <p className="mt-4 text-sm text-[#766E62]">
              Calculating individual SHAP contributions...
            </p>

          </div>

        )}

        {explanationError && (

          <div className="mt-5 rounded-xl bg-red-50 p-5 text-sm text-red-700">

            <p>{explanationError}</p>

            <button
              onClick={() => setRetryKey(key => key + 1)}
              className="mt-3 rounded-lg border border-red-200 px-4 py-2"
            >
              Retry explanation
            </button>

          </div>

        )}

        {shap && !explaining && (

          <>

            <div className="mt-6 grid grid-cols-2 gap-4 lg:grid-cols-4">

              {[
                [
                  'Baseline probability',
                  percent(shap.baseline_probability)
                ],
                [
                  'Positive contributions',
                  `+${Number(shap.positive_contribution).toFixed(2)} pp`
                ],
                [
                  'Negative contributions',
                  `${Number(shap.negative_contribution).toFixed(2)} pp`
                ],
                [
                  'Explained churn score',
                  percent(shap.explained_probability)
                ]
              ].map(([label, value]) => (

                <div
                  key={label}
                  className="rounded-xl bg-[#F4F0E8] p-5"
                >

                  <p className="text-xs text-[#766E62]">
                    {label}
                  </p>

                  <h3 className="mt-3 text-xl font-semibold">
                    {value}
                  </h3>

                </div>

              ))}

            </div>


            <div className="mt-8">

              <h3 className="heading-serif text-2xl">
                Factors behind this prediction
              </h3>

              <p className="mt-2 text-sm text-[#766E62]">
                Top 10 feature contributions, measured in
                probability percentage points.
              </p>

              <div className="mt-6 h-[420px]">

                <ResponsiveContainer
                  width="100%"
                  height="100%"
                >

                  <BarChart
                    data={shap.contributions.slice(0, 10)}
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
                      tick={{ fontSize: 10 }}
                    />

                    <YAxis
                      type="category"
                      dataKey="label"
                      width={125}
                      tick={{ fontSize: 11 }}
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

                      {shap.contributions
                        .slice(0, 10)
                        .map(item => (

                          <Cell
                            key={item.feature}
                            fill={
                              item.contribution >= 0
                                ? COLORS.high
                                : COLORS.low
                            }
                          />

                        ))}

                    </Bar>

                  </BarChart>

                </ResponsiveContainer>

              </div>

            </div>


            <div className="grid grid-cols-1 gap-5 md:grid-cols-2">

              {[
                {
                  name: 'Primary risk drivers',
                  items: shap.contributions
                    .filter(item => item.contribution > 0)
                    .slice(0, 5),
                  color: '#985633'
                },
                {
                  name: 'Protective factors',
                  items: shap.contributions
                    .filter(item => item.contribution < 0)
                    .slice(0, 5),
                  color: '#5C7965'
                }
              ].map(group => (

                <div
                  key={group.name}
                  className="rounded-xl border border-[#E8E1D5] p-5"
                >

                  <h4
                    className="font-semibold"
                    style={{ color: group.color }}
                  >
                    {group.name}
                  </h4>

                  {group.items.length ? (

                    group.items.map(item => (

                      <div
                        key={item.feature}
                        className="mt-4 flex justify-between gap-3 border-b border-[#F4F0E8] pb-3 text-sm"
                      >

                        <div>

                          <p className="font-medium">
                            {item.label}
                          </p>

                          <p className="mt-1 text-xs text-[#766E62]">
                            Value: {String(item.value ?? '')}
                          </p>

                        </div>

                        <strong
                          style={{ color: group.color }}
                        >
                          {item.contribution > 0 ? '+' : ''}
                          {Number(item.contribution).toFixed(2)} pp
                        </strong>

                      </div>

                    ))

                  ) : (

                    <p className="mt-4 text-xs text-[#766E62]">
                      No contributions in this category.
                    </p>

                  )}

                </div>

              ))}

            </div>


            <div className="mt-6 rounded-xl bg-[#F4F0E8] p-5">

              <p className="text-sm font-medium">
                Prediction reconstruction
              </p>

              <p className="mt-3 text-xs leading-relaxed text-[#766E62]">

                Baseline: {percent(shap.baseline_probability)}
                {' '}· Positive: {shap.positive_contribution} pp
                {' '}· Negative: {shap.negative_contribution} pp
                {' '}· Reconstructed: {percent(shap.reconstructed_probability)}

              </p>

              <p className="mt-2 text-xs text-[#766E62]">

                SHAP additivity error:
                {' '}{Number(shap.additivity_error).toFixed(6)} pp

              </p>

            </div>

            <p className="mt-5 text-xs leading-relaxed text-[#766E62]">
              {explanation.notice}
            </p>

          </>

        )}

      </section>


      {/* RESPONSIBLE MODEL USE */}

      <section className="rounded-2xl border border-[#E0D5C2] bg-[#F4F0E8] p-6">

        <div className="flex items-center gap-3">

          <ShieldCheck
            size={24}
            className="text-[#8C754D]"
          />

          <h3 className="heading-serif text-xl">
            Responsible predictive intelligence
          </h3>

        </div>

        <p className="mt-4 text-sm leading-relaxed text-[#766E62]">
          {data.methodology}
        </p>

        <p className="mt-3 text-xs leading-relaxed text-[#766E62]">

          Dashboard summaries describe the full uploaded dataset.
          Customer table filters affect the table and its CSV export.
          Schema validation does not guarantee model accuracy on
          new populations.

        </p>

      </section>


    </div>
  )
}
