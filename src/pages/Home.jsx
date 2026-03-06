import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { Plus, FileText, Settings, Trash2, ChevronRight, ClipboardCheck } from 'lucide-react'
import { getAudits, deleteAudit } from '../lib/storage'
import { useAudit } from '../context/AuditContext'
import { AUDIT_SECTIONS } from '../data/sections'

function statusLabel(audit) {
  const total = AUDIT_SECTIONS.length
  const done = Object.keys(audit.sections || {}).length
  if (done === 0) return { label: 'Sin iniciar', color: 'badge-pending' }
  if (done === total) return { label: 'Completa', color: 'badge-ok' }
  return { label: `${done}/${total} secciones`, color: 'badge-grave' }
}

function severityCount(audit) {
  const sections = Object.values(audit.sections || {})
  const muyGrave = sections.filter(s => s.severity === 'muy_grave').length
  const grave = sections.filter(s => s.severity === 'grave').length
  return { muyGrave, grave }
}

export default function Home() {
  const navigate = useNavigate()
  const { setCurrentAudit } = useAudit()
  const [audits, setAudits] = useState([])
  const [deleteConfirm, setDeleteConfirm] = useState(null)

  useEffect(() => {
    setAudits(getAudits())
  }, [])

  function handleNew() {
    setCurrentAudit(null)
    navigate('/new')
  }

  function handleOpen(audit) {
    navigate(`/audit/${audit.id}/sections`)
  }

  function handleDelete(id) {
    if (deleteConfirm === id) {
      deleteAudit(id)
      setAudits(getAudits())
      setDeleteConfirm(null)
    } else {
      setDeleteConfirm(id)
      setTimeout(() => setDeleteConfirm(null), 3000)
    }
  }

  function formatDate(dateStr) {
    if (!dateStr) return ''
    return new Date(dateStr).toLocaleDateString('es-CO', {
      day: '2-digit', month: 'short', year: 'numeric'
    })
  }

  return (
    <div className="min-h-screen bg-gradient-to-b from-blue-700 to-blue-800 flex flex-col">
      {/* Header */}
      <div className="px-4 pt-12 pb-6">
        <div className="flex items-center justify-between">
          <div>
            <div className="text-white/70 text-sm font-medium uppercase tracking-wider">CINKO</div>
            <h1 className="text-white text-2xl font-bold mt-0.5">Auditorias</h1>
          </div>
          <button
            onClick={() => navigate('/settings')}
            className="p-2.5 rounded-full bg-white/20 text-white active:bg-white/30 transition-colors"
          >
            <Settings size={22} />
          </button>
        </div>
      </div>

      {/* Content */}
      <div className="flex-1 bg-gray-50 rounded-t-3xl px-4 pt-6 pb-24">
        {/* New audit button */}
        <button
          onClick={handleNew}
          className="w-full bg-blue-700 text-white rounded-2xl p-4 flex items-center gap-3 shadow-lg shadow-blue-200 mb-6 active:scale-98 transition-transform"
        >
          <div className="w-10 h-10 bg-white/20 rounded-xl flex items-center justify-center flex-shrink-0">
            <Plus size={24} />
          </div>
          <div className="text-left">
            <div className="font-bold text-base">Nueva Auditoría</div>
            <div className="text-white/70 text-sm">Iniciar inspección de ascensor</div>
          </div>
          <ChevronRight size={20} className="ml-auto text-white/60" />
        </button>

        {/* Audits list */}
        {audits.length === 0 ? (
          <div className="text-center py-12">
            <ClipboardCheck size={48} className="mx-auto text-gray-300 mb-3" />
            <p className="text-gray-500 font-medium">No hay auditorías aún</p>
            <p className="text-gray-400 text-sm mt-1">Crea una nueva para comenzar</p>
          </div>
        ) : (
          <div className="space-y-3">
            <p className="text-xs font-semibold text-gray-400 uppercase tracking-wider">
              Auditorías recientes
            </p>
            {audits.map(audit => {
              const { label, color } = statusLabel(audit)
              const { muyGrave, grave } = severityCount(audit)
              return (
                <div key={audit.id} className="card">
                  <button
                    className="w-full text-left"
                    onClick={() => handleOpen(audit)}
                  >
                    <div className="flex items-start justify-between">
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center gap-2 flex-wrap">
                          <span className={`text-xs px-2 py-0.5 rounded-full font-semibold ${
                            color === 'badge-ok' ? 'bg-green-100 text-green-700' :
                            color === 'badge-pending' ? 'bg-gray-100 text-gray-600' :
                            'bg-amber-100 text-amber-700'
                          }`}>
                            {label}
                          </span>
                          {muyGrave > 0 && (
                            <span className="badge-muy-grave">{muyGrave} MUY GRAVE</span>
                          )}
                          {grave > 0 && (
                            <span className="badge-grave">{grave} GRAVE</span>
                          )}
                        </div>
                        <h3 className="font-semibold text-gray-900 mt-1.5 truncate">
                          {audit.building || 'Edificio sin nombre'}
                        </h3>
                        <p className="text-sm text-gray-500 truncate">
                          {audit.machineId || 'ID no asignado'} · {audit.auditor || 'Auditor no asignado'}
                        </p>
                        <p className="text-xs text-gray-400 mt-1">
                          {formatDate(audit.visitDate)} · Actualizado {formatDate(audit.updatedAt)}
                        </p>
                      </div>
                      <ChevronRight size={18} className="text-gray-400 mt-1 ml-2 flex-shrink-0" />
                    </div>
                  </button>

                  <div className="flex items-center gap-2 mt-3 pt-3 border-t border-gray-100">
                    <button
                      onClick={() => navigate(`/audit/${audit.id}/report`)}
                      className="flex-1 flex items-center justify-center gap-1.5 py-2 rounded-lg bg-gray-100 text-gray-700 text-sm font-medium active:bg-gray-200 transition-colors"
                    >
                      <FileText size={15} />
                      Ver Informe
                    </button>
                    <button
                      onClick={() => handleDelete(audit.id)}
                      className={`p-2 rounded-lg transition-colors ${
                        deleteConfirm === audit.id
                          ? 'bg-red-100 text-red-600'
                          : 'bg-gray-100 text-gray-500 active:bg-gray-200'
                      }`}
                    >
                      <Trash2 size={17} />
                    </button>
                  </div>
                  {deleteConfirm === audit.id && (
                    <p className="text-xs text-red-500 text-center mt-2">
                      Toca de nuevo para confirmar eliminación
                    </p>
                  )}
                </div>
              )
            })}
          </div>
        )}
      </div>
    </div>
  )
}
