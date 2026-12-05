
// =====================================
// INICIALIZACIÓN CREDICOMPANY
// =====================================

function iniciarSistema(){

    console.log("🚀 Iniciando CREDICOMPANY...");

    iniciarResetDiario();

    if(typeof iniciarModuloInicio === "function"){
        iniciarModuloInicio();
    }

    setTimeout(() => {

        try {

            if(typeof sincronizarCartera === "function"){
                sincronizarCartera();
            }else{
                console.warn("⚠️ sincronizarCartera no disponible");
            }

            if(typeof recuperarResultadoMensualFirebase === "function"){
                recuperarResultadoMensualFirebase();
            }else{
                console.warn("⚠️ Recuperación mensual no disponible");
            }

        } catch(error){

            console.error("❌ Error de inicialización:", error);

        }

    }, 300);

}

// =====================================
// RESET DIARIO
// =====================================

function iniciarResetDiario(){

    const hoy = new Date().toLocaleDateString("en-CA");
    const ultimo = localStorage.getItem("fechaSistema");

    if(ultimo === hoy) return;

    try {

        const data = JSON.parse(
            localStorage.getItem("cartera") || "[]"
        );

        if(!Array.isArray(data)){
            throw new Error("Formato de cartera inválido");
        }

        data.forEach(c => {
            c.pagado_hoy = false;
            c.pagado_monto = 0;
        });

        localStorage.setItem("cartera", JSON.stringify(data));
        localStorage.setItem("bonosHoy", JSON.stringify({}));
        localStorage.setItem("fechaSistema", hoy);

        console.log("✅ Reset diario ejecutado");

    } catch(error){

        console.error("❌ Error en reset diario:", error);

    }

}

// =====================================
// EXPOSICIÓN DE FUNCIONES
// =====================================

window.iniciarSistema = iniciarSistema;
window.iniciarResetDiario = iniciarResetDiario;

// =====================================
// ARRANQUE
// =====================================

window.addEventListener("load", iniciarSistema, { once: true });

console.log("✅ app.js cargado");
