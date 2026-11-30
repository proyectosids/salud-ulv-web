<!-- Redactado 2026-11-29: registro de usuarios desde la web (el archivo estaba vacío). Implementado el mismo día; se ajustó el paso 11 y la espera para reenviar el código. Después se agregaron los límites de códigos e intentos. -->

# UC-001: Registro

## Requerimientos
Funcionales
* El usuario puede registrarse desde la aplicación web
* El usuario ingresa su matrícula o código, correo electrónico y contraseña
* El sistema envía un código de verificación al correo del usuario
* El usuario puede pedir que se le reenvíe el código
* El usuario ingresa su nombre, apellido paterno y apellido materno
* El usuario elige su ocupación en ULV: estudiante o empleado
* El sistema muestra la política de privacidad
* El usuario puede regresar al inicio de sesión

No funcionales
* El registro de la cuenta no debe tardar mas de 3 segundos
* El código de verificación debe enviarse en menos de 15 segundos

Condicionales
* Lo indicado en CLAUDE.md
* Seguir los mismos pasos y datos del registro de la aplicación móvil
* La contraseña debe tener al menos 8 caracteres, una mayúscula y un número

## Modelos
* Guiarse de los modelos de la API


## Objetivo
El usuario puede crear su cuenta desde la web, para que despues un administrador le pueda dar el rol de administrador

## Actor primario
Usuario

## Precondiciones
* El usuario no tiene una cuenta registrada
* El usuario tiene acceso a su correo electrónico


## Flujo normal 
1. El usuario se dirige a 'Crear cuenta' desde el inicio de sesión
2. El usuario ingresa su matrícula o código, correo electrónico y contraseña
3. El sistema verifica que no exista una cuenta con esos datos
4. El sistema envía un código de verificación al correo
5. El usuario ingresa el código
6. El sistema verifica el código
7. El usuario ingresa su nombre, apellidos y ocupación en ULV
8. El sistema registra la cuenta
9. El sistema informa que la cuenta se creó, que un administrador debe darle acceso al panel y que puede acceder a la app con la cuenta
10. El sistema muestra el link de las tiendas de la aplicacion (Play Store, App Store)
11. El usuario presiona el botón para volver al inicio de sesión


## Flujos alternos
En paso 2 y 7, si algún campo está vacío
* El sistema pide ingresarlo

En paso 2, si el correo no es válido
* El sistema pide revisarlo

En paso 2, si la contraseña no cumple los requisitos
* El sistema muestra los requisitos que faltan

En paso 3, si ya existe una cuenta con la matrícula o el correo
* El sistema informa que la cuenta ya existe
* El sistema ofrece ir al inicio de sesión

En paso 4, si no se puede enviar el código
* El sistema muestra un mensaje para intentar de nuevo

En paso 4, si se pidieron demasiados códigos
* El sistema no envía el código
* El sistema informa cuanto tiempo se debe esperar

En paso 6, si se hicieron demasiados intentos con el código
* El sistema no verifica el código
* El sistema informa cuanto tiempo se debe esperar

En paso 6, si el código es incorrecto o ya venció
* El sistema muestra un mensaje de error
* El usuario puede pedir un código nuevo

En paso 8, si la verificación del correo ya venció
* El sistema pide verificar el correo de nuevo

En paso 8, si algún dato es demasiado largo
* El sistema informa cual dato se debe acortar

En paso 3, 4, 6 y 8, si no se puede conectar con el servidor
* El sistema muestra un mensaje para intentar de nuevo

## Postcondiciones
En éxito
* La cuenta queda registrada con el rol de miembro
* El usuario puede usar la misma cuenta en la aplicación móvil
En fallo
* La cuenta no es registrada
* El sistema presenta un mensaje de error de registro

## Reglas de negocio
* No puede haber dos cuentas con la misma matrícula o el mismo correo
* El correo debe estar verificado para crear la cuenta
* Para reenviar el código se deben esperar 30 segundos
* Al mismo correo se envian como máximo 5 códigos en 15 minutos, y 15 al día
* Se permiten 10 intentos de código por correo en 15 minutos; al ingresar el correcto, la cuenta de intentos se reinicia
* Desde una misma red se permiten como máximo 100 códigos y 300 intentos en 15 minutos
* Si el código no se puede enviar o verificar por una falla del servicio, no cuenta para el límite del correo
* Estos límites son los mismos para la aplicación móvil
* Toda cuenta nueva es de miembro, nunca de administrador
* Registrarse no da acceso al panel; solo las cuentas con rol de administrador pueden entrar (UC_002_login)
* El rol de administrador lo da otro administrador (UC_003_setAdmin)
* La contraseña solo la conoce su dueño; el administrador no crea cuentas para otras personas

## Observaciones
* La cuenta es la misma para la web y la aplicación móvil. Quien ya se registró en la app no necesita registrarse en la web
* Por ser una cuenta de miembro, tambien aparece en la sección de Usuarios y en sus conteos
