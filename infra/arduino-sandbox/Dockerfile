# Compilador Arduino aislado (SCA-23). Ver lib/codegen/compile-sandbox.ts.
#
# La red solo se usa AL CONSTRUIR la imagen (descargar arduino-cli y el núcleo arduino:avr).
# En ejecución el servidor la lanza con --network none, --read-only, usuario 65534 y límites.
#
# Construcción (la hace quien administra el servidor, con autorización):
#   docker build -t robotics-academy/arduino-sandbox infra/arduino-sandbox
#   docker image inspect --format '{{index .RepoDigests 0}}' robotics-academy/arduino-sandbox
# y se copia el digest en ARDUINO_SANDBOX_IMAGE=nombre@sha256:...
#
# Estado: archivo preparado, NO construido ni probado en el equipo de desarrollo (no hay Docker).
# Para usarlo desde el sitio en Vercel: infra/compile-service/README.md.
FROM debian:bookworm-slim

ARG ARDUINO_CLI_VERSION=1.1.1
ARG AVR_CORE_VERSION=1.8.6

RUN apt-get update \
 && apt-get install -y --no-install-recommends ca-certificates curl \
 && curl -fsSL "https://downloads.arduino.cc/arduino-cli/arduino-cli_${ARDUINO_CLI_VERSION}_Linux_64bit.tar.gz" -o /tmp/cli.tgz \
 && tar -xzf /tmp/cli.tgz -C /usr/local/bin arduino-cli \
 && rm /tmp/cli.tgz \
 && apt-get purge -y curl && apt-get autoremove -y && rm -rf /var/lib/apt/lists/*

# Datos de arduino-cli fuera de HOME y en solo lectura en ejecución.
ENV ARDUINO_DIRECTORIES_DATA=/opt/arduino/data \
    ARDUINO_DIRECTORIES_USER=/opt/arduino/user \
    ARDUINO_DIRECTORIES_DOWNLOADS=/opt/arduino/downloads \
    ARDUINO_UPDATER_ENABLE_NOTIFICATION=false \
    ARDUINO_METRICS_ENABLED=false

RUN arduino-cli core update-index \
 && arduino-cli core install "arduino:avr@${AVR_CORE_VERSION}" \
 && rm -rf /opt/arduino/downloads \
 && chmod -R a+rX /opt/arduino

# En ejecución: usuario sin privilegios; cachés de compilación en el tmpfs /tmp.
ENV HOME=/tmp
USER 65534:65534
WORKDIR /tmp
