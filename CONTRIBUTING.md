# Contribuir

Para proponer un cambio, abre una incidencia con el caso de uso o envía una pull request con un cambio acotado y una explicación de cómo lo comprobaste.

1. Edita el código en `dist/` o los scripts Python, según corresponda. Edita los CSV solo con datos sintéticos.
2. Ejecuta `python3 preparar_datos.py` y `python3 crear_version_local.py`. Incluye los archivos regenerados cuando cambien.
3. Ejecuta `node --test` y abre el HTML autónomo en el navegador. Si tocaste la interfaz, comprueba los filtros del grafo y una selección de persona.
4. Si informas de un error, incluye navegador, sistema operativo, filtros seleccionados y pasos para reproducirlo. Adjunta un ejemplo sintético si necesitas mostrar datos.

Antes de compartir cambios, comprueba que no contienen credenciales, conversaciones ni información de empleados reales.
