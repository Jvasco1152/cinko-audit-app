const AUDITS_KEY = 'cinko_audits'
const SETTINGS_KEY = 'cinko_settings'

export function getAudits() {
  try {
    return JSON.parse(localStorage.getItem(AUDITS_KEY) || '[]')
  } catch {
    return []
  }
}

export function getAudit(id) {
  return getAudits().find(a => a.id === id) || null
}

export function saveAudit(audit) {
  const audits = getAudits()
  const index = audits.findIndex(a => a.id === audit.id)
  if (index >= 0) {
    audits[index] = { ...audit, updatedAt: new Date().toISOString() }
  } else {
    audits.unshift({ ...audit, createdAt: new Date().toISOString(), updatedAt: new Date().toISOString() })
  }
  localStorage.setItem(AUDITS_KEY, JSON.stringify(audits))
  return audit
}

export function deleteAudit(id) {
  const audits = getAudits().filter(a => a.id !== id)
  localStorage.setItem(AUDITS_KEY, JSON.stringify(audits))
}

export function createNewAudit() {
  return {
    id: `audit_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
    status: 'draft',
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
    // Ficha técnica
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
    auditor: '',
    visitDate: new Date().toISOString().split('T')[0],
    // Sections
    sections: {},
    // AI generated content
    aiSummary: '',
    aiRecommendations: '',
  }
}

export function getSettings() {
  try {
    return JSON.parse(localStorage.getItem(SETTINGS_KEY) || '{}')
  } catch {
    return {}
  }
}

export function saveSettings(settings) {
  localStorage.setItem(SETTINGS_KEY, JSON.stringify(settings))
}

export function createEmptySection() {
  return {
    maintenanceFinding: null,
    maintenanceDescription: '',
    regulatoryFinding: null,
    regulatoryDescription: '',
    severity: 'none',
    photos: [],
    notes: '',
    aiAnalysis: '',
    completedAt: null,
  }
}
