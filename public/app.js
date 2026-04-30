/**
 * ===============================
 * APLICACIÓN CLIENTE CON VULNERABILIDADES
 * ===============================
 * VULNERABILIDADES INTENCIONALES:
 * - XSS en output
 * - Parámetros en URL sin sanitizar
 * - Exposición de endpoints de admin
 */

function login() {
    const username = document.getElementById('username').value;
    const password = document.getElementById('password').value;

    if (!username || !password) {
        document.getElementById('output').textContent = "Por favor completa todos los campos";
        return;
    }

    // SEGURO: Parámetros enviados por POST en el cuerpo de la petición
    fetch('/login', {
        method: 'POST',
        headers: {
            'Content-Type': 'application/json'
        },
        body: JSON.stringify({ username, password })
    })
        .then(res => res.text())
        .then(data => {
            // SEGURO: Se usa textContent para evitar ejecución de scripts
            document.getElementById('output').textContent = data;
        })
        .catch(err => {
            document.getElementById('output').textContent = "Error: " + err.message;
        });
}

function getUsers() {
    // VULNERABILIDAD: Endpoint de admin expuesto sin autenticación
    fetch('/users')
        .then(res => res.json())
        .then(data => {
            // VULNERABILIDAD: Se exponen todas las contraseñas
            document.getElementById('output').textContent = JSON.stringify(data, null, 2);
        })
        .catch(err => {
            document.getElementById('output').textContent = "Error: " + err.message;
        });
}

function saveUser() {
    const username = prompt("Ingresa nombre de usuario (3-20 caracteres, alfanumérico):");
    const password = prompt("Ingresa contraseña (mínimo 6 caracteres):");

    if (!username || !password) {
        document.getElementById('output').textContent = "Operación cancelada o campos vacíos";
        return;
    }

    // SEGURO: Validación y manejo de errores del servidor
    fetch('/save', {
        method: 'POST',
        headers: {
            'Content-Type': 'application/json'
        },
        body: JSON.stringify({ username, password })
    })
    .then(async res => {
        const isJson = res.headers.get('content-type')?.includes('application/json');
        const data = isJson ? await res.json() : await res.text();

        if (!res.ok) {
            throw new Error(data.error || data || "Error desconocido");
        }
        return data;
    })
    .then(data => {
        document.getElementById('output').textContent = typeof data === 'string' ? data : "Usuario guardado correctamente";
    })
    .catch(err => {
        document.getElementById('output').textContent = "⚠️ Error: " + err.message;
    });
}
