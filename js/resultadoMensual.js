// =====================================
// CARGAR RESULTADO MENSUAL
// =====================================

function cargarResultadoMensual(){

recuperarIngresos();

recuperarGastos();

actualizarResultadoMensual();

recuperarDataGeneralResultado();
recuperarCuadroGerencialMensual();

actualizarCuadroGerencialMensual();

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

document.getElementById(
"archivoIngresosActivo"
).innerHTML =
"📂 " + archivo.name;

actualizarResultadoMensual();
mostrarRentabilidadAsesor();
actualizarCuadroGerencialMensual();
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

document.getElementById(
"archivoGastosActivo"
).innerHTML =
"📂 " + archivo.name;

actualizarResultadoMensual();
actualizarCuadroGerencialMensual();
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

document.getElementById(
"archivoIngresosActivo"
).innerHTML =
"📂 " + nombre;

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

document.getElementById(
"archivoGastosActivo"
).innerHTML =
"📂 " + nombre;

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

firebase.database()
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

cargarHistoricoResultado();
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

    if(typeof firebase === "undefined" || !firebase.database){
        console.error("Firebase no está disponible.");
        return;
    }

    const ref = firebase.database()
        .ref("resultadoMensual/dataGeneralActual");

    // Evitar registrar escuchas duplicadas.
    if(window.rmDataGeneralResultadoRef &&
       window.rmDataGeneralResultadoHandler){

        window.rmDataGeneralResultadoRef.off(
            "value",
            window.rmDataGeneralResultadoHandler
        );
    }

    // Escuchar cambios en tiempo real desde Firebase.
    const handler = snapshot => {

        if(!snapshot.exists()){
            console.log("No existe DATA GENERAL en Firebase.");
            return;
        }

        const datos = snapshot.val();

        // Actualizar almacenamiento local del dispositivo.
        localStorage.setItem(
            "rmDataGeneral",
            JSON.stringify(datos)
        );

        if(datos.agregadoMensual){
            localStorage.setItem(
                "rmDataGeneralMensual",
                JSON.stringify(datos.agregadoMensual)
            );
        }

        // Actualizar las tarjetas inmediatamente.
        actualizarDataGeneralResultadoUI(datos);

        // Actualizar el cuadro gerencial.
        actualizarCuadroGerencialMensual();

        console.log(
            "DATA GENERAL sincronizado desde Firebase:",
            datos.fechaCarga || "Sin fecha"
        );
    };

    // Registrar la escucha permanente.
    window.rmDataGeneralResultadoRef = ref;
    window.rmDataGeneralResultadoHandler = handler;

    ref.on(
        "value",
        handler,
        error => {
            console.error(
                "Error escuchando DATA GENERAL:",
                error
            );
        }
    );
}


function cargarExcelDataGeneralResultado(){
    const input = document.getElementById("excelDataGeneralResultado");
    const archivo = input && input.files ? input.files[0] : null;

    if(!archivo){
        alert("Seleccione el archivo DATA GENERAL.");
        return;
    }

    if(typeof XLSX === "undefined"){
        alert("No está disponible la librería XLSX. Recargue la aplicación.");
        return;
    }

    const lector = new FileReader();

    lector.onload = function(e){
        try{
            const data = new Uint8Array(e.target.result);
            const wb = XLSX.read(data, {type:"array"});
            const nombreHoja = wb.SheetNames && wb.SheetNames[0];

            if(!nombreHoja){
                alert("El archivo no contiene hojas para leer.");
                return;
            }

            const hoja = wb.Sheets[nombreHoja];

            // Detectar automáticamente la fila de encabezados.
            const matriz = XLSX.utils.sheet_to_json(hoja, {
                header: 1,
                defval: "",
                raw: true
            });

            const normalizar = valor => String(valor ?? "")
                .trim()
                .toLowerCase()
                .normalize("NFD")
                .replace(/[\u0300-\u036f]/g, "")
                .replace(/\s+/g, " ");

            const requeridas = [
                "prestamo",
                "saldo capital",
                "interes devengado",
                "estado cartera"
            ];

            const filaEncabezados = matriz.findIndex(fila => {
                const encabezados = fila.map(normalizar);
                return requeridas.every(col => encabezados.includes(col));
            });

            if(filaEncabezados < 0){
                alert(
                    "No se encontraron los encabezados necesarios: " +
                    "Prestamo, Saldo Capital, Interes Devengado y Estado Cartera."
                );
                return;
            }

            const filas = XLSX.utils.sheet_to_json(hoja, {
                range: filaEncabezados,
                defval: "",
                raw: true
            });

            if(!filas.length){
                alert("El DATA GENERAL no contiene operaciones debajo de los encabezados.");
                return;
            }

            // Acceso tolerante a espacios, mayúsculas y tildes en encabezados.
            const obtener = (fila, nombre) => {
                const buscado = normalizar(nombre);
                const clave = Object.keys(fila).find(k => normalizar(k) === buscado);
                return clave === undefined ? "" : fila[clave];
            };

            const numero = valor => {
                if(typeof valor === "number"){
                    return Number.isFinite(valor) ? valor : 0;
                }

                let texto = String(valor ?? "").trim();
                if(!texto) return 0;

                texto = texto.replace(/[S/\s]/g, "");

                if(texto.includes(",") && texto.includes(".")){
                    texto = texto.replace(/,/g, "");
                }else if(texto.includes(",") && !texto.includes(".")){
                    texto = texto.replace(",", ".");
                }

                const n = Number(texto);
                return Number.isFinite(n) ? n : 0;
            };

            const normalizarEstado = valor => String(valor ?? "")
                .trim()
                .toUpperCase()
                .normalize("NFD")
                .replace(/[\u0300-\u036f]/g, "");

            const operaciones = filas.filter(fila =>
                String(obtener(fila, "Prestamo") ?? "").trim() !== ""
            );

            const activos = operaciones.filter(fila =>
                normalizarEstado(obtener(fila, "Estado Cartera")) === "ACTIVO"
            );

            // No guardar un archivo si la lectura no produjo operaciones activas.
            if(operaciones.length === 0 || activos.length === 0){
                console.error("Lectura DATA GENERAL sin operaciones activas.", {
                    filaEncabezados,
                    encabezados: matriz[filaEncabezados],
                    primeraFila: filas[0]
                });

                alert(
                    "❌ No se detectaron operaciones ACTIVO.\n\n" +
                    "No se guardó ningún dato para evitar sobrescribir la información anterior."
                );
                return;
            }

            const saldoCapital = activos.reduce(
                (total, fila) => total + numero(obtener(fila, "Saldo Capital")), 0
            );

            const interesDevengado = activos.reduce(
                (total, fila) => total + numero(obtener(fila, "Interes Devengado")), 0
            );

            const agregadoDataGeneral = {};
            const clientesUnicosDataGeneral = new Set();
            let saldoVencido31MasTotal = 0;

            operaciones.forEach(fila => {
                const dni = String(obtener(fila, "DNI") || "").trim();
                if(dni) clientesUnicosDataGeneral.add(dni);

                const diasRetraso = numero(obtener(fila, "Dias de retraso"));
                const saldoFila = numero(obtener(fila, "Saldo Capital"));

                if(diasRetraso >= 31){
                    saldoVencido31MasTotal += saldoFila;
                }

                const periodo = obtenerPeriodoExcel(obtener(fila, "Fecha Desembolso"));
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
                item.desembolsos += numero(obtener(fila, "Monto Otorgado"));
                item.operaciones += 1;

                if(dni && !item.clientes.includes(dni)){
                    item.clientes.push(dni);
                }

                if(diasRetraso >= 31){
                    item.saldoVencido31Mas += saldoFila;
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

            console.log("DATA GENERAL leído antes de guardar:", datos);

            // Validación adicional: impedir guardar ceros si el archivo sí tiene operaciones activas.
            if(datos.operacionesActivas <= 0){
                alert("❌ No se guardó el archivo porque no se detectaron operaciones activas.");
                return;
            }

            if(typeof firebase === "undefined" || !firebase.database){
                alert("❌ Firebase no está disponible. No se guardaron los datos.");
                return;
            }

            firebase.database()
                .ref("resultadoMensual/dataGeneralActual")
                .set(datos)
                .then(() => {
                    // Guardar copia local solo después de confirmar la escritura en Firebase.
                    localStorage.setItem("rmDataGeneral", JSON.stringify(datos));
                    localStorage.setItem("rmDataGeneralMensual", JSON.stringify(agregadoDataGeneral));

                    actualizarDataGeneralResultadoUI(datos);
                    actualizarCuadroGerencialMensual();
                    guardarCuadroGerencialMensualFirebase();

                    console.log("✅ DATA GENERAL guardado y confirmado en Firebase:", datos);

                    alert(
                        "✅ DATA GENERAL GUARDADO EN LA NUBE\n\n" +
                        "Cartera activa: " + formatoSolesDataGeneralRM(datos.saldoCapital) + "\n" +
                        "Interés devengado: " + formatoSolesDataGeneralRM(datos.interesDevengado) + "\n" +
                        "Operaciones activas: " + datos.operacionesActivas
                    );
                })
                .catch(error => {
                    console.error("❌ ERROR GUARDANDO DATA GENERAL:", error);
                    alert(
                        "❌ NO SE PUDO GUARDAR DATA GENERAL EN FIREBASE.\n\n" +
                        "Error: " + (error.message || error)
                    );
                });

        }catch(error){
            console.error("Error procesando DATA GENERAL:", error);
            alert(
                "❌ No se pudo procesar DATA GENERAL.\n\n" +
                "Detalle: " + (error.message || error)
            );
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
    if(typeof firebase === "undefined" || !firebase.database) return;

    firebase.database()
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

        // RECUPERAR TAMBIÉN LAS TARJETAS DE DATA GENERAL
        if(datos.dataGeneralResumen){
            localStorage.setItem(
                "rmDataGeneral",
                JSON.stringify(datos.dataGeneralResumen)
            );

            actualizarDataGeneralResultadoUI(datos.dataGeneralResumen);
        }

        actualizarCuadroGerencialMensual();
    })
    .catch(error => {
        console.error("Error recuperando cuadro gerencial:", error);
    });
}



function guardarCuadroGerencialMensualFirebase(){
    if(typeof firebase === "undefined" || !firebase.database) return;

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

    firebase.database()
    .ref("resultadoMensual/cuadroGerencialAnual")
    .set(datos)
    .then(() => {
        console.log("DATA GENERAL guardado correctamente en Firebase");
    })
    .catch(error => {
        console.error("Error guardando cuadro gerencial:", error);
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
    guardarCuadroGerencialMensualFirebase();
}

// =====================================================
// INICIALIZAR RECUPERACIÓN AUTOMÁTICA AL ABRIR LA APP
// Esto evita depender de que alguien ejecute manualmente
// cargarResultadoMensual() al entrar al módulo.
// =====================================================

(function iniciarRecuperacionAutomaticaDataGeneral(){
    const iniciar = function(){
        if(typeof firebase === "undefined" || !firebase.database){
            console.error(
                "DATA GENERAL: Firebase no está disponible al iniciar la aplicación."
            );
            return;
        }

        // Escucha permanente: recupera el último DATA GENERAL guardado
        // y recibe cambios nuevos desde PC o celular.
        recuperarDataGeneralResultado();

        // Recupera los acumulados del cuadro gerencial.
        recuperarCuadroGerencialMensual();

        console.log("✅ Recuperación automática de DATA GENERAL iniciada.");
    };

    if(document.readyState === "loading"){
        document.addEventListener(
            "DOMContentLoaded",
            iniciar,
            { once: true }
        );
    }else{
        iniciar();
    }
})();
