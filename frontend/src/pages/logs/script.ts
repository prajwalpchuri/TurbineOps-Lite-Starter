import { mapActions, mapState } from "pinia"
import { useLogsStore } from "../../store/logs"
import { defineComponent } from "vue"

export default defineComponent({
  data() {
    return {
      headers: [
        { title: "Kind", key: "kind" },
        { title: "Inspection ID", key: "inspectionId" },
        { title: "Timestamp", key: "at" },
        { title: "Total Cost", key: "total" },
        { title: "Priority", key: "priority" }
      ],
      selectedLog : null as any,
      detailDialog: false,
      kindFilter  : null as string | null
    }
  },
  computed: {
    ...mapState(useLogsStore, [
      "logs",
      "logsForTable",
      "isLoadingLogs",
      "itemsPerPage"
    ]),
    kindOptions() {
      const uniqueKinds = [...new Set(this.logs.map(log => log.kind))]
      return [
        { title: "All", value: null },
        ...uniqueKinds.map(kind => ({
          title: kind,
          value: kind
        }))
      ]
    }
  },
  methods: {
    ...mapActions(useLogsStore, [
      "loadAllLogs"
    ]),
    handleClickRow(item: any) {
      const selectedLog = this.logs.find(log => log._id === item._id)
      this.selectedLog  = selectedLog ? { ...selectedLog } : null
      this.detailDialog = true
    },
    handleCloseDetail() {
      this.detailDialog = false
      this.selectedLog  = null
    },
    async handleFilterChange() {
      await this.loadAllLogs(this.kindFilter || undefined)
    },
    formatJson(object: any) {
      if (!object) {
        return ""
      }
      try {
        return JSON.stringify(object, null, 2)
      } catch {
        return String(object)
      }
    }
  }
})

