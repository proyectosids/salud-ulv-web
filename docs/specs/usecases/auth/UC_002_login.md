<!-- Actualizado 2026-11-29 según lo implementado: sesión por inactividad, cierre de sesión, casos alternos y reglas de negocio (la anterior era de grupos). Se agregó el límite de intentos fallidos. -->

# UC-002: Inicio de sesión

## Requerimientos
Funcionales
* El administrador puede iniciar sesión en la aplicación web
* El administrador ingresa su correo o matricula y contraseña
* Unicamente un usuario con rol de administrador puede ingresar a la aplicación web
* El administrador puede cerrar sesión
* El administrador puede elegir desde su perfil cuanto tiempo sin actividad cierra su sesión, o que no se cierre por inactividad

No funcionales
* El inicio de sesión no debe tardar mas de 3 segundos

Condicionales
* Lo indicado en CLAUDE.md
* La sesión se cierra tras el tiempo sin actividad elegido: 5, 15 o 30 minutos, 1 o 2 horas, o sin cierre por inactividad. Al principio son 5 minutos; mientras el administrador usa el panel, la sesión se mantiene
* La sesión se conserva al recargar la página y se borra al cerrar la pestaña
* Dentro del token, solo puede ingresar si se tiene el rol administrador

## Modelos
* Guiarse de los modelos de la API


## Objetivo
El administrador puede iniciar sesión al panel administrativo

## Actor primario
Administrador

## Precondiciones
* El administrador esta registrado en la base de datos
* El usuario administrador tiene tal rol


## Flujo normal 
1. El administrador ingresa sus credenciales
2. El sistema verifica credenciales
3. El sistema autentica al administrador
4. El administrador accede al sistema, en la sección Usuarios


## Flujos alternos
En paso 1, si algún campo está vacío
* El sistema pide ingresarlo

En paso 2, si las credenciales no son validas
* El sistema no autentica al administrador
* El sistema presenta un error de credenciales invalidas

En paso 2, si hubo demasiados intentos fallidos
* El sistema no autentica al administrador, aunque la contraseña sea correcta
* El sistema informa cuanto tiempo se debe esperar

En paso 2, si no se puede conectar con el servidor
* El sistema muestra un mensaje para intentar de nuevo

En paso 3, si la cuenta no tiene rol de administrador
* El sistema no la autentica
* El sistema informa que la cuenta no tiene acceso al panel administrativo

## Postcondiciones
En éxito
* El administrador es autenticado e ingresa al sistema
En fallo
* El administrador no es autenticado
* El sistema presenta un mensaje de error de autenticación

## Reglas de negocio
* Solo las cuentas con rol de administrador pueden entrar al panel
* Si la sesión se cierra por inactividad, el sistema lo informa y pide iniciar sesión de nuevo
* El tiempo de inactividad se guarda para cada cuenta en el navegador donde se eligió
* Aun sin cierre por inactividad, la sesión termina al cerrar la pestaña o cuando vence el acceso, a los 21 días como máximo
* Solo cuentan los intentos fallidos; al iniciar sesión correctamente, los fallos de la cuenta se olvidan
* En 15 minutos se permiten como máximo 10 fallos de una cuenta desde la misma red, 50 de una cuenta desde cualquier red y 100 desde una misma red
* Los intentos con el correo y con la matrícula se cuentan por separado
* Una falla del servidor no cuenta como intento
* Estos límites son los mismos para la aplicación móvil
