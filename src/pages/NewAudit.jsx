import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { ArrowLeft, Save } from 'lucide-react'
import { createNewAudit, saveAudit, getSettings } from '../lib/storage'
import { useAudit } from '../context/AuditContext'

function Field({ label, children }) {
  return (
    <div>
      <label className="label">{label}</label>
      {children}
    </div>
  )
}

export default function NewAudit() {
  const navigate = useNavigate()
  const { setCurrentAudit } = useAudit()
  const settings = getSettings()

  const [form, setForm] = useState({
    building: '',
    requestingCompany: '',
    contact: '',
    address: '',
    machineType: 'Ascensor',
    brand: '',
    capacity: '',
    speed: '',
    stops: '',
    entries: '',
    country: '',
    suspension: '',
    maneuver: '',
    controlType: '',
    maintenanceCompany: '',
    machineId: '',
    auditor: settings.defaultAuditor || '',
    visitDate: new Date().toISOString().split('T')[0],
  })

  function set(field) {
    return (e) => setForm(prev => ({ ...prev, [field]: e.target.value }))
  }

  function handleSave() {
    const audit = { ...createNewAudit(), ...form }
    saveAudit(audit)
    setCurrentAudit(audit)
    navigate(`/audit/${audit.id}/sections`)
  }

  const isValid = form.building.trim() && form.machineId.trim()

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Header */}
      <div className="bg-blue-700 px-4 pt-12 pb-5">
        <div className="flex items-center gap-3">
          <button onClick={() => navigate(-1)} className="p-2 rounded-full bg-white/20 text-white">
            <ArrowLeft size={20} />
          </button>
          <div>
            <h1 className="text-white font-bold text-lg">Nueva Auditoría</h1>
            <p className="text-white/70 text-sm">Ficha Técnica del Servicio</p>
          </div>
        </div>
      </div>

      <div className="px-4 py-5 space-y-4 pb-28">
        {/* Datos del edificio */}
        <div className="card space-y-4">
          <h2 className="font-bold text-gray-800 text-sm uppercase tracking-wide">Datos del Edificio</h2>

          <Field label="Edificio *">
            <input className="input-field" placeholder="Ej: Nueva Alejandría PH" value={form.building} onChange={set('building')} />
          </Field>

          <Field label="Empresa que solicita la auditoría">
            <input className="input-field" placeholder="Ej: Administración" value={form.requestingCompany} onChange={set('requestingCompany')} />
          </Field>

          <Field label="Atención (Contacto)">
            <input className="input-field" placeholder="Nombre del contacto" value={form.contact} onChange={set('contact')} />
          </Field>

          <Field label="Dirección">
            <input className="input-field" placeholder="Calle 3 Sur # 38 - 125" value={form.address} onChange={set('address')} />
          </Field>
        </div>

        {/* Datos técnicos */}
        <div className="card space-y-4">
          <h2 className="font-bold text-gray-800 text-sm uppercase tracking-wide">Datos Técnicos del Ascensor</h2>

          <Field label="Identificación / ID Máquina *">
            <input className="input-field" placeholder="Ej: 2008C7135E01" value={form.machineId} onChange={set('machineId')} />
          </Field>

          <div className="grid grid-cols-2 gap-3">
            <Field label="Tipo de Máquina">
              <select className="input-field" value={form.machineType} onChange={set('machineType')}>
                <option>Ascensor</option>
                <option>Montacargas</option>
                <option>Escalera Mecánica</option>
              </select>
            </Field>

            <Field label="Marca">
              <input className="input-field" placeholder="Ej: Otis-Sigma" value={form.brand} onChange={set('brand')} />
            </Field>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <Field label="Capacidad">
              <input className="input-field" placeholder="Ej: 680 Kg" value={form.capacity} onChange={set('capacity')} />
            </Field>

            <Field label="Velocidad">
              <input className="input-field" placeholder="Ej: 1.75 m/s" value={form.speed} onChange={set('speed')} />
            </Field>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <Field label="Paradas">
              <input className="input-field" type="number" placeholder="28" value={form.stops} onChange={set('stops')} />
            </Field>

            <Field label="Entradas">
              <input className="input-field" type="number" placeholder="28" value={form.entries} onChange={set('entries')} />
            </Field>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <Field label="País de Origen">
              <input className="input-field" placeholder="Ej: Corea" value={form.country} onChange={set('country')} />
            </Field>

            <Field label="Suspensión">
              <input className="input-field" placeholder="Ej: 2 A 1" value={form.suspension} onChange={set('suspension')} />
            </Field>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <Field label="Maniobra">
              <input className="input-field" placeholder="Ej: Nplex" value={form.maneuver} onChange={set('maneuver')} />
            </Field>

            <Field label="Control de Movimiento">
              <input className="input-field" placeholder="Ej: VVVF" value={form.controlType} onChange={set('controlType')} />
            </Field>
          </div>

          <Field label="Empresa de Mantenimiento">
            <input className="input-field" placeholder="Ej: Ascensores Otis" value={form.maintenanceCompany} onChange={set('maintenanceCompany')} />
          </Field>
        </div>

        {/* Datos de visita */}
        <div className="card space-y-4">
          <h2 className="font-bold text-gray-800 text-sm uppercase tracking-wide">Datos de la Visita</h2>

          <Field label="Auditor Asignado">
            <input className="input-field" placeholder="Nombre del auditor" value={form.auditor} onChange={set('auditor')} />
          </Field>

          <Field label="Fecha de Visita">
            <input className="input-field" type="date" value={form.visitDate} onChange={set('visitDate')} />
          </Field>
        </div>
      </div>

      {/* Save button */}
      <div className="fixed bottom-0 left-0 right-0 max-w-lg mx-auto bg-white border-t border-gray-200 px-4 py-4 safe-bottom">
        <button
          onClick={handleSave}
          disabled={!isValid}
          className="btn-primary flex items-center justify-center gap-2"
        >
          <Save size={18} />
          Crear Auditoría e Inspeccionar
        </button>
        {!isValid && (
          <p className="text-xs text-center text-gray-400 mt-2">
            Completa Edificio e ID de Máquina para continuar
          </p>
        )}
      </div>
    </div>
  )
}
