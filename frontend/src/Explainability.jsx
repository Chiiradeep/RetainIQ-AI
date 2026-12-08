
import { useEffect, useState } from 'react'
import axios from 'axios'

import {
  BrainCircuit,
  Sparkles,
  Globe,
  UserRound,
  RefreshCw,
  ArrowUpRight,
  ArrowDownRight,
  ShieldCheck,
  Database,
  Target,
  Lightbulb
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
  champagne: '#D6C3A0',
  gold: '#A38B60',
  muted: '#766E62',
  green: '#5C7965',
  risk: '#B47751'
}


const TOOLTIP_STYLE = {
  borderRadius: '12px',
  border: '1px solid #E8E1D5',
  backgroundColor: '#FFFFFF',
  fontSize: '12px'
}


function getError(error, fallback) {

  return typeof error.response?.data?.detail
    === 'string'

    ? error.response.data.detail

    : fallback

}


function signed(value) {

  return `${value > 0 ? '+' : ''}${
    Number(value).toFixed(2)
  }`

}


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


function MetricCard({
  title,
  value,
  description
}) {

  return (

    <div className="metric-card rounded-2xl border border-[#E8E1D5] bg-white p-6">

      <p className="text-sm text-[#766E62]">

        {title}

      </p>

      <h3 className="mt-4 text-3xl font-semibold">

        {value}

      </h3>

      <p className="mt-3 text-xs text-[#766E62]">

        {description}

      </p>

    </div>

  )

}


function FactorCard({
  title,
  items,
  positive
}) {

  const Icon = positive
    ? ArrowUpRight
    : ArrowDownRight

  const color = positive
    ? COLORS.risk
    : COLORS.green

  return (

    <div className="rounded-2xl border border-[#E8E1D5] bg-white p-6">

      <div className="flex items-center gap-3">

        <div
          style={{
            color,
            backgroundColor: `${color}15`
          }}
          className="rounded-xl p-3"
        >

          <Icon size={22} />

        </div>

        <h3 className="heading-serif text-xl">

          {title}

        </h3>

      </div>

      <div className="mt-5 space-y-4">

        {items.length === 0 && (

          <p className="text-sm text-[#766E62]">

            No significant factors
            in this direction.

          </p>

        )}

        {items.map((item) => (

          <div
            key={item.feature}
            className="flex items-center justify-between gap-4 border-b border-[#F4F0E8] pb-4"
          >

            <div>

              <p className="text-sm font-medium">

                {item.label}

              </p>

              <p className="mt-1 text-xs text-[#766E62]">

                {String(item.value)}

              </p>

            </div>

            <strong
              style={{ color }}
              className="whitespace-nowrap text-sm"
            >

              {signed(item.contribution)} pp

            </strong>

          </div>

        ))}

      </div>

    </div>

  )

}


export default function Explainability() {

  const [tab, setTab] =
    useState('global')

  const [globalData, setGlobalData] =
    useState(null)

  const [schema, setSchema] =
    useState([])

  const [form, setForm] =
    useState({})

  const [result, setResult] =
    useState(null)

  const [loadingGlobal, setLoadingGlobal] =
    useState(false)

  const [loadingSchema, setLoadingSchema] =
    useState(true)

  const [explaining, setExplaining] =
    useState(false)

  const [globalError, setGlobalError] =
    useState('')

  const [schemaError, setSchemaError] =
    useState('')

  const [localError, setLocalError] =
    useState('')

  const [showAll, setShowAll] =
    useState(false)


  async function loadSchema() {

    setLoadingSchema(true)
    setSchemaError('')

    try {

      const response = await axios.get(

        `${API_URL}/api/ml/schema`,

        { timeout: 15000 }

      )

      const fields =
        response.data.features

      setSchema(fields)

      const defaults = {}

      fields.forEach((field) => {

        defaults[field.name] =
          field.default

      })

      setForm(defaults)

      setResult(null)

    } catch (error) {

      setSchemaError(

        getError(
          error,
          'Unable to load customer fields.'
        )

      )

    } finally {

      setLoadingSchema(false)

    }

  }


  useEffect(() => {

    loadSchema()

  }, [])


  async function loadGlobal() {

    setLoadingGlobal(true)
    setGlobalError('')

    try {

      const response = await axios.get(

        `${API_URL}/api/explain/global`,

        { timeout: 300000 }

      )

      setGlobalData(response.data)

    } catch (error) {

      setGlobalError(

        getError(
          error,
          'Unable to calculate global SHAP values. Check the backend terminal.'
        )

      )

    } finally {

      setLoadingGlobal(false)

    }

  }


  function updateField(name, value) {

    setForm((previous) => ({

      ...previous,

      [name]: value

    }))

    setResult(null)
    setLocalError('')

  }


  function resetForm() {

    const defaults = {}

    schema.forEach((field) => {

      defaults[field.name] =
        field.default

    })

    setForm(defaults)
    setResult(null)
    setLocalError('')

  }


  async function explain(event) {

    event.preventDefault()

    setExplaining(true)
    setLocalError('')
    setResult(null)

    try {

      const response = await axios.post(

        `${API_URL}/api/explain/customer`,

        { customer: form },

        { timeout: 120000 }

      )

      setResult(response.data)

    } catch (error) {

      setLocalError(

        getError(
          error,
          'Unable to explain this prediction. Check the backend.'
        )

      )

    } finally {

      setExplaining(false)

    }

  }


  const visibleFeatures = globalData

    ? showAll

      ? globalData.features

      : globalData.features.slice(0, 12)

    : []


  return (

    <main className="fade-in mx-auto max-w-7xl px-5 py-10 md:px-8">


      {/* HERO */}

      <section className="hero-pattern rounded-[30px] border border-[#E0D5C2] bg-[#EDE7D9] p-8 md:p-12">

        <div className="flex flex-wrap items-center justify-between gap-6">

          <div>

            <p className="text-xs font-semibold uppercase tracking-[0.2em] text-[#8C754D]">

              04 / Explainable Intelligence

            </p>

            <h1 className="heading-serif mt-4 max-w-4xl text-4xl font-medium leading-tight md:text-6xl">

              Clarity behind every prediction.

            </h1>

            <p className="mt-5 max-w-xl text-sm leading-relaxed text-[#766E62]">

              Move beyond black-box predictions.
              Understand the customer characteristics
              that influence our machine learning model.

            </p>

          </div>

          <div className="rounded-2xl bg-[#292724] p-5 text-[#D6C3A0]">

            <BrainCircuit
              size={42}
              strokeWidth={1.4}
            />

          </div>

        </div>

      </section>


      {/* NAVIGATION */}

      <div className="mt-8 flex flex-wrap gap-3">

        {[

          {
            id: 'global',
            label: 'Global Intelligence',
            icon: Globe
          },

          {
            id: 'customer',
            label: 'Customer Explanation',
            icon: UserRound
          }

        ].map(({
          id,
          label,
          icon: Icon
        }) => (

          <button
            key={id}
            onClick={() => setTab(id)}
            className={`flex items-center gap-2 rounded-xl px-5 py-3 text-sm font-medium ${

              tab === id

                ? 'bg-[#292724] text-white'

                : 'border border-[#E0D5C2] bg-white text-[#766E62] hover:bg-[#EDE7D9]'

            }`}
          >

            <Icon size={18} />

            {label}

          </button>

        ))}

      </div>


      {/* GLOBAL INTELLIGENCE */}

      {tab === 'global' && (

        <>

          <section className="mt-8 rounded-2xl border border-[#E8E1D5] bg-white p-7">

            <div className="flex flex-wrap items-center justify-between gap-5">

              <div>

                <h2 className="heading-serif text-3xl">

                  What influences the model?

                </h2>

                <p className="mt-3 max-w-xl text-sm leading-relaxed text-[#766E62]">

                  Calculate the average absolute SHAP
                  contribution for each customer feature
                  using sampled held-out test records.

                </p>

              </div>

              <button
                onClick={loadGlobal}
                disabled={loadingGlobal}
                className="flex items-center gap-3 rounded-xl bg-[#292724] px-6 py-4 text-sm font-medium text-white hover:bg-[#48433B] disabled:opacity-50"
              >

                {loadingGlobal

                  ? <RefreshCw
                      size={18}
                      className="animate-spin"
                    />

                  : <Sparkles size={18} />

                }

                {loadingGlobal

                  ? 'Calculating SHAP...'

                  : globalData

                    ? 'Reload Importance'

                    : 'Generate Global Insights'

                }

              </button>

            </div>

          </section>


          {loadingGlobal && (

            <div className="mt-6 rounded-2xl border border-[#E8E1D5] bg-white p-12 text-center">

              <RefreshCw
                size={30}
                className="mx-auto animate-spin text-[#A38B60]"
              />

              <h3 className="heading-serif mt-5 text-2xl">

                Analyzing model behavior.

              </h3>

              <p className="mt-3 text-sm text-[#766E62]">

                Computing approximate SHAP
                contributions across sampled customers.

              </p>

            </div>

          )}


          {globalError && (

            <div className="mt-6 rounded-xl border border-red-200 bg-red-50 p-5 text-sm text-red-700">

              {globalError}

            </div>

          )}


          {globalData && !loadingGlobal && (

            <>

              <div className="mt-8 grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-4">

                <MetricCard
                  title="Selected model"
                  value={globalData.model}
                  description="Model from Milestone 3"
                />

                <MetricCard
                  title="Explained customers"
                  value={globalData.sample_size}
                  description="Held-out test sample"
                />

                <MetricCard
                  title="Background records"
                  value={globalData.background_size}
                  description="Training reference sample"
                />

                <MetricCard
                  title="Features analyzed"
                  value={globalData.features.length}
                  description="Original customer attributes"
                />

              </div>


              <section className="mt-6">

                <ChartCard
                  title="Global feature importance"
                  description="Mean absolute SHAP contribution in probability percentage points."
                >

                  <div className="mb-4 flex justify-end">

                    <button
                      onClick={() =>
                        setShowAll(!showAll)
                      }
                      className="rounded-lg border border-[#E0D5C2] px-4 py-2 text-xs hover:bg-[#F4F0E8]"
                    >

                      {showAll

                        ? 'Show top 12'

                        : 'Show all features'

                      }

                    </button>

                  </div>

                  <div
                    style={{
                      height: Math.max(
                        320,
                        visibleFeatures.length * 36
                      )
                    }}
                  >

                    <ResponsiveContainer
                      width="100%"
                      height="100%"
                    >

                      <BarChart
                        data={visibleFeatures}
                        layout="vertical"
                        margin={{
                          top: 10,
                          right: 20,
                          bottom: 15,
                          left: 5
                        }}
                      >

                        <CartesianGrid
                          stroke="#EDE7D9"
                          strokeDasharray="3 3"
                          horizontal={false}
                        />

                        <XAxis
                          type="number"
                          unit=" pp"
                          tick={{ fontSize: 11 }}
                        />

                        <YAxis
                          type="category"
                          dataKey="label"
                          width={125}
                          tick={{ fontSize: 11 }}
                        />

                        <Tooltip
                          contentStyle={TOOLTIP_STYLE}
                          formatter={(value) => [

                            `${Number(value).toFixed(3)} pp`,

                            'Mean absolute contribution'

                          ]}
                        />

                        <Bar
                          dataKey="importance"
                          radius={[0, 6, 6, 0]}
                          maxBarSize={24}
                        >

                          {visibleFeatures.map(
                            (item, index) => (

                              <Cell
                                key={item.feature}
                                fill={
                                  index === 0

                                    ? COLORS.charcoal

                                    : index < 3

                                      ? COLORS.gold

                                      : COLORS.champagne
                                }
                              />

                            )
                          )}

                        </Bar>

                      </BarChart>

                    </ResponsiveContainer>

                  </div>

                </ChartCard>

              </section>


              <section className="mt-6 rounded-[28px] bg-[#292724] p-8 text-[#FAF8F3]">

                <div className="flex items-center gap-3 text-[#D6C3A0]">

                  <Lightbulb size={24} />

                  <span className="text-xs uppercase tracking-[0.18em]">

                    Model intelligence

                  </span>

                </div>

                <h2 className="heading-serif mt-4 text-3xl">

                  The strongest influences.

                </h2>

                <div className="mt-6 grid grid-cols-1 gap-4 md:grid-cols-3">

                  {globalData.features
                    .slice(0, 3)
                    .map((item, index) => (

                      <div
                        key={item.feature}
                        className="rounded-xl border border-white/10 bg-white/5 p-5"
                      >

                        <p className="text-xs text-[#D6C3A0]">

                          RANK 0{index + 1}

                        </p>

                        <h3 className="mt-3 text-lg font-medium">

                          {item.label}

                        </h3>

                        <h4 className="mt-3 text-2xl font-semibold text-[#D6C3A0]">

                          {item.importance.toFixed(2)} pp

                        </h4>

                        <p className="mt-2 text-xs text-[#C5BDB0]">

                          Average absolute
                          prediction contribution

                        </p>

                      </div>

                    ))}

                </div>

                <p className="mt-6 text-xs leading-relaxed text-[#C5BDB0]">

                  These rankings describe model behavior
                  within a limited sample. Feature importance
                  does not establish causal relationships or
                  indicate whether a feature always increases
                  customer churn.

                </p>

              </section>

            </>

          )}

        </>

      )}


      {/* INDIVIDUAL CUSTOMER EXPLANATION */}

      {tab === 'customer' && (

        <>

          {loadingSchema && (

            <div className="mt-8 rounded-2xl bg-white p-10 text-center">

              <RefreshCw className="mx-auto animate-spin text-[#A38B60]" />

              <p className="mt-3 text-sm text-[#766E62]">

                Loading customer profile...

              </p>

            </div>

          )}


          {schemaError && (

            <div className="mt-6 rounded-xl bg-red-50 p-5 text-sm text-red-700">

              {schemaError}

              <button
                onClick={loadSchema}
                className="ml-4 underline"
              >

                Retry

              </button>

            </div>

          )}


          {!loadingSchema && schema.length > 0 && (

            <section className="mt-8 grid grid-cols-1 gap-6 lg:grid-cols-3">


              {/* CUSTOMER INPUTS */}

              <div className="rounded-2xl border border-[#E8E1D5] bg-white p-7 lg:col-span-2">

                <h2 className="heading-serif text-3xl">

                  Customer explanation simulator

                </h2>

                <p className="mt-3 text-sm text-[#766E62]">

                  Enter a customer profile to calculate
                  its prediction and individual feature
                  contributions.

                </p>

                <form
                  onSubmit={explain}
                  className="mt-8"
                >

                  <fieldset
                    disabled={explaining}
                    className="grid grid-cols-1 gap-5 md:grid-cols-2"
                  >

                    {schema.map((field) => (

                      <div key={field.name}>

                        <label
                          htmlFor={`shap-${field.name}`}
                          className="mb-2 block text-xs font-semibold text-[#766E62]"
                        >

                          {field.label}

                        </label>

                        {field.type === 'number' ? (

                          <input
                            id={`shap-${field.name}`}
                            type="number"
                            required
                            min={field.min}
                            step={field.step}
                            value={form[field.name] ?? ''}
                            onChange={(event) =>

                              updateField(
                                field.name,
                                event.target.value
                              )

                            }
                            className="w-full rounded-xl border border-[#E0D5C2] bg-[#FAF8F3] px-4 py-3 text-sm outline-none focus:border-[#A38B60]"
                          />

                        ) : (

                          <select
                            id={`shap-${field.name}`}
                            value={form[field.name] ?? ''}
                            onChange={(event) =>

                              updateField(
                                field.name,
                                event.target.value
                              )

                            }
                            className="w-full rounded-xl border border-[#E0D5C2] bg-[#FAF8F3] px-4 py-3 text-sm outline-none focus:border-[#A38B60]"
                          >

                            {field.options.map(
                              (option) => (

                                <option
                                  key={option}
                                  value={option}
                                >

                                  {field.name === 'SeniorCitizen'

                                    ? option === '1'
                                      ? 'Yes'
                                      : 'No'

                                    : option

                                  }

                                </option>

                              )
                            )}

                          </select>

                        )}

                      </div>

                    ))}

                  </fieldset>


                  <div className="mt-8 flex flex-wrap gap-3">

                    <button
                      type="submit"
                      disabled={explaining}
                      className="flex items-center gap-3 rounded-xl bg-[#292724] px-6 py-4 text-sm font-medium text-white hover:bg-[#48433B] disabled:opacity-50"
                    >

                      {explaining

                        ? <RefreshCw
                            size={18}
                            className="animate-spin"
                          />

                        : <Sparkles size={18} />

                      }

                      {explaining

                        ? 'Generating Explanation...'

                        : 'Explain Prediction'

                      }

                    </button>

                    <button
                      type="button"
                      disabled={explaining}
                      onClick={resetForm}
                      className="rounded-xl border border-[#E0D5C2] px-5 py-4 text-sm hover:bg-[#EDE7D9]"
                    >

                      Reset

                    </button>

                  </div>

                </form>

                {localError && (

                  <div className="mt-5 rounded-xl bg-red-50 p-4 text-sm text-red-700">

                    {localError}

                  </div>

                )}

              </div>


              {/* PREDICTION SUMMARY */}

              <div className="space-y-5">

                <div className="rounded-2xl border border-[#E8E1D5] bg-white p-6">

                  <h2 className="heading-serif text-2xl">

                    Prediction intelligence

                  </h2>

                  {!result ? (

                    <div className="py-14 text-center">

                      <Target
                        size={40}
                        strokeWidth={1}
                        className="mx-auto text-[#A38B60]"
                      />

                      <p className="mt-4 text-sm text-[#766E62]">

                        Generate an explanation to
                        discover the factors behind
                        a customer's prediction.

                      </p>

                    </div>

                  ) : (

                    <div className="fade-in mt-6">

                      <p className="text-xs font-semibold uppercase tracking-wider text-[#766E62]">

                        Churn probability

                      </p>

                      <h3 className="mt-4 text-5xl font-semibold">

                        {result.churn_probability.toFixed(2)}%

                      </h3>

                      <div className="mt-5 h-3 overflow-hidden rounded-full bg-[#EDE7D9]">

                        <div
                          style={{
                            width: `${result.churn_probability}%`,
                            backgroundColor:
                              result.risk_level === 'High'
                                ? COLORS.risk
                                : result.risk_level === 'Low'
                                  ? COLORS.green
                                  : COLORS.gold
                          }}
                          className="h-full rounded-full"
                        />

                      </div>

                      <p className="mt-4 font-medium">

                        {result.risk_level} risk

                      </p>

                      <p className="mt-2 text-sm text-[#766E62]">

                        {result.prediction}

                      </p>

                      <div className="mt-6 space-y-4 border-t border-[#E8E1D5] pt-5">

                        <div className="flex justify-between gap-3 text-sm">

                          <span className="text-[#766E62]">

                            Baseline probability

                          </span>

                          <strong>

                            {result.baseline_probability.toFixed(2)}%

                          </strong>

                        </div>

                        <div className="flex justify-between gap-3 text-sm">

                          <span className="text-[#766E62]">

                            Positive contributions

                          </span>

                          <strong className="text-[#B47751]">

                            {signed(result.positive_contribution)} pp

                          </strong>

                        </div>

                        <div className="flex justify-between gap-3 text-sm">

                          <span className="text-[#766E62]">

                            Negative contributions

                          </span>

                          <strong className="text-[#5C7965]">

                            {signed(result.negative_contribution)} pp

                          </strong>

                        </div>

                        <div className="border-t border-[#E8E1D5] pt-4">

                          <p className="text-xs text-[#766E62]">

                            Model

                          </p>

                          <p className="mt-2 font-medium">

                            {result.model}

                          </p>

                        </div>

                      </div>

                    </div>

                  )}

                </div>


                <div className="rounded-2xl bg-[#292724] p-6 text-[#FAF8F3]">

                  <ShieldCheck
                    size={25}
                    className="text-[#D6C3A0]"
                  />

                  <h3 className="heading-serif mt-4 text-xl">

                    Transparent intelligence

                  </h3>

                  <p className="mt-3 text-xs leading-relaxed text-[#C5BDB0]">

                    SHAP explains how the model
                    generates its prediction.
                    It does not prove that changing
                    a particular customer feature
                    will prevent churn.

                  </p>

                </div>

              </div>

            </section>

          )}


          {/* LOCAL SHAP RESULTS */}

          {result && (

            <>

              <section className="mt-8">

                <ChartCard
                  title="Individual feature contributions"
                  description="Positive contributions increase the predicted churn score. Negative contributions decrease it."
                >

                  <div
                    style={{
                      height: Math.max(
                        400,
                        result.contributions.length * 34
                      )
                    }}
                  >

                    <ResponsiveContainer
                      width="100%"
                      height="100%"
                    >

                      <BarChart
                        data={result.contributions}
                        layout="vertical"
                        margin={{
                          top: 10,
                          right: 25,
                          bottom: 15,
                          left: 5
                        }}
                      >

                        <CartesianGrid
                          stroke="#EDE7D9"
                          strokeDasharray="3 3"
                          horizontal={false}
                        />

                        <XAxis
                          type="number"
                          unit=" pp"
                          tick={{ fontSize: 11 }}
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
                          formatter={(value) => [

                            `${signed(value)} pp`,

                            'SHAP contribution'

                          ]}
                        />

                        <Bar
                          dataKey="contribution"
                          maxBarSize={23}
                        >

                          {result.contributions.map(
                            (item) => (

                              <Cell
                                key={item.feature}
                                fill={

                                  item.contribution >= 0

                                    ? COLORS.risk

                                    : COLORS.green

                                }
                              />

                            )
                          )}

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

                </ChartCard>

              </section>


              {/* RISK AND PROTECTIVE FACTORS */}

              <div className="mt-6 grid grid-cols-1 gap-6 lg:grid-cols-2">

                <FactorCard
                  title="Primary risk drivers"
                  items={result.risk_drivers}
                  positive
                />

                <FactorCard
                  title="Protective factors"
                  items={result.protective_factors}
                  positive={false}
                />

              </div>


              {/* ADDITIVITY BREAKDOWN */}

              <section className="mt-6 rounded-[28px] bg-[#292724] p-8 text-[#FAF8F3]">

                <div className="flex items-center gap-3 text-[#D6C3A0]">

                  <Database size={23} />

                  <span className="text-xs uppercase tracking-widest">

                    Prediction breakdown

                  </span>

                </div>

                <h2 className="heading-serif mt-4 text-3xl">

                  From baseline to prediction.

                </h2>

                <div className="mt-7 grid grid-cols-2 gap-4 lg:grid-cols-4">

                  {[

                    {
                      label: 'Baseline',
                      value: `${result.baseline_probability.toFixed(2)}%`
                    },

                    {
                      label: 'Risk contributions',
                      value: `${signed(result.positive_contribution)} pp`
                    },

                    {
                      label: 'Protective contributions',
                      value: `${signed(result.negative_contribution)} pp`
                    },

                    {
                      label: 'Final probability',
                      value: `${result.explained_probability.toFixed(2)}%`
                    }

                  ].map((item) => (

                    <div
                      key={item.label}
                      className="rounded-xl border border-white/10 bg-white/5 p-5"
                    >

                      <p className="text-xs text-[#C5BDB0]">

                        {item.label}

                      </p>

                      <h3 className="mt-3 text-2xl font-semibold text-[#D6C3A0]">

                        {item.value}

                      </h3>

                    </div>

                  ))}

                </div>

                <p className="mt-6 text-xs text-[#C5BDB0]">

                  Explanation method: {result.method}.
                  Background customers: {result.background_size}.
                  Additivity error: {result.additivity_error.toFixed(6)} pp.
                  Displayed totals may differ slightly due to rounding.

                </p>

              </section>

            </>

          )}

        </>

      )}


      <footer className="mt-14 border-t border-[#E0D5C2] py-7 text-center text-xs text-[#766E62]">

        RetainIQ AI · Explainable Intelligence Studio · Version 4.0

      </footer>

    </main>

  )

}
