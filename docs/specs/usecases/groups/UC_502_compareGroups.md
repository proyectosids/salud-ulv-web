

# UC-501: Comparar datos de entre grupos

## Requerimientos
Funcionales
* El administrador puede consultar los datos de 2-3 grupos
* El administrador puede elegir compara 2-3 grupos específicos entre sí
* El sistema muestra el porcentaje de cambio y diferencia de cantidades entre los datos de los grupos
* El sistema muestra estaditicas de cambio comparando los datos de los grupos
* El administrador puede visualizar graficas comparativas
* El administrados puede filtrar datos por atributo especifico dependiendo la sección
* El administrador puede elegir ver datos por semana, mes y año


No funcionales
* Los datos deben poder visualizarse en menos de 2 segundos

Condicionales
* Lo indicado en CLAUDE.md
* Seguir los datos y especificaciones a consultar de UC_501_consultAll.md

<!-- ## Modelos
* Guiarse de los modelos de la API -->


## Objetivo
El administrador puede comparar datos entre grupos

## Actor primario
Administrador

## Precondiciones
* El administrador esta autenticado
* Existen los grupos a comparar
* Existen datos registrados por grupos


## Flujo normal 
1. El administrador se dirige a la sección de grupos
2. El administrador presiona 'comparar grupos'
3. El sistema muestra la lista de grupos disponibles a comparar
4. El administrador elige los grupos a comparar
5. El sistema presenta los datos de comparación de grupos



<!-- ## Flujo alterno
En paso 1, si no existen datos a exportar
* El sistema muestra un mensaje que no hay datos a graficar

En paso 9, si hay un error de descarga
* El sistema no descarga el archivo
* El sistema muestra un mensaje de error -->

## Postcondiciones
En éxito
* El administrador puede comparar datos entre 2 grupos
En fallo
* El sistema no compara datos de 2 grupos
* El sistema muestra un mensaje de no poder comparar

## Reglas de negocio
* Los datos no pueden ser modificados
