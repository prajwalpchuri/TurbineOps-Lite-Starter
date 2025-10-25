import { defineComponent } from "vue"

export default defineComponent({
  name: "LoginPage",
  data() {
    return {
    }
  },
  computed: {
  },
  methods: {
    handleTurbinesClick() {
      this.$router.push("/turbines")
    },
    handleFindingsClick() {
      this.$router.push("/findings")
    },
    handleInspectionsClick() {
      this.$router.push("/inspections")
    },
    handleRepairPlansClick() {
      this.$router.push("/repair-plans")
    }
  },
  watch: {
  }
})