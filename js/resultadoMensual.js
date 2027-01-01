// =====================================
// CARGAR RESULTADO MENSUAL
// =====================================

async function cargarResultadoMensual(){
    recuperarIngresos();
    recuperarGastos();

    // Esperar a que Firebase entregue los datos antes de pintar el cuadro.
    await Promise.all([
        recuperarResultadoMensualFirebase(),
        recuperarDataGeneralResultado(),
        recuperarCuadroGerencialMensual()
    ]);

    actualizarResultadoMensual();
    mostrarRentabilidadAsesor();
    actualizarCuadroGerencialMensual();
    cargarHistoricoResultado();
}
// =====================================
// ACTUALIZAR RESULTADO MENSUAL
// =====================================

function actualizarResultadoMensual(){
    let ingresos = 0;
    let gastos = 0;

    let datosGastos =
    JSON.parse(localStorage.getItem("resultadoGastos")) || [];
// =====================================
// LEER TOTALES GUARDADOS
// =====================================

let totalInteres =
parseFloat(localStorage.getItem("rmInteres")) || 0;

let totalMoraReal =
parseFloat(localStorage.getItem("rmMoraReal")) || 0;

ingresos =
totalInteres + totalMoraReal; 

    // =====================================
// SUMAR SOLO LA COLUMNA MONTO
// =====================================

gastos =
Number(localStorage.getItem("rmGastos")) || 0;

    let utilidadOperativa = ingresos - gastos;

    let utilidadNeta = utilidadOperativa;
document.getElementById("rmIngresos").innerHTML =
"S/ " + ingresos.toLocaleString("es-PE",{
minimumFractionDigits:2
});

    document.getElementById("rmGastos").innerHTML =
    "S/ " + gastos.toLocaleString("es-PE", {
        minimumFractionDigits:2
    });

    document.getElementById("rmOperativa").innerHTML =
    "S/ " + utilidadOperativa.toLocaleString("es-PE", {
        minimumFractionDigits:2
    });

    document.getElementById("rmNeta").innerHTML =
    "S/ " + utilidadNeta.toLocaleString("es-PE", {
        minimumFractionDigits:2
    });
document.getElementById("rmInteres").innerHTML =
"S/ " + totalInteres.toLocaleString("es-PE", {
minimumFractionDigits:2
});

document.getElementById("rmMoraReal").innerHTML =
"S/ " + totalMoraReal.toLocaleString("es-PE", {
minimumFractionDigits:2
});

document.getElementById("rmTotalIngresos").innerHTML =
"S/ " + ingresos.toLocaleString("es-PE", {
minimumFractionDigits:2
});

}
// =====================================
// CARGAR EXCEL INGRESOS
// =====================================

function cargarExcelIngresos(){

let archivo =
document.getElementById("excelIngresos").files[0];

if(!archivo){

alert("Seleccione el archivo de ingresos");

return;

}

let lector = new FileReader();

lector.onload = function(e){

let data =
new Uint8Array(e.target.result);

let wb =
XLSX.read(data,{type:"array"});

let hoja =
wb.Sheets[wb.SheetNames[0]];

let json =
XLSX.utils.sheet_to_json(hoja,{
    range:3
});

// Acumular los importes por mes para el cuadro gerencial anual.
// Si se vuelve a cargar un mes, ese mes se reemplaza y no se duplica.
actualizarAcumuladoMensualDesdeIngresos(json);

 // =====================================
// OBTENER PERÍODO DEL EXCEL
// =====================================

let primeraFila = json[0];

let nombreFecha =
Object.keys(primeraFila).find(c =>
c.toUpperCase().includes("FECHA")
);

let periodo =
obtenerPeriodoExcel(
primeraFila[nombreFecha]
);

if(!periodo){

    alert("No se pudo obtener el período del archivo de ingresos.");

    return;

}

localStorage.setItem(
"rmPeriodo",
periodo
);
    
    // =====================================
// OBTENER FILA TOTAL
// =====================================

let ultimaFila =
json.find(f => String(f["CUOTA"]).trim() === "TOTAL");

if(!ultimaFila){

    alert("No se encontró la fila TOTAL.");

    return;

}

let totalInteres =
parseFloat(ultimaFila["INTERES"]) || 0;

let totalMoraReal =
parseFloat(ultimaFila["MORA REAL"]) || 0;

localStorage.setItem(
"rmInteres",
totalInteres
);

localStorage.setItem(
"rmMoraReal",
totalMoraReal
);
localStorage.setItem(
"resultadoIngresos",
JSON.stringify(json)
);
// =====================================
// RENTABILIDAD POR ASESOR
// =====================================

let rankingAsesor = {};

json.forEach(f=>{

    // Ignorar fila TOTAL
    if(String(f["CUOTA"]).trim().toUpperCase()=="TOTAL") return;

    let asesor = (f["ASESOR"] || "SIN ASESOR").toString().trim();

    let interes = Number(f["INTERES"]) || 0;

    let moraReal = Number(f["MORA REAL"]) || 0;

    if(!rankingAsesor[asesor]){

        rankingAsesor[asesor]={
            interes:0,
            moraReal:0
        };

    }

    rankingAsesor[asesor].interes += interes;

    rankingAsesor[asesor].moraReal += moraReal;

});

localStorage.setItem(
"rankingRentabilidadAsesor",
JSON.stringify(rankingAsesor)
);
    localStorage.setItem(
"nombreResultadoIngresos",
archivo.name
);

const etiquetaArchivoIngresos = document.getElementById("archivoIngresosActivo");
if (etiquetaArchivoIngresos) etiquetaArchivoIngresos.textContent = "📂 " + archivo.name;

actualizarResultadoMensual();
mostrarRentabilidadAsesor();
actualizarCuadroGerencialMensual();
guardarCuadroGerencialMensualFirebase();
guardarResultadoMensualFirebase();

cargarHistoricoResultado();

alert("✅ Archivo de ingresos cargado");

};

lector.readAsArrayBuffer(archivo);

}
// =====================================
// CARGAR EXCEL GASTOS
// =====================================

function cargarExcelGastos(){

let archivo =
document.getElementById("excelGastos").files[0];

if(!archivo){

alert("Seleccione el archivo de gastos");

return;

}

let lector = new FileReader();

lector.onload = function(e){

let data =
new Uint8Array(e.target.result);

let wb =
XLSX.read(data,{type:"array"});

let hoja =
wb.Sheets[wb.SheetNames[0]];

let json =
XLSX.utils.sheet_to_json(hoja,{
    range:3
});

// Acumular los gastos por mes para el cuadro gerencial anual.
actualizarAcumuladoMensualDesdeGastos(json);

// =====================================
// PERÍODO DEL EXCEL GASTOS
// =====================================

let primeraFila = json[0];

let nombreFecha =
Object.keys(primeraFila).find(c =>
c.toUpperCase().includes("FECHA")
);

let periodo =
obtenerPeriodoExcel(
primeraFila[nombreFecha]
);

if(!periodo){

    alert("No se pudo obtener el período del archivo de gastos.");

    return;

}
let periodoIngresos =
localStorage.getItem("rmPeriodo");

if(periodoIngresos && periodoIngresos !== periodo){

    alert(
    "Los archivos de ingresos y gastos pertenecen a meses diferentes."
    );

    return;

}
// =====================================
// SUMAR COLUMNA MONTO
// =====================================

let totalGastos = 0;

json.forEach(f=>{

    console.log("FILA GASTOS:", f);

    totalGastos +=
    Number(f["Monto"]) || 0;

});

localStorage.setItem(
"rmGastos",
totalGastos
);
localStorage.setItem(
"resultadoGastos",
JSON.stringify(json)
);
localStorage.setItem(
"nombreResultadoGastos",
archivo.name
);

alert("LLEGUÉ AQUÍ");

const etiquetaArchivoGastos = document.getElementById("archivoGastosActivo");
if (etiquetaArchivoGastos) etiquetaArchivoGastos.textContent = "📂 " + archivo.name;

actualizarResultadoMensual();
actualizarCuadroGerencialMensual();
guardarCuadroGerencialMensualFirebase();
console.log("TOTAL GASTOS:", totalGastos);
console.log("ARCHIVO:", archivo.name);
console.log("PERIODO:", periodo);
    
    
guardarResultadoMensualFirebase();

cargarHistoricoResultado();

alert("✅ Archivo de gastos cargado");
};

lector.readAsArrayBuffer(archivo);

}
// =====================================
// RECUPERAR INGRESOS
// =====================================

function recuperarIngresos(){

let nombre =
localStorage.getItem(
"nombreResultadoIngresos"
);

if(nombre){

const etiquetaArchivoIngresos = document.getElementById("archivoIngresosActivo");
if (etiquetaArchivoIngresos) etiquetaArchivoIngresos.textContent = "📂 " + nombre;

}

}

// =====================================
// RECUPERAR GASTOS
// =====================================

function recuperarGastos(){

let nombre =
localStorage.getItem(
"nombreResultadoGastos"
);

if(nombre){

const etiquetaArchivoGastos = document.getElementById("archivoGastosActivo");
if (etiquetaArchivoGastos) etiquetaArchivoGastos.textContent = "📂 " + nombre;

}

}

// =====================================
// GUARDAR RESULTADO MENSUAL FIREBASE
// =====================================

function guardarResultadoMensualFirebase(){
const datosGuardar = {

    ingresos:
    Number(localStorage.getItem("rmInteres") || 0) +
    Number(localStorage.getItem("rmMoraReal") || 0),

    interes:
    Number(localStorage.getItem("rmInteres") || 0),

    moraReal:
    Number(localStorage.getItem("rmMoraReal") || 0),

    gastos:
    Number((Number(localStorage.getItem("rmGastos") || 0)).toFixed(2)),

   utilidadOperativa:
Number((
    (Number(localStorage.getItem("rmInteres") || 0) +
    Number(localStorage.getItem("rmMoraReal") || 0))
    -
    Number(localStorage.getItem("rmGastos") || 0)
).toFixed(2)),

utilidadNeta:
Number((
    (Number(localStorage.getItem("rmInteres") || 0) +
    Number(localStorage.getItem("rmMoraReal") || 0))
    -
    Number(localStorage.getItem("rmGastos") || 0)
).toFixed(2)),

    nombreResultadoIngresos:
    localStorage.getItem("nombreResultadoIngresos") || "",

    nombreResultadoGastos:
    localStorage.getItem("nombreResultadoGastos") || "",

    rankingRentabilidadAsesor:
    JSON.parse(localStorage.getItem("rankingRentabilidadAsesor")) || {},

    fecha:
    new Date().toLocaleString("es-PE")

};

console.log("===== RESULTADO MENSUAL =====");
console.log(datosGuardar);

    Object.entries(datosGuardar).forEach(([k,v])=>{

    if(v===undefined){

        console.error("❌ UNDEFINED:",k);

    }

});
firebase.database()
.ref("resultadoMensual/actual")
.set(datosGuardar)
.then(()=>{

    console.log("✅ Resultado mensual guardado");

})
.catch(err=>{

    console.error("❌ Error:", err);

});
    
// =====================================
// OBTENER PERÍODO DEL MES CARGADO
// =====================================

let periodo =
localStorage.getItem("rmPeriodo");
    if(!periodo){

    alert("No se pudo determinar el período del archivo.");

    return;

}
console.log("=== HISTORICO ===");
console.log("Periodo:", periodo);
console.log("Ingresos:", Number(localStorage.getItem("rmInteres") || 0) +
Number(localStorage.getItem("rmMoraReal") || 0));
console.log("Gastos:", Number(localStorage.getItem("rmGastos") || 0));
firebase.database()
.ref("resultadoMensual/historico/" + periodo)
.set({

    periodo: periodo,

    ingresos:
    Number(localStorage.getItem("rmInteres") || 0) +
    Number(localStorage.getItem("rmMoraReal") || 0),

    interes:
    Number(localStorage.getItem("rmInteres") || 0),

    moraReal:
    Number(localStorage.getItem("rmMoraReal") || 0),

    gastos:
    Number(localStorage.getItem("rmGastos") || 0),

    utilidad:
    Number((
        (Number(localStorage.getItem("rmInteres") || 0) +
        Number(localStorage.getItem("rmMoraReal") || 0))
        -
        Number(localStorage.getItem("rmGastos") || 0)
    ).toFixed(2)),

    fecha:
    new Date().toLocaleString("es-PE")

});
}
// =====================================
// RECUPERAR RESULTADO MENSUAL FIREBASE
// =====================================

function recuperarResultadoMensualFirebase(){
    if(typeof firebase === "undefined" || !firebase.database) return Promise.resolve();

    return firebase.database()
.ref("resultadoMensual/actual")
.once("value")
.then((snapshot)=>{

    console.log("===== SNAPSHOT RESULTADO =====");
    console.log(snapshot.exists());

    if(!snapshot.exists()){
        console.log("❌ No existe resultadoMensual/actual");
        return;
    }

    let datos = snapshot.val();

    console.log("===== DATOS FIREBASE =====");
    console.log(datos);

localStorage.setItem(
"rmInteres",
datos.interes || 0
);

localStorage.setItem(
"rmMoraReal",
datos.moraReal || 0
);

localStorage.setItem(
"rmGastos",
datos.gastos || 0
);

localStorage.setItem(
"nombreResultadoIngresos",
datos.nombreResultadoIngresos || ""
);

localStorage.setItem(
"nombreResultadoGastos",
datos.nombreResultadoGastos || ""
);
    localStorage.setItem(
"rankingRentabilidadAsesor",
JSON.stringify(datos.rankingRentabilidadAsesor || {})
);
recuperarIngresos();

recuperarGastos();

mostrarRentabilidadAsesor();

actualizarResultadoMensual();
}).catch(error => {
    console.error("Error recuperando resultado mensual:", error);
});

}
// =====================================
// CARGAR HISTÓRICO RESULTADO MENSUAL
// =====================================

function cargarHistoricoResultado(){

firebase.database()
.ref("resultadoMensual/historico")
.once("value")
.then((snapshot)=>{

let tabla = document.getElementById("tablaHistoricoResultado");
if(!tabla) return;

const tablaHistorico = tabla.closest("table");
if(tablaHistorico){
    tablaHistorico.style.width = "100%";
    tablaHistorico.style.tableLayout = "fixed";
    tablaHistorico.style.borderCollapse = "collapse";
    const encabezados = tablaHistorico.querySelectorAll("thead th");
    encabezados.forEach((th, indice) => {
        th.style.textAlign = indice === 0 ? "center" : "right";
        th.style.verticalAlign = "middle";
        th.style.padding = "9px 12px";
        th.style.whiteSpace = "nowrap";
        th.style.width = "25%";
    });
}

tabla.innerHTML = "";
if(!snapshot.exists()){
    tabla.innerHTML = `<tr><td colspan="4" style="padding:20px;text-align:center;">No existen registros</td></tr>`;
    return;
}

const datos = snapshot.val() || {};
const periodos = Object.keys(datos).sort().reverse();
let totalIngresos = 0;
let totalGastos = 0;
let totalUtilidad = 0;
let mesesRegistrados = 0;
const moneda = valor => "S/ " + (Number(valor) || 0).toLocaleString("es-PE", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2
});

periodos.forEach(periodo => {
    const r = datos[periodo] || {};
    const ingresos = Number(r.ingresos) || 0;
    const gastos = Number(r.gastos) || 0;
    const utilidad = Number(r.utilidad ?? (ingresos - gastos)) || 0;
    totalIngresos += ingresos;
    totalGastos += gastos;
    totalUtilidad += utilidad;
    mesesRegistrados++;

    tabla.innerHTML += `
    <tr>
      <td style="padding:8px 12px;text-align:center;vertical-align:middle;font-variant-numeric:tabular-nums;">${periodo}</td>
      <td style="padding:8px 12px;text-align:right;vertical-align:middle;font-variant-numeric:tabular-nums;">${moneda(ingresos)}</td>
      <td style="padding:8px 12px;text-align:right;vertical-align:middle;font-variant-numeric:tabular-nums;">${moneda(gastos)}</td>
      <td style="padding:8px 10px;text-align:right;vertical-align:middle;font-weight:bold;color:${utilidad >= 0 ? "#16a34a" : "#dc2626"};">${moneda(utilidad)}</td>
    </tr>`;
});

const rentabilidadAcumulada = totalIngresos > 0 ? (totalUtilidad / totalIngresos) * 100 : 0;
const promedioUtilidad = mesesRegistrados > 0 ? totalUtilidad / mesesRegistrados : 0;
const colorUtilidad = totalUtilidad >= 0 ? "#166534" : "#b91c1c";

tabla.innerHTML += `
<tr class="fila-total-historico" style="background:#123B63;color:#fff;font-weight:800;border-top:3px solid #0B2942;">
  <td style="padding:11px 12px;text-align:center;">TOTAL ACUMULADO</td>
  <td style="padding:11px 12px;text-align:right;">${moneda(totalIngresos)}</td>
  <td style="padding:11px 12px;text-align:right;">${moneda(totalGastos)}</td>
  <td style="padding:11px 10px;text-align:right;color:${totalUtilidad >= 0 ? "#86efac" : "#fca5a5"};">${moneda(totalUtilidad)}</td>
</tr>
<tr style="background:#EAF1F7;color:#17324D;font-weight:700;">
  <td style="padding:8px 12px;text-align:center;">RENTABILIDAD ACUMULADA</td>
  <td colspan="2" style="padding:8px 12px;text-align:right;">${rentabilidadAcumulada.toLocaleString("es-PE",{minimumFractionDigits:2,maximumFractionDigits:2})}% sobre ingresos</td>
  <td style="padding:8px 10px;text-align:right;">Prom. utilidad: ${moneda(promedioUtilidad)}</td>
</tr>`;

}).catch(error => {
    console.error("Error cargando Histórico Mensual:", error);
});

}
// =====================================
// RENTABILIDAD POR ASESOR - HORIZONTAL
// =====================================



function mostrarRentabilidadAsesor(){

    let datos = JSON.parse(
        localStorage.getItem("rankingRentabilidadAsesor")
    ) || {};

    let div = document.getElementById(
        "rankingRentabilidadAsesor"
    );

    if(!div) return;

    let asesores = Object.entries(datos)
        .map(([nombre, valores]) => {
            let interes = Number(valores.interes) || 0;
            let moraReal = Number(valores.moraReal) || 0;

            return {
                nombre,
                interes,
                moraReal,
                ingreso: interes + moraReal
            };
        })
        .sort((a,b) => b.ingreso - a.ingreso);

    if(asesores.length === 0){
        div.innerHTML = `
            <div style="text-align:center;padding:20px;color:#888;">
                No existen datos de rentabilidad
            </div>
        `;
        return;
    }

    let maxIngreso = Math.max(
        ...asesores.map(a => a.ingreso),
        1
    );

    let totalIngresos = asesores.reduce(
        (total, a) => total + a.ingreso, 0
    );

    let formatoSoles = valor => valor.toLocaleString("es-PE", {
        minimumFractionDigits: 2,
        maximumFractionDigits: 2
    });

    let html = `
        <div style="
            display:flex;
            flex-direction:column;
            gap:12px;
            width:100%;
        ">

        <div style="
            display:flex;
            flex-wrap:wrap;
            gap:14px;
            font-size:12px;
            color:#475569;
            margin-bottom:4px;
        ">
            <span>
                <span style="display:inline-block;width:10px;height:10px;
                background:#2585C5;border-radius:2px;"></span>
                Interés
            </span>

            <span>
                <span style="display:inline-block;width:10px;height:10px;
                background:#16A34A;border-radius:2px;"></span>
                Mora real
            </span>
        </div>
    `;

    asesores.forEach((asesor, index) => {

        let medalla = "🥉";
        if(index === 0) medalla = "🥇";
        if(index === 1) medalla = "🥈";

        let anchoInteres =
            Math.max(0, asesor.interes / maxIngreso * 100);

        let anchoMora =
            Math.max(0, asesor.moraReal / maxIngreso * 100);

        let participacion = totalIngresos > 0
            ? asesor.ingreso / totalIngresos * 100
            : 0;

        html += `
            <div style="
                padding:12px;
                background:#F8FAFC;
                border:1px solid #E2E8F0;
                border-radius:12px;
                width:100%;
                box-sizing:border-box;
            ">

                <div style="
                    display:flex;
                    justify-content:space-between;
                    align-items:center;
                    gap:8px;
                    flex-wrap:wrap;
                    margin-bottom:9px;
                ">
                    <strong style="color:#123B63;font-size:14px;">
                        ${medalla} ${asesor.nombre}
                    </strong>

                    <strong style="color:#123B63;font-size:14px;">
                        S/ ${formatoSoles(asesor.ingreso)}
                    </strong>
                </div>

                <div style="
                    display:flex;
                    width:100%;
                    height:18px;
                    background:#E2E8F0;
                    border-radius:5px;
                    overflow:hidden;
                ">
                    <div title="Interés: S/ ${formatoSoles(asesor.interes)}"
                        style="
                            width:${anchoInteres}%;
                            height:100%;
                            background:#2585C5;
                            flex-shrink:0;
                        ">
                    </div>

                    <div title="Mora real: S/ ${formatoSoles(asesor.moraReal)}"
                        style="
                            width:${anchoMora}%;
                            height:100%;
                            background:#16A34A;
                            flex-shrink:0;
                        ">
                    </div>
                </div>

                <div style="
                    display:flex;
                    justify-content:space-between;
                    align-items:center;
                    flex-wrap:wrap;
                    gap:6px;
                    margin-top:8px;
                    font-size:12px;
                    color:#475569;
                ">
                    <span>
                        Interés: S/ ${formatoSoles(asesor.interes)}
                    </span>

                    <span>
                        Mora real: S/ ${formatoSoles(asesor.moraReal)}
                    </span>

                    <strong style="color:#123B63;">
                        ${participacion.toLocaleString("es-PE",{
                            minimumFractionDigits:1,
                            maximumFractionDigits:1
                        })}%
                    </strong>
                </div>

            </div>
        `;
    });

    html += `</div>`;

    div.innerHTML = html;
}


// =====================================
// OBTENER PERÍODO DEL EXCEL
// =====================================

function obtenerPeriodoExcel(valorFecha){

    if(valorFecha === undefined || valorFecha === null){
        return null;
    }

    if(typeof valorFecha === "number"){

        let fecha = XLSX.SSF.parse_date_code(valorFecha);

        let mes = String(fecha.m).padStart(2,"0");

        return fecha.y + "-" + mes;

    }

    let texto = String(valorFecha).trim();

    if(texto.includes("/")){

        let p = texto.split("/");

        if(p.length >= 3){

            return p[2] + "-" + p[1];

        }

    }

    let fecha = new Date(texto);

    if(!isNaN(fecha)){

        let mes =
        String(fecha.getMonth()+1).padStart(2,"0");

        return fecha.getFullYear()+"-"+mes;

    }

    return null;

}

// =====================================================
// DATA GENERAL - CARTERA, OPERACIONES Y SALDO VENCIDO
// Las tarjetas actuales conservan el cálculo de cartera ACTIVA.
// El cuadro anual usa todos los estados, incluidos CASTIGADOS.
// =====================================================

function formatoSolesDataGeneralRM(valor){
    return "S/ " + (Number(valor) || 0).toLocaleString("es-PE", {
        minimumFractionDigits: 2,
        maximumFractionDigits: 2
    });
}

function actualizarDataGeneralResultadoUI(datos){
    const cartera = document.getElementById("rmCarteraActiva");
    const interes = document.getElementById("rmInteresDevengado");
    const operaciones = document.getElementById("rmOperacionesActivas");
    const archivo = document.getElementById("archivoDataGeneralActivo");

    if(!datos) return;

    if(cartera) cartera.textContent = formatoSolesDataGeneralRM(datos.saldoCapital);
    if(interes) interes.textContent = formatoSolesDataGeneralRM(datos.interesDevengado);
    if(operaciones) operaciones.textContent = Number(datos.operacionesActivas || 0).toLocaleString("es-PE");

    if(archivo){
        archivo.textContent = datos.nombreArchivo
            ? "📂 " + datos.nombreArchivo
            : "Sin archivo cargado";
    }
}


function recuperarDataGeneralResultado(){
    // Mantener los datos locales visibles mientras se consulta Firebase.
    try{
        const local = JSON.parse(localStorage.getItem("rmDataGeneral") || "null");
        if(local) actualizarDataGeneralResultadoUI(local);
    }catch(error){
        console.warn("No se pudo leer la copia local de DATA GENERAL:", error);
    }

    if(typeof firebase === "undefined" || !firebase.database){
        console.error("Firebase no está disponible. Se conserva la copia local, si existe.");
        return Promise.resolve();
    }

    const db = firebase.database();
    const refActual = db.ref("resultadoMensual/dataGeneralActual");
    const refCuadro = db.ref("resultadoMensual/cuadroGerencialAnual");

    if(window.rmDataGeneralResultadoRef && window.rmDataGeneralResultadoHandler){
        window.rmDataGeneralResultadoRef.off("value", window.rmDataGeneralResultadoHandler);
    }

    const aplicarDatos = datos => {
        if(!datos || typeof datos !== "object") return false;
        localStorage.setItem("rmDataGeneral", JSON.stringify(datos));
        if(datos.agregadoMensual){
            localStorage.setItem("rmDataGeneralMensual", JSON.stringify(datos.agregadoMensual));
        }
        actualizarDataGeneralResultadoUI(datos);
        actualizarCuadroGerencialMensual();
        return true;
    };

    // Primero intenta la ruta principal; si no existe, recupera el respaldo del cuadro anual.
    return Promise.all([refActual.once("value"), refCuadro.once("value")])
        .then(([snapshotActual, snapshotCuadro]) => {
            let recuperado = false;

            if(snapshotActual.exists()){
                recuperado = aplicarDatos(snapshotActual.val());
            }

            if(!recuperado && snapshotCuadro.exists()){
                const respaldo = snapshotCuadro.val() || {};
                recuperado = aplicarDatos(respaldo.dataGeneralResumen);
                if(respaldo.dataGeneral){
                    localStorage.setItem("rmDataGeneralMensual", JSON.stringify(respaldo.dataGeneral));
                }
            }

            if(!recuperado){
                console.warn("No se encontró DATA GENERAL guardado en ninguna de las dos rutas de Firebase.");
            }

            // Escuchar cambios solo en la ruta principal.
            const handler = snapshot => {
                if(snapshot.exists()) aplicarDatos(snapshot.val());
            };
            window.rmDataGeneralResultadoRef = refActual;
            window.rmDataGeneralResultadoHandler = handler;
            refActual.on("value", handler, error => console.error("Error escuchando DATA GENERAL:", error));
        })
        .catch(error => {
            console.error("Error recuperando DATA GENERAL desde Firebase:", error);
            // No borrar la copia local si la consulta falla.
        });
}


function cargarExcelDataGeneralResultado(){
    const input = document.getElementById("excelDataGeneralResultado");
    const archivo = input && input.files ? input.files[0] : null;

    if(!archivo){
        alert("Seleccione el archivo DATA GENERAL.");
        return;
    }

    const lector = new FileReader();

    lector.onload = function(e){
        try{
            if(typeof XLSX === "undefined"){
                throw new Error("La librería XLSX no está disponible.");
            }

            const data = new Uint8Array(e.target.result);
            const wb = XLSX.read(data, {type:"array", cellDates:true});
            const hoja = wb.Sheets[wb.SheetNames[0]];

            if(!hoja || !hoja["!ref"]){
                throw new Error("La primera hoja del archivo está vacía.");
            }

            // Normalizar encabezados para admitir tildes, mayúsculas,
            // espacios dobles y variantes habituales de los nombres.
            const normalizarEncabezado = valor => String(valor ?? "")
                .trim()
                .toLowerCase()
                .normalize("NFD")
                .replace(/[\u0300-\u036f]/g, "")
                .replace(/[^a-z0-9]/g, "");

            const filasMatriz = XLSX.utils.sheet_to_json(hoja, {
                header: 1,
                range: 0,
                defval: "",
                raw: true
            });

            const columnas = {
                Prestamo: ["prestamo", "nroprestamo", "numeroprestamo", "codigoprestamo", "credito", "numerocredito"],
                DNI: ["dni", "documento", "numerodocumento", "documentoidentidad"],
                "Fecha Desembolso": ["fechadesembolso", "fechadecolocacion", "fechaotorgamiento"],
                "Monto Otorgado": ["montootorgado", "montodesembolsado", "capitalotorgado", "montoprestamo"],
                "Saldo Capital": ["saldocapital", "capitalpendiente", "saldocapitalactual"],
                "Dias de retraso": ["diasderetraso", "diasatraso", "diasdemora", "diasvencidos"],
                "Interes Devengado": ["interesdevengado", "interesesdevengados", "interesporcobrar"],
                "Estado Cartera": ["estadocartera", "estado", "situacioncartera"]
            };

            let filaEncabezado = -1;
            let indices = null;
            let mejorCoincidencia = 0;

            // Buscar los encabezados en las primeras 30 filas, en vez de
            // asumir que siempre están exactamente en la fila 7.
            const limiteBusqueda = Math.min(filasMatriz.length, 30);

            for(let i = 0; i < limiteBusqueda; i++){
                const encabezados = filasMatriz[i] || [];
                const mapa = {};

                Object.keys(columnas).forEach(campo => {
                    const posibles = columnas[campo].map(normalizarEncabezado);
                    const indice = encabezados.findIndex(celda =>
                        posibles.includes(normalizarEncabezado(celda))
                    );
                    if(indice >= 0) mapa[campo] = indice;
                });

                const coincidencias = Object.keys(mapa).length;
                if(coincidencias > mejorCoincidencia){
                    mejorCoincidencia = coincidencias;
                    filaEncabezado = i;
                    indices = mapa;
                }

                if(coincidencias === Object.keys(columnas).length) break;
            }

            const requeridas = Object.keys(columnas);
            const faltantes = requeridas.filter(campo =>
                !indices || indices[campo] === undefined
            );

            if(faltantes.length){
                const encabezadosDetectados = filaEncabezado >= 0
                    ? (filasMatriz[filaEncabezado] || []).filter(v => String(v).trim() !== "").join(" | ")
                    : "No se identificó una fila de encabezados.";

                alert(
                    "No se pudieron identificar todas las columnas del DATA GENERAL.\n\n" +
                    "Faltan: " + faltantes.join(", ") + "\n\n" +
                    "Encabezados detectados: " + encabezadosDetectados
                );
                return;
            }

            const numero = valor => {
                if(typeof valor === "number") return Number.isFinite(valor) ? valor : 0;
                if(valor instanceof Date) return 0;

                let texto = String(valor ?? "").trim();
                if(!texto || texto === "-" || texto === "—") return 0;

                texto = texto.replace(/[S/$\s]/g, "");

                const tieneComa = texto.includes(",");
                const tienePunto = texto.includes(".");

                if(tieneComa && tienePunto){
                    // El último separador se interpreta como decimal:
                    // 1.234,56 y 1,234.56 quedan soportados.
                    if(texto.lastIndexOf(",") > texto.lastIndexOf(".")){
                        texto = texto.replace(/\./g, "").replace(",", ".");
                    }else{
                        texto = texto.replace(/,/g, "");
                    }
                }else if(tieneComa){
                    texto = texto.replace(",", ".");
                }

                const n = Number(texto);
                return Number.isFinite(n) ? n : 0;
            };

            const convertirFecha = valor => {
                if(valor instanceof Date && !isNaN(valor)) return valor;
                if(typeof valor === "number"){
                    const fechaExcel = XLSX.SSF.parse_date_code(valor);
                    if(fechaExcel && fechaExcel.y && fechaExcel.m && fechaExcel.d){
                        return new Date(fechaExcel.y, fechaExcel.m - 1, fechaExcel.d);
                    }
                }
                return valor;
            };

            const filas = filasMatriz.slice(filaEncabezado + 1)
                .map(celdas => {
                    const fila = {};
                    requeridas.forEach(campo => {
                        fila[campo] = celdas[indices[campo]] ?? "";
                    });
                    return fila;
                })
                .filter(fila => String(fila.Prestamo ?? "").trim() !== "");

            if(!filas.length){
                alert("Se encontraron los encabezados, pero no hay registros de préstamos debajo de ellos.");
                return;
            }

            const normalizarEstado = valor => String(valor ?? "")
                .trim()
                .toUpperCase()
                .normalize("NFD")
                .replace(/[\u0300-\u036f]/g, "")
                .replace(/[^A-Z0-9]/g, "");

            const activos = filas.filter(fila =>
                normalizarEstado(fila["Estado Cartera"]) === "ACTIVO"
            );

            const saldoCapital = activos.reduce(
                (total, fila) => total + numero(fila["Saldo Capital"]), 0
            );

            const interesDevengado = activos.reduce(
                (total, fila) => total + numero(fila["Interes Devengado"]), 0
            );

            const agregadoDataGeneral = {};
            const clientesUnicosDataGeneral = new Set();
            let saldoVencido31MasTotal = 0;

            filas.forEach(fila => {
                // Identificador único del cliente: normalizar espacios y mayúsculas
                // para evitar contar dos veces el mismo DNI por diferencias de formato.
                const dniUnico = String(fila["DNI"] ?? "")
                    .trim()
                    .replace(/\s+/g, "")
                    .toUpperCase();
                if(dniUnico) clientesUnicosDataGeneral.add(dniUnico);

                const diasRetraso = numero(fila["Dias de retraso"]);
                const saldoCapitalFila = numero(fila["Saldo Capital"]);

                // Saldo vencido actual 31+: incluye todos los estados.
                if(diasRetraso >= 31){
                    saldoVencido31MasTotal += saldoCapitalFila;
                }

                const periodo = obtenerPeriodoExcel(convertirFecha(fila["Fecha Desembolso"]));
                if(!periodo) return;

                if(!agregadoDataGeneral[periodo]){
                    agregadoDataGeneral[periodo] = {
                        desembolsos: 0,
                        operaciones: 0,
                        clientes: [],
                        saldoVencido31Mas: 0
                    };
                }

                const item = agregadoDataGeneral[periodo];
                item.desembolsos += numero(fila["Monto Otorgado"]);
                item.operaciones += 1;

                // CLIENTES MENSUALES ÚNICOS:
                // un cliente cuenta una sola vez por mes aunque tenga 2, 3 o más créditos.
                if(dniUnico && !item.clientes.includes(dniUnico)){
                    item.clientes.push(dniUnico);
                }

                if(diasRetraso >= 31){
                    item.saldoVencido31Mas += saldoCapitalFila;
                }
            });

            const datos = {
                saldoCapital: Number(saldoCapital.toFixed(2)),
                interesDevengado: Number(interesDevengado.toFixed(2)),
                operacionesActivas: activos.length,
                saldoVencido31MasTotal: Number(saldoVencido31MasTotal.toFixed(2)),
                clientesUnicosTotal: clientesUnicosDataGeneral.size,
                nombreArchivo: archivo.name,
                fechaCarga: new Date().toISOString(),
                agregadoMensual: agregadoDataGeneral
            };

            localStorage.setItem("rmDataGeneralMensual", JSON.stringify(agregadoDataGeneral));
            localStorage.setItem("rmDataGeneral", JSON.stringify(datos));

            actualizarDataGeneralResultadoUI(datos);
            actualizarCuadroGerencialMensual();

            // Guardar primero el DATA GENERAL y luego el cuadro que lo respalda.
            const guardarDataGeneral = () => {
                if(typeof firebase === "undefined" || !firebase.database){
                    throw new Error("Firebase no está disponible; los datos solo quedaron en este navegador.");
                }
                return firebase.database()
                    .ref("resultadoMensual/dataGeneralActual")
                    .set(datos);
            };

            guardarDataGeneral()
                .then(() => guardarCuadroGerencialMensualFirebase())
                .then(() => {
                    alert(
                        "✅ DATA GENERAL cargado y guardado correctamente.\n\n" +
                        "Filas procesadas: " + filas.length + "\n" +
                        "Operaciones activas: " + datos.operacionesActivas + "\n" +
                        "Cartera activa: " + formatoSolesDataGeneralRM(datos.saldoCapital) + "\n" +
                        "Interés devengado: " + formatoSolesDataGeneralRM(datos.interesDevengado)
                    );
                })
                .catch(error => {
                    console.error("Error guardando DATA GENERAL:", error);
                    alert(
                        "Los datos se procesaron en este navegador, pero no se confirmó el guardado en Firebase.\n\n" +
                        "Error: " + (error.message || error)
                    );
                });

        }catch(error){
            console.error("Error procesando DATA GENERAL:", error);
            alert("No se pudo procesar el DATA GENERAL.\n\nDetalle: " + (error.message || error));
        }
    };

    lector.onerror = function(){
        alert("No se pudo leer el archivo DATA GENERAL.");
    };

    lector.readAsArrayBuffer(archivo);
}


// =====================================================
// CUADRO GERENCIAL MENSUAL - DATA GENERAL + INGRESOS + EGRESOS
// =====================================================

function rmNumeroCuadro(valor){
    if(typeof valor === "number") return Number.isFinite(valor) ? valor : 0;
    let texto = String(valor ?? "").trim();
    if(!texto) return 0;
    texto = texto.replace(/[S/\s]/g, "");
    if(texto.includes(",") && texto.includes(".")){
        texto = texto.replace(/,/g, "");
    }else if(texto.includes(",") && !texto.includes(".")){
        texto = texto.replace(",", ".");
    }
    const numero = Number(texto);
    return Number.isFinite(numero) ? numero : 0;
}

function rmPeriodoCuadro(valor){
    if(valor === undefined || valor === null || valor === "") return null;

    if(typeof valor === "number"){
        try{
            const fecha = XLSX.SSF.parse_date_code(valor);
            if(fecha && fecha.y && fecha.m){
                return String(fecha.y) + "-" + String(fecha.m).padStart(2,"0");
            }
        }catch(e){}
    }

    if(valor instanceof Date && !isNaN(valor)){
        return valor.getFullYear() + "-" + String(valor.getMonth()+1).padStart(2,"0");
    }

    const texto = String(valor).trim();
    let match = texto.match(/^(\d{1,2})[\/.-](\d{1,2})[\/.-](\d{4})$/);
    if(match) return match[3] + "-" + match[2].padStart(2,"0");

    match = texto.match(/^(\d{4})[\/.-](\d{1,2})/);
    if(match) return match[1] + "-" + match[2].padStart(2,"0");

    const fecha = new Date(texto);
    if(!isNaN(fecha)){
        return fecha.getFullYear() + "-" + String(fecha.getMonth()+1).padStart(2,"0");
    }
    return null;
}

function rmGuardarAgregadoMensual(clave, agregado){
    let actual = {};
    try{
        actual = JSON.parse(localStorage.getItem(clave) || "{}") || {};
    }catch(e){ actual = {}; }

    Object.keys(agregado).forEach(periodo => {
        actual[periodo] = agregado[periodo];
    });

    localStorage.setItem(clave, JSON.stringify(actual));
    return actual;
}

function actualizarAcumuladoMensualDesdeIngresos(filas){
    const agregado = {};
    (filas || []).forEach(fila => {
        const cuota = String(fila["CUOTA"] || "").trim().toUpperCase();
        if(cuota === "TOTAL") return;

        const periodo = rmPeriodoCuadro(fila["FECHA DE PAGO"]);
        if(!periodo) return;

        if(!agregado[periodo]) agregado[periodo] = {interes:0, moraReal:0};
        agregado[periodo].interes += rmNumeroCuadro(fila["INTERES"]);
        agregado[periodo].moraReal += rmNumeroCuadro(fila["MORA REAL"]);
    });

    if(Object.keys(agregado).length){
        rmGuardarAgregadoMensual("rmIngresosMensuales", agregado);
    }
}

function actualizarAcumuladoMensualDesdeGastos(filas){
    const agregado = {};
    (filas || []).forEach(fila => {
        const periodo = rmPeriodoCuadro(fila["Fecha de Registro"]);
        if(!periodo) return;

        if(!agregado[periodo]) agregado[periodo] = {gastos:0};
        agregado[periodo].gastos += rmNumeroCuadro(fila["Monto"]);
    });

    if(Object.keys(agregado).length){
        rmGuardarAgregadoMensual("rmGastosMensuales", agregado);
    }
}


function recuperarCuadroGerencialMensual(){
    if(typeof firebase === "undefined" || !firebase.database) return Promise.resolve();

    return firebase.database()
    .ref("resultadoMensual/cuadroGerencialAnual")
    .once("value")
    .then(snapshot => {
        if(!snapshot.exists()) return;

        const datos = snapshot.val() || {};

        if(datos.ingresos){
            localStorage.setItem("rmIngresosMensuales", JSON.stringify(datos.ingresos));
        }

        if(datos.gastos){
            localStorage.setItem("rmGastosMensuales", JSON.stringify(datos.gastos));
        }

        if(datos.dataGeneral){
            localStorage.setItem("rmDataGeneralMensual", JSON.stringify(datos.dataGeneral));
        }

        // DATA GENERAL de las tarjetas se recupera únicamente desde
        // recuperarDataGeneralResultado() para evitar sobrescribir la copia actual
        // con un resumen anterior del cuadro gerencial.

    })
    .catch(error => {
        console.error("Error recuperando cuadro gerencial:", error);
    });
}



function guardarCuadroGerencialMensualFirebase(){
    if(typeof firebase === "undefined" || !firebase.database){
        return Promise.reject(new Error("Firebase no está disponible."));
    }

    let dataGeneralResumen = null;

    try{
        dataGeneralResumen = JSON.parse(
            localStorage.getItem("rmDataGeneral") || "null"
        );
    }catch(error){
        console.error("Error leyendo resumen DATA GENERAL:", error);
    }

    const datos = {
        ingresos: JSON.parse(localStorage.getItem("rmIngresosMensuales") || "{}"),
        gastos: JSON.parse(localStorage.getItem("rmGastosMensuales") || "{}"),
        dataGeneral: JSON.parse(localStorage.getItem("rmDataGeneralMensual") || "{}"),

        // RESPALDO DE LAS TARJETAS SUPERIORES
        dataGeneralResumen: dataGeneralResumen,

        fechaActualizacion: new Date().toISOString()
    };

    return firebase.database()
    .ref("resultadoMensual/cuadroGerencialAnual")
    .set(datos)
    .then(() => {
        console.log("Cuadro gerencial guardado correctamente en Firebase");
    })
    .catch(error => {
        console.error("Error guardando cuadro gerencial:", error);
        throw error;
    });
}


// =====================================
// CIERRE MENSUAL MANUAL DEL CUADRO GERENCIAL
// Cada periodo se guarda una sola vez y no se sobrescribe.
// =====================================

async function guardarCierreGerencialMensual(){
    const boton = document.getElementById("btnGuardarCierreGerencial");
    const periodo = String(localStorage.getItem("rmPeriodo") || "").trim();

    if(!periodo || !/^\d{4}-\d{2}$/.test(periodo)){
        alert("Primero carga el Excel del mes que deseas cerrar y verifica el periodo.");
        return;
    }
    if(typeof firebase === "undefined" || !firebase.database){
        alert("Firebase no está disponible. No se guardó el cierre.");
        return;
    }

    const filas = Array.isArray(window.rmCuadroGerencialFilas) ? window.rmCuadroGerencialFilas : [];
    const fila = filas.find(item => item.periodo === periodo);
    if(!fila){
        alert("No se encontraron indicadores calculados para " + periodo + ". Actualiza el Cuadro Gerencial y vuelve a intentar.");
        return;
    }

    const confirmacion = confirm(
        "¿Confirmas guardar el cierre mensual de " + periodo + "?\n\n" +
        "Se guardará una copia independiente y no podrá sobrescribirse desde este botón."
    );
    if(!confirmacion) return;

    if(boton){ boton.disabled = true; boton.textContent = "GUARDANDO CIERRE..."; }

    const cierre = {
        periodo: periodo,
        mes: fila.mes,
        indicadores: {
            desembolsos: Number(fila.desembolsos || 0),
            operaciones: Number(fila.operaciones || 0),
            clientes: Number(fila.clientes || 0),
            interes: Number(fila.interes || 0),
            moraReal: Number(fila.mora || 0),
            subtotal: Number(fila.subtotal || 0),
            gastos: Number(fila.gastos || 0),
            rentabilidad: Number(fila.rentabilidad || 0),
            saldoVencido31Mas: Number(fila.saldoVencido || 0),
            ticketPromedio: Number(fila.operaciones || 0) > 0
                ? Number(fila.desembolsos || 0) / Number(fila.operaciones || 0) : 0
        },
        archivos: {
            dataGeneral: localStorage.getItem("nombreDataGeneralResultado") || "",
            ingresos: localStorage.getItem("nombreResultadoIngresos") || "",
            gastos: localStorage.getItem("nombreResultadoGastos") || ""
        },
        cerradoEn: new Date().toISOString(),
        origen: "cierre_manual_cuadro_gerencial",
        version: 1
    };

    const ref = firebase.database().ref("resultadoMensual/cierresMensuales/" + periodo);
    try{
        const resultado = await ref.transaction(actual => {
            // Solo crea el nodo si no existe. Nunca reemplaza un cierre anterior.
            if(actual === null) return cierre;
            return;
        }, undefined, false);

        if(resultado.committed){
            alert("✅ Cierre mensual de " + periodo + " guardado correctamente.");
            if(boton){ boton.textContent = "CIERRE GUARDADO"; boton.style.background = "#166534"; }
        }else{
            alert("⚠️ El cierre de " + periodo + " ya existe. No se modificó el registro anterior.");
            if(boton){ boton.textContent = "MES YA CERRADO"; boton.style.background = "#64748B"; }
        }
    }catch(error){
        console.error("Error guardando cierre mensual:", error);
        alert("No se pudo guardar el cierre mensual. Revisa tu conexión e inténtalo nuevamente.");
        if(boton){ boton.disabled = false; boton.textContent = "GUARDAR CIERRE MENSUAL"; }
    }
}

async function actualizarEstadoCierreGerencial(){
    const boton = document.getElementById("btnGuardarCierreGerencial");
    const periodo = String(localStorage.getItem("rmPeriodo") || "").trim();
    if(!boton || !/^\d{4}-\d{2}$/.test(periodo) || typeof firebase === "undefined" || !firebase.database) return;
    try{
        const snap = await firebase.database().ref("resultadoMensual/cierresMensuales/" + periodo).once("value");
        if(snap.exists()){
            boton.disabled = true;
            boton.textContent = "CIERRE GUARDADO";
            boton.style.background = "#166534";
            boton.title = "Este periodo ya tiene un cierre protegido.";
        }
    }catch(error){
        console.warn("No se pudo consultar el estado del cierre:", error);
    }
}

function actualizarCuadroGerencialMensual(){
    const contenedor = document.getElementById("tablaCuadroGerencialMensual");
    if(!contenedor) return;

    let ingresos = {}, gastos = {}, cartera = {}, resumenDG = {};
    try{ ingresos = JSON.parse(localStorage.getItem("rmIngresosMensuales") || "{}") || {}; }catch(e){}
    try{ gastos = JSON.parse(localStorage.getItem("rmGastosMensuales") || "{}") || {}; }catch(e){}
    try{ cartera = JSON.parse(localStorage.getItem("rmDataGeneralMensual") || "{}") || {}; }catch(e){}
    try{ resumenDG = JSON.parse(localStorage.getItem("rmDataGeneral") || "{}") || {}; }catch(e){}

    const periodos = Object.keys({...ingresos, ...gastos, ...cartera});
    let anio = new Date().getFullYear();
    if(periodos.length){
        const anios = periodos.map(p => Number(String(p).slice(0,4))).filter(n => n > 2000);
        if(anios.length) anio = Math.max(...anios);
    }

    const meses = ["ENERO","FEBRERO","MARZO","ABRIL","MAYO","JUNIO","JULIO","AGOSTO","SETIEMBRE","OCTUBRE","NOVIEMBRE","DICIEMBRE"];
    const filas = meses.map((mes, indice) => {
        const periodo = anio + "-" + String(indice + 1).padStart(2,"0");
        const d = cartera[periodo] || {}, i = ingresos[periodo] || {}, g = gastos[periodo] || {};
        const desembolsos = rmNumeroCuadro(d.desembolsos);
        const operaciones = Number(d.operaciones || 0);
        // CLIENTES: enero a noviembre conserva el conteo mensual.
        // DICIEMBRE toma el total de clientes únicos de la DATA GENERAL cargada,
        // incluyendo clientes activos y castigados, sin duplicar por créditos.
        const clientes = indice === 11
            ? Number(resumenDG.clientesUnicosTotal || 0)
            : (Array.isArray(d.clientes) ? d.clientes.length : Number(d.clientes || 0));
        const interes = rmNumeroCuadro(i.interes);
        const mora = rmNumeroCuadro(i.moraReal);
        const subtotal = interes + mora;
        const totalGastosMes = rmNumeroCuadro(g.gastos);
        const rentabilidad = subtotal - totalGastosMes;
        // DICIEMBRE muestra el saldo vencido ACTUAL de toda la cartera 31+,
        // calculado desde DATA GENERAL (incluye activos y castigados).
        // Los demás meses conservan su agrupación histórica por desembolso.
        const saldoVencido = indice === 11
            ? rmNumeroCuadro(resumenDG.saldoVencido31MasTotal)
            : rmNumeroCuadro(d.saldoVencido31Mas);
        return {periodo, mes, desembolsos, operaciones, clientes, interes, mora, subtotal, gastos:totalGastosMes, rentabilidad, saldoVencido};
    });
    window.rmCuadroGerencialFilas = filas;
    window.rmCuadroGerencialAnio = anio;

    const filasConDatos = filas.filter(f =>
        f.periodo === anio + "-12"
    );
    const totalDesembolsos = filasConDatos.reduce((s,f)=>s+f.desembolsos,0);
    const totalOperaciones = filas.reduce((s,f)=>s+f.operaciones,0);
    const totalInteres = filas.reduce((s,f)=>s+f.interes,0);
    const totalMora = filas.reduce((s,f)=>s+f.mora,0);
    const totalSubtotal = totalInteres + totalMora;
    const totalGastos = filas.reduce((s,f)=>s+f.gastos,0);
    const totalRentabilidad = totalSubtotal - totalGastos;
    // CLIENTES ÚNICOS DEL AÑO:
    // Un mismo cliente que obtuvo créditos en varios meses se cuenta una sola vez
    // en el consolidado anual. Los meses, en cambio, cuentan sus clientes únicos
    // dentro de cada mes.
    const clientesUnicosAnio = new Set();
    filas.forEach(f => {
        const d = cartera[f.periodo] || {};
        (Array.isArray(d.clientes) ? d.clientes : []).forEach(codigo => {
            const id = String(codigo ?? "").trim().replace(/\s+/g, "").toUpperCase();
            if(id) clientesUnicosAnio.add(id);
        });
    });
    const totalClientes = clientesUnicosAnio.size;
    const totalSaldoVencido = rmNumeroCuadro(resumenDG.saldoVencido31MasTotal);

    const soles = n => "S/ " + (Number(n)||0).toLocaleString("es-PE",{minimumFractionDigits:2,maximumFractionDigits:2});
    const entero = n => (Number(n)||0).toLocaleString("es-PE");
    const porcentaje = n => (Number(n)||0).toLocaleString("es-PE",{minimumFractionDigits:2,maximumFractionDigits:2}) + "%";
    const escapar = v => String(v ?? "").replace(/[&<>"']/g, c => ({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));

    const filaPrincipal = filasConDatos.length ? filasConDatos[filasConDatos.length - 1] : {
        mes:"SIN DATOS", desembolsos:0, operaciones:0, clientes:0, interes:0, mora:0, subtotal:0, gastos:0, rentabilidad:0, saldoVencido:0
    };
    const participacionPrincipal = totalDesembolsos > 0 ? filaPrincipal.desembolsos / totalDesembolsos * 100 : 0;
    const ticketPrincipal = filaPrincipal.operaciones > 0 ? filaPrincipal.desembolsos / filaPrincipal.operaciones : 0;

    const estiloCelda = "vertical-align:middle;font-variant-numeric:tabular-nums;";
    let filasTabla = "";
    filasConDatos.forEach(f => {
        const part = totalDesembolsos > 0 ? f.desembolsos / totalDesembolsos * 100 : 0;
        const ticket = f.operaciones > 0 ? f.desembolsos / f.operaciones : 0;
        filasTabla += `<tr>
            <td style="${estiloCelda}font-weight:800;color:#123B63;">${escapar(f.mes)}</td>
            <td style="${estiloCelda}text-align:right;font-weight:700;">${soles(f.desembolsos)}</td>
            <td style="${estiloCelda}text-align:center;">${porcentaje(part)}</td>
            <td style="${estiloCelda}text-align:center;">${entero(f.operaciones)}</td>
            <td style="${estiloCelda}text-align:right;">${soles(ticket)}</td>
            <td style="${estiloCelda}text-align:center;">${entero(f.clientes)}</td>
            <td style="${estiloCelda}text-align:right;">${soles(f.interes)}</td>
            <td style="${estiloCelda}text-align:right;">${soles(f.mora)}</td>
            <td style="${estiloCelda}text-align:right;font-weight:700;">${soles(f.subtotal)}</td>
            <td style="${estiloCelda}text-align:right;color:#B42318;">${soles(f.gastos)}</td>
            <td style="${estiloCelda}text-align:right;font-weight:800;color:${f.rentabilidad >= 0 ? "#07834F" : "#B42318"};">${soles(f.rentabilidad)}</td>
            <td style="${estiloCelda}text-align:right;font-weight:800;color:#B42318;">${soles(f.saldoVencido)}</td>
        </tr>`;
    });

    const metricCard = (label, value, note="", color="#123B63", extra="") => `
        <div class="rm-cg-metric" style="${extra}">
            <div class="rm-cg-label">${label}</div>
            <div class="rm-cg-value" style="color:${color};">${value}</div>
            ${note ? `<div class="rm-cg-note">${note}</div>` : ""}
        </div>`;

    contenedor.innerHTML = `
    <style>
      #tablaCuadroGerencialMensual{width:100%;min-width:0;font-family:Arial,sans-serif;color:#17324D;}
      #tablaCuadroGerencialMensual *{box-sizing:border-box;}
      #tablaCuadroGerencialMensual .rm-cg-shell{width:100%;background:#fff;border:1px solid #DCE5EF;border-radius:15px;overflow:hidden;box-shadow:0 4px 16px rgba(18,59,99,.07);}
      #tablaCuadroGerencialMensual .rm-cg-head{display:flex;align-items:center;justify-content:space-between;gap:12px;padding:14px 17px;background:linear-gradient(110deg,#103B63,#174F78);color:#fff;}
      #tablaCuadroGerencialMensual .rm-cg-title{font-size:15px;font-weight:800;letter-spacing:.35px;}
      #tablaCuadroGerencialMensual .rm-cg-subtitle{font-size:11px;color:#D8E7F3;margin-top:3px;}
      #tablaCuadroGerencialMensual .rm-cg-period{background:rgba(255,255,255,.14);border:1px solid rgba(255,255,255,.24);border-radius:20px;padding:6px 10px;font-size:10px;font-weight:800;white-space:nowrap;}
      #tablaCuadroGerencialMensual .rm-cg-body{padding:13px;}
      #tablaCuadroGerencialMensual .rm-cg-table-wrap{width:100%;overflow-x:auto;border:1px solid #E2E8F0;border-radius:10px;}
      #tablaCuadroGerencialMensual table{width:100%;min-width:1420px;table-layout:fixed;border-collapse:collapse;font-size:11px;font-variant-numeric:tabular-nums;}
      #tablaCuadroGerencialMensual thead th{padding:11px 8px;background:#EDF3F8;color:#294A67;font-size:10px;letter-spacing:.15px;white-space:normal;line-height:1.25;border-bottom:1px solid #DCE5EF;text-align:right;vertical-align:middle;}
      #tablaCuadroGerencialMensual thead th:first-child,
      #tablaCuadroGerencialMensual tbody td:first-child{text-align:left;width:8%;}
      #tablaCuadroGerencialMensual thead th:nth-child(2),
      #tablaCuadroGerencialMensual tbody td:nth-child(2){width:10%;text-align:right;}
      #tablaCuadroGerencialMensual thead th:nth-child(3),
      #tablaCuadroGerencialMensual tbody td:nth-child(3){width:7%;text-align:center;}
      #tablaCuadroGerencialMensual thead th:nth-child(4),
      #tablaCuadroGerencialMensual tbody td:nth-child(4){width:6%;text-align:center;}
      #tablaCuadroGerencialMensual thead th:nth-child(5),
      #tablaCuadroGerencialMensual tbody td:nth-child(5){width:10%;text-align:right;}
      #tablaCuadroGerencialMensual thead th:nth-child(6),
      #tablaCuadroGerencialMensual tbody td:nth-child(6){width:7%;text-align:center;}
      #tablaCuadroGerencialMensual thead th:nth-child(n+7),
      #tablaCuadroGerencialMensual tbody td:nth-child(n+7){width:8%;text-align:right;}
      #tablaCuadroGerencialMensual tbody td{padding:10px 8px;border-bottom:1px solid #E8EEF5;white-space:nowrap;vertical-align:middle;text-align:right;}
      #tablaCuadroGerencialMensual tbody tr:nth-child(even){background:#F8FAFC;}
      #tablaCuadroGerencialMensual .rm-cg-total td{background:#EAF5EF;font-weight:800;color:#145A3A;border-top:2px solid #B8DDC8;}
      #tablaCuadroGerencialMensual .rm-cg-danger{color:#B42318!important;}
      #tablaCuadroGerencialMensual .rm-cg-summary{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:9px;margin-bottom:11px;}
      #tablaCuadroGerencialMensual .rm-cg-metric{min-width:0;padding:11px 12px;border:1px solid #E1E8F0;border-radius:11px;background:#F8FAFC;}
      #tablaCuadroGerencialMensual .rm-cg-label{font-size:10px;line-height:1.25;color:#64748B;font-weight:700;text-transform:uppercase;letter-spacing:.25px;}
      #tablaCuadroGerencialMensual .rm-cg-value{font-size:17px;line-height:1.25;font-weight:800;margin-top:5px;overflow-wrap:anywhere;font-variant-numeric:tabular-nums;}
      #tablaCuadroGerencialMensual .rm-cg-note{font-size:10px;color:#718096;margin-top:3px;}
      #tablaCuadroGerencialMensual .rm-cg-alert{margin-top:10px;padding:12px 14px;border:1px solid #F1C7C4;background:#FFF5F4;border-radius:11px;display:flex;align-items:center;justify-content:space-between;gap:10px;}
      #tablaCuadroGerencialMensual .rm-cg-alert .rm-cg-value{font-size:19px;color:#B42318;}
      #tablaCuadroGerencialMensual .rm-cg-year{margin-top:12px;padding:12px 14px;border-radius:11px;background:#EAF5EF;border:1px solid #CBE6D5;}
      #tablaCuadroGerencialMensual .rm-cg-year-grid{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:9px;margin-top:9px;}
      #tablaCuadroGerencialMensual .rm-cg-year-item{min-width:0;}
      #tablaCuadroGerencialMensual .rm-cg-year-item span{display:block;font-size:9px;color:#557365;text-transform:uppercase;font-weight:700;}
      #tablaCuadroGerencialMensual .rm-cg-year-item b{display:block;font-size:12px;color:#145A3A;margin-top:3px;overflow-wrap:anywhere;}
      #tablaCuadroGerencialMensual .rm-cg-mobile{display:none;}
      #tablaCuadroGerencialMensual .rm-cg-foot{font-size:10px;line-height:1.4;color:#718096;margin-top:9px;}
      @media(max-width:700px){
        #tablaCuadroGerencialMensual .rm-cg-head{padding:10px 11px;gap:7px;}
        #tablaCuadroGerencialMensual .rm-cg-title{font-size:12px;}
        #tablaCuadroGerencialMensual .rm-cg-subtitle{font-size:9px;}
        #tablaCuadroGerencialMensual .rm-cg-period{font-size:9px;padding:5px 7px;}
        #tablaCuadroGerencialMensual #btnGuardarCierreGerencial{font-size:9px!important;padding:7px 8px!important;}
        #tablaCuadroGerencialMensual .rm-cg-body{padding:8px;}
        #tablaCuadroGerencialMensual .rm-cg-desktop{display:none;}
        #tablaCuadroGerencialMensual .rm-cg-mobile{display:block;}
        #tablaCuadroGerencialMensual .rm-cg-summary{grid-template-columns:repeat(2,minmax(0,1fr));gap:7px;margin-bottom:8px;}
        #tablaCuadroGerencialMensual .rm-cg-metric{padding:8px 9px;border-radius:9px;}
        #tablaCuadroGerencialMensual .rm-cg-label{font-size:9px;}
        #tablaCuadroGerencialMensual .rm-cg-value{font-size:14px;margin-top:4px;}
        #tablaCuadroGerencialMensual .rm-cg-note{font-size:9px;}
        #tablaCuadroGerencialMensual .rm-cg-alert{margin-top:7px;padding:9px 10px;border-radius:9px;}
        #tablaCuadroGerencialMensual .rm-cg-alert .rm-cg-value{font-size:16px;}
        #tablaCuadroGerencialMensual .rm-cg-year{margin-top:8px;padding:9px 10px;border-radius:9px;}
        #tablaCuadroGerencialMensual .rm-cg-year-grid{grid-template-columns:repeat(2,minmax(0,1fr));gap:8px;}
        #tablaCuadroGerencialMensual .rm-cg-year-item b{font-size:11px;}
        #tablaCuadroGerencialMensual .rm-cg-foot{font-size:9px;margin-top:7px;}
      }
      @media(max-width:360px){
        #tablaCuadroGerencialMensual .rm-cg-value{font-size:12px;}
        #tablaCuadroGerencialMensual .rm-cg-title{font-size:11px;}
      }
    </style>
    <div class="rm-cg-shell">
      <div class="rm-cg-head">
        <div><div class="rm-cg-title">📊 CUADRO GERENCIAL</div><div class="rm-cg-subtitle">Desembolsos · Ingresos · Gastos · Rentabilidad</div></div>
        <div style="display:flex;align-items:center;gap:8px;flex-wrap:wrap;justify-content:flex-end;">
          <button id="btnGuardarCierreGerencial" type="button" onclick="guardarCierreGerencialMensual()" style="width:auto;max-width:100%;padding:8px 11px;border:1px solid rgba(255,255,255,.35);border-radius:9px;background:#16A34A;color:#fff;font-size:10px;font-weight:800;box-shadow:none;">GUARDAR CIERRE MENSUAL</button>
          <div class="rm-cg-period">${escapar(filaPrincipal.mes)} ${anio}</div>
        </div>
      </div>
      <div class="rm-cg-body">
        <div class="rm-cg-mobile">
          <div class="rm-cg-summary">
            ${metricCard("Desembolsos",soles(filaPrincipal.desembolsos),porcentaje(participacionPrincipal)+" del total")}
            ${metricCard("Operaciones",entero(filaPrincipal.operaciones),"Ticket: "+soles(ticketPrincipal))}
            ${metricCard("Clientes",entero(filaPrincipal.clientes),"Clientes del mes")}
            ${metricCard("Ingresos por interés",soles(filaPrincipal.interes),"Interés del mes","#1769AA")}
            ${metricCard("Mora real",soles(filaPrincipal.mora),"Interés moratorio","#1769AA")}
            ${metricCard("Subtotal ingresos",soles(filaPrincipal.subtotal),"Interés + mora","#07834F")}
            ${metricCard("Gastos",soles(filaPrincipal.gastos),"Egresos del mes","#B42318")}
            ${metricCard("Rentabilidad",soles(filaPrincipal.rentabilidad),"Resultado del mes",filaPrincipal.rentabilidad >= 0 ? "#07834F" : "#B42318")}
          </div>
          <div class="rm-cg-alert"><div><div class="rm-cg-label" style="color:#9F302A;">Saldo vencido · 31 días a más</div><div class="rm-cg-note">Saldo capital actual, incluidos castigados</div></div><div class="rm-cg-value">${soles(totalSaldoVencido)}</div></div>

        </div>
        <div class="rm-cg-desktop">
          <div class="rm-cg-table-wrap">
            <table>
              <thead><tr>
                <th>MES</th><th>DESEMBOLSOS</th><th>PART. %</th><th>OPER.</th><th>TICKET PROM.</th><th>CLIENTES</th><th>INGRESOS INTERÉS</th><th>MORA REAL</th><th>SUBTOTAL</th><th>GASTOS</th><th>RENTABILIDAD</th><th>SALDO VENCIDO 31+</th>
              </tr></thead>
              <tbody>
                ${filasTabla || `<tr><td colspan="12" style="padding:20px;text-align:center;color:#718096;">No hay datos mensuales para mostrar.</td></tr>`}

              </tbody>
            </table>
          </div>
        </div>
        <div class="rm-cg-foot">Se muestra únicamente DICIEMBRE ${anio}. Los clientes se cuentan una sola vez por persona dentro del mes. El saldo vencido 31+ corresponde al saldo capital ACTUAL de todos los créditos con 31 días o más de retraso, incluidos los castigados; no es un saldo histórico al cierre de diciembre.</div>
      </div>
    </div>`;
    actualizarEstadoCierreGerencial();
}
