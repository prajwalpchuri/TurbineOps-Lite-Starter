import { mapActions, mapState } from "pinia"
import { useFindingsStore } from "../../store/findings"
import { useInspectionsStore } from "../../store/inspections"
import { useAuthStore } from "../../store/auth"
import { defineComponent } from "vue"
import { Finding } from "src/types/findings"
import { FINDING_CATEGORY_OPTIONS, SEVERITY_OPTIONS } from "../../constants"

export default defineComponent({
  data() {
    return {
      headers: [
        { title: "ID", key: "id" },
        { title: "Category", key: "category" },
        { title: "Severity", key: "severity" },
        { title: "Cost", key: "estimatedCost" },
        { title: "Inspection", key: "inspection.id" },
        { title: "Notes", key: "notes" }
      ],
      finding        : {} as Finding,
      deleteDialog   : false,
      createMode     : true,
      categoryOptions: FINDING_CATEGORY_OPTIONS,
      severityOptions: SEVERITY_OPTIONS
    }
  },
  computed: {
    ...mapState(useFindingsStore, [
      "findings",
      "findingsForTable",
      "isUpdatingFinding",
      "isDeletingFinding",
      "isCreatingFinding"
    ]),
    ...mapState(useInspectionsStore, ["inspections"]),
    inspectionOptions() {
      return this.inspections.map(i => ({ 
        title: `${i.id} - ${i.turbine?.name || "Unknown"} (${new Date(i.date).toLocaleDateString()})`, 
        value: i.id 
      }))
    },
    ...mapState(useAuthStore, [
      "loggedInUserRole"
    ]),
    canCreateOrUpdateFinding() {
      return this.loggedInUserRole === "ADMIN" || this.loggedInUserRole === "ENGINEER"
    }
  },
  methods: {
    ...mapActions(useFindingsStore, [
      "createFinding",
      "deleteFinding",
      "updateFinding",
      "loadFindings"
    ]),
    ...mapActions(useInspectionsStore, ["loadInspections"]),
    handleCreateFinding() {
      this.finding.estimatedCost = Number(this.finding.estimatedCost)
      this.finding.severity      = Number(this.finding.severity)
      this.createFinding(this.finding)
      this.finding = {} as Finding
    },
    handleClearForm() {
      this.createMode = true
      this.finding    = {} as Finding
    },
    handleDeleteFinding() {
      this.deleteFinding(this.finding.id as string)
      this.finding      = {} as Finding
      this.createMode   = true
      this.deleteDialog = false
    },
    handleClickRow(item: any) {
      const selectedFinding = this.findings.find(finding => finding.id === item.id)
      this.createMode       = false
      this.finding          = selectedFinding ? { ...selectedFinding } : {} as Finding
    },
    handleUpdateFinding() {
      this.finding.estimatedCost = Number(this.finding.estimatedCost)
      this.finding.severity      = Number(this.finding.severity)
      this.updateFinding(this.finding)
    }
  }
})
