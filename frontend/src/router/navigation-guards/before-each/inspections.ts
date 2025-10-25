import { useInspectionsStore } from "../../../store/inspections"
import { useTurbinesStore } from "../../../store/turbines"

export const beforeInspections = async () => {

  const inspectionsStore = useInspectionsStore()
  const turbinesStore    = useTurbinesStore()

  await Promise.all([
    inspectionsStore.loadInspections(),
    turbinesStore.loadTurbines()
  ])
}

