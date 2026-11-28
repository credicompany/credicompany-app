// EXCEL MEJORADO
function cargarExcel(){

let file=document.getElementById("excelFile").files[0];
if(!file)return alert("Selecciona archivo");

let reader=new FileReader();

reader.onload=function(e){

let data=new Uint8Array(e.target.result);
let workbook=XLSX.read(data,{type:'array'});
let hoja=workbook.Sheets[workbook.SheetNames[0]];
let raw=XLSX.utils.sheet_to_json(hoja,{header:1});

let headerIndex=0;

for(let i=0;i<raw.length;i++){
let row=(raw[i]||[]).join(" ").toLowerCase();
if(row.includes("nombre") && row.includes("producto")){
headerIndex=i;
break;
}
}

let headers=raw[headerIndex];
let dataRows=raw.slice(headerIndex+1);

let json=dataRows.map(r=>{

let obj={
dni:"",
nombre:"",
apellidoPaterno:"",
apellidoMaterno:"",
asesor:"",
cuota:0,
cp:0,
cc:0,
monto:"",
montoDesembolsado:0,
fechaDesembolso:"",
fechaPrimeraCuota:"",
retraso:0,
cuotasVencidas:0,
clasificacion:"",
celular:"",
producto:"",
direccion:"",
distrito:"",

nombreAval:"",
apellidoPAval:"",
apellidoMAval:"",
direccionAval:"",
telefonoAval:""
};

headers.forEach((h,i)=>{
if(!h)return;

let key = h
    .toString()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g,"")
    .replace(/[^\w]/g,"")
    .toLowerCase();

 console.log("HEADER:", h);
console.log("KEY:", key);
    if(
    key === "cp" ||
    key === "cc" ||
    key === "cuota" ||
    key.includes("clasificacion") ||
    key.includes("retraso") ||
    key.includes("asesor")
){
    console.log("🔎 CAMPO DETECTADO:", key, "| VALOR:", val);
}
 let val = r[i] || "";
/* ================= DNI ================= */

if (
    key === "dni" ||
    key.includes("dni")
){

    obj.dni = String(val)
        .replace(/\.0$/,"")
        .trim();

}

/* Si el DNI vino vacío, intentar obtenerlo de cualquier columna que tenga 8 dígitos */

if(!obj.dni){

    headers.forEach((hh,j)=>{

        let valor = String(r[j] || "")
            .replace(/\.0$/,"")
            .trim();

        if(/^\d{8}$/.test(valor)){

            obj.dni = valor;

        }

    });

}
// =====================================
// NOMBRE Y APELLIDOS DEL CLIENTE
// =====================================

if(key.includes("nombreyapellido")){
    obj.nombre = String(val || "").trim();
}

if(key.includes("apellidopaterno")){
    obj.apellidoPaterno = String(val || "").trim();
}

if(key.includes("apellidomaterno")){
    obj.apellidoMaterno = String(val || "").trim();
}

if(key === "nombre"){
    obj.nombre = String(val || "").trim();
}

// NOMBRE AVAL
if(
   key.includes("nombreaval")
){
   obj.nombreAval = val;
}
// =====================================
// ASESOR RESPONSABLE
// =====================================

if(key.includes("asesor")){

    let nombre = String(val || "")
        .toLowerCase()
        .trim();

    nombre = nombre.replace(/\s+/g,"");

    if(nombre.includes("benites")){
        nombre = "ebenites";
    }

    if(nombre.includes("leon")){
        nombre = "tleon";
    }

    if(nombre.includes("huerta")){
        nombre = "bhuerta";
    }

    if(nombre.includes("lopez")){
        nombre = "slopez";
    }

    obj.asesor = nombre;
}
if(key.includes("cuota_mora")) obj.monto=val;
 // =====================================
// MONTO DE CUOTA
// =====================================

if(key === "cuota"){

    let valor = String(val || "")
        .replace(/S\//gi,"")
        .replace(/,/g,"")
        .trim();

    obj.cuota = parseFloat(valor) || 0;
}
 if (
    key.includes("montodesembolsado") ||
    (key.includes("monto") && key.includes("desemb"))
) {

    console.log("VALOR ORIGINAL:", val);
    console.log("TIPO:", typeof val);

    let monto = String(val)
        .replace(/S\//gi, "")
        .replace(/,/g, "")
        .replace(/\s/g, "");

    obj.montoDesembolsado = parseFloat(monto) || 0;

    console.log("CONVERTIDO:", obj.montoDesembolsado);
}
 if(
    key.includes("fechadesembolso") ||
    (key.includes("fecha") && key.includes("desembolso"))
){

    if(typeof val === "number"){

        const fecha = XLSX.SSF.parse_date_code(val);

        obj.fechaDesembolso =
            String(fecha.d).padStart(2,"0") + "/" +
            String(fecha.m).padStart(2,"0") + "/" +
            fecha.y;

    }else{

        obj.fechaDesembolso = val;

    }

}

// =====================================
// FECHA DE PRIMERA CUOTA
// =====================================

if(
    key.includes("fecha") &&
    key.includes("primera") &&
    key.includes("cuota")
){

    if(typeof val === "number"){

        const fecha = XLSX.SSF.parse_date_code(val);

        obj.fechaPrimeraCuota =
            String(fecha.d).padStart(2,"0") + "/" +
            String(fecha.m).padStart(2,"0") + "/" +
            fecha.y;

    }else{

        obj.fechaPrimeraCuota = String(val).trim();

    }

}
 
if(key.includes("saldo") && key.includes("capital") && key.includes("vencido")){
    obj.saldoCapital = parseFloat(val) || 0;
}
if(
   key.includes("diasretraso") ||
   key.includes("díasretraso") ||
   (key.includes("dias") && key.includes("retraso"))
){
   obj.retraso = parseFloat(val) || 0;
}

    // =====================================
// CLASIFICACION DEL CLIENTE
// =====================================

if(key.includes("clasificacion")){

    obj.clasificacion = String(val || "")
        .toUpperCase()
        .trim();

}
    
if(key.includes("cuota") && key.includes("venc")) obj.cuotasVencidas = parseFloat(val)||0; 
 // =====================================
// CP Y CC - CONTROL DE CUOTAS
// =====================================

if(key === "cp"){
    obj.cp = parseInt(val) || 0;
}

if(key === "cc"){
    obj.cc = parseInt(val) || 0;
}
if(key === "cuotasporpagar" ||
   key.includes("cuotasporpagar")){
    obj.cuotasPorPagar =
    parseFloat(val) || 0;
}
if(key.includes("telefono") || key.includes("celular")) obj.celular=val;
if(key.includes("producto")) obj.producto=val;

    // =====================================
// CLASIFICACION DE CARTERA
// =====================================

if(key.includes("clasificacion")){

    obj.clasificacion = String(val || "")
        .toUpperCase()
        .trim();

}
// DIRECCION TITULAR
if(
   key.includes("direccion") &&
   !key.includes("aval")
){
   obj.direccion = val;
}

// DIRECCION AVAL
if(
   key.includes("direccionaval")
){
   obj.direccionAval = val;
}
if(key.includes("distrito")) obj.distrito=val;

if(
key.includes("apellidop.") ||
key.includes("apellidop")
)
obj.apellidoPAval = val;

if(
key.includes("apellidom.") ||
key.includes("apellidom")
)
obj.apellidoMAval = val;

if(
    key.includes("aval") &&
    (
      key.includes("telefono") ||
      key.includes("telelfono") ||
      key.includes("celular")
    )
){
    obj.telefonoAval = val;
}

}); // cierre de headers.forEach
console.log(
    "Cliente:",
    obj.nombre,
    "DNI:",
    obj.dni
);
console.log(
    obj.nombre,
    "Monto:",
    obj.montoDesembolsado
);

 console.log("================================");
console.log("CLIENTE:", obj.nombre);
console.log("FECHA DESEMBOLSO:", obj.fechaDesembolso);
console.log("================================");

 if(!obj.dni){

    console.warn(
        "Cliente sin DNI:",
        obj.nombre,
        obj
    );

}
return obj;
}); // 🔥 GUARDADO REAL
db.ref("cartera")
.set(json)
.then(()=>{

    console.log("✅ Cartera enviada a Firebase");

    // ==========================================
    // SINCRONIZAR MORA DEL KPI
    // ==========================================

    window.dispatchEvent(
        new CustomEvent("carteraActualizadaKPI", {
            detail: {
                totalRegistros: json.length,
                fechaActualizacion: new Date().toISOString()
            }
        })
    );

    console.log("🔄 Aviso enviado al KPI de mora");

    alert("✅ Cartera cargada y sincronizada");

})
.catch(err=>{

    console.error(
        "❌ Error Firebase:",
        err
    );

    alert(
        "❌ Error Firebase: " +
        err.message
    );

});
 
localStorage.setItem("cartera", JSON.stringify(json));
localStorage.setItem("cartera_backup", JSON.stringify(json));
 // ==========================================
// AVISAR ACTUALIZACIÓN DE CARTERA PARA KPI MORA
// ==========================================

window.dispatchEvent(
    new CustomEvent("carteraActualizadaKPI", {
        detail: {
            totalRegistros: json.length,
            fechaActualizacion: new Date().toISOString()
        }
    })
);
// 🔥 RESET DIARIO (LÍNEA 357)
let dataReset = JSON.parse(localStorage.getItem("cartera")) || [];

dataReset.forEach(c=>{
c.pagado_hoy = false;
});

localStorage.setItem("cartera", JSON.stringify(dataReset));

 // =====================================
// ACTUALIZAR COBRANZA PRIORITARIA
// =====================================

if(typeof cargarCobranzaPrioritaria === "function"){
    cargarCobranzaPrioritaria();
}
 
// 🔥 MOSTRAR
filtrarMora(0,1000);
actualizarResumen();
alert("✅ Cartera cargada y guardada correctamente");
};

reader.readAsArrayBuffer(file);
}
