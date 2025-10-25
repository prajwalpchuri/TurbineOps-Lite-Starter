import { describe, it, expect } from '@jest/globals'

function applySeverityRule(category: string, severity: number, notes: string | null): number {
  const hasCrack = (notes || '').toLowerCase().includes('crack')
  if (category === 'BLADE_DAMAGE' && hasCrack) {
    return Math.max(4, severity)
  }
  return severity
}

function calculatePriority(maxSeverity: number): 'LOW' | 'MEDIUM' | 'HIGH' {
  if (maxSeverity >= 5) return 'HIGH'
  if (maxSeverity >= 3) return 'MEDIUM'
  return 'LOW'
}

function calculateTotalCost(findings: Array<{ estimatedCost: number }>): number {
  return findings.reduce((sum, f) => sum + f.estimatedCost, 0)
}

describe('Business Rules', () => {
  describe('Severity Rule: BLADE_DAMAGE + crack', () => {
    it('should set minimum severity to 4 when BLADE_DAMAGE contains "crack"', () => {
      const result = applySeverityRule('BLADE_DAMAGE', 2, 'Found a crack in blade')
      expect(result).toBe(4)
    })

    it('should set minimum severity to 4 when BLADE_DAMAGE contains "Crack" (case insensitive)', () => {
      const result = applySeverityRule('BLADE_DAMAGE', 3, 'Major Crack detected')
      expect(result).toBe(4)
    })

    it('should keep higher severity when BLADE_DAMAGE with crack has severity >= 4', () => {
      const result = applySeverityRule('BLADE_DAMAGE', 7, 'Large crack observed')
      expect(result).toBe(7)
    })

    it('should not change severity when BLADE_DAMAGE without crack', () => {
      const result = applySeverityRule('BLADE_DAMAGE', 2, 'Minor surface damage')
      expect(result).toBe(2)
    })

    it('should not change severity for other categories even with crack in notes', () => {
      const result = applySeverityRule('LIGHTNING', 2, 'crack in lightning protection')
      expect(result).toBe(2)
    })

    it('should handle null notes', () => {
      const result = applySeverityRule('BLADE_DAMAGE', 3, null)
      expect(result).toBe(3)
    })

    it('should handle empty notes', () => {
      const result = applySeverityRule('BLADE_DAMAGE', 2, '')
      expect(result).toBe(2)
    })
  })

  describe('Priority Calculation', () => {
    it('should return HIGH for severity >= 5', () => {
      expect(calculatePriority(5)).toBe('HIGH')
      expect(calculatePriority(6)).toBe('HIGH')
      expect(calculatePriority(10)).toBe('HIGH')
    })

    it('should return MEDIUM for severity 3-4', () => {
      expect(calculatePriority(3)).toBe('MEDIUM')
      expect(calculatePriority(4)).toBe('MEDIUM')
    })

    it('should return LOW for severity < 3', () => {
      expect(calculatePriority(0)).toBe('LOW')
      expect(calculatePriority(1)).toBe('LOW')
      expect(calculatePriority(2)).toBe('LOW')
    })
  })

  describe('Total Cost Calculation', () => {
    it('should sum all finding costs', () => {
      const findings = [
        { estimatedCost: 1000 },
        { estimatedCost: 2500 },
        { estimatedCost: 500 }
      ]
      expect(calculateTotalCost(findings)).toBe(4000)
    })

    it('should return 0 for empty findings', () => {
      expect(calculateTotalCost([])).toBe(0)
    })

    it('should handle decimal costs', () => {
      const findings = [
        { estimatedCost: 1000.50 },
        { estimatedCost: 2500.75 }
      ]
      expect(calculateTotalCost(findings)).toBe(3501.25)
    })
  })

  describe('Repair Plan Generation', () => {
    it('should generate correct plan for mixed severity findings', () => {
      const findings = [
        { category: 'BLADE_DAMAGE', severity: 2, notes: 'Small crack', estimatedCost: 1000 },
        { category: 'EROSION', severity: 3, notes: 'Leading edge erosion', estimatedCost: 2000 },
        { category: 'LIGHTNING', severity: 6, notes: 'Lightning strike damage', estimatedCost: 5000 }
      ]

      const adjusted = findings.map(f => ({
        ...f,
        severity: applySeverityRule(f.category, f.severity, f.notes)
      }))

      expect(adjusted[0].severity).toBe(4)
      expect(adjusted[1].severity).toBe(3)
      expect(adjusted[2].severity).toBe(6)

      const total = calculateTotalCost(adjusted)
      const maxSeverity = Math.max(...adjusted.map(f => f.severity))
      const priority = calculatePriority(maxSeverity)

      expect(total).toBe(8000)
      expect(maxSeverity).toBe(6)
      expect(priority).toBe('HIGH')
    })

    it('should handle all low severity findings', () => {
      const findings = [
        { category: 'EROSION', severity: 1, notes: 'Minor wear', estimatedCost: 500 },
        { category: 'UNKNOWN', severity: 2, notes: 'Needs inspection', estimatedCost: 300 }
      ]

      const adjusted = findings.map(f => ({
        ...f,
        severity: applySeverityRule(f.category, f.severity, f.notes)
      }))

      const total = calculateTotalCost(adjusted)
      const maxSeverity = Math.max(...adjusted.map(f => f.severity))
      const priority = calculatePriority(maxSeverity)

      expect(total).toBe(800)
      expect(maxSeverity).toBe(2)
      expect(priority).toBe('LOW')
    })

    it('should handle no findings', () => {
      const findings: Array<{ category: string, severity: number, notes: string, estimatedCost: number }> = []

      const total = calculateTotalCost(findings)
      const maxSeverity = Math.max(0, ...findings.map(f => f.severity))
      const priority = calculatePriority(maxSeverity)

      expect(total).toBe(0)
      expect(maxSeverity).toBe(0)
      expect(priority).toBe('LOW')
    })
  })
})







