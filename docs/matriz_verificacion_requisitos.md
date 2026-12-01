# Matriz de Verificación y Trazabilidad de Requisitos — SAT (Sprint 1 MVP)

> **Documento base:** 15_Plantilla_Entrega_Sprint1_MVP_Diseno_Software-v2.docx  
> **Proyecto:** Sistema de Asignación de Turnos Laborales Rotativos (SAT)  
> **Objetivo:** Documento de referencia estructurado para que un agente evaluador verifique el estado de implementación del proyecto (funcionalidades completadas vs. pendientes/diferidas).

---

## 1. Resumen Ejecutivo del Alcance (Sprint 1 vs. Proyecto Completo)

- **Núcleo Funcional del MVP (Sprint 1 entregado):** Aplicación de consola en C++ orientada a objetos que cubre el flujo crítico principal: parametrización de reglas laborales, generación automática de mallas de turnos y validación de asignaciones manuales.
- **Alcance Diferido / Pendiente para Siguientes Fases:** Solicitud e intercambio de turnos entre colaboradores, registro de novedades con sustitutos sugeridos, consolidado/exportación de nómina a CSV, interfaz gráfica web en React, API REST y persistencia en base de datos MySQL con autenticación RBAC.

---

## 2. Requerimientos Funcionales (RF) y Trazabilidad con Historias de Usuario (HU)

| ID RF | Nombre del Requisito | Prioridad | Historia de Usuario Vinculada | Estado Sprint 1 (Doc) | Criterio de Verificación para Agente |
|---|---|---|---|---|---|
| **RF-01** | Gestión de reglas laborales y perfiles | Alta | **HU-01** | **IMPLEMENTADO** | Validar que permita parametrizar horas máximas semanales (ej. 47h) y descanso mínimo entre jornadas (ej. 12h), bloqueando campos vacíos o valores negativos. |
| **RF-02** | Generación automática de mallas | Alta | **HU-02** | **IMPLEMENTADO** | Validar que el algoritmo asigne turnos 24/7 respetando restricciones legales (descansos y topes) y marcando franjas sin cobertura si falta personal. |
| **RF-03** | Solicitud e intercambio de turnos | Media | **HU-03** | **DIFERIDO / PENDIENTE** | El empleado solicita permuta con compañero del mismo rol; el sistema valida descanso >= 12h y tope semanal antes de enviar al supervisor. |
| **RF-04** | Control y registro de novedades | Alta | **HU-04** | **DIFERIDO / PENDIENTE** | Registro de ausencias/incapacidades, recálculo dinámico de cobertura y sugerencia de reemplazos ordenados por menor acumulación de horas extras. |
| **RF-05** *(en tabla doc: RF-04)* | Consolidado y exportación de nómina | Media | **HU-05** | **DIFERIDO / PENDIENTE** | Cálculo de horas ordinarias, extras y recargos nocturnos/festivos, con exportación en formato `.csv` descargable. |

---

## 3. Especificación Detallada de Historias de Usuario (INVEST) y Criterios de Aceptación (Gherkin)

### HU-01: Parametrización de Reglas Laborales
- **Actor / Rol:** Administrador
- **Narrativa:** Como Administrador, quiero configurar y parametrizar las reglas laborales en el sistema (límites de horas semanales y descansos mínimos entre jornadas), para garantizar que ninguna malla generada o ajustada viole la legislación vigente ni las políticas internas.
- **Relación Técnica:** RF-01 | CU-01 | Clases: `ReglaLaboral`, `TurnoController`, `ConsolaSATView`
- **Estado Sprint 1:** Implementado en consola C++.
- **Criterios de Aceptación:**
  - [x] **CA-01-1 (Configuración exitosa):**
    - **Dado** que el Administrador se encuentra en el módulo de parametrización de reglas laborales.
    - **Cuando** ingresa parámetros válidos (ej. máximo 47 horas semanales y descanso mínimo de 12 horas entre turnos) y confirma la acción.
    - **Entonces** el sistema almacena las reglas y muestra confirmación "Reglas actualizadas correctamente".
  - [x] **CA-01-2 (Bloqueo por parámetros incompletos o inválidos):**
    - **Dado** que el Administrador está creando o editando el perfil de reglas.
    - **Cuando** intenta guardar cambios omitiendo un parámetro obligatorio o ingresando valores negativos.
    - **Entonces** el sistema bloquea el guardado, resalta el campo inválido y muestra alerta descriptiva impidiendo la persistencia.

---

### HU-02: Generación Automática de Mallas de Turnos
- **Actor / Rol:** Supervisor
- **Narrativa:** Como Supervisor, quiero ejecutar el algoritmo de generación automática de mallas mensuales o semanales, para reducir el tiempo invertido en la programación manual y asegurar el cumplimiento al 100% de las restricciones legales.
- **Relación Técnica:** RF-02 | CU-02 | Clases: `GeneradorMalla`, `ValidadorTurnos`, `MallaTurnos`, `Turno`
- **Estado Sprint 1:** Implementado en consola C++.
- **Criterios de Aceptación:**
  - [x] **CA-02-1 (Generación sin conflictos):**
    - **Dado** que existen reglas laborales parametrizadas y perfiles de empleados activos.
    - **Cuando** el Supervisor selecciona el periodo (mes/semana) y ejecuta "Generar Malla Automática".
    - **Entonces** el sistema procesa el algoritmo en menos de 10 segundos y despliega la programación en pantalla sin alertas de error.
  - [x] **CA-02-2 (Detección de conflictos u omisiones):**
    - **Dado** que la cantidad de personal disponible no alcanza para cubrir la demanda operativa mínima de un turno.
    - **Cuando** el Supervisor ejecuta la generación automática de la malla.
    - **Entonces** el sistema genera la malla de forma parcial y resalta visualmente en rojo la franja horaria sin cobertura completa junto con un mensaje de advertencia.

---

### HU-03: Solicitud e Intercambio de Turnos entre Empleados
- **Actor / Rol:** Empleado
- **Narrativa:** Como Empleado, quiero solicitar un intercambio de turno con un compañero que tenga mi mismo rol a través de la plataforma, para resolver imprevistos personales sin perjudicar la cobertura operativa de la empresa.
- **Relación Técnica:** RF-03 | CU-03
- **Estado Sprint 1:** **DIFERIDO PARA SIGUIENTE SPRINT**
- **Criterios de Aceptación:**
  - [ ] **CA-03-1 (Intercambio válido preaprobación):**
    - **Dado** que el Empleado A selecciona un turno asignado y propone intercambiarlo con el Empleado B (del mismo rol).
    - **Cuando** la plataforma valida que el intercambio no genera infracciones legales (cumple las 12h de descanso y el tope semanal) para ninguno de los dos colaboradores.
    - **Entonces** la solicitud se envía exitosamente a la bandeja del Supervisor notificándole "Solicitud de intercambio pendiente de aprobación".
  - [ ] **CA-03-2 (Bloqueo por infracción de reglas laborales):**
    - **Dado** que el Empleado A intenta intercambiar su turno con el Empleado B.
    - **Cuando** la plataforma detecta que al Empleado B le quedaría un descanso menor a 12 horas entre turnos si acepta el cambio.
    - **Entonces** la plataforma bloquea la solicitud inmediatamente, impidiendo enviarla al Supervisor y mostrando el motivo "El intercambio viola el descanso mínimo legal".

---

### HU-04: Control de Novedades y Sugerencia de Reemplazos
- **Actor / Rol:** Supervisor
- **Narrativa:** Como Supervisor, quiero registrar ausencias e incapacidades de personal en el sistema, para recalcular dinámicamente la cobertura del turno y recibir sugerencias ponderadas de sustitutos disponibles.
- **Relación Técnica:** RF-04 | CU-04
- **Estado Sprint 1:** **DIFERIDO PARA SIGUIENTE SPRINT**
- **Criterios de Aceptación:**
  - [ ] **CA-04-1 (Sugerencia óptima de reemplazo):**
    - **Dado** que un Empleado presenta una incapacidad médica o emergencia.
    - **Cuando** el Supervisor registra la novedad en el módulo indicando fecha y turnos afectados.
    - **Entonces** el sistema recalcula la cobertura y despliega un listado ordenado de candidatos sugeridos, priorizando rol adecuado, menor acumulación de horas extras y disponibilidad legal.
  - [ ] **CA-04-2 (Asignación del reemplazo):**
    - **Dado** que el Supervisor visualiza la lista ponderada de sustitutos para cubrir una ausencia.
    - **Cuando** selecciona un candidato de la lista y confirma la reasignación.
    - **Entonces** el sistema actualiza la malla de turnos automáticamente y notifica al nuevo empleado sobre la asignación del turno.

---

### HU-05: Consolidado y Exportación de Horas para Nómina
- **Actor / Rol:** Administrador
- **Narrativa:** Como Administrador, quiero generar un reporte consolidado con el cálculo automático de horas ordinarias, extras y recargos nocturnos/festivos, para exportar la información en formato CSV y procesar la liquidación financiera de nómina sin inconsistencias.
- **Relación Técnica:** RF-05 (RF-04 en doc original) | CU-05
- **Estado Sprint 1:** **DIFERIDO PARA SIGUIENTE SPRINT**
- **Criterios de Aceptación:**
  - [ ] **CA-05-1 (Exportación en CSV):**
    - **Dado** que ha finalizado el ciclo o periodo operacional de nómina.
    - **Cuando** el Administrador ejecuta "Exportar reporte de nómina" y selecciona formato CSV.
    - **Entonces** el sistema descarga automáticamente el archivo `.csv` estructurado con el desglose exacto de horas ordinarias, extras y recargos por cada colaborador.
  - [ ] **CA-05-2 (Cuadre perfecto de horas programadas vs. ejecutadas):**
    - **Dado** que el Administrador genera la consulta del consolidado del periodo.
    - **Cuando** revisa la previsualización del reporte.
    - **Entonces** la plataforma confirma que la suma total de horas ordinarias, extras y recargos nocturnos/festivos cuadra al 100% con los turnos y novedades registradas.

---

## 4. Requerimientos No Funcionales (RNF)

| ID | Atributo de Calidad | Especificación Medible | Métrica / Criterio Objetivo | Estado de Implementación |
|---|---|---|---|---|
| **RNF-01** | Rendimiento y eficiencia | El algoritmo de generación automática de la malla de turnos para una plantilla de hasta 200 empleados debe procesarse sin bloquear la operación del usuario. | Tiempo de ejecución < 10 segundos | **VERIFICADO EN MVP** (demostrado en consola C++). |
| **RNF-02** | Seguridad y control de acceso | El sistema debe garantizar la confidencialidad mediante autenticación segura, control de acceso basado en roles (RBAC) y cifrado de credenciales. | Hash seguro + JWT + TLS 1.3 | **PENDIENTE** (requiere despliegue de arquitectura cliente-servidor / API). |
| **RNF-03** | Usabilidad y accesibilidad | La interfaz debe ser intuitiva y adaptativa (Mobile-First), permitiendo consulta y gestión de turnos en móviles y escritorio. | Puntuación > 80/100 en escala SUS | **PENDIENTE** (el MVP actual es interfaz de consola C++; pendiente migración a React). |
| **RNF-04** | Disponibilidad y tolerancia | El sistema debe mantenerse operativo para la consulta y gestión de turnos durante todo el ciclo mensual de trabajo. | Uptime mensual ≥ 99.5% | **PENDIENTE** (dependiente de infraestructura de producción / hosting). |
| **RNF-05** | Escalabilidad y mantenibilidad | El sistema debe diseñarse con una arquitectura modular desacoplada que soporte el crecimiento de usuarios concurrentes sin degradar la respuesta. | Latencia API < 500 ms ante +200% carga | **PENDIENTE** (dependiente de implementación backend API REST). |

---

## 5. Checklist de Verificación Rápida para el Agente Antigravity

- [x] **Flujo Crítico 1 (Sprint 1 MVP):** Módulo de parametrización de reglas laborales (horas máx. semanales, descanso mín. 12h) en C++.
- [x] **Flujo Crítico 2 (Sprint 1 MVP):** Motor algorítmico de generación de malla 24/7 con validación de restricciones duras.
- [x] **Flujo Crítico 3 (Sprint 1 MVP):** Validación de asignaciones individuales de turnos en consola.
- [x] **Flujo Crítico 4 (Sprint 1 MVP):** Consulta y visualización de plantilla con horas acumuladas.
- [ ] **Módulo Pendiente 1:** Intercambio de turnos entre colaboradores (`RF-03` / `HU-03`).
- [ ] **Módulo Pendiente 2:** Gestión de novedades médicas y sugerencia de reemplazos (`RF-04` / `HU-04`).
- [ ] **Módulo Pendiente 3:** Motor de cálculo de recargos y exportador CSV de nómina (`RF-05` / `HU-05`).
- [ ] **Migración Tecnológica 1:** Front-end web responsivo en React (sustituir `ConsolaSATView`).
- [ ] **Migración Tecnológica 2:** Persistencia relacional en MySQL (sustituir mock / memoria).
- [ ] **Migración Tecnológica 3:** Capa de seguridad, autenticación JWT y RBAC (`RNF-02`).
