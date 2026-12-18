# Servicio de compilación Arduino

El sitio corre en Vercel, que no puede ejecutar Docker. Para compilar los programas de los
estudiantes para un Arduino Uno real hace falta una máquina aparte con Docker. Esa máquina corre
este servicio; el sitio le envía el código y recibe los mensajes del compilador y el `.hex`.

```
Navegador ─► Vercel /api/compilar ─HTTPS + clave─► este servicio ─► docker run (sin red, solo lectura,
                                                                      usuario nobody, límites) ─► arduino-cli
```

Estado: el código está probado con pruebas automáticas y el servicio arranca y responde. **No se ha
construido la imagen ni se ha compilado un programa real**, porque en el equipo de desarrollo no
hay Docker. La primera compilación real debe hacerse al instalarlo.

## Qué se necesita

- Una máquina Linux dedicada (VPS de 1 vCPU y 2 GB de RAM basta para un grupo) con Docker,
  Node.js 24 y git. Que no tenga otros servicios ni datos: quien controla Docker controla la máquina.
- Un nombre de dominio apuntando a ella, para HTTPS.

## Instalación

1. Clonar el repositorio e instalar dependencias (el servicio carga el TypeScript de
   `lib/codegen` con `jiti`, que llega con las dependencias del proyecto):

   ```sh
   git clone <repositorio> robotics-academy && cd robotics-academy && npm ci
   ```

2. Construir la imagen del compilador aislado y obtener su digest:

   ```sh
   docker build -t robotics-academy/arduino-sandbox infra/arduino-sandbox
   docker image inspect --format '{{index .RepoDigests 0}}' robotics-academy/arduino-sandbox
   ```

   Si `RepoDigests` sale vacío (imagen solo local), usa `docker image inspect --format '{{.Id}}'`
   y escribe `robotics-academy/arduino-sandbox@sha256:<id>`.

3. Generar la clave compartida (guárdala; no la subas al repositorio):

   ```sh
   node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"
   ```

4. Crear el servicio de systemd `/etc/systemd/system/compilador.service`, con un usuario propio
   que pertenezca al grupo `docker`:

   ```ini
   [Unit]
   Description=Compilador Arduino de Robotics Academy
   After=docker.service
   Requires=docker.service

   [Service]
   User=compilador
   WorkingDirectory=/home/compilador/robotics-academy
   Environment=NODE_ENV=production
   Environment=ARDUINO_CLI_ENABLE=1
   Environment=ARDUINO_SANDBOX=docker
   Environment=ARDUINO_SANDBOX_IMAGE=robotics-academy/arduino-sandbox@sha256:...
   EnvironmentFile=/etc/compilador.env
   ExecStart=/usr/bin/node infra/compile-service/server.mjs
   Restart=on-failure

   [Install]
   WantedBy=multi-user.target
   ```

   `/etc/compilador.env` (permisos 600) contiene `COMPILE_SERVICE_TOKEN=<la clave>`.
   El servicio escucha solo en `127.0.0.1:8787`.

5. Publicarlo con HTTPS. Con Caddy, `/etc/caddy/Caddyfile`:

   ```
   compilador.tu-dominio.example {
     reverse_proxy 127.0.0.1:8787
   }
   ```

   En el cortafuegos, abrir solo 22 (SSH), 80 y 443.

6. Probar desde la máquina:

   ```sh
   curl -H "Authorization: Bearer <la clave>" https://compilador.tu-dominio.example/health
   ```

   Debe responder `{"available":true,...}`. Sin la clave responde 401.

## Conectar el sitio

En Vercel → Settings → Environment Variables (solo servidor, nunca `NEXT_PUBLIC_`):

| Variable | Valor |
|---|---|
| `COMPILE_SERVICE_URL` | `https://compilador.tu-dominio.example` |
| `COMPILE_SERVICE_TOKEN` | la clave del paso 3 |

Vuelve a desplegar. En el laboratorio Arduino, el estado debe decir «Compilación real disponible:
servicio externo…». Compila un programa sencillo y comprueba que aparece «Descargar programa
compilado (.hex)». Anota en `docs/TEST_REPORT.md` la fecha de esa primera compilación real.

## Cargar el .hex en un Arduino Uno

Con el Uno conectado por USB y avrdude instalado (viene con el Arduino IDE):

```sh
avrdude -p atmega328p -c arduino -P <puerto> -b 115200 -U flash:w:programa-uno.hex:i
```

`<puerto>` es `COM3` o similar en Windows y `/dev/ttyACM0` en Linux. También se puede copiar el
código al Arduino IDE y subirlo desde ahí. La plataforma nunca carga nada a una placa por su cuenta.

## Medidas de seguridad

- Cada compilación corre en un contenedor nuevo: sin red, sistema de archivos de solo lectura,
  usuario sin privilegios, sin capacidades, 1 CPU, 768 MB, 128 procesos, 50 s como máximo
  (`lib/codegen/compile-sandbox.ts`).
- Antes de compilar, el código pasa por una lista blanca del preprocesador, en el sitio y en el
  servicio (`lib/codegen/sketch-guard.ts`). El filtro no sustituye al contenedor.
- Una compilación a la vez; las demás reciben «intenta en unos segundos».
- La clave se compara en tiempo constante. El registro solo guarda fecha, método, ruta y estado:
  ni código, ni cabeceras, ni IP.
- Solo se compila para `arduino:avr:uno`.
