import { defineStore } from "pinia"
import { getHttpClient } from "../api"
import { Log, LogsResponse } from "../types/logs"

export const useLogsStore = defineStore("logs", {
  state: () => ({
    _logs        : [] as Log[],
    _loadingLogs : false,
    _totalLogs   : 0,
    _currentPage : 1,
    _itemsPerPage: 25
  }),

  getters: {
    logs         : (state) => state._logs,
    isLoadingLogs: (state) => state._loadingLogs,
    totalLogs    : (state) => state._totalLogs,
    currentPage  : (state) => state._currentPage,
    itemsPerPage : (state) => state._itemsPerPage,

    logsForTable: (state) => {
      return state._logs.map(log => ({
        ...log,
        at      : new Date(log.at).toLocaleString(),
        total   : log.total !== undefined ? `$${log.total.toLocaleString()}` : "N/A",
        priority: log.priority || "N/A"
      }))
    }
  },

  actions: {
    async loadAllLogs(kind?: string) {
      try {
        this._loadingLogs = true
        this._logs        = []
        this._totalLogs   = 0

        const httpClient = getHttpClient({ baseURL: import.meta.env.VITE_API_BASE }, true)
        const batchSize  = 100
        let skip         = 0
        let hasMore      = true

        while (hasMore) {
          const params = new URLSearchParams()
          params.append("limit", String(batchSize))
          params.append("skip", String(skip))
          if (kind) {
            params.append("kind", kind)
          }

          const response = await httpClient.get<LogsResponse>(`/api/logs?${params.toString()}`)

          this._logs.push(...response.data.logs)
          this._totalLogs = response.data.total

          if (this._logs.length >= response.data.total || response.data.logs.length === 0) {
            hasMore = false
          } else {
            skip += batchSize
          }
        }
      } catch (error) {
        console.error("Failed to load all logs:", error)
        this._logs      = []
        this._totalLogs = 0
      } finally {
        this._loadingLogs = false
      }
    },

    setItemsPerPage(items: number) {
      this._itemsPerPage = items
      this._currentPage  = 1
    },

    reset() {
      this._logs         = []
      this._loadingLogs  = false
      this._totalLogs    = 0
      this._currentPage  = 1
      this._itemsPerPage = 25
    }
  }
})

