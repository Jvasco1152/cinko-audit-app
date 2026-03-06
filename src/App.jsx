import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom'
import { AuditProvider } from './context/AuditContext'
import Home from './pages/Home'
import NewAudit from './pages/NewAudit'
import AuditSections from './pages/AuditSections'
import SectionForm from './pages/SectionForm'
import AuditReport from './pages/AuditReport'
import Settings from './pages/Settings'

export default function App() {
  return (
    <BrowserRouter>
      <AuditProvider>
        <div className="max-w-lg mx-auto min-h-screen relative">
          <Routes>
            <Route path="/" element={<Home />} />
            <Route path="/new" element={<NewAudit />} />
            <Route path="/audit/:id/sections" element={<AuditSections />} />
            <Route path="/audit/:id/section/:sectionId" element={<SectionForm />} />
            <Route path="/audit/:id/report" element={<AuditReport />} />
            <Route path="/settings" element={<Settings />} />
            <Route path="*" element={<Navigate to="/" />} />
          </Routes>
        </div>
      </AuditProvider>
    </BrowserRouter>
  )
}
