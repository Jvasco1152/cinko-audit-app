import { useEffect, useState, useRef } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import { ArrowLeft, Download, Sparkles, Loader2, Printer, Share2 } from 'lucide-react'
import { useAudit } from '../context/AuditContext'
import { AUDIT_SECTIONS } from '../data/sections'
import { generateFullReport } from '../lib/groq'
import { getSettings } from '../lib/storage'

function SeverityBadge({ severity }) {
  if (severity === 'muy_grave') return <span className="text-xs font-bold text-red-700 bg-red-100 px-2 py-0.5 rounded border border-red-200">MUY GRAVE</span>
  if (severity === 'grave') return <span className="text-xs font-bold text-amber-700 bg-amber-100 px-2 py-0.5 rounded border border-amber-200">GRAVE</span>
  return <span className="text-xs font-bold text-green-700 bg-green-100 px-2 py-0.5 rounded border border-green-200">Sin novedad</span>
}

function ReportSection({ section, data }) {
  if (!data) return null
  const hasMaintenanceFinding = data.maintenanceFinding === true
  const hasRegulatoryFinding = data.regulatoryFinding === true

  return (
    <div className="mb-6 break-inside-avoid">
      <div className="flex items-center gap-2 mb-2">
        <span className="text-sm font-bold text-gray-800">{section.number} {section.name}</span>
        <SeverityBadge severity={data.severity} />
      </div>

      {/* Maintenance */}
      <div className="mb-2">
        <div className="flex items-center gap-2 text-xs text-gray-500 mb-1">
          <span className={`w-2 h-2 rounded-full ${hasMaintenanceFinding ? 'bg-red-400' : 'bg-green-400'}`} />
          <span className="font-semibold">Hallazgo de Mantenimiento:</span>
          <span>{hasMaintenanceFinding ? 'SI' : 'NO'}</span>
        </div>
        {hasMaintenanceFinding && data.maintenanceDescription && (
          <p className="text-xs text-gray-700 ml-4 bg-gray-50 p-2 rounded">{data.maintenanceDescription}</p>
        )}
        {!hasMaintenanceFinding && (
          <p className="text-xs text-gray-400 ml-4 italic">Sin novedad al momento de la visita.</p>
        )}
      </div>

      {/* Regulatory */}
      <div>
        <div className="flex items-center gap-2 text-xs text-gray-500 mb-1">
          <span className={`w-2 h-2 rounded-full ${hasRegulatoryFinding ? 'bg-red-400' : 'bg-green-400'}`} />
          <span className="font-semibold">Hallazgo de Norma:</span>
          <span>{hasRegulatoryFinding ? 'SI' : 'NO'}</span>
        </div>
        {hasRegulatoryFinding && data.regulatoryDescription && (
          <p className={`text-xs ml-4 p-2 rounded ${data.severity === 'muy_grave' ? 'bg-red-50 text-red-800' : data.severity === 'grave' ? 'bg-amber-50 text-amber-800' : 'bg-gray-50 text-gray-700'}`}>
            {data.regulatoryDescription}
          </p>
        )}
        {!hasRegulatoryFinding && (
          <p className="text-xs text-gray-400 ml-4 italic">Sin novedad al momento de la visita.</p>
        )}
      </div>

      {/* Photos preview */}
      {data.photos && data.photos.length > 0 && (
        <div className="flex gap-2 mt-2 ml-4">
          {data.photos.slice(0, 3).map((photo, i) => (
            <img key={i} src={photo} alt="" className="w-20 h-20 object-cover rounded-lg border border-gray-200" />
          ))}
          {data.photos.length > 3 && (
            <div className="w-20 h-20 rounded-lg bg-gray-100 flex items-center justify-center text-xs text-gray-500 font-medium border border-gray-200">
              +{data.photos.length - 3} más
            </div>
          )}
        </div>
      )}
    </div>
  )
}

export default function AuditReport() {
  const { id } = useParams()
  const navigate = useNavigate()
  const { currentAudit, loadAudit } = useAudit()
  const reportRef = useRef(null)

  const [aiReport, setAiReport] = useState(null)
  const [aiLoading, setAiLoading] = useState(false)
  const [aiError, setAiError] = useState('')
  const [activeTab, setActiveTab] = useState('summary')

  useEffect(() => {
    if (!currentAudit || currentAudit.id !== id) {
      const audit = loadAudit(id)
      if (!audit) navigate('/')
    }
  }, [id])

  const audit = currentAudit
  if (!audit) return null

  const sections = audit.sections || {}
  const allSections = AUDIT_SECTIONS

  const criticalSections = allSections.filter(s => {
    const d = sections[s.id]
    return d && (d.severity === 'muy_grave' || d.severity === 'grave')
  })

  const muyGraveSections = criticalSections.filter(s => sections[s.id]?.severity === 'muy_grave')
  const graveSections = criticalSections.filter(s => sections[s.id]?.severity === 'grave')
  const completedCount = Object.keys(sections).length

  async function handleGenerateAI() {
    const settings = getSettings()
    if (!settings.groqApiKey) {
      setAiError('Configura tu API key de Groq en Configuración primero')
      return
    }
    setAiLoading(true)
    setAiError('')
    try {
      const result = await generateFullReport(audit, allSections, sections)
      setAiReport(result)
    } catch (err) {
      setAiError(err.message || 'Error al generar informe con IA')
    } finally {
      setAiLoading(false)
    }
  }

  function handlePrint() {
    window.print()
  }

  async function handleShare() {
    if (navigator.share) {
      try {
        await navigator.share({
          title: `Auditoría - ${audit.building}`,
          text: `Informe de auditoría de ascensor ${audit.machineId} en ${audit.building}`,
        })
      } catch (e) {
        // User cancelled
      }
    }
  }

  function formatDateLong(dateStr) {
    if (!dateStr) return ''
    return new Date(dateStr + 'T12:00:00').toLocaleDateString('es-CO', {
      day: 'numeric', month: 'long', year: 'numeric'
    })
  }

  const tabs = [
    { id: 'summary', label: 'Resumen' },
    { id: 'full', label: 'Informe Completo' },
    { id: 'ai', label: '✨ IA' },
  ]

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Header */}
      <div className="bg-blue-700 px-4 pt-12 pb-0 no-print">
        <div className="flex items-center gap-3 mb-4">
          <button onClick={() => navigate(`/audit/${id}/sections`)} className="p-2 rounded-full bg-white/20 text-white">
            <ArrowLeft size={20} />
          </button>
          <div className="flex-1">
            <h1 className="text-white font-bold">Informe de Auditoría</h1>
            <p className="text-white/70 text-sm truncate">{audit.building}</p>
          </div>
          <div className="flex gap-1">
            {navigator.share && (
              <button onClick={handleShare} className="p-2 rounded-full bg-white/20 text-white">
                <Share2 size={18} />
              </button>
            )}
            <button onClick={handlePrint} className="p-2 rounded-full bg-white/20 text-white">
              <Printer size={18} />
            </button>
          </div>
        </div>

        {/* Tabs */}
        <div className="flex">
          {tabs.map(tab => (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id)}
              className={`flex-1 py-2.5 text-sm font-semibold transition-colors border-b-2 ${
                activeTab === tab.id
                  ? 'text-white border-white'
                  : 'text-white/60 border-transparent'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>
      </div>

      <div className="px-4 py-5 pb-24" ref={reportRef}>
        {/* ===== SUMMARY TAB ===== */}
        {activeTab === 'summary' && (
          <div className="space-y-4">
            {/* Report header card */}
            <div className="card print-header">
              <div className="text-center border-b border-gray-200 pb-4 mb-4">
                <div className="text-blue-700 font-black text-2xl tracking-wider mb-1">CINKO</div>
                <div className="text-gray-600 text-sm font-medium">Ingeniería · Transporte Vertical</div>
              </div>
              <h2 className="text-center font-bold text-lg text-gray-900">INFORME DE AUDITORÍA</h2>
              <p className="text-center text-gray-500 text-sm">{audit.building}</p>
            </div>

            {/* Technical sheet */}
            <div className="card">
              <h3 className="font-bold text-sm text-gray-800 mb-3 uppercase tracking-wide">Ficha Técnica</h3>
              <div className="space-y-1.5 text-sm">
                {[
                  ['Edificio', audit.building],
                  ['Empresa solicitante', audit.requestingCompany],
                  ['Atención', audit.contact],
                  ['Dirección', audit.address],
                  ['Tipo de máquina', audit.machineType],
                  ['Marca', audit.brand],
                  ['Capacidad', audit.capacity],
                  ['Velocidad', audit.speed],
                  ['Paradas / Entradas', `${audit.stops} / ${audit.entries}`],
                  ['País de origen', audit.country],
                  ['Suspensión', audit.suspension],
                  ['Maniobra', audit.maneuver],
                  ['Control de movimiento', audit.controlType],
                  ['Empresa de mantenimiento', audit.maintenanceCompany],
                  ['Identificación', audit.machineId],
                  ['Auditor', audit.auditor],
                  ['Fecha de visita', formatDateLong(audit.visitDate)],
                ].filter(([, v]) => v).map(([k, v]) => (
                  <div key={k} className="flex gap-2">
                    <span className="text-gray-500 w-40 flex-shrink-0">{k}:</span>
                    <span className="font-medium text-gray-900">{v}</span>
                  </div>
                ))}
              </div>
            </div>

            {/* Critical findings summary */}
            {(muyGraveSections.length > 0 || graveSections.length > 0) && (
              <div className="space-y-2">
                {muyGraveSections.length > 0 && (
                  <div className="bg-red-50 border border-red-200 rounded-2xl p-4">
                    <h3 className="font-bold text-red-800 text-sm mb-2 flex items-center gap-2">
                      🔴 Hallazgos MUY GRAVE ({muyGraveSections.length})
                    </h3>
                    <div className="space-y-2">
                      {muyGraveSections.map(s => {
                        const d = sections[s.id]
                        return (
                          <div key={s.id}>
                            <span className="font-semibold text-red-900 text-sm">{s.number} {s.name}</span>
                            {d?.regulatoryDescription && (
                              <p className="text-xs text-red-700 mt-0.5">{d.regulatoryDescription}</p>
                            )}
                          </div>
                        )
                      })}
                    </div>
                  </div>
                )}

                {graveSections.length > 0 && (
                  <div className="bg-amber-50 border border-amber-200 rounded-2xl p-4">
                    <h3 className="font-bold text-amber-800 text-sm mb-2 flex items-center gap-2">
                      ⚠️ Hallazgos GRAVE ({graveSections.length})
                    </h3>
                    <div className="space-y-2">
                      {graveSections.map(s => {
                        const d = sections[s.id]
                        return (
                          <div key={s.id}>
                            <span className="font-semibold text-amber-900 text-sm">{s.number} {s.name}</span>
                            {d?.regulatoryDescription && (
                              <p className="text-xs text-amber-700 mt-0.5">{d.regulatoryDescription}</p>
                            )}
                          </div>
                        )
                      })}
                    </div>
                  </div>
                )}
              </div>
            )}

            {criticalSections.length === 0 && completedCount > 0 && (
              <div className="bg-green-50 border border-green-200 rounded-2xl p-4 text-center">
                <div className="text-2xl mb-1">✅</div>
                <p className="font-bold text-green-800">Sin hallazgos críticos</p>
                <p className="text-green-700 text-sm">Todos los elementos inspeccionados están conformes</p>
              </div>
            )}

            {/* Stats */}
            <div className="grid grid-cols-3 gap-3">
              <div className="card text-center">
                <div className="text-2xl font-black text-blue-700">{completedCount}</div>
                <div className="text-xs text-gray-500">Inspeccionadas</div>
              </div>
              <div className="card text-center">
                <div className="text-2xl font-black text-red-600">{muyGraveSections.length}</div>
                <div className="text-xs text-gray-500">Muy Graves</div>
              </div>
              <div className="card text-center">
                <div className="text-2xl font-black text-amber-600">{graveSections.length}</div>
                <div className="text-xs text-gray-500">Graves</div>
              </div>
            </div>
          </div>
        )}

        {/* ===== FULL REPORT TAB ===== */}
        {activeTab === 'full' && (
          <div className="space-y-4">
            {/* CINKO Header for print */}
            <div className="card">
              <div className="text-center border-b border-gray-200 pb-3 mb-3">
                <div className="text-blue-700 font-black text-xl tracking-wider">CINKO</div>
                <div className="text-gray-500 text-xs">Ingeniería · Transporte Vertical</div>
              </div>
              <h2 className="text-center font-bold text-base text-gray-900">INFORME DE AUDITORÍA</h2>
              <div className="text-center text-sm text-gray-600 mt-1">
                <p className="font-semibold">{audit.building}</p>
                <p className="text-gray-500">Auditor: {audit.auditor} · {formatDateLong(audit.visitDate)}</p>
                <p className="text-gray-500">Ascensor: {audit.machineId} · {audit.brand}</p>
              </div>
            </div>

            {/* Introduction */}
            <div className="card">
              <h3 className="font-bold text-sm text-gray-800 mb-2">INTRODUCCIÓN</h3>
              <p className="text-xs text-gray-600 leading-relaxed">
                La Empresa CINKO presenta en el siguiente documento la información recopilada de la visita de auditoría
                al edificio del asunto. La información obtenida y presentada es objetiva sin sesgos y se basa en la
                normatividad vigente, procedimientos de mantenimiento de maquinaria de transporte vertical y mediciones
                realizadas en sitio.
              </p>
            </div>

            {/* All sections */}
            <div className="card">
              <h3 className="font-bold text-sm text-gray-800 mb-4">INSPECCIÓN IN SITU</h3>
              {allSections.map(section => (
                <ReportSection
                  key={section.id}
                  section={section}
                  data={sections[section.id]}
                />
              ))}
            </div>

            {/* Conclusions */}
            <div className="card">
              <h3 className="font-bold text-sm text-gray-800 mb-2">CONCLUSIONES Y RECOMENDACIONES</h3>
              {muyGraveSections.length > 0 && (
                <p className="text-xs text-gray-600 mb-2">
                  1. Se encontraron {muyGraveSections.length} hallazgo(s) de calificación MUY GRAVE según la revisión
                  técnico-mecánica para ascensores. Deben ser atendidos de inmediato para evitar exponer a usuarios o
                  a la maquina a accidentes o deterioro importantes.
                </p>
              )}
              {graveSections.length > 0 && (
                <p className="text-xs text-gray-600 mb-2">
                  {muyGraveSections.length > 0 ? '2' : '1'}. Se encontraron {graveSections.length} hallazgo(s) de calificación GRAVE
                  que requieren atención en el corto plazo según la norma NTC5926-1.
                </p>
              )}
              <p className="text-xs text-gray-600">
                Se sugiere realizar adecuaciones conforme a la normativa NTC5926-1 y acordar un plan de trabajo
                con el proveedor de mantenimiento para atender los hallazgos reportados.
              </p>
            </div>

            {/* Final notes */}
            <div className="card border-gray-200">
              <h3 className="font-bold text-sm text-gray-800 mb-2">NOTAS FINALES</h3>
              <p className="text-xs text-gray-500 leading-relaxed">
                La empresa CINKO agradece que la información aquí descrita sea analizada de forma objetiva y proactiva.
                La empresa CINKO se exime de toda responsabilidad si las recomendaciones sugeridas no son tenidas en cuenta.
                El estado reportado obedece al momento y lugar de la visita realizada.
              </p>
              <p className="text-xs text-gray-400 mt-2">
                Ref: NTC5926-1 · Inspección de Ascensores Eléctricos e Hidráulicos (2021-04-21)
              </p>
            </div>
          </div>
        )}

        {/* ===== AI TAB ===== */}
        {activeTab === 'ai' && (
          <div className="space-y-4">
            <div className="card border-purple-100 bg-purple-50/50">
              <div className="flex items-center gap-2 mb-2">
                <Sparkles size={18} className="text-purple-600" />
                <h3 className="font-bold text-purple-800">Informe Generado por IA</h3>
              </div>
              <p className="text-xs text-purple-700 mb-3">
                Groq AI analizará todos los hallazgos y generará un informe ejecutivo profesional
              </p>

              <button
                onClick={handleGenerateAI}
                disabled={aiLoading}
                className="w-full flex items-center justify-center gap-2 py-3 bg-purple-600 text-white rounded-xl font-semibold text-sm disabled:opacity-50 active:scale-95 transition-transform"
              >
                {aiLoading ? <Loader2 size={16} className="animate-spin" /> : <Sparkles size={16} />}
                {aiLoading ? 'Generando informe...' : 'Generar Informe con IA'}
              </button>

              {aiError && (
                <div className="mt-3 bg-red-50 border border-red-200 rounded-xl p-3 text-sm text-red-700">
                  {aiError}
                </div>
              )}
            </div>

            {aiReport && !aiLoading && (
              <div className="space-y-3">
                <div className="card">
                  <h4 className="font-bold text-gray-800 text-sm mb-2">Introducción</h4>
                  <p className="text-sm text-gray-700 leading-relaxed">{aiReport.introduction}</p>
                </div>

                <div className="card">
                  <h4 className="font-bold text-gray-800 text-sm mb-2">Resumen Ejecutivo</h4>
                  <p className="text-sm text-gray-700 leading-relaxed">{aiReport.executiveSummary}</p>
                </div>

                {aiReport.criticalFindings && aiReport.criticalFindings.length > 0 && (
                  <div className="card border-red-100 bg-red-50/30">
                    <h4 className="font-bold text-red-800 text-sm mb-2">Hallazgos Críticos (Orden de Prioridad)</h4>
                    <ol className="space-y-1">
                      {aiReport.criticalFindings.map((finding, i) => (
                        <li key={i} className="text-sm text-gray-700 flex gap-2">
                          <span className="font-bold text-red-600 flex-shrink-0">{i + 1}.</span>
                          <span>{finding}</span>
                        </li>
                      ))}
                    </ol>
                  </div>
                )}

                {aiReport.recommendations && aiReport.recommendations.length > 0 && (
                  <div className="card border-blue-100 bg-blue-50/30">
                    <h4 className="font-bold text-blue-800 text-sm mb-2">Recomendaciones Técnicas</h4>
                    <ol className="space-y-1">
                      {aiReport.recommendations.map((rec, i) => (
                        <li key={i} className="text-sm text-gray-700 flex gap-2">
                          <span className="font-bold text-blue-600 flex-shrink-0">{i + 1}.</span>
                          <span>{rec}</span>
                        </li>
                      ))}
                    </ol>
                  </div>
                )}

                <div className="card">
                  <h4 className="font-bold text-gray-800 text-sm mb-2">Conclusión</h4>
                  <p className="text-sm text-gray-700 leading-relaxed">{aiReport.conclusion}</p>
                </div>

                {aiReport.nextSteps && (
                  <div className="card border-green-100 bg-green-50/30">
                    <h4 className="font-bold text-green-800 text-sm mb-1">Próximos Pasos</h4>
                    <p className="text-sm text-gray-700">{aiReport.nextSteps}</p>
                  </div>
                )}
              </div>
            )}
          </div>
        )}
      </div>

      {/* Print button */}
      <div className="fixed bottom-0 left-0 right-0 max-w-lg mx-auto bg-white border-t border-gray-200 px-4 py-4 safe-bottom no-print">
        <button onClick={handlePrint} className="btn-primary flex items-center justify-center gap-2">
          <Printer size={18} />
          Imprimir / Guardar PDF
        </button>
      </div>
    </div>
  )
}
