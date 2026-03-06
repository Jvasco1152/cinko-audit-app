import { getSettings } from './storage'

function getGroqClient() {
  const settings = getSettings()
  const apiKey = settings.groqApiKey || import.meta.env.VITE_GROQ_API_KEY
  if (!apiKey) {
    throw new Error('No hay API key de Groq configurada. Ve a Configuración.')
  }
  return apiKey
}

async function callGroq(messages, model = null) {
  const apiKey = getGroqClient()
  const settings = getSettings()
  const selectedModel = model || settings.groqModel || 'llama-3.3-70b-versatile'

  const response = await fetch('https://api.groq.com/openai/v1/chat/completions', {
    method: 'POST',
    headers: {
      'Authorization': `Bearer ${apiKey}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      model: selectedModel,
      messages,
      temperature: 0.3,
      max_tokens: 1024,
    }),
  })

  if (!response.ok) {
    const error = await response.json().catch(() => ({}))
    throw new Error(error.error?.message || `Error ${response.status} de Groq`)
  }

  const data = await response.json()
  return data.choices[0].message.content
}

export async function analyzeSection(sectionName, maintenanceDesc, regulatoryDesc, notes) {
  const prompt = `Eres un experto técnico en auditoría de ascensores y transporte vertical, especializado en la norma colombiana NTC5926-1.

Analiza los siguientes hallazgos de la sección "${sectionName}" de una auditoría de ascensor:

HALLAZGO DE MANTENIMIENTO: ${maintenanceDesc || 'Sin descripción'}
HALLAZGO DE NORMA: ${regulatoryDesc || 'Sin descripción'}
NOTAS ADICIONALES: ${notes || 'Ninguna'}

Responde en formato JSON con esta estructura exacta:
{
  "severity": "none" | "grave" | "muy_grave",
  "maintenanceAnalysis": "descripción profesional del hallazgo de mantenimiento en español",
  "regulatoryAnalysis": "descripción profesional del hallazgo de norma en español",
  "recommendation": "recomendación técnica específica y accionable",
  "priority": "inmediata" | "urgente" | "programada" | "preventiva"
}

Criterios de severidad según NTC5926-1:
- MUY GRAVE: Riesgo inmediato para la seguridad de usuarios, requiere parada del ascensor
- GRAVE: Incumplimiento normativo significativo, requiere corrección en el corto plazo
- none: Sin novedades o hallazgos menores de mantenimiento preventivo

Solo responde con el JSON, sin texto adicional.`

  const result = await callGroq([{ role: 'user', content: prompt }])

  try {
    const cleaned = result.replace(/```json\n?/g, '').replace(/```\n?/g, '').trim()
    return JSON.parse(cleaned)
  } catch {
    return {
      severity: 'none',
      maintenanceAnalysis: maintenanceDesc || 'Sin novedad al momento de la visita.',
      regulatoryAnalysis: regulatoryDesc || 'Sin novedad al momento de la visita.',
      recommendation: 'Mantener seguimiento en próxima visita.',
      priority: 'preventiva',
    }
  }
}

export async function generateFullReport(audit, sections, sectionData) {
  const findingsText = sections.map(section => {
    const data = sectionData[section.id]
    if (!data) return null
    const hasFinding = data.maintenanceFinding || data.regulatoryFinding
    if (!hasFinding && data.severity === 'none') return null
    return `${section.number} ${section.name}: ${data.severity === 'muy_grave' ? '[MUY GRAVE]' : data.severity === 'grave' ? '[GRAVE]' : ''} ${data.maintenanceDescription || ''} ${data.regulatoryDescription || ''}`
  }).filter(Boolean).join('\n')

  const prompt = `Eres el Ing. ${audit.auditor || 'Rafael Martínez'}, auditor técnico de la empresa CINKO, especialista en transporte vertical y normatividad NTC5926-1.

Genera el contenido profesional para el informe de auditoría del ascensor con los siguientes datos:

EDIFICIO: ${audit.building}
ASCENSOR ID: ${audit.machineId}
EMPRESA DE MANTENIMIENTO: ${audit.maintenanceCompany}
FECHA DE VISITA: ${audit.visitDate}

HALLAZGOS ENCONTRADOS:
${findingsText || 'No se encontraron hallazgos significativos.'}

Genera un JSON con esta estructura exacta:
{
  "introduction": "párrafo de introducción profesional personalizado (2-3 oraciones)",
  "executiveSummary": "resumen ejecutivo para la administración del edificio (3-4 oraciones)",
  "criticalFindings": ["lista de hallazgos críticos en orden de prioridad"],
  "recommendations": ["lista numerada de recomendaciones técnicas específicas"],
  "conclusion": "párrafo de conclusión profesional (2-3 oraciones)",
  "nextSteps": "próximos pasos recomendados (1-2 oraciones)"
}

El tono debe ser técnico pero comprensible para administradores no técnicos. Solo responde con el JSON.`

  const result = await callGroq([{ role: 'user', content: prompt }], 'llama-3.3-70b-versatile')

  try {
    const cleaned = result.replace(/```json\n?/g, '').replace(/```\n?/g, '').trim()
    return JSON.parse(cleaned)
  } catch {
    return {
      introduction: `La empresa CINKO presenta el resultado de la auditoría técnica realizada al ascensor ${audit.machineId} del edificio ${audit.building}.`,
      executiveSummary: 'Se encontraron hallazgos que requieren atención por parte de la empresa de mantenimiento.',
      criticalFindings: findingsText.split('\n').filter(Boolean),
      recommendations: ['Coordinar con la empresa de mantenimiento para atender los hallazgos encontrados.'],
      conclusion: 'Se recomienda dar seguimiento a los hallazgos reportados en el presente informe.',
      nextSteps: 'Acordar un plan de trabajo con el proveedor de mantenimiento.',
    }
  }
}

export async function suggestFindingText(sectionName, hints, userInput) {
  const prompt = `Eres un experto auditor de ascensores. El auditor está inspeccionando la sección "${sectionName}" y ha anotado: "${userInput}".

Basándote en problemas comunes como: ${hints.join(', ')}.

Genera una descripción técnica profesional y concisa del hallazgo en español (máximo 2 oraciones).
Solo responde con la descripción, sin preámbulo.`

  return await callGroq([{ role: 'user', content: prompt }])
}
