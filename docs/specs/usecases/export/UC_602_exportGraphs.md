<!-- Actualizado 2026-11-29 según lo implementado: secciones con gráficas, descarga de datos, gráficas o ambos, y observaciones. -->

# UC-602: Exportación de gráficas

## Estado
Implementado junto con UC_601_exportData, en la misma pantalla de exportación.

## Requerimientos
Funcionales
* El administrador puede exportar graficas en un formato pdf o png
* El administrador puede elegir el tipo de grafica a exportar
* El administrador puede exportar multiples graficas
* El administrador puede elegir que datos específicos graficar en base a la sección elegida
* El administrador puede exportar datos de las diferentes categorias o secciones de datos: Usuarios, Antropometría, Actividad física y Grupos
* El administrador puede elegir descargar datos, gráficas o ambos
* En Grupos, el administrador puede exportar un grupo o la comparación de grupos, y elegir si van solo los datos o también las estadísticas
* El administrador puede exportar los datos y gráficas de un solo usuario

No funcionales
* Los datos exportados deben estar integros como en la base de datos
* Los archivos deben ser exportados de manera segura

Condicionales
* Lo indicado en CLAUDE.md
* El archivo se descarga y guarda de forma automatica
* Pueden exportarse las gráficas de la sección que el administrador esta consultando
* Unir esta funcionalidad a UC_601_exportData.md

<!-- ## Modelos
* Guiarse de los modelos de la API -->


## Objetivo
El administrador puede exportar graficas del sitio web

## Actor primario
Administrador

## Precondiciones
* El administrador esta autenticado
* Existen datos a exportar


## Flujo normal 
1. El administrador presiona la opción 'exportar' (en el menú o en la parte de arriba de la sección que consulta)
2. El sistema muestra las secciones disponibles
3. El administrador elige que sección exportar
4. El sistema presenta la serie de datos disponibles en la sección elegida
5. El administrador elige cuales datos o todos los disponibles
6. El administrador elige si descarga datos, gráficas o ambos
7. El administrador elige los datos a graficar y los tipos de grafica
8. El administrador selecciona el tipo de archivo a exportar
9. El sistema muestra una vista previa del archivo
10. EL administrador oprime 'descargar'
11. El sistema descarga el archivo en la maquina local del administrador
12. El sistema presenta una confirmacion de descarga


## Flujo alterno
En paso 1, si no existen datos a exportar
* El sistema muestra un mensaje que no hay datos a graficar

En paso 7, si no se elige ningún dato o tipo de grafica
* El sistema pide elegir al menos uno

En paso 10, si hay un error de descarga
* El sistema no descarga el archivo
* El sistema muestra un mensaje de error, con la opción de reintentar

## Postcondiciones
En éxito
* El archivo es guardado en la maquina local del administrador
En fallo
* El archivo no es descargado

## Reglas de negocio
* Solo el administrador puede descargar datos
* Los datos no pueden ser modificados

## Observaciones
* Si los datos y las gráficas se piden en PDF, salen en un solo reporte; en otro caso, en archivos separados
* En PNG sale una imagen por gráfica y en CSV un archivo por tabla; el navegador puede pedir permiso para descargar varios
* Las gráficas exportadas se dibujan siempre en tema claro
* La vista previa muestra las primeras gráficas, con opción de verlas todas
* Las gráficas de la evolución que aparece al buscar a una sola persona se exportan desde la página del usuario
* La prueba de chi cuadrada no se exporta
