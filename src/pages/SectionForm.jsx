import { useEffect, useState, useRef } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import { ArrowLeft, ArrowRight, Camera, X, Sparkles, Loader2, ChevronDown, ChevronUp, Info } from 'lucide-react'
import { useAudit } from '../context/AuditContext'
import { AUDIT_SECTIONS } from '../data/sections'
import { analyzeSection, suggestFindingText } from '../lib/groq'
import { getSettings } from '../lib/storage'

function PhotoCapture({ photos, onAdd, onRemove }) {
  const inputRef = useRef(null)

  function handleFile(e) {
    const files = Array.from(e.target.files)
    files.forEach(file => {
      const reader = new FileReader()
      reader.onload = (ev) => onAdd(ev.target.result)
      reader.readAsDataURL(file)
    })
    e.target.value = ''
  }

  return (
    <div>
      <label className="label">Fotos de Evidencia ({photos.length})</label>
      <div className="flex gap-2 flex-wrap">
        {photos.map((photo, i) => (
          <div key={i} className="relative w-20 h-20 rounded-xl overflow-hidden border-2 border-gray-200">
            <img src={photo} alt="" className="w-full h-full object-cover" />
            <button
              onClick={() => onRemove(i)}
              className="absolute top-0.5 right-0.5 w-5 h-5 bg-red-500 rounded-full flex items-center justify-center"
            >
              <X size={12} className="text-white" />
            </button>
          </div>
        ))}
        <button
          onClick={() => inputRef.current?.click()}
          className="w-20 h-20 rounded-xl border-2 border-dashed border-gray-300 flex flex-col items-center justify-center text-gray-400 active:border-blue-400 active:text-blue-500 transition-colors"
        >
          <Camera size={20} />
          <span className="text-xs mt-1">Foto</span>
        </button>
      </div>
      <input
        ref={inputRef}
        type="file"
        accept="image/*"
        capture="environment"
        multiple
        className="hidden"
        onChange={handleFile}
      />
    </div>
  )
}

function FindingToggle({ label, value, onChange }) {
  return (
    <div>
      <label className="label">{label}</label>
      <div className="flex gap-2">
        <button
          onClick={() => onChange(true)}
          className={`toggle-yes flex-1 ${value === true
            ? 'bg-red-500 text-white shadow-sm'
            : 'bg-gray-100 text-gray-600'}`}
        >
          SI - Hay hallazgo
        </button>
        <button
          onClick={() => onChange(false)}
          className={`toggle-yes flex-1 ${value === false
            ? 'bg-green-500 text-white shadow-sm'
            : 'bg-gray-100 text-gray-600'}`}
        >
          NO - Sin novedad
        </button>
      </div>
    </div>
  )
}

function SeveritySelector({ value, onChange }) {
  const options = [
    { id: 'none', label: 'Sin novedad', emoji: '✅', classes: value === 'none' ? 'bg-green-500 text-white' : 'bg-gray-100 text-gray-600' },
    { id: 'grave', label: 'GRAVE', emoji: '⚠️', classes: value === 'grave' ? 'bg-amber-500 text-white' : 'bg-gray-100 text-gray-600' },
    { id: 'muy_grave', label: 'MUY GRAVE', emoji: '🔴', classes: value === 'muy_grave' ? 'bg-red-600 text-white' : 'bg-gray-100 text-gray-600' },
  ]
  return (
    <div>
      <label className="label">Calificación</label>
      <div className="flex gap-2">
        {options.map(opt => (
          <button
            key={opt.id}
            onClick={() => onChange(opt.id)}
            className={`flex-1 py-2.5 rounded-xl text-xs font-bold transition-all ${opt.classes}`}
          >
            {opt.emoji} {opt.label}
          </button>
        ))}
      </div>
    </div>
  )
}

function HintChips({ hints, onSelect }) {
  const [open, setOpen] = useState(false)
  if (!hints || hints.length === 0) return null
  return (
    <div>
      <button
        onClick={() => setOpen(o => !o)}
        className="flex items-center gap-1 text-xs text-blue-600 font-medium mb-2"
      >
        <Info size={13} />
        Problemas comunes {open ? <ChevronUp size={13} /> : <ChevronDown size={13} />}
      </button>
      {open && (
        <div className="flex flex-wrap gap-2 mb-2">
          {hints.map((hint, i) => (
            <button
              key={i}
              onClick={() => { onSelect(hint); setOpen(false) }}
              className="px-3 py-1.5 bg-blue-50 text-blue-700 rounded-full text-xs font-medium active:bg-blue-100 transition-colors"
            >
              {hint}
            </button>
          ))}
        </div>
      )}
    </div>
  )
}

export default function SectionForm() {
  const { id, sectionId } = useParams()
  const navigate = useNavigate()
  const { currentAudit, loadAudit, updateSection, getSection } = useAudit()

  const section = AUDIT_SECTIONS.find(s => s.id === sectionId)
  const currentIndex = AUDIT_SECTIONS.findIndex(s => s.id === sectionId)
  const prevSection = AUDIT_SECTIONS[currentIndex - 1]
  const nextSection = AUDIT_SECTIONS[currentIndex + 1]

  const [form, setForm] = useState({
    maintenanceFinding: null,
    maintenanceDescription: '',
    regulatoryFinding: null,
    regulatoryDescription: '',
    severity: 'none',
    photos: [],
    notes: '',
    aiAnalysis: '',
  })

  const [aiLoading, setAiLoading] = useState(false)
  const [aiError, setAiError] = useState('')
  const [aiResult, setAiResult] = useState(null)
  const [suggestLoading, setSuggestLoading] = useState({ maintenance: false, regulatory: false })

  useEffect(() => {
    if (!currentAudit || currentAudit.id !== id) {
      const audit = loadAudit(id)
      if (!audit) { navigate('/'); return }
    }
  }, [id])

  useEffect(() => {
    if (currentAudit) {
      const data = getSection(sectionId)
      setForm({
        maintenanceFinding: data.maintenanceFinding,
        maintenanceDescription: data.maintenanceDescription || '',
        regulatoryFinding: data.regulatoryFinding,
        regulatoryDescription: data.regulatoryDescription || '',
        severity: data.severity || 'none',
        photos: data.photos || [],
        notes: data.notes || '',
        aiAnalysis: data.aiAnalysis || '',
      })
      setAiResult(data.aiAnalysis ? JSON.parse(data.aiAnalysis || 'null') : null)
    }
  }, [sectionId, currentAudit])

  function set(field) {
    return (value) => setForm(prev => ({ ...prev, [field]: value }))
  }

  function handleAddPhoto(dataUrl) {
    setForm(prev => ({ ...prev, photos: [...prev.photos, dataUrl] }))
  }

  function handleRemovePhoto(index) {
    setForm(prev => ({ ...prev, photos: prev.photos.filter((_, i) => i !== index) }))
  }

  function save(extraData = {}) {
    const data = { ...form, ...extraData }
    updateSection(sectionId, data)
  }

  async function handleAIAnalyze() {
    const settings = getSettings()
    if (!settings.groqApiKey) {
      setAiError('Configura tu API key de Groq en Configuración primero')
      return
    }
    setAiLoading(true)
    setAiError('')
    try {
      const result = await analyzeSection(
        section.name,
        form.maintenanceDescription,
        form.regulatoryDescription,
        form.notes
      )
      setAiResult(result)
      const aiAnalysis = JSON.stringify(result)
      setForm(prev => ({
        ...prev,
        severity: result.severity || prev.severity,
        aiAnalysis,
        maintenanceDescription: result.maintenanceAnalysis || prev.maintenanceDescription,
        regulatoryDescription: result.regulatoryAnalysis || prev.regulatoryDescription,
      }))
      save({ severity: result.severity || form.severity, aiAnalysis })
    } catch (err) {
      setAiError(err.message || 'Error al conectar con Groq')
    } finally {
      setAiLoading(false)
    }
  }

  async function handleSuggest(field) {
    const settings = getSettings()
    if (!settings.groqApiKey) return
    const hints = field === 'maintenance' ? section.maintenanceHints : section.regulatoryHints
    const current = field === 'maintenance' ? form.maintenanceDescription : form.regulatoryDescription
    if (!current.trim() && hints.length === 0) return

    setSuggestLoading(prev => ({ ...prev, [field]: true }))
    try {
      const suggested = await suggestFindingText(section.name, hints, current)
      if (field === 'maintenance') {
        setForm(prev => ({ ...prev, maintenanceDescription: suggested }))
      } else {
        setForm(prev => ({ ...prev, regulatoryDescription: suggested }))
      }
    } catch (err) {
      // silent fail for suggest
    } finally {
      setSuggestLoading(prev => ({ ...prev, [field]: false }))
    }
  }

  function handleSaveAndNavigate(target) {
    save()
    if (target === 'next' && nextSection) {
      navigate(`/audit/${id}/section/${nextSection.id}`)
    } else if (target === 'prev' && prevSection) {
      navigate(`/audit/${id}/section/${prevSection.id}`)
    } else if (target === 'back') {
      navigate(`/audit/${id}/sections`)
    }
  }

  if (!section) return null

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Header */}
      <div className="bg-blue-700 px-4 pt-12 pb-4">
        <div className="flex items-center gap-3 mb-2">
          <button onClick={() => handleSaveAndNavigate('back')} className="p-2 rounded-full bg-white/20 text-white">
            <ArrowLeft size={20} />
          </button>
          <div className="flex-1">
            <div className="text-white/60 text-xs">{section.number} de {AUDIT_SECTIONS.length}</div>
            <h1 className="text-white font-bold text-lg leading-tight">{section.name}</h1>
          </div>
          <span className="text-2xl">{section.icon}</span>
        </div>

        {/* Mini progress */}
        <div className="flex gap-0.5">
          {AUDIT_SECTIONS.map((s, i) => (
            <div
              key={s.id}
              className={`h-1 flex-1 rounded-full ${
                i < currentIndex ? 'bg-white' :
                i === currentIndex ? 'bg-white/70' :
                'bg-white/20'
              }`}
            />
          ))}
        </div>
      </div>

      <div className="px-4 py-4 space-y-4 pb-32">
        {/* Maintenance finding */}
        <div className="card space-y-3">
          <h2 className="font-bold text-gray-800 text-sm">Hallazgo de Mantenimiento</h2>

          <FindingToggle
            label=""
            value={form.maintenanceFinding}
            onChange={set('maintenanceFinding')}
          />

          {form.maintenanceFinding && (
            <>
              <HintChips
                hints={section.maintenanceHints}
                onSelect={(hint) => setForm(prev => ({
                  ...prev,
                  maintenanceDescription: prev.maintenanceDescription
                    ? `${prev.maintenanceDescription}\n• ${hint}`
                    : `• ${hint}`
                }))}
              />
              <div>
                <div className="flex items-center justify-between mb-1">
                  <label className="label">Descripción del hallazgo</label>
                  <button
                    onClick={() => handleSuggest('maintenance')}
                    disabled={suggestLoading.maintenance}
                    className="flex items-center gap-1 text-xs text-purple-600 font-medium disabled:opacity-50"
                  >
                    {suggestLoading.maintenance ? <Loader2 size={12} className="animate-spin" /> : <Sparkles size={12} />}
                    IA Sugerir
                  </button>
                </div>
                <textarea
                  className="input-field"
                  rows={3}
                  placeholder="Describe el hallazgo de mantenimiento..."
                  value={form.maintenanceDescription}
                  onChange={(e) => setForm(prev => ({ ...prev, maintenanceDescription: e.target.value }))}
                />
              </div>
            </>
          )}
        </div>

        {/* Regulatory finding */}
        <div className="card space-y-3">
          <h2 className="font-bold text-gray-800 text-sm">Hallazgo de Norma</h2>

          <FindingToggle
            label=""
            value={form.regulatoryFinding}
            onChange={set('regulatoryFinding')}
          />

          {form.regulatoryFinding && (
            <>
              <HintChips
                hints={section.regulatoryHints}
                onSelect={(hint) => setForm(prev => ({
                  ...prev,
                  regulatoryDescription: prev.regulatoryDescription
                    ? `${prev.regulatoryDescription}\n• ${hint}`
                    : `• ${hint}`
                }))}
              />
              <div>
                <div className="flex items-center justify-between mb-1">
                  <label className="label">Descripción del hallazgo</label>
                  <button
                    onClick={() => handleSuggest('regulatory')}
                    disabled={suggestLoading.regulatory}
                    className="flex items-center gap-1 text-xs text-purple-600 font-medium disabled:opacity-50"
                  >
                    {suggestLoading.regulatory ? <Loader2 size={12} className="animate-spin" /> : <Sparkles size={12} />}
                    IA Sugerir
                  </button>
                </div>
                <textarea
                  className="input-field"
                  rows={3}
                  placeholder="Describe el hallazgo de norma..."
                  value={form.regulatoryDescription}
                  onChange={(e) => setForm(prev => ({ ...prev, regulatoryDescription: e.target.value }))}
                />
              </div>
            </>
          )}
        </div>

        {/* Severity */}
        <div className="card">
          <SeveritySelector value={form.severity} onChange={set('severity')} />
        </div>

        {/* Photos */}
        <div className="card">
          <PhotoCapture
            photos={form.photos}
            onAdd={handleAddPhoto}
            onRemove={handleRemovePhoto}
          />
        </div>

        {/* Notes */}
        <div className="card">
          <label className="label">Notas Adicionales</label>
          <textarea
            className="input-field"
            rows={2}
            placeholder="Observaciones adicionales del auditor..."
            value={form.notes}
            onChange={(e) => setForm(prev => ({ ...prev, notes: e.target.value }))}
          />
        </div>

        {/* AI Analysis */}
        <div className="card border-purple-100">
          <div className="flex items-center justify-between mb-3">
            <div className="flex items-center gap-2">
              <Sparkles size={18} className="text-purple-600" />
              <h2 className="font-bold text-purple-800 text-sm">Análisis con IA (Groq)</h2>
            </div>
            <button
              onClick={handleAIAnalyze}
              disabled={aiLoading}
              className="flex items-center gap-1.5 px-3 py-1.5 bg-purple-600 text-white rounded-lg text-xs font-semibold disabled:opacity-50 active:scale-95 transition-transform"
            >
              {aiLoading ? <Loader2 size={13} className="animate-spin" /> : <Sparkles size={13} />}
              {aiLoading ? 'Analizando...' : 'Analizar'}
            </button>
          </div>

          {aiError && (
            <div className="bg-red-50 border border-red-200 rounded-xl p-3 text-sm text-red-700 mb-3">
              {aiError}
            </div>
          )}

          {aiResult && !aiLoading && (
            <div className="space-y-3">
              <div className="flex items-center gap-2">
                <span className="text-sm font-semibold text-gray-700">Calificación sugerida:</span>
                {aiResult.severity === 'muy_grave' ? (
                  <span className="badge-muy-grave">MUY GRAVE</span>
                ) : aiResult.severity === 'grave' ? (
                  <span className="badge-grave">GRAVE</span>
                ) : (
                  <span className="badge-ok">Sin novedad</span>
                )}
                <span className={`text-xs px-2 py-0.5 rounded-full font-medium ml-auto ${
                  aiResult.priority === 'inmediata' ? 'bg-red-100 text-red-700' :
                  aiResult.priority === 'urgente' ? 'bg-amber-100 text-amber-700' :
                  aiResult.priority === 'programada' ? 'bg-blue-100 text-blue-700' :
                  'bg-gray-100 text-gray-600'
                }`}>
                  {aiResult.priority}
                </span>
              </div>

              {aiResult.recommendation && (
                <div className="bg-purple-50 rounded-xl p-3">
                  <p className="text-xs font-semibold text-purple-700 mb-1">Recomendación IA:</p>
                  <p className="text-sm text-purple-900">{aiResult.recommendation}</p>
                </div>
              )}
            </div>
          )}

          {!aiResult && !aiLoading && !aiError && (
            <p className="text-xs text-gray-400 text-center py-2">
              La IA analizará los hallazgos y sugerirá la severidad y recomendaciones
            </p>
          )}
        </div>
      </div>

      {/* Navigation */}
      <div className="fixed bottom-0 left-0 right-0 max-w-lg mx-auto bg-white border-t border-gray-200 px-4 py-3 safe-bottom">
        <div className="flex gap-2">
          <button
            onClick={() => handleSaveAndNavigate('prev')}
            disabled={!prevSection}
            className="flex items-center gap-1 px-4 py-3 rounded-xl bg-gray-100 text-gray-700 font-semibold text-sm disabled:opacity-30 active:bg-gray-200 transition-colors"
          >
            <ArrowLeft size={16} />
            Anterior
          </button>

          <button
            onClick={() => handleSaveAndNavigate('back')}
            className="flex-1 py-3 rounded-xl bg-gray-100 text-gray-700 font-semibold text-sm active:bg-gray-200 transition-colors"
          >
            Guardar
          </button>

          <button
            onClick={() => handleSaveAndNavigate('next')}
            disabled={!nextSection}
            className="flex items-center gap-1 px-4 py-3 rounded-xl bg-blue-700 text-white font-semibold text-sm disabled:opacity-30 active:bg-blue-800 transition-colors"
          >
            Siguiente
            <ArrowRight size={16} />
          </button>
        </div>
      </div>
    </div>
  )
}
