<!-- Actualizado 2026-11-29 según lo implementado: filtros, orden, detalle de usuario, estadísticas y exportación. El título decía UC-001. -->

# UC-201: Consultar usuarios

## Requerimientos
Funcionales
* El administrador puede consultar la información de los usuarios
* El administrador peude buscar un usuario por matrícula o nombre
* El administrador puede filtrar a los usuarios por vicerrectoria o área de trabajo o departamento específico, tipo de miembro y género
* El administrador puede ordenar el listado por cualquiera de sus datos
* El administrador puede ver el numero todal de usuarios de la app
* El administrador puede visualizar la matrícula, nombre completo, género, edad, fecha de nacimiento, rol de miembro (estudiante o empleado), nombre de grupo ULV al que pertenece y fecha de registro 
* El administrador puede ver el detalle de un usuario y entrar a su página (UC_202_specUserData)
* El sistema muestra por graficas de barras y de dona la cantidad de usuarios por grupo
* El sistema muestra en recuadros la media y mediana de edad y la cantidad de estudiantes, empleados, femenino y masculino
* EL sistema presenta una tabla que contiene estadisticas de los atributos de todos los usuarios, dentro de las estadísticas avanzadas
* El administrador puede exportar el listado con los filtros elegidos (UC_601_exportData)

No funcionales
* Los datos deben ser consultados en menos de 2 segundos
* El listado debe actualizarse de forma automatica al buscar un usuario. y al estar vacio

Condicionales
* Lo indicado en CLAUDE.md

## Modelos
* Guiarse de los modelos de la API y Web


## Objetivo
El administrador puede consultar la información de todos los usuarios registrados

## Actor primario
Administrador

## Precondiciones
* El administrador esta autenticado


## Flujo normal 
1. El administrador se dirige a la sección de Usuarios
2. El sistema muestra el listado de usuarios
3. El administrador filtra usuarios por atributo específico y su orden de listado
4. El administrador busca un usuario específico
5. El administrador filtra usuarios por grupo específico
6. El sistema presenta las graficas de barras y de dona
7. El administrador presiona 'Ver estadísticas avanzadas' y el sistema muestra una tabla de los atributos de los usuarios


## Flujos alternos
En paso 2, si los usuario no pueden listarse
* El sistema muestra un mensaje de lista vacia o error, con la opción de reintentar

En paso 4, si el usuario no existe
* El sistema muestra un mensaje de que el usuario no existe

En paso 4, si el usuario existe pero no cumple los filtros
* El sistema lo informa

En paso 6 y 7, si los datos no estan disponibles
* El sistema no grafica nada
* El sistema muestra un mensaje de error



## Postcondiciones
En éxito
* El administrador observa el listado de usuarios y sus datos
En fallo
* El administrador no observa los datos
* El sistema presenta un mensaje de error de consulta

## Reglas de negocio
* El administrador observa, no puede hacer cambios a los datos
* Las gráficas y estadísticas toman en cuenta los filtros, pero no la búsqueda

## Observaciones
* El listado muestra 10 usuarios por página
* Las estadísticas avanzadas incluyen gráficas de la edad y de los registros por mes, y una tabla de la edad por género y tipo de miembro
