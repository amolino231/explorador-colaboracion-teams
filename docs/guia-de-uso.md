# Explorador de colaboración de Teams

## Abrir en local

1. Descomprime el ZIP.
2. Abre `Abrir_Explorador_Teams.html` en Chrome, Firefox, Edge o Safari con JavaScript habilitado. Usa el navegador para ejecutar el panel.
3. Prueba **Origen → Ventas** y **Destino → RR. HH.**, o pulsa una celda del mapa de calor para cambiar de cruce.

La aplicación funciona sin conexión en el navegador. El HTML incluye el código y los datos de la simulación y se puede mover por separado. No requiere instalación, Python, un servidor ni iniciar sesión.

Incluye los filtros de origen, destino, periodo y recurrencia. El ranking se puede ordenar por contactos distintos, áreas externas alcanzadas o mensajes. La tendencia semanal, las barras, el mapa de calor y el grafo responden a las selecciones.

## Red 3D de toda la empresa

- Arrastra el grafo con el dedo o el ratón para girarlo. También puedes usar las flechas del teclado al enfocar el lienzo, los botones **−** y **+** para ajustar el zoom y **Restablecer vista** para regresar al ángulo inicial.
- Se muestran los 80 empleados. El color y la posición inicial agrupan por departamento. La leyenda identifica las siete áreas. Las líneas representan vínculos, con una línea por pareja de personas.
- El tamaño mide por defecto **contactos transversales**. Puedes cambiarlo a todos los contactos externos distintos o a mensajes externos enviados y recibidos. Un nodo sin actividad en la métrica elegida conserva un tamaño mínimo para que siga siendo visible.
- Pulsa un nodo, un nombre del ranking o usa **Resaltar persona** para consultar el cargo, los subordinados directos y totales, los contactos y las áreas alcanzadas. El selector **Conexiones visibles** permite mostrar también los demás vínculos externos o los internos.
- La red global usa **Desde**, **Hasta** y **Vínculos** del panel. Los selectores **Origen** y **Destino** se aplican al análisis por departamentos.

### Filtros y ranking por cargo

- Filtra por **Manager**, **Mando intermedio** o **Sin equipo a cargo**, y por el número total de subordinados directos e indirectos. El grafo atenúa las personas que quedan fuera del ranking para mantener el contexto.
- Un **contacto transversal** es una persona distinta de otro departamento con la que existe un vínculo dentro del periodo y que queda fuera de la línea jerárquica en ambos sentidos. La simulación incluye adscripciones cruzadas para distinguir los contactos externos de los transversales.
- Ordena por volumen de contactos transversales o por diferencia respecto a la **mediana de otros empleados del mismo nivel y tramo de equipo**. Si hay menos de tres pares en ese tramo, la tabla indica que se usa el nivel completo. La referencia se mantiene al cambiar los filtros del ranking.
- **Dirección General** permanece en el grafo y se excluye del ranking por defecto. Puedes incluirla para inspeccionar sus datos. Su posición jerárquica única carece de referencia de pares.

La diferencia frente a pares es descriptiva. Para medir productividad harían falta datos de resultados del trabajo.

## Código y simulación

- `datos/` incluye los CSV originales de 72 empleados y 7.263 mensajes 1:1.
- `preparar_datos.py` reproduce la ampliación sintética de Recursos Humanos y genera `dist/datos.js` con los 80 empleados y 7.975 mensajes de la versión actual.
- `dist/` contiene el HTML, CSS y JavaScript del panel para editar.
- `crear_version_local.py` empaqueta esos recursos en el HTML autónomo.

Para regenerar la aplicación desde esta carpeta con **Python 3.10 o posterior** y sin paquetes adicionales:

```bash
python preparar_datos.py
python crear_version_local.py
```

En algunos equipos el comando es `python3` o `py`.

Los datos son enteramente ficticios. El filtro recurrente exige reciprocidad en el periodo seleccionado y actividad en un mínimo de tres semanas distintas. En el ranking, los mensajes de una persona suman los enviados y los recibidos. En los totales por cruce cada mensaje se cuenta una sola vez.
