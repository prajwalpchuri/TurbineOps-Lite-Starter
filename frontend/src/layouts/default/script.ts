import { defineComponent } from "vue"
import { useAuthStore } from "../../store/auth"
import { mapActions } from "pinia"

export default defineComponent({
  methods: {
    ...mapActions(useAuthStore, [
      "logout"
    ]),
    handleLogout() {
      this.logout()
      this.$router.push("/login")
    },
    handleLogsClick() {
      this.$router.push("/logs")
    }
  }
})