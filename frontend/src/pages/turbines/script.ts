import { mapActions, mapState } from "pinia"
import { useTurbinesStore } from "../../store/turbines"
import { defineComponent } from "vue"
import { Turbine } from "src/types/turbines"
import { useAuthStore } from "../../store/auth"

export default defineComponent({
  data() {
    return {
      headers: [
        { title: "ID", key: "id" },
        { title: "Name", key: "name" },
        { title: "Manufacturer", key: "manufacturer" },
        { title: "MW Rating", key: "mwRating" },
        { title: "Latitude", key: "lat" },
        { title: "Longitude", key: "lng" }
      ],
      turbine     : {} as Turbine,
      deleteDialog: false,
      createMode  : true
    }
  },
  computed: {
    ...mapState(useAuthStore, [
      "loggedInUserRole"
    ]),
    ...mapState(useTurbinesStore, [
      "turbines",
      "isUpdatingTurbine",
      "isDeletingTurbine",
      "isCreatingTurbine"
    ]),
    canCreateOrUpdateTurbine() {
      return this.loggedInUserRole === "ADMIN" || this.loggedInUserRole === "ENGINEER"
    },
    canDeleteTurbine() {
      return this.loggedInUserRole === "ADMIN"
    }
  },
  methods: {
    ...mapActions(useTurbinesStore, [
      "createTurbine",
      "deleteTurbine",
      "updateTurbine"
    ]),
    handleCreateTurbine() {
      this.turbine.mwRating = Number(this.turbine.mwRating)
      this.turbine.lat      = Number(this.turbine.lat)
      this.turbine.lng      = Number(this.turbine.lng)
      this.createTurbine(this.turbine)
      this.turbine = {} as Turbine
    },
    handleClearForm() {
      this.createMode = true
      this.turbine    = {} as Turbine
    },
    handleDeleteTurbine() {
      this.deleteTurbine(this.turbine.id as string)
      this.turbine      = {} as Turbine
      this.createMode   = true
      this.deleteDialog = false
    },
    handleClickRow(item: any) {
      const selectedTurbine = this.turbines.find(turbine => turbine.id === item.id)
      this.createMode       = false
      this.turbine          = selectedTurbine ? { ...selectedTurbine } : {} as Turbine
    },
    handleUpdateTurbine() {
      this.turbine.mwRating = Number(this.turbine.mwRating)
      this.turbine.lat      = Number(this.turbine.lat)
      this.turbine.lng      = Number(this.turbine.lng)
      this.updateTurbine(this.turbine)
    }
  }
})