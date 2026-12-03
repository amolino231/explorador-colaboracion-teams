"use strict";

function analizar(datos, filtros) {
  const {origen,destino,modo,desde,hasta,metrica} = filtros;
  const personas = new Map(datos.empleados.map(p=>[p.id,p]));
  const areas = [...new Set(datos.empleados.map(p=>p.departamento))].sort((a,b)=>a.localeCompare(b,"es"));
  const matriz = Object.fromEntries(areas.map(a=>[a,Object.fromEntries(areas.map(b=>[b,0]))]));
  const resumen = new Map(datos.empleados.filter(p=>!origen || p.departamento===origen)
    .map(p=>[p.id,{persona:p,contactos:[],externas:new Set(),mensajes:0}]));
  const tendencia = Array(hasta-desde+1).fill(0);
  let enlaces = 0;
  const coincide = (a,b) => (!origen || a===origen) && (!destino || b===destino);

  for (const [a,b,serie] of datos.aristas) {
    const semanas = serie.slice(desde,hasta+1);
    const ab = semanas.reduce((total,s)=>total+s[0],0);
    const ba = semanas.reduce((total,s)=>total+s[1],0);
    if (!ab && !ba) continue;
    const recurrente = ab>0 && ba>0 && semanas.filter(s=>s[0]+s[1]>0).length>=3;
    if (modo==="rec" && !recurrente) continue;

    const dA = personas.get(a).departamento, dB = personas.get(b).departamento;
    matriz[dA][dB]++;
    if (dA!==dB) matriz[dB][dA]++;
    const ida = coincide(dA,dB), vuelta = coincide(dB,dA);
    if (!ida && !vuelta) continue;
    enlaces++;
    semanas.forEach((s,i)=>tendencia[i]+=s[0]+s[1]);
    const registrar = (id, vecino, enviados, recibidos, departamento) => {
      const fila = resumen.get(id);
      fila.contactos.push({persona:personas.get(vecino),enviados,recibidos,semanas,total:enviados+recibidos});
      fila.mensajes += enviados+recibidos;
      if (departamento!==fila.persona.departamento) fila.externas.add(departamento);
    };
    if (ida) registrar(a,b,ab,ba,dB);
    if (vuelta) registrar(b,a,ba,ab,dA);
  }
  const puntuacion = r=>({personas:r.contactos.length,areas:r.externas.size,mensajes:r.mensajes}[metrica]);
  const ranking = [...resumen.values()].filter(r=>r.contactos.length).sort((a,b)=>
    puntuacion(b)-puntuacion(a) || b.contactos.length-a.contactos.length ||
    b.mensajes-a.mensajes || a.persona.nombre.localeCompare(b.persona.nombre,"es"));
  return {ranking,matriz,tendencia,enlaces};
}
