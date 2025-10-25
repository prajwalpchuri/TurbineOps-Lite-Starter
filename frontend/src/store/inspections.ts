import { defineStore } from "pinia"
import { getHttpClient } from "../api"
import { Inspection, InspectionFilters } from "../types/inspections"

export const useInspectionsStore = defineStore("inspections", {
  state: () => ({
    _inspections       : [] as Inspection[],
    _loadingInspections: false,
    _creatingInspection: false,
    _updatingInspection: false,
    _deletingInspection: false
  }),

  getters: {
    inspections         : (state) => state._inspections,
    isLoadingInspections: (state) => state._loadingInspections,
    isCreatingInspection: (state) => state._creatingInspection,
    isUpdatingInspection: (state) => state._updatingInspection,
    isDeletingInspection: (state) => state._deletingInspection,

    inspectionsMap: (state) => {
      return state._inspections.reduce((map, inspection) => {
        map[inspection.id] = inspection
        return map
      }, {} as Record<string, Inspection>)
    },

    inspectionsForTable: (state) => {
      return state._inspections.map(inspection => ({
        ...inspection,
        date         : new Date(inspection.date).toLocaleDateString(),
        turbineName  : inspection.turbine?.name || "Unknown",
        inspectorName: inspection.inspectorName || "N/A",
        findingsCount: inspection.findings?.length || 0,
        hasPlan      : !!inspection.repairPlan
      }))
    },

    inspectionsByTurbine: (state) => {
      return (turbineId: string) => {
        return state._inspections.filter(i => i.turbineId === turbineId)
      }
    }
  },

  actions: {
    async loadInspections(filters?: InspectionFilters) {
      try {
        this._loadingInspections = true
        const httpClient         = getHttpClient({ baseURL: import.meta.env.VITE_API_BASE }, true)
        
        const params = new URLSearchParams()
        if (filters?.turbineId) params.append("turbineId", filters.turbineId)
        if (filters?.dataSource) params.append("dataSource", filters.dataSource)
        if (filters?.startDate) params.append("startDate", filters.startDate)
        if (filters?.endDate) params.append("endDate", filters.endDate)
        
        const url         = `/api/inspections${params.toString() ? `?${params.toString()}` : ""}`
        const response    = await httpClient.get(url)
        this._inspections = response.data
      } finally {
        this._loadingInspections = false
      }
    },

    async getInspection(id: string) {
      const httpClient = getHttpClient({ baseURL: import.meta.env.VITE_API_BASE }, true)
      const response   = await httpClient.get(`/api/inspections/${id}`)
      return response.data
    },

    async createInspection(input: Partial<Inspection>) {
      try {
        this._creatingInspection = true
        const httpClient         = getHttpClient({ baseURL: import.meta.env.VITE_API_BASE }, true)
        const response           = await httpClient.post("/api/inspections", input)
        this._inspections.push(response.data)
        return response.data
      } finally {
        this._creatingInspection = false
      }
    },

    async updateInspection(input: Partial<Inspection>) {
      try {
        this._updatingInspection    = true
        const { id, ...updateData } = input
        const httpClient            = getHttpClient({ baseURL: import.meta.env.VITE_API_BASE }, true)
        const response              = await httpClient.put(`/api/inspections/${id as string}`, updateData)
        if (response.status === 200) {
          const index = this._inspections.findIndex(i => i.id === id)
          if (index !== -1) {
            this._inspections[index] = { ...response.data, id }
          }
        }
        return response.data
      } finally {
        this._updatingInspection = false
      }
    },

    async deleteInspection(id: string) {
      try {
        this._deletingInspection = true
        const httpClient         = getHttpClient({ baseURL: import.meta.env.VITE_API_BASE }, true)
        await httpClient.delete(`/api/inspections/${id}`)
        this._inspections = this._inspections.filter(i => i.id !== id)
      } finally {
        this._deletingInspection = false
      }
    },

    reset() {
      this._inspections        = []
      this._loadingInspections = false
      this._creatingInspection = false
      this._updatingInspection = false
      this._deletingInspection = false
    }
  }
})




