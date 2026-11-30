<!-- Actualizado 2026-11-29 según lo implementado: secciones disponibles, tipo de valores, flujo con vista previa y observaciones. -->

# UC-601: Exportación de datos

## Requerimientos
Funcionales
* El administrador puede exportar datos en un formato csv, xlsx, pdf
* El administrador puede elgir exportar todos los datos o solo especificos
* Los datos incluyen lo mostrado en el sitio web
* El administrador puede exportar datos de las diferentes categorias o secciones de datos: Usuarios, Antropometría, Actividad física y Grupos
* El administrador puede elegir los valores como se ven en la web o como están en la base de datos
* En Usuarios, el administrador puede exportar la lista o las estadísticas

No funcionales
* Los datos exportados deben estar integros como en la base de datos
* Los archivos deben ser exportados de manera segura

Condicionales
* Lo indicado en CLAUDE.md
* El archivo se descarga y guarda de forma automatica
* Pueden exportarse datos de la sección que el administrador esta consultando, conservando sus filtros

<!-- ## Modelos
* Guiarse de los modelos de la API -->


## Objetivo
El administrador puede exportar datos del sitio web

## Actor primario
Administrador

## Precondiciones
* El administrador esta autenticado
* Existen datos a exportar


## Flujo normal 
1. El administrador presiona la opción 'exportar' (en el menú o en la sección que consulta)
2. El sistema muestra las secciones disponibles
3. El administrador elige que sección exportar
4. El sistema presenta la serie de datos disponibles en la sección elegida
5. El administrador elige cuales datos o todos los disponibles, con filtros y columnas
6. El administrador selecciona el tipo de archivo a exportar
7. El sistema muestra una vista previa del archivo
8. EL administrador oprime 'descargar'
9. El sistema descarga el archivo en la maquina local del administrador
10. El sistema presenta una confirmacion de descarga


## Flujos alternos
En paso 1, si no existen datos a exportar
* El sistema muestra un mensaje que no hay datos a exportar

En paso 5, si no se elige ninguna columna o apartado
* El sistema pide elegir al menos uno

En paso 9, si hay un error de descarga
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
* El sistema avisa que el archivo contiene datos personales y debe guardarse de forma segura

## Observaciones
* La vista previa muestra las primeras filas; el archivo incluye todas
* En Antropometría y Actividad física se exportan los registros; las estadísticas en Usuarios, Grupos y la página de un usuario
* Las gráficas se exportan desde la misma pantalla (UC_602_exportGraphs)
