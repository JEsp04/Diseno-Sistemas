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

`src/infrastructure/localStorage.ts` contiene un conjunto mock con colaboradores y turnos. Está desactivado por defecto mediante `USE_SUSTENTACION_DEMO = false`. Para una demostración limpia, activa esa constante y borra `sat.frontend.v1` del almacenamiento local del navegador antes de recargar. Desactívala nuevamente para volver a iniciar vacío.

## Roles de demostración

- **Administrador:** todas las vistas, gestión de plantilla/reglas y nómina.
- **Supervisor:** programación, consulta de plantilla, intercambios y novedades.
- **Colaborador:** consulta de sus turnos e intercambio, asociando un perfil existente.

El control de vistas por rol es solo frontend y no debe usarse como mecanismo de seguridad.
