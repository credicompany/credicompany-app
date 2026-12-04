// =====================================
// CARGAR RESULTADO MENSUAL
// =====================================

function cargarResultadoMensual(){

recuperarIngresos();

recuperarGastos();

actualizarResultadoMensual();

// Nuevo cuadro gerencial: se instala debajo del histórico existente.
instalarResumenGerencialMensual();
cargarResumenGerencialFirebase();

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
guardarResultadoMensualFirebase();

cargarHistoricoResultado();
if(typeof renderResumenGerencialMensual === "function"){
    renderResumenGerencialMensual();
}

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

// Período del archivo de egresos para validar el cierre mensual.
localStorage.setItem("rmPeriodoGastos", periodo);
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
console.log("TOTAL GASTOS:", totalGastos);
console.log("ARCHIVO:", archivo.name);
console.log("PERIODO:", periodo);
    
    
guardarResultadoMensualFirebase();

cargarHistoricoResultado();
if(typeof renderResumenGerencialMensual === "function"){
    renderResumenGerencialMensual();
}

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



// ======================================================================
// NUEVO MODULO: RESUMEN GERENCIAL MENSUAL CREDICOMPANY
// Inicio del histórico: diciembre 2026.
// Fuentes: DATA GENERAL + INGRESOS + EGRESOS.
// El saldo vencido es una fotografía de cierre: Saldo Capital con
// Dias de retraso >= 31. Nunca se suman saldos de distintos meses.
// ======================================================================

function instalarResumenGerencialMensual(){

    const contenedor = document.getElementById("resultadoMensual");
    if(!contenedor) return;

    if(document.getElementById("panelResumenGerencialMensual")){
        renderResumenGerencialMensual();
        return;
    }

    const panel = document.createElement("section");
    panel.id = "panelResumenGerencialMensual";
    panel.style.cssText = `
        margin-top:18px;
        padding:14px;
        background:#FFFFFF;
        border:1px solid #D9E2EC;
        border-radius:12px;
        box-shadow:0 2px 9px rgba(15,23,42,.06);
        box-sizing:border-box;
        width:100%;
        max-width:100%;
    `;

    panel.innerHTML = `
        <style>
            #panelResumenGerencialMensual *{box-sizing:border-box}
            #panelResumenGerencialMensual .rg-titulo{
                margin:0 0 5px;color:#123B63;font-size:18px;font-weight:800
            }
            #panelResumenGerencialMensual .rg-subtitulo{
                margin:0 0 13px;color:#64748B;font-size:11px
            }
            #panelResumenGerencialMensual .rg-carga{
                display:flex;flex-wrap:wrap;align-items:center;gap:9px;
                padding:11px;background:#F1F5F9;border-radius:9px;
                margin-bottom:12px
            }
            #panelResumenGerencialMensual .rg-boton{
                border:0;border-radius:7px;padding:10px 14px;
                background:#16A34A;color:#fff;font-weight:700;
                cursor:pointer;font-size:12px
            }
            #panelResumenGerencialMensual .rg-archivo{
                color:#334155;font-size:11px;overflow-wrap:anywhere
            }
            #panelResumenGerencialMensual .rg-controles{
                display:flex;flex-wrap:wrap;align-items:center;gap:10px;
                margin:10px 0
            }
            #panelResumenGerencialMensual input[type=month]{
                border:1px solid #CBD5E1;border-radius:7px;
                padding:8px;font-size:13px;color:#123B63
            }
            #panelResumenGerencialMensual .rg-guardar{
                border:0;border-radius:7px;padding:10px 14px;
                background:#123B63;color:#fff;font-weight:700;
                cursor:pointer;font-size:12px
            }
            #panelResumenGerencialMensual .rg-estado{
                font-size:11px;color:#475569;line-height:1.45
            }
            #panelResumenGerencialMensual .rg-tabla-wrap{
                width:100%;overflow-x:auto;border:1px solid #CBD5E1;
                border-radius:7px
            }
            #panelResumenGerencialMensual table{
                width:100%;min-width:1180px;border-collapse:collapse;
                font-size:11px;white-space:nowrap
            }
            #panelResumenGerencialMensual th{
                background:#062B68;color:#fff;padding:9px 7px;
                border:1px solid #CBD5E1;text-align:center;
                font-weight:800
            }
            #panelResumenGerencialMensual td{
                padding:7px 8px;border:1px solid #D1D5DB;
                text-align:right;color:#111827;font-weight:600
            }
            #panelResumenGerencialMensual td:first-child{
                text-align:left;background:#00A94F;color:#fff;
                font-weight:800
            }
            #panelResumenGerencialMensual .rg-verde{
                background:#00B050;color:#fff
            }
            #panelResumenGerencialMensual .rg-rojo{
                background:#F20D0D;color:#fff
            }
            #panelResumenGerencialMensual .rg-total td{
                background:#00A94F;color:#fff;font-weight:900;
                font-size:12px
            }
            #panelResumenGerencialMensual .rg-total td:first-child{
                background:#062B68
            }
            #panelResumenGerencialMensual .rg-vacio{
                padding:18px!important;text-align:center!important;
                background:#F8FAFC!important;color:#64748B!important;
                font-weight:500!important
            }
            @media(max-width:650px){
                #panelResumenGerencialMensual{padding:9px;margin-top:12px}
                #panelResumenGerencialMensual .rg-titulo{font-size:15px}
                #panelResumenGerencialMensual .rg-carga{padding:8px;gap:7px}
                #panelResumenGerencialMensual .rg-boton,
                #panelResumenGerencialMensual .rg-guardar{
                    width:100%;padding:10px
                }
                #panelResumenGerencialMensual .rg-controles{
                    align-items:stretch;flex-direction:column
                }
                #panelResumenGerencialMensual input[type=month]{width:100%}
                #panelResumenGerencialMensual .rg-tabla-wrap{
                    -webkit-overflow-scrolling:touch
                }
            }
        </style>

        <h3 class="rg-titulo">📊 Resumen Gerencial Mensual</h3>
        <p class="rg-subtitulo">
            Histórico desde diciembre de 2026 · Cifras obtenidas de los archivos cargados
        </p>

        <div class="rg-carga">
            <input type="file" id="rgExcelDataGeneral"
                   accept=".xlsx,.xls" style="display:none"
                   onchange="cargarExcelDataGeneral()">
            <button type="button" class="rg-boton"
                    onclick="document.getElementById('rgExcelDataGeneral').click()">
                📂 Cargar DATA GENERAL
            </button>
            <span id="rgArchivoActivo" class="rg-archivo">
                DATA GENERAL: pendiente de cargar
            </span>
        </div>

        <div class="rg-controles">
            <label for="rgPeriodoCierre"
                   style="font-size:12px;font-weight:700;color:#123B63">
                Mes de cierre:
            </label>
            <input type="month" id="rgPeriodoCierre" min="2026-12">
            <button type="button" class="rg-guardar"
                    onclick="guardarCierreGerencialMensual()">
                💾 GUARDAR CIERRE DEL MES
            </button>
        </div>

        <div id="rgEstadoCarga" class="rg-estado">
            Cargue DATA GENERAL, INGRESOS y EGRESOS del mismo mes y luego guarde el cierre.
        </div>

        <div class="rg-tabla-wrap" style="margin-top:12px">
            <table>
                <thead>
                    <tr>
                        <th>MES</th>
                        <th>DESEMBOLSOS</th>
                        <th>PART %</th>
                        <th>OPER.</th>
                        <th>TICKET<br>PROMEDIO</th>
                        <th>CLIENTES<br>MENSUAL</th>
                        <th>INGRESOS</th>
                        <th>INT. MORAT.</th>
                        <th>SUBTOTAL</th>
                        <th>GASTOS</th>
                        <th>RENTABILIDAD</th>
                        <th>SALDO VENCIDO<br>31 DÍAS +</th>
                    </tr>
                </thead>
                <tbody id="rgTablaHistorico">
                    <tr><td colspan="12" class="rg-vacio">
                        Todavía no hay cierres gerenciales guardados.
                    </td></tr>
                </tbody>
            </table>
        </div>
    `;

    // Se agrega al final de Resultado Mensual, debajo de sus dos cuadros actuales.
    contenedor.appendChild(panel);

    const periodoInicial =
        localStorage.getItem("rmPeriodo") ||
        localStorage.getItem("rmPeriodoGastos") ||
        localStorage.getItem("rgPeriodoDataGeneral") ||
        "2026-12";

    const selector = document.getElementById("rgPeriodoCierre");
    if(selector && !selector.value){
        selector.value = periodoInicial >= "2026-12" ? periodoInicial : "2026-12";
    }

    const nombreArchivo = localStorage.getItem("rgNombreDataGeneral");
    if(nombreArchivo){
        const etiqueta = document.getElementById("rgArchivoActivo");
        if(etiqueta) etiqueta.textContent = "DATA GENERAL: " + nombreArchivo;
    }

    renderResumenGerencialMensual();
}


// Convierte fechas Excel, fechas Date y fechas escritas como dd/mm/yyyy.
function rgLeerFecha(valor){

    if(valor === null || valor === undefined || valor === "") return null;

    if(valor instanceof Date && !isNaN(valor)){
        return valor;
    }

    if(typeof valor === "number"){
        const partes = XLSX.SSF.parse_date_code(valor);
        if(!partes) return null;
        return new Date(partes.y, partes.m - 1, partes.d);
    }

    const texto = String(valor).trim();

    let m = texto.match(/^(\d{1,2})[\/\-](\d{1,2})[\/\-](\d{4})$/);
    if(m){
        return new Date(Number(m[3]), Number(m[2])-1, Number(m[1]));
    }

    m = texto.match(/^(\d{4})[\/\-](\d{1,2})[\/\-](\d{1,2})/);
    if(m){
        return new Date(Number(m[1]), Number(m[2])-1, Number(m[3]));
    }

    const fecha = new Date(texto);
    return isNaN(fecha) ? null : fecha;
}


function rgNumero(valor){
    if(typeof valor === "number") return Number.isFinite(valor) ? valor : 0;
    if(valor === null || valor === undefined || valor === "") return 0;

    let texto = String(valor).trim().replace(/[S\/\s]/g,"");
    if(texto.includes(",") && texto.includes(".")){
        texto = texto.replace(/,/g,"");
    }else if(texto.includes(",") && !texto.includes(".")){
        texto = texto.replace(",",".");
    }
    const n = Number(texto);
    return Number.isFinite(n) ? n : 0;
}


function rgNormalizarEncabezado(texto){
    return String(texto || "")
        .normalize("NFD").replace(/[\u0300-\u036f]/g,"")
        .trim().toLowerCase();
}


function rgObtenerCampo(fila, nombre){
    const buscado = rgNormalizarEncabezado(nombre);
    const clave = Object.keys(fila || {}).find(k =>
        rgNormalizarEncabezado(k) === buscado
    );
    return clave === undefined ? undefined : fila[clave];
}


// Carga el reporte de cartera y conserva solo los campos necesarios.
function cargarExcelDataGeneral(){

    const archivo = document.getElementById("rgExcelDataGeneral")?.files?.[0];
    if(!archivo){
        alert("Seleccione el archivo DATA GENERAL.");
        return;
    }

    const lector = new FileReader();

    lector.onload = function(e){

        try{
            const datos = new Uint8Array(e.target.result);
            const libro = XLSX.read(datos,{type:"array",cellDates:true});
            const hoja = libro.Sheets[libro.SheetNames[0]];

            // En el reporte adjunto, los encabezados están en la fila 7.
            const filas = XLSX.utils.sheet_to_json(hoja,{
                range:6,
                defval:null
            });

            if(!filas.length){
                alert("DATA GENERAL no contiene registros.");
                return;
            }

            const requeridos = [
                "Fecha Desembolso","Monto Otorgado","Saldo Capital",
                "Dias de retraso","Prestamo","DNI"
            ];

            const encabezados = Object.keys(filas[0]).map(rgNormalizarEncabezado);
            const faltantes = requeridos.filter(c =>
                !encabezados.includes(rgNormalizarEncabezado(c))
            );

            if(faltantes.length){
                alert("No se encontraron estas columnas en DATA GENERAL: " + faltantes.join(", "));
                return;
            }

            const normalizados = [];
            let periodoMaximo = "";

            filas.forEach(f=>{

                const fecha = rgLeerFecha(rgObtenerCampo(f,"Fecha Desembolso"));
                if(!fecha || isNaN(fecha)) return;

                const periodo = fecha.getFullYear() + "-" +
                    String(fecha.getMonth()+1).padStart(2,"0");

                if(periodo > periodoMaximo) periodoMaximo = periodo;

                const prestamo = String(rgObtenerCampo(f,"Prestamo") || "").trim();
                const dni = String(rgObtenerCampo(f,"DNI") || "").replace(/\D/g,"");

                normalizados.push({
                    periodo:periodo,
                    prestamo:prestamo,
                    dni:dni,
                    monto:rgNumero(rgObtenerCampo(f,"Monto Otorgado")),
                    saldo:rgNumero(rgObtenerCampo(f,"Saldo Capital")),
                    dias:rgNumero(rgObtenerCampo(f,"Dias de retraso"))
                });
            });

            if(!normalizados.length){
                alert("No se encontraron filas válidas con Fecha Desembolso.");
                return;
            }

            localStorage.setItem("rgDatosGeneral",JSON.stringify(normalizados));
            localStorage.setItem("rgNombreDataGeneral",archivo.name);
            localStorage.setItem("rgPeriodoDataGeneral",periodoMaximo);

            const etiqueta = document.getElementById("rgArchivoActivo");
            if(etiqueta) etiqueta.textContent = "DATA GENERAL: " + archivo.name;

            const selector = document.getElementById("rgPeriodoCierre");
            const periodoPreferido =
                localStorage.getItem("rmPeriodo") ||
                localStorage.getItem("rmPeriodoGastos") ||
                periodoMaximo;

            if(selector && periodoPreferido >= "2026-12"){
                selector.value = periodoPreferido;
            }

            renderResumenGerencialMensual();

            alert("✅ DATA GENERAL cargada correctamente. Revise el mes de cierre y guarde el cierre mensual.");

        }catch(error){
            console.error("Error leyendo DATA GENERAL:",error);
            alert("No se pudo leer DATA GENERAL. Verifique que sea el reporte Excel original.");
        }
    };

    lector.readAsArrayBuffer(archivo);
}


// Calcula indicadores de colocación y cartera para el mes seleccionado.
function calcularIndicadoresDataGeneral(periodo){

    const filas = JSON.parse(localStorage.getItem("rgDatosGeneral") || "[]");
    if(!filas.length) return null;

    const mes = filas.filter(f=>f.periodo === periodo);

    // Una operación equivale a un código de préstamo único.
    const prestamos = new Map();
    mes.forEach(f=>{
        const clave = f.prestamo || ("SIN_CODIGO_" + prestamos.size);
        if(!prestamos.has(clave)) prestamos.set(clave,f);
    });

    const desembolsos = Array.from(prestamos.values())
        .reduce((s,f)=>s + rgNumero(f.monto),0);

    const clientes = new Set(
        Array.from(prestamos.values())
            .map(f=>String(f.dni || "").trim())
            .filter(dni=>dni !== "")
    );

    // Saldo vencido es la cartera ACTUAL con 31 días de atraso o más.
    // Se deduplica por número de préstamo para no duplicar saldos.
    const vencidos = new Map();
    filas.forEach(f=>{
        if(rgNumero(f.dias) >= 31){
            const clave = f.prestamo || ("SIN_CODIGO_" + vencidos.size);
            if(!vencidos.has(clave)) vencidos.set(clave,f);
        }
    });

    const saldoVencido31 = Array.from(vencidos.values())
        .reduce((s,f)=>s + rgNumero(f.saldo),0);

    return {
        desembolsos:desembolsos,
        operaciones:prestamos.size,
        clientes:clientes.size,
        ticket:prestamos.size ? desembolsos / prestamos.size : 0,
        saldoVencido31:saldoVencido31
    };
}


function rgFormato(valor){
    return rgNumero(valor).toLocaleString("es-PE",{
        minimumFractionDigits:2,
        maximumFractionDigits:2
    });
}


function rgNombreMes(periodo){
    const partes = periodo.split("-");
    const fecha = new Date(Number(partes[0]),Number(partes[1])-1,1);
    return fecha.toLocaleDateString("es-PE",{month:"long"}).toUpperCase();
}


// Recupera y pinta todos los cierres almacenados.
function cargarResumenGerencialFirebase(){

    if(!document.getElementById("rgTablaHistorico")) return;

    firebase.database()
        .ref("resumenGerencialMensual/historico")
        .once("value")
        .then(snapshot=>{
            const datos = snapshot.exists() ? snapshot.val() : {};
            localStorage.setItem("rgHistoricoCache",JSON.stringify(datos));
            renderResumenGerencialMensual();
        })
        .catch(error=>{
            console.error("Error recuperando resumen gerencial:",error);
            const estado = document.getElementById("rgEstadoCarga");
            if(estado) estado.textContent = "No se pudo recuperar el histórico desde Firebase. Revise la conexión.";
        });
}


function renderResumenGerencialMensual(){

    const tabla = document.getElementById("rgTablaHistorico");
    if(!tabla) return;

    const selector = document.getElementById("rgPeriodoCierre");
    const periodo = selector?.value || localStorage.getItem("rmPeriodo") || "2026-12";

    const datos = JSON.parse(localStorage.getItem("rgHistoricoCache") || "{}");
    const registros = Object.keys(datos)
        .filter(p=>p >= "2026-12")
        .sort();

    if(!registros.length){
        tabla.innerHTML = `<tr><td colspan="12" class="rg-vacio">
            Todavía no hay cierres guardados. Cargue los tres archivos y guarde diciembre de 2026.
        </td></tr>`;
    }else{

        const anios = [...new Set(registros.map(p=>p.slice(0,4)))];
        let html = "";

        anios.forEach(anio=>{

            const meses = registros.filter(p=>p.startsWith(anio + "-"));
            const totalDesembolsos = meses.reduce((s,p)=>s + rgNumero(datos[p].desembolsos),0);
            const totalOperaciones = meses.reduce((s,p)=>s + rgNumero(datos[p].operaciones),0);
            const totalClientes = meses.reduce((s,p)=>s + rgNumero(datos[p].clientes),0);
            const totalIngresos = meses.reduce((s,p)=>s + rgNumero(datos[p].ingresos),0);
            const totalMora = meses.reduce((s,p)=>s + rgNumero(datos[p].moraReal),0);
            const totalSubtotal = meses.reduce((s,p)=>s + rgNumero(datos[p].subtotal),0);
            const totalGastos = meses.reduce((s,p)=>s + rgNumero(datos[p].gastos),0);
            const totalRentabilidad = meses.reduce((s,p)=>s + rgNumero(datos[p].rentabilidad),0);
            const saldoUltimoCierre = rgNumero(datos[meses[meses.length-1]].saldoVencido31);
            const ticketAnual = totalOperaciones ? totalDesembolsos / totalOperaciones : 0;

            meses.forEach(p=>{

                const r = datos[p];
                const participacion = totalDesembolsos > 0
                    ? rgNumero(r.desembolsos) / totalDesembolsos * 100 : 0;

                html += `
                    <tr>
                        <td>${rgNombreMes(p)}</td>
                        <td class="rg-verde">S/ ${rgFormato(r.desembolsos)}</td>
                        <td>${participacion.toFixed(2)}</td>
                        <td>${rgNumero(r.operaciones).toLocaleString("es-PE")}</td>
                        <td>S/ ${rgFormato(r.ticket)}</td>
                        <td>${rgNumero(r.clientes).toLocaleString("es-PE")}</td>
                        <td class="rg-verde">S/ ${rgFormato(r.ingresos)}</td>
                        <td>S/ ${rgFormato(r.moraReal)}</td>
                        <td class="rg-verde">S/ ${rgFormato(r.subtotal)}</td>
                        <td class="rg-rojo">S/ ${rgFormato(r.gastos)}</td>
                        <td class="${rgNumero(r.rentabilidad) >= 0 ? "rg-verde" : "rg-rojo"}">S/ ${rgFormato(r.rentabilidad)}</td>
                        <td class="rg-rojo">S/ ${rgFormato(r.saldoVencido31)}</td>
                    </tr>
                `;
            });

            html += `
                <tr class="rg-total">
                    <td>TOTAL ${anio}</td>
                    <td>S/ ${rgFormato(totalDesembolsos)}</td>
                    <td>100.00</td>
                    <td>${totalOperaciones.toLocaleString("es-PE")}</td>
                    <td>S/ ${rgFormato(ticketAnual)}</td>
                    <td>${totalClientes.toLocaleString("es-PE")}</td>
                    <td>S/ ${rgFormato(totalIngresos)}</td>
                    <td>S/ ${rgFormato(totalMora)}</td>
                    <td>S/ ${rgFormato(totalSubtotal)}</td>
                    <td>S/ ${rgFormato(totalGastos)}</td>
                    <td>S/ ${rgFormato(totalRentabilidad)}</td>
                    <td>S/ ${rgFormato(saldoUltimoCierre)}</td>
                </tr>
            `;
        });

        tabla.innerHTML = html;
    }

    const estado = document.getElementById("rgEstadoCarga");
    if(estado){
        const tieneData = !!localStorage.getItem("rgDatosGeneral");
        const periodoIngresos = localStorage.getItem("rmPeriodo") || "";
        const periodoGastos = localStorage.getItem("rmPeriodoGastos") || "";
        const periodoSeleccionado = selector?.value || "";

        estado.textContent =
            "DATA GENERAL: " + (tieneData ? "cargada" : "pendiente") +
            " · INGRESOS: " + (periodoIngresos || "pendiente") +
            " · EGRESOS: " + (periodoGastos || "pendiente") +
            " · Cierre seleccionado: " + (periodoSeleccionado || "sin seleccionar") +
            ". El saldo vencido considera Saldo Capital con 31 días de retraso o más.";
    }
}


// Guarda un cierre mensual independiente; no modifica ni borra los históricos anteriores.
function guardarCierreGerencialMensual(){

    const periodo = document.getElementById("rgPeriodoCierre")?.value;
    if(!periodo || periodo < "2026-12"){
        alert("El histórico gerencial comienza en diciembre de 2026.");
        return;
    }

    const filas = JSON.parse(localStorage.getItem("rgDatosGeneral") || "[]");
    if(!filas.length){
        alert("Primero cargue DATA GENERAL.");
        return;
    }

    const periodoIngresos = localStorage.getItem("rmPeriodo") || "";
    const periodoGastos = localStorage.getItem("rmPeriodoGastos") || "";

    if(periodoIngresos !== periodo || periodoGastos !== periodo){
        alert(
            "Los tres archivos deben corresponder al mismo mes. " +
            "Mes seleccionado: " + periodo +
            " · INGRESOS: " + (periodoIngresos || "no cargado") +
            " · EGRESOS: " + (periodoGastos || "no cargado")
        );
        return;
    }

    const indicadores = calcularIndicadoresDataGeneral(periodo);
    if(!indicadores){
        alert("No se pudieron calcular los indicadores de DATA GENERAL.");
        return;
    }

    const interes = rgNumero(localStorage.getItem("rmInteres"));
    const moraReal = rgNumero(localStorage.getItem("rmMoraReal"));
    const gastos = rgNumero(localStorage.getItem("rmGastos"));
    const subtotal = interes + moraReal;
    const rentabilidad = subtotal - gastos;

    const cierre = {
        periodo:periodo,
        desembolsos:Number(indicadores.desembolsos.toFixed(2)),
        operaciones:indicadores.operaciones,
        clientes:indicadores.clientes,
        ticket:Number(indicadores.ticket.toFixed(2)),
        ingresos:Number(interes.toFixed(2)),
        moraReal:Number(moraReal.toFixed(2)),
        subtotal:Number(subtotal.toFixed(2)),
        gastos:Number(gastos.toFixed(2)),
        rentabilidad:Number(rentabilidad.toFixed(2)),
        saldoVencido31:Number(indicadores.saldoVencido31.toFixed(2)),
        prestamosVencidos31:filas.filter(f=>rgNumero(f.dias)>=31).length,
        archivoDataGeneral:localStorage.getItem("rgNombreDataGeneral") || "",
        archivoIngresos:localStorage.getItem("nombreResultadoIngresos") || "",
        archivoEgresos:localStorage.getItem("nombreResultadoGastos") || "",
        fechaGuardado:new Date().toISOString()
    };

    if(!confirm("¿Guardar el cierre gerencial de " + periodo + " en Firebase?")){
        return;
    }

    firebase.database()
        .ref("resumenGerencialMensual/historico/" + periodo)
        .set(cierre)
        .then(()=>{
            const cache = JSON.parse(localStorage.getItem("rgHistoricoCache") || "{}");
            cache[periodo] = cierre;
            localStorage.setItem("rgHistoricoCache",JSON.stringify(cache));
            renderResumenGerencialMensual();
            alert("✅ Cierre gerencial " + periodo + " guardado correctamente.");
        })
        .catch(error=>{
            console.error("Error guardando cierre gerencial:",error);
            alert("No se pudo guardar el cierre en Firebase. Revise la conexión.");
        });
}


// Al seleccionar otro mes, recalcula la participación y refresca el panel.
document.addEventListener("change",function(e){
    if(e.target && e.target.id === "rgPeriodoCierre"){
        renderResumenGerencialMensual();
    }
});




