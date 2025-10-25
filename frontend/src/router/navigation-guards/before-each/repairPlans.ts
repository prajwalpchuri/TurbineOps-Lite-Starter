import { useRepairPlansStore } from "../../../store/repairPlans"
import { useInspectionsStore } from "../../../store/inspections"

export const beforeRepairPlans = async () => {

  const repairPlansStore = useRepairPlansStore()
  const inspectionsStore = useInspectionsStore()

  await Promise.all([
    repairPlansStore.loadRepairPlans(),
    inspectionsStore.loadInspections()
  ])
}

