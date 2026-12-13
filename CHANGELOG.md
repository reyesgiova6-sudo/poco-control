# Changelog

## 0.3.0 — 2026-12-13

### Corregido

- **IR funcional**: se agregó el permiso `TRANSMIT_IR`; antes el hardware detectaba
  el emisor pero Android bloqueaba la transmisión.
- **Controles falsos eliminados**: si un protocolo no tiene control implementado, el
  detalle muestra “Sin control disponible” y no un D-pad que no hace nada.
- **LG**: se oculta el control hasta vincular la TV y se muestra el emparejamiento.

### Añadido

- **Control real de LG webOS** por WebSocket: emparejamiento con confirmación en la TV,
  power, volumen, mute, canales, D-pad, Home, Back, Play/Pausa.
- **Control remoto IR completo**: códigos NEC para LG y Samsung, power, entrada,
  volumen, canales, mute, D-pad, Home, Back, Play/Pausa y selección de marca.
- **Control remoto rediseñado** con rockers de volumen/canal y botones de utilidades.

## 0.2.0 — 2026-12-13

### Corregido

- **IR real por hardware**: se consulta `ConsumerIrManager.hasIrEmitter()` en un módulo
  nativo; ya no se adivina por modelo. Incluye frecuencias soportadas y pulso de prueba.
- **Descubrimiento de red nativo**: SSDP (multicast) + escaneo TCP de puertos en toda la
  subred, en lugar de solo tres peticiones HTTP. Detecta Samsung, LG, Android TV, Sonos,
  PC, Home Assistant, Roku, Chromecast y Hue.
- **Diagnóstico de red** en la pantalla de alta: IP, puerta de enlace, prefijo y método.
- **Deduplicación por IP** al añadir dispositivos y nombres actualizados al enriquecer.

### Añadido

- Módulo local `modules/poco-native` con IR, red y SSDP.
- Pantalla de detalle para dispositivos detectados sin control: explica el estado.
- Permiso `CHANGE_WIFI_MULTICAST_STATE` para recepción SSDP fiable.

## 0.1.0 — 2026-12-13

Primera entrega pública.

### Añadido

- App Expo + React Native con Expo Router y TypeScript estricto.
- Sistema de diseño oscuro: tokens, tipografía Manrope/Inter, tarjetas, sliders,
  toggles, toasts y radar de escaneo.
- Pantallas: Inicio, Dispositivos, Escenas, Ajustes, Detalle y Añadir.
- Descubrimiento real en LAN para Roku (8060), Chromecast (8008) y Hue (80).
- Adaptadores reales: Roku ECP, Philips Hue API v1 y DIAL de Chromecast.
- Escaneo BLE con `react-native-ble-plx` (development build).
- Detección honesta de IR y control virtual cuando no hay emisor.
- Escenas, favoritos, actividad reciente y persistencia con AsyncStorage.
- Modo demo para explorar la app sin hardware.
- CI con typecheck y lint; perfiles de Expo Build para APK.

### Limitaciones conocidas

- Control de PC y Android TV aún simulados.
- Chromecast sin CASTV2 (solo lanzar apps por DIAL).
- IR no emite sin módulo nativo.
