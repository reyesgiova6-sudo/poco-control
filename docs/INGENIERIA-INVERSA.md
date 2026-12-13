# Ingeniería inversa y REA

## Objetivo

Entender **cómo funciona una app de control** (protocolos, endpoints, UUIDs, códigos IR)
para construir una implementación propia e interoperable. No se redistribuye código,
recursos ni credenciales de la app analizada.

> Analiza solo aplicaciones que sean tuyas o cuyo análisis permita la ley en tu país.
> Eludir DRM, licencias o medidas técnicas puede ser ilegal.

## Pipeline para un APK

```bash
# 1. Decompilar bytecode a Java legible
jadx -d salida/ app.apk

# 2. Recursos, manifiesto y configuración
apktool d app.apk -o salida-recursos/

# 3. Buscar pistas
grep -R "http://\|https://" salida/ | sort -u
grep -R "UUID\|0000" salida/ | head -50
grep -R "ir\|infrared\|ConsumerIr" salida-recursos/AndroidManifest.xml
```

Qué buscar:

| Pista | Dónde | Para qué |
| --- | --- | --- |
| Endpoints HTTP | strings y clases `*Api*` | replicar descubrimiento/control |
| Puertos y SSDP | constantes, `MulticastSocket` | encontrar TVs y bridges |
| UUIDs BLE | `BluetoothGatt` | servicios/características de bocinas |
| Códigos IR | arrays de enteros, assets | patrones de 38 kHz |
| Modelo de datos | `Room`, `Device`, `Scene` | inspiración de UX, no copia |

## Pipeline para Electron/JS con REA

El repo incluye `rea-tool` (paquete `rea-agents`) para analizar aplicaciones Electron/JS.
El flujo usado en proyectos anteriores:

```bash
cd rea-tool
npm install
node extract.mjs   # extrae canales IPC y protocolos del bundle
```

Pasos recomendados:

1. Obtén el bundle de producción (`app.asar` → `asar extract`).
2. Ejecuta REA sobre el árbol y conserva el `Evidence` generado.
3. Extrae canales IPC y protocolos con `extract.mjs`.
4. Documenta contratos (request/response) antes de implementar.

REA reconstruye el grafo de la aplicación y los límites con Electron; no está pensado para
Dalvik/ART, por eso los APK van por `jadx`/`apktool`.

## Cómo lo aplicamos a Poco Control

En esta versión partimos de cero para no arrastrar deuda de una app ajena. La capa de
adaptadores está diseñada para que los hallazgos del análisis se traduzcan en módulos:

- Un endpoint nuevo → nuevo adaptador en `services/adapters/`.
- Un UUID BLE → nueva función en `services/discovery/ble.ts`.
- Un protocolo de TV → `Protocol` + capacidades + adaptador.

## Registro de hallazgos (plantilla)

```md
### Dispositivo / app analizada
- Nombre:
- Versión:
- Fuente (APK propio / bundle):

### Protocolo
- Transporte:
- Puerto:
- Descubrimiento:
- Autenticación:

### Comandos
| Acción | Request | Respuesta | Notas |
| --- | --- | --- | --- |

### Evidencia
- Archivo/línea:
- Captura de red:
```

## Siguiente fase

1. Elegir la app de referencia (APK propio instalado en el Poco).
2. Extraer manifiesto y permisos para confirmar soporte IR/BLE.
3. Documentar 3–5 comandos clave.
4. Implementarlos como adaptadores con pruebas manuales en la misma Wi-Fi.
