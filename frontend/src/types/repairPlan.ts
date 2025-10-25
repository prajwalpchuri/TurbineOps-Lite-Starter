
export type Priority = "LOW" | "MEDIUM" | "HIGH"

export interface RepairPlan {
  id: string
  priority: Priority
  totalEstimatedCost: number
  snapshotJson: string
  inspectionId: string
  inspection?: {
    id: string
    date: Date
    turbine: {
      id: string
      name: string
    }
  }
  createdAt: Date
}
