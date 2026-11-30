<!-- Actualizado 2026-11-29 según lo implementado: último registro o todos, evolución de una persona, atributo a graficar y observaciones. Se agregó la prueba de chi cuadrada. -->

# UC-302: Estadísticas de antropometría de usuarios

## Requerimientos
Funcionales
* El administrador puede consultar estadísitas de las datos de antropometría de los usuarios
* El administrador puede buscar un datos por matrícula o nombre de usuario
* El administrador puede filtrar los datos por vicerrectoria o área de trabajo o departamento específico, tipo de miembro y género
* El administrador puede ver el numero total de registros
* El administrador puede elegir el atributo a graficar y con cuál compararlo
* El sistema debe presentar grafica lineal, de barras, histograma, correlacion, regresion lineal, dona
* El sistema debe presentar estadísticas avanzadas como tendencias, dispersion, correlaciones, valores medios, normalidad; en tablas
* El administrador puede aplicar la prueba de chi cuadrada para saber si dos variables estan relacionadas, y elegir las filas y las columnas
* El administrador puede elegir el tipo de estadística y gráfica
* El administrador puede elegir entre el último registro de cada persona o todos los registros
* Si la búsqueda deja a una sola persona, el sistema muestra su evolución

No funcionales
* Los datos deben ser consultados en menos de 2 segundos
* El listado debe actualizarse de forma automatica al buscar un usuario y al estar vacio

Condicionales
* Lo indicado en CLAUDE.md
* Guiarse de lo hecho en la sección usuarios
* Recuerda que se tienen los datos de matrícula, nombre completo, género, edad, altura, peso, smm, masa de grasa, porcentaje de grasa, imc, icc, fecha de registro
* Se agrega una seccion de estadisticas a la pantalla de antropometría

<!-- ## Modelos
* Guiarse de los modelos de la API y Web -->


## Objetivo
El administrador puede consultar estadísticas de los datos antropométricos de los usuarios

## Actor primario
Administrador

## Precondiciones
* El administrador esta autenticado
* Existen registros antropométricos

## Flujo normal 
1. El administrador se dirige a la sección de antropometría
2. El busca la sección de 'Estadísticas'
3. El administrador elige el atributo
4. El administrador busca un usuario específico
5. El administrador filtra usuarios por grupo específico
6. El administrador elige un tipo de grafica
7. El administrador elige un tipo de estadística


## Flujos alternos
En paso 2, si los datos no pueden listarse
* El sistema muestra un mensaje de lista vacia o error

En paso 4, si el usuario no existe
* El sistema muestra un mensaje de que el usuario no existe

En paso 6, si no hay datos suficientes para la gráfica
* El sistema muestra un mensaje de datos insuficientes

En paso 7, si no hay datos suficientes para la prueba de chi cuadrada
* El sistema muestra un mensaje de datos insuficientes, o que el resultado no es concluyente



## Postcondiciones
En éxito
* El administrador observa las estadisticas y gráficas de datos antropométricos
En fallo
* El administrador no observa los datos
* El sistema presenta un mensaje de error de consulta

## Reglas de negocio
* El administrador observa, no puede hacer cambios a los datos
* De forma predeterminada se usa el último registro de cada persona
* Los datos que faltan no se cuentan
* La prueba de chi cuadrada es la de independencia de Pearson, sin corrección de Yates
* En chi cuadrada hay relación si el valor p es menor que 0.05
* En chi cuadrada el resultado no es concluyente si alguna casilla espera menos de 1, o si más de 1 de cada 5 esperan menos de 5
* En chi cuadrada las cifras se cruzan en tres niveles (bajo, medio y alto) de tamaño parecido, y los datos que faltan no se cuentan

## Observaciones
* La gráfica de barras muestra el promedio por grupo
* La dona muestra cuántos están Bajo, Normal o Alto, en los datos que tienen un rango de referencia
* El orden del listado se elige en la vista de datos (UC_301_consultAll); en estadísticas se elige el atributo
* Chi cuadrada muestra la tabla cruzada (observado y esperado), el resultado, la fuerza de la relación (V de Cramér) y un texto que explica la prueba
* Rangos del valor p: menor que 0.001, evidencia muy fuerte; de 0.001 a menos de 0.01, fuerte; de 0.01 a menos de 0.05, suficiente; 0.05 o más, no hay evidencia suficiente
* En chi cuadrada se cruzan el género, el tipo de miembro, el grupo ULV, Bajo/Normal/Alto y las cifras en niveles; se avisa si hay varios registros por persona
