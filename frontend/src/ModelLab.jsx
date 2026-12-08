
import { useEffect, useState } from 'react'
import axios from 'axios'

import {
  BrainCircuit,
  Activity,
  Target,
  Award,
  Database,
  RefreshCw,
  Sparkles,
  ShieldCheck,
  ArrowUpRight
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
  ScatterChart,
  Scatter,
  ReferenceLine
} from 'recharts'


const API_URL =
  import.meta.env.VITE_API_URL ||
  'http://127.0.0.1:8000'


const COLORS = [
  '#292724',
  '#A38B60',
  '#D6C3A0'
]


const METRICS = [

  {
    key: 'accuracy',
    label: 'Accuracy'
  },

  {
    key: 'precision',
    label: 'Precision'
  },

  {
    key: 'recall',
    label: 'Recall'
  },

  {
    key: 'f1_score',
    label: 'F1 Score'
  },

  {
    key: 'roc_auc',
    label: 'ROC-AUC'
  }

]


function percent(value) {

  return `${(
    Number(value) * 100
  ).toFixed(2)}%`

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


function RiskGauge({
  probability
}) {

  const color = probability >= 70

    ? '#B47751'

    : probability >= 30

      ? '#A38B60'

      : '#5C7965'


  return (

    <svg
      viewBox="0 0 240 150"
      className="mx-auto w-full max-w-[280px]"
    >

      <path
        d="M25 120 A95 95 0 0 1 215 120"
        fill="none"
        stroke="#EDE7D9"
        strokeWidth="17"
        strokeLinecap="round"
      />

      <path
        d="M25 120 A95 95 0 0 1 215 120"
        fill="none"
        stroke={color}
        strokeWidth="17"
        strokeLinecap="round"
        pathLength="100"
        strokeDasharray={
          `${probability} 100`
        }
      />

      <text
        x="120"
        y="95"
        textAnchor="middle"
        fontSize="33"
        fontWeight="600"
        fill="#292724"
      >

        {probability.toFixed(2)}%

      </text>

      <text
        x="120"
        y="115"
        textAnchor="middle"
        fontSize="11"
        fill="#766E62"
      >

        Churn probability

      </text>

    </svg>

  )
}


export default function ModelLab() {

  const [report, setReport] =
    useState(null)

  const [form, setForm] =
    useState({})

  const [loading, setLoading] =
    useState(true)

  const [error, setError] =
    useState('')

  const [tab, setTab] =
    useState('performance')

  const [result, setResult] =
    useState(null)

  const [predicting, setPredicting] =
    useState(false)

  const [predictionError, setPredictionError] =
    useState('')


  async function loadReport() {

    setLoading(true)
    setError('')

    try {

      const response = await axios.get(

        `${API_URL}/api/ml/performance`,

        {
          timeout: 15000
        }
      )

      const data = response.data

      setReport(data)

      const initial = {}

      data.schema.forEach(
        (field) => {

          initial[field.name] =
            field.default

        }
      )

      setForm(initial)

      setResult(null)

    } catch (err) {

      setError(

        typeof err.response?.data?.detail
          === 'string'

          ? err.response.data.detail

          : 'Unable to load the model. Check your backend.'

      )

    } finally {

      setLoading(false)

    }

  }


  useEffect(() => {

    loadReport()

  }, [])


  function updateField(
    name,
    value
  ) {

    setForm(
      (previous) => ({

        ...previous,

        [name]: value
      })
    )

    setResult(null)

    setPredictionError('')

  }


  function resetForm() {

    const initial = {}

    report.schema.forEach(
      (field) => {

        initial[field.name] =
          field.default

      }
    )

    setForm(initial)

    setResult(null)

    setPredictionError('')

  }


  async function predict(event) {

    event.preventDefault()

    setPredicting(true)

    setPredictionError('')

    setResult(null)

    try {

      const response = await axios.post(

        `${API_URL}/api/ml/predict`,

        {
          customer: form
        },

        {
          timeout: 15000
        }

      )

      setResult(response.data)

    } catch (err) {

      setPredictionError(

        typeof err.response?.data?.detail
          === 'string'

          ? err.response.data.detail

          : 'Prediction failed. Check customer details and backend.'

      )

    } finally {

      setPredicting(false)

    }

  }


  const matrix =
    report?.test_results?.confusion_matrix


  const comparisonData = report

    ? METRICS.map(
        (metric) => {

          const item = {
            metric: metric.label
          }

          report.models.forEach(
            (model) => {

              item[model.name] =
                model[metric.key]

            }
          )

          return item

        }
      )

    : []


  return (

    <main className="fade-in mx-auto max-w-7xl px-5 py-10 md:px-8">


      {/* HERO SECTION */}

      <section className="hero-pattern rounded-[30px] border border-[#E0D5C2] bg-[#EDE7D9] p-8 md:p-12">

        <div className="flex flex-wrap items-center justify-between gap-6">

          <div>

            <p className="text-xs font-semibold uppercase tracking-[0.2em] text-[#8C754D]">
              03 / Predictive Intelligence
            </p>

            <h1 className="heading-serif mt-4 text-4xl font-medium md:text-6xl">

              Intelligence beyond data.

            </h1>

            <p className="mt-5 max-w-xl text-sm leading-relaxed text-[#766E62]">

              Explore machine learning performance,
              compare predictive algorithms and
              estimate customer churn risk.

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


      {/* TAB NAVIGATION */}

      <div className="mt-8 flex flex-wrap items-center gap-3">

        {[

          {
            id: 'performance',
            name: 'Model Performance',
            icon: Activity
          },

          {
            id: 'predictor',
            name: 'Churn Predictor',
            icon: Target
          }

        ].map(
          ({
            id,
            name,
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

              <Icon size={17} />

              {name}

            </button>

          )
        )}

        <button
          onClick={loadReport}
          disabled={loading || predicting}
          className="ml-auto rounded-xl border border-[#E0D5C2] bg-white p-3 hover:bg-[#EDE7D9] disabled:opacity-50"
          aria-label="Refresh model report"
        >

          <RefreshCw
            size={17}
            className={
              loading
                ? 'animate-spin'
                : ''
            }
          />

        </button>

      </div>


      {/* LOADING */}

      {loading && (

        <div className="mt-8 rounded-2xl border border-[#E8E1D5] bg-white p-10 text-center">

          <RefreshCw className="mx-auto animate-spin text-[#A38B60]" />

          <p className="mt-4 text-sm text-[#766E62]">
            Loading model intelligence...
          </p>

        </div>

      )}


      {/* ERROR */}

      {error && (

        <div className="mt-6 rounded-xl border border-red-200 bg-red-50 p-5 text-sm text-red-700">

          {error}

        </div>

      )}


      {report && !loading && !error && (

        <>


          {/* PERFORMANCE PAGE */}

          {tab === 'performance' && (

            <>


              {/* SELECTED MODEL */}

              <section className="mt-8 rounded-[28px] bg-[#292724] p-8 text-[#FAF8F3]">

                <div className="flex items-center gap-3 text-[#D6C3A0]">

                  <Award size={24} />

                  <span className="text-xs uppercase tracking-[0.2em]">

                    Selected predictive model

                  </span>

                </div>

                <h2 className="heading-serif mt-5 text-4xl">

                  {report.best_model}

                </h2>

                <p className="mt-3 text-sm text-[#C5BDB0]">

                  Selected using validation ROC-AUC.
                  Evaluated on an independent test set.

                </p>

                <div className="mt-7 flex flex-wrap gap-6">

                  <div>

                    <p className="text-xs text-[#D6C3A0]">
                      Test ROC-AUC
                    </p>

                    <strong className="mt-2 block text-3xl">

                      {report.test_results.roc_auc.toFixed(4)}

                    </strong>

                  </div>

                  <div>

                    <p className="text-xs text-[#D6C3A0]">
                      Test accuracy
                    </p>

                    <strong className="mt-2 block text-3xl">

                      {percent(
                        report.test_results.accuracy
                      )}

                    </strong>

                  </div>

                  <div>

                    <p className="text-xs text-[#D6C3A0]">
                      Test customers
                    </p>

                    <strong className="mt-2 block text-3xl">

                      {report.testing_records.toLocaleString()}

                    </strong>

                  </div>

                </div>

              </section>


              {/* TEST METRICS */}

              <h2 className="heading-serif mt-10 text-3xl">

                Held-out test performance

              </h2>

              <div className="mt-6 grid grid-cols-2 gap-4 lg:grid-cols-5">

                {METRICS.map(
                  (metric) => (

                    <div
                      key={metric.key}
                      className="metric-card rounded-2xl border border-[#E8E1D5] bg-white p-5"
                    >

                      <p className="text-sm text-[#766E62]">

                        {metric.label}

                      </p>

                      <h3 className="mt-4 text-2xl font-semibold">

                        {metric.key === 'roc_auc'

                          ? report.test_results[
                              metric.key
                            ].toFixed(4)

                          : percent(
                              report.test_results[
                                metric.key
                              ]
                            )

                        }

                      </h3>

                    </div>

                  )
                )}

              </div>


              {/* MODEL COMPARISON TABLE */}

              <section className="mt-8">

                <ChartCard
                  title="Algorithm comparison"
                  description="All models compared using the same validation dataset."
                >

                  <div className="overflow-x-auto">

                    <table className="w-full whitespace-nowrap text-left text-sm">

                      <thead>

                        <tr className="border-b border-[#E8E1D5] text-[#766E62]">

                          <th className="px-4 py-3">
                            Model
                          </th>

                          {METRICS.map(
                            (metric) => (

                              <th
                                key={metric.key}
                                className="px-4 py-3"
                              >

                                {metric.label}

                              </th>

                            )
                          )}

                        </tr>

                      </thead>

                      <tbody>

                        {report.models.map(
                          (model) => (

                            <tr
                              key={model.name}
                              className="border-b border-[#F4F0E8]"
                            >

                              <td className="px-4 py-5 font-medium">

                                {model.name}

                                {model.name === report.best_model && (

                                  <span className="ml-2 rounded-full bg-[#EDE7D9] px-2 py-1 text-[10px] text-[#8C754D]">

                                    Selected

                                  </span>

                                )}

                              </td>

                              {METRICS.map(
                                (metric) => (

                                  <td
                                    key={metric.key}
                                    className="px-4 py-5"
                                  >

                                    {metric.key === 'roc_auc'

                                      ? model[
                                          metric.key
                                        ].toFixed(4)

                                      : percent(
                                          model[
                                            metric.key
                                          ]
                                        )

                                    }

                                  </td>

                                )
                              )}

                            </tr>

                          )
                        )}

                      </tbody>

                    </table>

                  </div>

                </ChartCard>

              </section>


              {/* PERFORMANCE BAR CHART */}

              <section className="mt-6">

                <ChartCard
                  title="Performance comparison"
                  description="Validation metrics across the three candidate algorithms."
                >

                  <div className="h-[330px]">

                    <ResponsiveContainer
                      width="100%"
                      height="100%"
                    >

                      <BarChart
                        data={comparisonData}
                      >

                        <CartesianGrid
                          strokeDasharray="3 3"
                          stroke="#EDE7D9"
                          vertical={false}
                        />

                        <XAxis
                          dataKey="metric"
                          tick={{ fontSize: 11 }}
                        />

                        <YAxis
                          domain={[0, 1]}
                          tick={{ fontSize: 11 }}
                          tickFormatter={
                            (value) =>
                              `${Math.round(value * 100)}%`
                          }
                        />

                        <Tooltip
                          formatter={
                            (value) =>
                              percent(value)
                          }
                        />

                        <Legend />

                        {report.models.map(
                          (model, index) => (

                            <Bar
                              key={model.name}
                              dataKey={model.name}
                              fill={COLORS[index]}
                              radius={[5, 5, 0, 0]}
                              maxBarSize={50}
                            />

                          )
                        )}

                      </BarChart>

                    </ResponsiveContainer>

                  </div>

                </ChartCard>

              </section>


              {/* ROC AND CONFUSION MATRIX */}

              <section className="mt-6 grid grid-cols-1 gap-6 lg:grid-cols-2">


                <ChartCard
                  title="ROC curve comparison"
                  description="Validation true-positive rate versus false-positive rate."
                >

                  <div className="h-[320px]">

                    <ResponsiveContainer
                      width="100%"
                      height="100%"
                    >

                      <ScatterChart
                        margin={{
                          top: 10,
                          right: 15,
                          bottom: 25,
                          left: 15
                        }}
                      >

                        <CartesianGrid
                          strokeDasharray="3 3"
                          stroke="#EDE7D9"
                        />

                        <XAxis
                          type="number"
                          dataKey="fpr"
                          domain={[0, 1]}
                          tick={{ fontSize: 11 }}
                          label={{
                            value: 'False-positive rate',
                            position: 'bottom'
                          }}
                        />

                        <YAxis
                          type="number"
                          dataKey="tpr"
                          domain={[0, 1]}
                          tick={{ fontSize: 11 }}
                          label={{
                            value: 'True-positive rate',
                            angle: -90,
                            position: 'insideLeft'
                          }}
                        />

                        <ReferenceLine
                          segment={[
                            { x: 0, y: 0 },
                            { x: 1, y: 1 }
                          ]}
                          stroke="#BBA989"
                          strokeDasharray="5 5"
                        />

                        <Tooltip />

                        <Legend
                          verticalAlign="top"
                        />

                        {report.models.map(
                          (model, index) => (

                            <Scatter
                              key={model.name}
                              name={model.name}
                              data={model.roc_curve}
                              fill={COLORS[index]}
                              line={{
                                strokeWidth: 2
                              }}
                              shape={() => null}
                            />

                          )
                        )}

                      </ScatterChart>

                    </ResponsiveContainer>

                  </div>

                </ChartCard>


                <ChartCard
                  title="Confusion matrix"
                  description="Selected model results on the independent test dataset."
                >

                  <div className="grid grid-cols-2 gap-3">

                    {[

                      {
                        label: 'True negatives',
                        value: matrix.tn,
                        bg: '#EDE7D9'
                      },

                      {
                        label: 'False positives',
                        value: matrix.fp,
                        bg: '#F8E7DB'
                      },

                      {
                        label: 'False negatives',
                        value: matrix.fn,
                        bg: '#F8E7DB'
                      },

                      {
                        label: 'True positives',
                        value: matrix.tp,
                        bg: '#D6C3A0'
                      }

                    ].map(
                      (cell) => (

                        <div
                          key={cell.label}
                          style={{
                            background: cell.bg
                          }}
                          className="rounded-xl p-6 text-center"
                        >

                          <h3 className="text-3xl font-semibold">

                            {cell.value}

                          </h3>

                          <p className="mt-2 text-xs text-[#766E62]">

                            {cell.label}

                          </p>

                        </div>

                      )
                    )}

                  </div>

                  <p className="mt-5 text-xs leading-relaxed text-[#766E62]">

                    False negatives represent customers
                    who churned but were not detected
                    by the model.

                  </p>

                </ChartCard>

              </section>


              {/* TRAINING INFORMATION */}

              <section className="mt-8">

                <div className="flex items-center gap-3">

                  <Database
                    size={23}
                    className="text-[#8C754D]"
                  />

                  <h2 className="heading-serif text-3xl">

                    Training intelligence

                  </h2>

                </div>

                <div className="mt-6 grid grid-cols-2 gap-4 lg:grid-cols-5">

                  {[

                    {
                      name: 'Dataset records',
                      value: report.total_customers
                    },

                    {
                      name: 'Input features',
                      value: report.feature_count
                    },

                    {
                      name: 'Training records',
                      value: report.training_records
                    },

                    {
                      name: 'Validation records',
                      value: report.validation_records
                    },

                    {
                      name: 'Test records',
                      value: report.testing_records
                    }

                  ].map(
                    (item) => (

                      <div
                        key={item.name}
                        className="rounded-xl border border-[#E8E1D5] bg-white p-5"
                      >

                        <p className="text-xs text-[#766E62]">

                          {item.name}

                        </p>

                        <h3 className="mt-3 text-2xl font-semibold">

                          {item.value.toLocaleString()}

                        </h3>

                      </div>

                    )
                  )}

                </div>

                <p className="mt-4 text-xs text-[#766E62]">

                  Last trained: {
                    new Date(
                      report.trained_at
                    ).toLocaleString()
                  }

                </p>

              </section>

            </>

          )}


          {/* PREDICTION PAGE */}

          {tab === 'predictor' && (

            <section className="mt-8 grid grid-cols-1 gap-6 lg:grid-cols-3">


              {/* CUSTOMER FORM */}

              <div className="rounded-2xl border border-[#E8E1D5] bg-white p-7 lg:col-span-2">

                <h2 className="heading-serif text-3xl">

                  Customer profile

                </h2>

                <p className="mt-3 text-sm text-[#766E62]">

                  Enter customer details to estimate
                  churn probability using our selected model.

                </p>

                <form
                  onSubmit={predict}
                  className="mt-8"
                >

                  <fieldset
                    disabled={predicting}
                    className="grid grid-cols-1 gap-5 md:grid-cols-2"
                  >

                    {report.schema.map(
                      (field) => (

                        <div
                          key={field.name}
                        >

                          <label
                            htmlFor={field.name}
                            className="mb-2 block text-xs font-semibold text-[#766E62]"
                          >

                            {field.label}

                          </label>

                          {field.type === 'number' ? (

                            <input
                              id={field.name}
                              type="number"
                              required
                              min={field.min}
                              step={field.step}
                              value={
                                form[field.name] ?? ''
                              }
                              onChange={
                                (event) =>
                                  updateField(
                                    field.name,
                                    event.target.value
                                  )
                              }
                              className="w-full rounded-xl border border-[#E0D5C2] bg-[#FAF8F3] px-4 py-3 text-sm outline-none focus:border-[#A38B60]"
                            />

                          ) : (

                            <select
                              id={field.name}
                              value={
                                form[field.name] ?? ''
                              }
                              onChange={
                                (event) =>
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

                      )
                    )}

                  </fieldset>

                  <div className="mt-8 flex flex-wrap gap-3">

                    <button
                      type="submit"
                      disabled={predicting}
                      className="flex items-center gap-3 rounded-xl bg-[#292724] px-6 py-4 text-sm font-medium text-white hover:bg-[#48433B] disabled:opacity-50"
                    >

                      {predicting

                        ? 'Analyzing customer...'

                        : 'Predict Churn Risk'

                      }

                      <ArrowUpRight size={18} />

                    </button>

                    <button
                      type="button"
                      onClick={resetForm}
                      disabled={predicting}
                      className="rounded-xl border border-[#E0D5C2] px-5 py-4 text-sm hover:bg-[#EDE7D9]"
                    >

                      Reset

                    </button>

                  </div>

                </form>

                {predictionError && (

                  <div className="mt-5 rounded-xl bg-red-50 p-4 text-sm text-red-700">

                    {predictionError}

                  </div>

                )}

              </div>


              {/* PREDICTION RESULTS */}

              <div className="space-y-5">

                <div className="rounded-2xl border border-[#E8E1D5] bg-white p-6">

                  <div className="flex items-center gap-3">

                    <Sparkles
                      className="text-[#A38B60]"
                      size={22}
                    />

                    <h2 className="heading-serif text-2xl">

                      Risk intelligence

                    </h2>

                  </div>

                  {!result ? (

                    <div className="py-14 text-center">

                      <Target
                        size={40}
                        strokeWidth={1}
                        className="mx-auto text-[#A38B60]"
                      />

                      <p className="mt-4 text-sm text-[#766E62]">

                        Complete the customer profile
                        and generate a prediction.

                      </p>

                    </div>

                  ) : (

                    <div className="fade-in mt-6">

                      <RiskGauge
                        probability={
                          result.churn_probability
                        }
                      />

                      <div className="text-center">

                        <span className={`inline-block rounded-full px-4 py-2 text-xs font-semibold ${

                          result.risk_level === 'High'

                            ? 'bg-red-100 text-red-700'

                            : result.risk_level === 'Moderate'

                              ? 'bg-amber-100 text-amber-800'

                              : 'bg-emerald-100 text-emerald-700'

                        }`}>

                          {result.risk_level} risk

                        </span>

                        <h3 className="heading-serif mt-4 text-2xl">

                          {result.prediction}

                        </h3>

                      </div>

                      <div className="mt-6 space-y-4 border-t border-[#E8E1D5] pt-5">

                        <div className="flex justify-between gap-4 text-sm">

                          <span className="text-[#766E62]">

                            Churn probability

                          </span>

                          <strong>

                            {result.churn_probability}%

                          </strong>

                        </div>

                        <div className="flex justify-between gap-4 text-sm">

                          <span className="text-[#766E62]">

                            Retention probability

                          </span>

                          <strong>

                            {result.retention_probability}%

                          </strong>

                        </div>

                        <div className="border-t border-[#E8E1D5] pt-4">

                          <p className="text-xs text-[#766E62]">

                            Predictive model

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
                    size={24}
                    className="text-[#D6C3A0]"
                  />

                  <h3 className="heading-serif mt-4 text-xl">

                    Responsible predictions

                  </h3>

                  <p className="mt-3 text-xs leading-relaxed text-[#C5BDB0]">

                    Model outputs are estimates,
                    not guaranteed customer outcomes.
                    Risk bands are illustrative and
                    should be validated before business use.

                  </p>

                  <p className="mt-4 text-xs text-[#D6C3A0]">

                    Explainable AI arrives in Milestone 4.

                  </p>

                </div>

              </div>

            </section>

          )}

        </>

      )}


      <footer className="mt-14 border-t border-[#E0D5C2] py-7 text-center text-xs text-[#766E62]">

        RetainIQ AI · Model Intelligence Lab · Version 3.0

      </footer>

    </main>

  )

}
