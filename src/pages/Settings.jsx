import { useState, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import { ArrowLeft, Eye, EyeOff, Save, ExternalLink, Trash2 } from 'lucide-react'
import { getSettings, saveSettings } from '../lib/storage'
import { GROQ_MODELS } from '../data/sections'

export default function Settings() {
  const navigate = useNavigate()
  const [settings, setSettings] = useState({
    groqApiKey: '',
    groqModel: 'llama-3.3-70b-versatile',
    defaultAuditor: '',
    companyName: 'CINKO',
  })
  const [showKey, setShowKey] = useState(false)
  const [saved, setSaved] = useState(false)
  const [testing, setTesting] = useState(false)
  const [testResult, setTestResult] = useState(null)

  useEffect(() => {
    const stored = getSettings()
    if (stored) setSettings(prev => ({ ...prev, ...stored }))
  }, [])

  function set(field) {
    return (e) => setSettings(prev => ({ ...prev, [field]: e.target.value }))
  }

  function handleSave() {
    saveSettings(settings)
    setSaved(true)
    setTimeout(() => setSaved(false), 2000)
  }

  async function handleTestGroq() {
    if (!settings.groqApiKey) {
      setTestResult({ ok: false, message: 'Ingresa una API key primero' })
      return
    }
    setTesting(true)
    setTestResult(null)
    try {
      const response = await fetch('https://api.groq.com/openai/v1/chat/completions', {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${settings.groqApiKey}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          model: settings.groqModel || 'llama-3.3-70b-versatile',
          messages: [{ role: 'user', content: 'Di "OK" en una sola palabra.' }],
          max_tokens: 10,
        }),
      })
      if (response.ok) {
        setTestResult({ ok: true, message: 'Conexión exitosa con Groq' })
      } else {
        const err = await response.json().catch(() => ({}))
        setTestResult({ ok: false, message: err.error?.message || `Error ${response.status}` })
      }
    } catch (err) {
      setTestResult({ ok: false, message: 'Error de red: ' + err.message })
    } finally {
      setTesting(false)
    }
  }

  function handleClearData() {
    if (confirm('¿Eliminar TODAS las auditorías guardadas? Esta acción no se puede deshacer.')) {
      localStorage.removeItem('cinko_audits')
      alert('Datos eliminados')
    }
  }

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Header */}
      <div className="bg-blue-700 px-4 pt-12 pb-5">
        <div className="flex items-center gap-3">
          <button onClick={() => navigate(-1)} className="p-2 rounded-full bg-white/20 text-white">
            <ArrowLeft size={20} />
          </button>
          <h1 className="text-white font-bold text-lg">Configuración</h1>
        </div>
      </div>

      <div className="px-4 py-5 space-y-4 pb-28">
        {/* Groq AI */}
        <div className="card space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="font-bold text-gray-800 text-sm uppercase tracking-wide">Groq AI</h2>
            <a
              href="https://console.groq.com/keys"
              target="_blank"
              rel="noreferrer"
              className="flex items-center gap-1 text-xs text-blue-600 font-medium"
            >
              Obtener API Key <ExternalLink size={12} />
            </a>
          </div>

          <div>
            <label className="label">API Key de Groq</label>
            <div className="relative">
              <input
                className="input-field pr-12"
                type={showKey ? 'text' : 'password'}
                placeholder="gsk_..."
                value={settings.groqApiKey}
                onChange={set('groqApiKey')}
              />
              <button
                onClick={() => setShowKey(v => !v)}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 p-1"
              >
                {showKey ? <EyeOff size={18} /> : <Eye size={18} />}
              </button>
            </div>
            <p className="text-xs text-gray-400 mt-1">
              Tu API key se guarda solo en este dispositivo
            </p>
          </div>

          <div>
            <label className="label">Modelo de IA</label>
            <select className="input-field" value={settings.groqModel} onChange={set('groqModel')}>
              {GROQ_MODELS.map(m => (
                <option key={m.id} value={m.id}>{m.label}</option>
              ))}
            </select>
          </div>

          <button
            onClick={handleTestGroq}
            disabled={testing}
            className="w-full py-2.5 rounded-xl bg-purple-100 text-purple-700 font-semibold text-sm flex items-center justify-center gap-2 active:bg-purple-200 transition-colors disabled:opacity-50"
          >
            {testing ? 'Probando conexión...' : 'Probar Conexión con Groq'}
          </button>

          {testResult && (
            <div className={`rounded-xl p-3 text-sm font-medium ${testResult.ok ? 'bg-green-50 text-green-700' : 'bg-red-50 text-red-700'}`}>
              {testResult.ok ? '✅ ' : '❌ '}{testResult.message}
            </div>
          )}
        </div>

        {/* User settings */}
        <div className="card space-y-4">
          <h2 className="font-bold text-gray-800 text-sm uppercase tracking-wide">Datos del Auditor</h2>

          <div>
            <label className="label">Nombre del Auditor por Defecto</label>
            <input
              className="input-field"
              placeholder="Ing. Nombre Apellido"
              value={settings.defaultAuditor}
              onChange={set('defaultAuditor')}
            />
          </div>

          <div>
            <label className="label">Nombre de la Empresa</label>
            <input
              className="input-field"
              placeholder="CINKO"
              value={settings.companyName}
              onChange={set('companyName')}
            />
          </div>
        </div>

        {/* App info */}
        <div className="card space-y-2">
          <h2 className="font-bold text-gray-800 text-sm uppercase tracking-wide">Información</h2>
          <div className="text-sm text-gray-600 space-y-1">
            <p>Versión: 1.0.0</p>
            <p>Norma: NTC5926-1 (2021)</p>
            <p>Desarrollado para: CINKO</p>
          </div>
        </div>

        {/* Danger zone */}
        <div className="card border-red-100">
          <h2 className="font-bold text-red-700 text-sm uppercase tracking-wide mb-3">Zona de Peligro</h2>
          <button
            onClick={handleClearData}
            className="w-full flex items-center justify-center gap-2 py-2.5 rounded-xl bg-red-50 text-red-700 font-semibold text-sm active:bg-red-100 transition-colors"
          >
            <Trash2 size={16} />
            Eliminar todos los datos
          </button>
        </div>
      </div>

      {/* Save button */}
      <div className="fixed bottom-0 left-0 right-0 max-w-lg mx-auto bg-white border-t border-gray-200 px-4 py-4 safe-bottom">
        <button onClick={handleSave} className="btn-primary flex items-center justify-center gap-2">
          <Save size={18} />
          {saved ? '¡Guardado!' : 'Guardar Configuración'}
        </button>
      </div>
    </div>
  )
}
