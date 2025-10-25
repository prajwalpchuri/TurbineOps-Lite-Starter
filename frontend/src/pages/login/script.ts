import { defineComponent } from "vue"
import { useAuthStore } from "../../store/auth"
import { Credentials } from "../../types/password"
import { mapActions, mapState } from "pinia"

export default defineComponent({
  name: "LoginPage",
  data() {
    return {
      credentials: {
        email   : "",
        password: ""
      } as Credentials,
      showPassword : false,
      emailLabel   : "Email",
      passwordLabel: "Password"
    }
  },
  computed: {
    ...mapState(useAuthStore, [
      "isLoggingIn",
      "isLoggedIn"
    ])
  },
  methods: {
    ...mapActions(useAuthStore, [
      "login"
    ]),
    required(label: string) {
      return `${label} is required`
    },
    async loginUsingCredentials(credentials: Credentials) {
      await this.login(credentials.email, credentials.password)
    }
  },
  watch: {
    isLoggedIn(value: boolean) {
      if (value) {
        this.$router.push("/dashboard")
      }
    }
  }
})