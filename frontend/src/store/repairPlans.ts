import { defineStore } from "pinia"
import { getHttpClient } from "../api"
import { RepairPlan } from "../types/repairPlan"

export const useRepairPlansStore = defineStore("repairPlans", {
  state: () => ({
    _repairPlans                 : [] as RepairPlan[],
    _generatingPlan              : false,
    _loadingPlans                : false,
    _deletingPlan                : false,
    _eventSource                 : null as EventSource | null,
    _recentlyGeneratedInspections: new Set<string>()
  }),

  getters: {
    repairPlans         : (state) => state._repairPlans,
    isGeneratingPlan    : (state) => state._generatingPlan,
    isCreatingRepairPlan: (state) => state._generatingPlan,
    isDeletingRepairPlan: (state) => state._deletingPlan,
    isLoadingRepairPlans: (state) => state._loadingPlans,

    repairPlansForTable: (state) => {
      return state._repairPlans.map(plan => ({
        ...plan,
        totalEstimatedCost: `$${plan.totalEstimatedCost.toLocaleString()}`,
        createdAt         : new Date(Number(plan.createdAt)).toLocaleString(),
        priorityColor     : plan.priority === "HIGH" ? "error"
                     : plan.priority === "MEDIUM" ? "warning"
                     : "success"
      }))
    }
  },

  actions: {
    async loadRepairPlans() {
      try {
        this._loadingPlans = true
        const httpClient   = getHttpClient({ baseURL: import.meta.env.VITE_API_BASE }, true)

        const query = `
          query {
            repairPlans {
              id
              priority
              totalEstimatedCost
              inspectionId
              snapshotJson
              createdAt
            }
          }
        `

        const response    = await httpClient.post("/graphql", { query })
        this._repairPlans = response.data.data.repairPlans
      } finally {
        this._loadingPlans = false
      }
    },

    async generateRepairPlan(inspectionId: string) {
      try {
        this._generatingPlan = true

        this._recentlyGeneratedInspections.add(inspectionId)
        setTimeout(() => {
          this._recentlyGeneratedInspections.delete(inspectionId)
        }, 5000)

        const httpClient = getHttpClient({ baseURL: import.meta.env.VITE_API_BASE }, true)

        const query = `
          mutation {
            generateRepairPlan(inspectionId: "${inspectionId}") {
              id
              priority
              totalEstimatedCost
              inspectionId
              snapshotJson
              createdAt
            }
          }
        `

        const response = await httpClient.post("/graphql", { query })
        const plan     = response.data.data.generateRepairPlan

        if (!plan) {
          throw new Error("No plan returned from server")
        }

        const index = this._repairPlans.findIndex(p => p.inspectionId === inspectionId)
        if (index !== -1) {
          this._repairPlans[index] = plan
        } else {
          this._repairPlans.push(plan)
        }
        return plan
      } catch (error) {
        console.error("❌ Failed to generate repair plan:", error)
        this._recentlyGeneratedInspections.delete(inspectionId)
        throw error
      } finally {
        this._generatingPlan = false
      }
    },

    async deleteRepairPlan(id: string) {
      try {
        this._deletingPlan = true
        const httpClient   = getHttpClient({ baseURL: import.meta.env.VITE_API_BASE }, true)

        const query = `
          mutation {
            deleteRepairPlan(id: "${id}")
          }
        `

        const response = await httpClient.post("/graphql", { query })

        if (response.data.data.deleteRepairPlan) {
          const index = this._repairPlans.findIndex(p => p.id === id)
          if (index !== -1) {
            this._repairPlans.splice(index, 1)
          }
        }

        return response.data.data.deleteRepairPlan
      } catch (error) {
        console.error("❌ Failed to delete repair plan:", error)
        throw error
      } finally {
        this._deletingPlan = false
      }
    },

    subscribeToRepairPlanUpdates() {
      this.subscribeToRepairPlanEvents(async (data) => {
        if (this._recentlyGeneratedInspections.has(data.inspectionId)) {
          return
        }
        try {
          const httpClient = getHttpClient({ baseURL: import.meta.env.VITE_API_BASE }, true)

          const query = `
            query {
              repairPlan(inspectionId: "${data.inspectionId}") {
                id
                priority
                totalEstimatedCost
                inspectionId
                snapshotJson
                createdAt
              }
            }
          `

          const response = await httpClient.post("/graphql", { query })
          const plan     = response.data.data.repairPlan

          if (plan) {
            const index = this._repairPlans.findIndex(p => p.inspectionId === data.inspectionId)
            if (index !== -1) {
              this._repairPlans[index] = plan
            } else {
              this._repairPlans.push(plan)
            }
          }
        } catch (error) {
          console.error("Failed to fetch repair plan after SSE notification:", error)
        }
      })
    },

    unsubscribeFromRepairPlanUpdates() {
      this.unsubscribeFromRepairPlanEvents()
    },

    subscribeToRepairPlanEvents(onPlanGenerated: (_data: any) => void) {
      if (this._eventSource) {
        this._eventSource.close()
      }

      const apiBase     = import.meta.env.VITE_API_BASE || "http://localhost:4000"
      this._eventSource = new EventSource(`${apiBase}/api/events`)

      this._eventSource.addEventListener("plan", (event) => {
        const data = JSON.parse(event.data)
        onPlanGenerated(data)
      })

      this._eventSource.addEventListener("ping", () => {
        console.log("📡 SSE connection alive")
      })

      this._eventSource.onerror = (error) => {
        console.error("❌ SSE connection error:", error)
      }
    },

    unsubscribeFromRepairPlanEvents() {
      if (this._eventSource) {
        this._eventSource.close()
        this._eventSource = null
      }
    },

    reset() {
      this._repairPlans    = []
      this._generatingPlan = false
      this._recentlyGeneratedInspections.clear()
      this.unsubscribeFromRepairPlanEvents()
    }
  }
})




