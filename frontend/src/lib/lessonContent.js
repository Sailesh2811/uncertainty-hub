import {
  escapeMdxText,
  isQuantumFormulaLike,
  normalizeQuantumText,
  quoteMdxProp,
  segmentInlineMath,
} from './quantumText.js'

// Escapes MDX-significant characters WITHOUT trimming, so spacing around inline
// math segments is preserved (escapeMdxText trims, which would glue words to math).
function escapeInlineText(text) {
  return String(text ?? '')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('{', '&#123;')
    .replaceAll('}', '&#125;')
}

// Renders a prose string to MDX, typesetting any embedded quantum/LaTeX notation
// (kets, Greek letters, sub/superscripts, operators) as inline <MathText/> while
// leaving the surrounding sentence as escaped prose. This is the single entry point
// for "sentence that may contain math" — use it instead of escapeMdxText for prose.
function renderProseWithMath(value) {
  const segments = segmentInlineMath(value)
  if (segments.length === 0) return ''
  return segments
    .map(seg =>
      seg.type === 'math'
        ? `<MathText value={${quoteMdxProp(seg.value)}} />`
        : escapeInlineText(seg.value),
    )
    .join('')
    .trim()
}

function asArray(value) {
  if (Array.isArray(value)) return value.filter(Boolean)
  if (value === null || value === undefined || value === '') return []
  return [value]
}

function formatLabel(value) {
  return String(value ?? '')
    .replaceAll('_', ' ')
    .replace(/\b\w/g, match => match.toUpperCase())
    .replace(/\bVs\b/g, 'vs')
    .trim()
}

function renderInlineText(value) {
  return renderProseWithMath(value)
}

function renderParagraph(value) {
  if (value && typeof value === 'object') {
    const text = value.content || value.description || value.overview || value.summary || value.objective || value.importance || ''
    return typeof text === 'string' ? renderInlineText(text) : ''
  }
  if (value === null || value === undefined) return ''
  return renderInlineText(value)
}

function renderList(items) {
  const lines = asArray(items)
    .map(item => {
      let normalized = ''

      if (item && typeof item === 'object') {
        const label = item.title || item.name || item.label || ''
        const description = item.description || item.text || item.reason || item.overview || item.reality || item.meaning || ''
        normalized = [label, description].filter(Boolean).join(': ')
        if (!normalized) {
          normalized = Object.entries(item)
            .filter(([, value]) => value !== null && value !== undefined && value !== '')
            .map(([key, value]) => {
              if (typeof value === 'string' || typeof value === 'number' || typeof value === 'boolean') {
                return `${formatLabel(key)}: ${String(value)}`
              }
              return ''
            })
            .filter(Boolean)
            .join('; ')
        }
      } else {
        normalized = normalizeQuantumText(item)
      }

      if (!normalized) return ''

      // A whole-line formula renders as a single MathText; mixed prose+math is
      // segmented so embedded notation is typeset inline.
      if (isFormulaCandidate(normalized)) {
        return `- <MathText value={${quoteMdxProp(normalized)}} />`
      }

      const prose = renderProseWithMath(normalized)
      return prose ? `- ${prose}` : ''
    })
    .filter(Boolean)

  return lines.length > 0 ? lines.join('\n') : ''
}

function renderFormula(value, label) {
  const normalized = normalizeQuantumText(value)
  if (!normalized) return ''

  const labelProp = label ? ` label={${quoteMdxProp(label)}}` : ''
  return `<Formula value={${quoteMdxProp(normalized)}}${labelProp} />`
}

function renderInlineMath(value) {
  const normalized = normalizeQuantumText(value)
  if (!normalized) return ''
  return `<MathText value={${quoteMdxProp(normalized)}} />`
}

function renderVariableDefinitions(variables) {
  if (!variables || typeof variables !== 'object' || Array.isArray(variables)) return ''

  return Object.entries(variables)
    .map(([symbol, description]) => {
      const mathSymbol = renderInlineMath(symbol)
      const detail = renderParagraph(description)
      if (!mathSymbol || !detail) return ''
      return `- ${mathSymbol}: ${detail}`
    })
    .filter(Boolean)
    .join('\n')
}

function renderCallout(title, body, tone = 'note') {
  const content = typeof body === 'string' ? body.trim() : ''
  if (!content) return ''

  const titleProp = title ? ` title=${quoteMdxProp(title)}` : ''
  return `<Callout${titleProp} tone=${quoteMdxProp(tone)}>

${content}

</Callout>`
}

function renderComparison(compare) {
  if (!compare || typeof compare !== 'object') return ''

  const classical = asArray(compare.classical).map(item => escapeMdxText(item).replaceAll('|', '\\|'))
  const quantum = asArray(compare.quantum).map(item => escapeMdxText(item).replaceAll('|', '\\|'))
  const rowCount = Math.max(classical.length, quantum.length)
  if (rowCount === 0) return ''

  const rows = Array.from({ length: rowCount }, (_, index) => {
    const left = classical[index] || ''
    const right = quantum[index] || ''
    return `| ${left} | ${right} |`
  })

  return [
    '| Classical bit | Quantum bit |',
    '| --- | --- |',
    ...rows,
  ].join('\n')
}

function renderObjectTable(records) {
  if (!Array.isArray(records) || records.length === 0) return ''
  if (records.some(record => !record || typeof record !== 'object' || Array.isArray(record))) return ''

  const headers = Object.keys(records[0]).filter(key => key !== 'id')
  if (headers.length === 0) return ''

  const headerRow = `| ${headers.map(header => escapeMdxText(formatLabel(header))).join(' | ')} |`
  const separatorRow = `| ${headers.map(() => '---').join(' | ')} |`

  const rows = records.map(record => {
    const cells = headers.map(key => {
      const value = record[key]
      if (Array.isArray(value)) return escapeMdxText(value.filter(Boolean).join(', '))
      if (value === null || value === undefined) return ''
      return escapeMdxText(String(value))
    })
    return `| ${cells.join(' | ')} |`
  })

  return [headerRow, separatorRow, ...rows].join('\n')
}

function renderOptimizerTable(items) {
  if (!Array.isArray(items) || items.length === 0) return ''

  const formatType = value => (value ? formatLabel(value) : '—')

  const rows = items
    .map(item => {
      if (!item || typeof item !== 'object') return ''
      const name = escapeMdxText(item.name || item.title || '').replaceAll('|', '\\|')
      const approach = escapeMdxText(formatType(item.type)).replaceAll('|', '\\|')
      const description = escapeMdxText(item.description || '').replaceAll('|', '\\|')
      if (!name) return ''
      return `| ${name} | ${approach} | ${description} |`
    })
    .filter(Boolean)

  if (rows.length === 0) return ''

  return [
    '| Optimizer | Approach | Description |',
    '| --- | --- | --- |',
    ...rows,
  ].join('\n')
}

function renderOptimizationMethods(section) {
  if (!section || typeof section !== 'object') return ''

  const parts = []
  if (section.overview) {
    const overviewText = renderParagraph(section.overview)
    if (overviewText) parts.push(overviewText)
  }

  const gradientBased = renderOptimizerTable(section.gradient_based)
  if (gradientBased) parts.push(joinSource(['### Gradient-Based Optimizers', gradientBased]))

  const gradientFree = renderOptimizerTable(section.gradient_free)
  if (gradientFree) parts.push(joinSource(['### Gradient-Free Optimizers', gradientFree]))

  return joinSource(parts)
}

function renderIndustryBlock(section) {
  if (!section) return ''

  const industryBlocks = []
  if (section.overview) {
    const overviewText = renderParagraph(section.overview)
    if (overviewText) industryBlocks.push(overviewText)
  }
  if (section.companies) {
    const tableText = renderObjectTable(section.companies)
    if (tableText) industryBlocks.push(tableText)
    if (!tableText) {
      const companyList = renderList(section.companies)
      if (companyList) industryBlocks.push(companyList)
    }
  }
  if (section.industry_significance) {
    const significanceText = renderList(section.industry_significance)
    if (significanceText) industryBlocks.push(joinSource(['**Industry Significance**', significanceText]))
  }

  return joinSource(industryBlocks)
}

function isFormulaCandidate(value) {
  return isQuantumFormulaLike(value)
}

function renderNamedParagraphs(value, depth = 0) {
  if (!value || typeof value !== 'object' || Array.isArray(value)) return ''

  return Object.entries(value)
    .map(([key, item]) => {
      const label = escapeMdxText(formatLabel(key))
      const text = renderParagraph(item)
      if (text) return `**${label}:** ${text}`

      // `renderParagraph` only speaks string, so a nested group — QFT's
      // `intuition.comparison_classical`, holding the classical and quantum
      // costs — used to disappear without a trace. One level of nesting is
      // enough for the shapes lesson JSON actually uses.
      if (depth < 1 && item && typeof item === 'object' && !Array.isArray(item)) {
        const nested = renderNamedParagraphs(item, depth + 1)
        return nested ? joinSource([`**${label}**`, nested]) : ''
      }

      if (Array.isArray(item) && item.length > 0) {
        const list = renderList(item)
        return list ? joinSource([`**${label}**`, list]) : ''
      }

      return ''
    })
    .filter(Boolean)
    .join('\n\n')
}

// Explicit LaTeX (a backslash command not ending in a sentence) should always
// render as a formula, even when the prose-word heuristic would reject it.
function looksLikeLatex(value) {
  if (typeof value !== 'string') return false
  const text = value.trim()
  if (!/\\[a-zA-Z]+/.test(text)) return false
  return !/[.!?]$/.test(text)
}

function renderMath(math) {
  if (!math) return ''

  if (typeof math === 'string') {
    return renderFormula(math)
  }

  if (typeof math !== 'object') return ''

  return Object.entries(math)
    .map(([key, value]) => {
      if (!value) return ''

      return [
        `### ${formatLabel(key)}`,
        (isFormulaCandidate(value) || looksLikeLatex(value))
          ? renderFormula(value, formatLabel(key))
          : renderParagraph(value),
      ]
        .filter(Boolean)
        .join('\n\n')
    })
    .filter(Boolean)
    .join('\n\n')
}

function renderOperations(operations) {
  if (!Array.isArray(operations) || operations.length === 0) return ''

  return `<GateSequence operations={${JSON.stringify(operations)}} />`
}

function renderOutcome(label, value, { allowFormula = true } = {}) {
  const normalized = normalizeQuantumText(value)
  if (!normalized) return ''

  if (allowFormula && isFormulaCandidate(normalized)) {
    return [`**${label}**`, renderFormula(normalized, label)].join('\n\n')
  }

  return `**${label}:** ${renderProseWithMath(normalized)}`
}

function renderTheorySection(section) {
  if (!section) return ''

  const blocks = [`### ${escapeMdxText(section.title || 'Section')}`]
  const contentList = renderList(section.content)
  const exampleItems = asArray(section.examples)

  if (contentList) blocks.push(contentList)

  if (exampleItems.length > 0) {
    const renderedExamples = renderList(exampleItems)

    blocks.push('**Examples**')
    blocks.push(renderedExamples)
  }

  if (section.intuition) {
    blocks.push(`**Intuition:** ${renderProseWithMath(section.intuition)}`)
  }

  if (section.important_note) {
    blocks.push(renderCallout('Important Note', renderParagraph(section.important_note), 'warning'))
  }

  return blocks.filter(Boolean).join('\n\n')
}

function renderExample(example) {
  if (!example) return ''

  const blocks = [`### ${escapeMdxText(example.title || 'Example')}`]

  if (example.description) blocks.push(renderParagraph(example.description))
  if (example.explanation) blocks.push(renderParagraph(example.explanation))
  if (example.state) blocks.push(renderOutcome('State', example.state))
  if (example.steps?.length > 0) blocks.push(joinSource(['**Steps**', renderList(example.steps)]))

  const operations = renderOperations(example.circuit)
  if (operations) blocks.push(operations)

  if (example.result) blocks.push(renderOutcome('Result', example.result))
  if (example.note) blocks.push(renderOutcome('Note', example.note, { allowFormula: false }))
  if (example.insight) blocks.push(renderCallout('Insight', renderParagraph(example.insight), 'tip'))

  return blocks.filter(Boolean).join('\n\n')
}

function renderGate(gate) {
  if (!gate) return ''

  const blocks = [`### ${escapeMdxText(gate.name || gate.symbol || 'Gate')}`]

  if (gate.symbol) blocks.push(`**Symbol:** ${escapeMdxText(gate.symbol)}`)
  if (gate.description) blocks.push(renderParagraph(gate.description))
  if (gate.math) blocks.push(renderFormula(gate.math, `${gate.symbol || gate.name || 'Gate'} matrix`))
  if (gate.transformation) blocks.push(renderOutcome('Transformation', gate.transformation))
  if (gate.intuition) blocks.push(`**Intuition:** ${renderProseWithMath(gate.intuition)}`)
  if (gate.bloch_effect) blocks.push(`**Bloch sphere effect:** ${renderProseWithMath(gate.bloch_effect)}`)
  if (gate.example) blocks.push(renderOutcome('Example', gate.example))
  if (gate.deep_note) blocks.push(renderCallout('Deep Note', renderParagraph(gate.deep_note), 'tip'))

  if (gate.simulation) {
    const simulationBlocks = []

    if (gate.simulation.initial_state) {
      simulationBlocks.push(renderOutcome('Initial state', gate.simulation.initial_state))
    }

    const operations = renderOperations(gate.simulation.operations)
    if (operations) simulationBlocks.push(operations)

    if (gate.simulation.expected_result) {
      simulationBlocks.push(renderOutcome('Expected result', gate.simulation.expected_result))
    }

    if (simulationBlocks.length > 0) {
      blocks.push(joinSource(['**Simulation setup**', simulationBlocks.join('\n\n')]))
    }
  }

  return blocks.filter(Boolean).join('\n\n')
}

// Columns are derived from the rows themselves rather than hardcoded, so a
// lesson can compare whatever dimensions it likes (gates, product vs entangled
// states, ...) without the renderer needing to know the subject in advance.
function renderLessonComparisons(comparisons) {
  if (!Array.isArray(comparisons) || comparisons.length === 0) return ''

  const rows = comparisons.filter(item => item && typeof item === 'object' && !Array.isArray(item))
  if (rows.length === 0) return ''

  const columns = []
  for (const row of rows) {
    for (const key of Object.keys(row)) {
      if (!columns.includes(key)) columns.push(key)
    }
  }
  if (columns.length === 0) return ''

  const cell = value => {
    if (typeof value === 'boolean') return value ? 'Yes' : 'No'
    if (value === null || value === undefined) return ''
    return escapeMdxText(String(value)).replaceAll('|', '\\|')
  }

  return [
    `| ${columns.map(key => escapeMdxText(formatLabel(key))).join(' | ')} |`,
    `| ${columns.map(() => '---').join(' | ')} |`,
    ...rows.map(row => `| ${columns.map(key => cell(row[key])).join(' | ')} |`),
  ].join('\n')
}

function renderStepList(steps) {
  if (!Array.isArray(steps) || steps.length === 0) return ''
  return steps
    .map(step => {
      if (typeof step === 'string') return `- ${renderProseWithMath(step)}`
      if (step.step !== undefined && step.description) {
        return `- **Step ${step.step}:** ${renderProseWithMath(step.description)}`
      }
      return ''
    })
    .filter(Boolean)
    .join('\n')
}

/**
 * `circuit_structure`: a prose description, the primitives the circuit is
 * assembled from, and (for rotation-based algorithms) the table of angles.
 * The rotation table is the part a reader needs most — "R_k is a phase
 * rotation of π/2^(k-1)" is the recipe — so it renders as a table, not prose.
 */
function renderCircuitStructure(structure) {
  if (!structure || typeof structure !== 'object') return ''
  if (typeof structure === 'string') return renderParagraph(structure)

  const blocks = []

  if (structure.description) blocks.push(renderParagraph(structure.description))

  if (Array.isArray(structure.building_blocks) && structure.building_blocks.length > 0) {
    blocks.push(joinSource(['### Building Blocks', renderList(structure.building_blocks)]))
  }

  if (structure.rotation_gates && typeof structure.rotation_gates === 'object') {
    const rows = Object.entries(structure.rotation_gates)
      .filter(([, value]) => value !== null && value !== undefined && value !== '')
      .map(([key, value]) => `| ${escapeMdxText(key)} | ${renderProseWithMath(String(value))} |`)
    if (rows.length > 0) {
      blocks.push(joinSource(['### Rotation Gates', ['| Gate | Rotation |', '| --- | --- |', ...rows].join('\n')]))
    }
  }

  if (Array.isArray(structure.steps) && structure.steps.length > 0) {
    blocks.push(joinSource(['### Steps', renderStepList(structure.steps)]))
  }

  return joinSource(blocks)
}

function renderAlgorithmStructure(structure) {
  if (!structure || typeof structure !== 'object') return ''
  const blocks = []

  if (structure.steps?.length > 0) {
    blocks.push(joinSource(['### Steps', renderStepList(structure.steps)]))
  }

  if (structure.components && typeof structure.components === 'object') {
    const componentBlocks = Object.entries(structure.components).map(([key, value]) => {
      if (!value || typeof value !== 'object') return ''
      const desc = value.description ? renderParagraph(value.description) : ''
      const extra = value.notation ? `\n\n**Notation:** ${escapeMdxText(value.notation)}` : ''
      const example = value.example_gates?.length > 0 ? `\n\n**Example gates:** ${value.example_gates.map(g => `\`${g}\``).join(', ')}` : ''
      const examples = value.examples?.length > 0 ? `\n\n${renderList(value.examples)}` : ''
      return `**${formatLabel(key)}:** ${desc}${extra}${example}${examples}`
    }).filter(Boolean)
    if (componentBlocks.length > 0) {
      blocks.push(joinSource(['### Components', componentBlocks.join('\n\n')]))
    }
  }

  if (structure.workflow?.length > 0) {
    blocks.push(joinSource(['### Workflow', renderStepList(structure.workflow)]))
  }

  if (structure.registers && typeof structure.registers === 'object') {
    blocks.push(joinSource(['### Registers', renderNamedParagraphs(structure.registers)]))
  }

  return blocks.filter(Boolean).join('\n\n')
}

function renderCircuitExamples(examples) {
  if (!Array.isArray(examples) || examples.length === 0) return ''
  return examples.map(ex => {
    if (!ex) return ''
    const blocks = [`### ${escapeMdxText(ex.name || 'Example')}`]
    if (ex.description) blocks.push(renderParagraph(ex.description))

    if (Array.isArray(ex.circuit) && ex.circuit.length > 0) {
      blocks.push(renderOperations(ex.circuit))
    }

    if (Array.isArray(ex.circuit_pattern) && ex.circuit_pattern.length > 0) {
      blocks.push(joinSource(['**Circuit pattern:**', renderList(ex.circuit_pattern)]))
    }

    if (ex.expected_result) blocks.push(`**Expected result:** ${renderProseWithMath(ex.expected_result)}`)
    if (ex.unitary) blocks.push(`**Unitary:** ${renderProseWithMath(ex.unitary)}`)
    if (ex.expected_output) blocks.push(`**Expected output:** ${renderProseWithMath(ex.expected_output)}`)

    if (Array.isArray(ex.workflow_pattern) && ex.workflow_pattern.length > 0) {
      blocks.push(joinSource(['**Workflow pattern:**', renderList(ex.workflow_pattern)]))
    }

    if (Array.isArray(ex.probability_growth) && ex.probability_growth.length > 0) {
      const rows = ex.probability_growth.map(p =>
        `| ${p.iteration} | ${(p.probability_target * 100).toFixed(0)}% |`
      )
      blocks.push(['| Iteration | Target probability |', '| --- | --- |', ...rows].join('\n'))
    }

    if (ex.noise_model) {
      blocks.push(`**Noise type:** ${escapeMdxText(ex.noise_model.type || '')}, error probability: ${ex.noise_model.error_probability ?? ''}`)
    }

    return blocks.filter(Boolean).join('\n\n')
  }).filter(Boolean).join('\n\n')
}

function renderTypesOfNoise(types) {
  if (!types || typeof types !== 'object') return ''
  return Object.entries(types).map(([key, value]) => {
    if (!value || typeof value !== 'object') return ''
    const blocks = [`**${formatLabel(key)}:**`]
    if (value.description) blocks.push(escapeMdxText(value.description))
    if (value.effect) blocks.push(`*Effect:* ${escapeMdxText(value.effect)}`)
    if (value.analogy) blocks.push(`*Analogy:* ${escapeMdxText(value.analogy)}`)
    if (value.importance) blocks.push(`*Importance:* ${escapeMdxText(value.importance)}`)
    return blocks.join(' ')
  }).filter(Boolean).join('\n\n')
}

function renderBasicCodes(codes) {
  if (!codes || typeof codes !== 'object') return ''
  return Object.entries(codes).map(([key, value]) => {
    if (!value || typeof value !== 'object') return ''
    const blocks = [`### ${formatLabel(key)}`]
    if (value.encoding) blocks.push(renderOutcome('Encoding', value.encoding))
    if (value.purpose) blocks.push(`**Purpose:** ${escapeMdxText(value.purpose)}`)
    if (value.description) blocks.push(renderParagraph(value.description))
    if (value.qubits_required !== undefined) blocks.push(`**Qubits required:** ${value.qubits_required}`)
    if (value.importance) blocks.push(renderCallout('Key Point', renderParagraph(value.importance), 'tip'))
    if (Array.isArray(value.steps)) blocks.push(joinSource(['**Steps:**', renderList(value.steps)]))
    return blocks.filter(Boolean).join('\n\n')
  }).filter(Boolean).join('\n\n')
}

function renderGenericSection(data, level = 3, keyName = '') {
  if (!data) return ''
  if (typeof data === 'string') return renderParagraph(data)
  if (Array.isArray(data)) {
    // If it's an array of strings, render a list
    if (data.every(item => typeof item === 'string')) return renderList(data)

    // Check if we should render this array of objects as a table
    const lowerKey = keyName.toLowerCase()
    const isTableCandidate =
      lowerKey.includes('timeline') ||
      lowerKey.includes('comparison') ||
      lowerKey.includes('difference') ||
      lowerKey.includes('misconception') ||
      lowerKey.includes('versus') ||
      lowerKey.includes('vs') ||
      lowerKey.includes('table') ||
      lowerKey.includes('companies') ||
      lowerKey.includes('platforms')

    if (isTableCandidate && data.every(item => item && typeof item === 'object' && !Array.isArray(item))) {
      // Exclude objects that have equations or complex structures
      const hasComplexity = data.some(item => item.equation_latex || item.latex || item.equation || item.circuit)
      if (!hasComplexity) {
        const tableText = renderObjectTable(data)
        if (tableText) return tableText
      }
    }

    // If it's an array of objects (like common_misconceptions)
    return data.map(item => {
      if (typeof item === 'string') return `- ${renderProseWithMath(item)}`
      if (typeof item === 'object') {
        if (item.equation_latex || item.latex) {
          return joinSource([
            `### ${escapeMdxText(item.title || item.id || 'Equation')}`,
            renderFormula(item.equation_latex || item.latex, item.title || item.id),
            renderParagraph(item.description),
          ])
        }

        // Handle items with nested equation.latex (e.g. particle statistics)
        if (item.equation?.latex) {
          const eqParts = []
          if (item.title) eqParts.push(`### ${escapeMdxText(item.title)}`)
          if (item.description) eqParts.push(renderParagraph(item.description))
          eqParts.push(renderFormula(item.equation.latex, item.equation.meaning || item.title))
          return joinSource(eqParts)
        }

        const titleKey = ['title', 'myth', 'question', 'topic'].find(k => item[k])
        const descKey = ['description', 'overview', 'reality', 'discussion', 'importance', 'effect', 'content'].find(k => item[k])
        if (titleKey && descKey) {
          return `**${escapeMdxText(item[titleKey])}:** ${renderProseWithMath(item[descKey])}`
        }
        return Object.entries(item)
          .filter(([key]) => !['id', 'section_type', 'difficulty'].includes(key))
          .map(([k, v]) => {
            if (Array.isArray(v)) return `**${formatLabel(k)}:** ${v.map(entry => typeof entry === 'string' ? entry : entry.title || entry.name || entry.description || '').filter(Boolean).join(', ')}`
            if (v && typeof v === 'object') return `**${formatLabel(k)}:** ${renderParagraph(v)}`
            return `**${formatLabel(k)}:** ${renderProseWithMath(String(v))}`
          })
          .join('\n')
      }
      return ''
    }).join('\n\n')
  }
  if (typeof data === 'object') {
    const metadataKeys = new Set([
      'id',
      'title',
      'short_title',
      'difficulty',
      'version',
      'category',
      'subcategory',
      'estimated_read_time_minutes',
      'estimated_prerequisite_level',
      'visualization_type',
      'type',
      'image',
      'language',
      'last_updated',
      'section_type',
      'status',
      'track',
      // Suppress UI/metadata noise fields
      'visual',
      'interactive_hook',
      'explanation_levels',
      'ai_tutor_metadata',
      'connections',
      'learning_paths',
      'knowledge_graph_links',
      'knowledge_graph_extensions',
      'glossary',
      'references',
      'interactive_modules',
      'progression_metadata',
      'lesson_completion',
      'aliases',
      'related_topics',
      'tags',
    ])

    const entries = Object.entries(data)
      .filter(([, value]) => value !== null && value !== undefined && value !== '')
      .filter(([key]) => !metadataKeys.has(key))

    return entries.map(([key, value]) => {
      if (!value) return ''
      if (key === 'overview' || key === 'description' || key === 'content' || key === 'core_idea') {
        return renderParagraph(value)
      }
      if (key === 'equation_latex' || key === 'latex') {
        return renderFormula(value, data.title)
      }
      const heading = '#'.repeat(Math.min(level, 6)) + ' ' + formatLabel(key)
      return joinSource([heading, renderGenericSection(value, level + 1, key)])
    }).filter(Boolean).join('\n\n')
  }
  return String(data)
}

function joinSource(blocks) {
  return blocks
    .filter(Boolean)
    .map(block => block.trim())
    .filter(Boolean)
    .join('\n\n')
}

function resolveDirectSource(lesson) {
  const candidates = [
    lesson?.mdx,
    lesson?.content,
    lesson?.markdown,
    lesson?.theory?.mdx,
    lesson?.theory?.content,
    lesson?.theory?.body,
    lesson?.theory?.markdown,
  ]

  const direct = candidates.find(value => typeof value === 'string' && value.trim())
  return direct ? normalizeQuantumText(direct) : ''
}

function renderLearningObjectives(objectives) {
  if (Array.isArray(objectives)) return renderList(objectives)
  if (objectives?.items?.length > 0) return renderList(objectives.items)
  return ''
}

// Top-level keys that must never be rendered as theory prose. These are either
// pure metadata or sections rendered elsewhere (workflow diagram, open questions,
// quizzes, simulators). Everything else is rendered so no content is silently lost.
const SUPPRESSED_RESEARCH_KEYS = new Set([
  'id', 'slug', 'title', 'short_title', 'category', 'subcategory', 'track', 'level',
  'difficulty', 'version', 'language', 'status', 'last_updated',
  'estimated_read_time_minutes', 'estimated_completion_time_minutes',
  'estimated_study_time_minutes', 'estimated_prerequisite_level',
  'tags', 'related_topics', 'aliases', 'knowledge_graph_links',
  'knowledge_graph_extensions', 'learning_paths', 'glossary',
  'progression_metadata', 'lesson_completion', 'ai_tutor_metadata',
  'ai_tutor_metadata_simulation', 'interactive_modules', 'simulator_hooks',
  'references', 'image', 'header_intro', 'navigation', 'simulation',
  'workflow', 'simulation_workflow', 'open_questions', 'thought_experiments',
  'thought_experiment', 'quiz_questions', 'assessment', 'mini_projects',
  'learning_objectives', 'prerequisites', 'overview', 'motivation', 'summary',
])

function renderTimeline(timeline) {
  if (!Array.isArray(timeline) || timeline.length === 0) return ''
  const items = timeline
    .map(entry => {
      if (!entry || typeof entry !== 'object') return null
      const year = entry.year !== undefined && entry.year !== null ? String(entry.year) : ''
      const event = String(entry.event || entry.title || '')
      const importance = entry.importance ? String(entry.importance) : ''
      if (!year && !event) return null
      return { year, event, importance }
    })
    .filter(Boolean)
  if (items.length === 0) return ''
  return `<Timeline items={${JSON.stringify(items)}} />`
}

function renderHistoricalContext(section) {
  if (!section) return ''
  if (typeof section === 'string') return renderParagraph(section)
  const parts = []
  const overview = section.overview
  const overviewText = typeof overview === 'string'
    ? renderParagraph(overview)
    : renderParagraph(overview?.content || overview)
  if (overviewText) parts.push(overviewText)
  const timeline = renderTimeline(section.timeline)
  if (timeline) parts.push(timeline)
  return joinSource(parts)
}

// Renders a rich "components" array (VQA ansatz/cost/optimizer, QML encodings/models, etc.)
// including nested methods, advantages, limitations and equations.
function renderComponentItem(component, level = 3) {
  if (!component || typeof component !== 'object') return ''
  const heading = `${'#'.repeat(Math.min(level, 6))} ${escapeMdxText(component.title || component.name || 'Component')}`
  const parts = [heading]

  if (component.description) parts.push(renderParagraph(component.description))
  if (component.overview) parts.push(renderParagraph(component.overview))
  if (component.core_idea) parts.push(`**Core idea:** ${renderProseWithMath(component.core_idea)}`)

  if (component.equation?.latex) {
    parts.push(renderFormula(component.equation.latex, component.equation.title))
  }

  const labeledLists = [
    ['architecture', 'Architecture'],
    ['components', 'Building Blocks'],
    ['concepts', 'Key Concepts'],
    ['tradeoffs', 'Tradeoffs'],
    ['types', 'Types'],
    ['advantages', 'Advantages'],
    ['strengths', 'Strengths'],
    ['applications', 'Applications'],
    ['research_focus', 'Research Focus'],
    ['examples', 'Examples'],
    ['limitations', 'Limitations'],
  ]
  labeledLists.forEach(([key, label]) => {
    if (Array.isArray(component[key]) && component[key].length > 0) {
      parts.push(joinSource([`**${label}**`, renderList(component[key])]))
    }
  })

  if (Array.isArray(component.optimizers) && component.optimizers.length > 0) {
    const table = renderOptimizerTable(component.optimizers)
    if (table) parts.push(table)
  }

  if (Array.isArray(component.methods) && component.methods.length > 0) {
    const methodBlocks = component.methods.map(method => renderComponentItem(method, level + 1)).filter(Boolean)
    if (methodBlocks.length > 0) parts.push(joinSource(methodBlocks))
  }

  if (typeof component.importance === 'string' && component.importance) {
    parts.push(renderCallout('Why It Matters', escapeMdxText(component.importance), 'tip'))
  }

  return parts.filter(Boolean).join('\n\n')
}

function renderComponentsSection(components) {
  if (!Array.isArray(components) || components.length === 0) return ''
  return components.map(component => renderComponentItem(component, 3)).filter(Boolean).join('\n\n')
}

// Side-by-side comparison where each entry has a label + a list of characteristics
// (e.g. FTQC vs NISQ). Renders a clean two-column table instead of a "Title" header.
function renderParadigmComparison(section) {
  if (!section || typeof section !== 'object') return ''
  const parts = []
  const overview = section.overview
  const overviewText = typeof overview === 'string'
    ? renderParagraph(overview)
    : renderParagraph(overview?.content || overview)
  if (overviewText) parts.push(overviewText)

  if (Array.isArray(section.comparison) && section.comparison.length > 0) {
    const rows = section.comparison.map(item => {
      const name = escapeMdxText(item.title || item.name || '').replaceAll('|', '\\|')
      const characteristics = Array.isArray(item.characteristics)
        ? item.characteristics.map(value => escapeMdxText(String(value)).replaceAll('|', '\\|')).join('; ')
        : escapeMdxText(String(item.characteristics || '')).replaceAll('|', '\\|')
      return `| ${name} | ${characteristics} |`
    })
    parts.push(['| Paradigm | Characteristics |', '| --- | --- |', ...rows].join('\n'))
  }

  return joinSource(parts)
}

function renderResearchLesson(lesson) {
  const blocks = []
  const handledFields = new Set()

  const objectiveText = renderLearningObjectives(lesson?.learning_objectives)
  if (objectiveText) blocks.push(joinSource(['## Learning Objectives', objectiveText]))

  if (lesson?.prerequisites?.length > 0) {
    blocks.push(joinSource(['## Prerequisites', renderList(lesson.prerequisites)]))
  }

  // ── Overview: content + why_it_matters callout + real_world_problem callout ──
  if (lesson?.overview) {
    handledFields.add('overview')
    const ov = lesson.overview
    const ovParts = []
    const ovContent = typeof ov === 'string' ? ov : (ov.content || ov.description || '')
    if (ovContent) ovParts.push(renderParagraph(ovContent))
    if (typeof ov === 'object') {
      if (ov.why_it_matters) ovParts.push(renderCallout('Why It Matters', escapeMdxText(String(ov.why_it_matters)), 'tip'))
      if (ov.real_world_problem) ovParts.push(renderCallout('Real-World Problem', escapeMdxText(String(ov.real_world_problem)), 'note'))
    }
    if (ovParts.length > 0) blocks.push(joinSource(['## Overview', joinSource(ovParts)]))
  }

  // ── Motivation: overview + core_problem/proposed_solution as callouts ──
  if (lesson?.motivation) {
    handledFields.add('motivation')
    const mot = lesson.motivation
    const motParts = []
    const motContent = typeof mot === 'string' ? mot : (mot.overview || mot.content || mot.description || '')
    if (motContent) motParts.push(renderParagraph(motContent))
    if (typeof mot === 'object') {
      if (mot.core_problem?.description) {
        motParts.push(renderCallout(mot.core_problem.title || 'Core Problem', escapeMdxText(mot.core_problem.description), 'warning'))
      }
      if (mot.proposed_solution?.description) {
        motParts.push(renderCallout(mot.proposed_solution.title || 'Proposed Solution', escapeMdxText(mot.proposed_solution.description), 'tip'))
      }
    }
    if (motParts.length > 0) blocks.push(joinSource(['## Motivation', joinSource(motParts)]))
  }

  // ── Anyons: overview + particle_statistics with equations + sub-types ──
  if (lesson?.anyons) {
    handledFields.add('anyons')
    const anyons = lesson.anyons
    const anyonParts = []
    if (anyons.overview) anyonParts.push(renderParagraph(anyons.overview))
    if (anyons.importance && typeof anyons.importance === 'string') {
      anyonParts.push(renderCallout('Importance', escapeMdxText(anyons.importance), 'tip'))
    }
    if (Array.isArray(anyons.particle_statistics)) {
      anyons.particle_statistics.forEach(stat => {
        const statParts = [`### ${escapeMdxText(stat.title || '')}`]
        if (stat.description) statParts.push(renderParagraph(stat.description))
        if (stat.equation?.latex) statParts.push(renderFormula(stat.equation.latex, stat.equation.meaning))
        anyonParts.push(joinSource(statParts))
      })
    }
    ;['abelian_anyons', 'non_abelian_anyons'].forEach(key => {
      const at = anyons[key]
      if (!at) return
      const atParts = [`### ${escapeMdxText(at.title || formatLabel(key))}`]
      if (at.description) atParts.push(renderParagraph(at.description))
      if (typeof at.importance === 'string') {
        atParts.push(renderCallout('Why It Matters', escapeMdxText(at.importance), 'tip'))
      } else if (Array.isArray(at.importance) && at.importance.length > 0) {
        atParts.push(joinSource(['**Key properties:**', renderList(at.importance)]))
      }
      if (Array.isArray(at.limitations) && at.limitations.length > 0) {
        atParts.push(joinSource(['**Limitations:**', renderList(at.limitations)]))
      }
      anyonParts.push(joinSource(atParts))
    })
    if (anyonParts.length > 0) blocks.push(joinSource(['## Anyons and Exchange Statistics', joinSource(anyonParts)]))
  }

  // ── Braiding computation: overview + numbered workflow steps ──
  if (lesson?.braiding_computation) {
    handledFields.add('braiding_computation')
    const br = lesson.braiding_computation
    const brParts = []
    if (br.overview) brParts.push(renderParagraph(br.overview))
    const steps = br.workflow?.steps || []
    if (steps.length > 0) {
      const stepLines = steps.map(s =>
        `- **Step ${s.step_number}: ${escapeMdxText(s.title || '')}** — ${escapeMdxText(s.description || '')}`
      )
      brParts.push(joinSource(['### Computation Workflow', stepLines.join('\n')]))
    }
    if (brParts.length > 0) blocks.push(joinSource(['## Braiding-Based Quantum Computation', joinSource(brParts)]))
  }

  // ── Comparison with gate model: overview + 3-column table ──
  if (lesson?.comparison_with_gate_model) {
    handledFields.add('comparison_with_gate_model')
    const comp = lesson.comparison_with_gate_model
    const compParts = []
    if (comp.overview) compParts.push(renderParagraph(comp.overview))
    if (Array.isArray(comp.comparison_table) && comp.comparison_table.length > 0) {
      const headers = ['Feature', 'Gate Model', 'Topological Model']
      const sepRow = `| ${headers.map(() => '---').join(' | ')} |`
      const rows = comp.comparison_table.map(row => {
        const feat = escapeMdxText(String(row.feature || '')).replaceAll('|', '\\|')
        const gate = escapeMdxText(String(row.gate_model || '')).replaceAll('|', '\\|')
        const topo = escapeMdxText(String(row.topological_model || '')).replaceAll('|', '\\|')
        return `| ${feat} | ${gate} | ${topo} |`
      })
      compParts.push([`| ${headers.join(' | ')} |`, sepRow, ...rows].join('\n'))
    }
    if (compParts.length > 0) blocks.push(joinSource(['## Comparison with Gate-Based Quantum Computing', joinSource(compParts)]))
  }


  // ── Generic fields ────────────────────────────────────────────────────────
  const fields = [
    ['theory', 'Theory and Intuition'],
    ['feynman_explanation', "Explain Like I'm Curious"],
    ['historical_context', 'Historical Context'],
    ['core_principles', 'Core Principles'],
    ['components', 'Core Components'],
    ['network_components', 'Network Components'],
    ['core_concepts', 'Core Concepts'],
    ['quantum_teleportation', 'Quantum Teleportation'],
    ['quantum_key_distribution', 'Quantum Key Distribution'],
    ['network_types', 'Network Types'],
    ['hardware_platforms', 'Hardware Platforms'],
    ['quantum_noise_and_errors', 'Quantum Noise and Errors'],
    ['quantum_error_correction', 'Quantum Error Correction'],
    ['logical_qubits', 'Logical Qubits'],
    ['fault_tolerant_operations', 'Fault-Tolerant Operations'],
    ['surface_codes', 'Surface Codes'],
    ['fault_tolerance_threshold', 'Fault Tolerance Threshold'],
    ['threshold_theorem', 'Threshold Theorem'],
    ['threshold_theorem_and_scaling', 'Threshold Theorem and Scaling'],
    ['resource_estimation', 'Resource Estimation'],
    ['hardware_requirements', 'Hardware Requirements'],
    ['comparison_with_nisq', 'FTQC vs NISQ Computing'],
    ['topological_phases_of_matter', 'Topological Phases of Matter'],
    ['majorana_zero_modes', 'Majorana Zero Modes'],
    ['major_concepts', 'Major Concepts'],
    ['electronic_structure_problem', 'Electronic Structure Problem'],
    ['molecular_representation', 'Molecular Representation'],
    ['mathematical_foundation', 'Mathematical Foundation'],
    ['optimization_methods', 'Optimization Methods'],
    ['classical_quantum_chemistry_methods', 'Classical Quantum Chemistry Methods'],
    ['born_oppenheimer_approximation', 'Born-Oppenheimer Approximation'],
    ['basis_sets', 'Basis Sets'],
    ['second_quantization', 'Second Quantization'],
    ['fermionic_operators', 'Fermionic Operators'],
    ['molecular_encoding', 'Fermion-to-Qubit Mapping'],
    ['benchmark_molecules', 'Benchmark Molecules'],
    ['quantum_algorithms', 'Quantum Algorithms'],
    ['popular_algorithms', 'Popular Algorithms'],
    ['ansatz_design', 'Ansatz Design'],
    ['hardware_constraints', 'Hardware Constraints'],
    ['hardware_considerations', 'Hardware Considerations'],
    ['comparison_with_classical_networks', 'Classical vs Quantum Networks'],
    ['nisq_vs_fault_tolerant_chemistry', 'NISQ vs Fault-Tolerant Chemistry'],
    ['measurement_challenges', 'Measurement Challenges'],
    ['optimization_challenges', 'Optimization Challenges'],
    ['error_mitigation', 'Error Mitigation'],
    ['applications', 'Applications'],
    ['industry_ecosystem', 'Industry Ecosystem'],
    ['industry_relevance', 'Industry Relevance'],
    ['advantages', 'Advantages'],
    ['limitations', 'Limitations'],
    ['challenges', 'Challenges'],
    ['research_frontiers', 'Research Frontiers'],
    ['research_directions', 'Research Directions'],
    ['quantum_advantage_debate', 'Quantum Advantage Debate'],
    ['data_encoding', 'Data Encoding'],
    ['quantum_feature_spaces', 'Quantum Feature Spaces'],
    ['quantum_models', 'Quantum Models'],
    ['training_process', 'Training Process'],
    ['common_misconceptions', 'Common Misconceptions'],
  ]

  const renderResearchField = (field) => {
    if (field === 'components') return renderComponentsSection(lesson[field])
    if (field === 'historical_context') return renderHistoricalContext(lesson[field])
    if (field === 'optimization_methods') return renderOptimizationMethods(lesson[field])
    if (field === 'comparison_with_nisq') return renderParadigmComparison(lesson[field])
    return renderGenericSection(lesson[field], 3, field)
  }

  fields.forEach(([field, title]) => {
    if (handledFields.has(field)) return
    if (!lesson?.[field]) return
    handledFields.add(field)
    const rendered = renderResearchField(field)
    if (rendered) blocks.push(joinSource([`## ${title}`, rendered]))
  })

  // ── Catch-all: render any remaining content-bearing section so nothing is dropped ──
  Object.keys(lesson || {}).forEach(field => {
    if (handledFields.has(field) || SUPPRESSED_RESEARCH_KEYS.has(field)) return
    const value = lesson[field]
    if (value === null || value === undefined || value === '') return
    const rendered = renderGenericSection(value, 3, field)
    if (!rendered) return
    handledFields.add(field)
    const sectionTitle = value && typeof value === 'object' && !Array.isArray(value) && value.title
      ? String(value.title)
      : formatLabel(field)
    blocks.push(joinSource([`## ${escapeMdxText(sectionTitle)}`, rendered]))
  })

  // ── Summary: content + key_takeaways bullet list ──────────────────────────
  if (lesson?.summary) {
    const sum = lesson.summary
    if (typeof sum === 'string') {
      const sumText = renderParagraph(sum)
      if (sumText) blocks.push(renderCallout('Lesson Summary', sumText, 'note'))
    } else if (typeof sum === 'object') {
      const sumContent = sum.content || sum.overview || ''
      const sumParts = []
      if (sumContent) sumParts.push(renderParagraph(sumContent))
      if (Array.isArray(sum.key_takeaways) && sum.key_takeaways.length > 0) {
        sumParts.push(joinSource(['**Key Takeaways**', renderList(sum.key_takeaways)]))
      }
      if (sumParts.length > 0) blocks.push(renderCallout('Lesson Summary', joinSource(sumParts), 'note'))
    }
  }

  return joinSource(blocks)
}

// ── Flat "concept" beginner lessons ────────────────────────────────────────
// Some beginner lessons store content at the top level (no `theory` wrapper),
// closer to the research shape: key_concepts, mathematical_foundation with
// equations + basis_states, bloch_sphere, examples with state vectors, guided
// experiments and common_mistakes. These render fully here with KaTeX math.

function isFlatConceptLesson(lesson) {
  if (!lesson || lesson.theory) return false
  return Boolean(
    lesson.key_concepts ||
    lesson.guided_experiments ||
    lesson.bloch_sphere ||
    (Array.isArray(lesson.examples) && lesson.examples.some(ex => ex && (ex.state_vector || ex.probabilities))),
  )
}

function renderKeyConceptsTable(concepts) {
  if (!Array.isArray(concepts) || concepts.length === 0) return ''
  const rows = concepts
    .map(item => {
      if (!item || typeof item !== 'object') return ''
      const term = escapeMdxText(item.term || item.title || item.name || '').replaceAll('|', '\\|')
      const definition = escapeMdxText(item.definition || item.description || '').replaceAll('|', '\\|')
      if (!term) return ''
      return `| ${term} | ${definition} |`
    })
    .filter(Boolean)
  if (rows.length === 0) return ''
  return ['| Concept | Definition |', '| --- | --- |', ...rows].join('\n')
}

function vectorToMatrixLiteral(vector) {
  if (!Array.isArray(vector) || vector.length === 0) return ''
  // Accept either a column [[1],[0]] or a flat [1,0]; normalize to column rows.
  const rows = vector.map(entry => (Array.isArray(entry) ? entry.join(', ') : String(entry)))
  return `[[${rows.join('],[')}]]`
}

function renderCorePrinciple(principle) {
  if (!principle || typeof principle !== 'object') return ''
  const blocks = [`### ${escapeMdxText(principle.title || 'Principle')}`]
  if (principle.comparison) {
    const table = renderComparison(principle.comparison)
    if (table) blocks.push(table)
  }
  if (principle.description) blocks.push(renderParagraph(principle.description))
  return blocks.filter(Boolean).join('\n\n')
}

function renderMathematicalFoundation(math) {
  if (!math || typeof math !== 'object') return ''

  const blocks = []

  if (math.overview) {
    blocks.push(renderParagraph(math.overview))
  }

  if (Array.isArray(math.basis_states) && math.basis_states.length > 0) {
    const stateBlocks = math.basis_states
      .map(bs => {
        if (!bs || !bs.state) return ''

        const matrix = vectorToMatrixLiteral(bs.vector)
        if (!matrix) return ''

        return renderFormula(`${bs.state} = ${matrix}`, bs.state)
      })
      .filter(Boolean)

    if (stateBlocks.length > 0) {
      blocks.push(
        joinSource([
          '**Basis states as column vectors**',
          stateBlocks.join('\n\n'),
        ])
      )
    }
  }

  if (Array.isArray(math.equations) && math.equations.length > 0) {
    const eqBlocks = math.equations
      .map(eq => {
        if (!eq) return ''

        const formula = eq.latex
          ? renderFormula(eq.latex, eq.title || eq.id)
          : ''

        const description = eq.description
          ? renderParagraph(eq.description)
          : ''

        const variables = eq.variables
          ? joinSource(['**Variables**', renderVariableDefinitions(eq.variables)])
          : ''

        return joinSource([formula, description, variables])
      })
      .filter(Boolean)

    if (eqBlocks.length > 0) {
      blocks.push(eqBlocks.join('\n\n'))
    }
  }

  if (Array.isArray(math.concepts) && math.concepts.length > 0) {
    blocks.push(renderList(math.concepts))
  }

  return blocks.filter(Boolean).join('\n\n')
}

function renderBlochSphereSection(bloch) {
  if (!bloch || typeof bloch !== 'object') return ''
  const blocks = []
  if (bloch.description) blocks.push(renderParagraph(bloch.description))
  if (bloch.equation) blocks.push(renderFormula(bloch.equation, 'General Bloch-sphere state'))

  if (Array.isArray(bloch.parameters) && bloch.parameters.length > 0) {
    const paramLines = bloch.parameters
      .map(p => (p && p.name ? `- ${renderInlineMath(p.name)}: ${escapeMdxText(p.description || '')}` : ''))
      .filter(Boolean)
    if (paramLines.length > 0) blocks.push(joinSource(['**Parameters**', paramLines.join('\n')]))
  }

  if (Array.isArray(bloch.important_points) && bloch.important_points.length > 0) {
    const rows = bloch.important_points
      .map(pt => {
        if (!pt || !pt.state) return ''
        const state = escapeMdxText(pt.state).replaceAll('|', '\\|')
        const location = escapeMdxText(pt.location || '').replaceAll('|', '\\|')
        return `| ${state} | ${location} |`
      })
      .filter(Boolean)
    if (rows.length > 0) blocks.push(['| State | Location on sphere |', '| --- | --- |', ...rows].join('\n'))
  }

  return blocks.filter(Boolean).join('\n\n')
}

function renderProbabilityPair(probabilities) {
  if (!probabilities || typeof probabilities !== 'object') return ''
  const parts = Object.entries(probabilities).map(([state, prob]) => {
    const pct = typeof prob === 'number' ? `${(prob * 100).toFixed(0)}%` : String(prob)
    return `P(|${state}⟩) = ${pct}`
  })
  return parts.length > 0 ? `**Measurement probabilities:** ${escapeMdxText(parts.join(', '))}` : ''
}

function renderFlatExamples(examples) {
  if (!Array.isArray(examples) || examples.length === 0) return ''
  return examples
    .map(ex => {
      if (!ex) return ''
      const blocks = [`### ${escapeMdxText(ex.title || 'Example')}`]
      if (ex.description) blocks.push(renderParagraph(ex.description))
      if (ex.state_vector) {
        const matrix = vectorToMatrixLiteral(ex.state_vector)
        if (matrix) blocks.push(renderFormula(matrix, 'State vector'))
      }
      const probs = renderProbabilityPair(ex.probabilities)
      if (probs) blocks.push(probs)
      if (ex.note) blocks.push(renderCallout('Note', escapeMdxText(ex.note), 'tip'))
      return blocks.filter(Boolean).join('\n\n')
    })
    .filter(Boolean)
    .join('\n\n')
}

function renderGuidedExperiments(experiments) {
  if (!Array.isArray(experiments) || experiments.length === 0) return ''
  return experiments
    .map(exp => {
      if (!exp) return ''
      const blocks = [`### ${escapeMdxText(exp.title || 'Experiment')}`]
      if (exp.goal) blocks.push(`**Goal:** ${escapeMdxText(exp.goal)}`)
      if (Array.isArray(exp.steps) && exp.steps.length > 0) {
        blocks.push(joinSource(['**Steps**', renderList(exp.steps)]))
      }
      if (exp.expected_result && typeof exp.expected_result === 'object') {
        const parts = Object.entries(exp.expected_result)
          .map(([k, v]) => `${k} = ${typeof v === 'number' ? v : escapeMdxText(String(v))}`)
        if (parts.length > 0) blocks.push(`**Expected result:** ${escapeMdxText(parts.join(', '))}`)
      }
      if (exp.success_condition) blocks.push(`**Success condition:** ${escapeMdxText(exp.success_condition)}`)
      return blocks.filter(Boolean).join('\n\n')
    })
    .filter(Boolean)
    .join('\n\n')
}

function renderMistakesTable(mistakes) {
  if (!Array.isArray(mistakes) || mistakes.length === 0) return ''
  const rows = mistakes
    .map(m => {
      if (!m || typeof m !== 'object') return ''
      const mistake = escapeMdxText(m.mistake || m.myth || '').replaceAll('|', '\\|')
      const correction = escapeMdxText(m.correction || m.reality || '').replaceAll('|', '\\|')
      if (!mistake) return ''
      return `| ${mistake} | ${correction} |`
    })
    .filter(Boolean)
  if (rows.length === 0) return ''
  return ['| Common misconception | What is actually true |', '| --- | --- |', ...rows].join('\n')
}

function renderFlatConceptLesson(lesson) {
  const blocks = []

  const objectives = renderLearningObjectives(lesson.learning_objectives)
  if (objectives) blocks.push(joinSource(['## Learning Objectives', objectives]))

  if (lesson.prerequisites?.length > 0) {
    blocks.push(joinSource(['## Prerequisites', renderList(lesson.prerequisites)]))
  }

  if (lesson.overview) {
    const ov = typeof lesson.overview === 'string' ? lesson.overview : (lesson.overview.content || lesson.overview.description)
    const text = renderParagraph(ov)
    if (text) blocks.push(joinSource(['## Overview', text]))
  }

  const conceptsTable = renderKeyConceptsTable(lesson.key_concepts)
  if (conceptsTable) blocks.push(joinSource(['## Key Concepts', conceptsTable]))

  if (Array.isArray(lesson.core_principles) && lesson.core_principles.length > 0) {
    const principleBlocks = lesson.core_principles.map(renderCorePrinciple).filter(Boolean).join('\n\n')
    if (principleBlocks) blocks.push(joinSource(['## Core Principles', principleBlocks]))
  }

  const mathBlock = renderMathematicalFoundation(lesson.mathematical_foundation)
  if (mathBlock) blocks.push(joinSource(['## Mathematical Foundation', mathBlock]))

  const blochBlock = renderBlochSphereSection(lesson.bloch_sphere)
  if (blochBlock) blocks.push(joinSource(['## Bloch Sphere Picture', blochBlock]))

  const examplesBlock = renderFlatExamples(lesson.examples)
  if (examplesBlock) blocks.push(joinSource(['## Worked Examples', examplesBlock]))

  const experimentsBlock = renderGuidedExperiments(lesson.guided_experiments)
  if (experimentsBlock) blocks.push(joinSource(['## Guided Experiments', experimentsBlock]))

  const mistakesTable = renderMistakesTable(lesson.common_mistakes)
  if (mistakesTable) blocks.push(joinSource(['## Common Mistakes', mistakesTable]))

  if (lesson.summary) {
    const sum = lesson.summary
    if (typeof sum === 'string') {
      const text = renderParagraph(sum)
      if (text) blocks.push(renderCallout('Lesson Summary', text, 'note'))
    } else if (Array.isArray(sum.content)) {
      const list = renderList(sum.content)
      if (list) blocks.push(renderCallout('Lesson Summary', list, 'note'))
    } else if (sum.content) {
      const text = renderParagraph(sum.content)
      if (text) blocks.push(renderCallout('Lesson Summary', text, 'note'))
    }
  }

  return joinSource(blocks)
}

export function buildLessonTheorySource(lesson) {
  const directSource = resolveDirectSource(lesson)
  if (directSource) return directSource

  if (lesson?.level === 'research') {
    const researchSource = renderResearchLesson(lesson)
    if (researchSource) return researchSource
  }

  if (isFlatConceptLesson(lesson)) {
    const flatSource = renderFlatConceptLesson(lesson)
    if (flatSource) return flatSource
  }

  const theory = lesson?.theory
  if (!theory) {
    const researchBlocks = []

    if (lesson?.prerequisites?.length > 0) {
      researchBlocks.push(joinSource(['## Prerequisites', renderList(lesson.prerequisites)]))
    }

    if (lesson?.learning_objectives?.length > 0) {
      researchBlocks.push(joinSource(['## Learning Objectives', renderList(lesson.learning_objectives)]))
    }

    if (lesson?.overview) {
      const overviewText = typeof lesson.overview === 'string'
        ? renderParagraph(lesson.overview)
        : renderParagraph(lesson.overview.content || lesson.overview.overview)
      if (overviewText) researchBlocks.push(joinSource(['## Overview', overviewText]))
    }

    if (lesson?.historical_context) {
      const historyText = typeof lesson.historical_context === 'string'
        ? renderParagraph(lesson.historical_context)
        : renderParagraph(lesson.historical_context.overview)
      if (historyText) researchBlocks.push(joinSource(['## Historical Context', historyText]))
    }

    if (lesson?.motivation) {
      researchBlocks.push(joinSource(['## Motivation', renderGenericSection(lesson.motivation)]))
    }

    if (lesson?.core_principles?.length > 0) {
      researchBlocks.push(joinSource(['## Core Principles', renderList(lesson.core_principles)]))
    }

    ;['topological_phases_of_matter', 'anyons', 'majorana_zero_modes'].forEach(field => {
      if (!lesson?.[field]) return
      const sectionTitle = lesson[field]?.title || formatLabel(field)
      researchBlocks.push(joinSource([`## ${sectionTitle}`, renderGenericSection(lesson[field])]))
    })

    if (lesson?.mathematical_foundation) {
      const math = lesson.mathematical_foundation
      const mathBlocks = []
      if (math.overview) mathBlocks.push(renderParagraph(math.overview))
      if (math.equations) {
        const renderedEquations = math.equations
          .map(eq => {
            const equationText = eq.latex ? renderFormula(eq.latex, eq.title || eq.id) : ''
            const descriptionText = eq.description ? renderParagraph(eq.description) : ''
            const variablesText = eq.variables
              ? joinSource(['**Variables**', renderVariableDefinitions(eq.variables)])
              : ''
            return joinSource([equationText, descriptionText, variablesText])
          })
          .filter(Boolean)
          .join('\n\n')
        if (renderedEquations) mathBlocks.push(renderedEquations)
      }
      if (math.concepts) mathBlocks.push(renderList(math.concepts))
      if (mathBlocks.length > 0) researchBlocks.push(joinSource(['## Mathematical Foundation', joinSource(mathBlocks)]))
    }

    if (lesson?.popular_algorithms?.length > 0) {
      researchBlocks.push(joinSource(['## Popular Algorithms', renderGenericSection(lesson.popular_algorithms)]))
    }

    if (lesson?.hardware_considerations) {
      researchBlocks.push(joinSource(['## Hardware Considerations', renderGenericSection(lesson.hardware_considerations)]))
    }

    if (lesson?.optimization_challenges?.length > 0) {
      researchBlocks.push(joinSource(['## Optimization Challenges', renderList(lesson.optimization_challenges)]))
    }

    if (lesson?.advantages?.length > 0) {
      researchBlocks.push(joinSource(['## Advantages', renderList(lesson.advantages)]))
    }

    if (lesson?.challenges?.length > 0) {
      researchBlocks.push(joinSource(['## Challenges', renderList(lesson.challenges)]))
    }

    if (lesson?.applications) {
      researchBlocks.push(joinSource(['## Applications', renderGenericSection(lesson.applications)]))
    }

    if (lesson?.industry_relevance) {
      const industryText = renderIndustryBlock(lesson.industry_relevance)
      if (industryText) researchBlocks.push(joinSource(['## Industry Relevance', industryText]))
    }

    if (lesson?.industry_ecosystem) {
      const industryText = renderIndustryBlock(lesson.industry_ecosystem)
      if (industryText) researchBlocks.push(joinSource(['## Industry Ecosystem', industryText]))
    }

    if (lesson?.research_directions?.length > 0) {
      researchBlocks.push(joinSource(['## Research Directions', renderList(lesson.research_directions)]))
    }

    if (lesson?.common_misconceptions?.length > 0) {
      researchBlocks.push(joinSource(['## Common Misconceptions', renderGenericSection(lesson.common_misconceptions)]))
    }

    if (lesson?.summary) {
      const summaryText = typeof lesson.summary === 'string'
        ? renderParagraph(lesson.summary)
        : renderParagraph(lesson.summary.content || lesson.summary.overview)
      if (summaryText) researchBlocks.push(renderCallout('Lesson Summary', summaryText, 'note'))
    }

    return joinSource(researchBlocks)
  }

  const blocks = []

  if (theory.introduction) {
    blocks.push(renderParagraph(theory.introduction))
  }

  // Only the research builder had a prerequisites branch, so an intermediate
  // lesson that listed what it assumes never showed the list.
  if (Array.isArray(lesson?.prerequisites) && lesson.prerequisites.length > 0) {
    blocks.push(joinSource(['## Prerequisites', renderList(lesson.prerequisites)]))
  }

  if (theory.start_from_zero) {
    blocks.push(joinSource(['## Start From Zero', renderParagraph(theory.start_from_zero)]))
  }

  if (theory.why_it_matters) {
    blocks.push(joinSource(['## Why It Matters', renderParagraph(theory.why_it_matters)]))
  }

  if (theory.core_idea) {
    blocks.push(joinSource(['## Core Idea', renderParagraph(theory.core_idea)]))
  }

  if (theory.classical_vs_quantum) {
    blocks.push(joinSource(['## Classical vs Quantum', renderComparison(theory.classical_vs_quantum)]))
  }

  if (theory.key_points?.length > 0) {
    blocks.push(joinSource(['## Key Ideas', renderList(theory.key_points)]))
  }

  if (theory.step_by_step_understanding?.length > 0) {
    blocks.push(joinSource(['## Step by Step', renderList(theory.step_by_step_understanding)]))
  }

  if (theory.math) {
    blocks.push(joinSource(['## Core Math', renderMath(theory.math)]))
  }

  // `theory.core_problem` states what the algorithm is *for*. VQE's — "find the
  // ground state energy (minimum eigenvalue) of a Hamiltonian H" — had no
  // branch anywhere, so the lesson never said what it was solving.
  if (theory.core_problem) {
    blocks.push(
      joinSource([
        '## The Problem',
        typeof theory.core_problem === 'string'
          ? renderParagraph(theory.core_problem)
          : joinSource([
            renderParagraph(theory.core_problem.description),
            theory.core_problem.importance
              ? renderCallout('Why It Matters', renderParagraph(theory.core_problem.importance), 'tip')
              : '',
          ]),
      ]),
    )
  }

  if (theory.measurement) {
    const measurement = theory.measurement
    blocks.push(
      joinSource([
        '## Measurement',
        typeof measurement === 'string' ? renderParagraph(measurement) : '',
        renderParagraph(measurement.description),
        renderList(measurement.details),
        renderCallout('Important Note', renderParagraph(measurement.important_note), 'warning'),
      ]),
    )
  }

  if (theory.intuition) {
    blocks.push(
      joinSource([
        '## Intuition',
        typeof theory.intuition === 'string'
          ? renderParagraph(theory.intuition)
          : renderNamedParagraphs(theory.intuition),
      ]),
    )
  }

  if (theory.bloch_sphere) {
    const blochSphere = theory.bloch_sphere
    blocks.push(
      joinSource([
        '## Bloch Sphere Picture',
        typeof blochSphere === 'string' ? renderParagraph(blochSphere) : '',
        renderParagraph(blochSphere.description),
        renderList(blochSphere.details),
        renderCallout('Advanced Note', renderParagraph(blochSphere.advanced_note), 'tip'),
      ]),
    )
  }

  if (theory.bloch_sphere_connection) {
    const connection = theory.bloch_sphere_connection
    blocks.push(
      joinSource([
        '## Bloch Sphere Connection',
        renderParagraph(connection.description),
        connection.examples?.length > 0 ? joinSource(['**Examples**', renderList(connection.examples)]) : '',
        renderCallout('Why This Matters', renderParagraph(connection.importance), 'tip'),
      ]),
    )
  }

  if (theory.gates?.length > 0) {
    blocks.push(
      joinSource([
        '## Gate Guide',
        theory.gates.map(gate => renderGate(gate)).filter(Boolean).join('\n\n'),
      ]),
    )
  }

  if (theory.sections?.length > 0) {
    blocks.push(
      joinSource([
        '## Deep Dive',
        theory.sections.map(section => renderTheorySection(section)).filter(Boolean).join('\n\n'),
      ]),
    )
  }

  if (lesson?.comparisons?.length > 0) {
    blocks.push(joinSource(['## Quick Comparison', renderLessonComparisons(lesson.comparisons)]))
  }

  if (lesson?.examples?.length > 0) {
    blocks.push(
      joinSource([
        '## Worked Examples',
        lesson.examples.map(example => renderExample(example)).filter(Boolean).join('\n\n'),
      ]),
    )
  }

  if (lesson?.common_mistakes?.length > 0) {
    // Entries may be {mistake, correction} pairs (rendered as a two-column table)
    // or bare strings from older lessons, which fall back to a plain list.
    const mistakes = renderMistakesTable(lesson.common_mistakes) || renderList(lesson.common_mistakes)
    if (mistakes) blocks.push(joinSource(['## Common Mistakes', mistakes]))
  }

  if (theory.real_world_note) {
    blocks.push(renderCallout('Real-World Note', renderParagraph(theory.real_world_note), 'tip'))
  }

  // --- INTERMEDIATE-SPECIFIC FIELDS ---

  if (lesson?.algorithm_structure) {
    blocks.push(joinSource(['## Algorithm Structure', renderAlgorithmStructure(lesson.algorithm_structure)]))
  }

  // `circuit_structure` and a top-level `step_by_step` describe how a circuit
  // is *built* — for the QFT lesson that is the whole subject, and both keys
  // used to fall through every branch and never reach the page.
  if (lesson?.circuit_structure) {
    blocks.push(joinSource(['## Circuit Structure', renderCircuitStructure(lesson.circuit_structure)]))
  }

  if (Array.isArray(lesson?.step_by_step) && lesson.step_by_step.length > 0) {
    blocks.push(joinSource(['## Building the Circuit', renderStepList(lesson.step_by_step)]))
  }

  if (lesson?.circuit_examples?.length > 0) {
    blocks.push(joinSource(['## Circuit Examples', renderCircuitExamples(lesson.circuit_examples)]))
  }

  if (theory?.types_of_noise) {
    blocks.push(joinSource(['## Types of Noise', renderTypesOfNoise(theory.types_of_noise)]))
  }

  const mathRepresentation = (theory?.mathematical_representation && typeof theory.mathematical_representation === 'object' && !Array.isArray(theory.mathematical_representation))
    ? theory.mathematical_representation
    : (lesson?.mathematical_representation && typeof lesson.mathematical_representation === 'object' && !Array.isArray(lesson.mathematical_representation))
      ? lesson.mathematical_representation
      : null
  if (mathRepresentation) {
    blocks.push(joinSource(['## Mathematical Representation', renderMath(mathRepresentation)]))
  }

  if (lesson?.mathematical_foundation && typeof lesson.mathematical_foundation === 'object' && !Array.isArray(lesson.mathematical_foundation)) {
    const mathFoundation = renderMathematicalFoundation(lesson.mathematical_foundation)
    if (mathFoundation) blocks.push(joinSource(['## Mathematical Foundation', mathFoundation]))
  }

  if (lesson?.basic_codes) {
    blocks.push(joinSource(['## Quantum Error Correction Codes', renderBasicCodes(lesson.basic_codes)]))
  }

  if (lesson?.syndrome_measurement) {
    const sm = lesson.syndrome_measurement
    const smText = typeof sm === 'string' ? sm : `${sm.description || ''}${sm.benefit ? `\n\n**Benefit:** ${sm.benefit}` : ''}`
    blocks.push(joinSource(['## Syndrome Measurement', smText]))
  }

  if (lesson?.logical_vs_physical) {
    blocks.push(joinSource(['## Logical vs Physical Qubits', renderNamedParagraphs(lesson.logical_vs_physical)]))
  }

  if (lesson?.visualization) {
    const viz = lesson.visualization
    if (typeof viz === 'object') {
      const vizText = Object.entries(viz).map(([key, val]) => {
        const v = typeof val === 'object' ? val.description || '' : String(val)
        return v ? `**${formatLabel(key)}:** ${escapeMdxText(v)}` : ''
      }).filter(Boolean).join('\n\n')
      if (vizText) blocks.push(joinSource(['## Visualization Notes', vizText]))
    }
  }

  // The speedup is the reason the algorithm exists, so a lesson that states its
  // classical and quantum cost should print them side by side rather than drop
  // them for want of a branch.
  if (lesson?.complexity && typeof lesson.complexity === 'object' && !Array.isArray(lesson.complexity)) {
    const rows = Object.entries(lesson.complexity)
      .filter(([, value]) => value !== null && value !== undefined && value !== '')
      .map(([key, value]) => `| ${escapeMdxText(formatLabel(key))} | ${renderProseWithMath(String(value))} |`)
    if (rows.length > 0) {
      blocks.push(joinSource(['## Complexity', ['| Approach | Cost |', '| --- | --- |', ...rows].join('\n')]))
    }
  }

  // `precision` (how resolution scales with register size) and the
  // `connection_to_*` cross-references are short but load-bearing: they are the
  // "why this many qubits" and "how this lesson attaches to the next one"
  // paragraphs, and every one of them used to fall through unrendered.
  if (lesson?.precision) {
    blocks.push(joinSource(['## Precision', renderNamedParagraphs(lesson.precision)]))
  }

  for (const [key, heading] of [
    ['connection_to_qft', 'Connection to the QFT'],
    ['connection_to_noise', 'Connection to Noise'],
  ]) {
    const value = lesson?.[key]
    if (!value) continue
    const text = typeof value === 'string' ? renderParagraph(value) : renderNamedParagraphs(value)
    if (text) blocks.push(joinSource([`## ${heading}`, text]))
  }

  if (lesson?.importance) {
    const text = Array.isArray(lesson.importance)
      ? renderList(lesson.importance)
      : typeof lesson.importance === 'string'
        ? renderParagraph(lesson.importance)
        : renderNamedParagraphs(lesson.importance)
    if (text) blocks.push(joinSource(['## Why It Matters', text]))
  }

  if (lesson?.applications) {
    blocks.push(joinSource(['## Applications', renderGenericSection(lesson.applications)]))
  }

  if (lesson?.advantages?.length > 0) {
    blocks.push(joinSource(['## Advantages', renderList(lesson.advantages)]))
  }

  if (lesson?.limitations?.length > 0) {
    blocks.push(joinSource(['## Limitations', renderList(lesson.limitations)]))
  }

  if (lesson?.related_algorithms?.length > 0) {
    blocks.push(joinSource(['## Related Algorithms', renderList(lesson.related_algorithms)]))
  }

  if (lesson?.summary) {
    if (typeof lesson.summary === 'string') {
      blocks.push(renderCallout('Lesson Summary', renderParagraph(lesson.summary), 'note'))
    } else if (typeof lesson.summary === 'object' && lesson.summary.content) {
      blocks.push(renderCallout('Lesson Summary', renderParagraph(lesson.summary.content), 'note'))
    }
  }

  // --- RESEARCH-SPECIFIC FIELDS ---
  const researchFields = [
    'data_encoding',
    'quantum_feature_spaces',
    'quantum_models',
    'mathematical_foundation',
    'training_process',
    'optimization_methods',
    'hardware_constraints',
    'quantum_advantage_debate',
    'industry_relevance',
    'research_directions',
    'common_misconceptions'
  ]

  // Some theory sub-fields
  const theoryFields = [
    'historical_context',
    'motivation',
    'classical_vs_quantum_ml',
    'core_quantum_principles'
  ]

  theoryFields.forEach(field => {
    if (theory && theory[field]) {
      blocks.push(joinSource([`## ${formatLabel(field)}`, renderGenericSection(theory[field])]))
    }
  })

  researchFields.forEach(field => {
    if (lesson && lesson[field]) {
      blocks.push(joinSource([`## ${formatLabel(field)}`, renderGenericSection(lesson[field])]))
    }
  })

  if (lesson?.simulation?.try_this) {
    blocks.push(
      joinSource([
        '## Try This Next',
        Array.isArray(lesson.simulation.try_this)
          ? renderList(lesson.simulation.try_this)
          : renderParagraph(lesson.simulation.try_this),
      ]),
    )
  }

  return joinSource(blocks)
}
