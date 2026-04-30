/**
 * ===============================
 * SECURE AUDIT LAB - SERVIDOR
 * Stack: Node.js (Express) + Vanilla JS
 * NOTA: Este proyecto contiene VULNERABILIDADES INTENCIONALES
 * ===============================
 */

const express = require('express');
const fs = require('fs');
const path = require('path');
const bodyParser = require('body-parser');
const bcrypt = require('bcryptjs');

const app = express();
app.use(bodyParser.json());
app.use(express.static('public'));

// ... (logsDir and logging middleware remain the same)

// ===============================
// SISTEMA DE LOGGING
// ===============================
const logsDir = path.join(__dirname, 'logs');
const connectionLogFile = path.join(logsDir, 'connections.log');
const activityLogFile = path.join(logsDir, 'activity.log');

// Crear directorio de logs si no existe
if (!fs.existsSync(logsDir)) {
    fs.mkdirSync(logsDir, { recursive: true });
}

// Middleware para logging de todas las conexiones
app.use((req, res, next) => {
    const timestamp = new Date().toISOString();
    const ip = req.ip || req.connection.remoteAddress;
    const method = req.method;
    const url = req.originalUrl;
    const userAgent = req.get('user-agent') || 'Unknown';
    
    const logEntry = `[${timestamp}] ${method} ${url} | IP: ${ip} | User-Agent: ${userAgent}\n`;
    
    // Escribir en archivo de log de conexiones
    fs.appendFileSync(connectionLogFile, logEntry);
    
    // También loguear en consola
    console.log(`[${timestamp}] ${method} ${url} (${ip})`);
    
    next();
});

// Función para loguear actividades
function logActivity(action, details) {
    const timestamp = new Date().toISOString();
    // SEGURIDAD: No loguear contraseñas en texto plano
    const safeDetails = { ...details };
    if (safeDetails.password) safeDetails.password = '********';
    
    const logEntry = `[${timestamp}] ACTION: ${action} | DETAILS: ${JSON.stringify(safeDetails)}\n`;
    fs.appendFileSync(activityLogFile, logEntry);
}

// ===============================
// Simulación de base de datos
// ===============================
const USERS_FILE = './data/users.json';
function getUsers() {
    try {
        return JSON.parse(fs.readFileSync(USERS_FILE, 'utf8'));
    } catch (err) {
        return [];
    }
}

// ===============================
// VULNERABILIDAD 1: Inyección (simulada tipo SQL) - CORREGIDO
// ===============================
app.post('/login', (req, res) => {
    const { username, password } = req.body;

    // Validación básica de entrada
    if (!username || !password || username.length > 50 || password.length > 100) {
        return res.status(400).send("Entrada inválida o demasiado larga");
    }

    logActivity('LOGIN_ATTEMPT', { username, password });

    const users = getUsers();
    // SEGURO: Comparación estricta y uso de bcrypt
    const user = users.find(u => u.username === username);

    if (user && bcrypt.compareSync(password, user.password)) {
        res.send(`Bienvenido ${user.username}`);
        logActivity('LOGIN_SUCCESS', { username });
    } else {
        res.status(401).send("Error: usuario o contraseña incorrectos");
        logActivity('LOGIN_FAILED', { username, reason: 'Invalid credentials' });
    }
});

// ===============================
// VULNERABILIDAD 2: Exposición de datos sensibles - CORREGIDO
// ===============================
app.get('/users', (req, res) => {
    // SEGURO: Deshabilitado acceso público / Filtrado de datos
    logActivity('GET_ALL_USERS_ATTEMPT', { status: 'DENIED' });
    res.status(403).json({ error: "Acceso denegado. Este endpoint ha sido deshabilitado por seguridad." });
});

// ===============================
// VULNERABILIDAD 3: Escritura insegura en archivo - CORREGIDO
// ===============================
app.post('/save', (req, res) => {
    const { username, password } = req.body;

    // --- VALIDACIÓN DE ENTRADA (NUEVA) ---
    if (!username || !password) {
        return res.status(400).json({ error: "Faltan datos obligatorios" });
    }

    // Validar longitud
    if (username.length < 3 || username.length > 20) {
        return res.status(400).json({ error: "El usuario debe tener entre 3 y 20 caracteres" });
    }
    if (password.length < 6) {
        return res.status(400).json({ error: "La contraseña debe tener al menos 6 caracteres" });
    }

    // Validar caracteres (Alfanumérico para el usuario)
    const usernameRegex = /^[a-zA-Z0-9_]+$/;
    if (!usernameRegex.test(username)) {
        return res.status(400).json({ error: "El usuario solo puede contener letras, números y guiones bajos" });
    }

    // Prevenir saltos de línea y caracteres de control
    if (/[\r\n\t]/.test(username) || /[\r\n\t]/.test(password)) {
        return res.status(400).json({ error: "No se permiten saltos de línea ni tabulaciones" });
    }
    // --------------------------------------

    logActivity('SAVE_USER', { username });

    const users = getUsers();
    
    // Verificar si el usuario ya existe
    if (users.find(u => u.username === username)) {
        return res.status(400).json({ error: "El usuario ya existe" });
    }

    // SEGURO: Hashing de contraseña y escritura correcta de JSON
    const hashedPassword = bcrypt.hashSync(password, 10);
    users.push({ username, password: hashedPassword });

    fs.writeFileSync(USERS_FILE, JSON.stringify(users, null, 2));

    res.send("Usuario registrado exitosamente");
});

// ===============================
// MIDDLEWARE DE AUTENTICACIÓN (BÁSICO)
// ===============================
const ADMIN_KEY = "admin123"; // En producción usar variables de entorno

function authMiddleware(req, res, next) {
    const authHeader = req.headers['x-auth-key'];
    if (authHeader === ADMIN_KEY) {
        next();
    } else {
        logActivity('UNAUTHORIZED_ACCESS', { path: req.path, ip: req.ip });
        res.status(401).json({ error: "No autorizado. Se requiere X-Auth-Key válida." });
    }
}

// ===============================
// VULNERABILIDAD 4: Manejo deficiente de errores - CORREGIDO
// ===============================
app.get('/error', (req, res) => {
    logActivity('ERROR_TEST', { triggered: true });
    // Lanzar error para probar el middleware de manejo de errores
    const err = new Error("Error interno del servidor");
    err.status = 500;
    throw err;
});

// ===============================
// ENDPOINT BONUS: Lectura de logs (CORREGIDO)
// ===============================
app.get('/logs/:file', authMiddleware, (req, res) => {
    const file = req.params.file;
    
    // SEGURO: Validación de Path Traversal (evitar .. y /)
    if (file.includes('..') || file.includes('/') || file.includes('\\')) {
        return res.status(400).send('Nombre de archivo inválido');
    }

    logActivity('READ_LOGS', { file });
    
    try {
        const filePath = path.join(logsDir, file);
        if (fs.existsSync(filePath)) {
            const content = fs.readFileSync(filePath, 'utf-8');
            res.type('text/plain').send(content);
        } else {
            res.status(404).send('Archivo no encontrado');
        }
    } catch (err) {
        res.status(500).send('Error al leer el archivo');
    }
});

// ===============================
// ENDPOINT DE ADMIN (PROTEGIDO)
// ===============================
app.get('/admin/stats', authMiddleware, (req, res) => {
    logActivity('ADMIN_STATS_REQUEST', { timestamp: new Date() });
    
    const users = getUsers();
    res.json({
        totalUsers: users.length,
        serverTime: new Date(),
        uptime: process.uptime(),
        environment: 'Secure Lab'
    });
});

// ===============================
// Manejo de errores (SEGURO)
// ===============================
app.use((err, req, res, next) => {
    console.error('Error:', err.message);
    logActivity('ERROR_OCCURRED', { error: err.message });
    
    // SEGURO: No exponer stack trace al usuario
    res.status(err.status || 500).json({
        error: "Ha ocurrido un error interno en el servidor",
        code: err.status || 500
    });
});

// ===============================
// Inicio del servidor
// ===============================
const PORT = 3001;
app.listen(PORT, () => {
    console.log(`\n${'='.repeat(50)}`);
    console.log(`🔐 Secure Audit Lab iniciado`);
    console.log(`📍 URL: http://localhost:${PORT}`);
    console.log(`📊 Logs: ./logs/`);
    console.log(`${'='.repeat(50)}\n`);
    
    logActivity('SERVER_START', { port: PORT, timestamp: new Date() });
});
