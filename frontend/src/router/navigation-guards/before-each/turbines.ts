import { useTurbinesStore } from "../../../store/turbines"

export const beforeTurbines = async () => {

  const turbinesStore = useTurbinesStore()

  await turbinesStore.loadTurbines()
}