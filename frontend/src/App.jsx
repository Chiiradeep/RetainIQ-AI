
import { useEffect, useState } from 'react'
import axios from 'axios'

import {
  ArrowUpRight,
  ArrowRight,
  Users,
  UserCheck,
  UserMinus,
  Activity,
  TrendingUp,
  RefreshCw,
  Database,
  ShieldCheck,
  Sparkles,
  DollarSign,
  Layers,
  BarChart3,
  House,
  Menu,
  X
} from 'lucide-react'

import {
  PieChart,
  Pie,
  Cell,
  ResponsiveContainer,
  Tooltip
} from 'recharts'

import Analytics from './Analytics'


const API_URL =
  import.meta.env.VITE_API_URL ||
  'http://127.0.0.1:8000'


function MetricCard({
  title,
  value,
  subtitle,
  icon: Icon,
  accent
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

      <h2
        className="mt-5 text-4xl font-semibold tracking-tight"
        style={{
          color: accent || '#292724'
        }}
      >
        {value}
      </h2>

      <p className="mt-3 text-xs text-[#766E62]">
        {subtitle}
      </p>

    </div>

  )
}


function FeatureCard({
  icon: Icon,
  title,
  description,
  label,
  onClick
}) {

  return (

    <div className="metric-card rounded-2xl border border-[#E8E1D5] bg-white p-6">

      <div className="flex items-center justify-between">

        <div className="rounded-xl bg-[#F4F0E8] p-3 text-[#8C754D]">
          <Icon size={22} strokeWidth={1.7} />
        </div>

        <span className="rounded-full bg-[#F4F0E8] px-3 py-1 text-xs text-[#8C754D]">
          {label}
        </span>

      </div>

      <h3 className="mt-5 text-lg font-semibold">
        {title}
      </h3>

      <p className="mt-3 text-sm leading-relaxed text-[#766E62]">
        {description}
      </p>

      {onClick && (

        <button
          onClick={onClick}
          className="mt-5 flex items-center gap-2 text-sm font-semibold text-[#8C754D] hover:text-[#292724]"
        >
          Explore feature
          <ArrowUpRight size={16} />
        </button>

      )}

    </div>

  )
}


export default function App() {

  const [page, setPage] = useState('home')
  const [mobileMenu, setMobileMenu] = useState(false)

  const [data, setData] = useState(null)
  const [status, setStatus] = useState('connecting')
  const [error, setError] = useState('')


  async function fetchData() {

    setStatus('connecting')
    setError('')

    try {

      const response = await axios.get(
        `${API_URL}/api/overview`,
        { timeout: 10000 }
      )

      setData(response.data)
      setStatus('online')

    } catch (err) {

      setStatus('offline')

      setError(
        typeof err.response?.data?.detail === 'string'
          ? err.response.data.detail
          : 'Unable to connect to FastAPI backend.'
      )

    }

  }


  useEffect(() => {

    fetchData()

  }, [])


  // Check backend status periodically

  useEffect(() => {

    const timer = setInterval(async () => {

      try {

        await axios.get(
          `${API_URL}/api/health`,
          { timeout: 5000 }
        )

        setStatus('online')

      } catch {

        setStatus('offline')

      }

    }, 30000)

    return () => clearInterval(timer)

  }, [])


  function navigate(destination) {

    setPage(destination)
    setMobileMenu(false)

    window.scrollTo({
      top: 0,
      behavior: 'instant'
    })

  }


  function scrollToSection(id) {

    document.getElementById(id)
      ?.scrollIntoView({
        behavior: 'smooth'
      })

  }


  const distribution = data
    ? [
        {
          name: 'Retained',
          value: data.retained_customers
        },
        {
          name: 'Churned',
          value: data.churned_customers
        }
      ]
    : []


  const retentionRate = data
    ? data.retention_rate.toFixed(2)
    : '0.00'


  return (

    <div className="min-h-screen bg-[#FAF8F3] text-[#292724]">


      {/* Navigation */}

      <header className="sticky top-0 z-50 border-b border-[#E8E1D5] bg-[#FAF8F3]/95 backdrop-blur-xl">

        <div className="mx-auto flex max-w-7xl items-center justify-between gap-4 px-5 py-5 md:px-8">


          {/* Brand */}

          <button
            onClick={() => navigate('home')}
            className="flex items-center gap-3 text-left"
          >

            <div className="rounded-xl bg-[#292724] p-3 text-[#D6C3A0]">

              <TrendingUp
                size={25}
                strokeWidth={1.7}
              />

            </div>

            <div>

              <h1 className="heading-serif text-2xl font-bold tracking-tight">
                RetainIQ<span className="text-[#A38B60]">.</span>
              </h1>

              <p className="text-[9px] font-semibold uppercase tracking-[0.18em] text-[#8C754D]">
                Customer Intelligence
              </p>

            </div>

          </button>


          {/* Desktop navigation */}

          <nav className="hidden items-center gap-3 md:flex">

            <button
              onClick={() => navigate('home')}
              className={`flex items-center gap-2 rounded-xl px-4 py-3 text-sm font-medium ${
                page === 'home'
                  ? 'bg-[#EDE7D9] text-[#292724]'
                  : 'text-[#766E62] hover:bg-[#F4F0E8]'
              }`}
            >

              <House size={16} />

              Home

            </button>


            <button
              onClick={() => navigate('analytics')}
              className={`flex items-center gap-2 rounded-xl px-4 py-3 text-sm font-medium ${
                page === 'analytics'
                  ? 'bg-[#EDE7D9] text-[#292724]'
                  : 'text-[#766E62] hover:bg-[#F4F0E8]'
              }`}
            >

              <BarChart3 size={17} />

              Customer Analytics

            </button>

          </nav>


          {/* Backend status */}

          <div className="flex items-center gap-3">

            <div className="flex items-center gap-2 rounded-full border border-[#E8E1D5] bg-white px-3 py-2 text-xs">

              <span
                className={`h-2 w-2 rounded-full ${
                  status === 'online'
                    ? 'bg-emerald-500'
                    : status === 'connecting'
                      ? 'animate-pulse bg-amber-400'
                      : 'bg-red-500'
                }`}
              />

              <span className="text-[#766E62]">

                {status === 'online'
                  ? 'Connected'
                  : status === 'connecting'
                    ? 'Connecting'
                    : 'Offline'}

              </span>

            </div>

            <button
              onClick={() =>
                setMobileMenu(!mobileMenu)
              }
              aria-label="Toggle navigation"
              aria-expanded={mobileMenu}
              className="md:hidden"
            >

              {mobileMenu
                ? <X size={22} />
                : <Menu size={22} />}

            </button>

          </div>

        </div>


        {/* Mobile navigation */}

        {mobileMenu && (

          <nav className="space-y-2 border-t border-[#E8E1D5] px-5 py-4 md:hidden">

            <button
              onClick={() => navigate('home')}
              className="block w-full rounded-lg bg-[#F4F0E8] p-3 text-left text-sm"
            >
              Home
            </button>

            <button
              onClick={() => navigate('analytics')}
              className="block w-full rounded-lg bg-[#F4F0E8] p-3 text-left text-sm"
            >
              Customer Analytics
            </button>

          </nav>

        )}

      </header>


      <main className="mx-auto max-w-7xl px-5 py-10 md:px-8">


        {page === 'analytics' ? (

          <Analytics />

        ) : (

          <>


            {/* Homepage hero */}

            <section className="hero-pattern fade-in overflow-hidden rounded-[32px] border border-[#E0D5C2] bg-[#EDE7D9] px-7 py-16 md:px-14 md:py-24">

              <div className="mb-6 inline-flex items-center gap-2 rounded-full border border-[#D6C3A0] bg-white/50 px-4 py-2">

                <Sparkles
                  size={14}
                  className="text-[#8C754D]"
                />

                <span className="text-[10px] font-semibold uppercase tracking-[0.18em] text-[#8C754D]">
                  Customer Retention Intelligence
                </span>

              </div>


              <h2 className="heading-serif max-w-4xl text-5xl font-medium leading-[1.15] tracking-tight md:text-7xl">

                Beyond predictions.

                <br />

                <span className="italic text-[#8C754D]">
                  Better relationships.
                </span>

              </h2>


              <p className="mt-7 max-w-xl text-base leading-relaxed text-[#766E62] md:text-lg">

                Understand customer behavior, uncover churn
                patterns and turn customer data into smarter
                retention decisions.

              </p>


              <div className="mt-9 flex flex-wrap gap-3">

                <button
                  onClick={() => navigate('analytics')}
                  className="flex items-center gap-3 rounded-xl bg-[#292724] px-6 py-4 text-sm font-medium text-white hover:bg-[#48433B]"
                >

                  Explore Analytics

                  <ArrowUpRight size={18} />

                </button>


                <button
                  onClick={() =>
                    scrollToSection('capabilities')
                  }
                  className="flex items-center gap-3 rounded-xl border border-[#BBA989] bg-white/40 px-6 py-4 text-sm font-medium hover:bg-white"
                >

                  Discover Platform

                  <ArrowRight size={17} />

                </button>

              </div>


              <div className="mt-12 flex flex-wrap gap-6 text-xs text-[#766E62]">

                <div className="flex items-center gap-2">
                  <Database size={15} />
                  Customer dataset
                </div>

                <div className="flex items-center gap-2">
                  <Activity size={15} />
                  API-powered analytics
                </div>

                <div className="flex items-center gap-2">
                  <ShieldCheck size={15} />
                  Explainable AI roadmap
                </div>

              </div>

            </section>


            {/* Customer overview */}

            <section className="fade-in mt-16">

              <div className="mb-7 flex items-center justify-between gap-4">

                <div>

                  <p className="text-xs font-semibold uppercase tracking-[0.2em] text-[#8C754D]">
                    01 / Analytics
                  </p>

                  <h2 className="heading-serif mt-2 text-3xl font-medium md:text-4xl">
                    Customer overview
                  </h2>

                  <p className="mt-2 text-sm text-[#766E62]">
                    Essential insights from your customer dataset.
                  </p>

                </div>

                <button
                  onClick={fetchData}
                  disabled={status === 'connecting'}
                  aria-label="Refresh customer overview"
                  className="flex items-center gap-2 rounded-xl border border-[#E0D5C2] bg-white px-4 py-3 text-sm hover:bg-[#EDE7D9]"
                >

                  <RefreshCw
                    size={16}
                    className={
                      status === 'connecting'
                        ? 'animate-spin'
                        : ''
                    }
                  />

                  <span className="hidden sm:inline">
                    Refresh
                  </span>

                </button>

              </div>


              {error && (

                <div className="mb-6 rounded-xl border border-red-200 bg-red-50 p-5 text-sm text-red-700">
                  {error}
                  {data && ' Previously loaded metrics are shown.'}
                </div>

              )}


              {status === 'connecting' && !data && (

                <div className="mb-6 rounded-xl bg-[#EDE7D9] p-5 text-sm text-[#766E62]">
                  Loading customer intelligence...
                </div>

              )}


              <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-4">

                <MetricCard
                  title="Total Customers"
                  value={data
                    ? data.total_customers.toLocaleString()
                    : '—'}
                  subtitle="Total customer records"
                  icon={Users}
                />

                <MetricCard
                  title="Churn Rate"
                  value={data
                    ? `${data.churn_rate}%`
                    : '—'}
                  subtitle="Customers who discontinued"
                  icon={Activity}
                  accent="#B47751"
                />

                <MetricCard
                  title="Retained Customers"
                  value={data
                    ? data.retained_customers.toLocaleString()
                    : '—'}
                  subtitle="Customers who remained"
                  icon={UserCheck}
                  accent="#5C7965"
                />

                <MetricCard
                  title="Churned Customers"
                  value={data
                    ? data.churned_customers.toLocaleString()
                    : '—'}
                  subtitle="Recorded customer departures"
                  icon={UserMinus}
                  accent="#8C754D"
                />

              </div>


              {data && data.total_customers > 0 && (

                <div className="mt-6 grid grid-cols-1 gap-6 lg:grid-cols-5">


                  <div className="rounded-2xl border border-[#E8E1D5] bg-white p-7 lg:col-span-3">

                    <h3 className="heading-serif text-2xl font-medium">
                      Customer distribution
                    </h3>

                    <p className="mt-2 text-sm text-[#766E62]">
                      Retained versus churned customers
                    </p>


                    <div className="flex flex-col items-center gap-5 md:flex-row">

                      <div className="relative h-[260px] w-full md:w-3/5">

                        <ResponsiveContainer
                          width="100%"
                          height="100%"
                        >

                          <PieChart>

                            <Pie
                              data={distribution}
                              dataKey="value"
                              nameKey="name"
                              innerRadius={75}
                              outerRadius={100}
                              paddingAngle={3}
                              stroke="none"
                            >

                              <Cell fill="#292724" />
                              <Cell fill="#D6C3A0" />

                            </Pie>

                            <Tooltip
                              formatter={(value) =>
                                Number(value).toLocaleString()
                              }
                              contentStyle={{
                                borderRadius: '12px',
                                border: '1px solid #E8E1D5'
                              }}
                            />

                          </PieChart>

                        </ResponsiveContainer>


                        <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center">

                          <span className="text-3xl font-semibold">
                            {retentionRate}%
                          </span>

                          <span className="mt-1 text-xs text-[#8C754D]">
                            Retention rate
                          </span>

                        </div>

                      </div>


                      <div className="w-full flex-1 space-y-5">

                        <div className="flex items-center justify-between gap-4">

                          <span className="flex items-center gap-2 text-sm text-[#766E62]">

                            <span className="h-3 w-3 rounded-full bg-[#292724]" />

                            Retained

                          </span>

                          <strong>
                            {data.retained_customers.toLocaleString()}
                          </strong>

                        </div>


                        <div className="flex items-center justify-between gap-4">

                          <span className="flex items-center gap-2 text-sm text-[#766E62]">

                            <span className="h-3 w-3 rounded-full bg-[#D6C3A0]" />

                            Churned

                          </span>

                          <strong>
                            {data.churned_customers.toLocaleString()}
                          </strong>

                        </div>

                      </div>

                    </div>

                  </div>


                  {/* Retention intelligence */}

                  <div className="rounded-2xl bg-[#292724] p-7 text-[#FAF8F3] lg:col-span-2">

                    <p className="text-xs font-medium uppercase tracking-[0.18em] text-[#D6C3A0]">
                      Retention intelligence
                    </p>

                    <h3 className="heading-serif mt-5 text-2xl">
                      Customer retention
                    </h3>

                    <h2 className="mt-5 text-5xl font-semibold text-[#D6C3A0]">
                      {retentionRate}%
                    </h2>

                    <div className="mt-6 h-2 overflow-hidden rounded-full bg-white/10">

                      <div
                        className="h-full rounded-full bg-[#D6C3A0]"
                        style={{
                          width: `${retentionRate}%`
                        }}
                      />

                    </div>

                    <p className="mt-4 text-sm leading-relaxed text-[#C5BDB0]">

                      {data.retained_customers.toLocaleString()} of{' '}
                      {data.total_customers.toLocaleString()} customers
                      remained with the business in this dataset.

                    </p>

                    <div className="mt-7 border-t border-white/10 pt-6">

                      <div className="flex items-center gap-2 text-[#D6C3A0]">

                        <DollarSign size={17} />

                        <span className="text-sm">
                          Average monthly charge
                        </span>

                      </div>

                      <h3 className="mt-3 text-3xl font-semibold">
                        ${data.average_monthly_charge.toFixed(2)}
                      </h3>

                    </div>

                  </div>

                </div>

              )}

            </section>


            {/* Platform capabilities */}

            <section
              id="capabilities"
              className="mt-16 scroll-mt-28"
            >

              <p className="text-xs font-semibold uppercase tracking-[0.2em] text-[#8C754D]">
                02 / Platform
              </p>

              <h2 className="heading-serif mt-2 text-3xl font-medium md:text-4xl">
                Intelligence, built for retention.
              </h2>

              <p className="mt-3 max-w-xl text-sm leading-relaxed text-[#766E62]">

                Our platform combines business analytics,
                machine learning and explainable intelligence.

              </p>


              <div className="mt-7 grid grid-cols-1 gap-5 md:grid-cols-3">

                <FeatureCard
                  icon={BarChart3}
                  title="Customer Analytics"
                  description="Explore customer demographics, subscription patterns and key churn indicators using interactive charts and filters."
                  label="Available"
                  onClick={() => navigate('analytics')}
                />

                <FeatureCard
                  icon={Layers}
                  title="Predictive Intelligence"
                  description="Use machine learning to estimate customer churn probability and identify high-risk customer segments."
                  label="Upcoming"
                />

                <FeatureCard
                  icon={Sparkles}
                  title="Explainable AI"
                  description="Understand the factors influencing individual predictions through SHAP-based explanations."
                  label="Upcoming"
                />

              </div>

            </section>

          </>

        )}


        {/* Shared footer */}

        <footer className="mt-16 flex flex-col items-center justify-between gap-4 border-t border-[#E0D5C2] py-8 md:flex-row">

          <div>

            <h3 className="heading-serif text-xl font-semibold">
              RetainIQ<span className="text-[#A38B60]">.</span>
            </h3>

            <p className="mt-1 text-xs text-[#766E62]">
              Customer Retention Intelligence Platform
            </p>

          </div>

          <p className="text-xs text-[#766E62]">
            Built with React, FastAPI & Tailwind CSS
          </p>

          <span className="rounded-full border border-[#E0D5C2] px-4 py-2 text-xs text-[#8C754D]">
            Version 2.0
          </span>

        </footer>

      </main>

    </div>

  )
}
