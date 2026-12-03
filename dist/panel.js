"use strict";

const $ = id=>document.getElementById(id);
const departamentos = [...new Set(datos.empleados.map(p=>p.departamento))].sort((a,b)=>a.localeCompare(b,"es"));
const nombres = {"Atención al Cliente":"At. Cliente",Comercial:"Ventas","Recursos Humanos":"RR. HH."};
const siglas = {"Atención al Cliente":"AC",Comercial:"VEN",Finanzas:"FIN",Logística:"LOG",Operaciones:"OPE","Recursos Humanos":"RH",Tecnología:"TEC"};
const colores = ["#783d78","#156b65","#8e5219","#4a659c","#356a3e","#a64059","#405a73"];
const color = d=>colores[departamentos.indexOf(d)];
const nf = new Intl.NumberFormat("es-ES",{useGrouping:"always"});
const n = v=>nf.format(v);
const nombre = d=>nombres[d] || d;
const nombreArea = d=>d ? nombre(d) : "Todas las áreas";
const fecha = iso=>iso.slice(8,10)+"/"+iso.slice(5,7);
let seleccion = null;
let resultado;

function tag(tipo,texto,clase) {
  const objeto=document.createElement(tipo);
  if (texto!==undefined) objeto.textContent=texto;
  if (clase) objeto.className=clase;
  return objeto;
}
function grafico(tipo,atributos,texto) {
  const nodo = document.createElementNS("http://www.w3.org/2000/svg",tipo);
  for (const [k,v] of Object.entries(atributos)) nodo.setAttribute(k,v);
  if (texto!==undefined) nodo.textContent=texto;
  return nodo;
}
function opcion(valor,texto) {
  const nodo=tag("option",texto);
  nodo.value=valor;
  return nodo;
}
function boton(texto,accion,clase) {
  const nodo=tag("button",texto,clase);
  nodo.type="button";
  nodo.addEventListener("click",accion);
  return nodo;
}
function filtros() {
  return {origen:$("origen").value,destino:$("destino").value,modo:$("vinculos").value,
    desde:Number($("desde").value),hasta:Number($("hasta").value),metrica:$("metrica").value};
}
function elegirCruce(a,b) {
  $("origen").value=a;
  $("destino").value=b;
  seleccion=null;
  actualizar();
}
function filaVacia(columnas,texto) {
  const fila=tag("tr"), celda=tag("td",texto,"vacio");
  celda.colSpan=columnas;
  fila.append(celda);
  return fila;
}
function pintarRanking() {
  const filas=resultado.ranking.map(r=>{
    const fila=tag("tr");
    fila.classList.toggle("seleccionado",r.persona.id===seleccion);
    const celda=tag("td");
    const elegir=boton(r.persona.nombre,()=>{
      seleccion=r.persona.id;
      pintarSeleccion();
      $("nombre-perfil").focus();
    },"rank-name");
    elegir.setAttribute("aria-label","Explorar a "+r.persona.nombre);
    celda.append(elegir,tag("small",nombre(r.persona.departamento)));
    fila.append(celda,tag("td",n(r.contactos.length),"num"),tag("td",n(r.externas.size),"num"),
      tag("td",n(r.mensajes),"num"));
    return fila;
  });
  $("ranking").replaceChildren(...(filas.length?filas:[filaVacia(4,"Sin actividad con estos filtros.")]));
}
function pintarTendencia(perfil) {
  const {desde,hasta}=filtros();
  const serie=resultado.tendencia;
  const dePersona=serie.map((_,i)=>perfil
    ? perfil.contactos.reduce((s,c)=>s+c.semanas[i][0]+c.semanas[i][1],0) : 0);
  const max=Math.max(1,...serie);
  const alto=Math.ceil(max/4)*4;
  const ancho=468, x0=45, y0=164, yTop=21;
  const x=i=>serie.length===1 ? (x0+ancho-12)/2 : x0+(ancho-12-x0)*i/(serie.length-1);
  const y=v=>y0-(y0-yTop)*v/alto;
  const svg=grafico("svg",{viewBox:"0 0 468 195",role:"img","aria-label":"Serie semanal de mensajes del cruce y de la persona seleccionada"});
  for(let i=0;i<=4;i++){
    const valor=alto*i/4, linea=y(valor);
    svg.append(grafico("line",{x1:x0,y1:linea,x2:ancho-10,y2:linea,stroke:"#dce8e9"}),
      grafico("text",{x:x0-6,y:linea+4,"text-anchor":"end"},n(valor)));
  }
  const ambos=[[serie,"#08796a"],[dePersona,"#a64059"]];
  for(const [valores,tono] of ambos){
    svg.append(grafico("polyline",{points:valores.map((v,i)=>x(i)+","+y(v)).join(" "),
      fill:"none",stroke:tono,"stroke-width":3,"stroke-linejoin":"round"}));
    valores.forEach((v,i)=>{
      const punto=grafico("circle",{cx:x(i),cy:y(v),r:4,fill:tono});
      punto.append(grafico("title",{},fecha(datos.semanas[desde+i])+" · "+n(v)+" mensajes"));
      svg.append(punto);
    });
  }
  datos.semanas.slice(desde,hasta+1).forEach((iso,i)=>{
    svg.append(grafico("text",{x:x(i),y:185,"text-anchor":"middle"},fecha(iso)));
  });
  const leyenda=tag("div",undefined,"serie-valores");
  for(const [texto,tono] of [["Total del cruce","#08796a"],[perfil?.persona.nombre || "Persona seleccionada","#a64059"]]){
    const item=tag("span",texto);
    item.style.borderLeft="4px solid "+tono;
    leyenda.append(item);
  }
  const valores=tag("div",undefined,"serie-valores");
  serie.forEach((total,i)=>valores.append(tag("span",fecha(datos.semanas[desde+i])+" · "+n(total)+(perfil?" / "+n(dePersona[i]):""))));
  $("tendencia").replaceChildren(svg,leyenda,valores);
}
function conectar(persona,actual) {
  elegirCruce(persona.departamento,actual.departamento);
  seleccion=persona.id;
  pintarSeleccion();
  $("nombre-perfil").focus();
}
function pintarPersona(perfil) {
  const empleado=perfil?.persona;
  $("nombre-perfil").textContent=empleado ? empleado.nombre : "Red de la persona seleccionada";
  $("subperfil").textContent=perfil ? nombre(empleado.departamento)+" · "+n(perfil.contactos.length)+" contactos en el cruce" : "Sin personas para explorar en este cruce.";
  const contactos=perfil ? [...perfil.contactos].sort((a,b)=>b.total-a.total || a.persona.id.localeCompare(b.persona.id)) : [];
  $("contactos").replaceChildren(...(contactos.length ? contactos.map(c=>{
    const fila=tag("tr"), celda=tag("td");
    celda.append(boton(c.persona.nombre,()=>conectar(c.persona,empleado),"rank-name"));
    fila.append(celda,tag("td",nombre(c.persona.departamento)),tag("td",n(c.enviados),"num"),tag("td",n(c.recibidos),"num"));
    return fila;
  }):[filaVacia(4,"Sin contactos para mostrar.")]));
  const contenedor=$("grafo");
  if (!empleado) {
    contenedor.replaceChildren(tag("p","Selecciona otro cruce o periodo.","vacio"));
    return;
  }
  const seleccionados=contactos.slice(0,16);
  const svg=grafico("svg",{viewBox:"0 0 100 100",preserveAspectRatio:"none","aria-hidden":"true"});
  const centro=tag("span",empleado.nombre,"nodo centro");
  const ubicar=(el,x,y,d)=>{
    el.style.left=x+"%";
    el.style.top=y+"%";
    el.style.background=color(d);
  };
  ubicar(centro,50,50,empleado.departamento);
  const nodos=seleccionados.map((c,i)=>{
    const angulo=i*2*Math.PI/seleccionados.length-Math.PI/2;
    const x=50+41*Math.cos(angulo),y=50+40*Math.sin(angulo);
    svg.append(grafico("line",{x1:50,y1:50,x2:x,y2:y,stroke:color(c.persona.departamento),
      "stroke-opacity":.43,"stroke-width":Math.min(4,1+Math.sqrt(c.total)/2),"vector-effect":"non-scaling-stroke"}));
    const nodo=boton(c.persona.id,()=>conectar(c.persona,empleado),"nodo");
    nodo.title=c.persona.nombre+" · "+nombre(c.persona.departamento)+" · "+n(c.total)+" mensajes";
    nodo.setAttribute("aria-label","Explorar a "+nodo.title);
    ubicar(nodo,x,y,c.persona.departamento);
    return nodo;
  });
  if(contactos.length>seleccionados.length) $("subperfil").textContent+=" · El grafo muestra los 16 contactos con más mensajes. La tabla muestra todos.";
  contenedor.replaceChildren(svg,centro,...nodos);
}
function pintarBarras(perfil) {
  $("contexto-barras").textContent=perfil ? "Personas distintas con las que "+perfil.persona.nombre+" interactuó en el periodo y tipo de vínculo elegidos. Incluye todos los destinos." : "Selecciona una persona para ver su alcance por área.";
  if(!perfil){$("barras").replaceChildren();return;}
  const f=filtros();
  const todos=analizar(datos,{...f,origen:perfil.persona.departamento,destino:""}).ranking
    .find(r=>r.persona.id===perfil.persona.id);
  const grupos=new Map(departamentos.map(d=>[d,0]));
  for(const c of todos?.contactos || []) {
    const d=c.persona.departamento;
    grupos.set(d,grupos.get(d)+1);
  }
  const max=Math.max(1,...grupos.values());
  const barras=[...grupos].sort((a,b)=>b[1]-a[1]).map(([d,v])=>{
    const barra=tag("div",undefined,"bar"), pista=tag("div",undefined,"pista");
    const rotulo=tag("div",undefined,"bar-text"), relleno=tag("span");
    rotulo.append(tag("span",nombre(d)+(d===perfil.persona.departamento?" · propia":"")),tag("strong",n(v)));
    relleno.style.width=100*v/max+"%";
    relleno.style.background=color(d);
    pista.append(relleno);
    barra.append(rotulo,pista);
    return barra;
  });
  $("barras").replaceChildren(...barras);
}
function pintarMatriz(f) {
  const head=tag("thead"), body=tag("tbody"), cab=tag("tr");
  const cabOr=tag("th","Origen");
  cabOr.scope="col";
  cab.append(cabOr);
  for(const d of departamentos) {
    const th=tag("th",siglas[d]);
    th.scope="col";
    th.title=nombre(d);
    cab.append(th);
  }
  head.append(cab);
  const valores=Object.values(resultado.matriz).flatMap(Object.values);
  const max=Math.max(1,...valores);
  for(const a of departamentos){
    const fila=tag("tr"), area=tag("th",siglas[a]);
    area.scope="row"; area.title=nombre(a); fila.append(area);
    for(const b of departamentos){
      const v=resultado.matriz[a][b], celda=tag("td");
      const pulsar=boton(n(v),()=>{
        elegirCruce(a,b);
        $("filtros-titulo").focus();
      });
      pulsar.style.backgroundColor="rgba(4,124,106,"+(v ? .10+.43*Math.sqrt(v/max) : .04)+")";
      pulsar.setAttribute("aria-label",nombre(a)+" con "+nombre(b)+", "+n(v)+" vínculos");
      pulsar.setAttribute("aria-pressed",String(a===f.origen && b===f.destino));
      celda.append(pulsar);
      fila.append(celda);
    }
    body.append(fila);
  }
  $("matriz").replaceChildren(head,body);
}
function pintarSeleccion() {
  const perfil=resultado.ranking.find(r=>r.persona.id===seleccion);
  $("persona").value=seleccion || "";
  pintarRanking();
  pintarTendencia(perfil);
  pintarPersona(perfil);
  pintarBarras(perfil);
}
function actualizar() {
  const f=filtros();
  resultado=analizar(datos,f);
  if(!resultado.ranking.some(r=>r.persona.id===seleccion)) seleccion=resultado.ranking[0]?.persona.id ?? null;
  $("contexto-ranking").textContent=nombreArea(f.origen)+" → "+nombreArea(f.destino)+" · "+n(resultado.ranking.length)+" personas";
  $("indicadores").replaceChildren(...[
    ["Personas en el ranking",resultado.ranking.length],
    ["Vínculos entre personas",resultado.enlaces],
    ["Mensajes del cruce",resultado.tendencia.reduce((a,b)=>a+b,0)]
  ].map(([titulo,valor])=>{
    const kpi=tag("div",undefined,"card kpi"); kpi.append(tag("strong",n(valor)),tag("span",titulo)); return kpi;
  }));
  $("persona").replaceChildren(...(resultado.ranking.length ? resultado.ranking.map(r=>opcion(r.persona.id,r.persona.nombre)) : [opcion("","Sin personas")]));
  $("persona").disabled=!resultado.ranking.length;
  pintarMatriz(f);
  pintarSeleccion();
  redEmpresa.actualizar(f);
}
$("inventario").textContent=n(datos.empleados.length)+" empleados · "+n(datos.mensajes)+" mensajes sintéticos · "+datos.semanas.length+" semanas";
for(const id of ["origen","destino"]){
  $(id).append(opcion("","Todos los departamentos"),...departamentos.map(d=>opcion(d,nombre(d))));
  $(id).addEventListener("change",()=>{seleccion=null;actualizar();});
}
for(const id of ["desde","hasta"]){
  $(id).append(...datos.semanas.map((s,i)=>opcion(String(i),"Semana del "+fecha(s))));
  $(id).addEventListener("change",()=>{
    const f=filtros();
    if(f.desde>f.hasta) $(id==="desde"?"hasta":"desde").value=$(id).value;
    actualizar();
  });
}
$("filtros-titulo").tabIndex=-1;
$("nombre-perfil").tabIndex=-1;
$("hasta").value=String(datos.semanas.length-1);
$("origen").value="Comercial";
$("destino").value="Recursos Humanos";
$("leyenda").replaceChildren(...departamentos.map(d=>tag("span",siglas[d]+" · "+nombre(d))));
$("invertir").addEventListener("click",()=>{const f=filtros();elegirCruce(f.destino,f.origen);});
for(const id of ["metrica","vinculos"]) $(id).addEventListener("change",actualizar);
$("persona").addEventListener("change",()=>{seleccion=$("persona").value;pintarSeleccion();});
const redEmpresa = iniciarRed3D(datos,{color,nombre,n});
actualizar();
