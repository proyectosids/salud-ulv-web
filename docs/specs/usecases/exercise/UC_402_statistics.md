<!-- Actualizado 2026-11-29 según lo implementado: atributo a graficar, última actividad o todas, evolución de una persona y referencia al modelo correcto. Se agregó la prueba de chi cuadrada. -->

# UC-402: Estadísticas de actividad física de usuarios

## Requerimientos
Funcionales
* El administrador puede consultar estadísticas de los datos de actividad física de los usuarios
* El administrador puede elegir el tipo de actividad: caminata, running o ciclismo
* El administrador puede buscar un dato por matrícula o nombre de usuario
* El administrador puede filtrar los datos por vicerrectoria o área de trabajo o departamento específico, tipo de miembro, género, periodo (desde y hasta) y, en caminata, modo de registro
* El administrador puede ver el numero total de registros
* El administrador puede elegir el atributo a graficar y con cuál compararlo
* El sistema debe presentar grafica lineal, de barras, histograma, correlacion, regresion lineal, dona
* El sistema debe presentar estadísticas avanzadas como tendencias, dispersion, correlaciones, valores medios, normalidad; en tablas
* El administrador puede aplicar la prueba de chi cuadrada para saber si dos variables estan relacionadas, y elegir las filas y las columnas
* El administrador puede elegir el tipo de estadística y gráfica
* El administrador puede elegir entre todas las actividades o la última de cada persona
* Si la búsqueda deja a una sola persona, el sistema muestra su evolución

No funcionales
* Los datos deben ser consultados en menos de 2 segundos
* El listado debe actualizarse de forma automatica al buscar un usuario y al estar vacio

Condicionales
* Lo indicado en CLAUDE.md
* Guiarse de lo hecho en la sección usuarios y antropometría
* Recuerda que en todos los tipos se tienen los datos de matrícula, nombre completo, género, duración, distancia, calorías, ritmo promedio, elevación, cadencia promedio y frecuencia cardiaca y fecha de la actividad (o atributos especificos de la actividad)
* Se agrega una seccion de estadisticas a la pantalla de ejercicios

## Modelos
* Los mismos de UC_401_consultAll


## Objetivo
El administrador puede consultar estadísticas de los datos de actividad física de los usuarios

## Actor primario
Administrador

## Precondiciones
* El administrador esta autenticado
* Existen registros de actividad física

## Flujo normal
1. El administrador se dirige a la sección de ejercicios
2. El busca la sección de 'Estadísticas'
3. El administrador elige el tipo de actividad
4. El administrador elige el atributo
5. El administrador busca un usuario específico
6. El administrador filtra usuarios por grupo específico
7. El administrador elige un tipo de grafica
8. El administrador elige un tipo de estadística


## Flujos alternos
En paso 2, si los datos no pueden listarse
* El sistema muestra un mensaje de lista vacia o error

En paso 3, si no hay registros del tipo de actividad elegido
* El sistema no grafica nada
* El sistema muestra un mensaje de lista vacia

En paso 5, si el usuario no existe
* El sistema muestra un mensaje de que el usuario no existe

En paso 7, si no hay datos suficientes para la gráfica
* El sistema muestra un mensaje de datos insuficientes

En paso 8, si no hay datos suficientes para la prueba de chi cuadrada
* El sistema muestra un mensaje de datos insuficientes, o que el resultado no es concluyente



## Postcondiciones
En éxito
* El administrador observa las estadisticas y gráficas de datos de actividad física
En fallo
* El administrador no observa los datos
* El sistema presenta un mensaje de error de consulta

## Reglas de negocio
* El administrador observa, no puede hacer cambios a los datos
* Las estadísticas se calculan por tipo de actividad, no se mezclan tipos
* Los datos sin frecuencia cardiaca no se cuentan en sus estadísticas
* De forma predeterminada se usan todas las actividades
* La prueba de chi cuadrada es la de independencia de Pearson, sin corrección de Yates
* En chi cuadrada hay relación si el valor p es menor que 0.05
* En chi cuadrada el resultado no es concluyente si alguna casilla espera menos de 1, o si más de 1 de cada 5 esperan menos de 5
* En chi cuadrada las cifras se cruzan en tres niveles (bajo, medio y alto) de tamaño parecido, y los datos que faltan no se cuentan

## Observaciones
* La gráfica de barras muestra el promedio por grupo
* La dona reparte las actividades por género, tipo de miembro o modo de registro (solo caminata)
* El orden del listado se elige en la vista de datos (UC_401_consultAll); en estadísticas se elige el atributo
* Chi cuadrada muestra la tabla cruzada (observado y esperado), el resultado, la fuerza de la relación (V de Cramér) y un texto que explica la prueba
* Rangos del valor p: menor que 0.001, evidencia muy fuerte; de 0.001 a menos de 0.01, fuerte; de 0.01 a menos de 0.05, suficiente; 0.05 o más, no hay evidencia suficiente
* En chi cuadrada se cruzan el género, el tipo de miembro, el grupo ULV, el modo de registro (solo caminata) y las cifras en niveles; se avisa si hay varias actividades por persona
