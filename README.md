# Robotics Academy

Demo educativa local en español de México. La Fase 1 incluye Inicio, Academia, las rutas RoboLine Kids, Rescue Line y Rescue Maze, una lección interactiva de LED, el catálogo de Labs y un panel Coach con equipos sintéticos.

## Inicio local en Windows

Desde la carpeta del proyecto, con Node.js 24 y npm:

```powershell
npm.cmd ci
npm.cmd run dev -- --hostname 127.0.0.1 --port 3000
```

Abrir http://127.0.0.1:3000 en el mismo equipo. Para detener el servidor, presionar Ctrl+C en su terminal. La aplicación funciona sin claves ni servicios de datos. El primer paso necesita acceso al registro npm.

## Verificación

```powershell
npm.cmd run lint
npm.cmd run typecheck
npm.cmd test
npm.cmd run build
$env:PLAYWRIGHT_CHANNEL = 'chrome'
npm.cmd run test:e2e
```

El último comando puede utilizar Chrome instalado. Como alternativa, omitir la variable e instalar Chromium con `npm.cmd run test:e2e:install`. Las pruebas utilizan contextos de navegador aislados.

## Datos y modelo

El progreso se guarda por ruta y versión en el navegador. Resolver el reto aporta evidencia de la lección. Los equipos de Coach son ejemplos sintéticos independientes. El motor en `simulators/led.ts` utiliza una fuente ideal, una resistencia en serie y una caída directa fija de 2 V. El aviso por encima de 20 mA es un supuesto de esta práctica. Para una actividad física hay que consultar la hoja de datos del componente real.

La documentación de producto está en `docs/`. En Fase 2, la persistencia privada y los equipos autorizados requerirán sustituir el adaptador local y las muestras por servicios autenticados.
