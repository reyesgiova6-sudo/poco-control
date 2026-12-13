# Changelog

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
