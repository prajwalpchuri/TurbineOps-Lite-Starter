export type DataSource = "DRONE" | "MANUAL"

export interface Inspection {
  id: string
  date: Date
  inspectorName?: string
  dataSource: DataSource
  rawPackageUrl?: string
  turbineId: string
  turbine?: {
    id: string
    name: string
  }
  findings?: any[]
  repairPlan?: any
  createdAt: Date
}

export interface CreateInspectionInput {
  turbineId: string
  date: string
  inspectorName?: string
  dataSource: DataSource
  rawPackageUrl?: string
}

export interface UpdateInspectionInput {
  date?: string
  inspectorName?: string
  dataSource?: DataSource
  rawPackageUrl?: string
}

export interface InspectionFilters {
  turbineId?: string
  dataSource?: DataSource
  startDate?: string
  endDate?: string
}