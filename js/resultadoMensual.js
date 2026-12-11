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
if (etiquetaArchivoIngresos) {
    etiquetaArchivoIngresos.textContent = "📂 " + archivo.name;
}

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
if (etiquetaArchivoGastos) {
    etiquetaArchivoGastos.textContent = "📂 " + archivo.name;
}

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
if (etiquetaArchivoIngresos) {
    etiquetaArchivoIngresos.textContent = "📂 " + nombre;
}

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
if (etiquetaArchivoGastos) {
    etiquetaArchivoGastos.textContent = "📂 " + nombre;
}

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

let tabla =
document.getElementById("tablaHistoricoResultado");

if(!tabla) return;

tabla.innerHTML = "";

if(!snapshot.exists()){

tabla.innerHTML = `
<tr>
<td colspan="4" style="padding:20px;text-align:center;">
No existen registros
</td>
</tr>
`;

return;

}

let datos = snapshot.val();

Object.keys(datos)
.sort()
.reverse()
.forEach(periodo=>{

let r = datos[periodo];

tabla.innerHTML += `

<tr>

<td style="padding:8px 10px;vertical-align:middle;">
${periodo}
</td>

<td style="padding:8px 10px;text-align:right;vertical-align:middle;">
S/ ${(r.ingresos || 0).toLocaleString("es-PE",{
minimumFractionDigits:2
})}
</td>

<td style="padding:8px 10px;text-align:right;vertical-align:middle;">
S/ ${(r.gastos || 0).toLocaleString("es-PE",{
minimumFractionDigits:2
})}
</td>

<td style="
padding:8px 10px;
text-align:right;
vertical-align:middle;
font-weight:bold;
color:${(r.utilidad || 0) >= 0 ? "#16a34a" : "#dc2626"};
">
S/ ${(r.utilidad || 0).toLocaleString("es-PE",{
minimumFractionDigits:2
})}
</td>

</tr>

`;

});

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
                const dniUnico = String(fila["DNI"] ?? "").trim();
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


function actualizarCuadroGerencialMensual(){
    const contenedor = document.getElementById("tablaCuadroGerencialMensual");
    if(!contenedor) return;

    let ingresos = {};
    let gastos = {};
    let cartera = {};

    try{ ingresos = JSON.parse(localStorage.getItem("rmIngresosMensuales") || "{}") || {}; }catch(e){}
    try{ gastos = JSON.parse(localStorage.getItem("rmGastosMensuales") || "{}") || {}; }catch(e){}
    try{ cartera = JSON.parse(localStorage.getItem("rmDataGeneralMensual") || "{}") || {}; }catch(e){}

    const periodos = Object.keys({...ingresos, ...gastos, ...cartera});
    let anio = new Date().getFullYear();

    // Priorizar el año de los datos cargados más recientes.
    if(periodos.length){
        const anios = periodos.map(p => Number(String(p).slice(0,4))).filter(n => n > 2000);
        if(anios.length) anio = Math.max(...anios);
    }

    const meses = [
        "ENERO","FEBRERO","MARZO","ABRIL","MAYO","JUNIO",
        "JULIO","AGOSTO","SETIEMBRE","OCTUBRE","NOVIEMBRE","DICIEMBRE"
    ];

    const filas = meses.map((mes, indice) => {
        const periodo = anio + "-" + String(indice+1).padStart(2,"0");
        const d = cartera[periodo] || {};
        const i = ingresos[periodo] || {};
        const g = gastos[periodo] || {};

        const desembolsos = rmNumeroCuadro(d.desembolsos);
        const operaciones = Number(d.operaciones || 0);
        const clientes = Array.isArray(d.clientes) ? d.clientes.length : Number(d.clientes || 0);
        const interes = rmNumeroCuadro(i.interes);
        const mora = rmNumeroCuadro(i.moraReal);
        const subtotal = interes + mora;
        const totalGastos = rmNumeroCuadro(g.gastos);
        const rentabilidad = subtotal - totalGastos;
        const saldoVencido = rmNumeroCuadro(d.saldoVencido31Mas);

        return {mes, desembolsos, operaciones, clientes, interes, mora, subtotal, gastos:totalGastos, rentabilidad, saldoVencido};
    });

    const totalDesembolsos = filas.reduce((s,f)=>s+f.desembolsos,0);
    const totalOperaciones = filas.reduce((s,f)=>s+f.operaciones,0);
  const totalClientes = (() => {
    try{
        const resumen = JSON.parse(
            localStorage.getItem("rmDataGeneral") || "{}"
        );

        return Number(resumen.clientesUnicosTotal) || 0;

    }catch(error){
        return 0;
    }
})();
    const totalInteres = filas.reduce((s,f)=>s+f.interes,0);
    const totalMora = filas.reduce((s,f)=>s+f.mora,0);
    const totalSubtotal = totalInteres + totalMora;
    const totalGastos = filas.reduce((s,f)=>s+f.gastos,0);
    const totalRentabilidad = totalSubtotal - totalGastos;
  let dataGeneralActualRM = {};

try{
    dataGeneralActualRM = JSON.parse(
        localStorage.getItem("rmDataGeneral") || "{}"
    ) || {};
}catch(e){}

const totalSaldoVencido = rmNumeroCuadro(
    dataGeneralActualRM.saldoVencido31MasTotal
);

    const soles = n => "S/ " + (Number(n)||0).toLocaleString("es-PE",{minimumFractionDigits:2,maximumFractionDigits:2});
    const entero = n => (Number(n)||0).toLocaleString("es-PE");
    const porcentaje = n => (Number(n)||0).toLocaleString("es-PE",{minimumFractionDigits:2,maximumFractionDigits:2}) + "%";

    let html = `
    <div style="width:100%;overflow-x:auto;border:1px solid #D5DCE5;border-radius:8px;">
      <table style="width:100%;min-width:1250px;border-collapse:collapse;font-size:12px;text-align:center;">
        <thead>
          <tr style="background:#062B68;color:#fff;">
            <th style="padding:10px 8px;">MES</th>
            <th style="padding:10px 8px;">DESEMBOLSOS</th>
            <th style="padding:10px 8px;">PART %</th>
            <th style="padding:10px 8px;">OPER.</th>
            <th style="padding:10px 8px;">TICKET PROMEDIO</th>
            <th style="padding:10px 8px;">CLIENTES MENSUAL</th>
            <th style="padding:10px 8px;">INGRESOS<br>INTERÉS</th>
            <th style="padding:10px 8px;">INT. MORATORIO<br>MORA REAL</th>
            <th style="padding:10px 8px;">SUBTOTAL</th>
            <th style="padding:10px 8px;">GASTOS</th>
            <th style="padding:10px 8px;">RENTABILIDAD</th>
            <th style="padding:10px 8px;background:#E00000;">SALDO VENCIDO<br>31 DÍAS +</th>
          </tr>
        </thead>
        <tbody>
    `;

filas.filter(f => f.mes === "DICIEMBRE").forEach(f => {
        const part = totalDesembolsos > 0 ? f.desembolsos / totalDesembolsos * 100 : 0;
        const ticket = f.operaciones > 0 ? f.desembolsos / f.operaciones : 0;
        const colorRent = f.rentabilidad >= 0 ? "#00A85A" : "#E00000";
        html += `
          <tr>
            <td style="padding:7px 8px;background:#00A85A;color:#fff;font-weight:bold;text-align:left;">${f.mes}</td>
            <td style="padding:7px 8px;background:#062B68;color:#fff;font-weight:bold;">${soles(f.desembolsos)}</td>
            <td style="padding:7px 8px;background:#062B68;color:#fff;">${porcentaje(part)}</td>
            <td style="padding:7px 8px;">${entero(f.operaciones)}</td>
            <td style="padding:7px 8px;">${soles(ticket)}</td>
       <td style="padding:7px 8px;">${entero(totalClientes)}</td>
            <td style="padding:7px 8px;background:#00A85A;color:#fff;font-weight:bold;">${soles(f.interes)}</td>
            <td style="padding:7px 8px;">${soles(f.mora)}</td>
            <td style="padding:7px 8px;background:#00A85A;color:#fff;font-weight:bold;">${soles(f.subtotal)}</td>
            <td style="padding:7px 8px;background:#E00000;color:#fff;font-weight:bold;">${soles(f.gastos)}</td>
            <td style="padding:7px 8px;background:${colorRent};color:#fff;font-weight:bold;">${soles(f.rentabilidad)}</td>
            <td style="padding:7px 8px;background:#E00000;color:#fff;font-weight:bold;">${soles(totalSaldoVencido)}</td>
          </tr>`;
    });

    html += `
          <tr style="background:#00A85A;color:#fff;font-weight:bold;">
            <td style="padding:9px 8px;">${anio}</td>
            <td style="padding:9px 8px;">${soles(totalDesembolsos)}</td>
            <td style="padding:9px 8px;">${porcentaje(totalDesembolsos > 0 ? 100 : 0)}</td>
            <td style="padding:9px 8px;">${entero(totalOperaciones)}</td>
            <td style="padding:9px 8px;">${soles(totalOperaciones > 0 ? totalDesembolsos/totalOperaciones : 0)}</td>
            <td style="padding:9px 8px;">${entero(totalClientes)}</td>
            <td style="padding:9px 8px;">${soles(totalInteres)}</td>
            <td style="padding:9px 8px;">${soles(totalMora)}</td>
            <td style="padding:9px 8px;">${soles(totalSubtotal)}</td>
            <td style="padding:9px 8px;">${soles(totalGastos)}</td>
            <td style="padding:9px 8px;">${soles(totalRentabilidad)}</td>
            <td style="padding:9px 8px;">${soles(totalSaldoVencido)}</td>
          </tr>
        </tbody>
      </table>
    </div>
    <div style="font-size:11px;color:#64748B;margin-top:7px;">
      Año ${anio}. El saldo vencido 31+ corresponde al saldo capital ACTUAL de los créditos con 31 días o más de retraso, incluidos los CASTIGADOS, agrupado por mes de desembolso; no representa el saldo histórico al cierre de cada mes.
    </div>`;

    contenedor.innerHTML = html;
}
