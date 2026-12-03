const assert = require("node:assert/strict");
const { readFileSync } = require("node:fs");
const path = require("node:path");
const test = require("node:test");
const vm = require("node:vm");

const raiz = path.resolve(__dirname, "..");
const contexto = vm.createContext({});
const leer = archivo => readFileSync(path.join(raiz, archivo), "utf8");
const modulos = ["datos.js", "modelo.js", "red3d.js", "panel.js"];
for (const archivo of modulos.slice(0, -1)) {
  const ruta = "dist/" + archivo;
  vm.runInContext(leer(ruta), contexto, { filename: ruta });
}
const datos = vm.runInContext("datos", contexto);
const { analizar, construirRedGeneral } = contexto;
const filtros = { origen: "", destino: "", modo: "rec", desde: 0, hasta: 7, metrica: "personas" };

test("la simulación conserva su inventario y los totales cuentan cada mensaje una vez", () => {
  assert.equal(datos.empleados.length, 80);
  assert.equal(new Set(datos.empleados.map(persona => persona.departamento)).size, 7);
  assert.equal(datos.mensajes, 7975);
  const resultado = analizar(datos, { ...filtros, modo: "all" });
  assert.equal(resultado.tendencia.reduce((total, semana) => total + semana, 0), datos.mensajes);
});

test("el cruce de departamentos conserva vínculos y volumen al invertirlo", () => {
  const ida = analizar(datos, { ...filtros, origen: "Comercial", destino: "Recursos Humanos" });
  const vuelta = analizar(datos, { ...filtros, origen: "Recursos Humanos", destino: "Comercial" });
  assert.equal(ida.enlaces, 6);
  assert.equal(vuelta.enlaces, ida.enlaces);
  assert.equal(ida.tendencia.reduce((total, semana) => total + semana, 0), 171);
  assert.deepEqual(vuelta.tendencia, ida.tendencia);
});

test("un periodo de dos semanas carece de vínculos recurrentes", () => {
  const resultado = analizar(datos, { ...filtros, hasta: 1 });
  assert.equal(resultado.enlaces, 0);
  assert.equal(resultado.ranking.length, 0);
});

test("el grafo conserva los empleados y excluye la línea de supervisión de los vínculos transversales", () => {
  const red = construirRedGeneral(datos, filtros);
  assert.equal(red.nodos.size, 80);
  assert.equal(red.enlaces.filter(vinculo => vinculo.externo).length, 139);
  assert.equal(red.enlaces.filter(vinculo => vinculo.transversal).length, 132);
  const adscripcionCruzada = red.enlaces.find(vinculo => vinculo.a === "E015" && vinculo.b === "E077");
  assert.ok(adscripcionCruzada.externo);
  assert.equal(adscripcionCruzada.transversal, false);
  const direccion = red.nodos.get("E001");
  assert.equal(direccion.directos, 7);
  assert.equal(direccion.total, 79);
  assert.equal(direccion.referencia, null);
});

test("la comparación usa los pares del tramo y recurre al nivel si faltan pares", () => {
  const { nodos } = construirRedGeneral(datos, filtros);
  const lucia = nodos.get("E002");
  assert.equal(lucia.transversales, 22);
  assert.equal(lucia.referencia.mediana, 2);
  assert.equal(lucia.referencia.cantidad, 7);
  assert.equal(lucia.referencia.mismoTramo, true);
  assert.equal(lucia.diferencia, 20);
  assert.equal(nodos.get("E015").referencia.mismoTramo, false);
});

test("el HTML autónomo integra los recursos originales en el orden de arranque", () => {
  const html = leer("Abrir_Explorador_Teams.html");
  assert.doesNotMatch(html, /<script[^>]*\bsrc=|<link[^>]*\bhref=/i);
  assert.ok(html.includes(leer("dist/estilos.css")));
  const scripts = [...html.matchAll(/<script>\n([\s\S]*?)\n<\/script>/g)];
  assert.equal(scripts.length, modulos.length);
  for (const [i, archivo] of modulos.entries()) {
    const original = leer("dist/" + archivo);
    assert.equal(scripts[i][1], archivo === "datos.js" ? original.replaceAll("<", "\\u003c") : original);
  }
});
