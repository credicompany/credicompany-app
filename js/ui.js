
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

        const el = document.getElementById(id);

        if(el){
            el.style.setProperty("display", "none", "important");
        }

    });

}
 
// =====================================
// PREPARAR INTERFAZ
// =====================================

function prepararInterfaz(){

    dashboard.style.display = "none";

    document.querySelector(".headerNuevo").style.display = "none";

    document.getElementById("rankingContainer").style.display = "none";

    document.querySelector(".resumen").style.display = "none";

    app.style.display = "block";

}


// =====================================
// MOSTRAR INICIO
// =====================================

function mostrarInicio(){

    dashboard.style.display = "block";

    document.querySelector(".headerNuevo").style.display = "block";

    document.querySelector(".resumen").style.display = "none";

    document.getElementById("rankingContainer").style.display = "flex";

}

function configurarPanelKPI(){

    const panel = document.getElementById("panelCargaKPI");

    if(!panel) return;

    // ADMINISTRADOR Y OPERACIONES PUEDEN CARGAR KPI
    if(
        asesor === "admin" ||
        asesor === "operaciones"
    ){

        panel.style.setProperty("display","flex","important");

    }else{

        panel.style.setProperty("display","none","important");

    }

}

function mostrar(p){

    // =====================================
    // VALIDAR QUE EXISTA LA PANTALLA
    // =====================================

    const pantalla = document.getElementById(p);

    if(!pantalla){
        console.error("Pantalla no encontrada:", p);
        return;
    }

    // =====================================
    // RESTRICCIONES POR PERFIL
    // =====================================

    if(
        p === "admin" &&
        asesor !== "admin"
    ){
        alert("Acceso restringido");
        return;
    }

    if(
        p === "kpiFinanciero" &&
        asesor !== "admin"
    ){
        alert("Acceso restringido");
        return;
    }

    if(
        p === "resultadoMensual" &&
        asesor !== "admin"
    ){
        alert("Acceso restringido");
        return;
    }

    if(
        p === "crecimientoCartera" &&
        asesor !== "admin"
    ){
        alert("Acceso restringido");
        return;
    }

    // =====================================
    // PREPARAR Y LIMPIAR INTERFAZ
    // =====================================

    prepararInterfaz();

    ocultarPantallas();

    // =====================================
    // MOSTRAR TARIFARIO SOLO EN SIMULADOR
    // =====================================

    const tarifario = document.getElementById("modalTarifario");

    if(tarifario){
        tarifario.style.display =
            p === "simulador" ? "block" : "none";
    }

    // =====================================
    // MOSTRAR UNA SOLA PANTALLA
    // =====================================

    pantalla.style.setProperty("display", "block", "important");

    // =====================================
// AISLAMIENTO DE RESULTADO MENSUAL
// =====================================

document.querySelectorAll("#resultadoMensual").forEach(el => {

    if(p !== "resultadoMensual"){

        el.style.setProperty("display", "none", "important");

    }

});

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
            ranking.style.display = "none";
        }

        setTimeout(function(){

            actualizarResumen();
            filtrarMora(0,1000);

        },50);

    }

    // =====================================
    // KPI FINANCIERO
    // =====================================

    if(p === "kpiFinanciero"){
        mostrarResumenFinanciero();
    }

    // =====================================
    // ADMINISTRACIÓN
    // =====================================

    if(p === "admin"){
        renderUsuarios();
    }

}

function volver(){

app.style.display="none";

ocultarPantallas();

document.querySelector(".resumen").style.display = "none";

document.getElementById("historialDiv").style.display="none";

mostrarInicio();
if(asesor === "slopez"){
document.getElementById("panelAsesores").style.display="grid";
}

}
// QR
async function abrirQR(el){

    const imagen = el.querySelector("img");

    imgQR.src = imagen.src;

    modalQR.style.display = "flex";

    // Guardar imagen seleccionada
    window.imagenPagoSeleccionada = imagen.src;

}

async function compartirMedioPagoWhatsApp(){

    alert("PRUEBA NUEVA DE COMPARTIR");

    const urlImagen = window.imagenPagoSeleccionada;

    if(!urlImagen){
        alert("No se ha seleccionado una imagen.");
        return;
    }

    const respuesta = await fetch(urlImagen);
    const blob = await respuesta.blob();

    const archivo = new File(
        [blob],
        "Cuenta-Credicompany.jpg",
        {
            type:"image/jpeg"
        }
    );

    await navigator.share({
        files:[archivo]
    });
}
function cerrarQR(){modalQR.style.display="none";}
function abrirTarifario(){

document.getElementById("modalTarifario").style.display = "block";

}

function cerrarTarifario(){

document.getElementById("modalTarifario").style.display = "none";

}
