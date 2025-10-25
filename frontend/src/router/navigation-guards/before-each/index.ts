import { beforeTurbines } from "./turbines"
import { beforeInspections } from "./inspections"
import { beforeFindings } from "./findings"
import { beforeRepairPlans } from "./repairPlans"
import { beforeLogs } from "./logs"
import { useAuthStore } from "../../../store/auth"

export default async (to: any, from: any) => {
  const authStore = useAuthStore()
  if (!authStore.isLoggedIn && !from.name) {
    authStore.loadTokens()
  }

  if (!authStore.isLoggedIn && to.name !== "login") {
    return { name: "login" }
  }

  if (authStore.isLoggedIn && to.name === "login") {
    return { name: "dashboard" }
  }

  switch(to.name) {
    case "turbines": {
      await beforeTurbines()
      break
    }
    case "findings": {
      await beforeFindings()
      break
    }
    case "inspections": {
      await beforeInspections()
      break
    }
    case "repair-plans": {
      await beforeRepairPlans()
      break
    }
    case "logs": {
      await beforeLogs()
      break
    }
  }
}