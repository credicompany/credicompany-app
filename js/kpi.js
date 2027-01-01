// KPI CREDICOMPANY
// =====================
// ======================================================
// MÓDULO KPI CREDICOMPANY
// ======================================================
//
// 1. Funciones Generales
// 2. KPI Gerencial
// 3. KPI Financiero
// 4. Firebase
// 5. Eventos
// 6. Carga de Excel
//
// ======================================================

// ======================================================
// KPI GERENCIAL
// ======================================================
// ==========================================
// TARJETAS DE ASESORES CON FOTO Y METAS
// ==========================================

// REEMPLAZO COMPLETO DE generarTarjetasAsesores(produccion)
// Periodo calculado desde la fecha más reciente de la Data de Producción.
function generarTarjetasAsesores(produccion){

    const usuarios = JSON.parse(localStorage.getItem("usuarios") || "[]");
    const metas = JSON.parse(localStorage.getItem("metasKPI") || "[]");
    const filas = Array.isArray(produccion) ? produccion : [];

    const normalizar = texto => String(texto || "")
        .normalize("NFD").replace(/[\u0300-\u036f]/g, "")
        .replace(/\s+/g, "").trim().toUpperCase();

    const numero = valor => {
        if(typeof valor === "number") return valor;
        let s = String(valor ?? "").replace(/S\/?/gi, "").trim();
        if(s.includes(",") && s.includes(".")) s=s.replace(/,/g, "");
        else if(s.includes(",")) s=s.replace(/,/g, ".");
        return Number(s) || 0;
    };

    // MISMA BASE QUE EL CUADRO KPI: suma Monto Otorgado de jsonGeneral,
    // sin filtro mensual independiente ni otra fuente de cálculo.
    const avancePorAsesor = {};
    filas.forEach(fila => {
        const asesor = normalizar(fila["Asesor(a)"] || "SIN ASESOR");
        const monto = numero(fila["Monto Otorgado"]);
        avancePorAsesor[asesor] = (avancePorAsesor[asesor] || 0) + monto;
    });

    const metasPorAsesor = {};
    metas.forEach(meta => {
        const asesor = normalizar(meta["Asesor (A)"] || meta["ASESOR"] || meta["Asesor"] || "");
        if(!asesor) return;
        // Igual que el cuadro KPI: usa COLOCACION o COLOC.
        const valorMeta = meta["COLOCACION"] ?? meta["COLOC."] ?? meta["META COLOCACION"] ?? meta["META COLOCACIÓN"] ?? 0;
        metasPorAsesor[asesor] = numero(valorMeta);
    });

    const lista = usuarios.filter(u => {
        const nombre = normalizar(u.user || u.usuario || u.nombre || "");
        return nombre && nombre !== "ADMIN" && nombre !== "OPERACIONES" && nombre !== "SLOPEZ";
    }).map(usuario => {
        const nombre = usuario.user || usuario.usuario || usuario.nombre || "";
        const llave = normalizar(nombre);
        const avance = Number(avancePorAsesor[llave] || 0);
        const meta = Number(metasPorAsesor[llave] || 0);
        const porcentajeReal = meta > 0 ? (avance / meta) * 100 : 0;
        return {usuario, nombre, llave, avance, meta, porcentajeReal};
    }).sort((a,b) => b.avance - a.avance);

    const html = lista.map(item => {
        const {usuario,nombre,llave,avance,meta,porcentajeReal} = item;
        const foto = usuario.foto || "";
        const anchoBarra = Math.max(0, Math.min(porcentajeReal,100));
        const iniciales = nombre.split(/\s+/).map(p=>p.charAt(0)).join("").substring(0,2).toUpperCase();
        return `
        <div class="tarjeta-meta-asesor" data-asesor-card="${llave}">
            <div class="tarjeta-meta-foto">${foto ? `<img src="${foto}" alt="${nombre}" onerror="this.style.display='none'">` : iniciales}</div>
            <div class="tarjeta-meta-info">
                <div class="tarjeta-meta-nombre">${nombre}</div>
                <div class="tarjeta-meta-avance">S/ ${avance.toLocaleString("es-PE",{minimumFractionDigits:2,maximumFractionDigits:2})}</div>
                <div class="tarjeta-meta-meta">Meta: S/ ${meta.toLocaleString("es-PE")}</div>
                <div class="tarjeta-meta-barra"><div style="width:${anchoBarra}%;background:${porcentajeReal>=100?"#16A34A":"#2563EB"};"></div></div>
                <div class="tarjeta-meta-porcentaje">${porcentajeReal.toFixed(1)}% de cumplimiento</div>
            </div>
        </div>`;
    }).join("");

    return `
    <div id="tarjetasMetasAsesores">
    <style>
    #tarjetasMetasAsesores{display:grid;grid-template-columns:repeat(auto-fit,minmax(220px,1fr));gap:10px;margin-bottom:12px;}
    .tarjeta-meta-asesor{display:flex;align-items:center;gap:10px;padding:10px;background:#fff;border:1px solid #DCE5ED;border-radius:12px;box-shadow:0 2px 6px rgba(18,63,99,.06);}
   .tarjeta-meta-foto{
    width:70px;
    height:70px;
    min-width:70px;
    border-radius:50%;
    overflow:hidden;
    background:#123F63;
    color:white;
    display:flex;
    align-items:center;
    justify-content:center;
    font-weight:bold;
    font-size:22px;
    border:2px solid #DCE5ED;
}
    .tarjeta-meta-foto img{width:100%;height:100%;object-fit:cover;}
    .tarjeta-meta-info{flex:1;min-width:0;}
    .tarjeta-meta-nombre{font-size:12px;font-weight:800;color:#123F63;}
    .tarjeta-meta-avance{font-size:17px;font-weight:900;color:#159447;margin-top:3px;}
    .tarjeta-meta-meta{font-size:10px;color:#64748B;}
    .tarjeta-meta-barra{height:6px;background:#E5E7EB;border-radius:10px;overflow:hidden;margin-top:6px;}
    .tarjeta-meta-barra div{height:100%;border-radius:10px;}
    .tarjeta-meta-porcentaje{font-size:9px;color:#64748B;margin-top:3px;}
    @media(max-width:600px){#tarjetasMetasAsesores{grid-template-columns:repeat(2,minmax(0,1fr));gap:6px;}.tarjeta-meta-asesor{padding:6px;gap:6px;}.tarjeta-meta-foto{
    width:50px;
    height:50px;
    min-width:50px;
    font-size:16px;
}.tarjeta-meta-nombre{font-size:10px;}.tarjeta-meta-avance{font-size:13px;}.tarjeta-meta-meta{font-size:8px;}}
    </style>
    ${html}
    </div>`;
}

// ======================================================
// CONTROL DE MORA PARA BONOS - CONFIGURACION GLOBAL
// SOLO TLEON, PCASTILLO Y BHUERTA
// ======================================================
const ASESORES_CONTROL_BONOS_MORA = ["TLEON", "PCASTILLO", "BHUERTA"];

function normalizarAsesorBonoMora(valor) {
    return String(valor ?? "")
        .normalize("NFD")
        .replace(/[\\u0300-\\u036f]/g, "")
        .replace(/[^a-zA-Z0-9]/g, "")
        .toUpperCase();
}

function generarKPI(json){
    let rankingKPIHTML = localStorage.getItem("rankingKPIHTML") || "";

    let totalClientesActual = 0;
    let totalClientesSiguiente = 0;

    const usuarios =
    JSON.parse(
        localStorage.getItem("usuarios")
    ) || [];

    const clientesHistorico = {};

// ======================================
// KPI GERENCIAL
// DETECCIÓN AUTOMÁTICA DEL MES
// ======================================

const jsonGeneral = [...json];

let ultimaFecha = null;

jsonGeneral.forEach(c=>{

    let fechaExcel = c["Fecha Desembolso"];

let fecha;
if(fechaExcel instanceof Date){

    fecha = fechaExcel;

}else if(typeof fechaExcel === "number"){

    fecha = new Date(
        (fechaExcel - 25569) * 86400 * 1000
    );

}else{

    const fechaTexto = String(fechaExcel).trim();

    const partes = fechaTexto.match(
        /^(\d{1,2})\/(\d{1,2})\/(\d{4})$/
    );

    if(partes){

        fecha = new Date(Date.UTC(
            Number(partes[3]),
            Number(partes[2]) - 1,
            Number(partes[1])
        ));

    }else{

        fecha = new Date(fechaTexto);

    }

}

if(!fecha || isNaN(fecha.getTime())){
    return;
}

if(
    !ultimaFecha ||
    fecha > ultimaFecha
){
    ultimaFecha = fecha;
}
});
// ========================================
// CLIENTES ACUMULADOS HASTA EL MES ACTUAL
// ========================================
// Cuenta clientes únicos por asesor.
// Incluye todos los desembolsos de la data cargada.
// Un cliente con varios créditos cuenta UNA sola vez.
// ========================================

jsonGeneral.forEach(c => {

    let asesor =
        String(c["Asesor(a)"] || "")
        .trim()
        .toUpperCase();

    let codigoCliente =
        String(
            c["Cod Cliente"] ||
            c["COD CLIENTE"] ||
            c["Codigo Cliente"] ||
            c["Código Cliente"] ||
            c["DNI"] ||
            c["dni"] ||
            c["DNI Cliente"] ||
            c["Documento"] ||
            c["N° Documento"] ||
            c["Nº Documento"] ||
            c["Numero Documento"] ||
            c["Número de Documento"] ||
            ""
        )
        .trim()
        .toUpperCase();

    if(!asesor || !codigoCliente){
        return;
    }

    if(!clientesHistorico[asesor]){
        clientesHistorico[asesor] = new Set();
    }

    clientesHistorico[asesor].add(codigoCliente);

});

console.log(
    "CLIENTES ACUMULADOS POR ASESOR:",
    Object.fromEntries(
        Object.entries(clientesHistorico)
        .map(([asesor, set]) => [
            asesor,
            set.size
        ])
    )
);

console.log(
    "TOTAL CLIENTES ACUMULADOS:",
    Object.values(clientesHistorico)
    .reduce(
        (total, clientes) =>
            total + clientes.size,
        0
    )
);
    

if(!ultimaFecha){

    alert(
    "No existe ninguna fecha válida."
    );

    return;

}

const meses=[
"Enero","Febrero","Marzo","Abril",
"Mayo","Junio","Julio","Agosto",
"Septiembre","Octubre",
"Noviembre","Diciembre"
];

const indiceMes =
ultimaFecha.getUTCMonth();

const anioActual =
ultimaFecha.getUTCFullYear();

const mesActual =
meses[indiceMes];

const mesAnterior =
meses[(indiceMes+11)%12];

json=jsonGeneral.filter(c=>{

    let fechaExcel=
    Number(c["Fecha Desembolso"]);

    if(isNaN(fechaExcel))
    return false;

    let fecha=
    new Date(
        (fechaExcel-25569)*
        86400*1000
    );

    return(

        fecha.getUTCMonth()
        ===
        indiceMes

        &&

        fecha.getUTCFullYear()
        ===
        anioActual

    );

});

console.log(
"KPI:",
mesActual,
json.length,
"REGISTROS"
);
    let metas =
JSON.parse(
    localStorage.getItem("metasKPI")
) || [];
console.log("=================================");
console.log("METAS KPI CARGADAS:");
console.log(metas);
console.log("CANTIDAD DE ASESORES EN METAS:", metas.length);
console.log("=================================");
console.log(
"REGISTROS MES ACTUAL:",
json.length
);

// ==========================================
// CONFIGURACIÓN AUTOMÁTICA DE CLIENTES
// ==========================================
// La columna histórica se detecta directamente
// desde el Excel de METAS. No se escriben meses
// manualmente en el código.
//
// Ejemplo:
// METAS -> CLIENTES SETIEMBRE
// DATA  -> Octubre
// KPI   -> CLIENTES SETIEMBRE | CLIENTES OCTUBRE
// ==========================================

const mesesKPIClientes = [
    "ENERO","FEBRERO","MARZO","ABRIL",
    "MAYO","JUNIO","JULIO","AGOSTO",
    "SEPTIEMBRE","OCTUBRE","NOVIEMBRE","DICIEMBRE"
];

const equivalenciasMesKPI = {
    "ENERO":"ENERO",
    "FEBRERO":"FEBRERO",
    "MARZO":"MARZO",
    "ABRIL":"ABRIL",
    "MAYO":"MAYO",
    "JUNIO":"JUNIO",
    "JULIO":"JULIO",
    "AGOSTO":"AGOSTO",
    "SEPTIEMBRE":"SEPTIEMBRE",
    "SETIEMBRE":"SEPTIEMBRE",
    "OCTUBRE":"OCTUBRE",
    "NOVIEMBRE":"NOVIEMBRE",
    "DICIEMBRE":"DICIEMBRE"
};

const normalizarTextoClientes = texto =>
    String(texto || "")
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g,"")
    .replace(/\s+/g," ")
    .trim()
    .toUpperCase();

const mesesClientesEncontrados = [];

const metaReferenciaClientes = metas[0] || {};

Object.keys(metaReferenciaClientes).forEach(col => {

    const nombre = normalizarTextoClientes(col);

    if(!nombre.includes("CLIENTES")) return;

    for(const mesDetectado of mesesKPIClientes){

        const variantes =
            mesDetectado === "SEPTIEMBRE"
            ? ["SEPTIEMBRE","SETIEMBRE"]
            : [mesDetectado];

        if(variantes.some(mes => nombre.includes(mes))){

            mesesClientesEncontrados.push({
                columna: col,
                mes: mesDetectado,
                indice: mesesKPIClientes.indexOf(mesDetectado)
            });

            break;
        }
    }
});

// Se toma el último mes disponible en la hoja de METAS.
mesesClientesEncontrados.sort((a,b) => a.indice - b.indice);

const configuracionClientes =
    mesesClientesEncontrados.length
    ? mesesClientesEncontrados[mesesClientesEncontrados.length - 1]
    : null;

const indiceMesClientesHistorico =
    configuracionClientes
    ? configuracionClientes.indice
    : null;

const mesClientesHistorico =
    configuracionClientes
    ? configuracionClientes.mes
    : mesAnterior.toUpperCase();

const mesClientesProduccion =
    indiceMesClientesHistorico !== null
    ? mesesKPIClientes[
        (indiceMesClientesHistorico + 1) % 12
      ]
    : mesActual.toUpperCase();

// Año de comparación. Si el histórico es diciembre,
// el siguiente período corresponde al año siguiente.
const anioClientesProduccion =
    indiceMesClientesHistorico === 11
    ? anioActual + 1
    : anioActual;

console.log("📊 CLIENTES - MES HISTÓRICO DESDE METAS:", mesClientesHistorico);
console.log("📊 CLIENTES - MES DE PRODUCCIÓN ESPERADO:", mesClientesProduccion);

    let totalClientes = json.length;

  let montoOtorgadoTotal = 0;
let costoDesembolsoTotal = 0;

json.forEach(c=>{

    montoOtorgadoTotal +=
    parseFloat(c["Monto Otorgado"]) || 0;
let atraso =
parseFloat(c["Dias de retraso"]) || 0;
    let costo =
    parseFloat(c["Costo por Desembolso"]) || 0;
console.log(
"COSTO:",
c["Costo por Desembolso"]
);  

costoDesembolsoTotal += costo;
});

    let totalOperaciones = json.length;
let metaEmpresa = 0;

metas.forEach(m=>{

   metaEmpresa +=
   parseFloat(
      String(
         m["COLOCACION"] ||
         m["COLOC."] ||
         0
      ).replace(/,/g,"")
   ) || 0;

});
let avanceEmpresa =
metaEmpresa > 0
?
((montoOtorgadoTotal / metaEmpresa) * 100)
.toFixed(1)
:
0;
let temGeneral = 0;

json.forEach(c=>{

    temGeneral +=
    parseFloat(
        String(c["TEM"] || 0)
        .replace(",",".")
    ) || 0;

});

temGeneral =
totalClientes > 0
?
(temGeneral / totalClientes).toFixed(2)
:
0;

// ==========================================
// TABLERO GERENCIAL - RESUMEN EJECUTIVO
// ==========================================

let estadoMeta =
    Number(avanceEmpresa) >= 100
    ? "CUMPLIDO"
    : Number(avanceEmpresa) >= 80
    ? "EN RIESGO"
    : "CRÍTICO";

let colorMeta =
    Number(avanceEmpresa) >= 100
    ? "#159447"
    : Number(avanceEmpresa) >= 80
    ? "#D99A1A"
    : "#D64545";

let resumen = `

<div class="kpi-resumen-gerencial" style="
    margin-bottom:18px;
">

    <div class="kpi-resumen-encabezado" style="
    text-align:center;
    margin-bottom:18px;
">

        <div style="
            font-size:26px;
            font-weight:800;
            color:#123F63;
            letter-spacing:.3px;
        ">
        🎯 GESTIÓN Y CUMPLIMIENTO DE METAS
        </div>

        <div style="
            font-size:13px;
            color:#657789;
            margin-top:4px;
        ">
            ${mesActual.toUpperCase()} ${anioActual}
            &nbsp;•&nbsp;
          Actualizado: ${localStorage.getItem("fechaProduccionKPI") || new Date().toLocaleString("es-PE")}
        </div>

    </div>


    <!-- ================================= -->
    <!-- INDICADORES PRINCIPALES -->
    <!-- ================================= -->

    <div class="kpi-resumen-grid" style="
        display:grid;
        grid-template-columns:repeat(auto-fit,minmax(150px,1fr));
        gap:10px;
    ">


        <!-- CLIENTES -->

     <div class="kpi-resumen-card" style="
            background:#FFFFFF;
            border:1px solid #DCE4EC;
            border-top:4px solid #123F63;
            border-radius:12px;
            padding:14px;
            text-align:center;
            box-shadow:0 3px 10px rgba(18,63,99,.07);
        ">

            <div style="font-size:23px;">👥</div>

            <div style="
                font-size:12px;
                color:#657789;
                margin-top:3px;
            ">
                CLIENTES EN CARTERA
            </div>

           <div style="
    font-size:25px;
    font-weight:800;
    color:#172B3A;
    margin-top:3px;
">
 ${totalClientesActual}
</div>

        </div>


        <!-- COLOCACIÓN -->

       <div class="kpi-resumen-card" style="
            background:#FFFFFF;
            border:1px solid #DCE4EC;
            border-top:4px solid #159447;
            border-radius:12px;
            padding:14px;
            text-align:center;
            box-shadow:0 3px 10px rgba(18,63,99,.07);
        ">

            <div style="font-size:23px;">💰</div>

            <div style="
                font-size:12px;
                color:#657789;
            ">
                COLOCACIÓN
            </div>

            <div style="
                font-size:24px;
                font-weight:800;
                color:#172B3A;
            ">
                S/${Math.round(montoOtorgadoTotal).toLocaleString("es-PE")}
            </div>

            <div style="
                font-size:11px;
                color:#657789;
                margin-top:3px;
            ">
                Meta: S/${Math.round(metaEmpresa).toLocaleString("es-PE")}
            </div>

        </div>


        <!-- OPERACIONES -->

        <div class="kpi-resumen-card" style="
            background:#FFFFFF;
            border:1px solid #DCE4EC;
            border-top:4px solid #2F6FDB;
            border-radius:12px;
            padding:14px;
            text-align:center;
            box-shadow:0 3px 10px rgba(18,63,99,.07);
        ">

            <div style="font-size:23px;">📋</div>

            <div style="
                font-size:12px;
                color:#657789;
            ">
                OPERACIONES
            </div>

            <div style="
                font-size:25px;
                font-weight:800;
                color:#172B3A;
            ">
                ${totalOperaciones}
            </div>

        </div>


        <!-- TEM -->

        <div class="kpi-resumen-card" style="
            background:#FFFFFF;
            border:1px solid #DCE4EC;
            border-top:4px solid #6653B8;
            border-radius:12px;
            padding:14px;
            text-align:center;
            box-shadow:0 3px 10px rgba(18,63,99,.07);
        ">

            <div style="font-size:23px;">📈</div>

            <div style="
                font-size:12px;
                color:#657789;
            ">
                TEM PROMEDIO
            </div>

            <div style="
                font-size:25px;
                font-weight:800;
                color:#172B3A;
            ">
                ${temGeneral}%
            </div>

        </div>


        <!-- CUMPLIMIENTO -->

        <div class="kpi-resumen-card" style="
            background:#FFFFFF;
            border:1px solid #DCE4EC;
            border-top:4px solid ${colorMeta};
            border-radius:12px;
            padding:14px;
            text-align:center;
            box-shadow:0 3px 10px rgba(18,63,99,.07);
        ">

            <div style="font-size:23px;">🎯</div>

            <div style="
                font-size:12px;
                color:#657789;
            ">
                CUMPLIMIENTO
            </div>

            <div style="
                font-size:25px;
                font-weight:800;
                color:${colorMeta};
            ">
                ${avanceEmpresa}%
            </div>

            <div style="
                font-size:11px;
                font-weight:700;
                color:${colorMeta};
                margin-top:3px;
            ">
                ${estadoMeta}
            </div>

        </div>

    </div>


    <!-- ================================= -->
    <!-- BARRA DE CUMPLIMIENTO -->
    <!-- ================================= -->

    <div style="
        background:#F6F8FA;
        border:1px solid #DCE4EC;
        border-radius:12px;
        padding:13px;
        margin-top:12px;
    ">

        <div style="
            display:flex;
            justify-content:space-between;
            font-size:12px;
            font-weight:700;
            margin-bottom:7px;
        ">

            <span>
                🎯 Avance de colocación
            </span>

            <span style="color:${colorMeta};">
                ${avanceEmpresa}%
            </span>

        </div>

        <div style="
            width:100%;
            height:10px;
            background:#DCE4EC;
            border-radius:20px;
            overflow:hidden;
        ">

            <div style="
                width:${Math.min(Number(avanceEmpresa),100)}%;
                height:100%;
                background:${colorMeta};
                border-radius:20px;
            "></div>

        </div>

        <div style="
            display:flex;
            justify-content:space-between;
            margin-top:6px;
            font-size:11px;
            color:#657789;
        ">

            <span>
                Real: S/${Math.round(montoOtorgadoTotal).toLocaleString("es-PE")}
            </span>

            <span>
                Meta: S/${Math.round(metaEmpresa).toLocaleString("es-PE")}
            </span>

        </div>

    </div>

</div>

`;

   let ranking = {};
let operaciones = {};
let temPromedio = {};
let clientes = {};
let moraAsesor = {};

    json.forEach(c => {
console.log(Object.keys(c));
        let asesor =
        (c["Asesor(a)"] || "SIN ASESOR")
        .trim()
        .toUpperCase();
console.log(
    "ASESOR:",
    JSON.stringify(c["Asesor(a)"]),
    "| PRESTAMO:",
    c["Prestamo"],
    "| FECHA:",
    c["Fecha Desembolso"]
);
        let monto =
        parseFloat(c["Monto Otorgado"]) || 0;

        let tem =
parseFloat(
    String(c["TEM"])
    .replace(",",".")
) || 0;

        let codigoCliente =
String(c["Cod Cliente"] || "")
.trim()
.toUpperCase();
let saldoCapitalVencido =
parseFloat(
    c["Saldo capital vencido"] ??
    c["Saldo Capital Vencido"] ??
    c["SALDO CAPITAL VENCIDO"] ??
    0
) || 0;


       if(!ranking[asesor]){

    ranking[asesor] = 0;
    operaciones[asesor] = 0;
    temPromedio[asesor] = [];
    clientes[asesor] = new Set();
    moraAsesor[asesor] = 0;

}

        ranking[asesor] += monto;
        operaciones[asesor]++;
        temPromedio[asesor].push(tem);
        
moraAsesor[asesor] += saldoCapitalVencido;
       
      if(codigoCliente){

    clientes[asesor].add(codigoCliente);

}

    });

// =========================================
// CLIENTES EN CARTERA
// =========================================

totalClientesActual =
Object.values(clientesHistorico)
.reduce(
    (total, clientes) => total + clientes.size,
    0
);

console.log(
    "CLIENTES EN CARTERA:",
    totalClientesActual
);
    
// ==========================================
// RANKING COLOCACIÓN
// ==========================================

// ==========================================
// INCLUIR TODOS LOS ASESORES ACTIVOS
// ==========================================
usuarios.forEach(u => {

    const asesor = String(
        u.user || u.usuario || u.nombre || ""
    ).trim().toUpperCase();

    if (!asesor || asesor === "ADMIN") return;

    ranking[asesor] = Number(ranking[asesor] || 0);
    operaciones[asesor] = Number(operaciones[asesor] || 0);

    if (!temPromedio[asesor]) temPromedio[asesor] = [];
    if (!clientes[asesor]) clientes[asesor] = new Set();
    if (!moraAsesor[asesor]) moraAsesor[asesor] = 0;

});

let top =
Object.entries(ranking)

.filter(([asesor]) =>
    asesor.toUpperCase() !== "ADMIN"
)

.sort((a,b) => b[1] - a[1]);
console.log("RANKING COLOCACION REAL:", ranking);
console.log("TOP COLOCACION REAL:", top);
let mejorAsesor =
top.length > 0
?
top[0]
:
null;

if(mejorAsesor){

resumen += `

<div style="
background:#FFFFFF;
border-left:5px solid #123F63;
color:#243746;
padding:12px;
border-radius:12px;
margin-bottom:12px;
">

<div style="
font-size:14px;
font-weight:600;
color:#667783;
">
🏆 Líder del Mes
</div>

<div style="
font-size:20px;
font-weight:bold;
margin-top:5px;
">
${mejorAsesor[0]}
</div>

<div style="
font-size:18px;
margin-top:4px;
">
💰 S/${mejorAsesor[1].toLocaleString()}
</div>

</div>
`;

}

    // TARJETAS FOTOGRÁFICAS DE ASESORES
resumen += generarTarjetasAsesores(json);
   resumen += `

   <style>
   
/* KPI POR ASESOR - DISEÑO PROFESIONAL */

.kpi-asesor-card {
    background: #FFFFFF;
    border: 1px solid #DCE5ED;
    border-radius: 10px;
    padding: 10px;
    margin-top: 10px;
    box-shadow: 0 2px 7px rgba(18,63,99,.05);
}

.kpi-asesor-titulo {
    margin: 0 0 10px;
    color: #123F63;
    font-size: 13px;
    font-weight: 800;
    letter-spacing: .3px;
    text-align: center;
}

.kpi-asesor-scroll {
    width: 100%;
    overflow-x: auto;
    overflow-y: hidden;
    -webkit-overflow-scrolling: touch;
    padding-bottom: 5px;
}

.kpi-asesor-table {
    width: 100%;
    min-width: 1450px;
    border-collapse: separate;
    border-spacing: 0;
    text-align: center;
    font-size: 11px;
    color: #263746;
    font-variant-numeric: tabular-nums;
}

.kpi-asesor-table th {
    background: #123F63;
    color: #FFFFFF;
    padding: 7px 5px;
    font-size: 8px;
    line-height: 1.15;
    font-weight: 750;
    letter-spacing: .12px;
    white-space: normal;
    vertical-align: middle;
    border-right: 1px solid rgba(255,255,255,.12);
    border-bottom: 2px solid #0B2E4A;
}

.kpi-asesor-table th:first-child {
    border-radius: 6px 0 0 0;
}

.kpi-asesor-table th:last-child {
    border-radius: 0 6px 0 0;
    border-right: 0;
}

.kpi-asesor-table td {
    padding: 6px;
    font-size: 11px;
    line-height: 1.2;
    white-space: nowrap;
    vertical-align: middle;
    border-bottom: 1px solid #E8EDF2;
}

.kpi-asesor-table tbody tr:nth-child(even):not(.kpi-total-row) {
    background: #F7F9FB;
}

.kpi-asesor-table tbody tr:hover:not(.kpi-total-row) {
    background: #EEF4F8;
}

.kpi-asesor-table .kpi-total-row td {
    padding: 9px 7px;
    font-size: 14px;
    font-weight: 900;
    background: #EAF1F6;
    border-top: 2px solid #123F63;
    border-bottom: 0;
    text-align: center;
}

.kpi-asesor-table .kpi-total-row td:first-child {
    color: #123F63;
    font-size: 15px;
    font-weight: 900;
    line-height: 1.1;
    text-align: center;
}

@media (max-width: 768px) {
    .kpi-asesor-card {
        padding: 6px;
    }

    .kpi-asesor-table {
        min-width: 1400px;
    }

    .kpi-asesor-table th {
        font-size: 9.5px;
        padding: 5px 3px;
    }

    .kpi-asesor-table td {
        font-size: 10.5px;
        padding: 5px;
    }
}

/* =====================================
   COLUMNA ASESOR FIJA
===================================== */

.kpi-asesor-table th:first-child {
    position: sticky;
    left: 0;
    z-index: 5;
    min-width: 90px;
    background: #123F63;
    box-shadow: 2px 0 4px rgba(0,0,0,.10);
}

.kpi-asesor-table td:first-child {
    position: sticky;
    left: 0;
    z-index: 2;
    min-width: 90px;
    background: #FFFFFF;
    box-shadow: 2px 0 4px rgba(0,0,0,.06);
}

/* Filas alternadas */

.kpi-asesor-table tbody tr:nth-child(even):not(.kpi-total-row) td:first-child {
    background: #F7F9FB;
}

/* Fila TOTAL EMPRESA */

.kpi-asesor-table .kpi-total-row td:first-child {
    position: sticky;
    left: 0;
    z-index: 3;
    background: #EAF1F6;
}

/* ==========================================
   KPI GERENCIAL - DISEÑO RESPONSIVE
========================================== */

@media screen and (max-width: 768px) {

    #kpiResumen .kpi-resumen-gerencial {
        margin-bottom: 10px !important;
        width: 100%;
        box-sizing: border-box;
    }

    #kpiResumen .kpi-resumen-encabezado {
        margin-bottom: 10px !important;
    }

    #kpiResumen .kpi-resumen-encabezado div:first-child {
        font-size: 17px !important;
        line-height: 1.25 !important;
    }

    #kpiResumen .kpi-resumen-encabezado div:last-child {
        font-size: 10px !important;
    }

    /* Dos columnas en celular */
    #kpiResumen .kpi-resumen-grid {
        display: grid !important;
        grid-template-columns: repeat(2, minmax(0, 1fr)) !important;
        gap: 7px !important;
        width: 100%;
    }

    /* Tarjetas compactas */
    #kpiResumen .kpi-resumen-card {
        min-width: 0 !important;
        padding: 8px 5px !important;
        border-radius: 9px !important;
        box-sizing: border-box;
        overflow: hidden;
    }

    /* Iconos */
    #kpiResumen .kpi-resumen-card div:first-child {
        font-size: 19px !important;
    }

    /* Nombres de indicadores */
    #kpiResumen .kpi-resumen-card div:nth-child(2) {
        font-size: 10px !important;
        line-height: 1.2 !important;
    }

    /* Valores principales */
    #kpiResumen .kpi-resumen-card div:nth-child(3) {
        font-size: 17px !important;
        overflow-wrap: anywhere;
        line-height: 1.2 !important;
    }

    /* Texto secundario */
    #kpiResumen .kpi-resumen-card div:nth-child(4) {
        font-size: 9px !important;
    }

}


/* =========================================
   KPI ASESOR - COMPACTO LAPTOP Y MÓVIL
========================================= */

.kpi-asesor-card {
    padding: 6px !important;
    margin-top: 5px !important;
}

.kpi-asesor-titulo {
    margin-bottom: 5px !important;
    font-size: 14px !important;
}

.kpi-asesor-scroll {
    overflow-x: auto;
    width: 100%;
}

.kpi-asesor-scroll table {
    border-collapse: collapse !important;
    width: 100% !important;
}

.kpi-asesor-scroll th,
.kpi-asesor-scroll td {
    padding: 4px 5px !important;
    line-height: 1.15 !important;
    white-space: nowrap;
}

.kpi-asesor-scroll th {
    font-size: 9px !important;
}

.kpi-asesor-scroll td {
    font-size: 10px !important;
}

/* Laptop */
@media (min-width: 768px) {
    .kpi-asesor-scroll th,
    .kpi-asesor-scroll td {
        padding: 4px 4px !important;
    }
}

/* Celular */
@media (max-width: 600px) {
    .kpi-asesor-card {
        padding: 4px !important;
    }

    .kpi-asesor-scroll th,
    .kpi-asesor-scroll td {
        padding: 3px 3px !important;
        font-size: 8px !important;
        line-height: 1.1 !important;
    }

    .kpi-asesor-titulo {
        font-size: 12px !important;
    }
}

/* =========================================
   COMPACTAR COLUMNAS KPI
   TEM - VARIACIÓN - MORA
========================================= */

@media (max-width: 768px) {

    .kpi-asesor-scroll th,
    .kpi-asesor-scroll td {
        padding: 2px !important;
        font-size: 7px !important;
    }

    .kpi-asesor-scroll th {
        font-size: 7px !important;
        line-height: 1 !important;
    }

    .kpi-asesor-scroll td {
        line-height: 1.05 !important;
    }

    .kpi-asesor-scroll table {
        width: max-content !important;
        min-width: 100% !important;
    }

}

/* ==========================================
   COMPACTACIÓN EXTREMA KPI EN CELULAR
========================================== */

@media (max-width: 600px) {

    /* Tarjeta KPI */
    .kpi-asesor-card {
        padding: 5px !important;
        margin: 4px !important;
        border-radius: 8px !important;
    }

    /* Título */
    .kpi-asesor-titulo {
        font-size: 12px !important;
        margin: 3px 0 !important;
        padding: 0 !important;
    }

    /* Botones */
    .kpi-asesor-card button {
        min-height: 32px !important;
        height: 32px !important;
        padding: 4px 8px !important;
        font-size: 11px !important;
        margin: 3px 0 !important;
        border-radius: 6px !important;
    }

    /* Selector histórico */
    .kpi-asesor-card select {
        min-height: 32px !important;
        height: 32px !important;
        padding: 4px 8px !important;
        font-size: 11px !important;
        margin: 3px 0 !important;
    }

    /* Tabla */
    .kpi-asesor-scroll th,
    .kpi-asesor-scroll td {
        padding: 2px 3px !important;
        font-size: 7px !important;
        line-height: 1 !important;
    }

    /* Encabezados */
    .kpi-asesor-scroll th {
        font-size: 6.5px !important;
        padding: 3px 2px !important;
    }

    /* Filas */
    .kpi-asesor-scroll tr {
        height: auto !important;
    }

    /* Total empresa */
    .kpi-asesor-scroll tfoot td,
    .kpi-asesor-scroll tr:last-child td {
        padding: 3px !important;
        font-size: 8px !important;
    }

}


/* ==========================================
   CREDICOMPANY - KPI GERENCIAL COMPACTO
   LAPTOP Y CELULAR
========================================== */

/* CONTENEDOR GENERAL */
#kpiResumen .kpi-resumen-gerencial {
    margin-bottom: 8px !important;
}

/* ENCABEZADO */
#kpiResumen .kpi-resumen-encabezado {
    margin-bottom: 9px !important;
}

#kpiResumen .kpi-resumen-encabezado div:first-child {
    font-size: 21px !important;
    line-height: 1.15 !important;
}

#kpiResumen .kpi-resumen-encabezado div:last-child {
    font-size: 11px !important;
    margin-top: 3px !important;
}

/* DISTRIBUCIÓN DE TARJETAS */
#kpiResumen .kpi-resumen-grid {
    gap: 7px !important;
}

/* TARJETAS */
#kpiResumen .kpi-resumen-card {
    padding: 9px 7px !important;
    border-radius: 9px !important;
    box-shadow: 0 2px 5px rgba(18,63,99,.05) !important;
}

/* ICONOS */
#kpiResumen .kpi-resumen-card div:first-child {
    font-size: 19px !important;
}

/* NOMBRES */
#kpiResumen .kpi-resumen-card div:nth-child(2) {
    font-size: 10px !important;
    margin-top: 2px !important;
}

/* VALORES */
#kpiResumen .kpi-resumen-card div:nth-child(3) {
    font-size: 21px !important;
    line-height: 1.1 !important;
    margin-top: 3px !important;
}

/* META Y ESTADOS */
#kpiResumen .kpi-resumen-card div:nth-child(4) {
    font-size: 10px !important;
    margin-top: 2px !important;
}

/* BARRA DE AVANCE */
#kpiResumen .kpi-resumen-gerencial > div:last-child {
    margin-top: 8px !important;
    padding: 8px !important;
    border-radius: 9px !important;
}

#kpiResumen .kpi-resumen-gerencial > div:last-child > div:first-child {
    font-size: 10px !important;
    margin-bottom: 5px !important;
}

#kpiResumen .kpi-resumen-gerencial > div:last-child > div:nth-child(2) {
    height: 7px !important;
}

#kpiResumen .kpi-resumen-gerencial > div:last-child > div:last-child {
    font-size: 10px !important;
    margin-top: 4px !important;
}

/* CELULAR */
@media screen and (max-width: 600px) {

    #kpiResumen .kpi-resumen-encabezado {
        margin-bottom: 7px !important;
    }

    #kpiResumen .kpi-resumen-encabezado div:first-child {
        font-size: 16px !important;
    }

    #kpiResumen .kpi-resumen-encabezado div:last-child {
        font-size: 9px !important;
    }

    #kpiResumen .kpi-resumen-grid {
        grid-template-columns: repeat(2, minmax(0, 1fr)) !important;
        gap: 5px !important;
    }

    #kpiResumen .kpi-resumen-card {
        padding: 6px 4px !important;
        border-radius: 7px !important;
        border-top-width: 3px !important;
    }

    #kpiResumen .kpi-resumen-card div:first-child {
        font-size: 16px !important;
    }

    #kpiResumen .kpi-resumen-card div:nth-child(2) {
        font-size: 8px !important;
    }

    #kpiResumen .kpi-resumen-card div:nth-child(3) {
        font-size: 16px !important;
        line-height: 1.1 !important;
    }

    #kpiResumen .kpi-resumen-card div:nth-child(4) {
        font-size: 8px !important;
    }

    #kpiResumen .kpi-resumen-gerencial > div:last-child {
        margin-top: 6px !important;
        padding: 7px !important;
    }

    #kpiResumen .kpi-resumen-gerencial > div:last-child > div:first-child,
    #kpiResumen .kpi-resumen-gerencial > div:last-child > div:last-child {
        font-size: 8px !important;
    }
}



/* ==========================================
   CREDICOMPANY - GRAFICOS COMPACTOS
   LAPTOP Y CELULAR
========================================== */

#crecimientoCartera .cc-chart-card {
    padding: 10px !important;
    margin-top: 8px !important;
    border-radius: 10px !important;
    box-sizing: border-box !important;
}

#crecimientoCartera .cc-chart-card h4 {
    font-size: 13px !important;
    margin: 2px 0 7px !important;
}

/* REDUCIR ALTURA DE LOS GRAFICOS */
#crecimientoCartera .cc-chart-svg {
    display: block !important;
    width: 100% !important;
    min-width: 0 !important;
    height: 250px !important;
    max-height: 250px !important;
}

/* CONTENEDOR */
#crecimientoCartera .cc-chart-wrap {
    width: 100% !important;
    max-width: 100% !important;
    overflow-x: auto !important;
    overflow-y: hidden !important;
}

/* LEYENDAS */
#crecimientoCartera .cc-chart-leyenda {
    gap: 8px !important;
    margin-bottom: 6px !important;
}

#crecimientoCartera .cc-chart-leyenda span {
    font-size: 10px !important;
}

/* RESUMEN HISTORICO */
#crecimientoCartera .cc-historico-resumen {
    padding: 7px 10px !important;
    margin: 7px 0 !important;
    font-size: 10px !important;
}

#crecimientoCartera .cc-historico-resumen strong {
    font-size: 15px !important;
}

/* TITULOS GENERALES */
#crecimientoCartera > h3 {
    font-size: 18px !important;
    margin: 10px 0 !important;
}

/* ==========================================
   CELULAR
========================================== */

@media screen and (max-width: 600px) {

    #crecimientoCartera {
        padding: 8px !important;
    }

    #crecimientoCartera .cc-chart-card {
        padding: 7px !important;
        margin-top: 6px !important;
        border-radius: 8px !important;
    }

    #crecimientoCartera .cc-chart-card h4 {
        font-size: 12px !important;
        margin-bottom: 5px !important;
    }

    #crecimientoCartera .cc-chart-svg {
        width: 100% !important;
        min-width: 0 !important;
        height: 195px !important;
        max-height: 195px !important;
    }

    #crecimientoCartera .cc-chart-leyenda {
        gap: 6px !important;
        margin-bottom: 5px !important;
    }

    #crecimientoCartera .cc-chart-leyenda span {
        font-size: 9px !important;
    }

    #crecimientoCartera .cc-historico-resumen {
        padding: 6px 8px !important;
        font-size: 9px !important;
    }

    #crecimientoCartera .cc-historico-resumen strong {
        font-size: 14px !important;
    }

    #crecimientoCartera > h3 {
        font-size: 15px !important;
    }
}

</style>

<div class="card kpi-asesor-card">

<div style="
display:flex;
justify-content:space-between;
align-items:center;
flex-wrap:wrap;
gap:10px;
margin-bottom:12px;
">

<h4 class="kpi-asesor-titulo" style="margin:0;">
🎯 KPI POR ASESOR
</h4>

<div style="
display:${asesor === "admin" ? "flex" : "none"};
align-items:center;
gap:8px;
flex-wrap:wrap;
">

<button
type="button"
onclick="cerrarKPIHistorico()"
style="
background:#123F63;
color:white;
border:0;
padding:9px 12px;
border-radius:6px;
font-weight:bold;
cursor:pointer;
">
🔒 Cerrar y guardar mes
</button>

<select
id="selectorHistoricoKPI"
onchange="consultarKPIHistorico(this.value)"
style="
padding:9px;
border:1px solid #CCD6DF;
border-radius:6px;
font-weight:600;
">

<option value="">Consultar histórico mensual</option>

</select>

<button
type="button"
onclick="volverKPIActual()"
style="
background:#EAF1F6;
color:#123F63;
border:1px solid #CCD6DF;
padding:9px 12px;
border-radius:6px;
font-weight:bold;
cursor:pointer;
">
↩ KPI actual
</button>

</div>
</div>

<div class="kpi-asesor-scroll">

<table class="kpi-asesor-table">
<thead>
<tr>

<th>ASESOR</th>
<th style="min-width:70px; white-space:normal; line-height:1.1;">
    META<br>COLOCACIÓN
</th>
<th>AVANCE</th>
<th style="white-space:normal; line-height:1.1;">
    %<br>AVANCE
</th>
<th style="min-width:75px; white-space:normal; line-height:1.1;">
    META<br>OPERACIONES
</th>
<th>AVANCE</th>
<th>% AVANCE OPER</th>
<th style="white-space:normal; line-height:1.1;">
    META<br>CLIENTES
</th>
<th>CLIENTES ${mesClientesHistorico}</th>
<th>CLIENTES ${mesClientesProduccion}</th>
<th>VARIACIÓN</th>
<th>TEM ${mesAnterior.toUpperCase()}</th>
<th>TEM ${mesActual.toUpperCase()}</th>
<th>VARIACIÓN TEM</th>
<th>MORA ${mesAnterior.toUpperCase()}</th>
<th>MORA ${mesActual.toUpperCase()} 9+</th>
<th>MORA ${mesActual.toUpperCase()} 1-8</th>
<th>🚦</th>

</tr>
</thead>
<tbody>
`;
// ==========================
// MORA ACTUAL (TODA LA CARTERA)
// ==========================

let mora9MasAsesor = {};
let mora1a8Asesor = {};
// ==========================================
// CLIENTES: HISTÓRICO VS SIGUIENTE PERÍODO
// ==========================================

// ==========================================
// CLIENTES EN CARTERA - MES ACTUAL
// ==========================================
// IMPORTANTE:
//
// NO se cuentan solamente los desembolsos de octubre.
//
// Se cuentan TODOS los clientes únicos que existen
// en la data de producción cargada.
//
// Si un cliente tiene varios créditos,
// cuenta solamente UNA vez.
//
// Esto permite comparar:
//
// CLIENTES SEPTIEMBRE
//        VS
// CLIENTES OCTUBRE
//
// Ejemplo:
//
// Septiembre = 147
// Octubre    = 147
// Variación  = 0
//
// Si aparecen 5 clientes nuevos:
//
// Septiembre = 147
// Octubre    = 152
// Variación  = +5
// ==========================================

let clientesMesActual = {};

// ==========================================
// TOMAR TODOS LOS CLIENTES DE LA DATA
// ==========================================

jsonGeneral.forEach(c => {

    const asesor =
        String(
            c["Asesor(a)"] ||
            ""
        )
        .trim()
        .toUpperCase();

    const codigoCliente =
        String(
            c["Cod Cliente"] ||
            c["COD CLIENTE"] ||
            c["DNI"] ||
            c["dni"] ||
            c["DNI Cliente"] ||
            c["Documento"] ||
            c["N° Documento"] ||
            c["Nº Documento"] ||
            ""
        )
        .trim()
        .toUpperCase();

    if(!asesor || !codigoCliente){
        return;
    }

    // Crear Set para el asesor
    if(!clientesMesActual[asesor]){

        clientesMesActual[asesor] =
            new Set();

    }

    // Cliente único
    clientesMesActual[asesor]
        .add(codigoCliente);

});

// ==========================================
// VERIFICACIÓN EN CONSOLA
// ==========================================

console.log(
    "📊 CLIENTES ACTUALES POR ASESOR:",
    Object.fromEntries(
        Object.entries(clientesMesActual)
        .map(([asesor,set]) => [
            asesor,
            set.size
        ])
    )
);

console.log(
    "📊 TOTAL CLIENTES ACTUALES:",
    Object.values(clientesMesActual)
        .reduce(
            (total,set) =>
                total + set.size,
            0
        )
);
    
// ==========================================
// FUENTE ÚNICA: DATA GENERAL ACTUAL (jsonGeneral) PARA MORA DEL KPI
// ==========================================


// ==========================================
// MORA KPI - CÁLCULO UNIFICADO
// INCLUYE TODOS LOS ESTADOS DE CARTERA
// ==========================================

const dataMoraKPI = Array.isArray(jsonGeneral) ? jsonGeneral : [];

const normalizarCampoKPI = valor =>
    String(valor ?? "")
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]/g, "");

const obtenerCampoKPI = (fila, nombres) => {
    const claves = Object.keys(fila || {});

    for(const nombre of nombres){
        const buscado = normalizarCampoKPI(nombre);
        const clave = claves.find(k =>
            normalizarCampoKPI(k) === buscado
        );
        if(clave !== undefined) return fila[clave];
    }
    return "";
};

// Conversión de moneda peruana e internacional
const convertirNumeroMoraKPI = valor => {

    if(typeof valor === "number"){
        return Number.isFinite(valor) ? valor : 0;
    }

    let s = String(valor ?? "")
        .replace(/S\/?/gi, "")
        .replace(/\s/g, "")
        .replace(/[^\d,.-]/g, "");

    if(!s) return 0;

    const coma = s.lastIndexOf(",");
    const punto = s.lastIndexOf(".");

    if(coma !== -1 && punto !== -1){

        if(coma > punto){
            s = s.replace(/\./g, "").replace(",", ".");
        }else{
            s = s.replace(/,/g, "");
        }

    }else if(coma !== -1){

        const decimales = s.length - coma - 1;

        if(decimales === 3){
            s = s.replace(/,/g, "");
        }else{
            s = s.replace(",", ".");
        }

    }else if(punto !== -1){

        const decimales = s.length - punto - 1;

        if(decimales === 3){
            s = s.replace(/\./g, "");
        }
    }

    const n = Number(s);
    return Number.isFinite(n) ? n : 0;
};

dataMoraKPI.forEach(c => {

    const asesor = String(
        obtenerCampoKPI(c, ["Asesor(a)", "Asesor"])
    )
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-zA-Z0-9]/g, "")
    .toUpperCase();

    const atraso = convertirNumeroMoraKPI(
        obtenerCampoKPI(c, [
            "Dias de retraso",
            "Días de retraso",
            "Dias atraso",
            "Días atraso",
            "Dias de mora",
            "Días de mora"
        ])
    );

    const estado = String(obtenerCampoKPI(c, [
        "Estado Cartera", "Estado de Cartera", "Estado",
        "Estado del Crédito", "Estado Crédito", "Situación", "Condición"
    ]) || "").normalize("NFD").replace(/[\\u0300-\\u036f]/g, "").toUpperCase().trim();

    const esCastigado = estado.includes("CASTIG");

    const camposSaldoMora = [
        "Saldo Capital", "Saldo Capital Vencido", "Saldo Capital Castigado",
        "Saldo Capital Castigo", "MN Deuda Directa Vigente",
        "MN Deuda Directa Vencida", "MN Deuda Directa Castigada",
        "Deuda Directa Vigente", "Deuda Directa Vencida",
        "Saldo Capital Vigente", "Deuda Castigada"
    ];

    let saldo = 0;
    for(const campo of camposSaldoMora){
        const valor = convertirNumeroMoraKPI(obtenerCampoKPI(c, [campo]));
        if(valor > 0){
            saldo = valor;
            break;
        }
    }

    if(!asesor || saldo <= 0) return;

    // Los créditos castigados se incluyen en 9+ (y por tanto en la mora severa),
    // aunque el Excel no traiga días de atraso o el campo venga en cero.
    if(esCastigado || atraso >= 9){
        mora9MasAsesor[asesor] =
            (mora9MasAsesor[asesor] || 0) + saldo;
    }else if(atraso >= 1 && atraso <= 8){
        mora1a8Asesor[asesor] =
            (mora1a8Asesor[asesor] || 0) + saldo;
    }

});

console.log("MORA KPI 9+:", mora9MasAsesor);
console.log("MORA KPI 1-8:", mora1a8Asesor);

// ======================================================
// CONTROL DE MORA PARA BONOS - LINEA BASE INICIAL
// SOLO TLEON, PCASTILLO Y BHUERTA
// La linea base se guarda una sola vez y no se sobrescribe
// al volver a cargar o actualizar la Data General.
// ======================================================

const moraActualBonos = {};
ASESORES_CONTROL_BONOS_MORA.forEach(asesor => {
    moraActualBonos[asesor] = {
        mora1a8: Number(mora1a8Asesor[asesor] || 0),
        mora9mas: Number(mora9MasAsesor[asesor] || 0)
    };
});

// Siempre actualizar el dato vigente; nunca reemplazar la linea base.
localStorage.setItem(
    "bonosMoraActual_v1",
    JSON.stringify({
        fechaActualizacion: new Date().toISOString(),
        asesores: moraActualBonos
    })
);

let lineaBaseBonosMora = null;
try {
    lineaBaseBonosMora = JSON.parse(
        localStorage.getItem("bonosMoraLineaBase_v1") || "null"
    );
} catch(error) {
    console.error("ERROR LEYENDO LINEA BASE DE MORA PARA BONOS:", error);
}

if(!lineaBaseBonosMora || !lineaBaseBonosMora.asesores) {
    lineaBaseBonosMora = {
        fechaInicio: new Date().toISOString(),
        archivoBase: localStorage.getItem("nombreFinanciero") || "DATA GENERAL INICIAL",
        asesores: JSON.parse(JSON.stringify(moraActualBonos))
    };
    localStorage.setItem(
        "bonosMoraLineaBase_v1",
        JSON.stringify(lineaBaseBonosMora)
    );
    console.log("LINEA BASE INICIAL DE MORA PARA BONOS REGISTRADA:", lineaBaseBonosMora);
} else {
    console.log("LINEA BASE DE MORA PARA BONOS CONSERVADA:", lineaBaseBonosMora);
}

// Compartir datos con generarCuadroDesembolsosAsesor,
// que se ejecuta fuera del ambito local de generarKPI.
window.CREDI_BONOS_MORA = {
    actual: moraActualBonos,
    lineaBase: lineaBaseBonosMora
};


    
 // =========================================
// TOTALES EMPRESA
// =========================================

let totalMetaColocacion = 0;
let totalAvanceColocacion = 0;

let totalMetaOperaciones = 0;
let totalAvanceOperaciones = 0;

let totalClientesHistorico = 0;
let totalMetaClientes = 0;
let totalMoraJulio = 0;
let totalMoraAgosto = 0;
let totalMoraAgosto1Mas = 0;

let sumaTemJulio = 0;
let sumaTemAgosto = 0;
let cantidadTemJulio = 0;
let cantidadTemAgosto = 0;   
    // ======================================================
    // TOTALES Y DETALLE POR ASESOR
    // Se recorren LAS METAS, no la producción.
    // Por eso todos los asesores aparecen aunque tengan S/0.
    // ======================================================

    const normalizarAsesor = texto =>
        String(texto || "")
        .normalize("NFD")
        .replace(/[\u0300-\u036f]/g,"")
        .replace(/\s+/g,"")
        .trim()
        .toUpperCase();

   const usuariosActivosKPI = (
    JSON.parse(localStorage.getItem("usuarios")) || []
)
.map(u => normalizarAsesor(u.user || u.nombre || ""))
.filter(nombre =>
    nombre &&
    nombre !== "ADMIN" &&
    nombre !== "OPERACIONES" &&
    nombre !== "SLOPEZ"
);

const metasValidas = metas.filter(meta => {

    const nombreMeta = normalizarAsesor(
        meta["Asesor (A)"] ||
        meta["ASESOR"] ||
        ""
    );

    return usuariosActivosKPI.includes(nombreMeta);
});

    console.log("📊 METAS VÁLIDAS PARA TABLA:",metasValidas);
    console.log("📊 CANTIDAD DE ASESORES EN TABLA:",metasValidas.length);



    metasValidas.forEach(meta=>{

        const asesor = normalizarAsesor(
            meta["Asesor (A)"] ||
            meta["ASESOR"] ||
            ""
        );

        const buscarColumna = (tipo,mes)=>{

            const tipoN = normalizarAsesor(tipo);
            const mesN = normalizarAsesor(mes);

            return Object.keys(meta || {}).find(col=>{

                const nombre = normalizarAsesor(col);

                return nombre.includes(tipoN) && nombre.includes(mesN);

            });

        };

        // ==========================================
        // DATOS REALES DEL ASESOR
        // ==========================================

        const colocacion =
            Number(ranking[asesor] || 0);

        const oper =
            Number(operaciones[asesor] || 0);

        const tem =
            temPromedio[asesor] &&
            temPromedio[asesor].length
            ?
            (
                temPromedio[asesor]
                .reduce((a,b)=>a+b,0)
                /
                temPromedio[asesor].length
            ).toFixed(2)
            :
            "0.00";

        // ==========================================
        // CLIENTES: METAS VS PRODUCCIÓN
        // ==========================================

        // HISTÓRICO: columna CLIENTES detectada automáticamente
        // desde el Excel de METAS.
        const colClientesHistorico =
            configuracionClientes
            ? configuracionClientes.columna
            : null;

        const clientesHistoricoMes =
            colClientesHistorico
            ? Number(
                String(meta[colClientesHistorico] || 0)
                .replace(/,/g,"")
                .replace(",", ".")
              ) || 0
            : 0;

        // PRODUCCIÓN: clientes únicos del mes siguiente al histórico.
        const clientesMesActualAsesor =
            clientesMesActual[asesor]
            ? clientesMesActual[asesor].size
            : 0;

        // META DE CLIENTES DEL ASESOR
const metaClientes =
    Number(meta["META CLIENTES"]) || 0;

        // VARIACIÓN.
        const variacionClientes =
            clientesMesActualAsesor -
            clientesHistoricoMes;

        let colorVariacion = "#657789";

        if(variacionClientes > 0){
            colorVariacion = "#159447";
        }else if(variacionClientes < 0){
            colorVariacion = "#D64545";
        }

       // ==========================================
// TEM HISTÓRICO - DESDE EXCEL DE METAS
// ==========================================
// Detecta automáticamente la columna:
// TEM SEPTIEMBRE
// TEM SETIEMBRE
// TEM OCTUBRE
// etc.
//
// No depende de mesAnterior.
// ==========================================

let temAnterior = 0;

let columnaTEMHistorico = null;

if(configuracionClientes){

    const mesTEMHistorico =
        configuracionClientes.mes;

    columnaTEMHistorico =
        Object.keys(meta || {}).find(col => {

            const nombreColumna =
                normalizarTextoClientes(col);

            return (
                nombreColumna.includes("TEM") &&
                (
                    nombreColumna.includes(
                        mesTEMHistorico
                    ) ||
                    (
                        mesTEMHistorico === "SEPTIEMBRE" &&
                        nombreColumna.includes("SETIEMBRE")
                    )
                )
            );

        });

}

// ==========================================
// LEER TEM DESDE METAS
// ==========================================

if(columnaTEMHistorico){

    temAnterior =
        parseFloat(
            String(
                meta[columnaTEMHistorico] || 0
            )
            .replace(/%/g,"")
            .replace(/,/g,".")
        ) || 0;

}

console.log(
    "📊 TEM HISTÓRICO:",
    asesor,
    columnaTEMHistorico,
    temAnterior
);

        // ==========================================
// VARIACIÓN TEM POR ASESOR
// ==========================================

const variacionTEM =
    Number(tem) - Number(temAnterior);

const colorVariacionTEM =
    variacionTEM > 0
        ? "#159447"
        : variacionTEM < 0
            ? "#D64545"
            : "#657789";

        
        // Mora histórica: se toma siempre el mes anterior.
        let moraAnterior = 0;
        const colMora = buscarColumna("MORA",mesAnterior);

        if(colMora){
            moraAnterior =
                parseFloat(
                    String(meta[colMora] || 0)
                    .replace(/,/g,"")
                    .replace(",",".")
                ) || 0;
        }

        // Mora actual desde la cartera/producción actual.
        const mora9Mas = Number(mora9MasAsesor[asesor] || 0);
const mora1a8 = Number(mora1a8Asesor[asesor] || 0);
        // Metas.
        const metaDesembolso =
            Number(
                String(meta["COLOCACION"] || meta["COLOC."] || 0)
                .replace(/,/g,"")
                .replace(",",".")
            ) || 0;

        const metaOperaciones =
            Number(
                String(meta["OPERACIONES"] || 0)
                .replace(/,/g,"")
                .replace(",",".")
            ) || 0;

        const porcentajeDesembolso =
            metaDesembolso > 0
            ? ((colocacion / metaDesembolso) * 100).toFixed(1)
            : "0.0";

        const porcentajeOperaciones =
            metaOperaciones > 0
            ? ((oper / metaOperaciones) * 100).toFixed(1)
            : "0.0";

        let colorEstado = "🔴";

        if(Number(porcentajeDesembolso) >= 100){
            colorEstado = "🟢";
        }else if(Number(porcentajeDesembolso) >= 80){
            colorEstado = "🟡";
        }

        // Fila del asesor.
        resumen += `
<tr>
<td><b>${asesor}</b></td>
<td>S/${Math.round(metaDesembolso).toLocaleString("es-PE")}</td>
<td>S/${Math.round(colocacion).toLocaleString("es-PE")}</td>
<td style="background:${Number(porcentajeDesembolso)>=100?'#22B55A':'#FFFFFF'};color:${Number(porcentajeDesembolso)>=100?'white':'#000000'};font-weight:bold;">${porcentajeDesembolso}%</td>
<td>${metaOperaciones}</td>
<td>${oper}</td>
<td style="background:${Number(porcentajeOperaciones)>=100?'#22B55A':Number(porcentajeOperaciones)>=80?'#E0AA24':'#D64545'};color:white;font-weight:bold;">${porcentajeOperaciones}%</td>

<td><b>${metaClientes}</b></td>

<td>
    <b>${clientesHistoricoMes}</b>
</td>
<td>
    <b>${clientesMesActualAsesor}</b>
</td>
<td style="font-weight:bold;color:${colorVariacion};">${variacionClientes>0?'+':''}${variacionClientes}</td>
<td>${Number(temAnterior).toFixed(1)}%</td>

<td>${Number(tem).toFixed(2)}%</td>

<td style="
    color:${colorVariacionTEM};
    font-weight:800;
    text-align:center;
    white-space:nowrap;
">
    ${variacionTEM > 0 ? "+" : ""}${variacionTEM.toFixed(1)}
</td>
<td>S/${Math.round(moraAnterior).toLocaleString("es-PE")}</td>

   <td
data-mora-kpi="9+"
    data-asesor-kpi="${asesor}"
    style="
        font-weight:bold;
        color:#C43D3D;
        cursor:pointer;
        text-decoration:underline;
        text-underline-offset:3px;
    "
    title="Ver clientes con mora de 9 días a más"
onclick="mostrarMorososKPI('${asesor.replace(/'/g, "\\'")}', '9+')"
>
    S/${Math.round(mora9Mas).toLocaleString("es-PE")}
</td>

<td
    data-mora-kpi="1-8"
    data-asesor-kpi="${asesor}"
    style="
        font-weight:bold;
        color:#D97706;
        cursor:pointer;
        text-decoration:underline;
        text-underline-offset:3px;
    "
    title="Ver clientes con mora de 1 a 8 días"
    onclick="mostrarMorososKPI('${asesor.replace(/'/g, "\\'")}', '1-8')"
>
    S/${Math.round(mora1a8).toLocaleString("es-PE")}
</td>
<td>${colorEstado}</td>
</tr>
`;

        // Totales empresa.
        totalMetaColocacion += metaDesembolso;
        totalAvanceColocacion += colocacion;
        totalMetaOperaciones += metaOperaciones;
        totalAvanceOperaciones += oper;
        totalMetaClientes += metaClientes;
        totalClientesHistorico += clientesHistoricoMes;
        totalClientesSiguiente += clientesMesActualAsesor;
       totalMoraJulio += moraAnterior;

// Totales separados por rango
totalMoraAgosto += mora9Mas;
totalMoraAgosto1Mas += mora1a8;

        if(Number(temAnterior) > 0){
            sumaTemJulio += Number(temAnterior);
            cantidadTemJulio++;
        }

        if(Number(tem) > 0){
            sumaTemAgosto += Number(tem);
            cantidadTemAgosto++;
        }

    });
    
// =========================================
// TOTAL EMPRESA
// =========================================

let totalVariacionClientes =
totalClientesSiguiente - totalClientesHistorico;

let porcentajeTotalColocacion =
totalMetaColocacion > 0
?
(
    totalAvanceColocacion /
    totalMetaColocacion *
    100
).toFixed(1)
:
0;

let porcentajeTotalOperaciones =
totalMetaOperaciones > 0
?
(
    totalAvanceOperaciones /
    totalMetaOperaciones *
    100
).toFixed(1)
:
0;

let temTotalJulio =
cantidadTemJulio > 0
?
(
    sumaTemJulio /
    cantidadTemJulio
).toFixed(1)
:
0;

let temTotalAgosto =
cantidadTemAgosto > 0
?
(
    sumaTemAgosto /
    cantidadTemAgosto
).toFixed(1)
:
0;

// ==========================================
// VARIACIÓN TEM TOTAL EMPRESA
// ==========================================

let variacionTEMTotal =
    Number(temTotalAgosto) - Number(temTotalJulio);

let colorVariacionTEMTotal =
    variacionTEMTotal > 0
        ? "#159447"
        : variacionTEMTotal < 0
            ? "#D64545"
            : "#657789";
    

let colorTotalVariacion =
totalVariacionClientes > 0
?
"#159447"
:
totalVariacionClientes < 0
?
"#D64545"
:
"#657789";

resumen += `

<tr class="kpi-total-row">
<td>
TOTAL<br>EMPRESA
</td>

<td>
S/${totalMetaColocacion.toLocaleString("es-PE")}
</td>

<td>
S/${Math.round(totalAvanceColocacion).toLocaleString("es-PE")}
</td>

<td>
${porcentajeTotalColocacion}%
</td>

<td>
${totalMetaOperaciones}
</td>

<td>
${totalAvanceOperaciones}
</td>

<td>
${porcentajeTotalOperaciones}%
</td>

<td>
${totalMetaClientes}
</td>

<td>
${totalClientesHistorico}
</td>

<td>
${totalClientesSiguiente}
</td>

<td style="
color:${colorTotalVariacion};
">
${totalVariacionClientes > 0 ? "+" : ""}
${totalVariacionClientes}
</td>

<td>
${temTotalJulio}%
</td>

<td>
${temTotalAgosto}%
</td>

<td style="
    color:${colorVariacionTEMTotal};
    font-weight:800;
    text-align:center;
">
    ${variacionTEMTotal > 0 ? "+" : ""}${variacionTEMTotal.toFixed(1)}
</td>

<td>
S/${Math.round(totalMoraJulio).toLocaleString("es-PE")}
</td>

<td data-mora-total-kpi="9+">
S/${Math.round(totalMoraAgosto).toLocaleString("es-PE")}
</td>

<td data-mora-total-kpi="1-8">
S/${Math.round(totalMoraAgosto1Mas).toLocaleString("es-PE")}
</td>

<td>
🏢
</td>

</tr>

`;
    resumen += `
</tbody>
</table>
</div>
</div>
`;

    // ======================================================
// CUADRO DE DESEMBOLSOS POR ASESOR
// ======================================================

resumen += generarCuadroDesembolsosAsesor(
    jsonGeneral,
    window.esAdmin === true
);
// ======================================================
// KPI DE COBRANZA SLOPEZ
// BLOQUE INDEPENDIENTE
// ======================================================

resumen += `
<div id="kpiCobranzaWrapper">
    ${generarKpiCobranza()}
</div>
`;

    // ======================================================
// NUEVO KPI REDUCCIÓN DE MORA 31+
// INDEPENDIENTE DEL KPI ACTUAL
// ======================================================

resumen += `
<div id="kpiReduccionMora31Wrapper">
    ${generarKpiReduccionMora31()}
</div>
`;
    
localStorage.setItem(
"rankingKPIHTML",
rankingKPIHTML
);

if(document.getElementById("rankingKPI")){
document.getElementById("rankingKPI").innerHTML =
rankingKPIHTML;
}    
document.getElementById(
    "kpiResumen"
).innerHTML = resumen;

// Si DATA GENERAL ya está restaurada, actualizar la mora con su cartera real.
if(localStorage.getItem("financiero")){
    window.dispatchEvent(new Event("carteraActualizadaKPI"));
}

localStorage.setItem(
    "resumenKPI",
    resumen
);
guardarGerencialFirebase(
    resumen,
    rankingKPIHTML
);


}

// ======================================================
// ACTUALIZACIÓN AUTOMÁTICA DE MORA KPI
// FUENTE: DATA GENERAL / FINANCIERO
// ======================================================

window.addEventListener("carteraActualizadaKPI", function(){

    console.log("🔄 RECALCULANDO MORA DESDE DATA GENERAL");

    // ==================================================
    // LEER DATA
    // ==================================================

    let cartera = [];

    try{

        cartera = JSON.parse(
            localStorage.getItem("financiero") || "[]"
        );

    }catch(error){

        console.error("❌ ERROR LEYENDO DATA FINANCIERA:", error);

        return;

    }

    if(!Array.isArray(cartera) || cartera.length === 0){

        console.warn("⚠️ DATA GENERAL VACÍA");

        return;

    }

    // ==================================================
    // NORMALIZAR TEXTOS
    // ==================================================

    function normalizarTextoMora(valor){

        return String(valor || "")
            .normalize("NFD")
            .replace(/[\u0300-\u036f]/g,"")
            .toLowerCase()
            .replace(/[^a-z0-9]/g,"")
            .trim();

    }

    // ==================================================
    // NORMALIZAR ASESOR
    // ==================================================

    function normalizarAsesorMora(valor){
        // Coincidencia exacta tras quitar tildes, espacios y signos.
        // Evita que nombres que solo contienen "LEON" se asignen a TLEON.
        return normalizarTextoMora(valor).toUpperCase();
    }

    // ==================================================
    // BUSCAR CAMPO SIN IMPORTAR VARIACIONES DEL ENCABEZADO
    // ==================================================

    function obtenerCampoMora(fila, posiblesNombres){

        const claves = Object.keys(fila || {});

        for(const nombre of posiblesNombres){

            const buscado = normalizarTextoMora(nombre);

            const encontrada = claves.find(clave =>
                normalizarTextoMora(clave) === buscado
            );

            if(encontrada !== undefined){

                return fila[encontrada];

            }

        }

        return 0;

    }

    
function convertirSaldoMora(valor){

    if(typeof valor === "number"){
        return Number.isFinite(valor) ? valor : 0;
    }

    let s = String(valor ?? "")
        .replace(/S\/?/gi, "")
        .replace(/\s/g, "")
        .replace(/[^\d,.-]/g, "");

    if(!s) return 0;

    const coma = s.lastIndexOf(",");
    const punto = s.lastIndexOf(".");

    if(coma !== -1 && punto !== -1){

        if(coma > punto){
            s = s.replace(/\./g, "").replace(",", ".");
        }else{
            s = s.replace(/,/g, "");
        }

    }else if(coma !== -1){

        const decimales = s.length - coma - 1;

        s = decimales === 3
            ? s.replace(/,/g, "")
            : s.replace(",", ".");

    }else if(punto !== -1){

        const decimales = s.length - punto - 1;

        if(decimales === 3){
            s = s.replace(/\./g, "");
        }
    }

    const numero = Number(s);

    return Number.isFinite(numero) ? numero : 0;
}


    // ==================================================
    // CONVERTIR DÍAS DE ATRASO
    // ==================================================

    function convertirDiasMora(valor){

        if(typeof valor === "number"){

            return valor;

        }

        return Number(
            String(valor || "0")
                .replace(/[^\d.-]/g,"")
                .trim()
        ) || 0;

    }

    // ==================================================
    // INICIALIZAR TOTALES
    // ==================================================

    const moraPorAsesor = {};

    let total31Mas = 0;
     let total9Mas = 0;
    let total1a8 = 0;

    let registrosProcesados = 0;

    // ==================================================
    // RECORRER TODA LA DATA GENERAL
    // ==================================================

    cartera.forEach(c => {

        // ASESOR
        // La cartera asignada se determina por la columna Asesor(a).
        // "Asesor" queda solo como compatibilidad con archivos antiguos.
        const asesor = normalizarAsesorMora(
            obtenerCampoMora(c, ["Asesor(a)", "Asesor"])
        );

        // DÍAS DE MORA
        const atraso = convertirDiasMora(
            obtenerCampoMora(c,[
                "Dias de retraso",
                "Días de retraso",
                "Dias atraso",
                "Días atraso",
                "Dias de mora",
                "Días de mora",
                "Atraso"
            ])
        );

        // ESTADO DE CARTERA: los créditos CASTIGADOS también integran la mora severa.
        const estado = String(obtenerCampoMora(c,[
            "Estado Cartera", "Estado de Cartera", "Estado",
            "Estado del Crédito", "Estado Crédito", "Situación", "Condición"
        ]) || "").normalize("NFD").replace(/[\\u0300-\\u036f]/g,"").toUpperCase().trim();

        const esCastigado = estado.includes("CASTIG");

        // SALDO CAPITAL: probar encabezados alternativos de cartera vigente, vencida y castigada.
        const camposSaldo = [
            "Saldo Capital", "Saldo Capital Vencido", "Saldo Capital Castigado",
            "Saldo Capital Castigo", "MN Deuda Directa Vigente",
            "MN Deuda Directa Vencida", "MN Deuda Directa Castigada",
            "Deuda Directa Vigente", "Deuda Directa Vencida",
            "Saldo Capital Vigente", "Deuda Castigada"
        ];

        let saldo = 0;
        for(const campo of camposSaldo){
            const valor = convertirSaldoMora(obtenerCampoMora(c,[campo]));
            if(valor > 0){
                saldo = valor;
                break;
            }
        }

        if(!asesor || saldo <= 0){

            return;

        }

        registrosProcesados++;

        // INICIALIZAR ASESOR
        if(!moraPorAsesor[asesor]){

            moraPorAsesor[asesor] = {

                "31+": 0,
               "9+": 0,
                "1-8": 0

            };

        }

        // ==================================================
        // MORA 31 DÍAS A MÁS
        // ==================================================

        if(atraso >= 31 || esCastigado){

            moraPorAsesor[asesor]["31+"] += saldo;

            total31Mas += saldo;

        }

        // MORA DE 9 DÍAS A MÁS
if(atraso >= 9 || esCastigado){

    moraPorAsesor[asesor]["9+"] += saldo;

    total9Mas += saldo;

}

        // ==================================================
        // MORA DE 1 A 8 DÍAS
        // ==================================================

        if(!esCastigado && atraso >= 1 && atraso <= 8){

            moraPorAsesor[asesor]["1-8"] += saldo;

            total1a8 += saldo;

        }

    });

    // ==================================================
    // FORMATO DE MONEDA
    // ==================================================

    function formatoMoraKPI(valor){

        return "S/" +
            Math.round(valor).toLocaleString("es-PE");

    }

    // ==================================================
    // ACTUALIZAR MORA POR ASESOR
    // ==================================================

    document.querySelectorAll("[data-mora-kpi]").forEach(td => {

        const tramo = td.dataset.moraKpi;

        const asesor = normalizarAsesorMora(
            td.dataset.asesorKpi
        );

        const monto =
            moraPorAsesor[asesor]?.[tramo] || 0;

        td.textContent = formatoMoraKPI(monto);

    });

    // ==================================================
    // ACTUALIZAR TOTAL EMPRESA
    // ==================================================

    document.querySelectorAll("[data-mora-total-kpi]").forEach(td => {

        const tramo = td.dataset.moraTotalKpi;

        let monto = 0;

        if(tramo === "31+"){

            monto = total31Mas;

        }

       if(tramo === "9+"){

    monto = total9Mas;

}
        if(tramo === "1-8"){

            monto = total1a8;

        }

        td.textContent = formatoMoraKPI(monto);

    });

    // ==================================================
    // VERIFICACIÓN EN CONSOLA
    // ==================================================

    console.log("======================================");

    console.log("✅ MORA KPI ACTUALIZADA");

    console.log("📂 Registros procesados:", registrosProcesados);

    console.log("👥 Asesores:", Object.keys(moraPorAsesor));

    console.log("🔴 MORA 31+: S/", total31Mas);

   console.log("🟠 MORA 9+: S/", total9Mas);

    console.log("🟡 MORA 1-8: S/", total1a8);

    console.log("📊 MORA POR ASESOR:", moraPorAsesor);

    console.log("======================================");

    // El cierre semanal nunca se ejecuta al cargar DATA GENERAL.
    // Solo puede guardarse mediante la acción manual del sábado.

});

// ======================================================
// MODAL CLIENTES MOROSOS KPI - VERSION CONSOLIDADA
// CRITERIO UNICO: ASESOR + DIAS DE ATRASO + SALDO POSITIVO
// INCLUYE ACTIVOS Y CASTIGADOS, MOSTRANDO SU ESTADO
// NO ELIMINA CREDITOS REPETIDOS POR CLIENTE
// FUENTE: localStorage.financiero (DATA GENERAL VIGENTE)
// ======================================================

(function(){

    const normalizarTexto = valor =>
        String(valor ?? "")
            .normalize("NFD")
            .replace(/[\u0300-\u036f]/g, "")
            .toLowerCase()
            .replace(/[^a-z0-9]/g, "")
            .trim();

    function normalizarAsesor(valor){
        // Comparación exacta: nunca inferir el asesor por coincidencia parcial.
        return normalizarTexto(valor).toUpperCase();
    }

    function normalizarCampo(valor){
        return String(valor ?? "")
            .normalize("NFD")
            .replace(/[\u0300-\u036f]/g, "")
            .toLowerCase()
            .replace(/[^a-z0-9]/g, "");
    }

    function obtenerCampo(fila, nombres){
        if(!fila || typeof fila !== "object") return "";
        const claves = Object.keys(fila);
        for(const nombre of nombres){
            const buscado = normalizarCampo(nombre);
            const clave = claves.find(k => normalizarCampo(k) === buscado);
            if(clave !== undefined) return fila[clave];
        }
        return "";
    }

    function convertirNumero(valor){
        if(typeof valor === "number"){
            return Number.isFinite(valor) ? valor : 0;
        }

        let s = String(valor ?? "")
            .trim()
            .replace(/S\/?/gi, "")
            .replace(/\s/g, "");

        if(s.includes(",") && s.includes(".")){
            s = s.replace(/,/g, "");
        }else if(s.includes(",")){
            s = s.replace(/\./g, "").replace(/,/g, ".");
        }

        s = s.replace(/[^0-9.-]/g, "");
        const n = Number(s);
        return Number.isFinite(n) ? n : 0;
    }

    function obtenerDataVigente(){
        try{
            const datos = JSON.parse(localStorage.getItem("financiero") || "[]");
            return Array.isArray(datos) ? datos : [];
        }catch(error){
            console.error("ERROR LEYENDO DATA GENERAL DEL KPI:", error);
            return [];
        }
    }

    const escapar = valor =>
        String(valor ?? "").replace(/[&<>"']/g, c => ({
            "&":"&amp;", "<":"&lt;", ">":"&gt;", '"':"&quot;", "'":"&#039;"
        }[c]));

    const formatoSoles = valor =>
        "S/ " + Number(valor || 0).toLocaleString("es-PE", {
            minimumFractionDigits: 2,
            maximumFractionDigits: 2
        });

    window.kpiMorososModalState =
        window.kpiMorososModalState || {
            asesor: "",
            rango: "9+",
            busqueda: ""
        };

    window.mostrarMorososKPI = function(asesorSeleccionado, rango){

        const st = window.kpiMorososModalState;

        st.asesor = String(asesorSeleccionado ?? st.asesor ?? "");
        st.rango = String(rango ?? st.rango ?? "9+");
        st.busqueda = "";

        const data = obtenerDataVigente();

        if(!data.length){
            alert("No existe DATA GENERAL vigente. Cargue nuevamente el Excel de cartera.");
            return;
        }

        const asesorBuscado = normalizarAsesor(st.asesor);

        // MISMO CRITERIO DEL RECALCULO GENERAL DE MORA:
        // asesor coincidente, saldo capital mayor a cero y rango de atraso.
        const operaciones = data.map(fila => {

            // Única fuente de asignación: Asesor(a) de DATA GENERAL.
            // "Asesor" se admite únicamente por compatibilidad de encabezado.
            const asesor = normalizarAsesor(obtenerCampo(fila, [
                "Asesor(a)", "Asesor"
            ]));

            const dias = convertirNumero(obtenerCampo(fila, [
                "Dias de retraso", "Días de retraso", "Dias atraso", "Días atraso",
                "Dias de mora", "Días de mora", "Atraso"
            ]));

            const estado = String(obtenerCampo(fila, [
                "Estado Cartera", "Estado de Cartera", "Estado",
                "Estado del Crédito", "Estado Crédito", "Situación", "Condición"
            ]) || "SIN ESTADO").normalize("NFD").replace(/[\\u0300-\\u036f]/g,"").trim().toUpperCase();

            const esCastigado = estado.includes("CASTIG");

            const camposSaldo = [
                "Saldo Capital", "Saldo Capital Vencido", "Saldo Capital Castigado",
                "Saldo Capital Castigo", "MN Deuda Directa Vigente",
                "MN Deuda Directa Vencida", "MN Deuda Directa Castigada",
                "Deuda Directa Vigente", "Deuda Directa Vencida",
                "Saldo Capital Vigente", "Deuda Castigada"
            ];

            let saldo = 0;
            for(const campo of camposSaldo){
                const valor = convertirNumero(obtenerCampo(fila,[campo]));
                if(valor > 0){
                    saldo = valor;
                    break;
                }
            }

            const ap = obtenerCampo(fila, ["Apellido Paterno", "Apellidos paterno", "Paterno"]);
            const am = obtenerCampo(fila, ["Apellido Materno", "Apellidos materno", "Materno"]);
            const nombres = obtenerCampo(fila, ["Nombre", "Nombres", "Nombre Cliente"]);

            const nombreCompleto = [ap, am, nombres]
                .map(x => String(x || "").trim())
                .filter(Boolean)
                .join(" ")
                .replace(/\s+/g, " ");

            const cliente = nombreCompleto || obtenerCampo(fila, [
                "Cliente", "Nombre completo", "Nombres y apellidos", "Apellidos y Nombres"
            ]) || "CLIENTE SIN NOMBRE";

            const credito = obtenerCampo(fila, [
                "Nro Credito", "N° Credito", "Numero de Credito",
                "Número de Crédito", "Codigo Credito", "Código Crédito",
                "Prestamo", "Nro Operacion"
            ]);

            return {
                asesor,
                cliente: String(cliente).trim(),
                credito: String(credito || "").trim(),
                dias,
                saldo,
                estado
            };

        }).filter(op => {
            if(op.asesor !== asesorBuscado || op.saldo <= 0) return false;
            if(st.rango === "9+") return op.dias >= 9 || op.estado.includes("CASTIG");
            if(st.rango === "1-8") return !op.estado.includes("CASTIG") && op.dias >= 1 && op.dias <= 8;
            return false;
        });

        // Mantener cada crédito como operación independiente.
        operaciones.sort((a,b) => b.dias - a.dias || a.cliente.localeCompare(b.cliente, "es"));

        const totalSaldo = operaciones.reduce((s,op) => s + op.saldo, 0);
        const totalActivas = operaciones.filter(op => op.estado === "ACTIVO").length;
        const totalCastigadas = operaciones.filter(op => op.estado === "CASTIGADO").length;

        let modal = document.getElementById("modalMorososKPI");
        if(!modal){
            modal = document.createElement("div");
            modal.id = "modalMorososKPI";
            document.body.appendChild(modal);
        }

        modal.style.cssText = `
            position:fixed; inset:0; z-index:999999;
            background:rgba(15,23,42,.68);
            display:flex; align-items:center; justify-content:center;
            padding:10px; box-sizing:border-box;
        `;

        const titulo = st.rango === "9+" ? "MORA DE 9 DÍAS A MÁS" : "MORA DE 1 A 8 DÍAS";
        const fechaCarga = localStorage.getItem("fechaFinanciero") || "No disponible";
        const archivoCarga = localStorage.getItem("nombreFinanciero") || "DATA GENERAL";

        function render(busqueda = ""){
            st.busqueda = busqueda;
            const q = normalizarTexto(busqueda);

            const lista = operaciones.filter(op =>
                !q ||
                normalizarTexto(op.cliente).includes(q) ||
                normalizarTexto(op.credito).includes(q) ||
                normalizarTexto(op.estado).includes(q)
            );

            const filasHTML = lista.map((op,i) => `
                <tr>
                    <td>${i + 1}</td>
                    <td class="cliente">
                        ${escapar(op.cliente)}
                        ${op.credito ? `<small>Crédito: ${escapar(op.credito)}</small>` : ""}
                    </td>
                    <td class="centro">${op.dias}</td>
                    <td class="centro">
                        <span class="estado ${op.estado === "ACTIVO" ? "activo" : op.estado === "CASTIGADO" ? "castigado" : "otro"}">
                            ${escapar(op.estado)}
                        </span>
                    </td>
                    <td class="saldo">${formatoSoles(op.saldo)}</td>
                </tr>
            `).join("");

            modal.innerHTML = `
                <style>
                    #modalMorososKPI *{box-sizing:border-box}
                    #modalMorososKPI .panel{width:100%;max-width:900px;height:min(88vh,820px);background:#fff;border-radius:13px;overflow:hidden;display:flex;flex-direction:column;box-shadow:0 15px 40px rgba(0,0,0,.3);font-family:Arial,sans-serif;color:#17212b}
                    #modalMorososKPI .cabecera{background:#153F63;color:#fff;padding:13px 16px}
                    #modalMorososKPI .titulo{font-size:16px;font-weight:800}
                    #modalMorososKPI .subtitulo{font-size:12px;margin-top:4px;opacity:.95}
                    #modalMorososKPI .metas{display:flex;gap:18px;flex-wrap:wrap;margin-top:11px}
                    #modalMorososKPI .meta{font-size:10px;opacity:.85}
                    #modalMorososKPI .meta b{display:block;font-size:15px;color:#fff;opacity:1;margin-top:2px}
                    #modalMorososKPI .origen{font-size:9px;opacity:.75;margin-top:9px;overflow-wrap:anywhere}
                    #modalMorososKPI .busqueda{padding:9px 12px;border-bottom:1px solid #e5e7eb}
                    #modalMorososKPI input{width:100%;padding:10px 11px;border:1px solid #cbd5e1;border-radius:7px;font-size:13px;outline:none}
                    #modalMorososKPI .tabla-wrap{flex:1;overflow:auto;-webkit-overflow-scrolling:touch}
                    #modalMorososKPI table{width:100%;min-width:590px;border-collapse:collapse;font-size:12px}
                    #modalMorososKPI th{position:sticky;top:0;background:#eaf0f6;color:#153F63;text-align:left;padding:9px 8px;z-index:1}
                    #modalMorososKPI td{padding:8px;border-bottom:1px solid #e8edf2}
                    #modalMorososKPI .centro{text-align:center;white-space:nowrap}
                    #modalMorososKPI .cliente{font-weight:700}
                    #modalMorososKPI small{display:block;font-size:10px;color:#64748b;font-weight:400;margin-top:3px}
                    #modalMorososKPI .saldo{text-align:right;font-weight:800;color:#B42318;white-space:nowrap}
                    #modalMorososKPI .estado{display:inline-block;padding:3px 6px;border-radius:5px;font-size:9px;font-weight:800;white-space:nowrap}
                    #modalMorososKPI .activo{background:#dcfce7;color:#166534}
                    #modalMorososKPI .castigado{background:#fee2e2;color:#991b1b}
                    #modalMorososKPI .otro{background:#e5e7eb;color:#374151}
                    #modalMorososKPI .vacio{text-align:center;padding:28px;color:#64748b}
                    #modalMorososKPI .pie{padding:10px 12px;background:#f1f5f9;display:flex;justify-content:space-between;align-items:center;gap:10px}
                    #modalMorososKPI .pie-info{font-size:11px;font-weight:800}
                    #modalMorososKPI .pie-info small{display:block;font-size:9px;color:#64748b;font-weight:400;margin-top:3px}
                    #modalMorososKPI button{background:#153F63;color:#fff;border:0;padding:9px 20px;border-radius:7px;font-weight:700;cursor:pointer}
                    @media(max-width:600px){
                        #modalMorososKPI{padding:5px!important}
                        #modalMorososKPI .panel{height:94vh;border-radius:9px}
                        #modalMorososKPI .cabecera{padding:10px}
                        #modalMorososKPI .titulo{font-size:14px}
                        #modalMorososKPI .subtitulo{font-size:10px}
                        #modalMorososKPI .metas{gap:10px;margin-top:8px}
                        #modalMorososKPI .meta{font-size:9px}
                        #modalMorososKPI .meta b{font-size:12px}
                        #modalMorososKPI .busqueda{padding:7px}
                        #modalMorososKPI input{padding:9px;font-size:12px}
                        #modalMorososKPI table{font-size:10px;min-width:540px}
                        #modalMorososKPI th,#modalMorososKPI td{padding:7px 6px}
                        #modalMorososKPI .pie{padding:8px}
                        #modalMorososKPI .pie-info{font-size:10px}
                    }
                </style>
                <section class="panel">
                    <header class="cabecera">
                        <div class="titulo">📋 DETALLE DE CARTERA MOROSA</div>
                        <div class="subtitulo">${escapar(st.asesor)} · ${titulo}</div>
                        <div class="metas">
                            <div class="meta">OPERACIONES<b>${operaciones.length}</b></div>
                            <div class="meta">SALDO CAPITAL<b>${formatoSoles(totalSaldo)}</b></div>
                            <div class="meta">ACTIVAS<b>${totalActivas}</b></div>
                            <div class="meta">CASTIGADAS<b>${totalCastigadas}</b></div>
                        </div>
                        <div class="origen">Fuente: ${escapar(archivoCarga)} · Cargado: ${escapar(fechaCarga)}</div>
                    </header>
                    <div class="busqueda">
                        <input id="buscarClienteMorosoKPI" type="search" placeholder="Buscar por cliente, crédito o estado..." value="${escapar(busqueda)}">
                    </div>
                    <div class="tabla-wrap">
                        <table>
                            <thead><tr>
                                <th>N.º</th><th>CLIENTE / CRÉDITO</th>
                                <th style="text-align:center">DÍAS</th>
                                <th style="text-align:center">ESTADO</th>
                                <th style="text-align:right">SALDO CAPITAL</th>
                            </tr></thead>
                            <tbody>
                                ${filasHTML || `<tr><td colspan="5" class="vacio">No existen operaciones para este asesor y rango con saldo pendiente en la DATA GENERAL vigente.</td></tr>`}
                            </tbody>
                        </table>
                    </div>
                    <footer class="pie">
                        <div class="pie-info">
                            MOSTRANDO: ${lista.length} DE ${operaciones.length} OPERACIONES
                            <small>Saldo filtrado: ${formatoSoles(lista.reduce((s,op)=>s+op.saldo,0))}</small>
                        </div>
                        <button id="cerrarModalMorososKPI" type="button">CERRAR</button>
                    </footer>
                </section>
            `;

            const input = document.getElementById("buscarClienteMorosoKPI");
            if(input){
                input.oninput = () => {
                    const posicion = input.selectionStart;
                    render(input.value);
                    const nuevo = document.getElementById("buscarClienteMorosoKPI");
                    if(nuevo){
                        nuevo.focus();
                        try{ nuevo.setSelectionRange(posicion,posicion); }catch(e){}
                    }
                };
            }

            const cerrar = document.getElementById("cerrarModalMorososKPI");
            if(cerrar) cerrar.onclick = () => modal.remove();
        }

        render();

        modal.onclick = e => {
            if(e.target === modal) modal.remove();
        };

        console.log("KPI - DETALLE DE MORA (ASIGNACIÓN ESTRICTA)", {
            archivo: localStorage.getItem("nombreFinanciero") || "DATA GENERAL",
            asesorSolicitado: st.asesor,
            asesorNormalizado: asesorBuscado,
            rango: st.rango,
            registrosDataGeneral: data.length,
            operaciones: operaciones.length,
            saldoCapital: totalSaldo,
            activas: totalActivas,
            castigadas: totalCastigadas,
            fuenteAsignacion: "Asesor(a) / Asesor",
            criterioSaldo: "> 0"
        });
    };

    // Si se carga una nueva DATA GENERAL, actualizar el modal abierto.
    if(!window.__modalMorososDGListener){
        window.__modalMorososDGListener = true;
        window.addEventListener("carteraActualizadaKPI", () => {
            const modal = document.getElementById("modalMorososKPI");
            const st = window.kpiMorososModalState;
            if(modal && st && st.asesor && st.rango){
                window.mostrarMorososKPI(st.asesor, st.rango);
            }
        });
    }

})();


// ======================================================
// KPI DE COBRANZA - REDUCCIÓN DE MORA 31+
// SOLO SALDO CAPITAL DE SLOPEZ
// FUENTE: METAS.COBRANZAS + DATA GENERAL
// Reemplaza desde function generarKpiCobranza(){
// hasta inmediatamente antes de:
// // NUEVO KPI INDEPENDIENTE
// ======================================================

function generarKpiCobranza(){

    const USUARIO_COBRANZA = "EBENITES";

    // ==========================================
    // LEER META Y BASE INICIAL DESDE EXCEL
    // ==========================================

    let metasCobranza = [];

    try{
        metasCobranza = JSON.parse(
            localStorage.getItem("metasCobranza") || "[]"
        );
    }catch(error){
        console.error("ERROR LEYENDO METAS.COBRANZAS:", error);
        metasCobranza = [];
    }

    const normalizarTexto = valor =>
        String(valor ?? "")
            .normalize("NFD")
            .replace(/[\u0300-\u036f]/g, "")
            .toLowerCase()
            .replace(/[^a-z0-9]/g, "");

    const metaUsuario = metasCobranza.find(m =>
        normalizarTexto(m["Usuario"]) ===
        normalizarTexto(USUARIO_COBRANZA)
    );

    const convertirNumero = valor => {
        if(typeof valor === "number"){
            return Number.isFinite(valor) ? valor : 0;
        }

        let texto = String(valor ?? "")
            .trim()
            .replace(/S\/?/gi, "")
            .replace(/\s/g, "");

        if(texto.includes(",") && texto.includes(".")){
            texto = texto.replace(/,/g, "");
        }else if(texto.includes(",")){
            texto = texto.replace(/\./g, "").replace(/,/g, ".");
        }

        const numero = Number(texto.replace(/[^0-9.-]/g, ""));
        return Number.isFinite(numero) ? numero : 0;
    };

    const META_REDUCCION_SALDO = convertirNumero(
        metaUsuario?.["Meta Reduccion Saldo"]
    );

    const SALDO_INICIAL = convertirNumero(
        metaUsuario?.["Saldo Inicial"]
    );

    // Solo se exige meta de reducción de saldo
    // y saldo inicial. No se usan metas de operaciones
    // ni cantidades de clientes.

    if(!metaUsuario || META_REDUCCION_SALDO <= 0 || SALDO_INICIAL <= 0){
        return `
        <div id="kpiCobranzaCompacto" style="
            margin-top:8px;
            padding:12px;
            border:1px solid #F59E0B;
            border-radius:10px;
            background:#FFFBEB;
            color:#92400E;
            font-size:12px;
        ">
            <b>⚠️ KPI DE COBRANZA: FALTAN DATOS EN METAS.COBRANZAS</b>
            <div style="margin-top:5px;">
                Verifique que el registro de EBENITES tenga las columnas
                <b>Meta Reduccion Saldo</b> y <b>Saldo Inicial</b>,
                con valores mayores a cero.
            </div>
        </div>`;
    }

    // ==========================================
    // LEER DATA GENERAL
    // ==========================================

    let data = [];

    try{
        data = JSON.parse(
            localStorage.getItem("financiero") || "[]"
        );
    }catch(error){
        console.error("ERROR LEYENDO DATA GENERAL:", error);
        data = [];
    }

    if(!Array.isArray(data) || data.length === 0){
        return `
        <div id="kpiCobranzaCompacto" style="
            margin-top:8px;
            padding:12px;
            border:1px solid #FED7AA;
            border-radius:10px;
            background:#FFF7ED;
            color:#9A3412;
            font-size:12px;
        ">
            <b>📉 KPI DE COBRANZA - EBENITES</b>
            <div style="margin-top:5px;">
                Cargue DATA GENERAL para actualizar la cartera de mora 31+.
            </div>
        </div>`;
    }

    // ==========================================
    // BUSCAR CAMPOS AUNQUE VARÍE EL ENCABEZADO
    // ==========================================

    const obtenerCampo = (fila, nombres) => {
        const claves = Object.keys(fila || {});

        for(const nombre of nombres){
            const buscado = normalizarTexto(nombre);
            const clave = claves.find(k =>
                normalizarTexto(k) === buscado
            );

            if(clave !== undefined){
                return fila[clave];
            }
        }

        return "";
    };

    // ==========================================
    // CALCULAR SALDO ACTUAL DE EBENITES
    // SOLO MORA DE 31 DÍAS A MÁS
    // ==========================================

    let saldoActual = 0;

    data.forEach(fila => {

        const usuario = normalizarTexto(
            obtenerCampo(fila, ["Asesor(a)", "Asesor"])
        );

        const atraso = convertirNumero(
            obtenerCampo(fila, [
                "Dias de retraso",
                "Días de retraso",
                "Dias atraso",
                "Días atraso",
                "Dias de mora",
                "Días de mora",
                "Atraso"
            ])
        );

        const saldo = convertirNumero(
            obtenerCampo(fila, [
                "Saldo Capital",
                "MN Deuda Directa Vigente",
                "Deuda Directa Vigente",
                "Saldo Capital Vigente"
            ])
        );

        if(
            usuario !== normalizarTexto(USUARIO_COBRANZA) ||
            atraso < 31 ||
            saldo <= 0
        ){
            return;
        }

        saldoActual += saldo;
    });

    // ==========================================
    // REDUCCIÓN REAL CONTRA BASE DE EXCEL
    // ==========================================

    const reduccionSaldo = SALDO_INICIAL - saldoActual;

    const cumplimientoSaldo = META_REDUCCION_SALDO > 0
        ? Math.max(0, (reduccionSaldo / META_REDUCCION_SALDO) * 100)
        : 0;

    const progresoSaldo = Math.min(100, cumplimientoSaldo);

    const moneda = valor =>
        "S/ " + Number(valor || 0).toLocaleString("es-PE", {
            minimumFractionDigits: 2,
            maximumFractionDigits: 2
        });

    const colorSaldo =
        cumplimientoSaldo >= 100
            ? "#16A34A"
            : cumplimientoSaldo >= 80
                ? "#D97706"
                : "#DC2626";

    const estadoSaldo =
        cumplimientoSaldo >= 100
            ? "META CUMPLIDA"
            : cumplimientoSaldo >= 80
                ? "CERCA DE LA META"
                : "EN PROCESO";

    // ==========================================
    // KPI VISUAL - COMPACTO Y RESPONSIVE
    // ==========================================

    return `
    <style>
        #kpiCobranzaCompacto{
            width:100%;
            margin-top:8px;
            padding:9px;
            border:1px solid #DCE5ED;
            border-radius:10px;
            background:#FFFFFF;
            box-sizing:border-box;
            font-family:Arial,sans-serif;
        }

        #kpiCobranzaCompacto *{box-sizing:border-box;}

        #kpiCobranzaCompacto .cob-header{
            display:flex;
            justify-content:space-between;
            align-items:center;
            flex-wrap:wrap;
            gap:5px;
            margin-bottom:8px;
        }

        #kpiCobranzaCompacto .cob-titulo{
            margin:0;
            color:#123F63;
            font-size:13px;
            font-weight:800;
        }

        #kpiCobranzaCompacto .cob-subtitulo{
            margin-top:3px;
            color:#64748B;
            font-size:9px;
        }

        #kpiCobranzaCompacto .cob-badge{
            padding:3px 7px;
            border-radius:20px;
            background:#FEE2E2;
            color:#991B1B;
            font-size:8px;
            font-weight:800;
            white-space:nowrap;
        }

        #kpiCobranzaCompacto .cob-grid{
            display:grid;
            grid-template-columns:repeat(3,minmax(0,1fr));
            gap:6px;
        }

        #kpiCobranzaCompacto .cob-card{
            min-width:0;
            padding:8px 6px;
            border-radius:8px;
            border:1px solid #E2E8F0;
            overflow:hidden;
        }

        #kpiCobranzaCompacto .cob-label{
            color:#64748B;
            font-size:9px;
            line-height:1.2;
        }

        #kpiCobranzaCompacto .cob-value{
            display:block;
            margin-top:4px;
            font-size:14px;
            line-height:1.2;
            font-weight:800;
            white-space:nowrap;
            overflow:hidden;
            text-overflow:ellipsis;
        }

        #kpiCobranzaCompacto .cob-progreso{margin-top:9px;}

        #kpiCobranzaCompacto .cob-progreso-titulo{
            display:flex;
            justify-content:space-between;
            gap:6px;
            margin-bottom:4px;
            font-size:9px;
            font-weight:700;
        }

        #kpiCobranzaCompacto .cob-barra{
            height:7px;
            overflow:hidden;
            border-radius:20px;
            background:#E5E7EB;
        }

        #kpiCobranzaCompacto .cob-barra-interna{
            height:100%;
            border-radius:20px;
            background:${colorSaldo};
        }

        #kpiCobranzaCompacto .cob-base{
            margin-top:8px;
            padding:7px;
            border-radius:7px;
            background:#F8FAFC;
            color:#64748B;
            font-size:9px;
            line-height:1.35;
        }

        @media(max-width:600px){
            #kpiCobranzaCompacto{
                margin:4px 0;
                padding:5px;
                border-radius:8px;
            }

            #kpiCobranzaCompacto .cob-header{margin-bottom:6px;}
            #kpiCobranzaCompacto .cob-titulo{font-size:12px;}
            #kpiCobranzaCompacto .cob-subtitulo,
            #kpiCobranzaCompacto .cob-base{font-size:8px;}

            #kpiCobranzaCompacto .cob-grid{
                grid-template-columns:repeat(2,minmax(0,1fr));
                gap:4px;
            }

            #kpiCobranzaCompacto .cob-card{padding:5px 4px;border-radius:6px;min-height:54px;}
            #kpiCobranzaCompacto .cob-label{font-size:8px;}
            #kpiCobranzaCompacto .cob-value{font-size:11px;line-height:1.15;}
            #kpiCobranzaCompacto .cob-progreso-titulo{font-size:8px;}
        }
    </style>

    <div id="kpiCobranzaCompacto">

        <div class="cob-header">
            <div>
                <h2 class="cob-titulo">📉 KPI DE COBRANZA</h2>
                <div class="cob-subtitulo">
                    Usuario: <b>EBENITES</b> · Cartera de 31 días a más
                </div>
            </div>
            <div class="cob-badge">🔴 COBRANZA PESADA</div>
        </div>

        <div class="cob-grid">

            <div class="cob-card" style="background:#EFF6FF;border-color:#DBEAFE;">
                <div class="cob-label">🎯 META DE REDUCCIÓN</div>
                <strong class="cob-value" style="color:#1D4ED8;">
                    ${moneda(META_REDUCCION_SALDO)}
                </strong>
            </div>

            <div class="cob-card" style="background:#F0FDF4;border-color:#DCFCE7;">
                <div class="cob-label">📉 REDUCCIÓN LOGRADA</div>
                <strong class="cob-value" style="color:${colorSaldo};">
                    ${moneda(reduccionSaldo)}
                </strong>
            </div>

            <div class="cob-card" style="background:#FFF7ED;border-color:#FED7AA;">
                <div class="cob-label">🔴 SALDO ACTUAL 31+</div>
                <strong class="cob-value" style="color:#C2410C;">
                    ${moneda(saldoActual)}
                </strong>
            </div>

        </div>

        <div class="cob-progreso">
            <div class="cob-progreso-titulo">
                <span>📊 CUMPLIMIENTO DE META</span>
                <span style="color:${colorSaldo};">
                    ${cumplimientoSaldo.toFixed(1)}% · ${estadoSaldo}
                </span>
            </div>

            <div class="cob-barra">
                <div class="cob-barra-interna" style="width:${progresoSaldo}%;"></div>
            </div>
        </div>

        <div class="cob-base">
            <b>Base inicial:</b> ${moneda(SALDO_INICIAL)}
            &nbsp;·&nbsp;
            <b>Fuente:</b> DATA GENERAL
            &nbsp;·&nbsp;
            <b>Filtro:</b> EBENITES / 31 días a más
        </div>

    </div>`;
}

// ======================================================
// NUEVO KPI INDEPENDIENTE
// REDUCCIÓN DE MORA 31+
// SOLO CARTERA SLOPEZ
// ======================================================

function generarKpiReduccionMora31(){

    const USUARIO = "EBENITES";
const BONO_SEMANAL = 250;
const BONO_MENSUAL = 1500;

    // ==========================================
    // LEER DATA GENERAL
    // ==========================================

    const data = JSON.parse(
        localStorage.getItem("financiero") || "[]"
    );

    // ==========================================
    // NORMALIZAR
    // ==========================================

    const normalizar = valor => {

        return String(valor || "")
            .normalize("NFD")
            .replace(/[\u0300-\u036f]/g, "")
            .trim()
            .toUpperCase();

    };

    const numero = valor => {

        if(valor == null || valor === ""){
            return 0;
        }

        return Number(
            String(valor)
                .replace(/,/g, "")
                .replace(/S\/?/gi, "")
                .trim()
        ) || 0;

    };


    
    // ==========================================
    // METAS Y SALDO INICIAL DESDE EXCEL
    // ==========================================

    const metasCobranza = JSON.parse(
        localStorage.getItem("metasCobranza") || "[]"
    );

    const metaUsuario = metasCobranza.find(m =>
        normalizar(m["Usuario"]) === USUARIO
    );

    const META_MENSUAL = numero(
        metaUsuario?.["Meta Reduccion Saldo"]
    );

    const SALDO_INICIAL_EXCEL = numero(
        metaUsuario?.["Saldo Inicial"]
    );

    const META_SEMANAL = META_MENSUAL / 4;

    if(
        !metaUsuario ||
        META_MENSUAL <= 0 ||
        SALDO_INICIAL_EXCEL <= 0
    ){
        return `
            <div style="
                padding:12px;
                background:#FFFBEB;
                color:#92400E;
                border-radius:8px;
            ">
                No se encontraron la meta mensual y el saldo
                inicial de EBENITES en el Excel de Metas.
                Carga nuevamente el archivo.
            </div>
        `;
    }

    // ==========================================
    // FILTRAR EXCLUSIVAMENTE EBENITES
    // MORA DE 31 DÍAS A MÁS
    // ==========================================

    const cartera = data.filter(c => {

        const usuario = normalizar(
            c["Asesor(a)"]
        );

        const atraso = numero(
            c["Dias de retraso"]
        );

        return usuario === USUARIO
            && atraso >= 31;

    });

    // ==========================================
    // CALCULAR SALDO ACTUAL
    // ==========================================

    let saldoActual = 0;

    cartera.forEach(c => {

        saldoActual += numero(
            c["Saldo Capital"]
        );

    });

    // ==========================================
    // HISTORIAL INDEPENDIENTE
    // ==========================================

    const STORAGE =
        "historialKpiReduccionMora31";

    let historial = JSON.parse(
        localStorage.getItem(STORAGE) || "[]"
    );

    if(!Array.isArray(historial)){
        historial = [];
    }

    // ==========================================
    // FECHA ACTUAL
    // ==========================================

    const ahora = new Date();

    const fecha = [
        ahora.getFullYear(),
        String(ahora.getMonth() + 1).padStart(2,"0"),
        String(ahora.getDate()).padStart(2,"0")
    ].join("-");

    // ==========================================
    // GUARDAR / ACTUALIZAR SALDO DEL DÍA
    // ==========================================

    const registroHoy = historial.find(r =>
        r.usuario === USUARIO
        && r.fecha === fecha
    );

    if(registroHoy){

        registroHoy.saldo = saldoActual;

    }else{

        historial.push({

            usuario: USUARIO,
            fecha: fecha,
            saldo: saldoActual

        });

    }

    localStorage.setItem(
        STORAGE,
        JSON.stringify(historial)
    );

    // ==========================================
    // HISTORIAL DEL MES ACTUAL
    // ==========================================

    
    // ==========================================
    // REDUCCIÓN MENSUAL CON BASE DEL EXCEL
    // ==========================================

    const mesActual = fecha.substring(0,7);

    const saldoInicialMes = SALDO_INICIAL_EXCEL;

    const reduccionMensual =
        saldoInicialMes - saldoActual;

    const cumplimientoMensual =
        META_MENSUAL > 0
        ? Math.max(
            0,
            reduccionMensual / META_MENSUAL * 100
        )
        : 0;


    // ==========================================
    // INICIO DE SEMANA: LUNES
    // ==========================================

    const lunes = new Date(ahora);

    const diaSemana = lunes.getDay();

    const diferencia =
        diaSemana === 0
        ? 6
        : diaSemana - 1;

    lunes.setDate(
        lunes.getDate() - diferencia
    );

    const fechaLunes = [
        lunes.getFullYear(),
        String(lunes.getMonth() + 1).padStart(2,"0"),
        String(lunes.getDate()).padStart(2,"0")
    ].join("-");

    // ==========================================
    // HISTORIAL DE LA SEMANA
    // ==========================================

   
    // ==========================================
    // APERTURA SEMANAL
    // PRIMERA SEMANA: BASE DEL EXCEL
    // SIGUIENTES: ÚLTIMO SALDO ANTERIOR AL LUNES
    // ==========================================

    const registrosAnterioresSemana = historial
        .filter(r =>
            r.usuario === USUARIO
            && r.fecha < fechaLunes
            && r.fecha.substring(0,7) === mesActual
        )
        .sort((a,b) =>
            b.fecha.localeCompare(a.fecha)
        );

    const saldoInicialSemana =
        registrosAnterioresSemana.length
        ? numero(registrosAnterioresSemana[0].saldo)
        : SALDO_INICIAL_EXCEL;

    const reduccionSemanal =
        saldoInicialSemana - saldoActual;

    const cumplimientoSemanal =
        META_SEMANAL > 0
        ? Math.max(
            0,
            reduccionSemanal / META_SEMANAL * 100
        )
        : 0;


    // ==========================================
    // BONIFICACIONES
    // ==========================================

   const bonoSemana =
    reduccionSemanal >= META_SEMANAL
    ? BONO_SEMANAL
    : 0;
    
    const bonoMes =
        reduccionMensual >= META_MENSUAL
        ? BONO_MENSUAL
        : 0;

    // ==========================================
    // FORMATO MONETARIO
    // ==========================================

    const moneda = valor => {

        return "S/ " + Number(valor || 0)
            .toLocaleString("es-PE",{
                minimumFractionDigits:2,
                maximumFractionDigits:2
            });

    };

    const colorMensual =
        cumplimientoMensual >= 100
        ? "#16A34A"
        : "#DC2626";

    const colorSemanal =
        cumplimientoSemanal >= 100
        ? "#16A34A"
        : "#DC2626";

   // ==========================================
// DISEÑO COMPACTO RESPONSIVE
// CUADRO DIARIO DE REDUCCIÓN DE MORA
// ==========================================

const dias = [
    "LUNES",
    "MARTES",
    "MIÉRCOLES",
    "JUEVES",
    "VIERNES",
    "SÁBADO"
];

const diasCortos = [
    "L",
    "M",
    "MI",
    "J",
    "V",
    "S"
];

const registrosPorFecha = {};

historial.forEach(r => {

    if(r.usuario === USUARIO){

        registrosPorFecha[r.fecha] = r.saldo;

    }

});

// ==========================================
// GENERAR FECHAS DE LA SEMANA
// ==========================================

const fechasSemana = [];

for(let i = 0; i < 6; i++){

    const fechaDia = new Date(lunes);

    fechaDia.setDate(
        lunes.getDate() + i
    );

    fechasSemana.push([
        fechaDia.getFullYear(),
        String(fechaDia.getMonth() + 1).padStart(2,"0"),
        String(fechaDia.getDate()).padStart(2,"0")
    ].join("-"));

}

// ==========================================
// SALDO BASE DE LA SEMANA
// ==========================================
let saldoBaseSemana = SALDO_INICIAL_EXCEL;

// ==========================================
// CALCULAR REDUCCIÓN POR DÍA
// ==========================================

const reduccionesDiarias = [];

for(let i = 0; i < 6; i++){

    const fechaDia = fechasSemana[i];

    const saldoDia =
        registrosPorFecha[fechaDia];

    if(saldoDia === undefined){

        reduccionesDiarias.push(null);

        continue;

    }

    let saldoAnterior = null;

  
    if(i === 0){

        // LUNES: comparar contra la apertura semanal
        saldoAnterior = saldoInicialSemana;

    }else{

        // MARTES A SÁBADO: comparar contra el día anterior
        saldoAnterior = registrosPorFecha[fechasSemana[i - 1]];

    }


    if(saldoAnterior === undefined || saldoAnterior === null){

        reduccionesDiarias.push(null);

    }else{

        reduccionesDiarias.push(
            saldoAnterior - saldoDia
        );

    }

}

// ==========================================
// FORMATO COMPACTO
// ==========================================

const formatoCompacto = valor => {

    if(valor === null || valor === undefined){

        return "—";

    }

    return Number(valor).toLocaleString("es-PE",{
        minimumFractionDigits:0,
        maximumFractionDigits:0
    });

};

// ==========================================
// GENERAR COLUMNAS DIARIAS
// ==========================================

let columnasDias = "";

for(let i = 0; i < 6; i++){

    const valor = reduccionesDiarias[i];

    const color =
        valor === null
        ? "#64748B"
        : valor >= 0
        ? "#15803D"
        : "#DC2626";

    columnasDias += `

        <td style="
            text-align:center;
            color:${color};
            font-weight:700;
        ">
            ${valor === null
                ? "—"
                : formatoCompacto(valor)
            }
        </td>

    `;

}

// ==========================================
// TABLA KPI
// ==========================================

return `

<div id="kpiReduccionMora31"
style="
    width:100%;
    margin-top:8px;
    background:#FFFFFF;
    border:1px solid #D8E3EF;
    border-radius:8px;
    overflow:hidden;
    box-sizing:border-box;
">

    <div style="
        padding:8px 10px;
        display:flex;
        justify-content:space-between;
        align-items:center;
        flex-wrap:wrap;
        gap:5px;
    ">

        <div style="
            font-size:13px;
            font-weight:800;
            color:#173F67;
        ">
            📉 REDUCCIÓN DE MORA 31+
        </div>

        <div style="
            font-size:9px;
            color:#64748B;
        ">
            EBENITES · CARTERA ASIGNADA
        </div>

    </div>

    <div style="
        width:100%;
        overflow-x:auto;
        -webkit-overflow-scrolling:touch;
    ">

        <table style="
            width:100%;
            min-width:620px;
            border-collapse:collapse;
            font-size:10px;
        ">

            <thead>

                <tr style="
                    background:#28577D;
                    color:#FFFFFF;
                ">

                    <th style="padding:6px 4px;">
                        ASESOR
                    </th>

                    <th style="padding:6px 4px;">
                        SALDO INICIAL
                    </th>

                    ${dias.map((d,i) => `
                        <th style="
                            padding:5px 3px;
                            min-width:45px;
                        ">
                            <span class="kpi-mora-dia-largo">
                                ${d}
                            </span>

                            <span class="kpi-mora-dia-corto">
                                ${diasCortos[i]}
                            </span>
                        </th>
                    `).join("")}

                    <th style="
                        padding:6px 4px;
                        background:#1D466A;
                    ">
                        TOTAL
                    </th>

                </tr>

            </thead>

            <tbody>

                <tr style="
                    background:#FFFFFF;
                    color:#173F67;
                ">

                    <td style="
                        padding:7px 4px;
                        text-align:center;
                        font-weight:800;
                        border:1px solid #D6E1EC;
                    ">
                        EBENITES
                    </td>

                    <td style="
                        padding:7px 4px;
                        text-align:center;
                        font-weight:700;
                        border:1px solid #D6E1EC;
                    ">
                        ${formatoCompacto(saldoBaseSemana)}
                    </td>

                    ${columnasDias}

                    <td style="
                        padding:7px 4px;
                        text-align:center;
                        font-weight:800;
                        background:#E8F0FA;
                        border:1px solid #D6E1EC;
                        color:${reduccionSemanal >= 0
                            ? "#15803D"
                            : "#DC2626"};
                    ">
                        ${formatoCompacto(reduccionSemanal)}
                    </td>

                </tr>

            </tbody>

        </table>

    </div>

    <div style="
        display:grid;
        grid-template-columns:repeat(4,minmax(0,1fr));
        gap:3px;
        padding:6px;
        background:#F3F6FA;
        border-top:1px solid #D6E1EC;
    ">

        <div style="
            text-align:center;
            padding:4px 2px;
        ">

            <div style="
                font-size:8px;
                color:#64748B;
            ">
                META
            </div>

            <strong style="
                font-size:10px;
                color:#1D4ED8;
            ">
                ${formatoCompacto(META_SEMANAL)}
            </strong>

        </div>

        <div style="
            text-align:center;
            padding:4px 2px;
        ">

            <div style="
                font-size:8px;
                color:#64748B;
            ">
                REDUCCIÓN
            </div>

            <strong style="
                font-size:10px;
                color:${colorSemanal};
            ">
                ${formatoCompacto(reduccionSemanal)}
            </strong>

        </div>

        <div style="
            text-align:center;
            padding:4px 2px;
        ">

            <div style="
                font-size:8px;
                color:#64748B;
            ">
                CUMPLIMIENTO
            </div>

            <strong style="
                font-size:10px;
                color:${colorSemanal};
            ">
                ${cumplimientoSemanal.toFixed(0)}%
            </strong>

        </div>

        <div style="
            text-align:center;
            padding:4px 2px;
        ">

            <div style="
                font-size:8px;
                color:#64748B;
            ">
                BONO
            </div>

            <strong style="
                font-size:10px;
                color:${bonoSemana > 0
                    ? "#15803D"
                    : "#64748B"};
            ">
                S/${formatoCompacto(bonoSemana)}
            </strong>

        </div>

    </div>

</div>

<style>

#kpiReduccionMora31 .kpi-mora-dia-corto{
    display:none;
}

@media(max-width:600px){

    #kpiReduccionMora31{
        font-size:9px !important;
    }

    #kpiReduccionMora31 .kpi-mora-dia-largo{
        display:none;
    }

    #kpiReduccionMora31 .kpi-mora-dia-corto{
        display:inline;
    }

    #kpiReduccionMora31 table{
        min-width:520px !important;
        font-size:9px !important;
    }

    #kpiReduccionMora31 th,
    #kpiReduccionMora31 td{
        padding:4px 2px !important;
    }

    #kpiReduccionMora31 > div:first-child{
        padding:6px 8px !important;
    }

}

</style>

`;

}

// ======================================================
// HISTÓRICO MENSUAL KPI CREDICOMPANY
// ======================================================

function cerrarKPIHistorico(){

    const resumen = document.getElementById("kpiResumen");

    if(!resumen){
        alert("No se encontró el cuadro KPI.");
        return;
    }

  const fecha = new Date();

const periodo = localStorage.getItem("periodoProduccionKPI");

if(!periodo || !/^\d{4}-\d{2}$/.test(periodo)){

    alert("No se encontró un periodo válido de producción. Vuelve a cargar el Excel.");

    return;

}

const [anio, mes] = periodo.split("-");

    const confirmar = confirm(
        `¿Deseas guardar el cierre KPI del periodo ${periodo}?`
    );

    if(!confirmar) return;

    const tabla = resumen.querySelector(".kpi-asesor-card");

    if(!tabla){
        alert("No se encontró la tabla KPI por asesor.");
        return;
    }

    const datos = {
        periodo: periodo,
        fechaCierre: fecha.toISOString(),
        html: tabla.outerHTML
    };

    db.ref("kpiHistoricoMensual/" + periodo)
    .once("value")
    .then(snapshot=>{

       if(snapshot.exists()){

    alert(
        "ATENCIÓN: El periodo " + periodo +
        " ya tiene un cierre registrado.\n\n" +
        "No se permitirá modificar el histórico existente."
    );

    return;

}

        return db.ref("kpiHistoricoMensual/" + periodo)
        .set(datos);

    })
    .then(resultado=>{

        if(resultado === undefined) return;

        alert("Cierre KPI guardado correctamente.");

        cargarSelectorHistoricoKPI();

    })
    .catch(error=>{

        console.error("ERROR HISTÓRICO KPI:",error);

        alert("No se pudo guardar el histórico. Revisa Firebase.");

    });

}


// ======================================================
// CARGAR MESES DISPONIBLES
// ======================================================

function cargarSelectorHistoricoKPI(){

    const selector =
        document.getElementById("selectorHistoricoKPI");

    if(!selector) return;

    db.ref("kpiHistoricoMensual")
    .once("value")
    .then(snapshot=>{

        const historicos = snapshot.val() || {};

        selector.innerHTML =
        '<option value="">Consultar histórico mensual</option>';

        Object.keys(historicos)
        .sort()
        .reverse()
        .forEach(periodo=>{

            const opcion = document.createElement("option");

            opcion.value = periodo;
            opcion.textContent = periodo;

            selector.appendChild(opcion);

        });

    })
    .catch(error=>{

        console.error("ERROR CARGANDO HISTÓRICO:",error);

    });

}


// ======================================================
// CONSULTAR UN MES GUARDADO
// ======================================================

function consultarKPIHistorico(periodo){

    if(!periodo) return;

    db.ref("kpiHistoricoMensual/" + periodo)
    .once("value")
    .then(snapshot=>{

        const datos = snapshot.val();

        if(!datos || !datos.html){

            alert("No se encontró información de ese periodo.");
            return;

        }

        const resumen = document.getElementById("kpiResumen");

        if(!resumen) return;

        resumen.innerHTML = datos.html;

    })
    .catch(error=>{

        console.error("ERROR CONSULTANDO HISTÓRICO:",error);

        alert("No se pudo consultar el histórico.");

    });

}


// ======================================================
// VOLVER AL KPI ACTUAL
// ======================================================

function volverKPIActual(){

    const selector =
        document.getElementById("selectorHistoricoKPI");

    if(selector){
        selector.value = "";
    }

    cargarGerencialFirebase();

}

// ======================================================
// FIREBASE KPI GERENCIAL
// ======================================================
function guardarGerencialFirebase(
    resumen,
    rankingKPIHTML
){

    db.ref("kpiGerencial").set({

        resumen,
        rankingKPIHTML,

        nombreMeta:
        localStorage.getItem("nombreMetaKPI") || "",

        fechaMeta:
        localStorage.getItem("fechaMetaKPI") || "",

        nombreProduccion:
        localStorage.getItem("nombreProduccionKPI") || "",

        fechaProduccion:
        localStorage.getItem("fechaProduccionKPI") || "",

        fechaActualizacion:
        new Date().toLocaleString()

    })

    .then(()=>{

        console.log(
            "✅ KPI GERENCIAL FIREBASE"
        );

    })

    .catch(error=>{

        console.error(
            "❌ ERROR KPI GERENCIAL",
            error
        );

    });

}

function cargarGerencialFirebase(){

    db.ref("kpiGerencial")
    .once("value")
    .then(snapshot=>{

        const datos = snapshot.val();
console.log("================================");
console.log("GERENCIAL FIREBASE");
console.log(datos);
console.log("================================");
        if(!datos) return;

     if(datos.fechaProduccion){

}
       console.log("RESUMEN GERENCIAL:", datos.resumen);

const divResumen = document.getElementById("kpiResumen");

console.log("DIV KPI:", divResumen);

if(divResumen){

    divResumen.innerHTML = datos.resumen || "";

}

        if(
            datos.rankingKPIHTML &&
            document.getElementById("rankingKPI")
        ){

            document.getElementById(
                "rankingKPI"
            ).innerHTML =
            datos.rankingKPIHTML;

        }
        
cargarSelectorHistoricoKPI();
        console.log(
            "✅ KPI GERENCIAL DESDE FIREBASE"
        );

    })

    .catch(error=>{

        console.error(
            "❌ ERROR CARGANDO KPI GERENCIAL",
            error
        );

    });

}
// ======================================================
// FIREBASE KPI FINANCIERO
// ======================================================

function cargarFinancieroFirebase(){

    db.ref("kpiFinanciero")
    .once("value")
    .then(snapshot=>{

        const datos = snapshot.val();
        const divFinanciero = document.getElementById("resumenFinanciero");

        if(datos){

            // Restaurar datos del Excel
            if(datos.datos){

                localStorage.setItem(
                    "financiero",
                    JSON.stringify(datos.datos)
                );

                mostrarResumenFinanciero();

            }
            // Si no existen datos, mostrar el HTML guardado
            else if(divFinanciero){

                divFinanciero.innerHTML = datos.html || "";

            }

            console.log("✅ KPI FINANCIERO DESDE FIREBASE");

        }
        else{

            let financieroGuardado =
            localStorage.getItem("financiero");

            if(financieroGuardado){

                mostrarResumenFinanciero();

            }

        }

    })
    .catch(error=>{

        console.error(
            "❌ ERROR CARGANDO KPI FINANCIERO",
            error
        );

    });

}
// ======================================================
// FUNCIONES GENERALES
// ======================================================
function toggleKPI(asesor){

    let detalle =
    document.getElementById(
        "detalle_" + asesor
    );

    if(!detalle) return;

    if(detalle.style.display==="none"){

        detalle.style.display="block";

    }else{

        detalle.style.display="none";
}

 }
function mostrarPanel(panel){

let resumen =
document.getElementById("panelResumen");

let asesores =
document.getElementById("panelAsesores");

let rentabilidad =
document.getElementById("panelRentabilidad");

let clientes =
document.getElementById("panelClientes");

if(resumen)
resumen.style.display="none";

if(asesores)
asesores.style.display="none";

if(rentabilidad)
rentabilidad.style.display="none";

if(clientes)
clientes.style.display="none";

if(panel==="resumen")
resumen.style.display="block";

if(panel==="asesores")
asesores.style.display="block";

if(panel==="rentabilidad")
rentabilidad.style.display="block";

if(panel==="clientes")
clientes.style.display="block";

}
// ======================================================
// ARCHIVOS ACTIVOS
// ======================================================

function mostrarArchivosActivos(){

    let div =
    document.getElementById("metaActivaKPI");

    let nombre =
    localStorage.getItem("nombreMetaKPI");

    let fecha =
    localStorage.getItem("fechaMetaKPI");

    if(div && nombre){

        div.innerHTML =
        `📅 Meta vigente: ${nombre}<br>
        🕒 Cargada: ${fecha}`;

    }

    let nombreProd =
    localStorage.getItem("nombreProduccionKPI");

    let fechaProd =
    localStorage.getItem("fechaProduccionKPI");

    if(div && nombreProd){

        div.innerHTML +=
        `<br><br>
        📂 Producción vigente: ${nombreProd}<br>
        🕒 Cargada: ${fechaProd}`;

    }

    let nombreFinanciero =
    localStorage.getItem("nombreFinanciero");

    let archivo =
    document.getElementById(
        "archivoFinancieroActivo"
    );

    if(archivo){

        archivo.innerHTML =
        "📂 Archivo vigente: " +
        (nombreFinanciero || "Sin archivo");

    }

}
// ======================================================
// INICIALIZACIÓN
// ======================================================
window.addEventListener("load", iniciarKPI);

function iniciarKPI(){

    mostrarArchivosActivos();

    // KPI GERENCIAL
    cargarGerencialFirebase();

    // KPI FINANCIERO
    // Se carga únicamente cuando exista información válida
    try{
        cargarFinancieroFirebase();
    }catch(error){
        console.error(
            "❌ ERROR INICIANDO KPI FINANCIERO:",
            error
        );
    }

}
// ======================================================
// KPI FINANCIERO
// CARGAR DATA GENERAL
// ======================================================

function cargarExcelFinanciero(){

    const input =
        document.getElementById("excelFinanciero");

    if(!input || !input.files.length){

        alert("Seleccione el archivo financiero.");

        return;
    }

    const archivo = input.files[0];

    const lector = new FileReader();

    lector.onload = function(e){

        try{

            const data =
                new Uint8Array(
                    e.target.result
                );

            const wb =
                XLSX.read(
                    data,
                    {
                        type:"array"
                    }
                );

            const hoja =
                wb.Sheets[
                    wb.SheetNames[0]
                ];

            /*
            ==================================================
            LEER TODO EL EXCEL COMO MATRIZ
            ==================================================
            */

            const filas =
                XLSX.utils.sheet_to_json(
                    hoja,
                    {
                        header:1,
                        defval:""
                    }
                );

            console.log(
                "📊 FILAS LEÍDAS:",
                filas.length
            );

            /*
            ==================================================
            BUSCAR AUTOMÁTICAMENTE LA FILA DE ENCABEZADOS
            ==================================================
            */

            let filaEncabezado = -1;

            for(
                let i = 0;
                i < filas.length;
                i++
            ){

                const fila =
                    filas[i];

                const existeFecha =
                    fila.some(
                        celda =>
                        String(celda)
                        .trim()
                        .toLowerCase()
                        ===
                        "fecha desembolso"
                    );

                if(existeFecha){

                    filaEncabezado = i;

                    break;
                }

            }

            console.log(
                "📌 FILA ENCABEZADOS:",
                filaEncabezado + 1
            );

            /*
            ==================================================
            SI NO ENCUENTRA FECHA DE DESEMBOLSO
            ==================================================
            */

            if(filaEncabezado === -1){

                console.error(
                    "❌ No se encontró 'Fecha Desembolso'."
                );

                console.log(
                    "Primeras filas del Excel:",
                    filas.slice(0,10)
                );

                alert(
                    "❌ No se encontró la columna 'Fecha Desembolso' en el Excel."
                );

                return;
            }

            /*
            ==================================================
            CONVERTIR DESDE LA FILA CORRECTA
            ==================================================
            */

            const json =
                XLSX.utils.sheet_to_json(
                    hoja,
                    {
                        range:filaEncabezado,
                        defval:""
                    }
                );

            console.log(
                "📊 REGISTROS FINANCIEROS:",
                json.length
            );

            console.log(
                "📋 ENCABEZADOS ENCONTRADOS:",
                Object.keys(
                    json[0] || {}
                )
            );

            /*
            ==================================================
            VALIDAR ENCABEZADOS NECESARIOS
            ==================================================
            */

            if(!json.length){

                alert(
                    "❌ El Excel no contiene registros."
                );

                return;
            }

            const encabezados =
                Object.keys(
                    json[0]
                );

            const tieneFecha =
                encabezados.some(
                    x =>
                    String(x)
                    .trim()
                    .toLowerCase()
                    ===
                    "fecha desembolso"
                );

            if(!tieneFecha){

                console.error(
                    "❌ ENCABEZADOS:",
                    encabezados
                );

                alert(
                    "❌ No se encontró la columna Fecha Desembolso."
                );

                return;
            }

            /*
            ==================================================
            NORMALIZAR NOMBRE DE COLUMNA
            ==================================================
            */

            json.forEach(fila => {

                const claveFecha =
                    Object.keys(fila)
                    .find(
                        x =>
                        String(x)
                        .trim()
                        .toLowerCase()
                        ===
                        "fecha desembolso"
                    );

                if(
                    claveFecha &&
                    claveFecha !== "Fecha Desembolso"
                ){

                    fila["Fecha Desembolso"] =
                        fila[claveFecha];

                    delete fila[claveFecha];

                }

            });

            /*
            ==================================================
            VALIDAR FECHAS
            ==================================================
            */

            let fechasValidas = 0;

            json.forEach(c => {

                const valor =
                    c["Fecha Desembolso"];

                if(
                    valor !== undefined &&
                    valor !== null &&
                    valor !== ""
                ){

                    if(
                        typeof valor === "number"
                    ){

                        if(!isNaN(valor)){
                            fechasValidas++;
                        }

                    }
                    else{

                        const fecha =
                            new Date(valor);

                        if(
                            !isNaN(
                                fecha.getTime()
                            )
                        ){

                            fechasValidas++;

                        }

                    }

                }

            });

            console.log(
                "📅 FECHAS VÁLIDAS:",
                fechasValidas
            );

            if(!fechasValidas){

                alert(
                    "❌ El Excel tiene la columna Fecha Desembolso, pero no contiene fechas válidas."
                );

                return;
            }

            /*
            ==================================================
            GUARDAR LOCALMENTE
            ==================================================
            */

            localStorage.setItem(
                "financiero",
                JSON.stringify(json)
            );

            localStorage.setItem(
                "nombreFinanciero",
                archivo.name
            );

            localStorage.setItem(
                "fechaFinanciero",
                new Date().toLocaleString()
            );

            /*
            ==================================================
            ACTUALIZAR ARCHIVO ACTIVO
            ==================================================
            */

            const archivoActivo =
                document.getElementById(
                    "archivoFinancieroActivo"
                );

            if(archivoActivo){

                archivoActivo.innerHTML =
                    "📂 Archivo vigente: " +
                    archivo.name;

            }

            /*
            ==================================================
            GENERAR KPI
            ==================================================
            */

            mostrarResumenFinanciero();

            // ==================================================

// ======================================================
// ACTUALIZACIÓN COMPLETA DESPUÉS DE CARGAR DATA GENERAL
// ======================================================

setTimeout(() => {

    // 1. ACTUALIZAR KPI COBRANZA
    const wrapperCobranza =
        document.getElementById("kpiCobranzaWrapper");

    if(wrapperCobranza){

        wrapperCobranza.innerHTML =
            generarKpiCobranza();

    }

    // 2. ACTUALIZAR KPI REDUCCIÓN MORA 31+
    const wrapperMora31 =
        document.getElementById("kpiReduccionMora31Wrapper");

    if(wrapperMora31){

        wrapperMora31.innerHTML =
            generarKpiReduccionMora31();

    }

    // 3. DISPARAR RECÁLCULO DE MORA DEL KPI GERENCIAL
    window.dispatchEvent(
        new Event("carteraActualizadaKPI")
    );

    console.log("======================================");
    console.log("✅ DATA GENERAL ACTUALIZADA");
    console.log("✅ KPI COBRANZA ACTUALIZADO");
    console.log("✅ KPI REDUCCIÓN MORA ACTUALIZADO");
    console.log("✅ MORA POR ASESOR RECALCULADA");
    console.log("======================================");

}, 500);
            /*
            ==================================================
            GUARDAR DATA COMPLETA EN FIREBASE
            ==================================================
            */

            guardarDatosFinancieros(
                json
            );

            /*
            ==================================================
            GUARDAR RESUMEN EN FIREBASE
            ==================================================
            */

            setTimeout(
                () => {

                    guardarFinancieroFirebase();

                },
                1000
            );

            alert(
                "✅ Excel financiero cargado y actualizado correctamente."
            );

        }
        catch(error){

            console.error(
                "❌ ERROR CARGANDO EXCEL FINANCIERO:",
                error
            );

            alert(
                "❌ Error al cargar el Excel financiero. Revise la consola."
            );

        }

    };

    lector.readAsArrayBuffer(
        archivo
    );

}
function cargarFinancieroFirebase(){

    db.ref("kpiFinanciero")
    .once("value")
    .then(snapshot => {

        const datos =
            snapshot.val();

        const divFinanciero =
            document.getElementById(
                "resumenFinanciero"
            );

        if(!datos){
            return;
        }

        /*
        ============================================
        VALIDAR DATOS DE FIREBASE
        ============================================
        */

        if(
            Array.isArray(datos.datos) &&
            datos.datos.length > 0
        ){

            const primeraFila =
                datos.datos[0];

            /*
            Solo procesar si la data tiene
            la estructura correcta.
            */

            if(
                primeraFila &&
                Object.keys(
                    primeraFila
                ).some(
                    clave =>
                    String(clave)
                    .trim()
                    .toLowerCase()
                    ===
                    "fecha desembolso"
                )
            ){

                localStorage.setItem(
                    "financiero",
                    JSON.stringify(
                        datos.datos
                    )
                );

                mostrarResumenFinanciero();

                // Avisar al KPI gerencial que DATA GENERAL ya está disponible.
                window.dispatchEvent(new Event("carteraActualizadaKPI"));

                console.log(
                    "✅ KPI FINANCIERO RESTAURADO DESDE FIREBASE"
                );

            }
            else{

                console.warn(
                    "⚠️ Firebase contiene datos financieros antiguos. No se procesarán."
                );

            }

        }
        else if(
            divFinanciero &&
            datos.html
        ){

            divFinanciero.innerHTML =
                datos.html;

        }

    })
    .catch(error => {

        console.error(
            "❌ ERROR CARGANDO KPI FINANCIERO:",
            error
        );

    });

}

function guardarDatosFinancieros(datos){

    // ==========================================
    // LIMPIAR COLUMNAS PARA FIREBASE
    // ==========================================

    const datosLimpios = datos.map(fila => {

        const nuevaFila = {};

        Object.keys(fila).forEach(clave => {

            const claveLimpia =
                String(clave)
                .replace(/\./g, "")
                .replace(/#/g, "")
                .replace(/\$/g, "")
                .replace(/\//g, "")
                .replace(/\[/g, "")
                .replace(/\]/g, "")
                .trim();

            nuevaFila[claveLimpia] = fila[clave];

        });

        return nuevaFila;

    });

    db.ref("kpiFinanciero/datos")
    .set(datosLimpios)

    .then(() => {

        console.log(
            "✅ Datos financieros guardados:",
            datosLimpios.length
        );

    })

    .catch(error => {

        console.error(
            "❌ Error guardando datos financieros:",
            error
        );

    });

}
function mostrarResumenFinanciero(){
let data =
JSON.parse(
localStorage.getItem(
"financiero"
)
) || [];

const esMovil = window.innerWidth <= 768;
    
let carteraTotal = 0;
let capitalVencido = 0;
let moraTotal = 0;
let carteraSana = 0;
let moraPorcentaje = 0;
let clientesCriticos = 0;
let rentabilidad = 0;
let rankingCartera = {};
let carteraProducto = {};
let vencidoProducto = {};
let clientesProducto = {};
let costoDesembolsoTotal = 0;
let registrosMes = 0;
let rankingAsesores = {};
let rentabilidadAsesor = {};
let clientesAsesor = {};
let moraAsesor = {};
let vencidoAsesor = {};
    let ultimaFecha = null;

data.forEach(c=>{
let fechaValor = c["Fecha Desembolso"];

let fecha = null;

if(typeof fechaValor === "number"){

    fecha = new Date(
        (fechaValor - 25569) * 86400 * 1000
    );

}else{

    fecha = new Date(fechaValor);

}

if(!isNaN(fecha.getTime())){

    if(!ultimaFecha || fecha > ultimaFecha){

        ultimaFecha = fecha;

    }

}


});
if(!ultimaFecha){

alert(
"No se encontró ninguna fecha de desembolso válida"
);

return;

}

// ==========================================
// GUARDAR PERIODO DE PRODUCCIÓN PARA HISTÓRICO
// ==========================================

localStorage.setItem(
    "periodoProduccionKPI",
    ultimaFecha.getUTCFullYear() + "-" +
    String(ultimaFecha.getUTCMonth() + 1).padStart(2, "0")
);
    
    let mesConsulta =
ultimaFecha.getUTCMonth();

let anioConsulta =
ultimaFecha.getUTCFullYear();
  console.log(
"ULTIMA FECHA:",
ultimaFecha
);


console.log(
"MES DETECTADO:",
mesConsulta + 1
);

console.log(
"AÑO DETECTADO:",
anioConsulta
);
data.forEach(c=>{

let saldo =
parseFloat(c["Saldo Capital"]) || 0;

let atraso =
parseFloat(c["Dias de retraso"]) || 0;

if(atraso >= 1){

    moraTotal += saldo;

}
let asesor =
(c["Asesor(a)"] || "SIN ASESOR")
.toString()
.trim()
.toUpperCase();
if(!moraAsesor[asesor]){
    moraAsesor[asesor] = 0;
}

if(!vencidoAsesor[asesor]){
    vencidoAsesor[asesor] = 0;
}

if(atraso > 30){

    moraAsesor[asesor] += saldo;

}
let producto =
(c["Producto"] || "SIN PRODUCTO")
.toString()
.trim()
.toUpperCase();
let dni =
(c["DNI"] || "")
.toString()
.trim();
if(!clientesAsesor[asesor]){
clientesAsesor[asesor] = new Set();
}

if(dni){
clientesAsesor[asesor].add(dni);
}
if(!clientesProducto[producto]){
clientesProducto[producto] = new Set();
}

if(dni){
clientesProducto[producto].add(dni);
}
if(!carteraProducto[producto]){
carteraProducto[producto] = 0;
}

carteraProducto[producto] += saldo;
if(!rankingCartera[asesor]){
rankingCartera[asesor] = 0;
}

rankingCartera[asesor] += saldo;
if(!vencidoProducto[producto]){
vencidoProducto[producto] = 0;
}

if(atraso > 0){
vencidoProducto[producto] += saldo;
}
if(atraso > 30){

vencidoAsesor[asesor] += saldo;

}
let interes =
parseFloat(c["Interes Devengado"]) || 0;

rentabilidad += interes;
    if(!rentabilidadAsesor[asesor]){
    rentabilidadAsesor[asesor] = 0;
}

rentabilidadAsesor[asesor] += interes;
let costo =
parseFloat(c["Costo por Desembolso"]) || 0;

let fechaExcel =
parseFloat(c["Fecha Desembolso"]);

if(!isNaN(fechaExcel)){

let fecha =
new Date(
Date.UTC(
1899,
11,
30 + fechaExcel
)
);

if(
fecha.getUTCMonth() === mesConsulta
&&
fecha.getUTCFullYear() === anioConsulta
){

costoDesembolsoTotal += costo;
registrosMes++;

console.log(
"SUMANDO:",
fecha,
"COSTO:",
costo,
"ACUMULADO:",
costoDesembolsoTotal
);

}

}

carteraTotal += saldo;
if(!rankingAsesores[asesor]){

rankingAsesores[asesor] = 0;

}

rankingAsesores[asesor] += saldo;

   if(atraso > 30){

capitalVencido += saldo;

}else{

carteraSana += saldo;

}
if(atraso > 30){

clientesCriticos++;

}
});
console.log(
Object.keys(rankingAsesores)
);
let rankingHTML = "";

Object.entries(rankingAsesores)
.filter(([asesor]) =>
    asesor.toLowerCase() !== "admin"
)

.sort((a,b)=>b[1]-a[1])

.slice(0,7)

.forEach((r,index)=>{

let medalla = "🥉";

if(index===0) medalla="🥇";
if(index===1) medalla="🥈";

let cantidadClientes =
clientesAsesor[r[0]]
?
clientesAsesor[r[0]].size
:
0;

let ticket =
cantidadClientes > 0
?
(r[1] / cantidadClientes)
:
0;

rankingHTML += `

<div style="
background:white;
padding:12px;
margin:6px 0;
border-radius:12px;
border:1px solid #DEE4EA;
font-size:14px;
font-weight:500;
box-shadow:0 2px 7px rgba(18,63,99,.06);
display:flex;
justify-content:space-between;
align-items:center;
flex-wrap:wrap;
">

<span>
${medalla}
<b>${r[0]}</b>
</span>

<span>
👥 ${cantidadClientes}
</span>

<span>
💰 ${Math.round(r[1]/1000)}K
</span>

<span>
🎯 ${Math.round(ticket)}
</span>

</div>

`;

});
    console.log(
"TOTAL COSTO DESEMBOLSO:",
costoDesembolsoTotal
);
    console.log(
"REGISTROS FINANCIEROS:",
data.length
);
    console.log(
"REGISTROS MES:",
registrosMes
);
moraPorcentaje =
carteraTotal > 0
?
((capitalVencido / carteraTotal) * 100).toFixed(2)
:
0;
let topCartera =
Object.entries(rankingCartera)
.sort((a,b)=>b[1]-a[1])
.slice(0,5);
let moraProductoHTML = "";
let rankingProductoHTML = "";
Object.entries(carteraProducto)
.sort((a,b)=>b[1]-a[1])
.forEach(r=>{

let cantidadClientes =
clientesProducto[r[0]]
?
clientesProducto[r[0]].size
:
0;
let participacion =
carteraTotal > 0
?
((r[1] / carteraTotal) * 100).toFixed(1)
:
0;
rankingProductoHTML += `

<div class="kpi-cartera-producto-card">
  <div class="kpi-cartera-producto-nombre">${r[0]}</div>
  <div class="kpi-cartera-producto-metricas">
    <div><span>Clientes</span><b>${cantidadClientes}</b></div>
    <div><span>Participación</span><b>${participacion}%</b></div>
    <div class="kpi-cartera-producto-saldo"><span>Cartera</span><b>S/${r[1].toLocaleString('es-PE',{minimumFractionDigits:2,maximumFractionDigits:2})}</b></div>
  </div>
</div>

`;

});
Object.entries(carteraProducto)
.sort((a,b)=>b[1]-a[1])
.forEach(r=>{
let cantidadClientes =
clientesProducto[r[0]]
?
clientesProducto[r[0]].size
:
0;
let cartera =
r[1];

let vencido =
vencidoProducto[r[0]] || 0;

let mora =
cartera > 0
?
((vencido / cartera) * 100).toFixed(1)
:
0;

let color =
mora <= 5
? "#159447"
: mora <= 10
? "#D99A1A"
: "#D64545";

let fondo =
mora <= 5
? "#F2FAF4"
: mora <= 10
? "#FFF9EF"
: "#FFF3F3";

let borde =
mora <= 5
? "#22C55E"
: mora <= 10
? "#D99A1A"
: "#EF4444";
moraProductoHTML += `
<div
class="kpi-mora-producto-card"
onclick="mostrarDetalleProducto('${r[0]}')"
style="
background:#FFFFFF;
color:#243746;
border:1px solid #DCE4EB;
border-top:3px solid #173F63;
border-left:3px solid ${borde};
padding:10px 11px;
margin:0;
border-radius:9px;
box-shadow:0 1px 4px rgba(18,63,99,.05);
cursor:pointer;
transition:box-shadow .2s ease,transform .2s ease;
min-width:0;
box-sizing:border-box;
">
<div style="font-size:13px;font-weight:750;letter-spacing:.2px;color:#173F63;margin-bottom:7px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;">
${r[0]}
</div>
<div class="kpi-mora-producto-datos" style="display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:5px 9px;font-size:11px;line-height:1.35;">
 <div><span style="color:#718096;">Clientes</span><br><b>${cantidadClientes}</b></div>
 <div><span style="color:#718096;">Mora</span><br><b style="color:${color};">${mora}%</b></div>
 <div><span style="color:#718096;">Cartera</span><br><b>S/${cartera.toLocaleString('es-PE',{minimumFractionDigits:2,maximumFractionDigits:2})}</b></div>
 <div><span style="color:#718096;">Vencido</span><br><b>S/${vencido.toLocaleString('es-PE',{minimumFractionDigits:2,maximumFractionDigits:2})}</b></div>
</div>
</div>
`;
});

let topClientesHTML = "";

let topClientes = [...data]

.sort((a,b)=>

(parseFloat(b["Saldo Capital"]) || 0)

-

(parseFloat(a["Saldo Capital"]) || 0)

)

.slice(0,30);

topClientes.forEach((c,index)=>{

topClientesHTML += `

<div style="
background:white;
padding:10px;
margin:5px 0;
border-radius:10px;
border:1px solid #DEE4EA;
display:flex;
justify-content:space-between;
font-size:13px;
">

<div style="
display:flex;
flex-direction:column;
">

<span style="
font-weight:bold;
">
${index+1}. ${
(
(c["Apellido Paterno"] || "") + " " +
(c["Apellido Materno"] || "") + " " +
(c["Nombre"] || "")
).trim()
}
</span>

<span style="
font-size:11px;
color:#667783;
">
👤 ${c["Asesor(a)"] || "SIN ASESOR"}
</span>

<span style="
font-size:11px;
color:#667783;
">
📦 ${c["Producto"] || ""}
</span>

</div>

<div style="
text-align:right;
font-weight:bold;
color:#159447;
">
💰 S/${(parseFloat(c["Saldo Capital"]) || 0).toLocaleString()}
</div>

</div>

`;

});
let moraAsesorHTML = "";

Object.keys(moraAsesor)

.forEach(asesor=>{

let cartera =
moraAsesor[asesor] || 0;

let vencido =
vencidoAsesor[asesor] || 0;

let mora =
cartera > 0
?
((vencido / cartera) * 100)
.toFixed(1)
:
0;

moraAsesorHTML += `

<div style="
background:white;
padding:12px;
margin:6px 0;
border-radius:10px;
border:1px solid #DEE4EA;
display:flex;
justify-content:space-between;
font-size:14px;
">

<span>
👨‍💼 ${asesor}
</span>

<span>
📉 ${mora}%
</span>

</div>

`;

});
    let rentabilidadHTML = "";

Object.entries(rentabilidadAsesor)

.sort((a,b)=>b[1]-a[1])

.forEach((r,index)=>{

let medalla = "🏅";

if(index===0) medalla="🥇";
if(index===1) medalla="🥈";
if(index===2) medalla="🥉";

rentabilidadHTML += `

<div style="
background:white;
padding:12px;
margin:6px 0;
border-radius:10px;
border:1px solid #DEE4EA;
display:flex;
justify-content:space-between;
font-size:14px;
">

<span>
${medalla} ${r[0]}
</span>

<span>
💰 S/${Math.round(r[1]).toLocaleString()}
</span>

</div>

`;

});
let rankingCarteraHTML = "";

topCartera.forEach((r,index)=>{

let medalla = "🥉";

if(index===0) medalla="🥇";
if(index===1) medalla="🥈";

rankingCarteraHTML += `
<div style="
font-size:13px;
margin:5px 0;
">
${medalla}
${r[0]}
→ S/${r[1].toLocaleString()}
</div>
`;

});
document.getElementById(
"resumenFinanciero"
).innerHTML =

`

<style>
/* =====================================================
   CREDICOMPANY | KPI FINANCIERO - ESTILO GERENCIAL
   Diseño compacto, consistente con Crecimiento de Cartera.
   No modifica cálculos, datos ni eventos.
===================================================== */
#resumenFinanciero{
    width:100%;
    max-width:100%;
    box-sizing:border-box;
    color:#243746;
}
#resumenFinanciero *{box-sizing:border-box;}

#resumenFinanciero .kf-navegacion{
    display:grid;
    grid-template-columns:repeat(3,minmax(0,1fr));
    gap:8px;
    margin:0 0 12px;
}
#resumenFinanciero .card-resumen{
    min-width:0;
    min-height:54px!important;
    height:auto!important;
    margin:0!important;
    padding:8px 6px!important;
    border:1px solid #DCE5ED!important;
    border-radius:10px!important;
    background:#fff!important;
    color:#123B63!important;
    box-shadow:0 2px 7px rgba(18,63,99,.06)!important;
    display:flex!important;
    flex-direction:column;
    align-items:center;
    justify-content:center;
    gap:3px;
    text-align:center;
    font-size:12px!important;
    font-weight:700;
    cursor:pointer;
    transition:background .15s ease,border-color .15s ease;
}
#resumenFinanciero .card-resumen:active{
    background:#EAF3F8!important;
    border-color:#9DBBD2!important;
}

#resumenFinanciero #panelResumen > .kf-indicadores{
    display:grid!important;
    grid-template-columns:repeat(3,minmax(0,1fr))!important;
    gap:8px!important;
    margin:0!important;
}
#resumenFinanciero .kf-metrica{
    min-width:0;
    min-height:76px!important;
    height:auto!important;
    padding:9px 8px!important;
    margin:0!important;
    border:1px solid #DCE5ED!important;
    border-top:3px solid #123B63!important;
    border-radius:10px!important;
    background:#fff!important;
    color:#243746!important;
    box-shadow:0 2px 7px rgba(18,63,99,.05)!important;
    display:flex;
    flex-direction:column;
    align-items:center;
    justify-content:center;
    gap:2px;
    text-align:center;
    overflow:hidden;
}
#resumenFinanciero .kf-metrica:nth-child(2){border-top-color:#16A34A!important;}
#resumenFinanciero .kf-metrica:nth-child(3){border-top-color:#2874C7!important;}
#resumenFinanciero .kf-metrica:nth-child(4){border-top-color:#D99A1A!important;}
#resumenFinanciero .kf-metrica:nth-child(5){border-top-color:#D64545!important;}
#resumenFinanciero .kf-metrica:nth-child(6){border-top-color:#D64545!important;}
#resumenFinanciero .kf-metrica:nth-child(7){border-top-color:#6653B8!important;}
#resumenFinanciero .kf-metrica > div:first-child{
    font-size:17px!important;
    line-height:1.1!important;
    margin:0 0 2px!important;
}
#resumenFinanciero .kf-metrica > div:nth-child(2){
    font-size:11px!important;
    line-height:1.2!important;
    color:#64748B!important;
    font-weight:600;
}
#resumenFinanciero .kf-metrica > div:last-child{
    font-size:17px!important;
    line-height:1.2!important;
    font-weight:800!important;
    overflow-wrap:anywhere;
}
#resumenFinanciero .kf-metrica-alerta{
    background:#FFF7F7!important;
    border-color:#F1C1C1!important;
    border-top-color:#D64545!important;
    color:#991B1B!important;
}
#resumenFinanciero #panelResumen > div:nth-child(2){
    display:grid!important;
    grid-template-columns:repeat(2,minmax(0,1fr))!important;
    gap:8px!important;
    margin-top:9px!important;
}
#resumenFinanciero #panelResumen > div:nth-child(2) > div{
    min-width:0;
    padding:10px!important;
    border-radius:10px!important;
    box-shadow:0 2px 7px rgba(18,63,99,.06);
}
#resumenFinanciero #panelResumen > div:nth-child(2) > div > div:first-child{
    font-size:18px!important;
}
#resumenFinanciero #panelResumen > div:nth-child(2) > div > div:last-child{
    font-size:17px!important;
    line-height:1.2;
}
#resumenFinanciero h3{
    margin:12px 0 8px!important;
    padding:8px 10px;
    border-left:4px solid #16A34A;
    border-radius:5px;
    background:#F3F7FA;
    color:#123B63!important;
    text-align:left!important;
    font-size:14px!important;
}
#resumenFinanciero hr{
    margin:12px 0!important;
    border:0;
    border-top:1px solid #E2E8F0;
}
#resumenFinanciero #panelAsesores,
#resumenFinanciero #panelRentabilidad,
#resumenFinanciero #panelClientes,
#resumenFinanciero #listaProductos{
    min-width:0;
}
@media(max-width:768px){
    #resumenFinanciero{padding:0!important;}
    #resumenFinanciero .kf-navegacion{
        grid-template-columns:repeat(2,minmax(0,1fr))!important;
        gap:6px!important;
        margin-bottom:9px!important;
    }
    #resumenFinanciero .card-resumen{
        min-height:48px!important;
        padding:6px 4px!important;
        font-size:11px!important;
        border-radius:9px!important;
    }
    #resumenFinanciero #panelResumen > .kf-indicadores{
        grid-template-columns:repeat(2,minmax(0,1fr))!important;
        gap:6px!important;
    }
    #resumenFinanciero .kf-metrica{
        min-height:66px!important;
        padding:7px 5px!important;
        border-radius:9px!important;
    }
    #resumenFinanciero .kf-metrica > div:first-child{font-size:15px!important;}
    #resumenFinanciero .kf-metrica > div:nth-child(2){font-size:10px!important;}
    #resumenFinanciero .kf-metrica > div:last-child{font-size:15px!important;}
    #resumenFinanciero #panelResumen > div:nth-child(2){gap:6px!important;margin-top:7px!important;}
    #resumenFinanciero #panelResumen > div:nth-child(2) > div{padding:8px 6px!important;}
    #resumenFinanciero h3{font-size:12px!important;padding:7px 8px;}
}
@media(min-width:769px) and (max-width:1100px){
    #resumenFinanciero #panelResumen > .kf-indicadores{
        grid-template-columns:repeat(3,minmax(0,1fr))!important;
    }
}
</style>

<div class="kf-navegacion" style="
display:grid;
grid-template-columns:${esMovil ? "repeat(2,minmax(0,1fr))" : "repeat(3,minmax(0,1fr))"};
gap:${esMovil ? "6px" : "8px"};
margin-bottom:${esMovil ? "10px" : "15px"};
">

<div class="card-resumen"
onclick="mostrarPanel('resumen')">
📊<br>Resumen
</div>

<div class="card-resumen"
onclick="mostrarPanel('asesores')">
👨‍💼<br>Asesores
</div>

<div class="card-resumen"
onclick="mostrarPanel('rentabilidad')">
💰<br>Rentabilidad
</div>

<div class="card-resumen"
onclick="mostrarPanel('resumen')">
📦<br>Productos
</div>

<div class="card-resumen"
onclick="mostrarPanel('resumen')">
📉<br>Mora
</div>

<div class="card-resumen"
onclick="mostrarPanel('clientes')">
🏆<br>Clientes
</div>

</div>

<div id="panelResumen"
style="display:block;">

<div class="kf-indicadores" style="
display:grid;
grid-template-columns:${esMovil ? "repeat(2,minmax(0,1fr))" : "repeat(3,minmax(0,1fr))"};
gap:${esMovil ? "6px" : "10px"};
">

<div class="kf-metrica" style="
background:#FFFFFF;
color:#243746;
border:1px solid #DEE4EA;
box-shadow:0 3px 10px rgba(18,63,99,.07);
text-align:center;
min-height:${esMovil ? "62px" : "80px"};
padding:${esMovil ? "6px" : "10px"};
">
<div style="
font-size:28px;
margin-bottom:5px;
">
💰
</div>
<div>Cartera Total</div>
<div style="font-size:${esMovil ? "16px" : "22px"};;font-weight:bold;">
S/${carteraTotal.toLocaleString()}
</div>
</div>

<div class="kf-metrica" style="
background:#FFFFFF;
color:#243746;
border:1px solid #DEE4EA;
box-shadow:0 3px 10px rgba(18,63,99,.07);
text-align:center;
min-height:${esMovil ? "62px" : "80px"};
padding:${esMovil ? "6px" : "10px"};
">
<div style="font-size:${esMovil ? "16px" : "22px"};">💵</div>
<div>Capital Vencido</div>
<div style="font-size:${esMovil ? "16px" : "22px"};font-weight:bold;">
S/${capitalVencido.toLocaleString()}
</div>
</div>
<div class="kf-metrica" style="
background:#FFFFFF;
color:#243746;
border:1px solid #DEE4EA;
box-shadow:0 3px 10px rgba(18,63,99,.07);
text-align:center;
min-height:${esMovil ? "62px" : "80px"};
padding:${esMovil ? "6px" : "10px"};
">
<div style="font-size:${esMovil ? "16px" : "22px"};">💸</div>
<div>Costo Desembolso</div>
<div style="font-size:${esMovil ? "16px" : "22px"};font-weight:bold;">
S/${costoDesembolsoTotal.toLocaleString()}
</div>
</div>
<div class="kf-metrica" style="
background:#FFFFFF;
color:#243746;
border:1px solid #DEE4EA;
box-shadow:0 3px 10px rgba(18,63,99,.07);
padding:10px;
border-radius:12px;
text-align:center;
min-height:${esMovil ? "62px" : "80px"};
padding:${esMovil ? "6px" : "10px"};
">
<div style="font-size:${esMovil ? "16px" : "22px"};">📉</div>
<div>% Mora</div>
<div style="font-size:${esMovil ? "16px" : "22px"};font-weight:bold;">
${moraPorcentaje}%
</div>
</div>
<div class="kf-metrica" style="
background:#FFFFFF;
color:#243746;
border:1px solid #DEE4EA;
box-shadow:0 3px 10px rgba(18,63,99,.07);
padding:10px;
border-radius:12px;
text-align:center;
min-height:${esMovil ? "62px" : "80px"};
padding:${esMovil ? "6px" : "10px"};
">
<div style="font-size:${esMovil ? "16px" : "22px"};">🚨</div>
<div>Clientes +30</div>
<div style="font-size:${esMovil ? "16px" : "22px"};font-weight:bold;">
${clientesCriticos}
</div>
</div>

<div class="kf-metrica kf-metrica-alerta" style="
background:#FFF7F7;
color:#991B1B;
border:1px solid #F1C1C1;
box-shadow:0 3px 10px rgba(18,63,99,.07);
padding:10px;
border-radius:12px;
text-align:center;
min-height:80px;min-height:${esMovil ? "62px" : "80px"};
padding:${esMovil ? "6px" : "10px"};">

<div style="font-size:${esMovil ? "16px" : "22px"};">🔴</div>

<div>Mora Total (+1)</div>

<div style="
font-size:20px;
font-weight:bold;
">

S/${moraTotal.toLocaleString()}

</div>

</div>

<div class="kf-metrica" style="
background:#FFFFFF;
color:#243746;
border:1px solid #DEE4EA;
box-shadow:0 3px 10px rgba(18,63,99,.07);
text-align:center;
min-height:${esMovil ? "62px" : "80px"};
padding:${esMovil ? "6px" : "10px"};
">
<div style="font-size:${esMovil ? "16px" : "22px"};;">📈</div>
<div>Rentabilidad</div>
<div style="font-size:18px;font-weight:bold;">
S/${rentabilidad.toLocaleString()}
</div>
</div>
</div>
<div style="
display:grid;
grid-template-columns:repeat(2,1fr);
gap:10px;
margin-top:15px;
">

<div style="
background:#159447;
color:white;
padding:15px;
border-radius:12px;
text-align:center;
">

<div style="font-size:24px;">
🟢
</div>

<div>
Cartera Sana
</div>

<div style="
font-size:${esMovil ? "16px" : "22px"};
font-weight:bold;
">
S/${carteraSana.toLocaleString()}
</div>

</div>

<div style="
background:#D64545;
color:white;
padding:15px;
border-radius:12px;
text-align:center;
">

<div style="font-size:24px;">
🔴
</div>

<div>
Cartera Vencida
</div>

<div style="
font-size:${esMovil ? "16px" : "22px"};
font-weight:bold;
">
S/${capitalVencido.toLocaleString()}
</div>

</div>

</div>

<div style="
background:#FFFFFF;
border:1px solid #DEE4EA;
padding:15px;
border-radius:12px;
margin-top:10px;
text-align:center;
font-weight:bold;
">

🟢 ${((carteraSana/carteraTotal)*100).toFixed(1)}%

&nbsp;&nbsp;|&nbsp;&nbsp;

🔴 ${((capitalVencido/carteraTotal)*100).toFixed(1)}%

</div>
<div style="
background:#FFFFFF;
padding:20px;
border-radius:16px;
box-shadow:0 3px 12px rgba(18,63,99,.07);
margin-top:15px;
">
</div>

</div>

<div id="panelAsesores"
style="display:none;">

<h3 style="
text-align:center;
color:black;
">
👨‍💼 Ranking Asesores
</h3>

${rankingHTML}

</div>

<hr style="margin:15px 0;">
<h3 style="
text-align:center;
color:#183B56;
margin:12px 0 8px;
font-size:15px;
">
📊 Cartera por Producto
</h3>

<style>
#panelKpi .kpi-cartera-productos-grid{
  display:grid;
  grid-template-columns:repeat(auto-fit,minmax(205px,1fr));
  gap:8px;
  align-items:stretch;
  width:100%;
  box-sizing:border-box;
}
#panelKpi .kpi-cartera-producto-card{
  min-width:0;
  padding:10px 11px;
  margin:0;
  border:1px solid #DCE4EB;
  border-top:3px solid #173F63;
  border-left:3px solid #647B8D;
  border-radius:9px;
  background:#FFFFFF;
  color:#243746;
  box-shadow:0 1px 4px rgba(18,63,99,.05);
  box-sizing:border-box;
}
#panelKpi .kpi-cartera-producto-nombre{
  color:#173F63;
  font-size:13px;
  font-weight:750;
  letter-spacing:.2px;
  line-height:1.25;
  margin-bottom:7px;
  white-space:nowrap;
  overflow:hidden;
  text-overflow:ellipsis;
}
#panelKpi .kpi-cartera-producto-metricas{
  display:grid;
  grid-template-columns:repeat(2,minmax(0,1fr));
  gap:5px 9px;
  font-size:11px;
  line-height:1.35;
}
#panelKpi .kpi-cartera-producto-metricas > div{
  display:flex;
  flex-direction:column;
  align-items:flex-start;
  min-width:0;
  gap:1px;
}
#panelKpi .kpi-cartera-producto-metricas span{color:#718096;}
#panelKpi .kpi-cartera-producto-metricas b{
  color:#243746;
  font-weight:700;
  overflow-wrap:anywhere;
}
#panelKpi .kpi-cartera-producto-saldo{grid-column:1 / -1;}
@media(max-width:600px){
  #panelKpi .kpi-cartera-productos-grid{grid-template-columns:repeat(2,minmax(0,1fr));gap:6px;}
  #panelKpi .kpi-cartera-producto-card{padding:8px 7px;}
  #panelKpi .kpi-cartera-producto-nombre{font-size:11px;margin-bottom:5px;}
  #panelKpi .kpi-cartera-producto-metricas{font-size:10px;gap:4px 5px;}
}
@media(max-width:340px){
  #panelKpi .kpi-cartera-productos-grid{grid-template-columns:1fr;}
}
</style>
<div class="kpi-cartera-productos-grid">
${rankingProductoHTML}
</div>
<hr style="margin:12px 0;">

<h3 style="
text-align:center;
color:black;
">
📉 Mora por Producto
</h3>

<style>
#listaProductos.kpi-mora-productos-grid{
 display:grid;
 grid-template-columns:repeat(auto-fit,minmax(205px,1fr));
 gap:8px;align-items:stretch;width:100%;box-sizing:border-box;
}
#listaProductos .kpi-mora-producto-card{min-width:0;}
#listaProductos .kpi-mora-producto-card:hover{box-shadow:0 4px 12px rgba(18,63,99,.11);transform:translateY(-1px);}
@media(max-width:600px){
 #listaProductos.kpi-mora-productos-grid{grid-template-columns:repeat(2,minmax(0,1fr));gap:6px;}
 #listaProductos .kpi-mora-producto-card{padding:8px 7px;}
 #listaProductos .kpi-mora-producto-card > div:first-child{font-size:11px;margin-bottom:5px;}
 #listaProductos .kpi-mora-producto-datos{font-size:10px!important;gap:4px 5px!important;}
 #listaProductos .kpi-mora-producto-datos b{overflow-wrap:anywhere;}
}
@media(max-width:340px){#listaProductos.kpi-mora-productos-grid{grid-template-columns:1fr;}}
</style>
<div id="listaProductos" class="kpi-mora-productos-grid">
${moraProductoHTML}
</div>

<div id="detalleProducto" style="display:none;"></div>

<hr style="margin:15px 0;">

<div id="panelRentabilidad"
style="display:none;">

<h3 style="
text-align:center;
color:black;
">
💰 RENTABILIDAD POR ASESOR
</h3>

${rentabilidadHTML}
<hr style="margin:15px 0;">

<h3 style="
text-align:center;
color:black;
">
📉 MORA POR ASESOR
</h3>

${moraAsesorHTML}
</div>
<hr style="margin:15px 0;">

<div id="panelClientes"
style="display:none;">

<h3 style="
text-align:center;
color:black;
">
🏆 TOP 30 CLIENTES
</h3>

${topClientesHTML}

</div>
`;

}
function cargarMetasKPI(){

    const archivo =
    document.getElementById("excelMetas").files[0];

    if(!archivo){
        alert("Seleccione el archivo de metas.");
        return;
    }

    const lector = new FileReader();

    lector.onload = function(e){

        try{

            const data = new Uint8Array(e.target.result);
            const wb = XLSX.read(data,{type:"array"});
            const hoja = wb.Sheets[wb.SheetNames[0]];

            // Detectar automáticamente la fila real de encabezados.
            const matriz = XLSX.utils.sheet_to_json(hoja,{
                header:1,
                defval:"",
                raw:true
            });

            let filaEncabezado = -1;

            for(let i=0; i<Math.min(matriz.length,30); i++){

                const fila = matriz[i].map(v =>
                    String(v || "").trim().toUpperCase()
                );

                const tieneAsesor = fila.some(v => v.includes("ASESOR"));
                const tieneColocacion = fila.some(v =>
                    v.includes("COLOCACION") || v.includes("COLOCACIÓN")
                );
                const tieneOperaciones = fila.some(v => v.includes("OPERACIONES"));

                if(tieneAsesor && tieneColocacion && tieneOperaciones){
                    filaEncabezado = i;
                    break;
                }
            }

            if(filaEncabezado === -1){
                alert("❌ No se encontraron los encabezados ASESOR, COLOCACIÓN y OPERACIONES en el archivo de metas.");
                console.error("ENCABEZADOS ENCONTRADOS:", matriz.slice(0,15));
                return;
            }

            let json = XLSX.utils.sheet_to_json(hoja,{
                range:filaEncabezado,
                defval:"",
                raw:true
            });

            const normalizarTexto = texto =>
                String(texto || "")
                .normalize("NFD")
                .replace(/[\u0300-\u036f]/g,"")
                .replace(/\s+/g," ")
                .trim()
                .toUpperCase();

            json = json.map(fila => {

                const claves = Object.keys(fila);

                const buscarClave = patrones => claves.find(clave => {
                    const n = normalizarTexto(clave);
                    return patrones.some(p => n.includes(p));
                });

                const claveAsesor = buscarClave(["ASESOR"]);
                const claveColocacion = buscarClave(["COLOCACION"]);
                const claveOperaciones = buscarClave(["OPERACIONES"]);
               const claveClientes = claves.find(clave =>
    normalizarTexto(clave) === "CLIENTES"
);

const salida = {...fila};

if (claveAsesor) {
    salida["Asesor (A)"] = String(
        fila[claveAsesor] || ""
    ).trim();
}

if (claveColocacion) {
    salida["COLOCACION"] = fila[claveColocacion];
}

if (claveOperaciones) {
    salida["OPERACIONES"] = fila[claveOperaciones];
}

if (claveClientes) {
    salida["META CLIENTES"] =
        Number(fila[claveClientes]) || 0;
}

return salida;
            }).filter(fila =>
                String(fila["Asesor (A)"] || "").trim() !== ""
            );

            if(!json.length){
                alert("❌ Se encontró la estructura del Excel, pero no se encontraron asesores con datos.");
                return;
            }

            localStorage.setItem("metasKPI",JSON.stringify(json));
            localStorage.setItem("nombreMetaKPI",archivo.name);
            localStorage.setItem("fechaMetaKPI",new Date().toLocaleString());

            // ACTUALIZAR LA TABLA KPI CON LAS METAS RECIÉN CARGADAS
const produccionGuardada = JSON.parse(
    localStorage.getItem("produccionKPI") || "[]"
);

if (
    produccionGuardada.length > 0 &&
    typeof generarKPI === "function"
) {
    generarKPI(produccionGuardada);
}

            const estadoMetas = document.getElementById("estadoMetasKPI");
            if(estadoMetas){
                estadoMetas.textContent = "Cargado: " + archivo.name + " · " + new Date().toLocaleString("es-PE");
            }

            const metaActiva = document.getElementById("metaActivaKPI");

            if(metaActiva){
                metaActiva.style.display = "block";
                metaActiva.innerHTML =
                    "🎯 Metas activas: " + archivo.name +
                    " • " + json.length + " asesores";
            }

            console.log("✅ METAS CARGADAS:",json);
            console.log("📌 FILA DE ENCABEZADOS DETECTADA:",filaEncabezado + 1);
            console.log("📌 ASESORES CARGADOS:",json.map(m => m["Asesor (A)"]));

            alert("✅ Metas cargadas correctamente. " + json.length + " asesores detectados.");

        }catch(error){
            console.error("❌ ERROR CARGANDO METAS:",error);
            alert("❌ Error al leer el archivo de metas.");
        }

    };

        lector.readAsArrayBuffer(archivo);

}

window.cargarExcelKPI = cargarExcelKPI;

// EXPONER FUNCIÓN PARA EL HTML
window.cargarExcelKPI = cargarExcelKPI;

// ======================================================
// DETALLE MORA POR PRODUCTO
// ======================================================

function cargarMetasCobranza(){

    const input = document.getElementById("excelMetasCobranza");
    const archivo = input?.files?.[0];

    if(!archivo){
        alert("Seleccione el archivo de metas de cobranza.");
        return;
    }

    const lector = new FileReader();

    lector.onload = function(e){
        try{
            const data = new Uint8Array(e.target.result);
            const wb = XLSX.read(data, { type:"array" });
            const hoja = wb.Sheets[wb.SheetNames[0]];
            const matriz = XLSX.utils.sheet_to_json(hoja, {
                header:1, defval:"", raw:true
            });

            // Compacta espacios, saltos de línea, tildes y signos.
            // Ej.: "REDUCCION\nSALDO VENCIDO" -> "REDUCCIONSALDOVENCIDO".
            const normalizar = valor => String(valor ?? "")
                .normalize("NFD")
                .replace(/[\u0300-\u036f]/g, "")
                .toUpperCase()
                .replace(/[^A-Z0-9]/g, "");

            const numero = valor => {
                if(typeof valor === "number") return Number.isFinite(valor) ? valor : 0;
                let s = String(valor ?? "").trim().replace(/S\/?/gi, "").replace(/\s/g, "");
                if(s.includes(",") && s.includes(".")) s = s.replace(/,/g, "");
                else if(s.includes(",")) s = s.replace(/\./g, "").replace(/,/g, ".");
                const n = Number(s.replace(/[^0-9.-]/g, ""));
                return Number.isFinite(n) ? n : 0;
            };

            let filaEncabezado = -1;
            let columnas = {};

            for(let i = 0; i < Math.min(matriz.length, 30); i++){
                const fila = matriz[i].map(normalizar);
                const buscar = (predicado) => fila.findIndex(predicado);

                const usuario = buscar(v => v.includes("COBRADOR") || v === "USUARIO" || v === "ASESOR");
                const metaSaldo = buscar(v => v.includes("REDUCCIONSALDOVENCIDO") || v.includes("METAREDUCCIONSALDO"));
                const metaOperaciones = buscar(v => v.includes("REDUCCIONOPERACIONESVENCIDAS") || v.includes("METAREDUCCIONOPERACIONES"));
                const saldoInicial = buscar(v => v.includes("MORANOVIEMBRE") || v.includes("MORAINICIAL") || v.includes("SALDOINICIAL"));
                const clientesIniciales = buscar(v => v.includes("CLIENTESNOVIEMBRE") || v.includes("CLIENTESINICIALES") || v.includes("OPERACIONESINICIALES"));

                if(usuario !== -1 && metaSaldo !== -1 && metaOperaciones !== -1 && saldoInicial !== -1 && clientesIniciales !== -1){
                    filaEncabezado = i;
                    columnas = { usuario, metaSaldo, metaOperaciones, saldoInicial, clientesIniciales };
                    break;
                }
            }

            if(filaEncabezado === -1){
                console.error("ENCABEZADOS RECIBIDOS EN METAS.COBRANZAS:", matriz);
                alert("No se reconocieron los encabezados. Se esperan: COBRADOR (A), REDUCCION SALDO VENCIDO, REDUCCION OPERACIONES VENCIDAS, MORA NOVIEMBRE y CLIENTES NOVIEMBRE.");
                return;
            }

            const metas = [];
            for(let i = filaEncabezado + 1; i < matriz.length; i++){
                const fila = matriz[i];
                const usuario = String(fila[columnas.usuario] ?? "").trim().toUpperCase();
                if(!usuario) continue;
                metas.push({
                    "Usuario": usuario,
                    "Meta Reduccion Saldo": numero(fila[columnas.metaSaldo]),
                    "Meta Reduccion Operaciones": numero(fila[columnas.metaOperaciones]),
                    "Saldo Inicial": numero(fila[columnas.saldoInicial]),
                    "Operaciones Iniciales": numero(fila[columnas.clientesIniciales])
                });
            }

            const metaEBENITES = metas.find(m => normalizar(m.Usuario) === "EBENITES");
            if(!metaEBENITES || metaEBENITES["Meta Reduccion Saldo"] <= 0 || metaEBENITES["Saldo Inicial"] <= 0){
                console.error("METAS LEÍDAS:", metas);
                alert("El Excel se leyó, pero no contiene una meta y saldo inicial válidos para EBENITES.");
                return;
            }

            // Persistir solo después de validar el registro completo.
            localStorage.setItem("metasCobranza", JSON.stringify(metas));
            localStorage.setItem("nombreMetaCobranza", archivo.name);
            localStorage.setItem("fechaMetaCobranza", new Date().toLocaleString("es-PE"));

            const wrapper = document.getElementById("kpiCobranzaWrapper");
            if(wrapper && typeof generarKpiCobranza === "function"){
                wrapper.innerHTML = generarKpiCobranza();
            }

            // Refrescar también el módulo de reducción semanal si existe su contenedor.
            const reduccion = document.getElementById("kpiReduccionMora31Wrapper");
            if(reduccion && typeof generarKpiReduccionMora31 === "function"){
                reduccion.innerHTML = generarKpiReduccionMora31();
            }

            const estadoMetasCobranza = document.getElementById("estadoMetasCobranza");
            if(estadoMetasCobranza){
                estadoMetasCobranza.textContent = "Cargado: " + archivo.name + " · " + new Date().toLocaleString("es-PE");
            }

            alert(
                "METAS DE COBRANZA CARGADAS CORRECTAMENTE\n\n" +
                "Usuario: EBENITES\n" +
                "Meta reducción: S/ " + metaEBENITES["Meta Reduccion Saldo"].toLocaleString("es-PE") + "\n" +
                "Meta operaciones: " + metaEBENITES["Meta Reduccion Operaciones"] + "\n" +
                "Mora noviembre: S/ " + metaEBENITES["Saldo Inicial"].toLocaleString("es-PE") + "\n" +
                "Clientes noviembre: " + metaEBENITES["Operaciones Iniciales"]
            );

            console.log("METAS COBRANZA VALIDADAS:", metas);
            input.value = "";

        }catch(error){
            console.error("ERROR AL IMPORTAR METAS COBRANZA:", error);
            alert("Error al procesar el Excel de metas: " + error.message);
        }
    };

    lector.readAsArrayBuffer(archivo);
}

// ==========================================
// CARGAR PRODUCCIÓN KPI
// ==========================================
function cargarExcelKPI(archivoExterno = null, opciones = {}){

    const input = document.getElementById("excelKPI");
    const archivo = archivoExterno || input?.files?.[0];
    const silencioso = opciones.silencioso === true;

    if(!archivo){
        if(!silencioso) alert("Seleccione el archivo DATA GENERAL.");
        return;
    }

    if(!/\.(xlsx|xls)$/i.test(archivo.name || "")){
        if(!silencioso) alert("Seleccione un archivo Excel válido (.xlsx o .xls).");
        return;
    }

    if(typeof XLSX === "undefined"){
        console.error("No se encuentra disponible la librería XLSX.");
        if(!silencioso) alert("No se pudo cargar el lector de Excel.");
        return;
    }

    const lector = new FileReader();

    lector.onload = function(e){
        try{
            const data = new Uint8Array(e.target.result);
            const wb = XLSX.read(data,{type:"array"});

            if(!wb.SheetNames || !wb.SheetNames.length){
                throw new Error("El archivo no contiene hojas de cálculo.");
            }

            const hoja = wb.Sheets[wb.SheetNames[0]];
            if(!hoja){
                throw new Error("No se pudo leer la primera hoja del archivo.");
            }

            // Mantener la fila de encabezados que utiliza el KPI Gerencial actual.
            const json = XLSX.utils.sheet_to_json(hoja,{
                range:6,
                defval:""
            });

            if(!Array.isArray(json) || json.length === 0){
                throw new Error("No se encontraron registros desde la fila de encabezados configurada (fila 7).");
            }

            // Persistir la producción antes de regenerar el KPI.
            localStorage.setItem("produccionKPI", JSON.stringify(json));
            localStorage.setItem("nombreProduccionKPI", archivo.name || "DATA GENERAL.xlsx");
            localStorage.setItem("fechaProduccionKPI", new Date().toLocaleString("es-PE"));

            if(typeof generarKPI !== "function"){
                throw new Error("No está disponible la función generarKPI().");
            }

            generarKPI(json);

            const estadoDataGeneral = document.getElementById("ccuEstadoDataGeneral");
            if(estadoDataGeneral){
                estadoDataGeneral.textContent = "KPI Gerencial actualizado: " + (archivo.name || "DATA GENERAL.xlsx");
            }

            console.log("✅ KPI GERENCIAL ACTUALIZADO DESDE DATA GENERAL:", {
                archivo: archivo.name,
                registros: json.length,
                encabezados: Object.keys(json[0] || {})
            });

            if(!silencioso){
                alert("✅ Producción del KPI Gerencial actualizada desde DATA GENERAL. Registros: " + json.length);
            }

        }catch(error){
            console.error("❌ ERROR ACTUALIZANDO PRODUCCIÓN KPI DESDE DATA GENERAL:", error);
            if(!silencioso){
                alert("❌ No se pudo actualizar el KPI Gerencial: " + error.message);
            }
            const estadoDataGeneral = document.getElementById("ccuEstadoDataGeneral");
            if(estadoDataGeneral){
                estadoDataGeneral.textContent = "Error al actualizar KPI Gerencial: " + error.message;
            }
        }
    };

    lector.onerror = function(){
        console.error("❌ Error de lectura del archivo DATA GENERAL.");
        if(!silencioso) alert("No se pudo leer el archivo DATA GENERAL.");
    };

    lector.readAsArrayBuffer(archivo);
}

// Conectar el selector existente de DATA GENERAL con la producción del KPI.
// El Centro Único conserva su propio procesamiento; esta conexión reutiliza
// el mismo archivo seleccionado y no solicita una segunda carga al usuario.
function conectarDataGeneralConKPI(){
    const input = document.getElementById("ccuDataGeneral");
    if(!input || input.dataset.kpiGerencialConectado === "1") return;

    input.dataset.kpiGerencialConectado = "1";
    input.addEventListener("change", function(){
        const archivo = this.files && this.files[0];
        if(!archivo) return;
        cargarExcelKPI(archivo, {silencioso:true});
    });

    console.log("✅ DATA GENERAL conectado con KPI GERENCIAL.");
}

if(document.readyState === "loading"){
    document.addEventListener("DOMContentLoaded", conectarDataGeneralConKPI, {once:true});
}else{
    conectarDataGeneralConKPI();
}

// ======================================================
// DETALLE MORA POR PRODUCTO
// ======================================================
function mostrarDetalleProducto(producto){

const data=JSON.parse(localStorage.getItem("financiero"))||[];

const clientes=data.filter(c=>
String(c["Producto"]||"").trim().toUpperCase()===producto.toUpperCase()
).sort((a,b)=>
(parseFloat(b["Dias de retraso"])||0)-
(parseFloat(a["Dias de retraso"])||0)
);

let html=`
<div style="margin-bottom:15px">
<button onclick="volverProductos()" style="width:100%;padding:14px;border:none;border-radius:12px;background:#123F63;color:#fff;font-weight:bold;cursor:pointer">
← Volver a Productos
</button>
</div>

<div style="background:#fff;border-radius:16px;padding:16px;border:1px solid #DEE4EA">
<h2 style="margin:0;text-align:center;color:#123F63">${producto}</h2>
<p style="text-align:center">👥 ${clientes.length} Clientes</p>

<div class="detallePC">
<table style="width:100%;border-collapse:collapse">
<thead>
<tr>
<th>#</th>
<th>Nombre y Apellido</th>
<th>Monto</th>
<th>Días</th>
<th>CP</th>
<th>CC</th>
</tr>
</thead>
<tbody>
`;

clientes.forEach((c,i)=>{
const nombre=`${c["Apellido Paterno"]||""} ${c["Apellido Materno"]||""} ${c["Nombre"]||""}`.replace(/\s+/g," ").trim();
html+=`
<tr>
<td>${i+1}</td>
<td>${nombre}</td>
<td>S/${(parseFloat(c["Monto Otorgado"])||0).toLocaleString()}</td>
<td>${parseFloat(c["Dias de retraso"])||0}</td>
<td>S/${(parseFloat(c["CP"])||0).toLocaleString()}</td>
<td>S/${(parseFloat(c["CC"])||0).toLocaleString()}</td>
</tr>`;
});

html+=`
</tbody>
</table>
</div>

<div class="detalleMobile">
`;

clientes.forEach(c=>{
const nombre=`${c["Apellido Paterno"]||""} ${c["Apellido Materno"]||""} ${c["Nombre"]||""}`.replace(/\s+/g," ").trim();
html+=`
<div class="cardDetalle">
<div class="nombre">👤 ${nombre}</div>
<div class="fila"><span>💰 S/${(parseFloat(c["Monto Otorgado"])||0).toLocaleString()}</span><span>⏳ ${parseFloat(c["Dias de retraso"])||0} días</span></div>
<div class="fila"><span>CP</span><b>S/${(parseFloat(c["CP"])||0).toLocaleString()}</b></div>
<div class="fila"><span>CC</span><b>S/${(parseFloat(c["CC"])||0).toLocaleString()}</b></div>
</div>`;
});

html+=`
</div>
</div>
`;

document.getElementById("listaProductos").style.display="none";
document.getElementById("detalleProducto").style.display="block";
document.getElementById("detalleProducto").innerHTML=html;
document.getElementById("detalleProducto").scrollIntoView({behavior:"smooth",block:"start"});
}
function volverProductos(){

document.getElementById("detalleProducto").style.display="none";

document.getElementById("listaProductos").style.display="block";

document.getElementById("listaProductos")
.scrollIntoView({
behavior:"smooth",
block:"start"
});

}
// ==========================================================

// ==========================================================

// CREDICOMPANY - DESEMBOLSOS POR ASESOR DE LUNES A SABADO

// Agrupa por asesor y suma los desembolsos de cada dia.

// Usa la semana (lunes-sabado) que contiene la fecha mas reciente

// presente en los datos recibidos desde Cargar Produccion.

// ==========================================================

 

function generarCuadroDesembolsosAsesor(produccion, esAdmin = false) {

    const filas = Array.isArray(produccion) ? produccion : [];

 

    const normalizar = valor => String(valor ?? "")

        .normalize("NFD")

        .replace(/[\u0300-\u036f]/g, "")

        .replace(/\s+/g, " ")

        .trim()

        .toUpperCase();

 

    const escapar = valor => String(valor ?? "").replace(/[&<>"']/g, c => ({

        "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;"

    }[c]));

 

    const buscarColumna = (fila, opciones) => {

        const claves = Object.keys(fila || {});

        for (const opcion of opciones) {

            const exacta = claves.find(k => normalizar(k) === normalizar(opcion));

            if (exacta) return exacta;

        }

        for (const opcion of opciones) {

            const parcial = claves.find(k => normalizar(k).includes(normalizar(opcion)));

            if (parcial) return parcial;

        }

        return null;

    };

 

    const convertirFecha = valor => {

        if (valor instanceof Date && !isNaN(valor.getTime())) {

            return new Date(Date.UTC(valor.getFullYear(), valor.getMonth(), valor.getDate()));

        }

 

        // Numero serial de fecha de Excel.

        if (typeof valor === "number" && Number.isFinite(valor)) {

            const fecha = new Date(Date.UTC(1899, 11, 30) + Math.floor(valor) * 86400000);

            return isNaN(fecha.getTime()) ? null : fecha;

        }

 

        if (valor == null || String(valor).trim() === "") return null;

        const texto = String(valor).trim();

        let m = texto.match(/^(\d{1,2})[\/\-](\d{1,2})[\/\-](\d{4})$/);

        let fecha;

 

        if (m) {

            fecha = new Date(Date.UTC(Number(m[3]), Number(m[2]) - 1, Number(m[1])));

        } else {

            // Maneja cadenas ISO y formatos que el navegador pueda interpretar.

            fecha = new Date(texto);

            if (!isNaN(fecha.getTime())) {

                fecha = new Date(Date.UTC(fecha.getFullYear(), fecha.getMonth(), fecha.getDate()));

            }

        }

        return !fecha || isNaN(fecha.getTime()) ? null : fecha;

    };

 

    const convertirNumero = valor => {

        if (typeof valor === "number") return Number.isFinite(valor) ? valor : 0;

        let texto = String(valor ?? "").trim().replace(/[S\/\s]/g, "");

        // Ejemplo: 1,805.00 -> 1805.00

        texto = texto.replace(/,/g, "");

        const n = Number(texto);

        return Number.isFinite(n) ? n : 0;

    };

 

    const formatoSoles = valor => Number(valor || 0).toLocaleString("es-PE", {

        minimumFractionDigits: 2,

        maximumFractionDigits: 2

    });

 

    const mostrarAviso = mensaje => `

        <section id="cuadroDesembolsosAsesor" class="desembolsos-panel">

            <h3>DESEMBOLSOS POR ASESOR · LUNES A SÁBADO</h3>

            <p>${escapar(mensaje)}</p>

        </section>`;

 

    if (!filas.length) {

        return mostrarAviso("No se recibieron registros. Verifica que Cargar Producción haya cargado la data.");

    }

 

    const muestra = filas.find(f => f && typeof f === "object") || {};

 

    // Columnas esperadas en DATA GENERAL / Cargar Produccion.

    const colFecha = buscarColumna(muestra, ["Fecha Desembolso", "Fecha de Desembolso"]);

    const colMonto = buscarColumna(muestra, [

        "Monto Otorgado", "Monto Desembolsado", "Total Desembolsado", "Monto"

    ]);

    const colAsesor = buscarColumna(muestra, ["Asesor(a)", "Asesor"]);

    const colCliente = buscarColumna(muestra, ["Cliente", "Apellidos y Nombres", "Nombre Cliente"]);

    const colCodigo = buscarColumna(muestra, [

        "Cod Cliente", "Código Cliente", "Codigo Cliente", "DNI", "Documento"

    ]);

 

    if (!colFecha || !colMonto || !colAsesor) {

        return mostrarAviso(

            "No se reconocieron las columnas de fecha de desembolso, monto y asesor. Revisa los encabezados del Excel."

        );

    }

 

    const registros = filas.map(f => {

        const fecha = convertirFecha(f[colFecha]);

        const asesor = String(f[colAsesor] ?? "").trim() || "SIN ASESOR";

        const nombreCliente = colCliente ? String(f[colCliente] ?? "").trim() : "";

        const codigoCliente = colCodigo ? String(f[colCodigo] ?? "").trim() : "";

        const llaveCliente = normalizar(codigoCliente || nombreCliente);

 

        return {

            fecha,

            asesor,

            llaveAsesor: normalizar(asesor),

            llaveCliente,

            monto: convertirNumero(f[colMonto])

        };

    }).filter(r => r.fecha && r.llaveAsesor && r.llaveCliente);

 

    if (!registros.length) {

        return mostrarAviso("No se encontraron registros con fecha, asesor y cliente válidos.");

    }
   const ahora = new Date();

const inicioSemana = new Date(Date.UTC(
    ahora.getFullYear(),
    ahora.getMonth(),
    ahora.getDate()
));

const diaSemana = inicioSemana.getUTCDay();

const retroceso = diaSemana === 0 ? 6 : diaSemana - 1;

inicioSemana.setUTCDate(
    inicioSemana.getUTCDate() - retroceso
);

inicioSemana.setUTCHours(0, 0, 0, 0);
 

    const dias = [];

    for (let i = 0; i < 6; i++) {

        const fecha = new Date(inicioSemana);

        fecha.setUTCDate(inicioSemana.getUTCDate() + i);

        dias.push(fecha);

    }
    const fechaFinSemana = dias[5];

    const claveFecha = fecha => [

        fecha.getUTCFullYear(),

        String(fecha.getUTCMonth() + 1).padStart(2, "0"),

        String(fecha.getUTCDate()).padStart(2, "0")

    ].join("-");

 

    const fechaEnRango = registros.filter(r =>

        claveFecha(r.fecha) >= claveFecha(inicioSemana) &&

        claveFecha(r.fecha) <= claveFecha(fechaFinSemana)

    );
    const nombresDias = ["LUNES", "MARTES", "MIÉRCOLES", "JUEVES", "VIERNES", "SÁBADO"];

    const fechaCorta = fecha => `${String(fecha.getUTCDate()).padStart(2, "0")}/${String(fecha.getUTCMonth() + 1).padStart(2, "0")}`;

    const fechaCompleta = fecha => `${fechaCorta(fecha)}/${fecha.getUTCFullYear()}`;

 

    const grupos = new Map();

 

    fechaEnRango.forEach(r => {

        if (!grupos.has(r.llaveAsesor)) {

            grupos.set(r.llaveAsesor, {

                asesor: r.asesor,

                clientes: new Set(),

                operaciones: 0,

               dias: [0, 0, 0, 0, 0, 0],
                operacionesDias: [0, 0, 0, 0, 0, 0]

            });

        }

 

        const grupo = grupos.get(r.llaveAsesor);

        grupo.clientes.add(r.llaveCliente);

        grupo.operaciones += 1;

 

        const indiceDia = Math.round((r.fecha - inicioSemana) / 86400000);

       if (indiceDia >= 0 && indiceDia <= 5) {
    grupo.dias[indiceDia] += r.monto;
    grupo.operacionesDias[indiceDia] += 1;
}

    });

 

    const gruposOrdenados = [...grupos.values()].sort(

        (a, b) => a.asesor.localeCompare(b.asesor, "es")

    );

 

    let totalGeneralDias = [0, 0, 0, 0, 0, 0];

    let totalClientes = 0;

    let totalOperaciones = 0;

 

    const rangoTexto = `${fechaCorta(inicioSemana)} al ${fechaCorta(fechaFinSemana)}/${fechaFinSemana.getUTCFullYear()}`;

 

    let html = `

    <style>
/* =====================================================
   CREDICOMPANY | KPI FINANCIERO - GERENCIAL COMPACTO
   Jerarquia tipografica discreta y paleta institucional.
   Solo estilos: no altera calculos, datos ni eventos.
===================================================== */
#resumenFinanciero{
    width:100%;max-width:100%;margin:0!important;padding:0!important;
    box-sizing:border-box;color:#263746;font-family:Arial,sans-serif;
}
#resumenFinanciero *{box-sizing:border-box;}
#resumenFinanciero .kf-navegacion{
    display:grid;grid-template-columns:repeat(3,minmax(0,1fr));
    gap:6px;margin:0 0 9px;
}
#resumenFinanciero .card-resumen{
    min-width:0;min-height:46px!important;height:auto!important;
    margin:0!important;padding:6px 5px!important;
    border:1px solid #D8E1E9!important;border-radius:7px!important;
    background:#F8FAFC!important;color:#23415B!important;
    box-shadow:0 1px 3px rgba(25,55,80,.06)!important;
    display:flex!important;flex-direction:column;align-items:center;
    justify-content:center;gap:2px;text-align:center;
    font-size:10px!important;font-weight:600;letter-spacing:.1px;
    cursor:pointer;transition:background .15s ease,border-color .15s ease;
}
#resumenFinanciero .card-resumen:active{background:#EAF1F6!important;border-color:#AFC2D1!important;}
#resumenFinanciero #panelResumen > .kf-indicadores{
    display:grid!important;grid-template-columns:repeat(3,minmax(0,1fr))!important;
    gap:6px!important;margin:0!important;
}
#resumenFinanciero .kf-metrica{
    min-width:0;min-height:62px!important;height:auto!important;
    padding:6px 5px!important;margin:0!important;
    border:1px solid #DCE4EA!important;border-top:2px solid #315A78!important;
    border-radius:7px!important;background:#FFFFFF!important;color:#263746!important;
    box-shadow:0 1px 4px rgba(25,55,80,.05)!important;
    display:flex;flex-direction:column;align-items:center;justify-content:center;
    gap:2px;text-align:center;overflow:hidden;
}
#resumenFinanciero .kf-metrica:nth-child(2){border-top-color:#4D806B!important;}
#resumenFinanciero .kf-metrica:nth-child(3){border-top-color:#527A9B!important;}
#resumenFinanciero .kf-metrica:nth-child(4){border-top-color:#A8874D!important;}
#resumenFinanciero .kf-metrica:nth-child(5),
#resumenFinanciero .kf-metrica:nth-child(6){border-top-color:#A96A6A!important;}
#resumenFinanciero .kf-metrica:nth-child(7){border-top-color:#77749A!important;}
#resumenFinanciero .kf-metrica > div:first-child{
    font-size:13px!important;line-height:1!important;margin:0 0 1px!important;
}
#resumenFinanciero .kf-metrica > div:nth-child(2){
    font-size:9px!important;line-height:1.15!important;color:#647586!important;
    font-weight:600;letter-spacing:.05px;
}
#resumenFinanciero .kf-metrica > div:last-child{
    font-size:14px!important;line-height:1.1!important;font-weight:700!important;
    color:#203D55!important;overflow-wrap:anywhere;
}
#resumenFinanciero .kf-metrica-alerta{
    background:#FBF7F7!important;border-color:#E7D4D4!important;
    border-top-color:#A96A6A!important;color:#854F4F!important;
}
#resumenFinanciero #panelResumen > div:nth-child(2){
    display:grid!important;grid-template-columns:repeat(2,minmax(0,1fr))!important;
    gap:6px!important;margin-top:7px!important;
}
#resumenFinanciero #panelResumen > div:nth-child(2) > div{
    min-width:0;padding:8px 6px!important;border-radius:7px!important;
    box-shadow:0 1px 4px rgba(25,55,80,.05);
}
#resumenFinanciero #panelResumen > div:nth-child(2) > div > div:first-child{font-size:14px!important;}
#resumenFinanciero #panelResumen > div:nth-child(2) > div > div:last-child{
    font-size:14px!important;line-height:1.1!important;
}
#resumenFinanciero h3{
    margin:9px 0 6px!important;padding:6px 8px;
    border-left:3px solid #4D806B;border-radius:4px;
    background:#F4F7F8;color:#29465D!important;text-align:left!important;
    font-size:11px!important;font-weight:700!important;letter-spacing:.15px;
}
#resumenFinanciero hr{margin:8px 0!important;border:0;border-top:1px solid #E2E8ED;}
#resumenFinanciero #panelAsesores,#resumenFinanciero #panelRentabilidad,
#resumenFinanciero #panelClientes,#resumenFinanciero #listaProductos{min-width:0;}

/* =====================================================
   AJUSTE EJECUTIVO FINAL - KPI FINANCIERO
   Neutraliza colores saturados de estilos inline sin
   modificar cálculos, estructura, eventos ni datos.
===================================================== */
#resumenFinanciero .kf-navegacion .card-resumen{
    background:#F7F9FB!important;
    color:#193B59!important;
    border:1px solid #D5DEE7!important;
    box-shadow:none!important;
}
#resumenFinanciero .kf-navegacion .card-resumen:hover{
    background:#EAF0F5!important;
    border-color:#AEBECD!important;
}
#resumenFinanciero .kf-metrica,
#resumenFinanciero .kf-metrica:nth-child(n){
    background:#FFFFFF!important;
    color:#263746!important;
    border:1px solid #DCE3E9!important;
    border-top:3px solid #47647D!important;
    box-shadow:0 1px 4px rgba(25,55,80,.045)!important;
}
#resumenFinanciero .kf-metrica:nth-child(5),
#resumenFinanciero .kf-metrica:nth-child(6),
#resumenFinanciero .kf-metrica-alerta{
    background:#FAF7F7!important;
    border-color:#E6DADA!important;
    border-top-color:#9A6666!important;
    color:#754F4F!important;
}
#resumenFinanciero .kf-metrica > div:first-child{
    font-size:15px!important;
    margin-bottom:2px!important;
}
#resumenFinanciero .kf-metrica > div:nth-child(2){
    color:#667788!important;
    font-size:10px!important;
    font-weight:600!important;
}
#resumenFinanciero .kf-metrica > div:last-child{
    color:#203D55!important;
    font-size:16px!important;
    font-weight:750!important;
}
#resumenFinanciero #panelResumen > div:nth-child(2) > div{
    background:#EDF2F6!important;
    color:#24435D!important;
    border:1px solid #D7E0E8!important;
    box-shadow:none!important;
}
#resumenFinanciero #panelResumen > div:nth-child(2) > div:last-child{
    background:#F5F1F1!important;
    color:#765454!important;
    border-color:#E4D8D8!important;
}
#resumenFinanciero #panelResumen > div:nth-child(2) > div > div:first-child{
    font-size:15px!important;
    opacity:.78;
}
#resumenFinanciero #panelResumen > div:nth-child(2) > div > div:last-child{
    color:inherit!important;
    font-weight:700!important;
}
#resumenFinanciero #panelResumen > div:nth-child(3){
    background:#FFFFFF!important;
    border:1px solid #DCE3E9!important;
    color:#29465D!important;
    box-shadow:none!important;
}
#resumenFinanciero h3{
    background:#F2F5F8!important;
    border-left-color:#47647D!important;
    color:#193B59!important;
}
#resumenFinanciero .kf-metrica-alerta > div:last-child{color:#754F4F!important;}
@media(max-width:768px){
    #resumenFinanciero{padding:0!important;margin:0!important;width:100%!important;}
    #resumenFinanciero .kf-navegacion{grid-template-columns:repeat(2,minmax(0,1fr))!important;gap:4px!important;margin-bottom:7px!important;}
    #resumenFinanciero .card-resumen{min-height:40px!important;padding:4px 3px!important;font-size:9px!important;border-radius:6px!important;}
    #resumenFinanciero #panelResumen > .kf-indicadores{grid-template-columns:repeat(2,minmax(0,1fr))!important;gap:4px!important;}
    #resumenFinanciero .kf-metrica{min-height:56px!important;padding:4px 3px!important;border-radius:6px!important;}
    #resumenFinanciero .kf-metrica > div:first-child{font-size:12px!important;}
    #resumenFinanciero .kf-metrica > div:nth-child(2){font-size:8.5px!important;}
    #resumenFinanciero .kf-metrica > div:last-child{font-size:13px!important;}
    #resumenFinanciero #panelResumen > div:nth-child(2){gap:4px!important;margin-top:5px!important;}
    #resumenFinanciero #panelResumen > div:nth-child(2) > div{padding:6px 4px!important;}
    #resumenFinanciero #panelResumen > div:nth-child(2) > div > div:first-child,
    #resumenFinanciero #panelResumen > div:nth-child(2) > div > div:last-child{font-size:12px!important;}
    #resumenFinanciero h3{font-size:10px!important;padding:5px 7px;margin:7px 0 5px!important;}
}
@media(min-width:769px) and (max-width:1100px){
    #resumenFinanciero #panelResumen > .kf-indicadores{grid-template-columns:repeat(3,minmax(0,1fr))!important;}
}

/* CREDICOMPANY | Limitar fotografías del cuadro de desembolsos */
#cuadroDesembolsosAsesor #bonosTarjetasCompactas .bono-card-compacta{
    min-width:0;
    overflow:hidden;
}
#cuadroDesembolsosAsesor #bonosTarjetasCompactas .bono-avatar{
    width:52px!important;
    height:52px!important;
    min-width:52px!important;
    max-width:52px!important;
    flex:0 0 52px!important;
    aspect-ratio:1/1!important;
    border-radius:50%!important;
    overflow:hidden!important;
    display:flex!important;
    align-items:center!important;
    justify-content:center!important;
    box-sizing:border-box!important;
}
#cuadroDesembolsosAsesor #bonosTarjetasCompactas .bono-avatar img{
    display:block!important;
    width:100%!important;
    height:100%!important;
    min-width:0!important;
    max-width:100%!important;
    min-height:0!important;
    max-height:100%!important;
    object-fit:cover!important;
    border-radius:50%!important;
}
@media(max-width:600px){
    #cuadroDesembolsosAsesor #bonosTarjetasCompactas .bono-avatar{
        width:38px!important;
        height:38px!important;
        min-width:38px!important;
        max-width:38px!important;
        flex-basis:38px!important;
    }
}


/* CREDICOMPANY | Restauración integral del diseño del cuadro de desembolsos */
#cuadroDesembolsosAsesor{
    display:block!important;
    width:100%!important;
    max-width:100%!important;
    margin:14px 0!important;
    padding:14px!important;
    box-sizing:border-box!important;
    overflow:hidden!important;
    color:#263746!important;
    background:#fff!important;
    border:1px solid #DCE5ED!important;
    border-top:3px solid #123F63!important;
    border-radius:10px!important;
    box-shadow:0 2px 8px rgba(18,63,99,.07)!important;
    font-family:Arial,sans-serif!important;
}
#cuadroDesembolsosAsesor h3{
    display:block!important;
    margin:0 0 10px!important;
    padding:0!important;
    color:#123F63!important;
    background:transparent!important;
    border:0!important;
    font-size:16px!important;
    line-height:1.3!important;
    font-weight:800!important;
    text-align:left!important;
}
#cuadroDesembolsosAsesor p.meta{
    margin:0 0 12px!important;
    color:#526577!important;
    font-size:12px!important;
    line-height:1.4!important;
}
#cuadroDesembolsosAsesor #bonosTarjetasCompactas{
    display:grid!important;
    grid-template-columns:repeat(auto-fit,minmax(180px,1fr))!important;
    gap:10px!important;
    width:100%!important;
    margin:0 0 14px!important;
    align-items:stretch!important;
}
#cuadroDesembolsosAsesor .bono-card-compacta{
    display:flex!important;
    flex-direction:row!important;
    align-items:center!important;
    justify-content:flex-start!important;
    gap:10px!important;
    min-width:0!important;
    min-height:76px!important;
    padding:10px!important;
    overflow:hidden!important;
    box-sizing:border-box!important;
    background:#F7FAFC!important;
    border:1px solid #DCE5ED!important;
    border-left:3px solid #315A78!important;
    border-radius:9px!important;
    box-shadow:0 1px 4px rgba(18,63,99,.06)!important;
}
#cuadroDesembolsosAsesor .bono-card-compacta.ganado{
    background:#F1F8F3!important;
    border-left-color:#159447!important;
}
#cuadroDesembolsosAsesor .bono-avatar{
    display:flex!important;
    align-items:center!important;
    justify-content:center!important;
    width:52px!important;
    height:52px!important;
    min-width:52px!important;
    max-width:52px!important;
    flex:0 0 52px!important;
    aspect-ratio:1/1!important;
    overflow:hidden!important;
    border-radius:50%!important;
    background:#123F63!important;
    color:#fff!important;
    font-size:14px!important;
    font-weight:800!important;
    box-sizing:border-box!important;
}
#cuadroDesembolsosAsesor .bono-avatar img{
    display:block!important;
    width:100%!important;
    height:100%!important;
    min-width:0!important;
    max-width:100%!important;
    min-height:0!important;
    max-height:100%!important;
    object-fit:cover!important;
    object-position:center!important;
    border-radius:50%!important;
}
#cuadroDesembolsosAsesor .bono-info{
    display:flex!important;
    flex:1 1 auto!important;
    flex-direction:column!important;
    align-items:flex-start!important;
    justify-content:center!important;
    gap:2px!important;
    min-width:0!important;
    overflow-wrap:anywhere!important;
}
#cuadroDesembolsosAsesor .bono-nombre{
    color:#23415B!important;
    font-size:12px!important;
    line-height:1.2!important;
    font-weight:800!important;
}
#cuadroDesembolsosAsesor .bono-monto{
    color:#16834A!important;
    font-size:14px!important;
    line-height:1.2!important;
    font-weight:800!important;
}
#cuadroDesembolsosAsesor .bono-etiqueta{
    color:#647586!important;
    font-size:10px!important;
    line-height:1.2!important;
    font-weight:700!important;
}
#cuadroDesembolsosAsesor .scroll{
    display:block!important;
    width:100%!important;
    max-width:100%!important;
    overflow-x:auto!important;
    overflow-y:hidden!important;
    -webkit-overflow-scrolling:touch!important;
    border:1px solid #DCE5ED!important;
    border-radius:7px!important;
}
#cuadroDesembolsosAsesor table{
    width:100%!important;
    min-width:1120px!important;
    margin:0!important;
    border-collapse:collapse!important;
    border-spacing:0!important;
    background:#fff!important;
    color:#263746!important;
    font-size:11px!important;
}
#cuadroDesembolsosAsesor th{
    padding:8px 6px!important;
    background:#123F63!important;
    color:#fff!important;
    border:1px solid #214F73!important;
    font-size:10px!important;
    line-height:1.25!important;
    font-weight:800!important;
    text-align:center!important;
    white-space:nowrap!important;
}
#cuadroDesembolsosAsesor td{
    padding:7px 6px!important;
    background:#fff!important;
    color:#33485A!important;
    border-bottom:1px solid #E2E8ED!important;
    font-size:10px!important;
    line-height:1.25!important;
    text-align:center!important;
    white-space:nowrap!important;
}
#cuadroDesembolsosAsesor tbody tr:nth-child(even) td{background:#F7F9FB!important;}
#cuadroDesembolsosAsesor td.asesor{
    color:#123F63!important;
    font-weight:800!important;
    text-align:left!important;
}
#cuadroDesembolsosAsesor td.total-semana{
    color:#123F63!important;
    font-weight:800!important;
}
#cuadroDesembolsosAsesor tfoot td{
    background:#EAF1F6!important;
    color:#123F63!important;
    border-top:2px solid #123F63!important;
    font-weight:800!important;
}
@media(max-width:600px){
    #cuadroDesembolsosAsesor{
        margin:8px 0!important;
        padding:8px!important;
        border-radius:8px!important;
    }
    #cuadroDesembolsosAsesor h3{font-size:12px!important;margin-bottom:6px!important;}
    #cuadroDesembolsosAsesor p.meta{font-size:10px!important;margin-bottom:8px!important;}
    #cuadroDesembolsosAsesor #bonosTarjetasCompactas{
        grid-template-columns:repeat(2,minmax(0,1fr))!important;
        gap:6px!important;
        margin-bottom:8px!important;
    }
    #cuadroDesembolsosAsesor .bono-card-compacta{
        min-height:54px!important;
        padding:5px!important;
        gap:6px!important;
        border-radius:7px!important;
    }
    #cuadroDesembolsosAsesor .bono-avatar{
        width:36px!important;height:36px!important;
        min-width:36px!important;max-width:36px!important;
        flex:0 0 36px!important;font-size:11px!important;
    }
    #cuadroDesembolsosAsesor .bono-nombre{font-size:9px!important;}
    #cuadroDesembolsosAsesor .bono-monto{font-size:11px!important;}
    #cuadroDesembolsosAsesor .bono-etiqueta{font-size:8px!important;}
    #cuadroDesembolsosAsesor table{min-width:1050px!important;font-size:8px!important;}
    #cuadroDesembolsosAsesor th{padding:5px 4px!important;font-size:8px!important;}
    #cuadroDesembolsosAsesor td{padding:5px 4px!important;font-size:8px!important;}
}

</style>

    <section id="cuadroDesembolsosAsesor" class="desembolsos-panel">

        <h3>CUADRO DE DESEMBOLSOS POR ASESOR · LUNES A SÁBADO</h3>

        <p class="meta">Semana: <b>${rangoTexto}</b> · Asesores: ${gruposOrdenados.length}</p>

<!-- TARJETAS COMPACTAS DE BONOS -->
<div id="bonosTarjetasCompactas">
    <!--BONOS_CARDS-->
</div>

<div class="scroll">

            <table>

                <thead>

                    <tr>

                        <th>ASESOR</th>

                        <th>CLIENTES</th>

                        ${dias.map((d, i) => `<th>${nombresDias[i]}<br>${fechaCorta(d)}</th>`).join("")}

                        <th>TOTAL SEMANAL</th>
                          <th>OPERACIONES</th>
                            <th>DÍAS</th>
                            <th>BONO CONSTANCIA</th>
                            <th>BONO PRODUCCIÓN</th>
                            <th>TOTAL BONO</th>
                            <th>MENSAJE</th>

                    </tr>

                </thead>

                <tbody>`;

 
let totalBonoConstancia = 0;
let totalBonoProduccion = 0;
let totalBonosSemana = 0;

// DATOS PARA LAS TARJETAS COMPACTAS DE BONOS
const tarjetasBonos = [];
    
    gruposOrdenados.forEach(g => {

        const cantidadClientes = g.clientes.size;

        totalClientes += cantidadClientes;

        totalOperaciones += g.operaciones;

 

        const sumaSemanal = g.dias.reduce((s, n) => s + n, 0);

        // ======================================
// BONOS SEMANALES CREDICOMPANY
// ======================================

const diasCumplidos = g.operacionesDias.filter(n => n > 0).length;

// BONO 1: CONSTANCIA Y BONO 2: PRODUCCION
// Importes originales conservados.
const bonoConstanciaCalculado = diasCumplidos === 6 ? 50 : 0;
const tramosProduccion = Math.floor(sumaSemanal / 10000);
const bonoProduccionCalculado = tramosProduccion * 30;

// Validacion de mora solamente para los tres asesores seleccionados.
const asesorClaveBono = normalizarAsesorBonoMora(g.asesor);
const aplicaControlMora = ASESORES_CONTROL_BONOS_MORA.includes(asesorClaveBono);
let moraBonoOK = true;
let detalleControlMora = "NO APLICA";

if(aplicaControlMora) {
    const controlMoraCompartido = window.CREDI_BONOS_MORA || {};
    const lineaBaseCompartida = controlMoraCompartido.lineaBase;
    const moraActualCompartida = controlMoraCompartido.actual || {};
    let baseAsesor = lineaBaseCompartida && lineaBaseCompartida.asesores
        ? lineaBaseCompartida.asesores[asesorClaveBono]
        : null;

    // Si falta la linea base individual, no se autoriza el bono por seguridad.
    if(!baseAsesor) {
        moraBonoOK = false;
        detalleControlMora = "SIN LINEA BASE";
    } else {
        const moraActualAsesor = moraActualCompartida[asesorClaveBono] || { mora1a8: 0, mora9mas: 0 };
        const base1a8 = Number(baseAsesor.mora1a8 || 0);
        const base9mas = Number(baseAsesor.mora9mas || 0);
        const actual1a8 = Number(moraActualAsesor.mora1a8 || 0);
        const actual9mas = Number(moraActualAsesor.mora9mas || 0);
        const aumenta1a8 = actual1a8 > base1a8 + 0.009;
        const aumenta9mas = actual9mas > base9mas + 0.009;
        moraBonoOK = !aumenta1a8 && !aumenta9mas;
        detalleControlMora = moraBonoOK
            ? "MORA CONTROLADA"
            : `BLOQUEADO: ${aumenta1a8 ? "AUMENTO MORA 1-8" : ""}${aumenta1a8 && aumenta9mas ? " Y " : ""}${aumenta9mas ? "AUMENTO MORA 9+" : ""}`;
    }
}

const bonoConstancia = moraBonoOK ? bonoConstanciaCalculado : 0;
const bonoProduccion = moraBonoOK ? bonoProduccionCalculado : 0;
const bonoTotal = bonoConstancia + bonoProduccion;

        // REGISTRAR BONOS PARA LAS TARJETAS VISUALES
tarjetasBonos.push({
    asesor: g.asesor,
    bonoConstancia: bonoConstancia,
    bonoProduccion: bonoProduccion,
    bonoTotal: bonoTotal,
    sumaSemanal: sumaSemanal,
    diasCumplidos: diasCumplidos,
    aplicaControlMora: aplicaControlMora,
    moraBonoOK: moraBonoOK,
    detalleControlMora: detalleControlMora
});
        
        totalBonoConstancia += bonoConstancia;
        totalBonoProduccion += bonoProduccion;
        totalBonosSemana += bonoTotal;

// ======================================
// MENSAJE MOTIVACIONAL DINÁMICO
// ======================================
let mensajeBono = "";

if (bonoTotal > 0) {

    mensajeBono = `🏆 ¡GANASTE S/ ${bonoTotal}!`;

} else if (diasCumplidos === 5) {

    mensajeBono = "🔥 ¡A UN DÍA DE GANAR S/50!";

} else if (diasCumplidos === 4) {

    mensajeBono = "💪 ¡SOLO FALTAN 2 DÍAS!";

} else if (diasCumplidos >= 3) {

    mensajeBono = "🚀 ¡VAS POR BUEN CAMINO!";

} else if (diasCumplidos >= 1) {

    mensajeBono = "⚡ ¡CADA DÍA CUENTA!";

} else {

    mensajeBono = "📈 ¡EMPIEZA TU RACHA!";
}

        g.dias.forEach((n, i) => totalGeneralDias[i] += n);

        html += `

            <tr>

                <td class="asesor">${escapar(g.asesor)}</td>

                <td class="clientes">${String(cantidadClientes).padStart(2, "0")}</td>

                ${g.dias.map(n => `<td class="monto">${formatoSoles(n)}</td>`).join("")}

                <td class="monto total-semana">${formatoSoles(sumaSemanal)}</td>
<td class="operaciones">${g.operaciones}</td>

<td class="operaciones">
${diasCumplidos}/6
</td>

<td class="monto">
S/ ${formatoSoles(bonoConstancia)}
</td>

<td class="monto">
S/ ${formatoSoles(bonoProduccion)}
</td>

<td class="monto total-semana">
S/ ${formatoSoles(bonoTotal)}
</td>

<td style="
    text-align:center;
    font-weight:800;
    color:#123B63;
    white-space:nowrap;
">
${mensajeBono}
</td>

            </tr>`;

    });

 

    const totalGeneral = totalGeneralDias.reduce((s, n) => s + n, 0);

 

    html += `

                </tbody>

                <tfoot>

                    <tr>

                        <td class="asesor">TOTAL GENERAL</td>

                        <td class="clientes">${String(totalClientes).padStart(2, "0")}</td>

                        ${totalGeneralDias.map(n => `<td class="monto">${formatoSoles(n)}</td>`).join("")}

                        <td class="monto">${formatoSoles(totalGeneral)}</td>

                       <td class="operaciones">${totalOperaciones}</td>

<td class="operaciones">—</td>

<td class="monto">
S/ ${formatoSoles(totalBonoConstancia)}
</td>

<td class="monto">
S/ ${formatoSoles(totalBonoProduccion)}
</td>

<td class="monto total-semana">
S/ ${formatoSoles(totalBonosSemana)}
</td>

<td class="operaciones">
🏆 BONOS
</td>

                    </tr>

                </tfoot>

            </table>

        </div>

        ${esAdmin ? `
        <div style="display:flex;justify-content:flex-end;gap:8px;align-items:center;margin:10px 0 2px;flex-wrap:wrap">
            <small id="estadoCierreSemanalMora" style="color:#64748b">
                ${new Date().getDay() === 6
                    ? "Cierre habilitado: puedes guardar la nueva base semanal."
                    : "Cierre bloqueado: disponible exclusivamente los sábados."}
            </small>
            <button type="button"
                id="btnCerrarSemanaBonosMora"
                ${new Date().getDay() !== 6 ? "disabled aria-disabled='true'" : ""}
                onclick="if(typeof window.cerrarSemanaBonosMora === 'function'){window.cerrarSemanaBonosMora();}else{alert('No se cargó la función de cierre semanal. Recargue la aplicación y verifique que el módulo KPI esté actualizado.');}"
                style="background:${new Date().getDay() === 6 ? "#123F63" : "#94a3b8"};color:#fff;border:0;border-radius:8px;padding:9px 14px;font-weight:800;cursor:${new Date().getDay() === 6 ? "pointer" : "not-allowed"};opacity:${new Date().getDay() === 6 ? "1" : ".78"}">
                ${new Date().getDay() === 6 ? "🔒 CERRAR SEMANA Y GUARDAR BASE" : "🔒 CIERRE DISPONIBLE SOLO LOS SÁBADOS"}
            </button>
        </div>

        <div id="panelHistorialBonosMora" style="margin-top:14px">
            ${generarHTMLHistorialBonosMora()}
        </div>
        ` : ""}

    </section>`;

 // ======================================
// GENERAR TARJETAS COMPACTAS DE BONOS
// ======================================
// OBTENER USUARIOS Y SUS FOTOGRAFÍAS
const usuariosBonos = JSON.parse(
    localStorage.getItem("usuarios")
) || [];
const tarjetasBonosHTML = tarjetasBonos
    .slice()
    .sort((a, b) => b.bonoTotal - a.bonoTotal)
    .map(item => {

        const nombre = String(item.asesor || "").trim();

// BUSCAR PERFIL DEL COLABORADOR
const usuarioPerfil = usuariosBonos.find(u =>
    String(u.user || u.usuario || u.nombre || "")
        .trim()
        .toUpperCase() === nombre.toUpperCase()
);

// OBTENER FOTO DEL PERFIL
const foto = usuarioPerfil?.foto || "";

// INICIALES SI NO TIENE FOTO
const iniciales = nombre
    .split(/\s+/)
    .map(p => p.charAt(0))
    .join("")
    .substring(0, 2)
    .toUpperCase();

const tieneBono = item.bonoTotal > 0;

        return `
            <div class="bono-card-compacta ${tieneBono ? "ganado" : ""}">

               <div class="bono-avatar">
    ${
        foto
        ? `<img src="${foto}" alt="${nombre}"
             onerror="this.style.display='none'">`
        : iniciales
    }
</div>

                <div class="bono-info">

                    <div class="bono-nombre">
                        ${escapar(nombre)}
                    </div>

                    <div class="bono-monto">
                        S/ ${formatoSoles(item.bonoTotal)}
                    </div>

                    <div class="bono-etiqueta">
                        ${tieneBono ? "🏆 BONO GANADO" : "BONO EN PROGRESO"}
                    </div>

                </div>

            </div>
        `;
    })
    .join("");

// Insertar tarjetas en el espacio reservado

html = html.replace(
    "<!--BONOS_CARDS-->",
    tarjetasBonosHTML
);

    return html;

}

// ======================================================
// HISTORIAL VISIBLE DE CIERRES SEMANALES DE MORA
// ======================================================

// Estilos compactos para el historial semanal; conserva todas las columnas.
if(!document.getElementById("estilosHistorialMoraSemanal")){
    const estiloHistorial = document.createElement("style");
    estiloHistorial.id = "estilosHistorialMoraSemanal";
    estiloHistorial.textContent = `
        @media(max-width:600px){
            .historial-mora-semanal table { min-width:850px !important; font-size:8px !important; }
            .historial-mora-semanal th,.historial-mora-semanal td {
                padding:3px 2px !important; font-size:7.5px !important; white-space:nowrap;
            }
        }
    `;
    document.head.appendChild(estiloHistorial);
}

function generarHTMLHistorialBonosMora(){

    let historial = [];
    try{
        historial = JSON.parse(localStorage.getItem("bonosMoraHistorial_v1") || "[]");
        if(!Array.isArray(historial)) historial = [];
        // Mostrar todos los cierres semanales guardados, del más reciente al más antiguo.
        historial = historial.slice().sort((a,b) =>
            new Date(b.fechaCierre || 0).getTime() - new Date(a.fechaCierre || 0).getTime()
        );
    }catch(error){
        historial = [];
    }

    const moneda = valor => "S/ " + Number(valor || 0).toLocaleString("es-PE", {
        minimumFractionDigits:2,
        maximumFractionDigits:2
    });

    const fecha = valor => {
        if(!valor) return "—";
        const d = new Date(valor);
        return isNaN(d.getTime()) ? String(valor) : d.toLocaleDateString("es-PE");
    };

    const variacion = valor => {
        const n = Number(valor || 0);
        const signo = n > 0.009 ? "+" : "";
        const color = n > 0.009 ? "#b91c1c" : n < -0.009 ? "#15803d" : "#64748b";
        return `<span style="color:${color};font-weight:800">${signo}${moneda(n)}</span>`;
    };

    // Mostrar únicamente el cierre semanal más reciente.
    // Los cierres anteriores permanecen guardados, pero no ocupan espacio en pantalla.
    const cierres = historial.slice().sort((a,b) =>
        new Date(b.fechaCierre || 0).getTime() - new Date(a.fechaCierre || 0).getTime()
    ).slice(0, 1);

    if(!cierres.length){
        return `
        <div style="border:1px solid #dbe4ee;border-radius:10px;padding:12px;background:#f8fafc">
            <strong style="color:#123F63">📚 HISTORIAL DE MORA SEMANAL</strong>
            <p style="margin:6px 0 0;color:#64748b;font-size:12px">
                Todavía no hay cierres registrados. El historial se completará al realizar el primer cierre oficial.
            </p>
        </div>`;
    }

    const filas = cierres.map(cierre => {
        const asesores = ["TLEON","PCASTILLO","BHUERTA"];
        return asesores.map(asesor => {
            const r = cierre.resultados && cierre.resultados[asesor];
            if(!r) return "";
            const elegible = r.elegibleBonos === true;
            return `
            <tr>
                <td style="font-weight:800;color:#123F63;white-space:nowrap">${asesor}</td>
                <td>${moneda(r.anterior?.mora1a8)}</td>
                <td>${moneda(r.cierre?.mora1a8)}</td>
                <td>${variacion(r.variacion?.mora1a8)}</td>
                <td>${moneda(r.anterior?.mora9mas)}</td>
                <td>${moneda(r.cierre?.mora9mas)}</td>
                <td>${variacion(r.variacion?.mora9mas)}</td>
                <td style="font-weight:800;color:${elegible ? "#15803d" : "#b91c1c"}">${elegible ? "BONOS HABILITADOS" : "AMBOS BLOQUEADOS"}</td>
            </tr>`;
        }).join("");
    }).join("");

    return `
    <div class="historial-mora-semanal" style="border:1px solid #dbe4ee;border-radius:9px;padding:8px;background:#fff">
        <div style="display:flex;justify-content:space-between;gap:6px;align-items:center;flex-wrap:wrap;margin-bottom:6px">
            <strong style="color:#123F63">📚 HISTORIAL DE MORA SEMANAL</strong>
            <span style="font-size:11px;color:#64748b">${cierres.length} cierre(s) registrado(s)</span>
        </div>
        <div style="width:100%;overflow-x:auto;-webkit-overflow-scrolling:touch">
            <table style="width:100%;min-width:850px;border-collapse:collapse;font-size:9px">
                <thead>
                    <tr style="background:#24547b;color:#fff">
                        <th style="padding:5px 3px">ASESOR</th>
                        <th style="padding:5px 3px" colspan="3">MORA 1–8 DÍAS</th>
                        <th style="padding:5px 3px" colspan="3">MORA 9+ DÍAS</th>
                        <th style="padding:5px 3px">ELEGIBILIDAD</th>
                    </tr>
                    <tr style="background:#eaf0f6;color:#123F63">
                        <th style="padding:4px 3px">Cierre ${fecha(cierres[0].fechaCierre)}</th>
                        <th style="padding:4px 3px">Anterior</th>
                        <th style="padding:4px 3px">Cierre</th>
                        <th style="padding:4px 3px">Variación</th>
                        <th style="padding:6px">Anterior</th>
                        <th style="padding:6px">Cierre</th>
                        <th style="padding:6px">Variación</th>
                        <th style="padding:4px 3px">Resultado</th>
                    </tr>
                </thead>
                <tbody>${filas}</tbody>
            </table>
        </div>
        <p style="margin:7px 0 0;color:#64748b;font-size:9px;line-height:1.25">
            Variación positiva = aumentó la mora; negativa = disminuyó; cero = se mantuvo. Un aumento en cualquiera de los dos tramos bloquea ambos bonos.
        </p>
    </div>`;
}

// ======================================================
// CONTROL DE MORA PARA BONOS POR CADA CARGA DE DATA GENERAL
// - Cada carga nueva se registra y compara contra la base del último sábado.
// - Solo la carga del sábado reemplaza la base semanal.
// - Las cargas de domingo a viernes nunca modifican esa base.
// - La misma carga no se registra dos veces aunque se disparen eventos repetidos.
// ======================================================

// Recalcular la mora directamente desde la DATA GENERAL vigente al cerrar.
// Evita registrar un snapshot desactualizado que haya quedado en memoria.
function obtenerMoraActualDesdeDataGeneralParaCierre(){
    let data = [];
    try{
        data = JSON.parse(localStorage.getItem("financiero") || "[]");
    }catch(error){
        console.error("No se pudo leer la DATA GENERAL vigente para el cierre:", error);
        return null;
    }
    if(!Array.isArray(data) || !data.length) return null;

    const normalizar = valor => String(valor ?? "")
        .normalize("NFD").replace(/[\u0300-\u036f]/g, "")
        .toLowerCase().replace(/[^a-z0-9]/g, "");

    const campo = (fila, nombres) => {
        const claves = Object.keys(fila || {});
        for(const nombre of nombres){
            const buscado = normalizar(nombre);
            const clave = claves.find(k => normalizar(k) === buscado);
            if(clave !== undefined) return fila[clave];
        }
        return "";
    };

    const numero = valor => {
        if(typeof valor === "number") return Number.isFinite(valor) ? valor : 0;
        let s = String(valor ?? "").trim().replace(/S\/?/gi, "").replace(/\s/g, "").replace(/[^\d,.-]/g, "");
        if(!s) return 0;
        const coma = s.lastIndexOf(","), punto = s.lastIndexOf(".");
        if(coma !== -1 && punto !== -1){
            s = coma > punto ? s.replace(/\./g, "").replace(",", ".") : s.replace(/,/g, "");
        }else if(coma !== -1){
            s = s.length - coma - 1 === 3 ? s.replace(/,/g, "") : s.replace(",", ".");
        }else if(punto !== -1 && s.length - punto - 1 === 3){
            s = s.replace(/\./g, "");
        }
        const n = Number(s);
        return Number.isFinite(n) ? n : 0;
    };

    const resultado = {
        TLEON:{mora1a8:0,mora9mas:0},
        PCASTILLO:{mora1a8:0,mora9mas:0},
        BHUERTA:{mora1a8:0,mora9mas:0}
    };

    data.forEach(fila => {
        const asesor = String(campo(fila,["Asesor(a)","Asesor"]))
            .normalize("NFD").replace(/[\u0300-\u036f]/g, "")
            .replace(/[^a-zA-Z0-9]/g, "").toUpperCase();
        if(!resultado[asesor]) return;

        const atraso = numero(campo(fila,[
            "Dias de retraso","Días de retraso","Dias atraso","Días atraso",
            "Dias de mora","Días de mora","Atraso"
        ]));
        const estado = String(campo(fila,[
            "Estado Cartera","Estado de Cartera","Estado","Estado del Crédito",
            "Estado Crédito","Situación","Condición"
        ])).normalize("NFD").replace(/[\u0300-\u036f]/g, "").toUpperCase().trim();
        const castigado = estado.includes("CASTIG");
        // La Data General utilizada tiene la columna oficial Saldo Capital.
        const saldo = numero(campo(fila,["Saldo Capital"]));
        if(saldo <= 0) return;

        if(castigado || atraso >= 9){
            resultado[asesor].mora9mas += saldo;
        }else if(atraso >= 1 && atraso <= 8){
            resultado[asesor].mora1a8 += saldo;
        }
    });

    return resultado;
}

function cerrarSemanaBonosMora(automatico = false){

    // Seguridad funcional: el cierre y el guardado de la base solo se permiten los sábados.
    // No se admite ejecución automática ni por eventos de carga de DATA GENERAL.
    if(automatico){
        console.warn("Cierre semanal rechazado: no se permite ejecución automática.");
        return false;
    }

    const hoy = new Date();
    if(hoy.getDay() !== 6){
        alert("Cierre no permitido. La base semanal de mora solo puede guardarse los sábados.");
        return false;
    }

    if(window.esAdmin !== true){
        alert("No tienes permisos para ejecutar el cierre de mora.");
        return false;
    }

    const control = window.CREDI_BONOS_MORA || {};
    const baseSemanal = control.lineaBase;
    const actual = obtenerMoraActualDesdeDataGeneralParaCierre();

    if(!baseSemanal || !baseSemanal.asesores || !actual){
        if(!automatico) alert("No se puede cerrar: falta la base del sábado o la DATA GENERAL vigente.");
        return false;
    }

    // Huella del contenido para evitar cierres repetidos por eventos duplicados.
    let dataTexto = "";
    try{
        dataTexto = JSON.stringify(JSON.parse(localStorage.getItem("financiero") || "[]"));
    }catch(error){
        console.error("No se pudo generar la huella de la DATA GENERAL:", error);
        return false;
    }
    let hash = 2166136261;
    for(let i = 0; i < dataTexto.length; i++){
        hash ^= dataTexto.charCodeAt(i);
        hash = Math.imul(hash, 16777619);
    }
    const huellaCarga = (hash >>> 0).toString(16) + "-" + dataTexto.length;
    const huellaAnterior = localStorage.getItem("bonosMoraUltimaCargaCerradaHash_v1");

    if(huellaCarga === huellaAnterior){
        console.log("Cierre automático omitido: esta DATA GENERAL ya fue cerrada.");
        return false;
    }

    const esSabado = true; // Ya fue validado al inicio de la función.
    const asesores = ["TLEON","PCASTILLO","BHUERTA"];
    const resultados = {};

    // TODAS las cargas se comparan contra la base del último sábado.
    // Solo la carga del sábado reemplaza esa base para la semana siguiente.
    asesores.forEach(asesor => {
        const anterior = baseSemanal.asesores[asesor] || {mora1a8:0,mora9mas:0};
        const vigente = actual[asesor] || {mora1a8:0,mora9mas:0};
        const base1a8 = Number(anterior.mora1a8 || 0);
        const base9mas = Number(anterior.mora9mas || 0);
        const actual1a8 = Number(vigente.mora1a8 || 0);
        const actual9mas = Number(vigente.mora9mas || 0);
        const sube1a8 = actual1a8 > base1a8 + 0.009;
        const sube9mas = actual9mas > base9mas + 0.009;

        resultados[asesor] = {
            anterior:{mora1a8:base1a8,mora9mas:base9mas},
            cierre:{mora1a8:actual1a8,mora9mas:actual9mas},
            variacion:{mora1a8:actual1a8-base1a8,mora9mas:actual9mas-base9mas},
            elegibleBonos:!sube1a8 && !sube9mas,
            estado:(sube1a8 || sube9mas) ? "BLOQUEA AMBOS BONOS" : "MANTIENE/HABILITA BONOS"
        };
    });

    const fechaClave = [hoy.getFullYear(),String(hoy.getMonth()+1).padStart(2,"0"),String(hoy.getDate()).padStart(2,"0")].join("-");
    const resumen = {
        fechaCierre:hoy.toISOString(),
        fechaClave:fechaClave,
        archivoDataGeneral:localStorage.getItem("nombreFinanciero") || "DATA GENERAL",
        comparacionContra:baseSemanal.fechaInicio || baseSemanal.fechaCierre || "BASE SABADO ANTERIOR",
        huellaCarga:huellaCarga,
        tipoCierre:esSabado ? "CIERRE_SEMANAL_SABADO" : "SEGUIMIENTO_CONTRA_BASE_SABADO",
        resultados:resultados
    };

    // Cada nueva carga distinta queda registrada en el historial.
    let historial = [];
    try{
        historial = JSON.parse(localStorage.getItem("bonosMoraHistorial_v1") || "[]");
        if(!Array.isArray(historial)) historial = [];
    }catch(error){
        historial = [];
    }
    // Conservar el historial completo de cierres semanales.
    // Si se vuelve a ejecutar el cierre el mismo sábado, actualizar ese registro.
    const indiceMismoCierre = historial.findIndex(item =>
        item && item.fechaClave === fechaClave && item.tipoCierre === resumen.tipoCierre
    );
    if(indiceMismoCierre >= 0){
        historial[indiceMismoCierre] = resumen;
    }else{
        historial.push(resumen);
    }
    localStorage.setItem("bonosMoraHistorial_v1", JSON.stringify(historial));

    // Solo el sábado establece la nueva base semanal.
    let nuevaBase = baseSemanal;
    if(esSabado){
        nuevaBase = {
            fechaInicio:hoy.toISOString(),
            fechaClave:fechaClave,
            archivoBase:resumen.archivoDataGeneral,
            huellaCarga:huellaCarga,
            asesores:JSON.parse(JSON.stringify(actual))
        };
        localStorage.setItem("bonosMoraLineaBase_v1", JSON.stringify(nuevaBase));
        console.log("Nueva base semanal de mora establecida con la carga del sábado.", nuevaBase);
    }

    // Guardar la huella para que los eventos repetidos de la misma carga no dupliquen el historial.
    localStorage.setItem("bonosMoraUltimaCargaCerradaHash_v1", huellaCarga);
    localStorage.setItem("bonosMoraUltimoCierre_v1", fechaClave);
    localStorage.setItem("bonosMoraActual_v1", JSON.stringify({
        fechaActualizacion:hoy.toISOString(),
        asesores:actual,
        origen:esSabado ? "CIERRE SEMANAL SABADO" : "SEGUIMIENTO CONTRA BASE DEL SABADO"
    }));

    const panelHistorial = document.getElementById("panelHistorialBonosMora");
    if(panelHistorial) panelHistorial.innerHTML = generarHTMLHistorialBonosMora();

    // Mantener como lineaBase la base semanal, no el snapshot diario.
    window.CREDI_BONOS_MORA = {
        actual:JSON.parse(JSON.stringify(actual)),
        lineaBase:nuevaBase
    };

    console.log(automatico ? "CIERRE AUTOMÁTICO POR NUEVA DATA GENERAL:" : "CIERRE DE MORA:", resumen);
    if(!automatico){
        alert("Cierre del sábado guardado. Esta DATA GENERAL es la nueva base semanal.");
    }
    return true;
}

// Exponer la acción para el botón del cuadro semanal.
window.cerrarSemanaBonosMora = cerrarSemanaBonosMora;

// ==========================================
// EXPONER FUNCIONES KPI AL HTML
// ==========================================

window.cargarMetasKPI = cargarMetasKPI;
window.cargarExcelKPI = cargarExcelKPI;
window.cargarMetasCobranza = cargarMetasCobranza;

console.log("✅ FUNCIONES KPI EXPUESTAS:", {
    cargarMetasKPI: typeof window.cargarMetasKPI,
    cargarExcelKPI: typeof window.cargarExcelKPI,
    cargarMetasCobranza: typeof window.cargarMetasCobranza
});
