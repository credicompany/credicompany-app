// =====================================
// NAVEGACION Y CONTROL DE PANTALLAS
// CREDICOMPANY
// CORREGIDO: AISLAMIENTO GLOBAL DE RESULTADO MENSUAL
// =====================================


// =====================================
// CONTROL CENTRAL DE RESULTADO MENSUAL
// =====================================

function controlarResultadoMensual(pantallaActiva){

    const mostrarResultado = pantallaActiva === "resultadoMensual";
    const resultados = document.querySelectorAll('[id="resultadoMensual"]');

    // Clase global: permite ocultar el módulo incluso si otro
    // JavaScript intenta cambiar su display mediante estilos inline.
    document.body.classList.toggle(
        "cc-mostrar-resultado-mensual",
        mostrarResultado
    );

    resultados.forEach(resultado => {

        resultado.hidden = !mostrarResultado;

        if(mostrarResultado){
            resultado.style.setProperty("display", "block", "important");
        }else{
            resultado.style.setProperty("display", "none", "important");
        }

    });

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

        document.querySelectorAll('[id="' + id + '"]').forEach(el => {
            el.hidden = true;
            el.style.setProperty("display", "none", "important");
        });

    });

    // Al limpiar la navegación, Resultado Mensual queda oculto.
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

    if(dashboardEl){
        dashboardEl.style.setProperty("display", "none", "important");
    }

    if(header){
        header.style.setProperty("display", "none", "important");
    }

    if(ranking){
        ranking.style.setProperty("display", "none", "important");
    }

    if(resumen){
        resumen.style.setProperty("display", "none", "important");
    }

    if(appEl){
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

    if(dashboardEl){
        dashboardEl.style.setProperty("display", "block", "important");
    }

    if(header){
        header.style.setProperty("display", "block", "important");
    }

    if(resumen){
        resumen.style.setProperty("display", "none", "important");
    }

    if(ranking){
        ranking.style.setProperty("display", "flex", "important");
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
        (typeof asesor !== "undefined") ? asesor : "";

    if(
        usuarioActual === "admin" ||
        usuarioActual === "operaciones"
    ){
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

    // ---------------------------------
    // RESTRICCIONES POR PERFIL
    // ---------------------------------

    const usuarioActual =
        (typeof asesor !== "undefined") ? asesor : "";

    if(
        p === "admin" &&
        usuarioActual !== "admin"
    ){
        alert("Acceso restringido");
        return;
    }

    if(
        p === "kpiFinanciero" &&
        usuarioActual !== "admin"
    ){
        alert("Acceso restringido");
        return;
    }

    if(
        p === "resultadoMensual" &&
        usuarioActual !== "admin"
    ){
        alert("Acceso restringido");
        return;
    }

    if(
        p === "crecimientoCartera" &&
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
    // TARIFARIO: SOLO EN SIMULADOR
    // ---------------------------------

    const tarifario = document.getElementById("modalTarifario");

    if(tarifario){
        tarifario.style.setProperty(
            "display",
            p === "simulador" ? "block" : "none",
            "important"
        );
    }

    // ---------------------------------
    // MOSTRAR PANTALLA SOLICITADA
    // ---------------------------------

    pantalla.hidden = false;
    pantalla.style.setProperty("display", "block", "important");

    // Aislamiento global:
    // Resultado Mensual solo se muestra cuando se solicita expresamente.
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

        // Refuerzo después de configurar el panel KPI.
        controlarResultadoMensual("kpi");
    }

    // ---------------------------------
    // CLIENTES
    // ---------------------------------

    if(p === "clientes"){

        const ranking = document.getElementById("rankingContainer");

        if(ranking){
            ranking.style.setProperty("display", "none", "important");
        }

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

        // Mantener Resultado Mensual oculto aunque se actualice el KPI.
        controlarResultadoMensual("kpiFinanciero");
    }

    // ---------------------------------
    // ADMINISTRACION
    // ---------------------------------

    if(p === "admin"){

        if(typeof renderUsuarios === "function"){
            renderUsuarios();
        }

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

    if(appEl){
        appEl.style.setProperty("display", "none", "important");
    }

    ocultarPantallas();

    if(resumen){
        resumen.style.setProperty("display", "none", "important");
    }

    if(historial){
        historial.style.setProperty("display", "none", "important");
    }

    controlarResultadoMensual("");

    mostrarInicio();

    if(
        typeof asesor !== "undefined" &&
        asesor === "slopez"
    ){

        const panelAsesores = document.getElementById("panelAsesores");

        if(panelAsesores){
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

    if(modalQR){
        modalQR.style.setProperty("display", "none", "important");
    }

}


// =====================================
// TARIFARIO
// =====================================

function abrirTarifario(){

    const tarifario = document.getElementById("modalTarifario");

    if(tarifario){
        tarifario.style.setProperty("display", "block", "important");
    }

}

function cerrarTarifario(){

    const tarifario = document.getElementById("modalTarifario");

    if(tarifario){
        tarifario.style.setProperty("display", "none", "important");
    }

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
// PROTECCION CSS GLOBAL DE RESULTADO MENSUAL
// =====================================

(function instalarProteccionResultadoMensual(){

    if(!document.getElementById("proteccionResultadoMensualCSS")){

        const estilo = document.createElement("style");

        estilo.id = "proteccionResultadoMensualCSS";

        estilo.textContent = `
            /* Ocultar en cualquier parte del documento, no solo dentro de #app */
            body:not(.cc-mostrar-resultado-mensual) [id="resultadoMensual"] {
                display: none !important;
            }

            /* Mostrar únicamente al entrar expresamente a Resultado Mensual */
            body.cc-mostrar-resultado-mensual [id="resultadoMensual"] {
                display: block !important;
            }

            /* El atributo hidden siempre tiene prioridad */
            [id="resultadoMensual"][hidden] {
                display: none !important;
            }
        `;

        (document.head || document.documentElement).appendChild(estilo);

    }

    // Estado inicial seguro: Resultado Mensual oculto.
    controlarResultadoMensual("");

    console.log("Protección global de Resultado Mensual instalada");

})();


console.log("Navegación CREDICOMPANY cargada");
