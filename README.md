# Poco Control

**Tu casa, bajo control desde tu Poco.**

Hub de control para Android construido con Expo + React Native. Reúne TV, Chromecast,
luces Hue, PC y dispositivos Bluetooth en una sola interfaz oscura, rápida y pensada
para usarse con una mano.

> Estado: **v0.3.0 (MVP funcional)**. La app funciona hoy con dispositivos demo y con
> descubrimiento real por SSDP + TCP. El control real está implementado para Roku, Hue,
> LG webOS, Chromecast (DIAL) y televisores por IR (LG/Samsung).

![Poco Control](docs/screenshots/home.jpg)

## Descargar APK

Cada tag `v*` publica un **GitHub Release con APK instalable** (workflow `Release APK`):

**https://github.com/reyesgiova6-sudo/poco-control/releases**

Descarga el `.apk`, ábrelo en tu Poco y permite instalar apps desconocidas cuando Android
lo solicite.

## Lo que ya hace

- **Interfaz pulida**: tema oscuro, tipografía Manrope + Inter, tarjetas con degradado,
  barra de navegación flotante, hápticas y animaciones nativas.
- **Descubrimiento en la red local**: SSDP + escaneo TCP de puertos. Detecta:
  - TVs Roku (ECP, puerto 8060).
  - Chromecast / Google TV (DIAL, puerto 8008).
  - Puentes Philips Hue (`description.xml`).
  - Samsung Tizen (8001), LG webOS (3000), Android TV (6466).
  - PC con escritorio remoto/SMB/ADB, Sonos y Home Assistant.
- **Control real**:
  - Roku: encendido, volumen, canales, D-pad, Home, Back, Play/Pause.
  - Hue: encendido, brillo y vinculación con el botón físico del puente.
  - LG webOS: emparejamiento con la TV, power, volumen, mute, canales, D-pad, Home,
    Back y Play/Pausa por WebSocket.
  - Chromecast: lanzar YouTube, Netflix y Spotify por DIAL.
  - IR: control completo con códigos NEC para LG y Samsung.
- **Escenas**: Cine en casa, Buenos días, Modo trabajo y Todo apagado.
- **Bluetooth LE**: escaneo de dispositivos cercanos mediante development build.
- **IR real**: consulta `ConsumerIrManager`, muestra si tu Poco tiene emisor y sus
  frecuencias, y controla TVs LG/Samsung con códigos NEC (power, volumen, canales,
  D-pad, Home, Back, Play/Pausa).
- **Modo demo**: dispositivos de ejemplo para explorar toda la app sin hardware.
- **Persistencia local** con AsyncStorage y registro de actividad.

## Capturas

| Inicio | Dispositivos | Escenas | Detalle |
| --- | --- | --- | --- |
| ![Inicio](docs/screenshots/home.jpg) | ![Dispositivos](docs/screenshots/devices.jpg) | ![Escenas](docs/screenshots/scenes.jpg) | ![Detalle](docs/screenshots/device.jpg) |

## Probar la app

### Requisitos

- Node.js 20+
- Android 10+ en tu Poco
- Wi-Fi y teléfono en la **misma red** para el descubrimiento

### Desarrollo

```bash
npm install
npx expo start
```

Escanea el QR con **Expo Go** para probar la interfaz, el modo demo y el descubrimiento
HTTP. Bluetooth LE necesita un development build.

### Development build (recomendado)

```bash
npx expo run:android
```

Esto compila el proyecto nativo con `react-native-ble-plx` y permisos de red/Bluetooth.
También puedes usar Expo Build:

```bash
npx eas-cli@latest build -p android --profile development
```

### APK para instalar en tu Poco

```bash
npx eas-cli@latest build -p android --profile preview
```

El perfil `preview` genera un APK de distribución interna. Cuando termine, descarga el
APK desde el enlace que imprime la CLI e instálalo en el teléfono.

## Cómo usarla

1. Abre la pestaña **Dispositivos** y pulsa **+**.
2. En **Red**, pulsa **Iniciar escaneo** y espera a que aparezcan tus equipos.
3. Añade un dispositivo y abre su detalle para controlarlo.
4. Crea rutinas con **Escenas** o usa los favoritos del inicio.
5. Si algo no aparece, agrégalo en **Manual** con su IP (ej. `192.168.1.40`).

## Limitaciones actuales (honestas)

- **IR**: hay control real para TVs LG y Samsung. Aire acondicionado y otras marcas
  necesitan su base de códigos específica (los aires suelen ser comandos de estado).
- **Chromecast**: se puede descubrir y lanzar apps por DIAL, pero volumen/transporte
  requieren CASTV2 (TLS + protobuf) y aún no están implementados.
- **Android TV / Samsung por red**: se detectan, pero el control remoto por protocolo
  queda pendiente. La app muestra “Sin control disponible” en vez de botones falsos.
- **LG por red**: requiere aceptar la solicitud de vinculación en la TV.
- **PC**: Wake-on-LAN requiere la MAC del equipo; el escaneo ya detecta PCs con RDP/SMB/ADB.
- **Bluetooth**: el escaneo funciona en development build; escribir características GATT
  para controlar audio es la siguiente iteración.
- **Matter / domótica**: solo Hue en esta versión.

## Arquitectura

```
src/
  app/                  Rutas de Expo Router
    (tabs)/             Inicio · Dispositivos · Escenas · Ajustes
    device/[id].tsx     Detalle y control por dispositivo
    add.tsx             Descubrimiento, alta manual, BLE e IR
  components/           UI reutilizable (tarjetas, sliders, toasts, radar…)
  domain/types.ts       Modelo de dispositivo, escenas, comandos
  services/
    adapters/           Roku, Hue, Chromecast, demo
    discovery/          SSDP + TCP nativo, respaldo HTTP y BLE
    ir.ts               Detección real de hardware IR
  store/useAppStore.ts  Estado global + persistencia
  theme/                Tokens de color, tipografía y espaciado
  data/seed.ts          Dispositivos y escenas demo

modules/
  poco-native/          Módulo Android: ConsumerIrManager, sockets y SSDP
```

Cada protocolo implementa la misma idea: `sendCommand(device, command) → CommandResult`.
Añadir un protocolo nuevo no toca la UI; solo se agrega un adaptador y se enruta en
`services/adapters/index.ts`.

Más detalle en [docs/ARQUITECTURA.md](docs/ARQUITECTURA.md) y
[docs/DISENO.md](docs/DISENO.md).

## Ingeniería inversa con REA

El plan original era analizar una app de referencia con **REA** y reconstruir su lógica.
En esta primera entrega construimos una base propia y documentamos el pipeline para
analizar un APK o un bundle Electron sin copiar código propietario:

- APK: `jadx` para decompilar, `apktool` para recursos y manifiesto.
- Electron/JS: REA + bundle de producción para reconstruir canales IPC y flujos.
- Objetivo: identificar endpoints, UUIDs BLE, códigos IR y formatos de red, no redistribuir
  la app analizada.

Guía completa: [docs/INGENIERIA-INVERSA.md](docs/INGENIERIA-INVERSA.md).

## Roadmap

- [ ] Control real de PC por Wake-on-LAN + ADB inalámbrico.
- [ ] Android TV / Google TV (protocolo remoto).
- [ ] Chromecast CASTV2 (volumen, play/pause, metadata).
- [ ] Escritura GATT para bocinas BLE.
- [ ] Editor de escenas y automatizaciones por hora/lugar.
- [ ] Módulo nativo IR para equipos compatibles.
- [ ] Widget de inicio y accesos rápidos.
- [ ] Integración Matter/Hue v2.

## Contribuir

1. Haz fork del repo.
2. Crea una rama: `git checkout -b feat/mi-mejora`.
3. Verifica antes de subir:

```bash
npm run typecheck
npm run lint
```

4. Abre un Pull Request describiendo el cambio y cómo lo probaste en tu teléfono.

## Licencia

MIT. Ver [LICENSE](LICENSE).

Hecho con cariño para el Poco de Giovanni.

