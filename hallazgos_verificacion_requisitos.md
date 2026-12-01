# Hallazgos de verificacion de requisitos — SAT

**Fecha de revision:** 2026-12-01  
**Base de requisitos:** [`docs/matriz_verificacion_requisitos.md`](docs/matriz_verificacion_requisitos.md)  
**Alcance de la auditoria inicial:** codigo C++ del MVP en `main.cpp` y `include/`, antes de crear el frontend.  
**Actualizacion:** el frontend React descrito en [`frontend/README.md`](frontend/README.md) se implemento despues de esa auditoria. Los hallazgos historicos de abajo siguen refiriendose al MVP C++.

## Resumen ejecutivo

En la auditoria inicial, el MVP de consola cubria parcialmente la parametrizacion de reglas, la generacion de una malla semanal y la validacion preliminar de turnos manuales. Las funciones diferidas no estaban implementadas en C++, en concordancia con el alcance Sprint 1 documentado.

No se deben considerar verificados todos los criterios marcados `[x]` en la matriz: no hay pruebas automatizadas ni benchmark, algunas condiciones de aceptacion solo se cumplen parcialmente y la validacion manual no registra las asignaciones aprobadas. La persistencia actual es solo en memoria; tampoco se implementan autenticacion, interfaz web, API ni infraestructura de produccion.

**Estados usados:** *Cumplido* = evidencia directa en el codigo y/o ejecucion; *Parcial* = existe parte del comportamiento, con criterios faltantes; *No implementado* = no se encontro funcionalidad; *No verificado* = no hay evidencia suficiente para afirmar el criterio medible.

## Estado posterior — Frontend local

Se agrego un frontend React + TypeScript + Vite en `frontend/`, sin backend ni base de datos. Estos estados describen la cobertura de interfaz actual; los datos son locales al navegador y los roles son solo de demostracion.

| Requisito | Estado del frontend | Limites restantes |
|---|---|---|
| **RF-01 / HU-01** | Implementado en interfaz: edicion y validacion de reglas, gestion local de colaboradores. | Persistencia solo en `localStorage`; no hay perfiles sincronizados ni persistencia compartida. |
| **RF-02 / HU-02** | Implementado en interfaz: malla semanal, validacion legal basica y asignacion manual que se guarda tras validarse. | No hay generacion mensual; la medicion < 10 s con 200 colaboradores sigue sin benchmark. |
| **RF-03 / HU-03** | Flujo local: solicitud de intercambio entre colaboradores del mismo cargo, validacion de descanso/tope y aprobacion/rechazo de supervisor. | Sin notificaciones reales, identidad verificada ni servidor. |
| **RF-04 / HU-04** | Flujo local: registro de novedad, candidatos del mismo cargo filtrados por disponibilidad y reglas, asignacion de reemplazo. | Sin notificaciones ni recálculo distribuido. |
| **RF-05 / HU-05** | Flujo local: horas ordinarias, extras, nocturnas y domingo; exportacion CSV. | No liquida dinero ni reconoce festivos nacionales; validar reglas de nomina antes de uso real. |
| **RNF-01** | Generacion comprobada en flujo UI con cinco colaboradores. | No verificado para 200 colaboradores ni tiempo < 10 s. |
| **RNF-02** | Selector de rol de demostracion y menus limitados por rol en la interfaz. | No es autenticacion ni seguridad: no hay backend, credenciales, RBAC seguro, JWT o TLS. |
| **RNF-03** | Interfaz responsive; verificada visualmente en escritorio y viewport de 375 px. | No se ha realizado estudio SUS ni auditoria formal de accesibilidad. |
| **RNF-04 / RNF-05** | No implementados. | Disponibilidad, API, concurrencia, latencia y pruebas de carga requieren infraestructura/backend, fuera del alcance acordado. |

La aplicacion inicia vacia por defecto. Los datos mock de sustentacion estan desactivados en `frontend/src/infrastructure/localStorage.ts` mediante `USE_SUSTENTACION_DEMO`; el frontend conserva los cambios en el navegador actual, sin sincronizacion entre dispositivos.

## Hallazgos por requisito e historia de usuario

| Requisito / HU | Estado observado | Hallazgo y evidencia |
|---|---|---|
| **RF-01 / HU-01 — Reglas laborales y perfiles** | **Parcial** | `TurnoController::configurarRegla` acepta maximo semanal > 0 y <= 168 y descanso > 0 y <= 48; la consola informa el resultado. La regla se guarda en el repositorio en memoria. CA-01-1 se cumple para la sesion actual, no como persistencia durable. CA-01-2 bloquea valores numericos invalidos y entradas no numericas, pero no resalta un campo y no existe edicion/gestion de perfiles. La plantilla son cinco empleados precargados en `TurnoRepository`; no hay alta, baja ni cambios de rol. |
| **RF-02 / HU-02 — Generacion automatica** | **Parcial** | `GeneradorMalla::generarProgramacion` genera 21 turnos de 8 horas para siete dias, desde el lunes 06:00 hasta el lunes siguiente 06:00, y comprueba descanso y tope semanal antes de asignar. En ejecucion se observaron turnos consecutivos sin huecos para los cinco empleados precargados. La generacion es siempre semanal: `periodo` solo se conserva como texto y no determina fechas ni permite generar un mes. Si no encuentra empleado elegible crea `SIN_COBERTURA` y la vista muestra una advertencia textual, pero no resalta la franja en rojo como pide CA-02-2. |
| **CA-02-1 — Tiempo y plantilla de hasta 200** | **No verificado** | La malla de prueba se genero correctamente, pero no existe benchmark, prueba automatizada ni evidencia de ejecucion con 200 empleados y medicion < 10 s. No afirmar cumplimiento de ese umbral hasta medirlo. |
| **CA-02-2 — Cobertura incompleta** | **Parcial** | El codigo representa el turno descubierto y muestra el numero de franjas en una advertencia. No se comprobo el escenario con dotacion insuficiente y no hay resaltado visual en rojo; la plantilla actual es fija. |
| **RF-03 / HU-03 — Intercambio de turnos** | **No implementado (diferido)** | No se encontraron solicitudes, seleccion de compañero/turno, validacion de intercambio ni bandeja/notificacion de supervisor. Coincide con lo marcado como diferido en la matriz. |
| **RF-04 / HU-04 — Novedades y reemplazos** | **No implementado (diferido)** | No se encontraron registros de ausencias/incapacidades, recálculo de cobertura por novedad ni sugerencias/reasignacion de sustitutos. Coincide con lo marcado como diferido. |
| **RF-05 / HU-05 — Nomina y CSV** | **No implementado (diferido)** | No se encontraron calculos de horas ordinarias/extras/recargos, reporte de nomina ni exportacion CSV. Coincide con lo marcado como diferido. |

### Criterios de HU-01 y HU-02

- **HU-01, CA-01-1:** la consola confirma “Reglas actualizadas correctamente” tras validar y guardar en memoria. No hay persistencia entre ejecuciones.
- **HU-01, CA-01-2:** se rechazan parametros fuera de rango y entradas no numericas; no se identifica/resalta visualmente el campo, y no hay almacenamiento durable que comprobar.
- **HU-02, CA-02-1:** la prueba ejecutada produjo una malla de 21 turnos de 8 horas. Esto verifica el flujo semanal con los datos precargados, no el limite de 10 segundos para 200 empleados ni la generacion mensual.
- **HU-02, CA-02-2:** existe una marca textual `SIN_COBERTURA` y una advertencia, pero no el resaltado en rojo solicitado.
- **HU-03, HU-04 y HU-05:** los criterios Gherkin permanecen pendientes junto con sus funcionalidades, segun el alcance declarado.

## Requisitos no funcionales

| RNF | Estado observado | Hallazgo |
|---|---|---|
| **RNF-01 — Rendimiento < 10 s con hasta 200 empleados** | **No verificado** | Se genero correctamente la malla de la plantilla precargada; no se midio tiempo ni se ejecuto con 200 empleados. El hecho de compilar/ejecutar no demuestra el umbral. |
| **RNF-02 — Seguridad, RBAC, credenciales, JWT y TLS 1.3** | **No implementado** | No se encontro autenticacion ni controles de autorizacion. La consola muestra un supervisor instanciado con datos fijos; el atributo de rol no aplica permisos. No hay hash de credenciales, JWT ni TLS. |
| **RNF-03 — Usabilidad, accesibilidad, Mobile-First y SUS > 80** | **No implementado / no verificado** | La interfaz es de consola C++; no hay cliente web/movil ni evaluacion SUS o accesibilidad. |
| **RNF-04 — Disponibilidad mensual >= 99.5%** | **No verificable en el MVP** | No hay despliegue, monitoreo ni datos de disponibilidad. |
| **RNF-05 — Modularidad y latencia API < 500 ms con +200% de carga** | **Parcial / no verificado** | El codigo separa entidades, control, vista y repositorio en cabeceras, pero no existe API, concurrencia ni prueba de carga/latencia. La modularidad parcial no demuestra el criterio cuantitativo. |

## Hallazgos adicionales que requieren atencion

### H-01 — Las asignaciones manuales aprobadas no se guardan (prioridad alta)

`TurnoController::validarAsignacionManual` valida contra los turnos guardados y las horas acumuladas actuales, pero si la validacion pasa solo devuelve `"APROBADO"`; no agrega el turno a la malla ni actualiza las horas. Se reprodujo ejecutando dos veces la misma asignacion para `EMP-01` en el mismo periodo: ambas fueron aprobadas. Por tanto, repeticiones de una asignacion manual pueden pasar sin que la siguiente validacion vea la anterior, y el tope semanal puede calcularse con datos desactualizados. Definir si esta opcion debe solo simular o confirmar una asignacion; si confirma, persistirla y probar repeticion, solapamiento, descanso y tope.

### H-02 — Reglas, empleados y malla viven solo en memoria (prioridad media)

`TurnoRepository` contiene colecciones y objetos en memoria precargados. No hay almacenamiento en archivos o base de datos; al cerrar la aplicacion se pierde la configuracion y la malla. Esto es una limitacion conocida frente a la persistencia MySQL diferida, pero debe mantenerse explicita para no presentar los datos como persistentes.

### H-03 — Representacion del final del periodo (prioridad baja)

`ConsolaSATView::formatearHoraSemana` aplica modulo de siete dias al mostrar horas. En la ejecucion, el turno final `166-174` se muestra como `Dom 22:00 - Lun 06:00`, sin distinguir que ese lunes es el de la semana siguiente. El intervalo absoluto tambien se muestra, pero conviene aclarar el dia/fecha de cierre antes de usar la salida como calendario.

### H-04 — Aclarar el identificador de nomina en la matriz

La fila de nomina de la matriz identifica el requisito como RF-05 y anota que en la tabla original era RF-04. Mantener RF-05 como identificador canonico para evitar que tareas futuras asocien HU-05 al RF-04 de novedades.

## Verificacion ejecutada

- Compilacion desde fuente con `g++ -std=c++11 -Wall -Wextra -pedantic -Iinclude main.cpp`: **exitosa, sin advertencias**.
- Ejecucion del flujo de generacion: **21 turnos de 8 horas**, salida con turnos descubiertos igual a cero para la plantilla precargada.
- Reproduccion de H-01: **la misma validacion manual fue aprobada dos veces**.
- No se encontraron pruebas automatizadas ni configuracion de benchmark en los archivos revisados.

## Orden sugerido para planificar el trabajo

1. **Cerrar el alcance del flujo manual:** decidir si valida o asigna; si asigna, guardar el resultado y evitar aprobar duplicados, con pruebas para descanso, solapamiento y tope semanal.
2. **Completar y probar Sprint 1:** validar entradas/configuracion, cubrir escenarios sin personal, formalizar el periodo (semanal/mensual) y agregar pruebas automatizadas de restricciones.
3. **Medir RNF-01:** crear un benchmark reproducible para 200 empleados y confirmar el umbral de 10 segundos antes de marcarlo verificado.
4. **Planificar los diferidos como historias separadas:** HU-03 intercambio; HU-04 novedades y sustituciones; HU-05 nomina/CSV.
5. **Tratar las migraciones/RNF como trabajo de plataforma:** persistencia, API y seguridad (RNF-02), UI adaptable/accesible (RNF-03), disponibilidad (RNF-04) y pruebas de carga/escalabilidad (RNF-05).

