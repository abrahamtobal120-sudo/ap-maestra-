# Sistema de login privado (.zentrix + PIN)

Zentrix App Hub usa un acceso **privado**: sin correos electrónicos, sin Gmail y
**sin registro público**. Cada usuario entra con un nombre que termina en
`.zentrix` y un **PIN**.

## Formato de usuario

- Debe terminar obligatoriamente en **`.zentrix`**.
- Sin espacios, sin `@`, sin correos. Sólo `a–z`, `0–9`, `.`, `_`, `-`.

| Válidos | No válidos |
|---|---|
| `abraham.zentrix` | `usuario@gmail.com` |
| `admin.zentrix` | `admin@hotmail.com` |
| `gmaj.zentrix` | `usuario.com` |
| `tester01.zentrix` | `usuario` / `admin` |

Si en el panel admin escribes `juan`, el sistema sugiere **`juan.zentrix`**.

## Super administrador inicial

Se crea automáticamente al hacer `npm run seed`:

| Campo | Valor |
|---|---|
| username | `abraham.zentrix` |
| PIN | `abraham1234567` |
| display_name | `Abraham` |
| role | `super_admin` |
| active / blocked | `true` / `false` |
| must_change_pin | `true` |

> En el primer acceso se muestra una alerta recomendando **cambiar el PIN inicial**.
> Configurable en `.env`: `ADMIN_USERNAME`, `ADMIN_PIN`, `ADMIN_DISPLAY_NAME`.

## Roles

| Rol | Puede |
|---|---|
| **super_admin** | Todo: crear usuarios y apps, editar permisos, borrar usuarios, ver logs. |
| **admin** | Administrar apps, ver usuarios, crear/gestionar `user`/`tester`. **No** crea admins, **no** toca al super_admin. |
| **tester** | Ver apps **beta**, reportar errores, probar apps antes de publicarlas. |
| **user** | Sólo las apps autorizadas. |

## Seguridad

- **PIN nunca en texto plano**: se guarda con hash **bcrypt** (`pin_hash`).
- **Sesión segura** (tabla `sessions`): token aleatorio entregado al cliente;
  en la base sólo se guarda su **hash sha256**, con `expires_at`. Cerrar sesión
  elimina la sesión (revocación real).
- **Validación en cada request**: usuario `active` y no `blocked`.
- **Bloqueo temporal**: tras **5 intentos fallidos** en 15 minutos se bloquea el
  acceso (configurable con `LOGIN_MAX_ATTEMPTS` / `LOGIN_LOCK_MINUTES`).
- **Registro de accesos** (`login_logs`): éxito, fallo, bloqueo o inactivo, con
  IP y dispositivo. Visibles por usuario en el panel admin.
- **must_change_pin**: usuarios nuevos (y los que reciben un PIN del admin) deben
  cambiarlo al entrar.
- Sólo el **super_admin** crea otros administradores; nadie puede bloquear o
  eliminar a un super_admin.

## Pantalla de login

- Logo de Zentrix, campo **Usuario**, campo **PIN**, botón **Entrar**.
- Botón mostrar/ocultar PIN.
- Mensajes claros: usuario sin `.zentrix`, correo no permitido, usuario o PIN
  incorrectos (con intentos restantes), cuenta inactiva, cuenta bloqueada,
  bloqueo temporal por intentos.

## Panel admin (gestión de usuarios)

El super_admin (y el admin, para `user`/`tester`) puede:

- Crear / editar usuarios (con sugerencia automática de `.zentrix`).
- Activar / desactivar y **bloquear / desbloquear**.
- **Cambiar el PIN** de un usuario (queda `must_change_pin`).
- Asignar rol y apps permitidas.
- Ver **último acceso**, **intentos de login** y **actividad** de cada usuario.

## Endpoints principales

| Método | Ruta | Descripción |
|---|---|---|
| POST | `/api/auth/login` | `{ username, pin }` → token + usuario |
| POST | `/api/auth/logout` | cierra la sesión |
| GET | `/api/auth/me` | usuario de la sesión actual |
| POST | `/api/auth/change-pin` | `{ current_pin, new_pin }` |
| GET | `/api/users` | lista (admin) |
| POST | `/api/users` | crear usuario |
| PUT | `/api/users/:id` | editar (nombre, rol, estado, apps) |
| PATCH | `/api/users/:id/status` | activar/bloquear |
| POST | `/api/users/:id/pin` | cambiar PIN de un usuario |
| DELETE | `/api/users/:id` | eliminar (super_admin) |
| GET | `/api/users/:id/login-logs` | intentos de login |
| GET | `/api/users/:id/activity` | actividad del usuario |
