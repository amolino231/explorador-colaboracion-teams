# Explorador de colaboración de Teams

El **Explorador de colaboración de Teams** es una aplicación web local para visualizar cómo se relacionan las personas dentro de una organización. Permite explorar la red en 3D, ver qué departamentos se comunican entre sí e identificar a las personas que actúan como puente entre áreas. Los filtros por cargo, tamaño de equipo y periodo ayudan a comparar perfiles similares y a distinguir los vínculos que van más allá de la línea de supervisión.

La aplicación funciona sin conexión e incluye un caso simulado con 80 empleados, siete departamentos y 7.975 mensajes a lo largo de ocho semanas.

<img width="1211" height="937" alt="git" src="https://github.com/user-attachments/assets/9bea84ea-2c6f-4d13-9092-30a09bcdb7ee" />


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

**¿Quién conecta departamentos que apenas se comunican entre sí? ¿Qué personas colaboran fuera de su equipo y destacan frente a otras con responsabilidades similares?** El Explorador de colaboración de Teams convierte las interacciones entre empleados en un grafo 3D interactivo. Combina la red de contactos con el organigrama para distinguir los vínculos dentro del equipo de los que cruzan departamentos y quedan fuera de la línea de supervisión.

La herramienta sirve para orientar un diagnóstico de colaboración, identificar posibles dependencias de personas clave y formular preguntas para contrastar con los equipos. El repositorio incluye una demostración que funciona en local con 80 empleados ficticios, siete departamentos y 7.975 mensajes sintéticos a lo largo de ocho semanas. Los datos de esta simulación pueden ser reemplazados por datos reales corporativos.
