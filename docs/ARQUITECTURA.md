# Arquitectura

## Principios

1. **La UI no sabe de protocolos.** Las pantallas hablan con el store; el store habla con
   adaptadores. Un protocolo nuevo no debe añadir condicionales en las pantallas.
2. **Todo falla de forma visible.** Cada comando devuelve `{ ok, message? }`. Si falla, se
   revierte el estado optimista y se muestra un toast.
3. **El modo demo es ciudadano de primera.** Permite probar la app completa sin hardware y
   sin conexión.
4. **Nada de magia propietaria.** Solo protocolos públicos documentados (ECP, DIAL, Hue API
   v1, BLE estándar).

## Flujo de datos

```
Pantalla
  └─ useAppStore (zustand + persist)
       └─ services/adapters.sendCommand(device, command)
            ├─ roku.ts        HTTP ECP :8060
            ├─ hue.ts         HTTP Hue API v1
            ├─ chromecast.ts  HTTP DIAL :8008
            └─ demo.ts        latencia simulada

Pantalla de alta
  └─ services/discovery
       ├─ http.ts  escaneo /24 → Roku / Chromecast / Hue
       └─ ble.ts   react-native-ble-plx (development build)
```

## Modelo

`src/domain/types.ts`

- `Device`: identidad, cuarto, tipo, protocolo, host, estado, capacidades y metadata.
- `Capability`: lo que la UI puede mostrar (`power`, `volume`, `brightness`, `remote`…).
- `Command`: intención abstracta (`power`, `key`, `launch`, `wake`…).
- `Scene`: lista de acciones declarativas sobre dispositivos.
- `DiscoveredDevice`: resultado de descubrimiento antes de guardarse.

## Store

`src/store/useAppStore.ts` usa **zustand** con `persist` sobre AsyncStorage.

- Actualizaciones optimistas (`togglePower` cambia la UI antes de la red).
- Rollback automático si el adaptador falla.
- Registro de actividad acotado a 14 entradas.
- Hápticas respetando la preferencia del usuario.

## Descubrimiento

`scanLocalNetwork` obtiene la IP con `expo-network`, calcula la subred `/24` y prueba en
paralelo (36 hosts a la vez, timeout 650 ms):

| Puerto | Señal | Resultado |
| --- | --- | --- |
| 8060 `/query/device-info` | XML con `<device-info>` | Roku TV |
| 8008 `/ssdp/device-desc.xml` | `Chromecast` / `Google Cast` | Chromecast |
| 80 `/description.xml` | `Philips` / `hue` | Puente Hue |

El escaneo se puede cancelar con `isCancelled()` y reporta progreso a la UI.

## Añadir un protocolo

1. Crea `src/services/adapters/miProtocolo.ts` con una función que reciba `Command` y
   devuelva `CommandResult`.
2. Añade el caso en `sendCommand` (`services/adapters/index.ts`).
3. Extiende el union `Protocol` y, si aplica, `Capability`.
4. Añade el descubrimiento en `services/discovery/http.ts` si responde en la red local.
5. No toques las pantallas: ya leen `capabilities`.

## Rendimiento

- Listas pequeñas con `ScrollView`; para catálogos grandes migrar a `FlashList`.
- Animaciones con `Animated` nativo (`useNativeDriver` cuando aplica).
- Sin librerías de estado adicionales ni re-renders globales: selectores atómicos de zustand.
- Fuentes cargadas una vez en el layout raíz, con splash hasta que estén listas.

## Seguridad y permisos

- Solo red local; no hay telemetría ni backend.
- `usesCleartextTraffic` está habilitado porque Roku/Hue usan HTTP en LAN.
- Permisos Android: red, Wi-Fi, Bluetooth scan/connect y ubicación (necesaria para BLE en
  versiones antiguas).
- Nunca se almacenan credenciales de terceros; el `username` de Hue se guarda localmente.
