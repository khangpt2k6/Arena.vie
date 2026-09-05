export type Severity = 'high' | 'medium' | 'low'

export interface AnalysisIssue {
  severity: Severity
  rule: string
  title: string
  detail: string
  line: number
}

export interface AnalysisClass {
  name: string
  line: number
  bases: string[]
  lines: number
  methods: string[]
  publicMethods: string[]
  attributes: string[]
  privateAttributes: string[]
  hasDocstring: boolean
}

export interface AnalysisMetrics {
  classes: number
  methods: number
  moduleFunctions: number
  effectiveLines: number
  maxInheritanceDepth: number
  averageMethodsPerClass: number
}

export type AnalysisResult =
  | {
      ok: true
      score: number
      metrics: AnalysisMetrics
      classes: AnalysisClass[]
      issues: AnalysisIssue[]
    }
  | { ok: false; error: string }

export const SEVERITY_LABEL: Record<Severity, string> = {
  high: 'High',
  medium: 'Medium',
  low: 'Low',
}

export const SEVERITY_CLASS: Record<Severity, string> = {
  high: 'bg-hard/10 text-hard',
  medium: 'bg-medium/15 text-medium',
  low: 'bg-surface-alt text-muted',
}

export function scoreLabel(score: number): string {
  if (score >= 85) return 'Tight design'
  if (score >= 65) return 'Solid, room to tighten'
  if (score >= 40) return 'Split some responsibilities'
  return 'Worth redesigning'
}
