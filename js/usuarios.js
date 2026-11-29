const CLOUD_NAME = "ohmeklhe";
const UPLOAD_PRESET = "credicompany_upload";

// LOGIN
function login(){
let user=usuario.value.trim();
let pass=clave.value.trim();

if(
(user==="admin" && pass==="1234") ||
(user==="operaciones" && pass==="1234")
){

asesor = user.toLowerCase().trim();

window.esAdmin = true;

// CARGAR PERFIL Y FOTO DEL ASESOR
if (typeof cargarPerfilAsesor === "function") {
    cargarPerfilAsesor(asesor);
}

loginDiv.style.display="none";
dashboard.style.display="block";
  document.querySelector(".headerNuevo").style.display="block";
document.querySelector(".resumen").style.display="grid";

if(asesor === "admin"){
    document.getElementById("boxAdmin").style.display="flex";
   document.getElementById("boxCrecimientoCartera").style.display="flex";
    document.getElementById("panelExcel").style.display="block";
    document.getElementById("panelAsesores").style.display="grid";
  renderBotonesAsesores();
    document.getElementById("boxKpiFinanciero").style.display="flex";
    document.getElementById("boxResultadoMensual").style.display="flex";

}else{

    document.getElementById("boxAdmin").style.display="none";
    document.getElementById("boxCrecimientoCartera").style.display="none";
    document.getElementById("boxKpiFinanciero").style.display="none";
    document.getElementById("boxResultadoMensual").style.display="none";

}

  
actualizarResumen();

return;
}

let usuarios=JSON.parse(localStorage.getItem("usuarios"))||[];

let encontrado = usuarios.find(
    u =>
    (u.user || "").toLowerCase().trim() === user.toLowerCase().trim() &&
    (u.pass || "").trim() === pass.trim()
);

if(encontrado){

    asesor = user.toLowerCase().trim();
  document.getElementById("boxCrecimientoCartera").style.display="none";
if(asesor==="ebenites"){

document.getElementById("boxKpiFinanciero").style.display="flex";

document.getElementById("boxResultadoMensual").style.display="flex";

}else{

document.getElementById("boxKpiFinanciero").style.display="none";

document.getElementById("boxResultadoMensual").style.display="none";

}
    nombreAsesor.innerText = asesor;

    cargarPerfilAsesor(asesor);

    loginDiv.style.display="none";
    dashboard.style.display="block";

    document.getElementById("boxAdmin").style.display="none";

    if(asesor === "slopez"){
        document.getElementById("panelAsesores").style.display="grid";
    }else{
        document.getElementById("panelAsesores").style.display="none";
    }

    document.getElementById("panelExcel").style.display="none";

    actualizarResumen();

}else{

    alert("❌ Usuario o clave incorrectos");

}
}
function eliminarUsuarioManual(){

let user = document.getElementById("nuevoUser").value.trim();

if(!user){
alert("Ingrese usuario a eliminar");
return;
}

let usuarios = JSON.parse(localStorage.getItem("usuarios")) || [];

let index = usuarios.findIndex(u => u.user === user);

if(index === -1){
alert("Usuario no encontrado");
return;
}

if(!confirm("¿Eliminar usuario?")) return;

usuarios.splice(index,1);

localStorage.setItem(
    "usuarios",
    JSON.stringify(usuarios)
);

db.ref("usuarios")
.set(usuarios)
.then(()=>{

    console.log(
    "✅ Usuario eliminado Firebase"
    );

})
.catch(err=>{

    console.error(err);

});

renderUsuarios();

alert("✅ Usuario eliminado");
  }

function filtrarMora(min,max){

let lista = document.getElementById("listaClientes");
lista.innerHTML="";
let html = "";
  
let data = JSON.parse(localStorage.getItem("cartera")) || [];
filtroMin = min;
filtroMax = max;
let textoBusqueda =
(document.getElementById("buscarCliente")?.value || "")
.toLowerCase()
.trim();
let filtrados = data.filter(c=>{

if(c.pagado_hoy) return false;

let r = parseFloat(c.retraso)||0;
let coincideBusqueda =

!textoBusqueda ||

(c.nombre || "")
.toLowerCase()
.includes(textoBusqueda)

||

(c.celular || "")
.toString()
.includes(textoBusqueda)

||

(c.direccion || "")
.toLowerCase()
.includes(textoBusqueda);
// 🔥 ADMIN con filtro combinado
if(
asesor === "admin" ||
asesor === "operaciones"
){

    if(filtroAsesor){
        return r>=filtroMin && r<=filtroMax &&
        (c.asesor || "").toLowerCase() === filtroAsesor.toLowerCase();
    }

    return r>=filtroMin &&
r<=filtroMax &&
coincideBusqueda;
}

// 🔥 ASESOR NORMAL
let asesorCliente = (c.asesor || "")
    .toString()
    .toLowerCase()
    .trim();

let asesorActual = (asesor || "")
    .toString()
    .toLowerCase()
    .trim();

// SLOPEZ puede ver toda la cartera
if(asesorActual === "slopez"){
   return r>=filtroMin &&
r<=filtroMax &&
coincideBusqueda;
}

let esMio = asesorCliente === asesorActual;

return r>=filtroMin && r<=filtroMax && esMio;
});

// =====================================
// RESUMEN DE COBRANZA POR TRAMOS
// =====================================

let tramo0 = 0, tramo8 = 0, tramo30 = 0, tramo60 = 0, tramo61 = 0;
let repago0 = 0, repago8 = 0, repago30 = 0, repago60 = 0, repago61 = 0;

filtrados.forEach(c=>{

    let r = parseFloat(c.retraso) || 0;

    // CUOTA_MORA se guarda en c.monto
    let repago = parseFloat(c.monto) || 0;

    if(r === 0){
        tramo0++;
        repago0 += repago;
    }else if(r >= 1 && r <= 8){
        tramo8++;
        repago8 += repago;
    }else if(r >= 9 && r <= 30){
        tramo30++;
        repago30 += repago;
    }else if(r >= 31 && r <= 60){
        tramo60++;
        repago60 += repago;
    }else if(r >= 61){
        tramo61++;
        repago61 += repago;
    }

});

const formatoRepago = valor =>
    Number(valor || 0).toLocaleString("es-PE",{
        minimumFractionDigits:2,
        maximumFractionDigits:2
    });

html+=`
<style>
@media (max-width:768px){
    .resumen-tramos-text{
        color:#123B63 !important;
        font-weight:700;
    }
}
</style>
<div class="item"
style="
    background:#123B63;
    color:white;
    border:none;
    border-radius:12px;
    padding:10px;
    margin-bottom:10px;
">

    <div style="
        font-size:14px;
        font-weight:800;
        margin-bottom:8px;
    ">
        📊 RESUMEN DE COBRANZA
    </div>

    <div class="resumen-tramos-text" style="
        display:grid;
        grid-template-columns:1fr;
        gap:5px;
        font-size:12px;
        line-height:1.4;
    ">

        <div>🟢 <b>0 días</b> — ${tramo0} clientes — S/ ${formatoRepago(repago0)}</div>
        <div>🟢 <b>1–8 días</b> — ${tramo8} clientes — S/ ${formatoRepago(repago8)}</div>
        <div>🟡 <b>9–30 días</b> — ${tramo30} clientes — S/ ${formatoRepago(repago30)}</div>
        <div>🟠 <b>31–60 días</b> — ${tramo60} clientes — S/ ${formatoRepago(repago60)}</div>
        <div>🔴 <b>61+ días</b> — ${tramo61} clientes — S/ ${formatoRepago(repago61)}</div>

    </div>

</div>`;

filtrados.sort((a,b)=>{
    return (b.retraso||0)-(a.retraso||0);
});
console.log("=== VERIFICANDO CARTERA ===");

data.forEach(c=>{
    if(
        c.nombre &&
        c.nombre.toUpperCase().includes("CARRASCAL")
    ){
        console.log(c);
    }
});
filtrados.forEach((c,index)=>{
  const idTarjeta = c.dni + "_" + index;
  console.log(
"Cliente:",
c.nombre,
"DNI:",
c.dni
);
  console.log(
"idCasa:",
"fotoCasa_"+c.dni
);

console.log(
"idNegocio:",
"fotoNegocio_"+c.dni
);
let color="#2ecc71";
if(c.retraso>8) color="#f1c40f";
if(c.retraso>30) color="#e74c3c";
if(c.retraso>60) color="black";

html+=`
<div class="item"
style="
border-left:4px solid ${color};
background:#fff;
border-radius:14px;
padding:10px;
margin-bottom:12px;
box-sizing:border-box;
overflow:hidden;
">

<div style="
display:flex;
flex-direction:column;
gap:8px;
">
<div
style="
font-size:13px;
font-weight:700;
color:#123B63;
line-height:1.2;
cursor:pointer;
"
onclick="verHistorialCliente(
'${c.nombre}',
'${c.celular}'
)">
👤 ${c.nombre}
</div>
<div style="
display:grid;
grid-template-columns:repeat(3,1fr);
gap:6px;
margin-top:8px;
margin-bottom:10px;
">

<button
style="
background:#25D366;
color:white;
border:none;
border-radius:10px;
padding:8px;
font-size:12px;
font-weight:700;
"
onclick='enviarCobranzaDesdeLista(
"${encodeURIComponent(c.nombre)}",
"${c.celular}",
"${c.retraso}",
"${c.monto}"
);return false;'>
💬 WhatsApp
</button>

<button
style="
background:#2563EB;
color:white;
border:none;
border-radius:10px;
padding:8px;
font-size:12px;
font-weight:700;
"
onclick="window.location.href='tel:${c.celular}'">
📞 Llamar
</button>

<button
style="
background:#F59E0B;
color:white;
border:none;
border-radius:10px;
padding:8px;
font-size:12px;
font-weight:700;
"
onclick="abrirGestion('${c.nombre}','${c.celular}')">
📝 Gestión
</button>

</div>
<div
style="
display:grid;
grid-template-columns:1fr 1fr;
gap:8px;
margin-top:8px;
margin-bottom:8px;
">

<div
style="
width:100%;
background:#F8FAFC;
border:1px solid #E5EAF1;
border-radius:12px;
padding:6px 8px;
min-height:58px;
display:flex;
flex-direction:column;
justify-content:center;
">

<div
style="
font-size:12px;
line-height:1.3;
white-space:normal;
font-weight:700;
color:#64748B;
text-transform:uppercase;
letter-spacing:.8px;
">
Cuota_Mora
</div>

<div
style="
font-size:13px;
font-weight:800;
margin-top:2px;
line-height:1.1;
">
S/${parseFloat(c.monto || 0).toLocaleString()}
</div>

</div>

<div
style="
width:100%;
background:#F8FAFC;
border:1px solid #E5EAF1;
border-radius:14px;
padding:12px;
">

<div
style="
font-size:10px;
font-weight:700;
color:#64748B;
text-transform:uppercase;
letter-spacing:.8px;
line-height:1.3;
white-space:normal;
">
Monto Desembolsado
</div>

<div
style="
font-size:13px;
font-weight:800;
color:#2563EB;
margin-top:6px;
">
S/${parseFloat(c.montoDesembolsado || 0).toLocaleString()}
</div>

</div>

</div>
<div
style="
width:100%;
background:#F8FAFC;
border:1px solid #E5EAF1;
border-radius:14px;
padding:6px 8px;
">

<div
style="
font-size:10px;
font-weight:700;
color:#64748B;
text-transform:uppercase;
letter-spacing:.8px;
">
Fecha Desembolso
</div>

<div
style="
font-size:13px;
font-weight:700;
color:#0F766E;
margin-top:2px;
">
${c.fechaDesembolso || "-"}
</div>

</div>
<div style="
margin-top:8px;
">

<div style="
display:grid;

grid-template-columns:repeat(3,1fr);
gap:6px;
margin-top:8px;
margin-bottom:8px;
">

<div style="
background:#F8FAFC;
border:1px solid #E5EAF1;
border-radius:14px;
padding:8px;
text-align:center;
">

<div style="
font-size:13px;
font-weight:800;
color:${color};
">
${parseInt(c.retraso || 0)}
</div>

<div style="
font-size:11px;
font-weight:700;
color:#64748B;
margin-top:4px;
">
DÍAS
</div>

</div>

<div style="
background:#F8FAFC;
border:1px solid #E5EAF1;
border-radius:14px;
padding:6px;
text-align:center;
">

<div style="
font-size:13px;
font-weight:800;
color:#EF4444;
">
${c.cuotasVencidas || 0}
</div>

<div style="
font-size:10px;
font-weight:700;
color:#64748B;
margin-top:4px;
">
VENCIDAS
</div>

</div>

<div style="
background:#F8FAFC;
border:1px solid #E5EAF1;
border-radius:14px;
padding:6px;
text-align:center;
">

<div style="
font-size:13px;
font-weight:800;
color:#2563EB;
">
${c.cuotasPorPagar || 0}
</div>

<div style="
font-size:11px;
font-weight:700;
color:#64748B;
margin-top:4px;
">
P/PAGAR
</div>

</div>
</div>
</div>
<div style="
margin-top:8px;
">
<div style="
margin-top:16px;
display:grid;
grid-template-columns:1fr 1fr;
gap:8px;
align-items:start;
">
<div>
<div style="
font-size:11px;
color:#64748B;
font-weight:700;
text-transform:uppercase;
">
👤 Asesor
</div>

<div style="
font-size:13px;
font-weight:700;
color:#123B63;
">
${(c.asesor || "").toUpperCase()}
</div>
</div>

<div>
<div style="
font-size:11px;
color:#64748B;
font-weight:700;
text-transform:uppercase;
">
📞 Celular
</div>

<div style="
font-size:13px;
font-weight:700;
">
<a href="#"
onclick='enviarCobranzaDesdeLista(
"${encodeURIComponent(c.nombre)}",
"${c.celular}",
"${c.retraso}",
"${c.monto}"
); return false;'
style="
color:#16A34A;
text-decoration:none;
font-weight:700;
">
${c.celular}
</a>
</div>
</div>
<div>
<div style="
font-size:11px;
color:#64748B;
font-weight:700;
text-transform:uppercase;
">
🆔 DNI
</div>

<div style="
font-size:13px;
font-weight:700;
color:#334155;
">
${c.dni || "-"}
</div>
</div>
<div>
<div style="
font-size:11px;
color:#64748B;
font-weight:700;
text-transform:uppercase;
">
📦 Producto
</div>

<div style="
font-size:14px;
font-weight:700;
color:#334155;
">
${c.producto}
</div>
</div>

<div style="
grid-column:1 / span 2;
">
<div style="
font-size:11px;
color:#64748B;
font-weight:700;
text-transform:uppercase;
">
📍 Dirección
</div>

<div style="
font-size:13px;
line-height:1.4;
color:#334155;
">
${c.direccion}
</div>
</div>

<div>
<div style="
font-size:11px;
color:#64748B;
font-weight:700;
text-transform:uppercase;
">
🏙 Distrito
</div>

<div style="
font-size:13px;
font-weight:700;
color:#334155;
">
${c.distrito}
</div>
</div>

</div>
<div style="
margin-top:14px;
background:#F8FAFC;
border:1px solid #E5EAF1;
border-radius:14px;
padding:12px;
">

<div style="
font-size:13px;
font-weight:700;
color:#123B63;
margin-bottom:10px;
">
🏠 EVIDENCIAS
</div>

<div style="
display:grid;
grid-template-columns:1fr 1fr;
gap:10px;
">

<div style="
border:1px dashed #CBD5E1;
border-radius:12px;
padding:10px;
text-align:center;
">

<div style="font-size:22px;">🏡</div>

<div style="
font-size:12px;
font-weight:700;
margin-top:6px;
">
CASA
</div>

<div 
id="fotoCasa_${idTarjeta}">
<button
style="
margin-top:8px;
background:#16A34A;
color:white;
border:none;
border-radius:10px;
padding:8px;
font-size:12px;
"
onclick="subirFoto('casa','${c.dni}','${idTarjeta}')">
📷 Agregar
</button>
</div>

</div>

<div style="
border:1px dashed #CBD5E1;
border-radius:12px;
padding:10px;
text-align:center;
">

<div style="font-size:22px;">🏪</div>

<div style="
font-size:12px;
font-weight:700;
margin-top:6px;
">
NEGOCIO
</div>

<div
id="fotoNegocio_${idTarjeta}">
<button
style="
margin-top:8px;
background:#2563EB;
color:white;
border:none;
border-radius:10px;
padding:8px;
font-size:12px;
"
onclick="subirFoto('negocio','${c.dni}','${idTarjeta}')">
📷 Agregar
</button>
</div>

</div>

</div>

</div>
<div style="
    margin-top:10px;
    border:1px dashed #CBD5E1;
    border-radius:12px;
    padding:10px;
    text-align:center;
">

    <div style="
        font-size:22px;
    ">
        🪪
    </div>

    <div style="
        font-size:12px;
        font-weight:700;
        margin-top:6px;
    ">
        DOCUMENTO DNI
    </div>

    <div id="documentoDNI_${idTarjeta}">
        <button
            style="
                margin-top:8px;
                background:#123B63;
                color:white;
                border:none;
                border-radius:10px;
                padding:8px;
                font-size:12px;
                cursor:pointer;
            "
            onclick="subirDNI('${c.dni}','${idTarjeta}')"
        >
            📄 Agregar DNI
        </button>
    </div>

</div>


${c.nombreAval ? `

<div style="height:12px;"></div>

<div style="
background:#F8FAFC;
padding:8px;
border-radius:14px;
margin-top:16px;
">

<b>👥 AVAL</b><br>

👤 ${c.nombreAval}
${c.apellidoPAval}
${c.apellidoMAval}<br>

📞 <a href="#"
onclick='enviarCobranzaAval(
"${encodeURIComponent(c.nombreAval)}",
"${c.telefonoAval}",
"${encodeURIComponent(c.nombre)}",
"${c.retraso}",
"${c.monto}"
); return false;'
style="color:#25D366;font-weight:bold;text-decoration:none;">
${c.telefonoAval}
</a><br>

📍 ${c.direccionAval}

</div>

` : ""}

<div style="clear:both;"></div>

</div>

<div
style="
margin-top:20px;
padding-top:18px;
border-top:1px solid #E5EAF1;
">

</div>

</div>

</div>`;
});
  
const fragment = document.createRange().createContextualFragment(html);

lista.replaceChildren(fragment);

filtrados.forEach((c,index)=>{

const idTarjeta = c.dni + "_" + index;

cargarFotosCliente(
    c.dni,
    idTarjeta
);

});
  
}
function filtrarPorAsesor(nombreAsesor){
    filtroAsesor = nombreAsesor;
    filtrarMora(filtroMin, filtroMax);
}

function resetFiltros(){
    filtroAsesor = "";
    filtroMin = 0;
    filtroMax = 1000;
    filtrarMora(0,1000);
}

function crearUsuario(){

  let user = nuevoUser.value.trim();
  let pass = nuevoPass.value.trim();
  let nombre = nuevoNombre.value.trim();
  let foto = nuevoFoto.value.trim();

  if(!user || !pass){
    return alert("Completar usuario y clave");
  }

  let usuarios =
    JSON.parse(localStorage.getItem("usuarios")) || [];

  if(usuarios.find(
    u => (u.user || "").toLowerCase().trim() ===
         user.toLowerCase().trim()
  )){
    return alert("El usuario ya existe");
  }

  usuarios.push({
    user: user.toLowerCase().trim(),
    pass: pass,
    nombre: nombre,
    foto: foto
  });

  localStorage.setItem(
    "usuarios",
    JSON.stringify(usuarios)
  );

  db.ref("usuarios")
    .set(usuarios)
    .then(()=>{

      console.log("✅ Usuarios sincronizados");

      nuevoUser.value = "";
      nuevoPass.value = "";
      nuevoNombre.value = "";
      nuevoFoto.value = "";

      const archivo =
        document.getElementById("archivoFotoUsuario");

      if(archivo){
        archivo.value = "";
      }

      const preview =
        document.getElementById("previewFotoUsuario");

      if(preview){
        preview.innerHTML = "";
        preview.style.display = "none";
      }

      renderUsuarios();

      alert("✅ Usuario creado correctamente");

    })
    .catch(err=>{

      console.error(
        "❌ Error usuarios:",
        err
      );

      alert("❌ Error al guardar usuario");

    });
}
async function subirFotoUsuario(){

  const input = document.getElementById("archivoFotoUsuario");
  const archivo = input.files[0];

  if(!archivo) return;

  try{

    console.log("📷 Subiendo foto del usuario...");

    const archivoComprimido = await comprimirImagen(archivo);

    const formData = new FormData();

    formData.append(
      "file",
      archivoComprimido,
      "foto_usuario.jpg"
    );

    formData.append(
      "upload_preset",
      UPLOAD_PRESET
    );

    const respuesta = await fetch(
      `https://api.cloudinary.com/v1_1/${CLOUD_NAME}/image/upload`,
      {
        method:"POST",
        body:formData
      }
    );

    const datos = await respuesta.json();

    if(!datos.secure_url){
      console.error(datos);
      alert("❌ No se pudo subir la foto");
      return;
    }

    // Guardar URL de Cloudinary
    document.getElementById("nuevoFoto").value =
      datos.secure_url;

    // Mostrar vista previa
    const preview =
      document.getElementById("previewFotoUsuario");

    preview.innerHTML = `
      <img
        src="${datos.secure_url}"
        style="
          width:90px;
          height:90px;
          object-fit:cover;
          border-radius:50%;
          border:3px solid #198754;
        "
      >
    `;

    preview.style.display = "block";

    console.log("✅ Foto subida:", datos.secure_url);

  }catch(error){

    console.error("❌ Error subiendo foto:",error);

    alert("❌ Error al subir la foto");
  }
}
function renderUsuarios(){
let lista=listaUsuarios;
let usuarios=JSON.parse(localStorage.getItem("usuarios"))||[];

lista.innerHTML="";
usuarios.forEach(u=>{
lista.innerHTML+=`<div class="item">${u.user}</div>`;
});
}
// ==========================================
// GENERAR BOTONES DE ASESORES
// ==========================================
function renderBotonesAsesores(){

    const contenedor =
        document.getElementById("listaBotonesAsesores");

    if(!contenedor) return;

    let usuarios =
        JSON.parse(
            localStorage.getItem("usuarios")
        ) || [];

    // ==========================================
    // ASEGURAR QUE EDGAR BENITES APAREZCA
    // ==========================================

    const existeEdgar = usuarios.some(u =>
        (u.user || "").toLowerCase().trim() === "ebenites"
    );

    if(!existeEdgar){

        usuarios.unshift({
            user: "ebenites",
            nombre: "Edgar Benites",
            pass: "",
            foto: ""
        });

    }

    contenedor.innerHTML = "";

    // ==========================================
    // CUADRÍCULA
    // ==========================================

    contenedor.style.display = "grid";
    contenedor.style.gridTemplateColumns =
        "repeat(3, minmax(0, 1fr))";
    contenedor.style.gap = "8px";
    contenedor.style.width = "100%";
    contenedor.style.boxSizing = "border-box";


    // ==========================================
    // BOTÓN TEAM CREDICOMPANY
    // ==========================================

    const botonTeam =
        document.createElement("button");

    botonTeam.className = "btn-verde";

    botonTeam.style.width = "100%";
    botonTeam.style.height = "52px";
    botonTeam.style.minWidth = "0";
    botonTeam.style.padding = "6px";
    botonTeam.style.fontSize = "12px";
    botonTeam.style.lineHeight = "1.15";
    botonTeam.style.borderRadius = "12px";
    botonTeam.style.boxSizing = "border-box";
    botonTeam.style.whiteSpace = "normal";
    botonTeam.style.overflow = "hidden";

    botonTeam.innerHTML =
        "🏆 Team Credicompany";

    botonTeam.onclick = function(){

        resetFiltros();

    };

    contenedor.appendChild(botonTeam);


    // ==========================================
    // BOTONES DE ASESORES
    // ==========================================

    usuarios.forEach(u => {

        const user =
            (u.user || "").toLowerCase().trim();

        if(!user) return;


        const boton =
            document.createElement("button");

        boton.className = "btn-verde";

        boton.style.width = "100%";
        boton.style.height = "52px";
        boton.style.minWidth = "0";
        boton.style.padding = "6px";
        boton.style.fontSize = "12px";
        boton.style.lineHeight = "1.15";
        boton.style.borderRadius = "12px";
        boton.style.boxSizing = "border-box";
        boton.style.whiteSpace = "normal";
        boton.style.overflow = "hidden";


        // ======================================
        // NOMBRE MOSTRADO
        // ======================================

        let nombreMostrar =
            u.nombre || user;

        // Nombre específico de Edgar
        if(user === "ebenites"){
            nombreMostrar = "Edgar Benites";
        }


        boton.innerHTML =
            "👤 " + nombreMostrar;


        // ======================================
        // FILTRAR CARTERA
        // ======================================

        boton.onclick = function(){

            filtrarPorAsesor(user);

        };


        contenedor.appendChild(boton);

    });

}

function verTodosClientes(){

// Mostrar toda la cartera
filtrarMora(0,1000);
cargarResumen();
console.log("Vista general activada");

}
async function subirFoto(tipo,dni,idTarjeta){

try{

const input=document.createElement("input");
input.type="file";
input.accept="image/*";
input.capture="environment";

input.onchange=async()=>{

const archivo=input.files[0];

if(!archivo)return;

const archivoComprimido = await comprimirImagen(archivo);

const formData=new FormData();

formData.append("file", archivoComprimido, "evidencia.jpg");
formData.append("upload_preset",UPLOAD_PRESET);

const respuesta=await fetch(
`https://api.cloudinary.com/v1_1/${CLOUD_NAME}/image/upload`,
{
method:"POST",
body:formData
}
);

const datos=await respuesta.json();

if(!datos.secure_url){
alert("Error al subir imagen");
return;
}

// Guardar Firebase
await db.ref("evidencias/"+dni+"/"+tipo).set({
url:datos.secure_url,
fecha:new Date().toLocaleString()
});

// ACTUALIZAR TODAS LAS TARJETAS DEL MISMO DNI
const selector =
tipo==="casa"
? `[id^="fotoCasa_${dni}_"]`
: `[id^="fotoNegocio_${dni}_"]`;

const contenedores=document.querySelectorAll(selector);

contenedores.forEach(contenedor=>{

const idActual=contenedor.id
.replace("fotoCasa_","")
.replace("fotoNegocio_","");

contenedor.innerHTML=`

<img
src="${datos.secure_url}"
style="
width:100%;
height:120px;
object-fit:cover;
border-radius:10px;
cursor:pointer;
margin-bottom:8px;
"
onclick="window.open('${datos.secure_url}','_blank')">

<button
class="btnCambiarFoto"
onclick="subirFoto('${tipo}','${dni}','${idActual}')">
📷 Cambiar foto
</button>

`;

});

alert("✅ Foto guardada correctamente");

};

input.click();

}catch(error){

console.error(error);
alert("Error al subir imagen");

}

}

async function cargarFotosCliente(dni,idTarjeta){

try{

const snap = await db.ref("evidencias/"+dni).once("value");

if(!snap.exists()) return;

const evidencias = snap.val();

["casa","negocio"].forEach(tipo=>{

if(!evidencias[tipo]) return;

const contenedor =
document.getElementById(
(tipo==="casa" ? "fotoCasa_" : "fotoNegocio_") + idTarjeta
);

if(!contenedor) return;

contenedor.innerHTML = `

<img
src="${evidencias[tipo].url}"
style="
width:100%;
height:120px;
object-fit:cover;
border-radius:10px;
cursor:pointer;
margin-bottom:8px;
"
onclick="window.open('${evidencias[tipo].url}','_blank')">

<button
class="btnCambiarFoto"
onclick="subirFoto('${tipo}','${dni}','${idTarjeta}')">
📷 Cambiar foto
</button>

`;

});

}catch(error){

console.error(
"Error cargando evidencias:",
error
);

}

}
// ======================================
// SUBIR DNI DEL CLIENTE
// ======================================
async function subirDNI(dni, idTarjeta){

    try{

        const input = document.createElement("input");

        input.type = "file";
        input.accept = "image/*";
        input.capture = "environment";

        input.onchange = async ()=>{

            const archivo = input.files[0];

            if(!archivo) return;

            const archivoComprimido =
                await comprimirImagen(archivo);

            const formData = new FormData();

            formData.append(
                "file",
                archivoComprimido,
                "dni.jpg"
            );

            formData.append(
                "upload_preset",
                UPLOAD_PRESET
            );

            const respuesta = await fetch(
                `https://api.cloudinary.com/v1_1/${CLOUD_NAME}/image/upload`,
                {
                    method:"POST",
                    body:formData
                }
            );

            const datos = await respuesta.json();

            if(!datos.secure_url){

                alert("❌ Error al subir el DNI");
                return;

            }

            // Guardar DNI en Firebase
            await db.ref("documentos/"+dni+"/dni").set({

                url: datos.secure_url,
                fecha: new Date().toLocaleString()

            });

            // Mostrar DNI cargado
            const contenedor =
                document.getElementById(
                    "documentoDNI_"+idTarjeta
                );

            if(contenedor){

                contenedor.innerHTML = `

                    <a
                        href="${datos.secure_url}"
                        target="_blank"
                        style="
                            display:block;
                            margin-top:8px;
                            color:#2563EB;
                            font-weight:700;
                            text-decoration:none;
                        "
                    >
                        📄 Ver DNI cargado
                    </a>

                    <button
                        class="btnCambiarFoto"
                        onclick="subirDNI('${dni}','${idTarjeta}')"
                    >
                        🔄 Cambiar DNI
                    </button>

                `;

            }

            alert("✅ DNI guardado correctamente");

        };

        input.click();

    }catch(error){

        console.error(
            "❌ Error subiendo DNI:",
            error
        );

        alert("❌ No se pudo guardar el DNI");

    }

}

// =========================================
// COMPRIMIR IMAGEN ANTES DE SUBIR
// =========================================
function comprimirImagen(file){

return new Promise((resolve)=>{

const reader = new FileReader();

reader.onload = function(e){

const img = new Image();

img.onload = function(){

const canvas = document.createElement("canvas");

const MAX_WIDTH = 1280;

let width = img.width;
let height = img.height;

if(width > MAX_WIDTH){

height = height * (MAX_WIDTH / width);
width = MAX_WIDTH;

}

canvas.width = width;
canvas.height = height;

const ctx = canvas.getContext("2d");

ctx.drawImage(img,0,0,width,height);

canvas.toBlob(function(blob){

resolve(blob);

},"image/jpeg",0.75);

};

img.src = e.target.result;

};

reader.readAsDataURL(file);

});

}
