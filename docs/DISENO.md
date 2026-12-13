# Diseño

## Dirección visual

**"Control center premium, no dashboard corporativo."** Fondo casi negro, superficies
elevadas con bordes de 1 px, un único acento amarillo Poco y tipografía geométrica con
números tabulares. La información importante se ve de un vistazo; los controles se
descubren al tocar.

## Tokens

Definidos en `src/theme/index.ts`.

| Token | Valor | Uso |
| --- | --- | --- |
| `bg` | `#08090B` | Fondo global |
| `surface` | `#12151B` | Tarjetas |
| `surfaceHigh` | `#191D25` | Controles elevados |
| `accent` | `#FFD60A` | Acción primaria, estado activo |
| `success` | `#5BE49B` | En línea |
| `danger` | `#FF7A6B` | Errores y acciones destructivas |
| `text` | `#F4F5F7` | Texto principal |
| `textMuted` | `#9AA0AB` | Texto secundario |
| `textFaint` | `#686E79` | Metadatos |

Espaciado en múltiplos de 4. Radios: 10 / 14 / 20 / 26 / 32 / pill.

## Tipografía

- **Manrope** para títulos, números y la marca (600/700/800).
- **Inter** para cuerpo y controles (400/500/600).
- Escala: display 34, h1 27, h2 21, h3 16, body 14.5, caption 12.5, label 10.5.

## Componentes

- `Screen`: safe area + scroll + padding inferior para la barra flotante.
- `Card`: superficie base con borde sutil.
- `Toggle`: switch animado de 50×30 con track amarillo.
- `Slider`: track de 6 px, thumb blanco con halo del color del dispositivo; soporta
  lector de pantalla con acciones increment/decrement.
- `DeviceCard` / `DeviceRow`: dos densidades para el mismo modelo.
- `SceneCard`: variante compacta (carrusel) y ancha (lista).
- `ScanRadar`: tres anillos animados con `Animated` nativo.
- `ToastHost`: feedback no bloqueante, se descarta al tocar.

## Reglas de interacción

1. Toda acción responde en menos de 100 ms visualmente (optimista).
2. Si la red falla, el estado se revierte y se explica el motivo.
3. Los controles deshabilitados se atenúan al 40 %, nunca desaparecen.
4. Los estados nunca dependen solo del color: siempre hay texto o icono.
5. Área táctil mínima de 44×44.
6. Hápticas ligeras en toggles, teclas del control remoto y escenas.

## Accesibilidad

- `accessibilityRole`, `accessibilityLabel` y `accessibilityState` en controles.
- Sliders con `accessibilityValue` y acciones de accesibilidad.
- Contraste de texto principal > 12:1 sobre el fondo.
- Soporte de escalado de fuente nativo (no se fijan `allowFontScaling={false}`).

## Motion

- Duraciones 180–320 ms, curvas spring suaves.
- El radar solo anima mientras se escanea (ahorro de batería).
- El toast entra desde arriba con spring y se va al expirar o al tocar.
