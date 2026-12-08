
import { useEffect, useState } from 'react'
import axios from 'axios'

import {
  Users,
  Activity,
  Clock,
  DollarSign,
  RefreshCw,
  SlidersHorizontal,
  Sparkles,
  Database,
  ShieldCheck,
  BarChart3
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
  LineChart,
  Line
} from 'recharts'


const API_URL =
  import.meta.env.VITE_API_URL ||
  'http://127.0.0.1:8000'


const COLORS = {
  charcoal: '#292724',
  champagne: '#D6C3A0',
  gold: '#A38B60',
  cream: '#EDE7D9',
  muted: '#766E62',
  green: '#5C7965'
}


const INITIAL_FILTERS = {
  contract: 'All',
  gender: 'All',
  internet: 'All',
  payment: 'All'
}


const TOOLTIP_STYLE = {
  borderRadius: '12px',
  border: '1px solid #E8E1D5',
  backgroundColor: '#FFFFFF',
  color: '#292724',
  fontSize: '12px'
}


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
          <Icon size={20} strokeWidth={1.7} />
        </div>

      </div>

      <h3 className="mt-5 text-3xl font-semibold tracking-tight">
        {value}
      </h3>

      <p className="mt-3 text-xs text-[#766E62]">
        {subtitle}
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

    <div className="min-w-0 rounded-2xl border border-[#E8E1D5] bg-white p-6">

      <h3 className="heading-serif text-xl font-medium">
        {title}
      </h3>

      <p className="mb-6 mt-2 text-sm text-[#766E62]">
        {description}
      </p>

      {children}

    </div>

  )
}


function FilterField({
  label,
  value,
  options,
  onChange
}) {

  return (

    <div>

      <label className="mb-2 block text-xs font-semibold text-[#766E62]">
        {label}
      </label>

      <select
        value={value}
        onChange={(event) =>
          onChange(event.target.value)
        }
        className="w-full rounded-xl border border-[#E0D5C2] bg-[#FAF8F3] px-4 py-3 text-sm text-[#292724] outline-none focus:border-[#A38B60]"
      >

        <option value="All">
          All
        </option>

        {options.map((option) => (

          <option
            key={option}
            value={option}
          >
            {option}
          </option>

        ))}

      </select>

    </div>

  )
}


function ChurnRateChart({
  data,
  horizontal = false
}) {

  return (

    <div className="h-[290px] w-full">

      <ResponsiveContainer
        width="100%"
        height="100%"
      >

        <BarChart
          data={data}
          layout={horizontal
            ? 'vertical'
            : 'horizontal'}
          margin={{
            top: 15,
            right: 15,
            bottom: 15,
            left: 0
          }}
        >

          <CartesianGrid
            strokeDasharray="3 3"
            stroke="#EDE7D9"
            vertical={horizontal}
            horizontal={!horizontal}
          />

          {horizontal ? (

            <>
              <XAxis
                type="number"
                domain={[0, 100]}
                unit="%"
                tick={{ fontSize: 11 }}
                stroke="#766E62"
              />

              <YAxis
                type="category"
                dataKey="name"
                width={110}
                tick={{ fontSize: 10 }}
                stroke="#766E62"
              />
            </>

          ) : (

            <>
              <XAxis
                dataKey="name"
                tick={{ fontSize: 10 }}
                stroke="#766E62"
                interval={0}
              />

              <YAxis
                domain={[0, 100]}
                unit="%"
                tick={{ fontSize: 11 }}
                stroke="#766E62"
              />
            </>

          )}

          <Tooltip
            contentStyle={TOOLTIP_STYLE}
            formatter={(value) => [
              `${Number(value).toFixed(2)}%`,
              'Churn rate'
            ]}
          />

          <Bar
            dataKey="churn_rate"
            fill={COLORS.gold}
            radius={horizontal
              ? [0, 7, 7, 0]
              : [7, 7, 0, 0]}
            maxBarSize={55}
          />

        </BarChart>

      </ResponsiveContainer>

    </div>

  )
}


export default function Analytics() {

  const [data, setData] = useState(null)

  const [options, setOptions] = useState({
    contracts: [],
    genders: [],
    internet_services: [],
    payment_methods: []
  })

  const [filters, setFilters] = useState(
    INITIAL_FILTERS
  )

  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [refreshKey, setRefreshKey] = useState(0)


  // Load filter options

  useEffect(() => {

    axios.get(`${API_URL}/api/filters`)
      .then((response) => {
        setOptions(response.data)
      })
      .catch(() => {
        // The analytics request handles
        // connection errors separately.
      })

  }, [refreshKey])


  // Load analytics whenever filters change

  useEffect(() => {

    const controller = new AbortController()

    setLoading(true)
    setError('')
    setData(null)

    axios.get(
      `${API_URL}/api/analytics`,
      {
        params: filters,
        signal: controller.signal,
        timeout: 15000
      }
    )

      .then((response) => {

        setData(response.data)

      })

      .catch((err) => {

        if (!axios.isCancel(err)) {

          setError(
            typeof err.response?.data?.detail
              === 'string'
              ? err.response.data.detail
              : 'Unable to load analytics. Check your FastAPI backend.'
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

    setFilters((previous) => ({
      ...previous,
      [key]: value
    }))

  }


  function resetFilters() {

    setFilters({ ...INITIAL_FILTERS })

  }


  const overview = data?.overview

  const quality = data?.quality


  return (

    <div className="fade-in">


      {/* Analytics header */}

      <section className="hero-pattern rounded-[30px] border border-[#E0D5C2] bg-[#EDE7D9] p-8 md:p-12">

        <div className="flex flex-wrap items-center justify-between gap-5">

          <div>

            <p className="text-xs font-semibold uppercase tracking-[0.2em] text-[#8C754D]">
              02 / Customer Intelligence
            </p>

            <h1 className="heading-serif mt-4 text-4xl font-medium md:text-6xl">
              Customer analytics.
            </h1>

            <p className="mt-4 max-w-xl text-sm leading-relaxed text-[#766E62]">
              Explore customer behavior, identify churn
              patterns and uncover opportunities to
              strengthen customer retention.
            </p>

          </div>

          <div className="rounded-2xl bg-[#292724] p-5 text-[#D6C3A0]">

            <BarChart3
              size={38}
              strokeWidth={1.3}
            />

          </div>

        </div>

      </section>


      {/* Interactive filters */}

      <section className="mt-8 rounded-2xl border border-[#E8E1D5] bg-white p-6">

        <div className="mb-6 flex flex-wrap items-center justify-between gap-3">

          <div className="flex items-center gap-3">

            <SlidersHorizontal
              size={20}
              className="text-[#8C754D]"
            />

            <div>

              <h2 className="font-semibold">
                Customer segments
              </h2>

              <p className="mt-1 text-xs text-[#766E62]">
                Refine your analytics using filters.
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
                setRefreshKey((key) => key + 1)
              }
              aria-label="Refresh analytics"
              className="rounded-lg bg-[#292724] p-2 text-white hover:bg-[#48433B]"
            >

              <RefreshCw
                size={17}
                className={loading
                  ? 'animate-spin'
                  : ''}
              />

            </button>

          </div>

        </div>


        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">

          <FilterField
            label="Contract type"
            value={filters.contract}
            options={options.contracts}
            onChange={(value) =>
              updateFilter('contract', value)}
          />

          <FilterField
            label="Gender"
            value={filters.gender}
            options={options.genders}
            onChange={(value) =>
              updateFilter('gender', value)}
          />

          <FilterField
            label="Internet service"
            value={filters.internet}
            options={options.internet_services}
            onChange={(value) =>
              updateFilter('internet', value)}
          />

          <FilterField
            label="Payment method"
            value={filters.payment}
            options={options.payment_methods}
            onChange={(value) =>
              updateFilter('payment', value)}
          />

        </div>

      </section>


      {/* Loading and error states */}

      {loading && (

        <div className="mt-8 rounded-2xl border border-[#E8E1D5] bg-white p-12 text-center">

          <RefreshCw
            size={26}
            className="mx-auto animate-spin text-[#A38B60]"
          />

          <p className="mt-4 text-sm text-[#766E62]">
            Analyzing customer data...
          </p>

        </div>

      )}


      {error && (

        <div className="mt-6 rounded-xl border border-red-200 bg-red-50 p-5 text-sm text-red-700">
          {error}
        </div>

      )}


      {overview && !loading && (

        <>

          {/* KPI metrics */}

          <section className="mt-10">

            <h2 className="heading-serif mb-5 text-3xl">
              Segment overview
            </h2>

            <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-4">

              <MetricCard
                title="Total customers"
                value={overview.total_customers.toLocaleString()}
                subtitle="Customers matching filters"
                icon={Users}
              />

              <MetricCard
                title="Churn rate"
                value={overview.total_customers
                  ? `${overview.churn_rate}%`
                  : '—'}
                subtitle="Observed customer churn"
                icon={Activity}
              />

              <MetricCard
                title="Average tenure"
                value={overview.total_customers
                  ? `${overview.average_tenure} mo`
                  : '—'}
                subtitle="Subscription duration"
                icon={Clock}
              />

              <MetricCard
                title="Monthly charges"
                value={overview.total_customers
                  ? `$${overview.average_monthly_charge.toFixed(2)}`
                  : '—'}
                subtitle="Average charge per customer"
                icon={DollarSign}
              />

            </div>

          </section>


          {overview.total_customers === 0 ? (

            <div className="mt-6 rounded-2xl border border-[#E8E1D5] bg-white p-10 text-center">

              <h3 className="heading-serif text-2xl">
                No matching customers
              </h3>

              <p className="mt-3 text-sm text-[#766E62]">
                Try changing or resetting your filters.
              </p>

            </div>

          ) : (

            <>

              {/* Contract and internet charts */}

              <section className="mt-10">

                <p className="text-xs font-semibold uppercase tracking-[0.18em] text-[#8C754D]">
                  Behavioral analysis
                </p>

                <h2 className="heading-serif mt-2 text-3xl">
                  Understanding churn patterns.
                </h2>

                <div className="mt-6 grid grid-cols-1 gap-6 lg:grid-cols-2">

                  <ChartCard
                    title="Churn by contract"
                    description="Observed churn rate for each contract type."
                  >

                    <ChurnRateChart
                      data={data.contract_analysis}
                    />

                  </ChartCard>


                  <ChartCard
                    title="Internet service analysis"
                    description="Churn percentage across internet service categories."
                  >

                    <ChurnRateChart
                      data={data.internet_analysis}
                    />

                  </ChartCard>


                  {/* Gender analysis */}

                  <ChartCard
                    title="Customer demographics"
                    description="Retained and churned customers by gender."
                  >

                    <div className="h-[290px]">

                      <ResponsiveContainer
                        width="100%"
                        height="100%"
                      >

                        <BarChart
                          data={data.gender_analysis}
                        >

                          <CartesianGrid
                            strokeDasharray="3 3"
                            stroke="#EDE7D9"
                            vertical={false}
                          />

                          <XAxis
                            dataKey="name"
                            tick={{ fontSize: 12 }}
                          />

                          <YAxis
                            tick={{ fontSize: 11 }}
                            allowDecimals={false}
                          />

                          <Tooltip
                            contentStyle={TOOLTIP_STYLE}
                          />

                          <Legend />

                          <Bar
                            dataKey="retained"
                            name="Retained"
                            fill={COLORS.charcoal}
                            radius={[6, 6, 0, 0]}
                            maxBarSize={45}
                          />

                          <Bar
                            dataKey="churned"
                            name="Churned"
                            fill={COLORS.champagne}
                            radius={[6, 6, 0, 0]}
                            maxBarSize={45}
                          />

                        </BarChart>

                      </ResponsiveContainer>

                    </div>

                  </ChartCard>


                  {/* Senior citizen analysis */}

                  <ChartCard
                    title="Age-group analysis"
                    description="Churn rates for senior and non-senior customers."
                  >

                    <ChurnRateChart
                      data={data.senior_analysis}
                    />

                  </ChartCard>


                  {/* Payment method analysis */}

                  <ChartCard
                    title="Payment method analysis"
                    description="Observed churn rates across billing methods."
                  >

                    <ChurnRateChart
                      data={data.payment_analysis}
                      horizontal
                    />

                  </ChartCard>


                  {/* Monthly charges */}

                  <ChartCard
                    title="Monthly charge comparison"
                    description="Average monthly charges by churn status."
                  >

                    <div className="h-[290px]">

                      <ResponsiveContainer
                        width="100%"
                        height="100%"
                      >

                        <BarChart
                          data={
                            data.monthly_charge_analysis
                              .filter(
                                (item) =>
                                  item.customers > 0
                              )
                          }
                        >

                          <CartesianGrid
                            strokeDasharray="3 3"
                            stroke="#EDE7D9"
                            vertical={false}
                          />

                          <XAxis
                            dataKey="name"
                            tick={{ fontSize: 12 }}
                          />

                          <YAxis
                            unit="$"
                            tick={{ fontSize: 11 }}
                          />

                          <Tooltip
                            contentStyle={TOOLTIP_STYLE}
                            formatter={(value) => [
                              `$${Number(value).toFixed(2)}`,
                              'Average charge'
                            ]}
                          />

                          <Bar
                            dataKey="average_charge"
                            radius={[7, 7, 0, 0]}
                            maxBarSize={80}
                          >

                            {data.monthly_charge_analysis
                              .filter(
                                (item) =>
                                  item.customers > 0
                              )
                              .map((entry) => (

                                <Cell
                                  key={entry.name}
                                  fill={
                                    entry.name === 'Retained'
                                      ? COLORS.charcoal
                                      : COLORS.champagne
                                  }
                                />

                              ))}

                          </Bar>

                        </BarChart>

                      </ResponsiveContainer>

                    </div>

                  </ChartCard>

                </div>

              </section>


              {/* Tenure analysis */}

              <section className="mt-6">

                <ChartCard
                  title="Customer loyalty & tenure"
                  description="Observed churn rate across customer subscription durations, in months."
                >

                  <div className="h-[320px]">

                    <ResponsiveContainer
                      width="100%"
                      height="100%"
                    >

                      <LineChart
                        data={data.tenure_analysis}
                        margin={{
                          top: 15,
                          right: 20,
                          bottom: 10,
                          left: 0
                        }}
                      >

                        <CartesianGrid
                          strokeDasharray="3 3"
                          stroke="#EDE7D9"
                        />

                        <XAxis
                          dataKey="name"
                          tick={{ fontSize: 11 }}
                          stroke="#766E62"
                        />

                        <YAxis
                          domain={[0, 100]}
                          unit="%"
                          tick={{ fontSize: 11 }}
                          stroke="#766E62"
                        />

                        <Tooltip
                          contentStyle={TOOLTIP_STYLE}
                          formatter={(value) => [
                            `${Number(value).toFixed(2)}%`,
                            'Churn rate'
                          ]}
                        />

                        <Line
                          type="linear"
                          dataKey="churn_rate"
                          stroke={COLORS.gold}
                          strokeWidth={3}
                          dot={{
                            r: 5,
                            fill: COLORS.charcoal,
                            stroke: '#FFFFFF',
                            strokeWidth: 2
                          }}
                          activeDot={{ r: 8 }}
                        />

                      </LineChart>

                    </ResponsiveContainer>

                  </div>

                </ChartCard>

              </section>


              {/* Customer retention distribution */}

              <section className="mt-6 grid grid-cols-1 gap-6 lg:grid-cols-2">

                <ChartCard
                  title="Customer distribution"
                  description="Customer retention within the selected segment."
                >

                  <div className="relative h-[260px]">

                    <ResponsiveContainer
                      width="100%"
                      height="100%"
                    >

                      <PieChart>

                        <Pie
                          data={[
                            {
                              name: 'Retained',
                              value: overview.retained_customers
                            },
                            {
                              name: 'Churned',
                              value: overview.churned_customers
                            }
                          ]}
                          dataKey="value"
                          nameKey="name"
                          innerRadius={70}
                          outerRadius={100}
                          paddingAngle={2}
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
                        {overview.retention_rate}%
                      </strong>

                      <span className="mt-1 text-xs text-[#766E62]">
                        Retention rate
                      </span>

                    </div>

                  </div>

                  <div className="flex justify-center gap-6 text-xs text-[#766E62]">

                    <span>
                      ● Retained: {overview.retained_customers.toLocaleString()}
                    </span>

                    <span className="text-[#8C754D]">
                      ● Churned: {overview.churned_customers.toLocaleString()}
                    </span>

                  </div>

                </ChartCard>


                {/* Contract statistics table */}

                <ChartCard
                  title="Contract breakdown"
                  description="Detailed customer counts and observed churn rates."
                >

                  <div className="overflow-x-auto">

                    <table className="w-full text-left text-sm">

                      <thead>

                        <tr className="border-b border-[#E8E1D5] text-xs text-[#766E62]">

                          <th className="px-2 py-3">
                            Contract
                          </th>

                          <th className="px-2 py-3 text-right">
                            Total
                          </th>

                          <th className="px-2 py-3 text-right">
                            Churned
                          </th>

                          <th className="px-2 py-3 text-right">
                            Rate
                          </th>

                        </tr>

                      </thead>

                      <tbody>

                        {data.contract_analysis.map(
                          (item) => (

                            <tr
                              key={item.name}
                              className="border-b border-[#F4F0E8]"
                            >

                              <td className="px-2 py-4">
                                {item.name}
                              </td>

                              <td className="px-2 py-4 text-right">
                                {item.total.toLocaleString()}
                              </td>

                              <td className="px-2 py-4 text-right">
                                {item.churned.toLocaleString()}
                              </td>

                              <td className="px-2 py-4 text-right font-semibold text-[#8C754D]">
                                {item.churn_rate}%
                              </td>

                            </tr>

                          )
                        )}

                      </tbody>

                    </table>

                  </div>

                </ChartCard>

              </section>

            </>

          )}


          {/* Automated business insights */}

          <section className="mt-12 rounded-[28px] bg-[#292724] p-8 text-[#FAF8F3]">

            <div className="flex items-center gap-3">

              <Sparkles
                size={23}
                className="text-[#D6C3A0]"
              />

              <span className="text-xs font-semibold uppercase tracking-[0.18em] text-[#D6C3A0]">
                Data intelligence
              </span>

            </div>

            <h2 className="heading-serif mt-4 text-3xl">
              What your data reveals.
            </h2>

            <p className="mt-3 text-sm text-[#C5BDB0]">
              Automatically calculated observations
              based on the selected customer segment.
            </p>

            <div className="mt-7 grid grid-cols-1 gap-4 md:grid-cols-2">

              {data.insights.map(
                (insight, index) => (

                  <div
                    key={insight.title}
                    className="rounded-2xl border border-white/10 bg-white/5 p-6"
                  >

                    <span className="text-xs text-[#D6C3A0]">
                      INSIGHT 0{index + 1}
                    </span>

                    <h3 className="mt-3 text-lg font-semibold">
                      {insight.title}
                    </h3>

                    <p className="mt-3 text-sm leading-relaxed text-[#D6CFC3]">
                      {insight.description}
                    </p>

                  </div>

                )
              )}

            </div>

            <p className="mt-6 text-xs leading-relaxed text-[#C5BDB0]">
              These are descriptive, rule-based observations,
              not causal conclusions or ML predictions.
              Segment comparisons use groups with at least
              20 customers where applicable.
            </p>

          </section>


          {/* Dataset quality */}

          {quality && (

            <section className="mt-10">

              <div className="flex items-center gap-3">

                <ShieldCheck
                  size={23}
                  className="text-[#8C754D]"
                />

                <h2 className="heading-serif text-3xl">
                  Dataset quality
                </h2>

              </div>

              <p className="mt-3 text-sm text-[#766E62]">
                Quality assessment of the complete dataset,
                independent of the selected filters.
              </p>

              <div className="mt-6 grid grid-cols-2 gap-4 md:grid-cols-4">

                {[
                  {
                    label: 'Original records',
                    value: quality.total_rows
                  },
                  {
                    label: 'Cleaned records',
                    value: quality.cleaned_rows
                  },
                  {
                    label: 'Original missing values',
                    value: quality.missing_values
                  },
                  {
                    label: 'Remaining missing values',
                    value: quality.remaining_missing_values
                  },
                  {
                    label: 'Duplicate rows',
                    value: quality.duplicate_rows
                  },
                  {
                    label: 'Removed rows',
                    value: quality.removed_rows
                  },
                  {
                    label: 'Dataset columns',
                    value: quality.total_columns
                  },
                  {
                    label: 'Missing total charges',
                    value: quality.missing_total_charges
                  }

                ].map((item) => (

                  <div
                    key={item.label}
                    className="rounded-xl border border-[#E8E1D5] bg-white p-5"
                  >

                    <Database
                      size={17}
                      className="text-[#A38B60]"
                    />

                    <p className="mt-3 text-xs text-[#766E62]">
                      {item.label}
                    </p>

                    <h3 className="mt-2 text-2xl font-semibold">
                      {item.value.toLocaleString()}
                    </h3>

                  </div>

                ))}

              </div>

            </section>

          )}

        </>

      )}

    </div>

  )
}
