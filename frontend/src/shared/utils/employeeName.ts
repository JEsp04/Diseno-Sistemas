import type { Employee } from '../../domain/types'

export function employeeName(employees: Employee[], employeeId: string | null | undefined): string {
  if (!employeeId) return 'Sin cobertura'
  return employees.find((employee) => employee.id === employeeId)?.name ?? 'Perfil no disponible'
}
