import { defineStore } from "pinia"
import { cookieStorage } from "../cookie-storage"
import Cookies from "js-cookie"
import { getHttpClient } from "../api"

export const useAuthStore = defineStore("auth", {
  state: () => ({
    _loggedIn        : false,
    _loggingIn       : false,
    _loggedInUserName: null as string | null,
    _loggedInUserRole: null as string | null,
    _idToken         : null as string | null
  }),
  getters: {
    isLoggedIn      : state => state._loggedIn,
    isLoggingIn     : state => state._loggingIn,
    loggedInUserName: state => state._loggedInUserName,
    loggedInUserRole: state => state._loggedInUserRole,
    idToken         : state => state._idToken
  },
  actions: {

    async login(email: string, password: string) {
      try {
        this._loggedIn         = false
        this._loggingIn        = true
        const httpClient       = getHttpClient({ baseURL: import.meta.env.VITE_API_BASE }, false)
        const response         = await httpClient.post("/api/auth/login", { email, password })
        this._loggedIn         = true
        this._loggedInUserName = response.data.user.name
        this._loggedInUserRole = response.data.user.role
        this.setIdToken(response.data.token)
      } finally {
        this._loggingIn = false
      }
    },
    /**
     * This action will reset state variables and redirect user to logout page.
     */
    logout() {
      this.reset()
    },
    /**
     * This action sets id token and persists it in cookie storage.
     * @param idToken d token to be set.
     */
    setIdToken(idToken: string ) {
      this._idToken = idToken
      cookieStorage.setItem("idToken", idToken)
    },
    /**
     * This action removes tokens from cookie storage and sets state variables to null.
     */
    removeTokens() {
      Cookies.remove("idToken")
      this._idToken = null
    },
    /**
     * This action retrieves tokens from cookie storage and sets them to state variables.
     */
    loadTokens() {
      const token = cookieStorage.getItem("idToken")
      if (token) {
        this._idToken  = token
        this._loggedIn = true
      }
    },
    /**
     * This action will reset state variables
     */
    reset() {
      this._loggedIn         = false
      this._loggingIn        = false
      this._loggedInUserName = null
      this._loggedInUserRole = null
      this.removeTokens()
    }
  },
  persist: {
    paths  : ["_loggedIn", "_loggedInUserName", "_idToken", "_loggedInUserRole"],
    storage: cookieStorage
  }
})