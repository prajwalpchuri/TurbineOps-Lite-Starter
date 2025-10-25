export interface Turbine {
  id: string
  name: string
  manufacturer?: string
  mwRating?: number
  lat?: number
  lng?: number
  createdAt: Date
  updatedAt: Date
}