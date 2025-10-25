import { useFindingsStore } from "../../../store/findings"
import { useInspectionsStore } from "../../../store/inspections"

export const beforeFindings = async () => {

  const findingsStore    = useFindingsStore()
  const inspectionsStore = useInspectionsStore()

  await Promise.all([
    findingsStore.loadFindings(),
    inspectionsStore.loadInspections()
  ])
}

