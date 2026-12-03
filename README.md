# Explorador de colaboración de Teams

Aplicación web local para explorar cómo se conectan personas, equipos y departamentos en una organización simulada. Incluye **80 empleados ficticios, siete departamentos y 7.975 mensajes sintéticos** a lo largo de ocho semanas.

## Inicio rápido

1. Descarga y descomprime el proyecto.
2. Abre [Abrir_Explorador_Teams.html](Abrir_Explorador_Teams.html) directamente en un navegador con JavaScript habilitado. Funciona sin conexión y sin instalar dependencias.
3. En **Red 3D de toda la empresa**, selecciona **Mando intermedio**, **1–3 personas** y **Mayor diferencia frente a sus pares**. Selecciona a **Lucía Vega** para ver sus 22 contactos transversales frente a una mediana de 2 entre siete pares.

El panel también permite analizar cruces entre departamentos, ver el mapa de calor, consultar tendencias semanales y explorar la red individual. El análisis transversal distingue los vínculos entre áreas que quedan fuera de la línea de supervisión.

[Guía de uso](docs/guia-de-uso.md) · [Datos y metodología](docs/metodologia.md) · [Cómo contribuir](CONTRIBUTING.md)

## Desarrollo

Se necesita **Python 3.10 o posterior** para regenerar el panel y **Node.js 22 o posterior** para ejecutar las comprobaciones. Ambos procesos usan únicamente sus bibliotecas estándar.

```bash
python3 preparar_datos.py
python3 crear_version_local.py
node --test
```

En Windows puedes usar `py -3` en lugar de `python3`.

| Ruta | Contenido |
| --- | --- |
| `datos/` | CSV sintéticos de partida |
| `dist/` | HTML, CSS y JavaScript editables. `dist/datos.js` se genera desde los CSV y la simulación |
| `preparar_datos.py` | Amplía los datos sintéticos, construye la jerarquía y agrega los vínculos por semana |
| `crear_version_local.py` | Integra el código y los datos en un HTML autónomo |
| `tests/` | Comprobaciones del modelo, la simulación y el paquete autónomo |

## Alcance

La aplicación usa datos de demostración y funciona de forma autónoma. Está pensada para explorar patrones de comunicación, sin conexión con Microsoft Teams. La comparación con pares es descriptiva y el volumen de contactos por sí solo no mide productividad.
