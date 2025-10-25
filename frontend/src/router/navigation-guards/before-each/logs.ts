import { useLogsStore } from "../../../store/logs"

export const beforeLogs = async () => {
  const logsStore = useLogsStore()

  await logsStore.loadAllLogs()
}