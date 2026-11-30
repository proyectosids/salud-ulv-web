<!-- Actualizado 2026-11-29 según lo implementado: grupos ULV y de actividad, secciones, periodo, búsqueda y filtros, vista previa de integrantes, flujos alternos, reglas y observaciones. Se corrigió la precondición, que hablaba de exportar. Se agregó la prueba de chi cuadrada. -->
<!-- 2026-11-29: se agregó mostrar la imagen del grupo. -->

# UC-501: Consultar datos de grupo

## Requerimientos
Funcionales
* El administrador puede consultar los datos de un grupo
* El administrador puede elegir un grupo ULV (vicerrectoria, área de trabajo o departamento) o un grupo de actividad
* El administrador puede visualizar el listado de usuarios que pertenecen a al grupo
* El administrador puede visualizar datos de actividades físicas y antropométricos
* El administrador puede visualizar datos de las diferentes categorias o secciones de datos en base a los datos de los miembros
* El administrador puede visualizar graficas de los datos (lineal, barras, histograma, correlacion, regresion, donas, normalidad, etc)
* El administrador puede visualizar que porcentaje tipo de actividad
* El administrador puede visualizar estadisticas de los datos
* El administrador puede aplicar la prueba de chi cuadrada para saber si dos variables estan relacionadas, y elegir las filas y las columnas
* El administrados puede filtrar datos por atributo especifico dependiendo la sección
* El administrador puede buscar un integrante por matrícula o nombre, y filtrar por tipo de miembro, género y, en caminata, modo de registro
* El administrador puede elegir ver datos por semana, mes, año o todo
* El administrador puede ver el numero de integrantes del grupo
* El administrador puede ver la vista previa de un integrante y entrar a su página
* El administrador puede ver la imagen del grupo consultado


No funcionales
* Los datos deben poder visualizarse en menos de 2 segundos

Condicionales
* Lo indicado en CLAUDE.md
* Guiarse de lo realizado en las graficas, estadisticas y listado de las secciones de actividades físicas, antropométricos y usuario específico
* El perfil del usuario puede ser accesado siguiendo UC_202_specUserData

<!-- ## Modelos
* Guiarse de los modelos de la API -->


## Objetivo
El administrador puede observar los datos de un grupo

## Actor primario
Administrador

## Precondiciones
* El administrador esta autenticado
* Existen grupos con integrantes


## Flujo normal 
1. El administrador se dirige a la sección de grupos
2. El sistema muestra los datos de toda la universidad
3. El administrador elige un grupo a visualizar: grupo ULV o grupo de actividad
4. El administrador elige la sección: progreso, actividad física o antropometría
5. El administrador elige el tipo de actividad y el periodo
6. El sistema muestra el listado de miembros y su orden en aportacion al progreso del grupo
7. El sistema muestra las graficas y estadisticas en base a los datos
8. El administrador puede filtra los datos por valor y establece el orden de listado
9. El sistema muestra los datos
10. El administrador presiona un integrante y el sistema muestra su vista previa
11. El administrador presiona en 'ver usuario' y despues puede volver a grupos


## Flujos alternos
En paso 2, si los datos no pueden consultarse
* El sistema muestra un mensaje de error, con la opción de reintentar

En paso 3, si el grupo no tiene integrantes o ninguno cumple los filtros
* El sistema muestra un mensaje que lo indica

En paso 5, si no hay actividad o registros en el periodo elegido
* El sistema no grafica nada
* El sistema muestra un mensaje de que no hay datos en el periodo

En paso 7, si no hay datos suficientes para la gráfica o la estadística
* El sistema muestra un mensaje de datos insuficientes

En paso 7, si no hay datos suficientes para la prueba de chi cuadrada
* El sistema muestra un mensaje de datos insuficientes, o que el resultado no es concluyente

En paso 8, si ningún dato coincide con la búsqueda o el filtro
* El sistema muestra un mensaje que lo indica

## Postcondiciones
En éxito
* El administrador puede visualizar los datos del grupo
En fallo
* El sistema no muestra los datos del grupo
* El sistema muestra un mensaje de error de consulta

## Reglas de negocio
* Los datos no pueden ser modificados
* Un grupo ULV incluye a las personas de sus subáreas
* El aporte al progreso se mide como en la app: en caminata por pasos; en running y ciclismo por distancia
* Solo cuenta la actividad hecha desde que cada persona entró al grupo
* La antropometría usa todos los registros de cada integrante, aunque sean de antes de entrar al grupo
* Un grupo de actividad solo cuenta su tipo de actividad
* Quien no tiene registros aparece al final del listado, sin puesto
* La semana inicia en lunes y termina en domingo
* Las estadísticas se calculan por tipo de actividad, no se mezclan tipos
* La prueba de chi cuadrada es la de independencia de Pearson, sin corrección de Yates
* En chi cuadrada hay relación si el valor p es menor que 0.05
* En chi cuadrada el resultado no es concluyente si alguna casilla espera menos de 1, o si más de 1 de cada 5 esperan menos de 5
* En chi cuadrada las cifras se cruzan en tres niveles (bajo, medio y alto) de tamaño parecido, y los datos que faltan no se cuentan

## Observaciones
* El progreso y la actividad física inician en la semana actual; la antropometría inicia con todo
* El tipo de miembro y el género cambian las sumas, gráficas y listados; la búsqueda solo los listados
* El modo de registro se elige en la sección de actividad física
* El progreso muestra las sumas del grupo, el avance en el periodo y una dona del aporte por área o, si el grupo no tiene subáreas, por integrante
* El porcentaje por tipo de actividad se muestra solo en los grupos ULV
* El listado de integrantes se puede ordenar y filtrar por un valor (mínimo y máximo); lo mismo en los listados de actividades y de antropometría
* La regresión lineal es contra el tiempo
* En esta sección no se exportan datos
* La comparación entre grupos corresponde a UC_502_compareGroups
* Chi cuadrada muestra la tabla cruzada (observado y esperado), el resultado, la fuerza de la relación (V de Cramér) y un texto que explica la prueba
* Rangos del valor p: menor que 0.001, evidencia muy fuerte; de 0.001 a menos de 0.01, fuerte; de 0.01 a menos de 0.05, suficiente; 0.05 o más, no hay evidencia suficiente
* En chi cuadrada se cruzan los mismos datos que en las secciones de actividad física y antropometría
* El encabezado del grupo muestra su imagen (propia o heredada) o un fondo de color; al comparar grupos, cada uno muestra la suya
* Agregar, cambiar o quitar la imagen corresponde a UC_503_groupImage
