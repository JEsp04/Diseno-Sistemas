# SAT — frontend local

Prototipo de interfaz para gestión de turnos, construido con React, TypeScript y Vite. El MVP C++ de la raíz permanece intacto.

## Ejecutar

Desde esta carpeta:

```powershell
npm install
npm run dev
```

Validaciones:

```powershell
npm test
npm run lint
npm run build
```

## Alcance

- Los datos operativos se guardan en `localStorage` del navegador actual. No hay API, backend, base de datos ni sincronización entre dispositivos.
- La selección de nombre y rol es únicamente una sesión de demostración en la interfaz; no autentica ni protege los datos.
- La primera ejecución comienza sin colaboradores ni turnos. Registra colaboradores desde la sesión Administrador.
- Reglas, generación semanal (normalizada al lunes de la fecha elegida), asignación manual, intercambios, novedades/reemplazos y exportación CSV se calculan en el navegador.
- Las horas ordinarias y extras se consolidan por semana de inicio de cada turno. La nómina es informativa: identifica horas nocturnas y horas del domingo, pero no calcula valores monetarios ni reconoce festivos nacionales.

## Estructura del frontend

- `src/app/` contiene el shell, tipos de interfaz y coordinación de flujos.
- `src/features/` organiza las pantallas por función: acceso, resumen, colaboradores, reglas, programación, intercambios, novedades y nómina.
- `src/domain/` contiene modelos, reglas/generación de turnos y cálculo/exportación de nómina.
- `src/infrastructure/localStorage.ts` valida y persiste los datos en `localStorage`.
- `src/shared/` contiene componentes reutilizables, utilidades y estilos globales.

## Datos de sustentación

La aplicación inicia vacía por defecto. Para cargar un escenario, abre la aplicación con uno de estos parámetros, por ejemplo `http://localhost:5173/?seed=exchange-valid`:

| Seed | Escenario |
|---|---|
| `schedule` | Cinco colaboradores activos, sin turnos; programación y asignación manual. |
| `understaffed` | Un colaborador activo; generación con franjas sin cobertura. |
| `exchange-valid` | Intercambio que cumple las reglas entre Ana y Bruno. |
| `exchange-invalid` | Intercambio que debe rechazarse por descanso insuficiente. |
| `novelty-open` | Novedad médica abierta con turnos de colaboradores candidatos. |
| `payroll` | Dos semanas de turnos para validar horas ordinarias, extras, nocturnas y dominicales. |

El escenario se carga solo si `sat.frontend.v1` todavía no existe en el navegador; los datos guardados tienen prioridad sobre el parámetro. Para cambiar de escenario, elimina esa clave del almacenamiento local del sitio (solo si puedes descartar los datos actuales) y vuelve a abrir la URL con el nuevo `seed`. Sin parámetro, la aplicación continúa iniciando vacía. Las fechas de prueba se generan respecto a la semana actual.

## Roles de demostración

- **Administrador:** todas las vistas, gestión de plantilla/reglas y nómina.
- **Supervisor:** programación, consulta de plantilla, intercambios y novedades.
- **Colaborador:** consulta de sus turnos e intercambio, asociando un perfil existente.

El control de vistas por rol es solo frontend y no debe usarse como mecanismo de seguridad.
