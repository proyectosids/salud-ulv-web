<!-- Actualizado 2026-11-29 según lo implementado: filtros, columnas por tipo, exportación y observaciones. La vista semanal quedó anotada como pendiente. -->

# UC-401: Consultar actividades físicas de usuarios

## Requerimientos
Funcionales
* El administrador puede consultar los datos de actividad física de los usuarios
* El administrador puede elegir el tipo de actividad: caminata, running o ciclismo
* El administrador puede buscar un dato por matrícula o nombre de usuario
* El administrador puede filtrar los datos por vicerrectoria o área de trabajo o departamento específico, tipo de miembro, género, periodo (desde y hasta) y, en caminata, modo de registro
* El administrador puede filtrar datos por atributo específico y orden del listado
* El administrador puede ver el numero total de registros
* El administrador puede visualizar en todos los tipos: matrícula, nombre completo, género, edad, tipo de miembro, grupo ULV, duración, distancia, calorías, ritmo promedio, elevación, cadencia promedio y frecuencia cardiaca y fecha de la actividad (o atributos especificos de la actividad)
* El administrador puede visualizar los atributos especificos: pasos, promedio de pasos y modo de registro (caminata); velocidad máxima y promedio (running y ciclismo); ascenso promedio por km (ciclismo)
* El administrador puede exportar las actividades con los filtros elegidos


No funcionales
* Los datos deben ser consultados en menos de 2 segundos
* El listado debe actualizarse de forma automatica al buscar un usuario y al estar vacio

Condicionales
* Lo indicado en CLAUDE.md
* Guiarse de lo hecho en la sección usuarios y antropometría
* Agrega el listado de actividades físicas en la exportación de datos

## Modelos
* Guiarse de los modelos de la API: activities.ts y las tablas de db_activities.sql (WalkActivities, RunningActivities, CyclingActivities)
* Cada registro es una actividad individual
* Unidades guardadas: duración en milisegundos, distancia y elevación en metros, ritmo en min/km, velocidad en m/s. Todo valor se muestra con su unidad


## Objetivo
El administrador puede consultar los datos de actividad física de los usuarios

## Actor primario
Administrador

## Precondiciones
* El administrador esta autenticado
* Existen registros de actividad física

## Flujo normal
1. El administrador se dirige a la sección de ejercicios
2. El sistema muestra el listado de datos
3. El administrador elige el tipo de actividad
4. El administrador filtra datos por atributo específico y su orden de listado
5. El administrador busca un usuario específico
6. El administrador filtra usuarios por grupo específico


## Flujos alternos
En paso 2, si los datos no pueden listarse
* El sistema muestra un mensaje de lista vacia o error, con la opción de reintentar

En paso 3, si no hay registros del tipo de actividad elegido
* El sistema muestra un mensaje de lista vacia

En paso 4, si la fecha inicial es posterior a la final
* El sistema lo informa

En paso 5, si el usuario no existe
* El sistema muestra un mensaje de que el usuario no existe

En paso 5, si el usuario existe pero no tiene actividades del tipo elegido
* El sistema lo informa



## Postcondiciones
En éxito
* El administrador observa el listado de datos de actividad física
En fallo
* El administrador no observa los datos
* El sistema presenta un mensaje de error de consulta

## Reglas de negocio
* El administrador observa, no puede hacer cambios a los datos
* Si una actividad no tiene frecuencia cardiaca, se muestra sin dato, no como cero

## Observaciones
* Pendiente: elegir entre ver datos unitarios o semanales, mostrando el sistema fecha de inicio y final. Hoy se ve cada actividad por separado y se puede filtrar por periodo; los resúmenes semanales de una persona se ven en su página (UC_202_specUserData)
* La aplicación móvil todavía no registra la frecuencia cardiaca, por lo que se muestra sin dato
* En ciclismo la cadencia se muestra sin dato
* Si se escribe una matrícula exacta, solo se muestra esa persona

