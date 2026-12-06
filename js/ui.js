// =====================================
// NAVEGACION Y CONTROL DE PANTALLAS
// CREDICOMPANY
// =====================================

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

        const elementos = document.querySelectorAll('[id="' + id + '"]');

        elementos.forEach(el => {
            el.hidden = true;
            el.style.setProperty("display", "none", "important");
        });

    });

}

const appContenedor = document.getElementById("app");

if(appContenedor){
    appContenedor.classList.remove("vista-resultado-mensual");
}


// =====================================
// OCULTAR RESULTADO MENSUAL CUANDO NO
// SE ESTA ABRIENDO ESA PANTALLA
// =====================================

function controlarResultadoMensual(pantallaActiva){

    const resultado = document.getElementById("resultadoMensual");

    if(!resultado) return;

    if(pantallaActiva === "resultadoMensual"){

        resultado.hidden = false;
        resultado.style.setProperty("display", "block", "important");

    }else{

        resultado.hidden = true;
        resultado.style.setProperty("display", "none", "important");

    }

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

}


// =====================================
// CONFIGURAR PANEL DE CARGA KPI
// =====================================

function configurarPanelKPI(){

    const panel = document.getElementById("panelCargaKPI");

    if(!panel) return;

    if(
        typeof asesor !== "undefined" &&
        (asesor === "admin" || asesor === "operaciones")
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

    // Validar que la pantalla exista
    const pantalla = document.getElementById(p);

    if(!pantalla){
        console.error("Pantalla no encontrada:", p);
        return;
    }

    // =====================================
    // RESTRICCIONES POR PERFIL
    // =====================================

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

    // =====================================
    // LIMPIAR INTERFAZ
    // =====================================

    prepararInterfaz();
    ocultarPantallas();

    // =====================================
    // TARIFARIO: SOLO EN SIMULADOR
    // =====================================

    const tarifario = document.getElementById("modalTarifario");

    if(tarifario){
        tarifario.style.setProperty(
            "display",
            p === "simulador" ? "block" : "none",
            "important"
        );
    }

    // =====================================
    // MOSTRAR LA PANTALLA SOLICITADA
    // =====================================

    pantalla.hidden = false;
    pantalla.style.setProperty("display", "block", "important");
    // Mostrar Resultado Mensual únicamente cuando se solicite
const appContenedor = document.getElementById("app");

if(appContenedor){

    if(p === "resultadoMensual"){
        appContenedor.classList.add("vista-resultado-mensual");
    }else{
        appContenedor.classList.remove("vista-resultado-mensual");
    }

}

    // IMPORTANTE:
    // Resultado Mensual es un bloque independiente dentro de #app.
    // Se fuerza su ocultamiento al entrar a KPI u otra pantalla.
    controlarResultadoMensual(p);

    // =====================================
    // CRECIMIENTO DE CARTERA
    // =====================================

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

    // =====================================
    // KPI GERENCIAL
    // =====================================

    if(p === "kpi"){
        configurarPanelKPI();
    }

    // =====================================
    // CLIENTES
    // =====================================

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

    // =====================================
    // KPI FINANCIERO
    // =====================================

    if(p === "kpiFinanciero"){

        if(typeof mostrarResumenFinanciero === "function"){
            mostrarResumenFinanciero();
        }

    }

    // =====================================
    // ADMINISTRACION
    // =====================================

    if(p === "admin"){

        if(typeof renderUsuarios === "function"){
            renderUsuarios();
        }

    }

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

    // Asegurar que Resultado Mensual no quede visible al volver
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

console.log("✅ Navegación CREDICOMPANY cargada");



// =====================================
// PROTECCIÓN DEFINITIVA: RESULTADO MENSUAL
// =====================================

(function protegerResultadoMensual(){

    const appContenedor = document.getElementById("app");
    const resultado = document.getElementById("resultadoMensual");

    if(!appContenedor || !resultado){
        console.warn("Resultado Mensual: contenedor no encontrado");
        return;
    }

    // Crear regla CSS una sola vez
    if(!document.getElementById("proteccionResultadoMensualCSS")){

        const estilo = document.createElement("style");

        estilo.id = "proteccionResultadoMensualCSS";

        estilo.textContent = `
            #app:not(.vista-resultado-mensual) #resultadoMensual {
                display: none !important;
            }
        `;

        document.head.appendChild(estilo);
    }

    // Ocultar inicialmente
    if(!appContenedor.classList.contains("vista-resultado-mensual")){
        resultado.style.setProperty("display","none","important");
    }

    // Impedir que otros módulos lo vuelvan a mostrar
    if(!window.observadorResultadoMensual){

        window.observadorResultadoMensual = new MutationObserver(() => {

            const mostrarResultado =
                appContenedor.classList.contains("vista-resultado-mensual");

            if(!mostrarResultado &&
               resultado.style.getPropertyValue("display") !== "none"){

                resultado.style.setProperty("display","none","important");
            }

        });

        window.observadorResultadoMensual.observe(resultado,{
            attributes:true,
            attributeFilter:["style"]
        });

        window.observadorResultadoMensual.observe(appContenedor,{
            attributes:true,
            attributeFilter:["class"]
        });
    }

    console.log("✅ Protección de Resultado Mensual activada");

})();

