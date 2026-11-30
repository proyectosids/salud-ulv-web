<!-- Actualizado 2026-11-29 según lo implementado: filtros, orden, detalle con clasificación, exportación, reglas y observaciones. -->

# UC-301: Consultar datos antropométricos de usuarios

## Requerimientos
Funcionales
* El administrador puede consultar los datos antropométricos de los usuarios
* El administrador puede buscar un datos por matrícula o nombre de usuario
* El administrador puede filtrar los datos por vicerrectoria o área de trabajo o departamento específico, tipo de miembro y género
* El administrador puede ordenar el listado por cualquiera de sus datos
* El administrador puede ver el numero todal de registros y de personas
* El administrador puede visualizar la matrícula, nombre completo, género, edad, altura, peso, smm, masa de grasa, porcentaje de grasa, imc, icc, fecha de registro
* El administrador puede ver el detalle de un registro, con la clasificación Bajo, Normal o Alto, y de ahí la evolución de la persona
* El administrador puede exportar los registros con los filtros elegidos

No funcionales
* Los datos deben ser consultados en menos de 2 segundos
* El listado debe actualizarse de forma automatica al buscar un usuario y al estar vacio

Condicionales
* Lo indicado en CLAUDE.md
* Guiarse de lo hecho en la sección usuarios
* Agrega el listado de antropometría en la exportación de datos

<!-- ## Modelos
* Guiarse de los modelos de la API y Web -->


## Objetivo
El administrador puede consultar los datos antropométricos de los usuarios

## Actor primario
Administrador

## Precondiciones
* El administrador esta autenticado
* Existen registros antropométricos

## Flujo normal 
1. El administrador se dirige a la sección de antropometría
2. El sistema muestra el listado de datos, del más reciente al más antiguo
3. El administrador filtra usuarios por atributo específico y su orden de listado
4. El administrador busca un usuario específico
5. El administrador filtra usuarios por grupo específico
6. El administrador presiona un registro y el sistema muestra su detalle


## Flujos alternos
En paso 2, si los datos no pueden listarse
* El sistema muestra un mensaje de lista vacia o error, con la opción de reintentar

En paso 4, si el usuario no existe
* El sistema muestra un mensaje de que el usuario no existe

En paso 4, si el usuario existe pero no cumple los filtros
* El sistema lo informa



## Postcondiciones
En éxito
* El administrador observa el listado de datos antropométricos
En fallo
* El administrador no observa los datos
* El sistema presenta un mensaje de error de consulta

## Reglas de negocio
* El administrador observa, no puede hacer cambios a los datos
* La clasificación usa los mismos rangos de la aplicación móvil según el género; sin género registrado no se clasifica
* Los registros sin datos avanzados muestran 'Sin dato' en ellos

## Observaciones
* Si se escribe una matrícula exacta, solo se muestra esa persona
* El listado muestra 10 registros por página
