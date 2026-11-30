<!-- Actualizado 2026-11-29 según lo implementado: solo se agregaron observaciones (resumen, donas y recarga de la página). Se agregó la prueba de chi cuadrada. -->

# UC-202: Consulta de datos de un usuario específico

## Requerimientos
Funcionales
* El administrador puede observar los datos personales de un usuario registrado
* El administrador puede observar un resumen de los datos de un usuario en específico
* El administrador puede observar todos los datos de actividad física (y sus tipos) y la antropometría
* El administrador puede observar un listado de datos segun la categoria o seccion elegida
* EL administrador puede observar graficas y estadisticas de los datos del usuario
* El administrador puede observar el correo electronico del usuario, por si es necesario comunicarse con el
* El administrador puede observar los cambios entre fechas de los datos del usuario
* El administrador puede elegir ver los datos individuales o un resumen semanal, mensual o anual
* El administrador puede elegir la semana, el mes o el año del resumen
* El sistema debe presentar grafica lineal, de barras, histograma, correlacion, regresion lineal y dona
* El sistema debe presentar estadisticas avanzadas como tendencias, dispersion, correlaciones, valores medios y normalidad; en tablas
* El administrador puede aplicar la prueba de chi cuadrada para saber si dos variables estan relacionadas, y elegir las filas y las columnas
* El administrador puede elegir el tipo de estadistica y grafica

No funcionales
* Los datos deben estar disponibles en menos de 2 segundos
* El sistema consulta unicamente los datos del usuario elegido, sin cargar los datos de los demas usuarios
* El sistema no muestra datos sensibles en la direccion URL

Condicionales
* Lo indicado en CLAUDE.md
* Guiarse de los hecho en las secciones de actividad física y antropometría


<!-- ## Modelos
* Guiarse de los modelos de la API -->


## Objetivo
El administrador puede consultar datos completos del usuario

## Actor primario
Administrador

## Precondiciones
* El administrador esta autenticado
* El usuario existe


## Flujo normal 
1. El administrador se dirige al la seccion de usuarios
2. El administrador presiona un usuario de la lista de usuarios
3. El sistema presenta una vista previa de los datos de usuario
4. El administrador presiona en 'ver usuario'
5. El sistema abre otra pagina dentro del sitio web
6. El sistema muestra los datos personales del usuario, su historial completo de actividades fisicas y su antropometría
7. El sistema presenta un resumen de todos los datos de actividad y antropometría del usuario
8. El sistema presenta el listado de datos, graficas, estadisticas y cambios entre fechas
9. El administrador elige la seccion: resumen, actividad fisica o antropometría
10. El administrador elige el tipo de actividad: caminata, running o ciclismo
11. El administrador elige ver datos individuales o un resumen semanal, mensual o anual
12. El administrador elige la semana, el mes o el año del resumen
13. El administrador elige un tipo de grafica y un tipo de estadistica


## Flujos alternos
En paso 5, si el usuario no existe
* El sistema muestra un mensaje de que el usuario no existe

En paso 10, si no hay registros del tipo de actividad elegido
* El sistema no grafica nada
* El sistema muestra un mensaje de lista vacia

En paso 12, si no hay registros en la semana, mes o año elegido
* El sistema no grafica nada
* El sistema muestra un mensaje de que no hay datos en el periodo

En paso 13, si no hay datos suficientes para la grafica o la estadistica
* El sistema muestra un mensaje de datos insuficientes

En paso 13, si no hay datos suficientes para la prueba de chi cuadrada
* El sistema muestra un mensaje de datos insuficientes, o que el resultado no es concluyente


<!-- ## Flujo alterno
En paso 
* El sistema muestra un mensaje que no hay datos a exportar

En paso 9, si hay un error de descarga
* El sistema no descarga el archivo
* El sistema muestra un mensaje de error -->

## Postcondiciones
En éxito
* El sistema muestra los datos pesonales, resumen de datos, listado, gráficas y estadísitcas de los datos del usuario
En fallo
* El sistema muestra un mensaje de error de consulta de datos

## Reglas de negocio
* El administrador no puede modificar ningun dato
* La vista previa de la lista de usuarios se mantiene como esta
* Las graficas y estadisticas se calculan por tipo de actividad, no se mezclan tipos
* Los datos sin frecuencia cardiaca no se cuentan en sus estadisticas
* La semana inicia en lunes y termina en domingo
* En la pagina del usuario no se exportan datos
* La prueba de chi cuadrada es la de independencia de Pearson, sin corrección de Yates
* En chi cuadrada hay relación si el valor p es menor que 0.05
* En chi cuadrada el resultado no es concluyente si alguna casilla espera menos de 1, o si más de 1 de cada 5 esperan menos de 5
* En chi cuadrada las cifras se cruzan en tres niveles (bajo, medio y alto) de tamaño parecido, y los datos que faltan no se cuentan

## Observaciones
* El resumen de antropometría muestra el último dato de cada medida y su cambio desde el primero
* La dona de actividad física muestra el modo de registro (caminata) o las actividades por tipo; la de antropometría, cuántos registros están Bajo, Normal o Alto
* Si se recarga la página, se regresa al listado de usuarios
* Chi cuadrada muestra la tabla cruzada (observado y esperado), el resultado, la fuerza de la relación (V de Cramér) y un texto que explica la prueba
* Rangos del valor p: menor que 0.001, evidencia muy fuerte; de 0.001 a menos de 0.01, fuerte; de 0.01 a menos de 0.05, suficiente; 0.05 o más, no hay evidencia suficiente
* En chi cuadrada se cruzan los datos de la persona: modo de registro (caminata), Bajo/Normal/Alto (antropometría) y las cifras en niveles. Como es una sola persona, el resultado solo sirve como orientación
