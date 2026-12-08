
import {
  StrictMode,
  useState
} from 'react'

import {
  createRoot
} from 'react-dom/client'

import {
  LayoutDashboard,
  ChartNoAxesCombined,
  BrainCircuit,
  Sparkles,
  ShieldAlert,
  HeartHandshake,
  Database,
  ArrowUpRight
} from 'lucide-react'


import './index.css'

import App from './App.jsx'

import ExecutiveDashboard from './ExecutiveDashboard.jsx'

import ModelLab from './ModelLab.jsx'

import Explainability from './Explainability.jsx'

import RiskIntelligence from './RiskIntelligence.jsx'

import RetentionStudio from './RetentionStudio.jsx'

import DataDiscovery from './DataDiscovery.jsx'


// =====================================
// MAIN WORKSPACE
// =====================================

function Workspace() {

  const [workspace, setWorkspace] =
    useState('analytics')


  // =====================================
  // ORIGINAL SIX WORKSPACES
  // =====================================

  const navigation = [

    {
      id: 'analytics',
      label: 'Customer Intelligence',
      icon: ChartNoAxesCombined
    },

    {
      id: 'executive',
      label: 'Executive Dashboard',
      icon: LayoutDashboard
    },

    {
      id: 'model',
      label: 'Model Intelligence Lab',
      icon: BrainCircuit
    },

    {
      id: 'explain',
      label: 'Explainable AI Studio',
      icon: Sparkles
    },

    {
      id: 'risk',
      label: 'Risk & Revenue Intelligence',
      icon: ShieldAlert
    },

    {
      id: 'retention',
      label: 'Retention Strategy Studio',
      icon: HeartHandshake
    }

  ]


  // =====================================
  // WORKSPACE NAVIGATION
  // =====================================

  function navigate(destination) {

    setWorkspace(destination)

    window.scrollTo({

      top: 0,

      behavior: 'instant'

    })

  }


  const discoveryActive =
    workspace === 'discovery'


  return (

    <div className="min-h-screen bg-[#FAF8F3] text-[#292724]">


      {/* =====================================
          PREMIUM WORKSPACE NAVIGATION
      ===================================== */}

      <header className="workspace-navigation border-b border-[#E0D5C2] bg-[#292724]">

        <div className="mx-auto max-w-7xl px-5 py-4 md:px-8">


          {/* TOP HEADER */}

          <div className="flex flex-wrap items-center justify-between gap-4">


            {/* PLATFORM BRANDING */}

            <div className="min-w-0">

              <p className="text-[11px] font-semibold uppercase tracking-[0.2em] text-[#D6C3A0]">

                RetainIQ / Workspace

              </p>

              <p className="mt-2 text-[10px] uppercase tracking-wider text-[#C5BDB0]">

                Customer Retention Intelligence Platform

              </p>

            </div>


            {/* DEDICATED DATA DISCOVERY BUTTON */}

            <button

              type="button"

              onClick={() =>
                navigate('discovery')
              }

              aria-current={
                discoveryActive
                  ? 'page'
                  : undefined
              }

              className={`group inline-flex shrink-0 items-center gap-3 rounded-xl border px-5 py-3 text-xs font-semibold transition-all duration-200 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#D6C3A0] ${

                discoveryActive

                  ? 'border-[#D6C3A0] bg-[#FAF8F3] text-[#292724] shadow-md'

                  : 'border-[#D6C3A0] bg-[#D6C3A0] text-[#292724] hover:border-[#EDE7D9] hover:bg-[#EDE7D9]'

              }`}

            >

              <Database
                size={17}
                strokeWidth={1.8}
              />

              <span>

                Data Discovery Studio

              </span>

              <ArrowUpRight

                size={15}

                strokeWidth={1.8}

                className="transition-transform duration-200 group-hover:-translate-y-0.5 group-hover:translate-x-0.5"

              />

            </button>

          </div>


          {/* SUBTLE DIVIDER */}

          <div className="my-4 h-px bg-[#504A41]" />


          {/* ORIGINAL SIX-ITEM NAVIGATION */}

          <nav

            aria-label="Main workspaces"

            className="grid grid-cols-2 gap-2 sm:grid-cols-3 xl:grid-cols-6"

          >

            {navigation.map(({

              id,

              label,

              icon: Icon

            }) => (

              <button

                key={id}

                type="button"

                onClick={() =>
                  navigate(id)
                }

                aria-current={

                  workspace === id

                    ? 'page'

                    : undefined

                }

                className={`flex min-h-[46px] items-center justify-center gap-2 rounded-lg px-2 py-3 text-[11px] font-medium leading-tight transition-all duration-200 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#D6C3A0] ${

                  workspace === id

                    ? 'bg-[#D6C3A0] text-[#292724]'

                    : 'text-[#FAF8F3] hover:bg-white/10'

                }`}

              >

                <Icon

                  size={16}

                  strokeWidth={1.8}

                  className="shrink-0"

                />

                <span className="text-center">

                  {label}

                </span>

              </button>

            ))}

          </nav>

        </div>

      </header>


      {/* =====================================
          CUSTOMER INTELLIGENCE
      ===================================== */}

      <div hidden={workspace !== 'analytics'}>

        <App />

      </div>


      {/* =====================================
          EXECUTIVE DASHBOARD
      ===================================== */}

      {workspace === 'executive' && (

        <ExecutiveDashboard />

      )}


      {/* =====================================
          MODEL INTELLIGENCE LAB
      ===================================== */}

      {workspace === 'model' && (

        <ModelLab />

      )}


      {/* =====================================
          EXPLAINABLE AI STUDIO
      ===================================== */}

      {workspace === 'explain' && (

        <Explainability />

      )}


      {/* =====================================
          RISK & REVENUE INTELLIGENCE
      ===================================== */}

      {workspace === 'risk' && (

        <RiskIntelligence />

      )}


      {/* =====================================
          RETENTION STRATEGY STUDIO
      ===================================== */}

      {workspace === 'retention' && (

        <RetentionStudio />

      )}


      {/* =====================================
          DATA DISCOVERY STUDIO
      ===================================== */}

      {workspace === 'discovery' && (

        <DataDiscovery />

      )}

    </div>

  )

}


// =====================================
// APPLICATION ROOT
// =====================================

createRoot(

  document.getElementById('root')

).render(

  <StrictMode>

    <Workspace />

  </StrictMode>

)
