import { mapActions, mapState } from "pinia"
import { useRepairPlansStore } from "../../store/repairPlans"
import { useInspectionsStore } from "../../store/inspections"
import { defineComponent } from "vue"
import { RepairPlan } from "src/types/repairPlan"
import { REPAIR_PRIORITY_OPTIONS } from "../../constants"
import { useAuthStore } from "../../store/auth"

export default defineComponent({
  data() {
    return {
      headers: [
        { title: "ID", key: "id" },
        { title: "Priority", key: "priority" },
        { title: "Total Cost", key: "totalEstimatedCost" },
        { title: "Inspection", key: "inspection.id" },
        { title: "Turbine", key: "inspection.turbine.name" },
        { title: "Created At", key: "createdAt" }
      ],
      repairPlan     : {} as RepairPlan,
      deleteDialog   : false,
      detailDialog   : false,
      createMode     : true,
      priorityOptions: REPAIR_PRIORITY_OPTIONS
    }
  },
  computed: {
    ...mapState(useRepairPlansStore, [
      "repairPlans",
      "repairPlansForTable",
      "isCreatingRepairPlan",
      "isDeletingRepairPlan"
    ]),
    ...mapState(useAuthStore, [
      "loggedInUserRole"
    ]),
    ...mapState(useInspectionsStore, [
      "inspections"
    ]),
    canCreateRepairPlan() {
      return this.loggedInUserRole === "ADMIN" || this.loggedInUserRole === "ENGINEER"
    },
    canDeleteRepairPlan() {
      return this.loggedInUserRole === "ADMIN"
    },
    inspectionOptions() {
      const planInspectionIds = new Set(this.repairPlans.map(p => p.inspectionId))
      return this.inspections
        .filter(inspection => !planInspectionIds.has(inspection.id))
        .map(inspection => ({
          title: `${inspection.id} - ${inspection.turbine?.name || "Unknown"} (${new Date(inspection.date).toLocaleDateString()})`, 
          value: inspection.id
        }))
    },
    repairPlansWithDetailsForTable() {
      return this.repairPlansForTable.map(plan => {
        const inspection = this.inspections.find(inspection => inspection.id === plan.inspectionId)
        return {
          ...plan,
          inspection: inspection ? {
            id     : inspection.id,
            turbine: inspection.turbine
          } : null
        }
      })
    }
  },
  methods: {
    ...mapActions(useRepairPlansStore, [
      "generateRepairPlan",
      "deleteRepairPlan",
      "loadRepairPlans",
      "subscribeToRepairPlanUpdates",
      "unsubscribeFromRepairPlanUpdates"
    ]),
    ...mapActions(useInspectionsStore, ["loadInspections"]),
    async handleCreateRepairPlan() {
      try {
        await this.generateRepairPlan(this.repairPlan.inspectionId)
        this.repairPlan = {} as RepairPlan
      } catch (error) {
        console.error("Failed to create repair plan:", error)
      }
    },
    handleClearForm() {
      this.createMode   = true
      this.repairPlan   = {} as RepairPlan
      this.detailDialog = false
    },
    async handleDeleteRepairPlan() {
      try {
        await this.deleteRepairPlan(this.repairPlan.id as string)
        this.repairPlan   = {} as RepairPlan
        this.detailDialog = false
        this.deleteDialog = false
      } catch (error) {
        console.error("Failed to delete repair plan:", error)
      }
    },
    handleClickRow(item: any) {
      const selectedPlan = this.repairPlans.find(plan => plan.id === item.id)
      this.createMode    = false
      this.repairPlan    = selectedPlan ? { ...selectedPlan } : {} as RepairPlan
      this.detailDialog  = true
    },
    formatDate(timestamp: string | number) {
      const date = new Date(Number(timestamp))
      return date.toLocaleString()
    },
    formatCost(cost: number) {
      return cost.toLocaleString()
    },
    formatSnapshotJson(snapshotJson: any) {
      if (!snapshotJson) {
        return ""
      }
      try {
        const parsed = typeof snapshotJson === "string" ? JSON.parse(snapshotJson) : snapshotJson
        return JSON.stringify(parsed, null, 2)
      } catch (error) {
        console.error("Failed to format snapshot JSON:", error)
        return String(snapshotJson)
      }
    }
  },
  mounted() {
    this.subscribeToRepairPlanUpdates()
  },
  beforeUnmount() {
    this.unsubscribeFromRepairPlanUpdates()
  }
})
