import { defineStore } from "pinia"
import { getHttpClient } from "../api"
import { Turbine } from "../types/turbines"

export const useTurbinesStore = defineStore("turbines", {
  state: () => ({
    _turbines       : [] as Turbine[],
    _loadingTurbines: false,
    _creatingTurbine: false,
    _updatingTurbine: false,
    _deletingTurbine: false
  }),

  getters: {
    turbines         : (state) => state._turbines,
    isLoadingTurbines: (state) => state._loadingTurbines,
    isCreatingTurbine: (state) => state._creatingTurbine,
    isUpdatingTurbine: (state) => state._updatingTurbine,
    isDeletingTurbine: (state) => state._deletingTurbine
  },

  actions: {
    async loadTurbines() {
      try {
        this._loadingTurbines = true
        const httpClient      = getHttpClient({ baseURL: import.meta.env.VITE_API_BASE }, true)
        const response        = await httpClient.get("/api/turbines")
        this._turbines        = response.data
      } finally {
        this._loadingTurbines = false
      }
    },

    async getTurbine(id: string) {
      const httpClient = getHttpClient({ baseURL: import.meta.env.VITE_API_BASE }, true)
      const response   = await httpClient.get(`/api/turbines/${id}`)
      return response.data
    },

    async createTurbine(input: Partial<Turbine>) {
      try {
        this._creatingTurbine = true
        const httpClient      = getHttpClient({ baseURL: import.meta.env.VITE_API_BASE }, true)
        const response        = await httpClient.post("/api/turbines", input)
        this._turbines.push(response.data)
        return response.data
      } finally {
        this._creatingTurbine = false
      }
    },

    async updateTurbine(input: Partial<Turbine>) {
      try {
        this._updatingTurbine       = true
        const { id, ...updateData } = input
        const httpClient            = getHttpClient({ baseURL: import.meta.env.VITE_API_BASE }, true)
        const response              = await httpClient.put(`/api/turbines/${id as string}`, updateData)
        if (response.status === 200) {
          const index = this._turbines.findIndex(turbine => turbine.id === id)
          if (index !== -1) {
            this._turbines[index] = { ...response.data, id }
          }
        }
      } finally {
        this._updatingTurbine = false
      }
    },

    async deleteTurbine(id: string) {
      try {
        this._deletingTurbine = true
        const httpClient      = getHttpClient({ baseURL: import.meta.env.VITE_API_BASE }, true)
        await httpClient.delete(`/api/turbines/${id}`)
        this._turbines = this._turbines.filter(t => t.id !== id)
      } finally {
        this._deletingTurbine = false
      }
    },

    reset() {
      this._turbines        = []
      this._loadingTurbines = false
      this._creatingTurbine = false
      this._updatingTurbine = false
      this._deletingTurbine = false
    }
  }
})




