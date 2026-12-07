// =====================================
// NAVEGACION Y CONTROL DE PANTALLAS
// CREDICOMPANY
// VERSION CONSOLIDADA
// - Resultado Mensual aislado del KPI y de las demas pantallas.
// - Tarifario oculto al iniciar y solo se abre mediante su boton.
// - Conserva las funciones de navegacion, QR y permisos.
// =====================================


// =====================================
// UTILIDAD: OCULTAR UN ELEMENTO
// =====================================

function ccOcultarElemento(elemento){
    if(!elemento) return;
    elemento.hidden = true;
    elemento.style.setProperty("display", "none", "important");
}

function ccMostrarElemento(elemento, display = "block"){
    if(!elemento) return;
    elemento.hidden = false;
    elemento.style.setProperty("display", display, "important");
}


// =====================================
// CONTROL CENTRAL DE RESULTADO MENSUAL
// =====================================

function controlarResultadoMensual(pantallaActiva){

    const mostrarResultado = pantallaActiva === "resultadoMensual";
    const resultados = document.querySelectorAll('[id="resultadoMensual"]');

    // Estado global: el CSS impide que otros estilos lo hagan aparecer
    // cuando el usuario se encuentra en otra pantalla.
    document.body.classList.toggle(
        "cc-mostrar-resultado-mensual",
        mostrarResultado
    );

    // Primero ocultamos todas las instancias que pudieran existir.
    resultados.forEach(resultado => ccOcultarElemento(resultado));

    // Solo se muestra el contenedor principal solicitado expresamente.
    // Si existen IDs duplicados, no se muestran todos simultáneamente.
    if(mostrarResultado){
        const resultadoPrincipal = document.getElementById("resultadoMensual");
        ccMostrarElemento(resultadoPrincipal);
    }

    const appContenedor = document.getElementById("app");

    if(appContenedor){
        appContenedor.classList.toggle(
            "vista-resultado-mensual",
            mostrarResultado
        );
    }
}


// =====================================
// OCULTAR TODAS LAS PANTALLAS
// =====================================

function ocultarPantallas(){

    const pantallas = [
        "simulador",
        "clientes",
        "pagos",
        "admin",
        "kpi",
        "kpiFinanciero",
        "resultadoMensual",
        "historialDiv",
        "historialGestionesDiv",
        "historialClienteDiv",
        "crecimientoCartera"
    ];

    pantallas.forEach(id => {
        document.querySelectorAll('[id="' + id + '"]').forEach(ccOcultarElemento);
    });

    controlarResultadoMensual("");

}


// =====================================
// PREPARAR INTERFAZ
// =====================================

function prepararInterfaz(){

    const dashboardEl = document.getElementById("dashboard");
    const header = document.querySelector(".headerNuevo");
    const ranking = document.getElementById("rankingContainer");
    const resumen = document.querySelector(".resumen");
    const appEl = document.getElementById("app");

    ccOcultarElemento(dashboardEl);
    ccOcultarElemento(header);
    ccOcultarElemento(ranking);
    ccOcultarElemento(resumen);

    if(appEl){
        appEl.hidden = false;
        appEl.style.setProperty("display", "block", "important");
    }

}


// =====================================
// MOSTRAR INICIO
// =====================================

function mostrarInicio(){

    const dashboardEl = document.getElementById("dashboard");
    const header = document.querySelector(".headerNuevo");
    const resumen = document.querySelector(".resumen");
    const ranking = document.getElementById("rankingContainer");
    const appEl = document.getElementById("app");

    // Al regresar al inicio, ninguna pantalla interna debe quedar visible.
    ocultarPantallas();

    ccMostrarElemento(dashboardEl);
    ccMostrarElemento(header);
    ccOcultarElemento(resumen);

    if(ranking){
        ranking.hidden = false;
        ranking.style.setProperty("display", "flex", "important");
    }

    if(appEl){
        appEl.hidden = true;
        appEl.style.setProperty("display", "none", "important");
    }

    controlarResultadoMensual("");

}


// =====================================
// CONFIGURAR PANEL DE CARGA KPI
// =====================================

function configurarPanelKPI(){

    const panel = document.getElementById("panelCargaKPI");
    if(!panel) return;

    const usuarioActual =
        (typeof asesor !== "undefined") ? String(asesor).toLowerCase() : "";

    if(usuarioActual === "admin" || usuarioActual === "operaciones"){
        panel.style.setProperty("display", "flex", "important");
    }else{
        panel.style.setProperty("display", "none", "important");
    }

}


// =====================================
// MOSTRAR PANTALLA
// =====================================

function mostrar(p){

    const pantalla = document.getElementById(p);

    if(!pantalla){
        console.error("Pantalla no encontrada:", p);
        return;
    }

    const usuarioActual =
        (typeof asesor !== "undefined") ? String(asesor).toLowerCase() : "";

    // ---------------------------------
    // RESTRICCIONES POR PERFIL
    // ---------------------------------

    if(p === "admin" && usuarioActual !== "admin"){
        alert("Acceso restringido");
        return;
    }

    if(
        (p === "kpiFinanciero" ||
         p === "resultadoMensual" ||
         p === "crecimientoCartera") &&
        usuarioActual !== "admin"
    ){
        alert("Acceso restringido");
        return;
    }

    // ---------------------------------
    // LIMPIAR INTERFAZ
    // ---------------------------------

    prepararInterfaz();
    ocultarPantallas();

    // ---------------------------------
    // TARIFARIO
    // Nunca se abre automáticamente al entrar al simulador.
    // Se abre únicamente mediante abrirTarifario().
    // Al cambiar a otra pantalla se cierra.
    // ---------------------------------

    const tarifario = document.getElementById("modalTarifario");

    if(tarifario && p !== "simulador"){
        ccOcultarElemento(tarifario);
    }

    // ---------------------------------
    // MOSTRAR PANTALLA SOLICITADA
    // ---------------------------------

    ccMostrarElemento(pantalla);

    // Resultado Mensual solo puede quedar visible en su propia pantalla.
    controlarResultadoMensual(p);

    // ---------------------------------
    // CRECIMIENTO DE CARTERA
    // ---------------------------------

    if(
        p === "crecimientoCartera" &&
        typeof cargarHistoricoCrecimientoCartera === "function"
    ){
        cargarHistoricoCrecimientoCartera();
    }

    if(
        p === "crecimientoCartera" &&
        typeof restaurarEstadoCrecimientoCartera === "function"
    ){
        restaurarEstadoCrecimientoCartera();
    }

    // ---------------------------------
    // KPI GERENCIAL
    // ---------------------------------

    if(p === "kpi"){
        configurarPanelKPI();

        // Reafirmar el aislamiento del Resultado Mensual.
        controlarResultadoMensual("kpi");
    }

    // ---------------------------------
    // CLIENTES
    // ---------------------------------

    if(p === "clientes"){

        const ranking = document.getElementById("rankingContainer");
        ccOcultarElemento(ranking);

        setTimeout(function(){

            if(typeof actualizarResumen === "function"){
                actualizarResumen();
            }

            if(typeof filtrarMora === "function"){
                filtrarMora(0, 1000);
            }

        }, 50);

    }

    // ---------------------------------
    // KPI FINANCIERO
    // ---------------------------------

    if(p === "kpiFinanciero"){

        if(typeof mostrarResumenFinanciero === "function"){
            mostrarResumenFinanciero();
        }

        controlarResultadoMensual("kpiFinanciero");
    }

    // ---------------------------------
    // ADMINISTRACION
    // ---------------------------------

    if(p === "admin" && typeof renderUsuarios === "function"){
        renderUsuarios();
    }

    console.log("PANTALLA ACTIVA:", p);
    console.log(
        "RESULTADO MENSUAL VISIBLE:",
        p === "resultadoMensual"
    );

}


// =====================================
// VOLVER AL INICIO
// =====================================

function volver(){

    const appEl = document.getElementById("app");
    const resumen = document.querySelector(".resumen");
    const historial = document.getElementById("historialDiv");
    const tarifario = document.getElementById("modalTarifario");

    ocultarPantallas();
    ccOcultarElemento(resumen);
    ccOcultarElemento(historial);
    ccOcultarElemento(tarifario);

    if(appEl){
        appEl.hidden = true;
        appEl.style.setProperty("display", "none", "important");
    }

    controlarResultadoMensual("");
    mostrarInicio();

    if(
        typeof asesor !== "undefined" &&
        String(asesor).toLowerCase() === "slopez"
    ){
        const panelAsesores = document.getElementById("panelAsesores");

        if(panelAsesores){
            panelAsesores.hidden = false;
            panelAsesores.style.setProperty("display", "grid", "important");
        }
    }

}


// =====================================
// QR - ABRIR
// =====================================

async function abrirQR(el){

    if(!el) return;

    const imagen = el.querySelector("img");
    if(!imagen) return;

    const imgQR = document.getElementById("imgQR");
    const modalQR = document.getElementById("modalQR");

    if(imgQR){
        imgQR.src = imagen.src;
    }

    if(modalQR){
        modalQR.hidden = false;
        modalQR.style.setProperty("display", "flex", "important");
    }

    window.imagenPagoSeleccionada = imagen.src;

}


// =====================================
// COMPARTIR MEDIO DE PAGO POR WHATSAPP
// =====================================

async function compartirMedioPagoWhatsApp(){

    const urlImagen = window.imagenPagoSeleccionada;

    if(!urlImagen){
        alert("No se ha seleccionado una imagen.");
        return;
    }

    try{

        if(!navigator.share){
            alert("Este navegador no permite compartir archivos directamente.");
            return;
        }

        const respuesta = await fetch(urlImagen);

        if(!respuesta.ok){
            throw new Error("No se pudo obtener la imagen.");
        }

        const blob = await respuesta.blob();

        const archivo = new File(
            [blob],
            "Cuenta-Credicompany.jpg",
            { type: blob.type || "image/jpeg" }
        );

        if(
            navigator.canShare &&
            !navigator.canShare({ files: [archivo] })
        ){
            alert("El dispositivo no permite compartir este archivo.");
            return;
        }

        await navigator.share({
            files: [archivo],
            title: "Medios de pago CREDICOMPANY"
        });

    }catch(error){

        console.error("Error al compartir medio de pago:", error);
        alert("No se pudo compartir la imagen. Inténtalo nuevamente.");

    }

}


// =====================================
// CERRAR QR
// =====================================

function cerrarQR(){

    const modalQR = document.getElementById("modalQR");
    ccOcultarElemento(modalQR);

}


// =====================================
// TARIFARIO
// =====================================

function abrirTarifario(){

    const tarifario = document.getElementById("modalTarifario");
    const simulador = document.getElementById("simulador");

    // Evita abrir el tarifario desde el inicio u otra pantalla.
    if(!simulador || simulador.hidden){
        console.warn("El tarifario solo puede abrirse desde el simulador.");
        return;
    }

    if(tarifario){
        tarifario.hidden = false;
        tarifario.style.setProperty("display", "block", "important");
    }

}

function cerrarTarifario(){

    const tarifario = document.getElementById("modalTarifario");
    ccOcultarElemento(tarifario);

}


// =====================================
// EXPONER FUNCIONES GLOBALMENTE
// =====================================

window.ocultarPantallas = ocultarPantallas;
window.controlarResultadoMensual = controlarResultadoMensual;
window.prepararInterfaz = prepararInterfaz;
window.mostrarInicio = mostrarInicio;
window.configurarPanelKPI = configurarPanelKPI;
window.mostrar = mostrar;
window.volver = volver;
window.abrirQR = abrirQR;
window.compartirMedioPagoWhatsApp = compartirMedioPagoWhatsApp;
window.cerrarQR = cerrarQR;
window.abrirTarifario = abrirTarifario;
window.cerrarTarifario = cerrarTarifario;


// =====================================
// PROTECCION CSS GLOBAL
// =====================================

(function instalarProteccionesGlobales(){

    if(!document.getElementById("proteccionNavegacionCredicompanyCSS")){

        const estilo = document.createElement("style");
        estilo.id = "proteccionNavegacionCredicompanyCSS";

        estilo.textContent = `
            /* Resultado Mensual permanece oculto fuera de su pantalla. */
            body:not(.cc-mostrar-resultado-mensual) [id="resultadoMensual"] {
                display: none !important;
            }

            /* Solo se muestra cuando está activo y no tiene hidden. */
            body.cc-mostrar-resultado-mensual
            [id="resultadoMensual"]:not([hidden]) {
                display: block !important;
            }

            [id="resultadoMensual"][hidden] {
                display: none !important;
            }

            /* El tarifario nunca debe aparecer por defecto. */
            #modalTarifario[hidden] {
                display: none !important;
            }
        `;

        (document.head || document.documentElement).appendChild(estilo);
    }

    // Estado inicial seguro.
    controlarResultadoMensual("");

    const tarifarioInicial = document.getElementById("modalTarifario");
    ccOcultarElemento(tarifarioInicial);

    console.log("Protecciones globales de navegación instaladas");

})();


console.log("Navegación CREDICOMPANY cargada");
