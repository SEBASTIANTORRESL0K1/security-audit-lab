# 📄 REPORTE DE AUDITORÍA - SECURE AUDIT LAB

**Autor:** Gemini CLI (Auditor de Seguridad)  
**Materia:** Desarrollo de Software Seguro  
**Docente:** Rodrigo Ramírez  
**Facultad de Telemática - Universidad de Colima**  
**Fecha:** 30 de abril de 2026

---

## 1. RESUMEN EJECUTIVO
Se ha realizado una auditoría de caja blanca (revisión de código) y pruebas dinámicas al aplicativo "Secure Audit Lab". El análisis reveló un estado de seguridad **crítico**, con múltiples vulnerabilidades que permiten el compromiso total de la base de datos de usuarios, la ejecución de código arbitrario en el cliente y el acceso no autorizado a funciones administrativas.

- **Total de vulnerabilidades encontradas:** 8
- **Clasificación general de riesgo:** 🔴 CRÍTICO
- **Recomendación principal:** Implementar hashing de contraseñas (Bcrypt), sanitización de salidas (DOMPurify/textContent) y un middleware de autenticación robusto inmediatamente.

---

## 2. VULNERABILIDADES ENCONTRADAS (FASE 4 Y 5)

### 2.1 Exposición de Datos Sensibles (Passwords en Texto Plano)
- **Tipo:** CWE-312: Cleartext Storage of Sensitive Information
- **Ubicación:** `server.js` L88 (`/users`), `data/users.json`
- **Severidad:** 🔴 CRÍTICA (CVSS: 9.8)
- **Descripción:** El endpoint `/users` devuelve el arreglo completo de usuarios, incluyendo contraseñas sin ningún tipo de cifrado o hashing. Además, la "base de datos" almacena las credenciales en texto legible.
- **Impacto:** Robo masivo de credenciales que permite el compromiso total de todas las cuentas.
- **Mitigación:** Utilizar `bcrypt` para hashear contraseñas antes de guardarlas y filtrar los campos sensibles en las respuestas JSON.
- **Código Seguro:**
```javascript
// Al guardar
const hash = await bcrypt.hash(password, 10);
// Al responder
const publicUsers = users.map(({ password, ...u }) => u);
res.json(publicUsers);
```

### 2.2 Cross-Site Scripting (XSS) Reflejado y Persistente
- **Tipo:** CWE-79: Cross-site Scripting
- **Ubicación:** `public/app.js` L25, `server.js` L103
- **Severidad:** 🟠 ALTA (CVSS: 8.1)
- **Descripción:** El cliente usa `.innerHTML` para renderizar respuestas del servidor sin sanitizar. El servidor permite guardar nombres de usuario con etiquetas `<script>`.
- **Impacto:** Ejecución de JavaScript malicioso, robo de cookies de sesión y redirecciones no autorizadas.
- **Mitigación:** Usar `.textContent` en el frontend y sanitizar inputs en el backend.
- **Código Seguro:**
```javascript
// Frontend
document.getElementById('output').textContent = data;
```

### 2.3 Ausencia de Autenticación en Endpoints Críticos
- **Tipo:** CWE-306: Missing Authentication for Critical Function
- **Ubicación:** `server.js` L125 (`/admin/stats`), L88 (`/users`)
- **Severidad:** 🔴 CRÍTICA (CVSS: 9.1)
- **Descripción:** Rutas administrativas y de consulta de datos son accesibles públicamente sin requerir login o tokens.
- **Impacto:** Acceso no autorizado a estadísticas del servidor y lista de usuarios.
- **Mitigación:** Implementar un middleware de sesión o JWT para proteger rutas.

### 2.4 Inyección y Bypass de Autenticación (Login Inseguro)
- **Tipo:** CWE-287: Improper Authentication
- **Ubicación:** `server.js` L73
- **Severidad:** 🟠 ALTA (CVSS: 8.8)
- **Descripción:** Uso de comparación débil (`==`) y parámetros por URL (GET) que quedan registrados en el historial del navegador y logs.
- **Impacto:** Posible bypass de lógica y exposición de credenciales en tránsito.
- **Mitigación:** Usar `===`, método POST y comparar hashes.

### 2.5 Path Traversal (Lectura de Archivos)
- **Tipo:** CWE-22: Path Traversal
- **Ubicación:** `server.js` L131 (`/logs/:file`)
- **Severidad:** 🟠 ALTA (CVSS: 7.5)
- **Descripción:** El parámetro `:file` no es validado, permitiendo potencialmente el uso de `../` para leer archivos fuera de la carpeta de logs.
- **Impacto:** Lectura de archivos de configuración o secretos del sistema.
- **Mitigación:** Validar y normalizar rutas, o restringir a una lista blanca de archivos.

---

## 3. TABLA RESUMEN (FASE 4)

| ID | Vulnerabilidad | Ubicación | Severidad | CVSS | Impacto |
|---|---|---|---|---|---|
| 1 | Info Disclosure (Passwords) | `/users` | 🔴 CRÍTICA | 9.8 | Robo de credenciales |
| 2 | Cross-Site Scripting (XSS) | `app.js` L25 | 🟠 ALTA | 8.1 | Ejecución de código |
| 3 | Missing Authentication | `/admin/stats`| 🔴 CRÍTICA | 9.1 | Acceso no autorizado |
| 4 | Insecure File Write | `/save` | 🟠 ALTA | 7.5 | Corrupción de BD |
| 5 | Path Traversal | `/logs/:file` | 🟠 ALTA | 7.5 | Lectura de archivos |
| 6 | Sensitive Data in Logs | `activity.log` | 🟡 MEDIA | 5.3 | Fuga de info |
| 7 | Error Information Leak | `server.js` L144| 🔵 BAJA | 3.7 | Exposición de stack |

---

## 4. PLAN DE ACCIÓN PRIORITARIO (FASE 6)

1. **Inmediato (Semana 1):**
   - Implementar `bcrypt` para hashing de contraseñas existentes y nuevas.
   - Reemplazar todos los `.innerHTML` por `.textContent`.
   - Desactivar el endpoint `/users` público.

2. **Urgente (Semana 2):**
   - Añadir middleware de autenticación básico.
   - Cambiar el login de GET a POST.
   - Corregir la lógica de guardado de JSON para evitar corrupción de archivos.

3. **Mejora Continua (Mes 1):**
   - Configurar un sistema de logging que oculte campos sensibles.
   - Implementar manejo de errores genérico que no exponga el stack trace.

---

## 5. RECURSOS Y REFERENCIAS
- [OWASP Top 10 - 2021](https://owasp.org/www-project-top-ten/)
- [CWE-312: Cleartext Storage](https://cwe.mitre.org/data/definitions/312.html)
- [Bcrypt Node.js Documentation](https://www.npmjs.com/package/bcrypt)
