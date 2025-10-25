import { mapActions, mapState } from "pinia"
import { useInspectionsStore } from "../../store/inspections"
import { useTurbinesStore } from "../../store/turbines"
import { useAuthStore } from "../../store/auth"
import { defineComponent } from "vue"
import { Inspection } from "src/types/inspections"
import { DATA_SOURCE_OPTIONS } from "../../constants"

export default defineComponent({
  data() {
    return {
      headers: [
        { title: "ID", key: "id" },
        { title: "Date", key: "date" },
        { title: "Turbine", key: "turbine.name" },
        { title: "Inspector", key: "inspectorName" },
        { title: "Data Source", key: "dataSource" },
        { title: "Package URL", key: "rawPackageUrl" }
      ],
      inspection       : {} as Inspection,
      deleteDialog     : false,
      createMode       : true,
      dataSourceOptions: DATA_SOURCE_OPTIONS
    }
  },
  computed: {
    ...mapState(useAuthStore, [
      "loggedInUserRole"
    ]),
    ...mapState(useInspectionsStore, [
      "inspections",
      "inspectionsForTable",
      "isUpdatingInspection",
      "isDeletingInspection",
      "isCreatingInspection"
    ]),
    ...mapState(useTurbinesStore, ["turbines"]),
    turbineOptions() {
      return this.turbines.map(t => ({ title: t.name, value: t.id }))
    },
    canCreateOrUpdateInspection() {
      return this.loggedInUserRole === "ADMIN" || this.loggedInUserRole === "ENGINEER"
    },
    canDeleteInspection() {
      return this.loggedInUserRole === "ADMIN"
    }
  },
  methods: {
    ...mapActions(useInspectionsStore, [
      "createInspection",
      "deleteInspection",
      "updateInspection",
      "loadInspections"
    ]),
    ...mapActions(useTurbinesStore, ["loadTurbines"]),
    handleCreateInspection() {
      this.createInspection(this.inspection)
      this.inspection = {} as Inspection
    },
    handleClearForm() {
      this.createMode = true
      this.inspection = {} as Inspection
    },
    handleDeleteInspection() {
      this.deleteInspection(this.inspection.id as string)
      this.inspection   = {} as Inspection
      this.createMode   = true
      this.deleteDialog = false
    },
    handleClickRow(item: any) {
      const selectedInspection = this.inspections.find(inspection => inspection.id === item.id)
      this.createMode          = false
      if (selectedInspection) {
        const inspectionCopy = { ...selectedInspection }
        if (inspectionCopy.date) {
          const dateObj       = new Date(inspectionCopy.date)
          inspectionCopy.date = dateObj.toISOString().split("T")[0] as unknown as Date
        }
        this.inspection = inspectionCopy
      } else {
        this.inspection = {} as Inspection
      }
    },
    handleUpdateInspection() {
      this.updateInspection(this.inspection)
    }
  }
})
