import { createContext, useContext, useState, useCallback } from 'react'
import { getAudit, saveAudit, createEmptySection } from '../lib/storage'

const AuditContext = createContext(null)

export function AuditProvider({ children }) {
  const [currentAudit, setCurrentAudit] = useState(null)

  const loadAudit = useCallback((id) => {
    const audit = getAudit(id)
    if (audit) setCurrentAudit(audit)
    return audit
  }, [])

  const updateAudit = useCallback((updates) => {
    setCurrentAudit(prev => {
      if (!prev) return prev
      const updated = { ...prev, ...updates, updatedAt: new Date().toISOString() }
      saveAudit(updated)
      return updated
    })
  }, [])

  const updateSection = useCallback((sectionId, sectionUpdates) => {
    setCurrentAudit(prev => {
      if (!prev) return prev
      const currentSection = prev.sections[sectionId] || createEmptySection()
      const updatedSection = {
        ...currentSection,
        ...sectionUpdates,
        completedAt: new Date().toISOString(),
      }
      const updated = {
        ...prev,
        sections: { ...prev.sections, [sectionId]: updatedSection },
        updatedAt: new Date().toISOString(),
      }
      saveAudit(updated)
      return updated
    })
  }, [])

  const getSection = useCallback((sectionId) => {
    if (!currentAudit) return createEmptySection()
    return currentAudit.sections[sectionId] || createEmptySection()
  }, [currentAudit])

  return (
    <AuditContext.Provider value={{ currentAudit, setCurrentAudit, loadAudit, updateAudit, updateSection, getSection }}>
      {children}
    </AuditContext.Provider>
  )
}

export function useAudit() {
  const ctx = useContext(AuditContext)
  if (!ctx) throw new Error('useAudit must be used within AuditProvider')
  return ctx
}
