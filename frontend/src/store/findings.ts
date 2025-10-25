import { defineStore } from "pinia"
import { getHttpClient } from "../api"
import {
  Finding,
  FindingFilters,
  FindingCategory
} from "../types/findings"

export const useFindingsStore = defineStore("findings", {
  state: () => ({
    _findings       : [] as Finding[],
    _loadingFindings: false,
    _creatingFinding: false,
    _updatingFinding: false,
    _deletingFinding: false
  }),

  getters: {
    findings         : (state) => state._findings,
    isLoadingFindings: (state) => state._loadingFindings,
    isCreatingFinding: (state) => state._creatingFinding,
    isUpdatingFinding: (state) => state._updatingFinding,
    isDeletingFinding: (state) => state._deletingFinding,

    findingsMap: (state) => {
      return state._findings.reduce((map, finding) => {
        map[finding.id] = finding
        return map
      }, {} as Record<string, Finding>)
    },

    findingsForTable: (state) => {
      return state._findings.map(finding => ({
        ...finding,
        estimatedCost : `$${finding.estimatedCost.toLocaleString()}`,
        notes         : finding.notes || "N/A",
        turbineName   : finding.inspection?.turbine.name || "Unknown",
        inspectionDate: finding.inspection?.date
          ? new Date(finding.inspection.date).toLocaleDateString()
          : "N/A"
      }))
    },

    findingsByInspection: (state) => {
      return (inspectionId: string) => {
        return state._findings.filter(f => f.inspectionId === inspectionId)
      }
    },

    findingsByCategory: (state) => {
      return (category: FindingCategory) => {
        return state._findings.filter(f => f.category === category)
      }
    },

    highSeverityFindings: (state) => {
      return state._findings.filter(f => f.severity >= 5)
    },

    totalEstimatedCost: (state) => {
      return state._findings.reduce((sum, f) => sum + f.estimatedCost, 0)
    }
  },

  actions: {
    async loadFindings(filters?: FindingFilters) {
      try {
        this._loadingFindings = true
        const httpClient      = getHttpClient({ baseURL: import.meta.env.VITE_API_BASE }, true)
        
        const params = new URLSearchParams()
        if (filters?.inspectionId) params.append("inspectionId", filters.inspectionId)
        if (filters?.category) params.append("category", filters.category)
        if (filters?.search) params.append("search", filters.search)
        
        const url      = `/api/findings${params.toString() ? `?${params.toString()}` : ""}`
        const response = await httpClient.get(url)
        this._findings = response.data
      } finally {
        this._loadingFindings = false
      }
    },

    async getFinding(id: string) {
      const httpClient = getHttpClient({ baseURL: import.meta.env.VITE_API_BASE }, true)
      const response   = await httpClient.get(`/api/findings/${id}`)
      return response.data
    },

    async createFinding(input: Partial<Finding>) {
      try {
        this._creatingFinding = true
        const httpClient      = getHttpClient({ baseURL: import.meta.env.VITE_API_BASE }, true)
        const response        = await httpClient.post("/api/findings", input)
        this._findings.push(response.data)
        return response.data
      } finally {
        this._creatingFinding = false
      }
    },

    async updateFinding(input: Partial<Finding>) {
      try {
        this._updatingFinding       = true
        const { id, ...updateData } = input
        const httpClient            = getHttpClient({ baseURL: import.meta.env.VITE_API_BASE }, true)
        const response              = await httpClient.put(`/api/findings/${id as string}`, updateData)
        if (response.status === 200) {
          const index = this._findings.findIndex(f => f.id === id)
          if (index !== -1) {
            this._findings[index] = { ...response.data, id }
          }
        }
        return response.data
      } finally {
        this._updatingFinding = false
      }
    },

    async deleteFinding(id: string) {
      try {
        this._deletingFinding = true
        const httpClient      = getHttpClient({ baseURL: import.meta.env.VITE_API_BASE }, true)
        await httpClient.delete(`/api/findings/${id}`)
        this._findings = this._findings.filter(f => f.id !== id)
      } finally {
        this._deletingFinding = false
      }
    },

    async searchFindings(searchTerm: string) {
      return this.loadFindings({ search: searchTerm })
    },

    reset() {
      this._findings        = []
      this._loadingFindings = false
      this._creatingFinding = false
      this._updatingFinding = false
      this._deletingFinding = false
    }
  }
})




