# Datos y metodología

## Datos de demostración

| Archivo | Campos | Contenido |
| --- | --- | --- |
| `datos/empleados.csv` | `id`, `nombre`, `departamento`, `rol` | 72 empleados ficticios de partida |
| `datos/mensajes.csv` | `id_mensaje`, `fecha_utc`, `emisor`, `receptor` | 7.263 mensajes directos sintéticos |
| `dist/datos.js` | `empleados`, `aristas`, `semanas`, `originales`, `mensajes` | 80 empleados y 7.975 mensajes tras añadir RR. HH. y sus interacciones simuladas |

La simulación usa una semilla fija para los mensajes añadidos. Los registros representan eventos de envío y contienen los identificadores, la fecha y los participantes. La jerarquía simulada añade el nivel, el cargo y el identificador de quien supervisa a cada persona. Hay ocho managers, incluida Dirección General, catorce mandos intermedios y cincuenta y ocho personas sin equipo a cargo. Dos adscripciones entre áreas permiten comprobar la exclusión de la línea de supervisión.

Cada arista guarda, por semana, los recuentos en ambos sentidos para una pareja de personas. La ventana de la demostración empieza el 7 de septiembre de 2026 y dura ocho semanas.

## Métricas

| Métrica | Criterio |
| --- | --- |
| Vínculo observado | Al menos un mensaje en la pareja durante el periodo seleccionado |
| Vínculo recurrente | Mensajes en ambos sentidos durante el periodo, con actividad de la pareja en al menos tres semanas distintas |
| Contacto externo | Persona distinta de otro departamento con un vínculo válido según el filtro |
| Contacto transversal | Contacto externo fuera de la línea de supervisión directa o indirecta en ambos sentidos |
| Equipo directo y total | Personas que reportan directamente y, en el total, también todos los niveles inferiores |
| Diferencia frente a pares | Número de contactos transversales de la persona menos la mediana de sus pares |

El grupo de referencia excluye a la propia persona y a Dirección General. Se usa el mismo nivel y tramo de tamaño de equipo si hay al menos tres pares. Si el tramo es demasiado pequeño se usa el nivel completo. Si siguen faltando pares, la tabla muestra «Sin referencia».

El grafo 3D agrupa espacialmente a las personas por departamento. La posición dentro del grupo organiza los puntos para facilitar la exploración. El tamaño del nodo representa la métrica elegida y las líneas indican vínculos. Los datos pueden servir para formular hipótesis sobre colaboración. Para evaluar productividad harían falta datos de resultados del trabajo.
