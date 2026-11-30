<!-- Creado e implementado 2026-11-29. -->

# UC-503: Administrar la imagen de un grupo

## Requerimientos
Funcionales
* El administrador puede agregar una imagen a un grupo ULV o a un grupo de actividad
* El administrador puede cambiar o quitar la imagen de un grupo
* El administrador puede ver cómo quedará la imagen antes de guardarla y elegir qué parte se ve
* El sistema convierte la imagen elegida al formato adecuado
* El sistema muestra la imagen del grupo en la sección de grupos

No funcionales
* La imagen debe guardarse en menos de 5 segundos con una conexión normal
* La imagen debe guardarse sin los datos ocultos del archivo original, como la ubicación

Condicionales
* Lo indicado en CLAUDE.md


## Objetivo
El administrador pone una imagen a un grupo, visible en la web y en la app

## Actor primario
Administrador

## Precondiciones
* El administrador esta autenticado
* Los grupos existen

## Flujo normal
1. El administrador se dirige a la sección de grupos
2. El administrador elige un grupo
3. El administrador presiona la imagen del encabezado ('agregar imagen' o 'cambiar'), o arrastra un archivo sobre ella
4. El administrador elige un archivo de imagen
5. El sistema muestra la vista previa en el formato en que se verá
6. El administrador ajusta qué parte se ve y presiona guardar
7. El sistema convierte y guarda la imagen
8. El sistema muestra la imagen en el encabezado y confirma con un mensaje

## Flujo para quitar la imagen
1. El administrador presiona 'quitar imagen'
2. El sistema pide confirmación
3. El sistema quita la imagen y muestra la que corresponda (la heredada o el fondo de color)

## Flujos alternos
En paso 4, si el archivo no es una imagen que se pueda abrir
* El sistema muestra un mensaje con los formatos aceptados

En paso 4, si el archivo pesa demasiado
* El sistema muestra un mensaje con el peso máximo

En paso 5, si la imagen es muy pequeña
* El sistema avisa que puede verse borrosa y permite continuar

En paso 7, si la imagen no se puede guardar
* El sistema conserva la imagen anterior
* El sistema muestra un mensaje de error, con la opción de reintentar

## Postcondiciones
En éxito
* El grupo queda con su imagen nueva, o sin imagen propia si se quitó
En fallo
* La imagen del grupo no cambia

## Reglas de negocio
* Solo el administrador puede agregar, cambiar o quitar imágenes
* Cada grupo tiene como máximo una imagen propia; al cambiarla se reemplaza la anterior
* Un grupo ULV sin imagen propia usa la de su grupo superior más cercano que tenga una
* Los grupos de actividad no heredan imagen
* Sin imagen, o si no se puede cargar, se muestra un fondo de color de la paleta
* Cualquier grupo puede tener imagen, aunque nadie pueda unirse a él (Rectoría y vicerrectorias)

## Observaciones
* Formatos aceptados: JPG, PNG y WebP, de hasta 10 MB
* La imagen se guarda horizontal (16 a 9), en JPG y comprimida
* Cuando la imagen es heredada, el sistema indica de qué grupo viene y no permite quitarla desde ese grupo
* Al ver toda la universidad se muestra y administra la imagen de Rectoría
* La app muestra la misma imagen (app UC_402_groupsProgress)
