// =========================================================
// CREDICOMPANY V3.0 - LOGIN
// Centro Único de Carga: visible exclusivamente para ADMIN.
// Mantiene la validación local y los permisos existentes.
// =========================================================

// =========================================================
// CONTROL DE ACCESO AL CENTRO ÚNICO DE CARGA
// =========================================================
function controlarCentroUnicoCarga(esAdministrador) {
    const centro = document.getElementById("centroCargaDatos");

    if (centro) {
        centro.style.display = esAdministrador ? "block" : "none";
    }
}

function login() {
    const campoUsuario = document.getElementById("usuario");
    const campoClave = document.getElementById("clave");

    const user = (campoUsuario?.value || "").trim().toLowerCase();
    const pass = (campoClave?.value || "").trim();

    const loginDiv = document.getElementById("loginDiv");
    const dashboard = document.getElementById("dashboard");

    if (!user || !pass) {
        alert("Ingrese su usuario y contraseña.");
        return;
    }

    // Accesos internos de Administrador y Operaciones.
    if (
        (user === "admin" && pass === "1234") ||
        (user === "operaciones" && pass === "1234")
    ) {
        window.usuarioAutenticado = user;
        window.esAdmin = (user === "admin");
        asesor = user;

        if (typeof window.cargarPerfilAsesor === "function") {
            window.cargarPerfilAsesor(asesor);
        }

        if (loginDiv) loginDiv.style.display = "none";
        if (dashboard) dashboard.style.display = "block";

        const header = document.querySelector(".headerNuevo");
        const resumen = document.querySelector(".resumen");
        if (header) header.style.display = "block";
        if (resumen) resumen.style.display = "grid";

        const mostrar = (id, visible, display = "block") => {
            const elemento = document.getElementById(id);
            if (elemento) elemento.style.display = visible ? display : "none";
        };

        mostrar("boxAdmin", user === "admin", "flex");

        // El Centro Único de Carga solo se muestra al administrador.
        controlarCentroUnicoCarga(user === "admin");

        mostrar("panelAsesores", true, "grid");
        mostrar("boxKpiFinanciero", true, "flex");
        mostrar("boxResultadoMensual", true, "flex");
        mostrar("boxInteligencia", true, "flex");
        mostrar("boxCrecimientoCartera", user === "admin", "flex");

        if (typeof window.renderBotonesAsesores === "function" && user === "admin") {
            window.renderBotonesAsesores();
        }

        if (typeof window.actualizarResumen === "function") {
            window.actualizarResumen();
        }

        reproducirBienvenidaLogin(asesor);
        return;
    }

    // Acceso de asesores registrados en localStorage.
    let usuarios = [];
    try {
        usuarios = JSON.parse(localStorage.getItem("usuarios") || "[]");
        if (!Array.isArray(usuarios)) usuarios = [];
    } catch (error) {
        console.error("No se pudo leer la lista de usuarios:", error);
        usuarios = [];
    }

    const encontrado = usuarios.find(u =>
        (u.user || "").toLowerCase().trim() === user &&
        (u.pass || "").trim() === pass
    );

    if (!encontrado) {
        alert("❌ Usuario o clave incorrectos");
        return;
    }

    window.usuarioAutenticado = user;
    window.esAdmin = false;
    asesor = user;

    if (typeof window.cargarPerfilAsesor === "function") {
        window.cargarPerfilAsesor(asesor);
    }

    if (loginDiv) loginDiv.style.display = "none";
    if (dashboard) dashboard.style.display = "block";

    const nombreAsesor = document.getElementById("nombreAsesor");
    if (nombreAsesor) nombreAsesor.innerText = asesor;

    const mostrar = (id, visible, display = "block") => {
        const elemento = document.getElementById(id);
        if (elemento) elemento.style.display = visible ? display : "none";
    };

    mostrar("boxAdmin", false);
    mostrar("boxCrecimientoCartera", false);
    mostrar("panelAsesores", asesor === "slopez", "grid");

    // El Centro Único de Carga permanece oculto para todos los asesores.
    controlarCentroUnicoCarga(false);

    const accesoIndicadores = (asesor === "ebenites");
    mostrar("boxKpiFinanciero", accesoIndicadores, "flex");
    mostrar("boxResultadoMensual", accesoIndicadores, "flex");
    mostrar("boxInteligencia", accesoIndicadores, "flex");

    if (typeof window.actualizarResumen === "function") {
        window.actualizarResumen();
    }

    reproducirBienvenidaLogin(asesor);
}

// Evita que un saludo no definido o un error de voz bloquee el acceso.
function reproducirBienvenidaLogin(usuarioActual) {
    if (window.bienvenidaReproducida) return;
    window.bienvenidaReproducida = true;

    if (typeof window.hablarBienvenida === "function") {
        try {
            window.hablarBienvenida(usuarioActual);
        } catch (error) {
            console.warn("No se pudo reproducir el saludo:", error);
        }
    }
}

// Garantiza que el onclick="login()" del HTML encuentre la función.
window.controlarCentroUnicoCarga = controlarCentroUnicoCarga;
window.login = login;
