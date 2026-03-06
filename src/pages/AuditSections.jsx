import { useEffect, useState } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import { ArrowLeft, FileText, CheckCircle2, Circle, AlertTriangle, AlertOctagon, ChevronRight, Edit2 } from 'lucide-react'
import { useAudit } from '../context/AuditContext'
import { AUDIT_SECTIONS } from '../data/sections'

function SectionItem({ section, sectionData, onClick }) {
  const done = sectionData?.completedAt
  const severity = sectionData?.severity || 'none'
  const hasFinding = sectionData?.maintenanceFinding || sectionData?.regulatoryFinding

  return (
    <button
      onClick={onClick}
      className="w-full card flex items-center gap-3 text-left active:bg-gray-50 transition-colors"
    >
      <div className={`w-10 h-10 rounded-xl flex items-center justify-center text-xl flex-shrink-0 ${
        !done ? 'bg-gray-100' :
        severity === 'muy_grave' ? 'bg-red-100' :
        severity === 'grave' ? 'bg-amber-100' :
        'bg-green-100'
      }`}>
        {section.icon}
      </div>

      <div className="flex-1 min-w-0">
        <div className="flex items-center gap-1.5">
          <span className="text-xs text-gray-400 font-medium">{section.number}</span>
          <span className="font-semibold text-gray-900 text-sm truncate">{section.name}</span>
        </div>

        {done ? (
          <div className="flex items-center gap-2 mt-0.5 flex-wrap">
            {severity === 'muy_grave' ? (
              <span className="badge-muy-grave">MUY GRAVE</span>
            ) : severity === 'grave' ? (
              <span className="badge-grave">GRAVE</span>
            ) : (
              <span className="badge-ok">Sin novedad</span>
            )}
            {hasFinding && (
              <span className="text-xs text-gray-400">Con hallazgos</span>
            )}
          </div>
        ) : (
          <span className="text-xs text-gray-400">Pendiente</span>
        )}
      </div>

      <div className="flex-shrink-0">
        {done ? (
          <CheckCircle2 size={20} className={
            severity === 'muy_grave' ? 'text-red-500' :
            severity === 'grave' ? 'text-amber-500' :
            'text-green-500'
          } />
        ) : (
          <Circle size={20} className="text-gray-300" />
        )}
      </div>
    </button>
  )
}

export default function AuditSections() {
  const { id } = useParams()
  const navigate = useNavigate()
  const { currentAudit, loadAudit } = useAudit()

  useEffect(() => {
    if (!currentAudit || currentAudit.id !== id) {
      const audit = loadAudit(id)
      if (!audit) navigate('/')
    }
  }, [id])

  const audit = currentAudit
  const sections = audit?.sections || {}

  const total = AUDIT_SECTIONS.length
  const completed = Object.keys(sections).length
  const muyGrave = Object.values(sections).filter(s => s.severity === 'muy_grave').length
  const grave = Object.values(sections).filter(s => s.severity === 'grave').length
  const progress = Math.round((completed / total) * 100)

  if (!audit) return null

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Header */}
      <div className="bg-blue-700 px-4 pt-12 pb-5">
        <div className="flex items-center gap-3 mb-4">
          <button onClick={() => navigate('/')} className="p-2 rounded-full bg-white/20 text-white">
            <ArrowLeft size={20} />
          </button>
          <div className="flex-1 min-w-0">
            <h1 className="text-white font-bold text-base truncate">{audit.building}</h1>
            <p className="text-white/70 text-sm">{audit.machineId}</p>
          </div>
          <button
            onClick={() => navigate(`/audit/${id}/report`)}
            className="p-2 rounded-full bg-white/20 text-white flex-shrink-0"
          >
            <FileText size={20} />
          </button>
        </div>

        {/* Progress */}
        <div className="bg-white/10 rounded-2xl p-3">
          <div className="flex items-center justify-between mb-2">
            <span className="text-white/80 text-sm">Progreso</span>
            <span className="text-white font-bold">{completed}/{total}</span>
          </div>
          <div className="h-2 bg-white/20 rounded-full overflow-hidden">
            <div
              className="h-full bg-white rounded-full transition-all duration-500"
              style={{ width: `${progress}%` }}
            />
          </div>
          <div className="flex gap-3 mt-2">
            {muyGrave > 0 && (
              <span className="text-xs text-red-200 flex items-center gap-1">
                <AlertOctagon size={12} /> {muyGrave} MUY GRAVE
              </span>
            )}
            {grave > 0 && (
              <span className="text-xs text-amber-200 flex items-center gap-1">
                <AlertTriangle size={12} /> {grave} GRAVE
              </span>
            )}
            {muyGrave === 0 && grave === 0 && completed > 0 && (
              <span className="text-xs text-green-200 flex items-center gap-1">
                <CheckCircle2 size={12} /> Sin hallazgos críticos
              </span>
            )}
          </div>
        </div>
      </div>

      {/* Edit audit info */}
      <div className="px-4 py-3">
        <button
          onClick={() => navigate(`/new?edit=${id}`)}
          className="w-full flex items-center justify-between p-3 bg-white rounded-xl border border-gray-200 text-sm text-gray-600 active:bg-gray-50"
        >
          <span className="flex items-center gap-2">
            <Edit2 size={15} />
            Visita: {new Date(audit.visitDate).toLocaleDateString('es-CO', { day: '2-digit', month: 'long', year: 'numeric' })} · Auditor: {audit.auditor || 'No asignado'}
          </span>
          <ChevronRight size={15} className="text-gray-400" />
        </button>
      </div>

      {/* Sections list */}
      <div className="px-4 pb-24 space-y-2">
        <p className="text-xs font-semibold text-gray-400 uppercase tracking-wider mb-3">
          Secciones de Inspección ({total})
        </p>

        {AUDIT_SECTIONS.map(section => (
          <SectionItem
            key={section.id}
            section={section}
            sectionData={sections[section.id]}
            onClick={() => navigate(`/audit/${id}/section/${section.id}`)}
          />
        ))}
      </div>

      {/* Generate report button */}
      <div className="fixed bottom-0 left-0 right-0 max-w-lg mx-auto bg-white border-t border-gray-200 px-4 py-4 safe-bottom">
        <button
          onClick={() => navigate(`/audit/${id}/report`)}
          className="btn-primary flex items-center justify-center gap-2"
        >
          <FileText size={18} />
          {completed === total ? 'Generar Informe Final' : `Ver Informe (${completed}/${total} secciones)`}
        </button>
      </div>
    </div>
  )
}
