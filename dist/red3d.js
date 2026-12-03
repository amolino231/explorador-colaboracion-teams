"use strict";

function tramoEquipo(total) {
  if (total===0) return "0";
  if (total<=3) return "1-3";
  if (total<=6) return "4-6";
  return total<=12 ? "7-12" : "13+";
}

function jerarquiaRed(empleados) {
  const cargos = new Map(empleados.map(persona=>[persona.id,
    {persona, directos:0, subordinados:new Set()}]));
  for (const persona of empleados) {
    const directo = cargos.get(persona.jefe);
    if (directo) directo.directos++;
    for (let jefe = directo; jefe; jefe = cargos.get(jefe.persona.jefe)) {
      if (jefe.subordinados.has(persona.id)) throw new Error("Ciclo en la jerarquía");
      jefe.subordinados.add(persona.id);
    }
  }
  return cargos;
}

function compararTransversalidad(nodos) {
  const comparables = [...nodos.values()].filter(p=>!p.direccion);
  for (const nodo of comparables) {
    const mismoNivel = comparables.filter(p=>p!==nodo && p.persona.nivel===nodo.persona.nivel);
    const mismoTramo = mismoNivel.filter(p=>p.tramo===nodo.tramo);
    const pares = mismoTramo.length>=3 ? mismoTramo : mismoNivel;
    if (pares.length<3) continue;
    const valores = pares.map(p=>p.transversales).sort((a,b)=>a-b);
    const medio = Math.floor(valores.length/2);
    const mediana = (valores[medio]+valores[Math.floor((valores.length-1)/2)])/2;
    nodo.referencia = {mediana, cantidad:pares.length, mismoTramo:pares===mismoTramo};
    nodo.diferencia = nodo.transversales-mediana;
  }
}

function construirRedGeneral(datos, filtros, cargos=jerarquiaRed(datos.empleados)) {
  const {ranking} = analizar(datos, {...filtros, origen:"", destino:"", metrica:"personas"});
  const nodos = new Map([...cargos].map(([id,cargo])=>{
    const {persona,directos,subordinados} = cargo;
    return [id,{persona,directos,total:subordinados.size,tramo:tramoEquipo(subordinados.size),
      direccion:persona.jefe===null,contactos:0,mensajes:0,areas:0,
      transversales:0,referencia:null,diferencia:null}];
  }));
  const enlaces = [];
  for (const fila of ranking) {
    const id = fila.persona.id;
    const nodo = nodos.get(id);
    nodo.areas = fila.externas.size;
    for (const contacto of fila.contactos) {
      const otro = contacto.persona.id;
      const externo = fila.persona.departamento !== contacto.persona.departamento;
      const transversal = externo && !cargos.get(id).subordinados.has(otro) &&
        !cargos.get(otro).subordinados.has(id);
      if (externo) {
        nodo.contactos++;
        nodo.mensajes += contacto.total;
      }
      if (transversal) nodo.transversales++;
      if (id<otro) enlaces.push({a:id,b:otro,externo,transversal});
    }
  }
  compararTransversalidad(nodos);
  return {nodos, enlaces};
}

function disponerRedGeneral(empleados, areas) {
  const posiciones = new Map();
  const anguloDorado = Math.PI*(3-Math.sqrt(5));
  areas.forEach((area, indice)=>{
    const miembros = empleados.filter(p=>p.departamento===area).sort((a,b)=>a.id.localeCompare(b.id));
    const angulo = 2*Math.PI*indice/areas.length;
    const centro = {x:1.12*Math.cos(angulo), y:.28*Math.sin(2*angulo), z:1.12*Math.sin(angulo)};
    miembros.forEach((p,i)=>{
      const altura = 1-2*(i+.5)/miembros.length;
      const radio = .39*Math.sqrt(1-altura*altura);
      posiciones.set(p.id, {x:centro.x+radio*Math.cos(i*anguloDorado),
        y:centro.y+.39*altura, z:centro.z+radio*Math.sin(i*anguloDorado)});
    });
  });
  return posiciones;
}

function proyectarRedGeneral(puntos, camara, ancho, alto) {
  const {giro,elevacion,zoom} = camara;
  const cosG = Math.cos(giro), senG = Math.sin(giro);
  const cosE = Math.cos(elevacion), senE = Math.sin(elevacion);
  const unidad = Math.min(ancho,alto)*.29*zoom;
  return [...puntos].map(([id,p])=>{
    const x = p.x*cosG+p.z*senG, z = p.z*cosG-p.x*senG;
    const y = p.y*cosE-z*senE, profundidad = p.y*senE+z*cosE;
    const escala = 6/(6-profundidad);
    return {id, x:ancho/2+x*unidad*escala, y:alto/2-y*unidad*escala, profundidad};
  }).sort((a,b)=>a.profundidad-b.profundidad);
}

function iniciarRed3D(datos, formato) {
  const porId = id=>document.getElementById("red3d-"+id);
  const lienzo = porId("lienzo");
  const ctx = lienzo.getContext("2d");
  const elegir = porId("persona"), enlacesControl = porId("enlaces"), metrica = porId("metrica");
  const nivel = porId("nivel"), equipo = porId("equipo"), orden = porId("orden");
  const incluirDireccion = porId("direccion"), superior = porId("superior");
  const cargos = jerarquiaRed(datos.empleados);
  const areas = [...new Set(datos.empleados.map(p=>p.departamento))].sort((a,b)=>a.localeCompare(b,"es"));
  const posiciones = disponerRedGeneral(datos.empleados, areas);
  const inicio = {giro:.31, elevacion:.54, zoom:1};
  let camara = {...inicio}, red, nodosPantalla = [], cursor = null, gesto = null, destacada = "";
  let filtrosPrevios = "", elegibles = new Set();
  const nivelTexto = {manager:"Manager",middle:"Mando intermedio",empleado:"Sin equipo a cargo"};
  const medidas = {transversales:"contactos transversales",contactos:"contactos externos distintos",
    mensajes:"mensajes externos"};

  const crear = (tipo,texto)=>{
    const elemento = document.createElement(tipo);
    if (texto!==undefined) elemento.textContent = texto;
    return elemento;
  };
  for (const area of areas) {
    const item = crear("span"), muestra = crear("i");
    muestra.style.backgroundColor = formato.color(area);
    muestra.setAttribute("aria-hidden","true");
    item.append(muestra, formato.nombre(area));
    porId("leyenda").append(item);

    const grupo = crear("optgroup");
    grupo.label = formato.nombre(area);
    const miembros = datos.empleados.filter(p=>p.departamento===area)
      .sort((a,b)=>a.nombre.localeCompare(b.nombre,"es"));
    for (const p of miembros) {
      const opcion = crear("option",p.nombre);
      opcion.value = p.id;
      grupo.append(opcion);
    }
    elegir.append(grupo);
  }

  function mostrarEstado() {
    const id = cursor || destacada;
    const nodo = red?.nodos.get(id);
    if (!nodo) {
      porId("detalle").textContent = "Selecciona un nodo para ver sus conexiones.";
      return;
    }
    const {persona,directos,total,transversales,contactos,mensajes,areas} = nodo;
    porId("detalle").textContent = persona.nombre+" · "+formato.nombre(persona.departamento)+" · "+
      persona.cargo+" · Equipo: "+directos+" directos / "+total+" total · "+
      formato.n(transversales)+" transversales · "+formato.n(contactos)+" externos · "+
      formato.n(mensajes)+" mensajes externos · "+formato.n(areas)+" áreas externas";
  }

  function conexionesVisibles() {
    return red.enlaces.filter(e=>enlacesControl.value==="todas" ||
      (enlacesControl.value==="externas" ? e.externo : e.transversal));
  }

  function pintarRanking() {
    if (!red) return;
    const filas = [...red.nodos.values()].filter(r=>
      (incluirDireccion.checked || !r.direccion) && (!nivel.value || r.persona.nivel===nivel.value) &&
      (!equipo.value || r.tramo===equipo.value) && (!superior.checked || r.diferencia>0));
    filas.sort((a,b)=>{
      const diferencia = (b.diferencia ?? -1000)-(a.diferencia ?? -1000);
      return (orden.value==="diferencia" ? diferencia : 0) ||
        b.transversales-a.transversales || b.contactos-a.contactos ||
        a.persona.nombre.localeCompare(b.persona.nombre,"es");
    });
    elegibles = new Set(filas.map(r=>r.persona.id));
    const cuerpo = porId("ranking");
    const renglones = filas.map(r=>{
      const fila = crear("tr"), celda = crear("td");
      const enlace = crear("button",r.persona.nombre);
      enlace.type = "button";
      enlace.className = "rank-name";
      enlace.dataset.persona = r.persona.id;
      enlace.addEventListener("click",()=>seleccionar(r.persona.id));
      const seleccionada = r.persona.id===destacada;
      if (seleccionada) fila.className = "seleccionado";
      enlace.setAttribute("aria-pressed",String(seleccionada));
      const cargo = [...new Set([r.persona.cargo,nivelTexto[r.persona.nivel]])].join(" · ");
      celda.append(enlace,crear("small",cargo+" · "+formato.nombre(r.persona.departamento)));
      const ref = crear("td");
      if (r.referencia) {
        const {mediana,cantidad,mismoTramo} = r.referencia;
        ref.append(crear("span",formato.n(mediana)+" · "+cantidad+" pares"),
          crear("small",mismoTramo ? "Mismo nivel y tramo" : "Mismo nivel"));
      } else ref.textContent = "Sin referencia";
      const delta = r.diferencia===null ? "—" :
        (r.diferencia>0 ? "+" : "")+formato.n(r.diferencia);
      fila.append(celda,crear("td",r.directos+" / "+r.total),crear("td",formato.n(r.contactos)),
        crear("td",formato.n(r.transversales)),ref,crear("td",delta));
      return fila;
    });
    if (!renglones.length) {
      const fila = crear("tr"), celda = crear("td","Sin personas que cumplan estos filtros.");
      celda.colSpan = 6;
      fila.append(celda);
      renglones.push(fila);
    }
    cuerpo.replaceChildren(...renglones);
  }

  function dibujar() {
    if (!ctx || !red) return;
    const ancho = lienzo.clientWidth, alto = lienzo.clientHeight;
    if (!ancho || !alto) return;
    const densidad = Math.min(window.devicePixelRatio || 1,2);
    const w = Math.round(ancho*densidad), h = Math.round(alto*densidad);
    if (lienzo.width!==w || lienzo.height!==h) {
      lienzo.width = w;
      lienzo.height = h;
    }
    ctx.setTransform(densidad,0,0,densidad,0,0);
    ctx.clearRect(0,0,ancho,alto);
    const medida = metrica.value;
    const maximo = Math.max(1,...[...red.nodos.values()].map(n=>n[medida]));
    const maxRadio = ancho<500 ? 13 : 18;
    // El área por encima del círculo mínimo es proporcional al valor.
    const radio = id=>Math.sqrt(16+(maxRadio*maxRadio-16)*red.nodos.get(id)[medida]/maximo);
    nodosPantalla = proyectarRedGeneral(posiciones,camara,ancho,alto).map(p=>({...p,radio:radio(p.id)}));
    const pantalla = new Map(nodosPantalla.map(p=>[p.id,p]));
    const visibles = conexionesVisibles();
    const vecinos = new Set([destacada]);

    for (const e of visibles) {
      const enfocado = destacada===e.a || destacada===e.b;
      if (enfocado) vecinos.add(destacada===e.a ? e.b : e.a);
      const a = pantalla.get(e.a), b = pantalla.get(e.b);
      ctx.beginPath();
      ctx.strokeStyle = enfocado ? "#144d56" : "#416270";
      const coincide = elegibles.has(e.a) || elegibles.has(e.b);
      ctx.globalAlpha = destacada ? (enfocado ? .73 : .065) : (coincide ? .20 : .045);
      ctx.lineWidth = enfocado ? 1.7 : .8;
      ctx.moveTo(a.x,a.y);
      ctx.lineTo(b.x,b.y);
      ctx.stroke();
    }
    for (const p of nodosPantalla) {
      const depto = red.nodos.get(p.id).persona.departamento;
      ctx.beginPath();
      const resalta = p.id===cursor || (destacada ? vecinos.has(p.id) : elegibles.has(p.id));
      ctx.globalAlpha = resalta ? 1 : .22;
      ctx.fillStyle = formato.color(depto);
      ctx.arc(p.x,p.y,p.radio,0,Math.PI*2);
      ctx.fill();
      ctx.strokeStyle = "#fff";
      ctx.lineWidth = 1.2;
      ctx.stroke();
    }
    const activo = pantalla.get(cursor || destacada);
    if (activo) {
      const nombre = red.nodos.get(activo.id).persona.nombre;
      ctx.globalAlpha = 1;
      ctx.beginPath();
      ctx.arc(activo.x,activo.y,activo.radio+3,0,2*Math.PI);
      ctx.strokeStyle = "#132e39";
      ctx.lineWidth = 1.7;
      ctx.stroke();
      ctx.font = "bold 13px system-ui,sans-serif";
      ctx.textAlign = "center";
      const margen = Math.min(ancho/2,ctx.measureText(nombre).width/2+7);
      const x = Math.max(margen,Math.min(ancho-margen,activo.x));
      const y = Math.max(16,Math.min(alto-8,activo.y-activo.radio-9));
      ctx.fillStyle = "#132e39";
      ctx.strokeStyle = "#f2f7f7";
      ctx.lineWidth = 3.5;
      ctx.strokeText(nombre,x,y);
      ctx.fillText(nombre,x,y);
    }
    ctx.globalAlpha = 1;
  }

  function actualizarResumen() {
    if (!red) return;
    porId("resumen").textContent = formato.n(red.nodos.size)+" empleados · "+
      formato.n(conexionesVisibles().length)+" conexiones visibles · "+
      formato.n(elegibles.size)+" personas en el ranking · tamaño por "+medidas[metrica.value];
  }

  function seleccionar(id) {
    destacada = id===destacada ? "" : id;
    elegir.value = destacada;
    cursor = null;
    mostrarEstado();
    // Actualiza el estado del botón sin reconstruir la tabla ni perder el foco.
    for (const boton of porId("ranking").querySelectorAll("button[data-persona]")) {
      const seleccionada = boton.dataset.persona===destacada;
      boton.setAttribute("aria-pressed",String(seleccionada));
      boton.closest("tr").classList.toggle("seleccionado",seleccionada);
    }
    dibujar();
  }
  function acertar(evento) {
    const rect = lienzo.getBoundingClientRect();
    const x = evento.clientX-rect.left-lienzo.clientLeft, y = evento.clientY-rect.top-lienzo.clientTop;
    for (let i=nodosPantalla.length-1;i>=0;i--) {
      const p = nodosPantalla[i];
      if (Math.hypot(p.x-x,p.y-y)<=p.radio+3) return p.id;
    }
    return null;
  }
  function rotar(dx,dy) {
    camara.giro += dx;
    camara.elevacion += dy;
    dibujar();
  }
  function acercar(factor) {
    camara.zoom = Math.min(2.5,Math.max(.62,camara.zoom*factor));
    dibujar();
  }
  lienzo.addEventListener("pointerdown", e=>{
    if (gesto || e.button!==0) return;
    gesto = {id:e.pointerId, x:e.clientX, y:e.clientY, distancia:0};
    lienzo.setPointerCapture(e.pointerId);
  });
  lienzo.addEventListener("pointermove", e=>{
    if (!gesto) {
      const id = acertar(e);
      if (id!==cursor) {
        cursor = id;
        mostrarEstado();
        dibujar();
      }
      return;
    }
    if (gesto.id!==e.pointerId) return;
    const dx = e.clientX-gesto.x, dy = e.clientY-gesto.y;
    gesto.x = e.clientX;
    gesto.y = e.clientY;
    gesto.distancia += Math.hypot(dx,dy);
    if (gesto.distancia>4) {
      cursor = null;
      lienzo.classList.add("arrastre");
      rotar(dx*.012,dy*.012);
    }
  });
  lienzo.addEventListener("pointerup", e=>{
    if (gesto?.id!==e.pointerId) return;
    if (gesto.distancia<=4) seleccionar(acertar(e)||"");
    gesto = null;
    lienzo.classList.remove("arrastre");
    mostrarEstado();
  });
  lienzo.addEventListener("lostpointercapture", ()=>{
    if (gesto) {
      gesto = null;
      lienzo.classList.remove("arrastre");
      mostrarEstado();
    }
  });
  lienzo.addEventListener("pointerleave", ()=>{
    if (gesto || !cursor) return;
    cursor = null;
    mostrarEstado();
    dibujar();
  });
  lienzo.addEventListener("keydown", e=>{
    const giro = {ArrowLeft:[-.16,0],ArrowRight:[.16,0],ArrowUp:[0,-.16],ArrowDown:[0,.16]}[e.key];
    if (!giro) return;
    e.preventDefault();
    rotar(...giro);
  });

  elegir.addEventListener("change", ()=>seleccionar(elegir.value));
  for (const opcion of [metrica,enlacesControl]) opcion.addEventListener("change",()=>{
    actualizarResumen();
    dibujar();
  });
  for (const opcion of [nivel,equipo,orden,incluirDireccion,superior]) opcion.addEventListener("change",()=>{
    pintarRanking();
    actualizarResumen();
    if (destacada && !elegibles.has(destacada)) seleccionar("");
    else dibujar();
  });
  porId("menos").addEventListener("click",()=>acercar(1/1.17));
  porId("mas").addEventListener("click",()=>acercar(1.17));
  porId("reinicio").addEventListener("click",()=>{
    camara = {...inicio};
    dibujar();
  });
  if (typeof ResizeObserver==="function") new ResizeObserver(dibujar).observe(lienzo);
  else window.addEventListener("resize",dibujar);

  return {actualizar(filtros) {
    const clave = [filtros.modo,filtros.desde,filtros.hasta].join("/");
    if (clave===filtrosPrevios) return;
    filtrosPrevios = clave;
    red = construirRedGeneral(datos,filtros,cargos);
    pintarRanking();
    actualizarResumen();
    mostrarEstado();
    dibujar();
  }};
}
