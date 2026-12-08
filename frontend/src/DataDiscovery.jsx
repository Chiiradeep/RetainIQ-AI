
import {
  useEffect,
  useRef,
  useState
} from 'react'

import axios from 'axios'

import {
  Database,
  CloudUpload,
  Download,
  FileSpreadsheet,
  ShieldCheck,
  ListChecks,
  Shuffle,
  BrainCircuit,
  CheckCircle2,
  AlertTriangle,
  XCircle,
  RefreshCw,
  Trash2,
  ArrowRight,
  Table2,
  Info,
  Layers,
  ScanSearch,
  CircleHelp,
  Sparkles
} from 'lucide-react'

import DiscoveryResults from './DiscoveryResults.jsx'


const API_URL =
  import.meta.env.VITE_API_URL ||
  'http://127.0.0.1:8000'

const MAX_FILE_SIZE = 5 * 1024 * 1024

const number = value =>
  Number(value ?? 0).toLocaleString()


// =====================================
// REUSABLE METRIC CARD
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

      <h3 className="mt-5 text-3xl font-semibold">
        {value}
      </h3>

      <p className="mt-3 text-xs leading-relaxed text-[#766E62]">
        {description}
      </p>

    </div>
  )
}


// =====================================
// STATUS COMPONENT
// =====================================

function Status({ status }) {

  const valid = [
    'Valid',
    'Compatible',
    'Analysis complete'
  ].includes(status)

  const invalid = [
    'Incompatible',
    'Missing feature'
  ].includes(status)

  const Icon = valid
    ? CheckCircle2
    : invalid
      ? XCircle
      : AlertTriangle

  const style = valid
    ? 'bg-[#E6EEE7] text-[#47664F]'
    : invalid
      ? 'bg-[#F7E5E2] text-[#A34E43]'
      : 'bg-[#F8E7DB] text-[#985633]'

  return (

    <span className={`inline-flex items-center gap-2 whitespace-nowrap rounded-full px-3 py-1.5 text-xs font-medium ${style}`}>

      <Icon size={14} />
      {status}

    </span>
  )
}


// =====================================
// MAIN WORKSPACE
// =====================================

export default function DataDiscovery() {

  const inputRef = useRef(null)
  const requestRef = useRef(null)
  const resultsRef = useRef(null)

  const [file, setFile] =
    useState(null)

  const [schema, setSchema] =
    useState(null)

  const [result, setResult] =
    useState(null)

  const [mapping, setMapping] =
    useState({})

  const [mappingDirty, setMappingDirty] =
    useState(false)

  const [confirmed, setConfirmed] =
    useState(false)

  const [safeClean, setSafeClean] =
    useState(false)

  const [dragging, setDragging] =
    useState(false)

  const [loading, setLoading] =
    useState(false)

  const [analyzing, setAnalyzing] =
    useState(false)

  const [analysis, setAnalysis] =
    useState(null)

  const [error, setError] =
    useState('')

  const [activeTab, setActiveTab] =
    useState('validation')


  // =====================================
  // MODEL SCHEMA
  // =====================================

  useEffect(() => {

    const controller =
      new AbortController()

    axios.get(
      `${API_URL}/api/discovery/schema`,
      {
        signal: controller.signal
      }
    )
      .then(response => {

        if (!controller.signal.aborted) {
          setSchema(response.data)
        }

      })
      .catch(error => {

        if (!axios.isCancel(error)) {
          setError(
            'Unable to load model schema. Check your backend.'
          )
        }

      })

    return () => {

      controller.abort()
      requestRef.current?.abort()

    }

  }, [])


  // =====================================
  // SCROLL TO ANALYSIS RESULTS
  // =====================================

  useEffect(() => {

    if (analysis) {

      resultsRef.current?.scrollIntoView({
        behavior: 'smooth',
        block: 'start'
      })

    }

  }, [analysis])


  // =====================================
  // DOWNLOAD SAMPLE TEMPLATE
  // =====================================

  async function downloadTemplate() {

    setError('')

    try {

      const response = await axios.get(

        `${API_URL}/api/discovery/template`,

        {
          responseType: 'blob'
        }

      )

      const url =
        URL.createObjectURL(response.data)

      const link =
        document.createElement('a')

      link.href = url

      link.download =
        'RetainIQ_Sample_Customers.csv'

      document.body.appendChild(link)
      link.click()
      link.remove()

      setTimeout(
        () => URL.revokeObjectURL(url),
        1000
      )

    } catch {

      setError(
        'Unable to download the sample CSV.'
      )

    }

  }


  // =====================================
  // CSV VALIDATION
  // =====================================

  async function validateFile(
    selectedFile,
    customMapping = null,
    cleaning = false
  ) {

    if (!selectedFile) return

    requestRef.current?.abort()

    const controller =
      new AbortController()

    requestRef.current = controller

    setLoading(true)
    setAnalyzing(false)
    setError('')
    setConfirmed(false)
    setAnalysis(null)
    setResult(null)

    try {

      const response = await axios.post(

        `${API_URL}/api/discovery/validate`,

        selectedFile,

        {
          headers: {
            'Content-Type': 'text/csv'
          },

          params: {
            safe_clean: cleaning,

            ...(customMapping === null
              ? {}
              : {
                  mapping: JSON.stringify(
                    customMapping
                  )
                })
          },

          signal: controller.signal,
          timeout: 60000
        }

      )

      if (controller.signal.aborted) return

      setResult(response.data)
      setMapping(response.data.mapping)
      setMappingDirty(false)
      setActiveTab('validation')

    } catch (error) {

      if (!controller.signal.aborted) {

        setError(

          typeof error.response?.data?.detail === 'string'
            ? error.response.data.detail
            : 'Dataset validation failed. Check the CSV and backend.'

        )

      }

    } finally {

      if (!controller.signal.aborted) {
        setLoading(false)
      }

    }

  }


  // =====================================
  // DATASET REMOVAL
  // =====================================

  function clearDataset() {

    requestRef.current?.abort()

    setFile(null)
    setResult(null)
    setMapping({})
    setMappingDirty(false)
    setConfirmed(false)
    setSafeClean(false)
    setLoading(false)
    setAnalyzing(false)
    setAnalysis(null)
    setError('')
    setActiveTab('validation')

    if (inputRef.current) {
      inputRef.current.value = ''
    }

  }


  // =====================================
  // FILE SELECTION
  // =====================================

  function handleFile(selectedFile) {

    if (!selectedFile) return

    clearDataset()

    if (
      !selectedFile.name
        .toLowerCase()
        .endsWith('.csv')
    ) {

      setError(
        'Please select a valid CSV file.'
      )

      return

    }

    if (selectedFile.size > MAX_FILE_SIZE) {

      setError(
        'The CSV exceeds the 5 MB file limit.'
      )

      return

    }

    if (selectedFile.size === 0) {

      setError(
        'The selected CSV file is empty.'
      )

      return

    }

    setFile(selectedFile)

    validateFile(
      selectedFile,
      null,
      false
    )

  }


  // =====================================
  // MANUAL FEATURE MAPPING
  // =====================================

  function updateMapping(feature, column) {

    requestRef.current?.abort()

    setMapping(previous => ({
      ...previous,
      [feature]: column || null
    }))

    setMappingDirty(true)
    setConfirmed(false)
    setAnalysis(null)
    setAnalyzing(false)

  }


  function changeCleaning(enabled) {

    setSafeClean(enabled)

    validateFile(
      file,
      mapping,
      enabled
    )

  }


  const usedColumns =
    Object.values(mapping).filter(Boolean)

  const duplicateMapping =
    new Set(usedColumns).size !==
    usedColumns.length

  const ready = Boolean(
    result?.prediction_ready &&
    !mappingDirty &&
    confirmed
  )


  // =====================================
  // BATCH PREDICTION REQUEST
  // =====================================

  async function analyzeCustomerDataset() {

    if (
      !ready ||
      !file ||
      analyzing ||
      loading
    ) return

    requestRef.current?.abort()

    const controller =
      new AbortController()

    requestRef.current = controller

    setAnalyzing(true)
    setError('')
    setAnalysis(null)

    try {

      const response = await axios.post(

        `${API_URL}/api/discovery/predict`,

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

      if (!controller.signal.aborted) {

        setAnalysis(response.data)

      }

    } catch (error) {

      if (!controller.signal.aborted) {

        setError(

          typeof error.response?.data?.detail === 'string'
            ? error.response.data.detail
            : 'Unable to generate predictions. Check the backend terminal.'

        )

      }

    } finally {

      if (!controller.signal.aborted) {
        setAnalyzing(false)
      }

    }

  }


  const tabs = [
    {
      id: 'validation',
      label: 'Validation Overview',
      icon: ListChecks
    },
    {
      id: 'mapping',
      label: 'Feature Mapping',
      icon: Shuffle
    },
    {
      id: 'preview',
      label: 'Dataset Preview',
      icon: Table2
    },
    {
      id: 'quality',
      label: 'Data Quality',
      icon: ShieldCheck
    }
  ]


  return (

    <main className="fade-in mx-auto max-w-7xl px-5 py-10 md:px-8">


      {/* HERO */}

      <section className="hero-pattern rounded-[30px] border border-[#E0D5C2] bg-[#EDE7D9] p-8 md:p-12">

        <div className="flex flex-wrap items-center justify-between gap-6">

          <div>

            <p className="text-xs font-semibold uppercase tracking-[0.2em] text-[#8C754D]">
              07.5 / Data Discovery
            </p>

            <h1 className="heading-serif mt-4 max-w-4xl text-4xl font-medium leading-tight md:text-6xl">
              Your data. Your possibilities.
            </h1>

            <p className="mt-5 max-w-xl text-sm leading-relaxed text-[#766E62]">

              Transform your customer datasets into
              meaningful analytics, explainable predictions
              and intelligent retention insights.

            </p>

          </div>

          <div className="rounded-2xl bg-[#292724] p-5 text-[#D6C3A0]">

            <Database
              size={42}
              strokeWidth={1.4}
            />

          </div>

        </div>


        <div className="mt-8 flex flex-wrap gap-3">

          <button
            onClick={() =>
              inputRef.current?.click()
            }
            className="flex items-center gap-2 rounded-xl bg-[#292724] px-5 py-3 text-sm text-white hover:bg-[#48433B]"
          >

            <CloudUpload size={18} />
            Upload Dataset

          </button>

          <button
            onClick={downloadTemplate}
            className="flex items-center gap-2 rounded-xl border border-[#BBA989] bg-white/50 px-5 py-3 text-sm hover:bg-white"
          >

            <Download size={18} />
            Sample CSV

          </button>

          {analysis && (

            <button
              onClick={() =>
                resultsRef.current?.scrollIntoView({
                  behavior: 'smooth'
                })
              }
              className="flex items-center gap-2 rounded-xl bg-[#D6C3A0] px-5 py-3 text-sm"
            >

              <BrainCircuit size={18} />
              View Analysis

            </button>

          )}

        </div>

      </section>


      {/* WORKFLOW */}

      <section className="mt-8 grid grid-cols-2 gap-4 lg:grid-cols-4">

        {[
          {
            title: 'Upload',
            description: 'Bring your customer data',
            icon: CloudUpload,
            complete: Boolean(file)
          },
          {
            title: 'Validate',
            description: 'Inspect dataset quality',
            icon: ScanSearch,
            complete: Boolean(result?.prediction_ready)
          },
          {
            title: 'Map Features',
            description: 'Confirm model compatibility',
            icon: Shuffle,
            complete: ready
          },
          {
            title: 'Analyze',
            description: 'Unlock predictive intelligence',
            icon: BrainCircuit,
            complete: Boolean(analysis)
          }
        ].map((item, index) => (

          <div
            key={item.title}
            className="rounded-2xl border border-[#E8E1D5] bg-white p-5"
          >

            <div className="flex items-center justify-between">

              <item.icon
                size={23}
                className="text-[#8C754D]"
              />

              {item.complete ? (

                <CheckCircle2
                  size={18}
                  className="text-[#5C7965]"
                />

              ) : (

                <span className="text-xs text-[#A38B60]">
                  0{index + 1}
                </span>

              )}

            </div>

            <h3 className="mt-4 font-semibold">
              {item.title}
            </h3>

            <p className="mt-2 text-xs text-[#766E62]">
              {item.description}
            </p>

          </div>

        ))}

      </section>


      {/* CSV UPLOAD */}

      <section className="mt-8 rounded-[28px] border border-[#E8E1D5] bg-white p-7">

        <h2 className="heading-serif text-3xl">
          Discover your customer data.
        </h2>

        <p className="mt-3 text-sm text-[#766E62]">
          Upload a compatible telecom customer dataset
          to begin intelligent analysis.
        </p>

        <input
          ref={inputRef}
          type="file"
          accept=".csv,text/csv"
          className="hidden"
          onChange={event => {

            handleFile(
              event.target.files?.[0]
            )

            event.target.value = ''

          }}
        />


        <div
          onDragOver={event => {
            event.preventDefault()
            setDragging(true)
          }}

          onDragLeave={() =>
            setDragging(false)
          }

          onDrop={event => {

            event.preventDefault()
            setDragging(false)

            handleFile(
              event.dataTransfer.files?.[0]
            )

          }}

          className={`mt-7 rounded-[24px] border-2 border-dashed p-10 text-center transition-colors ${
            dragging
              ? 'border-[#A38B60] bg-[#EDE7D9]'
              : 'border-[#D6C3A0] bg-[#FAF8F3]'
          }`}
        >

          <div className="mx-auto flex h-20 w-20 items-center justify-center rounded-[24px] bg-[#EDE7D9] text-[#8C754D]">

            <CloudUpload
              size={38}
              strokeWidth={1.4}
            />

          </div>

          <h3 className="heading-serif mt-5 text-2xl">
            Drag and drop your CSV file
          </h3>

          <p className="mt-3 text-sm text-[#766E62]">
            Select a dataset to begin intelligent validation.
          </p>

          <button
            onClick={() =>
              inputRef.current?.click()
            }
            className="mt-6 rounded-xl bg-[#292724] px-6 py-3 text-sm text-white"
          >
            Browse Files
          </button>

          <p className="mt-5 text-xs text-[#766E62]">
            CSV format · Maximum 5 MB · Up to 10,000 rows
          </p>

        </div>


        {file && (

          <div className="mt-5 flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-[#E8E1D5] bg-[#F4F0E8] p-5">

            <div className="flex min-w-0 items-center gap-4">

              <FileSpreadsheet
                size={28}
                className="shrink-0 text-[#5C7965]"
              />

              <div className="min-w-0">

                <p className="break-all text-sm font-semibold">
                  {file.name}
                </p>

                <p className="mt-1 text-xs text-[#766E62]">
                  {(file.size / 1024).toFixed(2)} KB
                </p>

              </div>

            </div>

            <button
              onClick={clearDataset}
              className="flex items-center gap-2 rounded-lg border border-[#E0D5C2] px-4 py-2 text-xs hover:bg-white"
            >

              <Trash2 size={15} />
              Remove Dataset

            </button>

          </div>

        )}


        <div className="mt-6 flex items-start gap-3 text-xs leading-relaxed text-[#766E62]">

          <ShieldCheck
            size={19}
            className="shrink-0 text-[#8C754D]"
          />

          <p>

            Files are processed in request memory and
            are not intentionally saved to disk by this workspace.
            Your upload does not replace our original demo dataset.
            Use synthetic or anonymized customer records only.

          </p>

        </div>

      </section>


      {/* ERROR MESSAGE */}

      {error && (

        <div
          role="alert"
          className="mt-6 flex items-start gap-3 rounded-xl border border-red-200 bg-red-50 p-5 text-sm text-red-700"
        >

          <AlertTriangle
            size={19}
            className="shrink-0"
          />

          {error}

        </div>

      )}


      {/* VALIDATION LOADING */}

      {loading && (

        <section className="mt-8 rounded-2xl border border-[#E8E1D5] bg-white p-12 text-center">

          <RefreshCw
            size={30}
            className="mx-auto animate-spin text-[#A38B60]"
          />

          <h2 className="heading-serif mt-5 text-2xl">
            Understanding your dataset.
          </h2>

          <p className="mt-3 text-sm text-[#766E62]">

            Inspecting features, column mappings
            and customer data quality.

          </p>

        </section>

      )}


      {/* EMPTY WORKSPACE */}

      {!file && !loading && (

        <section className="mt-8 grid grid-cols-1 gap-5 md:grid-cols-3">

          {[
            {
              title: 'Intelligent validation',
              description:
                'Identify missing features and incompatible values before prediction.',
              icon: ListChecks
            },
            {
              title: 'Flexible feature mapping',
              description:
                'Recognize alternative column names and adjust mappings manually.',
              icon: Shuffle
            },
            {
              title: 'Predictive intelligence',
              description:
                'Generate batch churn scores, risk analytics and custom SHAP explanations.',
              icon: BrainCircuit
            }
          ].map(item => (

            <div
              key={item.title}
              className="metric-card rounded-2xl border border-[#E8E1D5] bg-white p-6"
            >

              <div className="inline-flex rounded-xl bg-[#F4F0E8] p-3 text-[#8C754D]">

                <item.icon size={25} />

              </div>

              <h3 className="heading-serif mt-5 text-xl">
                {item.title}
              </h3>

              <p className="mt-3 text-sm leading-relaxed text-[#766E62]">
                {item.description}
              </p>

            </div>

          ))}

        </section>

      )}


      {/* VALIDATION RESULTS */}

      {result && !loading && (

        <>

          <section className="mt-10">

            <div className="flex flex-wrap items-center justify-between gap-4">

              <div>

                <p className="text-xs uppercase tracking-widest text-[#8C754D]">
                  Dataset intelligence
                </p>

                <h2 className="heading-serif mt-3 text-3xl">
                  Your dataset, understood.
                </h2>

              </div>

              <Status status={
                mappingDirty
                  ? 'Review required'
                  : result.status
              } />

            </div>

            <div className="mt-6 grid grid-cols-2 gap-4 lg:grid-cols-4">

              <MetricCard
                title="Customer records"
                value={number(result.quality.total_rows)}
                description="Uploaded dataset rows"
                icon={Database}
              />

              <MetricCard
                title="Dataset columns"
                value={number(result.quality.total_columns)}
                description="Detected CSV attributes"
                icon={Layers}
              />

              <MetricCard
                title="Matched features"
                value={`${result.matched_features}/${result.required_features}`}
                description="Last validated feature mapping"
                icon={Shuffle}
              />

              <MetricCard
                title="Column compatibility"
                value={`${result.compatibility_score.toFixed(1)}%`}
                description="Feature coverage, not model accuracy"
                icon={CheckCircle2}
              />

            </div>

          </section>


          {/* COMPATIBILITY */}

          <section className="mt-6 rounded-2xl bg-[#292724] p-7 text-[#FAF8F3]">

            <div className="flex items-center justify-between gap-4">

              <div>

                <p className="text-xs uppercase tracking-widest text-[#D6C3A0]">
                  Compatibility assessment
                </p>

                <h3 className="heading-serif mt-3 text-2xl">
                  {result.valid_features} of {result.required_features}
                  {' '}features validated
                </h3>

              </div>

              <BrainCircuit
                size={32}
                className="text-[#D6C3A0]"
              />

            </div>

            <div className="mt-6 h-3 overflow-hidden rounded-full bg-white/10">

              <div
                className="h-full rounded-full bg-[#D6C3A0]"
                style={{
                  width: `${
                    result.valid_features /
                    Math.max(result.required_features, 1) *
                    100
                  }%`
                }}
              />

            </div>

            <p className="mt-4 text-sm text-[#C5BDB0]">

              {mappingDirty

                ? 'Mapping changes require revalidation.'

                : result.prediction_ready

                  ? 'All required features passed structural and value validation.'

                  : 'Review the reported issues before running predictions.'

              }

            </p>

          </section>


          {/* CONTROLLED DATA CLEANING */}

          <section className="mt-6 rounded-2xl border border-[#E0D5C2] bg-[#F4F0E8] p-6">

            <div className="flex items-center gap-3">

              <Sparkles
                size={24}
                className="text-[#8C754D]"
              />

              <h3 className="heading-serif text-2xl">
                Intelligent data preparation
              </h3>

            </div>

            <label className="mt-5 flex cursor-pointer items-start gap-3 rounded-xl bg-white p-5">

              <input
                type="checkbox"
                checked={safeClean}
                disabled={analyzing || mappingDirty}
                onChange={event =>
                  changeCleaning(
                    event.target.checked
                  )
                }
                className="mt-1 h-4 w-4 accent-[#8C754D]"
              />

              <span className="text-sm leading-relaxed">

                Allow blank TotalCharges values to be
                replaced with zero only when the
                corresponding customer has zero tenure.

              </span>

            </label>

            <p className="mt-3 text-xs leading-relaxed text-[#766E62]">

              This optional cleaning rule matches the
              original model preparation logic.
              No other missing customer attributes
              will be automatically invented.

            </p>

            {result.quality.repaired_values > 0 && (

              <p className="mt-4 flex items-center gap-2 text-sm font-medium text-[#5C7965]">

                <CheckCircle2 size={17} />

                {result.quality.repaired_values}
                {' '}values repaired successfully.

              </p>

            )}

          </section>


          {/* INTERNAL VALIDATION TABS */}

          <section className="mt-8 rounded-2xl border border-[#E8E1D5] bg-white p-6">

            <nav className="flex flex-wrap gap-2 border-b border-[#E8E1D5] pb-5">

              {tabs.map(tab => (

                <button
                  key={tab.id}
                  onClick={() =>
                    setActiveTab(tab.id)
                  }
                  className={`flex items-center gap-2 rounded-xl px-4 py-3 text-xs font-medium ${
                    activeTab === tab.id
                      ? 'bg-[#292724] text-[#FAF8F3]'
                      : 'bg-[#F4F0E8] text-[#766E62] hover:bg-[#EDE7D9]'
                  }`}
                >

                  <tab.icon size={16} />
                  {tab.label}

                </button>

              ))}

            </nav>


            {/* VALIDATION OVERVIEW */}

            {activeTab === 'validation' && (

              <div className="mt-6">

                <h3 className="heading-serif text-2xl">
                  Intelligent validation report
                </h3>

                <p className="mt-2 text-sm text-[#766E62]">

                  Review compatibility with our
                  {' '}{schema?.model || 'trained'} model.

                </p>

                {mappingDirty && (

                  <p className="mt-4 rounded-lg bg-[#F8E7DB] p-4 text-sm text-[#985633]">
                    Mapping has changed. Revalidate before analysis.
                  </p>

                )}

                <div className="mt-6 overflow-x-auto">

                  <table className="w-full whitespace-nowrap text-left text-sm">

                    <thead className="bg-[#FAF8F3] text-xs text-[#766E62]">

                      <tr>

                        {[
                          'Required feature',
                          'Detected column',
                          'Missing values',
                          'Invalid values',
                          'Status'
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

                      {result.feature_details.map(item => (

                        <tr
                          key={item.feature}
                          className="border-b border-[#F4F0E8] hover:bg-[#FAF8F3]"
                        >

                          <td className="px-4 py-4 font-medium">
                            {item.label}
                          </td>

                          <td className="px-4 py-4 text-[#766E62]">
                            {item.mapped_column || 'Not detected'}
                          </td>

                          <td className="px-4 py-4">
                            {item.mapped_column
                              ? item.missing_values
                              : '—'}
                          </td>

                          <td className="px-4 py-4">
                            {item.mapped_column
                              ? item.invalid_values
                              : '—'}
                          </td>

                          <td className="px-4 py-4">
                            <Status status={item.status} />
                          </td>

                        </tr>

                      ))}

                    </tbody>

                  </table>

                </div>

                <button
                  onClick={() =>
                    setActiveTab('mapping')
                  }
                  className="mt-6 flex items-center gap-2 rounded-xl bg-[#292724] px-5 py-3 text-sm text-white"
                >

                  Review Feature Mapping
                  <ArrowRight size={16} />

                </button>

              </div>

            )}


            {/* FEATURE MAPPING */}

            {activeTab === 'mapping' && (

              <div className="mt-6">

                <h3 className="heading-serif text-2xl">
                  Intelligent feature mapping
                </h3>

                <p className="mt-3 text-sm leading-relaxed text-[#766E62]">

                  Connect every required model feature
                  to its corresponding CSV column.

                </p>

                <div className="mt-6 grid grid-cols-1 gap-4 md:grid-cols-2">

                  {result.feature_details.map(item => (

                    <div
                      key={item.feature}
                      className="rounded-xl border border-[#E8E1D5] bg-[#FAF8F3] p-4"
                    >

                      <label className="block text-sm font-medium">

                        {item.label}

                        <span className="ml-2 text-xs text-[#8C754D]">
                          {item.feature}
                        </span>

                        <select
                          value={mapping[item.feature] || ''}
                          disabled={analyzing}
                          onChange={event =>
                            updateMapping(
                              item.feature,
                              event.target.value
                            )
                          }
                          className="mt-3 w-full rounded-lg border border-[#E0D5C2] bg-white px-3 py-3 text-sm"
                        >

                          <option value="">
                            Select dataset column
                          </option>

                          {result.columns.map(column => (

                            <option
                              key={column}
                              value={column}
                              disabled={
                                (
                                  usedColumns.includes(column) &&
                                  mapping[item.feature] !== column
                                ) ||
                                column === result.target.column ||
                                column === result.customer_id_column
                              }
                            >

                              {column}

                            </option>

                          ))}

                        </select>

                      </label>

                      {item.expected_values.length > 0 && (

                        <p className="mt-3 text-[11px] leading-relaxed text-[#766E62]">

                          Accepted values:
                          {' '}{item.expected_values.join(', ')}

                        </p>

                      )}

                    </div>

                  ))}

                </div>


                {duplicateMapping && (

                  <p className="mt-4 text-sm text-red-600">
                    One column cannot represent multiple features.
                  </p>

                )}

                <div className="mt-6 flex flex-wrap gap-3">

                  <button
                    disabled={duplicateMapping || analyzing}
                    onClick={() =>
                      validateFile(
                        file,
                        mapping,
                        safeClean
                      )
                    }
                    className="flex items-center gap-2 rounded-xl bg-[#292724] px-5 py-3 text-sm text-white disabled:opacity-50"
                  >

                    <CheckCircle2 size={18} />
                    Apply & Revalidate

                  </button>

                  <button
                    disabled={analyzing}
                    onClick={() =>
                      validateFile(
                        file,
                        null,
                        safeClean
                      )
                    }
                    className="flex items-center gap-2 rounded-xl border border-[#E0D5C2] px-5 py-3 text-sm hover:bg-[#F4F0E8]"
                  >

                    <RefreshCw size={16} />
                    Auto Detect Again

                  </button>

                </div>

              </div>

            )}


            {/* DATASET PREVIEW */}

            {activeTab === 'preview' && (

              <div className="mt-6">

                <h3 className="heading-serif text-2xl">
                  Explore your dataset
                </h3>

                <p className="mt-2 text-sm text-[#766E62]">

                  Showing the first
                  {' '}{result.preview.length}
                  {' '}prepared records.

                </p>

                <div className="mt-6 max-h-[500px] overflow-auto">

                  <table className="w-full whitespace-nowrap text-left text-xs">

                    <thead className="sticky top-0 bg-[#EDE7D9]">

                      <tr>

                        <th className="px-4 py-4">
                          Row
                        </th>

                        {result.columns.map(column => (

                          <th
                            key={column}
                            className="px-4 py-4 font-medium"
                          >
                            {column}
                          </th>

                        ))}

                      </tr>

                    </thead>

                    <tbody>

                      {result.preview.map((row, index) => (

                        <tr
                          key={index}
                          className="border-b border-[#F4F0E8] hover:bg-[#FAF8F3]"
                        >

                          <td className="px-4 py-4 text-[#8C754D]">
                            {index + 1}
                          </td>

                          {result.columns.map(column => (

                            <td
                              key={column}
                              className="max-w-[260px] truncate px-4 py-4"
                              title={String(row[column] ?? '')}
                            >

                              {row[column] === ''

                                ? (
                                  <span className="text-[#B47751]">
                                    Missing
                                  </span>
                                )

                                : String(row[column] ?? '')

                              }

                            </td>

                          ))}

                        </tr>

                      ))}

                    </tbody>

                  </table>

                </div>

              </div>

            )}


            {/* DATA QUALITY */}

            {activeTab === 'quality' && (

              <div className="mt-6">

                <h3 className="heading-serif text-2xl">
                  Data quality assessment
                </h3>

                <div className="mt-6 grid grid-cols-2 gap-4 lg:grid-cols-4">

                  {[
                    [
                      'Missing cells',
                      result.quality.missing_cells
                    ],
                    [
                      'Duplicate records',
                      result.quality.duplicate_rows
                    ],
                    [
                      'Duplicate customer IDs',
                      result.quality.duplicate_customer_ids
                    ],
                    [
                      'Repaired values',
                      result.quality.repaired_values
                    ]
                  ].map(([label, value]) => (

                    <div
                      key={label}
                      className="rounded-xl bg-[#F4F0E8] p-5"
                    >

                      <p className="text-xs text-[#766E62]">
                        {label}
                      </p>

                      <h4 className="mt-3 text-2xl font-semibold">
                        {number(value)}
                      </h4>

                    </div>

                  ))}

                </div>

                <div className="mt-6 rounded-xl border border-[#E8E1D5] p-5">

                  <h4 className="font-semibold">
                    Historical churn labels
                  </h4>

                  <p className="mt-3 text-sm text-[#766E62]">

                    {result.target.available

                      ? `Valid churn labels detected in "${result.target.column}".`

                      : 'No valid churn labels detected. Observed churn statistics will be unavailable.'

                    }

                  </p>

                </div>

                <div className="mt-6 rounded-xl border border-[#E8E1D5] p-5">

                  <h4 className="font-semibold">
                    Additional dataset columns
                  </h4>

                  <p className="mt-3 break-words text-sm text-[#766E62]">

                    {result.extra_columns.length

                      ? result.extra_columns.join(', ')

                      : 'No additional columns.'

                    }

                  </p>

                </div>


                {result.feature_details
                  .filter(item =>
                    item.examples.length > 0
                  )
                  .map(item => (

                    <div
                      key={item.feature}
                      className="mt-4 rounded-xl bg-[#F8E7DB] p-4"
                    >

                      <p className="text-sm font-semibold text-[#985633]">
                        {item.feature}
                      </p>

                      {item.examples.map(example => (

                        <p
                          key={example.row}
                          className="mt-2 break-all text-xs text-[#985633]"
                        >

                          Record {example.row}:
                          {' '}{example.value || '(empty)'}
                          {' '}— {example.issue}

                        </p>

                      ))}

                    </div>

                  ))}


                <div className="mt-6 space-y-3">

                  {result.warnings.map((warning, index) => (

                    <div
                      key={index}
                      className="flex items-start gap-3 rounded-xl bg-[#F4F0E8] p-4 text-sm text-[#766E62]"
                    >

                      <Info
                        size={18}
                        className="shrink-0 text-[#8C754D]"
                      />

                      {warning}

                    </div>

                  ))}

                </div>

              </div>

            )}

          </section>


          {/* PREDICTIVE READINESS */}

          <section className="mt-8 rounded-[28px] border border-[#E0D5C2] bg-[#EDE7D9] p-7">

            <div className="flex items-start gap-4">

              <div className="rounded-xl bg-[#292724] p-3 text-[#D6C3A0]">

                <BrainCircuit size={25} />

              </div>

              <div>

                <h2 className="heading-serif text-2xl">
                  Ready for predictive intelligence?
                </h2>

                <p className="mt-3 text-sm leading-relaxed text-[#766E62]">

                  Confirm your feature mappings and let
                  RetainIQ generate customer-level
                  predictions and business insights.

                </p>

              </div>

            </div>


            <label className="mt-6 flex cursor-pointer items-start gap-3 rounded-xl bg-white/70 p-5">

              <input
                type="checkbox"
                checked={confirmed}
                disabled={
                  !result.prediction_ready ||
                  mappingDirty ||
                  analyzing
                }
                onChange={event => {

                  setConfirmed(
                    event.target.checked
                  )

                  if (!event.target.checked) {
                    setAnalysis(null)
                  }

                }}
                className="mt-1 h-4 w-4 accent-[#8C754D]"
              />

              <span className="text-sm leading-relaxed">

                I confirm that the mapped columns
                represent compatible telecom customer
                features, including tenure in months
                and charges in USD.

              </span>

            </label>


            <div className="mt-5 flex flex-wrap items-center gap-3">

              <Status status={
                analysis
                  ? 'Analysis complete'
                  : ready
                    ? 'Compatible'
                    : 'Review required'
              } />

              <p className="text-xs text-[#766E62]">

                {ready
                  ? 'Your dataset is ready for prediction.'
                  : 'Complete validation and confirm the mappings.'}

              </p>

            </div>


            <button
              disabled={!ready || analyzing || loading}
              onClick={analyzeCustomerDataset}
              className="mt-6 flex items-center gap-2 rounded-xl bg-[#292724] px-5 py-3 text-sm text-white hover:bg-[#48433B] disabled:cursor-not-allowed disabled:opacity-50"
            >

              {analyzing

                ? (
                  <RefreshCw
                    size={18}
                    className="animate-spin"
                  />
                )

                : <BrainCircuit size={18} />

              }

              {analyzing

                ? 'Analyzing Customer Dataset...'

                : analysis

                  ? 'Run Analysis Again'

                  : 'Analyze Customer Dataset'

              }

              {!analyzing && <ArrowRight size={17} />}

            </button>

          </section>

        </>

      )}


      {/* PREDICTION LOADING */}

      {analyzing && (

        <section className="mt-8 rounded-2xl border border-[#E8E1D5] bg-white p-12 text-center">

          <RefreshCw
            size={32}
            className="mx-auto animate-spin text-[#A38B60]"
          />

          <h2 className="heading-serif mt-5 text-2xl">
            Turning data into intelligence.
          </h2>

          <p className="mt-3 text-sm text-[#766E62]">

            Running batch churn predictions,
            customer segmentation and revenue calculations.

          </p>

        </section>

      )}


      {/* CUSTOM PREDICTION RESULTS */}

      {analysis && !analyzing && (

        <div
          ref={resultsRef}
          className="mt-10 scroll-mt-8"
        >

          <DiscoveryResults
            data={analysis}
            file={file}
            mapping={mapping}
            safeClean={safeClean}
          />

        </div>

      )}


      {/* MODEL REQUIREMENTS */}

      {schema && (

        <section className="mt-8 rounded-2xl border border-[#E8E1D5] bg-white p-6">

          <div className="flex items-center gap-3">

            <CircleHelp
              size={22}
              className="text-[#8C754D]"
            />

            <h3 className="heading-serif text-xl">
              Understanding dataset requirements
            </h3>

          </div>

          <p className="mt-4 text-sm leading-relaxed text-[#766E62]">

            RetainIQ AI uses {schema.model},
            trained on historical telecom customer data.
            The model requires {schema.features.length}
            {' '}compatible input features. Alternative column
            names are supported through feature mapping.

          </p>

          <p className="mt-3 text-xs leading-relaxed text-[#766E62]">

            The uploaded dataset is analyzed independently
            without retraining or replacing the existing model.
            Predictions may be unreliable on populations
            substantially different from the training dataset.

          </p>

        </section>

      )}


      <footer className="mt-14 border-t border-[#E0D5C2] py-7 text-center text-xs text-[#766E62]">

        RetainIQ AI · Data Discovery Studio · Version 7.5

      </footer>

    </main>

  )
}
