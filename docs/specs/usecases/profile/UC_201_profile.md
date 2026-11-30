<!-- Redactado 2026-11-30 según lo implementado (el archivo tenía una versión anterior del inicio de sesión, que está en auth/UC_002_login.md). -->

# UC-201: Perfil del administrador

## Requerimientos
Funcionales
* El administrador puede observar su nombre completo, correo electrónico y matrícula
* El administrador puede cambiar su contraseña, verificando antes su correo con un código
* El administrador puede cerrar sesión
* El administrador puede eliminar su cuenta
* El administrador puede elegir cuanto tiempo sin actividad cierra su sesión, o que no se cierre por inactividad
* El administrador puede elegir el tema: el del dispositivo, claro u oscuro
* El administrador puede elegir la paleta de colores, con las mismas de la aplicación móvil
* El administrador puede consultar la información 'Acerca de' y la política de privacidad
* El sistema pide confirmación antes de cerrar sesión y antes de eliminar la cuenta

No funcionales
* El cambio de tema o de paleta se aplica de inmediato
* La sección se adapta a pantallas pequeñas
* El sistema no muestra datos sensibles en la direccion URL

Condicionales
* Lo indicado en CLAUDE.md
* Guiarse del perfil de la aplicación móvil, solo con lo que aplica en la web
* Guiarse de los hecho en el inicio de sesión y en el registro
* El menú, los botones y los encabezados siguen el tema y la paleta elegidos; el fondo del logo y la sección seleccionada usan un tono claro del mismo color

## Modelos
* Guiarse de los modelos de la API y Web


## Objetivo
El administrador puede administrar su cuenta, su sesión y la apariencia del panel

## Actor primario
Administrador

## Precondiciones
* El administrador esta autenticado (UC_002_login)


## Flujo normal 
1. El administrador se dirige a la sección Perfil, en el menú
2. El sistema muestra su nombre, correo y matrícula, y las opciones de cuenta, sesión, apariencia e información
3. El administrador elige una opción
4. El sistema realiza la acción o muestra lo solicitado


## Flujos alternos
### Cambiar contraseña
1. El administrador presiona 'Cambiar contraseña'
2. El sistema envía un código al correo de la cuenta
3. El administrador escribe el código
4. El sistema verifica el código
5. El administrador escribe la contraseña nueva dos veces
6. El sistema guarda la contraseña e informa que se cambió

En paso 2, si no se puede enviar el código o se pidieron demasiados
* El sistema muestra un mensaje para intentar más tarde

En paso 3, si el código no llega
* El administrador puede pedir otro después de unos segundos

En paso 4, si el código es incorrecto o ya venció
* El sistema muestra el error y permite escribirlo de nuevo o pedir otro

En paso 5, si la contraseña no cumple los requisitos o no coinciden
* El sistema muestra lo que falta y no la guarda

En paso 6, si la verificación del correo venció
* El sistema regresa al código para pedir uno nuevo

### Cerrar sesión
1. El administrador presiona 'Cerrar sesión'
2. El sistema pide confirmación
3. El administrador confirma
4. El sistema cierra la sesión y muestra el inicio de sesión

### Eliminar cuenta
1. El administrador presiona 'Eliminar cuenta'
2. El sistema advierte que se perderán todos los datos y que no se puede deshacer
3. El administrador escribe su correo para confirmar
4. El sistema elimina la cuenta y muestra el inicio de sesión

En paso 3, si el correo escrito no es el de la cuenta
* El sistema no elimina la cuenta y lo informa

En paso 4, si es el único administrador
* El sistema no elimina la cuenta
* El sistema informa que antes debe dar el rol a otra persona (UC_003_setAdmin)

### Elegir el tiempo de inactividad
1. El administrador elige 5, 15 o 30 minutos, 1 o 2 horas, o sin cierre por inactividad
2. El sistema guarda la elección y la aplica a la sesión actual

En paso 1, si elige sin cierre por inactividad
* El sistema advierte que cualquier persona que use el equipo podrá ver los datos mientras la pestaña siga abierta

### Cambiar la apariencia
1. El administrador elige un tema o una paleta de colores
2. El sistema aplica el cambio y lo recuerda en ese navegador

### Consultar la información
* Con 'Acerca de', el sistema muestra la información de la universidad y de la aplicación
* Con 'Política de Privacidad', el sistema la abre en otra pestaña

### Cierre de la ventana
En cualquier ventana, si el administrador la cierra antes de terminar
* El sistema no hace ningún cambio que no se haya guardado

En cualquier paso, si no se puede conectar con el servidor
* El sistema muestra un mensaje para intentar de nuevo


## Postcondiciones
En éxito
* El administrador realiza la acción elegida y el sistema muestra el resultado
En fallo
* La cuenta y sus datos no cambian
* El sistema presenta un mensaje de error

## Reglas de negocio
* El administrador solo puede cambiar la contraseña y eliminar su propia cuenta
* La contraseña nueva tiene al menos 8 caracteres, una mayúscula y un número
* Para pedir y verificar códigos se aplican los mismos límites que en el registro (UC_001_register)
* Al eliminar la cuenta se eliminan sus datos, tanto en la web como en la aplicación móvil
* Siempre debe haber al menos un administrador
* El tiempo de inactividad al principio es de 5 minutos y se guarda para cada cuenta en el navegador donde se eligió
* Aun sin cierre por inactividad, la sesión termina al cerrar la pestaña o cuando vence el acceso, a los 21 días como máximo
* El tema al principio es el del dispositivo y la paleta es la original
* El tema y la paleta se guardan en el navegador, también se ven en el inicio de sesión y no cambian los de la aplicación móvil
* Las series de las gráficas y los archivos exportados conservan sus colores

## Observaciones
* No se incluyen los datos personales (sexo y fecha de nacimiento); no son necesarios en la web
* Las opciones de ejercicios, recordatorios, mapa y bienvenida solo están en la aplicación móvil
* El nombre y el correo no se pueden editar
* Cambiar la contraseña no cierra las sesiones abiertas en otros dispositivos
* 'Acerca de' no muestra créditos mientras no estén definidos los nombres
