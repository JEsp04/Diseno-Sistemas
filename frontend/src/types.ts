export type SystemRole = 'admin' | 'supervisor' | 'employee'
export type PageKey =
  | 'dashboard'
  | 'schedule'
  | 'employees'
  | 'rules'
  | 'exchanges'
  | 'novelties'
  | 'payroll'

export interface Employee {
  id: string
  name: string
  email: string
  jobRole: string
  weeklyHours: number
  active: boolean
}

export interface LaborRules {
  weeklyMaxHours: number
  minimumRestHours: number
  shiftHours: number
}

export interface Shift {
  id: string
  employeeId: string | null
  startsAt: string
  endsAt: string
  status: 'assigned' | 'uncovered' | 'absent'
  substituteEmployeeId?: string
  absenceReason?: string
}

export interface ExchangeRequest {
  id: string
  requesterId: string
  partnerId: string
  requesterShiftId: string
  partnerShiftId: string
  status: 'pending' | 'approved' | 'rejected'
  createdAt: string
}

export interface Novelty {
  id: string
  employeeId: string
  shiftId: string
  type: 'absence' | 'medical'
  reason: string
  status: 'open' | 'covered'
  substituteEmployeeId?: string
  createdAt: string
}

export interface AppData {
  employees: Employee[]
  rules: LaborRules
  shifts: Shift[]
  exchanges: ExchangeRequest[]
  novelties: Novelty[]
}

export interface SessionUser {
  name: string
  role: SystemRole
  employeeId?: string
}

export interface PayrollRow {
  employeeId: string
  employeeName: string
  ordinaryHours: number
  overtimeHours: number
  nightHours: number
  sundayHours: number
  totalHours: number
}
