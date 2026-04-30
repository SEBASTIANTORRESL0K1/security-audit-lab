# 🛠️ BITÁCORA DE CORRECCIONES - SECURE AUDIT LAB

Este documento detalla las medidas técnicas aplicadas para mitigar las vulnerabilidades identificadas en el **Reporte de Auditoría**.

---

## 1. SEGURIDAD DE CREDENCIALES (CWE-312, CWE-287)

| Vulnerabilidad | Corrección Aplicada | Impacto |
|---|---|---|
| **Passwords en Texto Plano** | Implementación de `bcryptjs` para hashing con 10 rondas de sal. | Incluso si el archivo `users.json` es robado, las contraseñas no pueden ser leídas. |
| **Login por GET** | Se cambió el endpoint `/login` de **GET** a **POST**. | Las credenciales ya no viajan en la URL ni quedan en el historial del navegador. |
| **Comparación Débil** | Se reemplazó `==` por `===` y `bcrypt.compareSync`. | Evita ataques de coerción de tipos y asegura validación criptográfica. |

## 2. PROTECCIÓN DE INTERFAZ Y DATOS (CWE-79, CWE-20)

| Vulnerabilidad | Corrección Aplicada | Impacto |
|---|---|---|
| **XSS (Cross-Site Scripting)** | Reemplazo de `.innerHTML` por `.textContent` en `public/app.js`. | El navegador trata cualquier entrada como texto plano, neutralizando scripts maliciosos. |
| **Falta de Validación** | Regex `/^[a-zA-Z0-9_]+$/` y límites de longitud (3-20 caracteres). | Evita inyección de caracteres especiales, saltos de línea y desbordamientos lógicos. |
| **Exposición `/users`** | Endpoint desactivado con respuesta `403 Forbidden`. | Se eliminó el punto de fuga masiva de información de usuarios. |

## 3. ACCESO Y ARCHIVOS (CWE-306, CWE-22)

| Vulnerabilidad | Corrección Aplicada | Impacto |
|---|---|---|
| **Rutas Admin Abiertas** | Implementación de `authMiddleware` con validación de `X-Auth-Key`. | Solo usuarios con la llave técnica pueden ver estadísticas o logs. |
| **Path Traversal** | Validación de parámetros para bloquear el uso de `..`, `/` y `\`. | El servidor ya no puede ser engañado para leer archivos fuera de `./logs/`. |
| **Corrupción de JSON** | Cambio de `appendFileSync` por flujo `Read -> Push -> Write`. | El archivo `users.json` ahora mantiene una estructura de arreglo válida y legible. |

## 4. ROBUSTEZ DEL SISTEMA (CWE-209, CWE-532)

| Vulnerabilidad | Corrección Aplicada | Impacto |
|---|---|---|
| **Fuga en Logs** | Función `logActivity` ahora enmascara el campo `password`. | Los logs de actividad son seguros para auditoría sin exponer secretos. |
| **Exposición de Stack Trace** | Manejador de errores global con mensajes genéricos. | Los atacantes no pueden ver la estructura interna del código o librerías tras un error. |

---

## RESUMEN TÉCNICO DE CAMBIOS

1.  **Librerías incorporadas:** `bcryptjs` (Seguridad criptográfica).
2.  **Archivos modificados:**
    *   `server.js`: Reestructuración total de endpoints y middlewares.
    *   `public/app.js`: Cambio en lógica de renderizado y envío de datos.
    *   `data/users.json`: Saneamiento y conversión a hashes.
3.  **Scripts de mantenimiento:**
    *   `migrate_passwords.js`: (Ejecutado y removido) para la transición segura de la base de datos.

---
**Estado Final de la Aplicación:** ✅ ASEGURADA
