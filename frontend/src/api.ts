import axios, { CreateAxiosDefaults } from "axios"
import { useAuthStore } from "./store/auth"

export const getHttpClient = (config: CreateAxiosDefaults<any> | undefined, useAuth: boolean = true) => {
  const axiosInstance = axios.create(config)
  const authStore     = useAuthStore()
  axiosInstance.interceptors.request.use(axiosRequestConfig => {
    if (useAuth) {
      axiosRequestConfig.headers.Authorization = `Bearer ${authStore.idToken}`
    }
    return axiosRequestConfig
  })

  return axiosInstance
}