export interface Log {
  _id: string
  kind: string
  inspectionId: string
  at: Date | string
  total?: number
  priority?: string
  [key: string]: string | number | Date | undefined
}

export interface LogsResponse {
  logs: Log[]
  total: number
  limit: number
  skip: number
}

