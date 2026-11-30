<!-- Redactado 2026-11-29: dar y quitar el rol de administrador (el archivo estaba vacío). Implementado el mismo día; se agregaron las reglas sobre la aplicación móvil y la eliminación de la cuenta. -->

# UC-003: Asignar rol de administrador

## Requerimientos
Funcionales
* El administrador puede dar el rol de administrador a un usuario registrado
* El administrador puede quitar el rol de administrador a otro usuario
* El administrador puede observar si un usuario es administrador
* El sistema pide confirmación antes de dar o quitar el rol, mostrando nombre completo, matrícula y correo electrónico del usuario
* El sistema guarda quién dio o quitó el rol, a quién y cuándo

No funcionales
* El cambio de rol no debe tardar mas de 3 segundos
* El sistema no muestra datos sensibles en la direccion URL

Condicionales
* Lo indicado en CLAUDE.md
* El sistema verifica en cada consulta que quien la hace siga siendo administrador
* Guiarse de los hecho en la sección de Usuarios

## Modelos
* Guiarse de los modelos de la API y Web


## Objetivo
El administrador puede decidir qué usuarios registrados tienen acceso al panel administrativo

## Actor primario
Administrador

## Precondiciones
* El administrador esta autenticado
* El usuario esta registrado, desde la aplicación móvil o desde la web (UC_001_register)


## Flujo normal 
1. El administrador se dirige a la sección de Usuarios
2. El administrador busca al usuario por matrícula o nombre
3. El administrador entra a la página del usuario (UC_202_specUserData)
4. El sistema muestra los datos del usuario y si es administrador
5. El administrador presiona 'Hacer administrador'
6. El sistema pide confirmación y muestra nombre completo, matrícula y correo electrónico
7. El administrador confirma
8. El sistema da el rol de administrador al usuario
9. El sistema informa que el cambio se realizó y muestra al usuario como administrador


## Flujos alternos
En paso 3, si el usuario no existe
* El sistema muestra un mensaje de que el usuario no existe

En paso 5, si el usuario ya es administrador
* El sistema muestra la opción 'Quitar administrador'
* El sistema pide confirmación
* El sistema quita el rol y muestra al usuario sin él

En paso 5, si el usuario es el mismo administrador
* El sistema no permite quitarse el rol

En paso 7, si el administrador cancela
* El sistema no hace ningún cambio

En paso 8, si quien hace el cambio ya no es administrador
* El sistema no hace el cambio
* El sistema cierra la sesión e informa que la cuenta no tiene acceso al panel administrativo

En paso 8, si el cambio no se puede guardar
* El sistema muestra un mensaje de error, con la opción de reintentar


## Postcondiciones
En éxito
* El usuario tiene o deja de tener el rol de administrador
* El sistema guarda el registro del cambio
En fallo
* El rol del usuario no cambia
* El sistema presenta un mensaje de error

## Reglas de negocio
* Solo un administrador puede dar o quitar el rol de administrador
* Un administrador no puede quitarse el rol a sí mismo
* Siempre debe haber al menos un administrador
* El primer administrador se asigna directamente en la base de datos
* El usuario conserva su rol de miembro y sus datos, tanto al recibir como al perder el rol de administrador
* A quien se le quita el rol pierde el acceso al panel de inmediato, aunque tenga una sesión abierta
* El único administrador no puede eliminar su cuenta hasta que haya otro
* El rol de administrador solo se usa en el panel web; en la aplicación móvil, un administrador entra como miembro
* Esta es la única modificación que el administrador puede hacer sobre un usuario; sus demás datos solo se consultan

## Observaciones
* No se envian invitaciones por correo; la persona debe tener antes su cuenta
