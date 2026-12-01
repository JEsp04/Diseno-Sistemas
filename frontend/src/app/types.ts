

export type SystemRole = 'admin' | 'supervisor' | 'employee'
export type PageKey =
  | 'dashboard'
  | 'schedule'
  | 'employees'
  | 'rules'
  | 'exchanges'
  | 'novelties'
  | 'payroll'

export interface SessionUser {
  name: string
  role: SystemRole
  employeeId?: string
}
