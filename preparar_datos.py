"""Recrea la ampliación sintética y las series semanales del panel."""
import csv
import json
import random
from collections import defaultdict
from datetime import datetime, timedelta, timezone
from pathlib import Path

BASE = Path(__file__).resolve().parent
RRHH = ["Elena Soto", "Sara Vidal", "Álvaro Gil", "Nuria Campos",
        "Eva Prieto", "Irene León", "Mateo Sáez", "Marta Soler"]


def leer(archivo):
    with (BASE / "datos" / archivo).open(encoding="utf-8-sig", newline="") as f:
        return list(csv.DictReader(f))


def ampliar(mensajes):
    rng = random.Random(823)
    inicio = datetime(2026, 9, 7, 8, tzinfo=timezone.utc)
    cruces = [
        ("E038", "E073", range(8), 5), ("E038", "E074", range(2, 8), 4),
        ("E041", "E073", range(1, 7), 3), ("E041", "E075", range(4, 8), 5),
        ("E048", "E073", range(4, 8), 6), ("E044", "E077", range(4, 8), 2),
        ("E002", "E074", range(8), 6), ("E002", "E075", range(1, 8), 4),
        ("E002", "E076", range(3, 8), 3), ("E005", "E074", range(2, 8), 4),
        ("E007", "E076", range(4, 8), 6), ("E010", "E078", range(2, 7), 3),
        ("E015", "E077", range(1, 7), 3), ("E050", "E076", range(4, 8), 4),
        ("E068", "E080", range(2, 8), 3), ("E028", "E075", range(2, 8), 2),
        ("E073", "E074", range(8), 4), ("E074", "E075", range(8), 4),
        ("E075", "E076", range(8), 3), ("E076", "E077", range(1, 8), 4),
        ("E077", "E078", range(8), 2), ("E078", "E079", range(8), 3),
        ("E079", "E080", range(8), 4), ("E080", "E073", range(8), 2),
    ]
    agregados = []
    for a, b, semanas, volumen in cruces:
        for semana in semanas:
            for origen, destino in ((a, b), (b, a)):
                for _ in range(rng.randint(1, volumen)):
                    fecha = inicio + timedelta(weeks=semana, days=rng.randrange(5),
                                               minutes=rng.randrange(480))
                    agregados.append(dict(id_mensaje=f"RRHH-{len(agregados) + 1:04}",
                                          fecha_utc=fecha.isoformat(), emisor=origen, receptor=destino))
    return mensajes + agregados


def simular_jerarquia(empleados):
    """Asigna niveles y jefes ficticios con independencia de los mensajes."""
    grupos = defaultdict(list)
    for empleado in sorted(empleados, key=lambda p: p["id"]):
        grupos[empleado["departamento"]].append(empleado)
    direccion = next(p for p in empleados if p["id"] == "E001")
    direccion.update(nivel="manager", cargo="Dirección General", jefe=None)
    mandos = {}
    for departamento, miembros in sorted(grupos.items()):
        equipo = [p for p in miembros if p is not direccion]
        gerente = equipo.pop(1 if departamento == "Operaciones" else 0)
        gerente.update(nivel="manager", cargo="Gerencia de " + departamento, jefe=direccion["id"])
        intermedios, plantilla = equipo[:2], equipo[2:]
        mandos[departamento] = intermedios
        for mando in intermedios:
            mando.update(nivel="middle", cargo="Mando intermedio", jefe=gerente["id"])
        # Da a dos mandos del mismo departamento equipos de tamaños distintos.
        corte = len(plantilla) // 2 - 1
        for i, empleado in enumerate(plantilla):
            empleado.update(nivel="empleado", cargo=empleado["rol"],
                            jefe=intermedios[int(i >= corte)]["id"])

    # Dos adscripciones cruzadas ficticias para ejercitar la exclusión de subordinados.
    for id_empleado, jefe in (("E077", mandos["Tecnología"][1]),
                              ("E010", mandos["Recursos Humanos"][0])):
        next(p for p in empleados if p["id"] == id_empleado)["jefe"] = jefe["id"]


def main():
    empleados = leer("empleados.csv")
    empleados.extend(dict(id=f"E{i:03}", nombre=nombre, departamento="Recursos Humanos",
                          rol="Recursos Humanos") for i, nombre in enumerate(RRHH, 73))
    simular_jerarquia(empleados)
    original = leer("mensajes.csv")
    mensajes = ampliar(original)
    lunes = datetime(2026, 9, 7, tzinfo=timezone.utc)
    pares = defaultdict(lambda: [[0, 0] for _ in range(8)])
    for m in mensajes:
        a, b = sorted((m["emisor"], m["receptor"]))
        fecha = datetime.fromisoformat(m["fecha_utc"]).astimezone(timezone.utc)
        semana = (fecha - lunes).days // 7
        assert 0 <= semana < 8 and a != b
        pares[a, b][semana][int(m["emisor"] != a)] += 1
    datos = dict(empleados=empleados,
                 aristas=[[a, b, semanas] for (a, b), semanas in sorted(pares.items())],
                 semanas=[(lunes + timedelta(weeks=i)).date().isoformat() for i in range(8)],
                 originales=len(original), mensajes=len(mensajes))
    assert sum(sum(ab + ba for ab, ba in semanas) for semanas in pares.values()) == len(mensajes)
    (BASE / "dist/datos.js").write_text("const datos = " + json.dumps(
        datos, ensure_ascii=False, separators=(",", ":")) + ";\n", encoding="utf-8")
    print(f"{len(empleados)} empleados, {len(mensajes)} mensajes ({len(original)} originales), {len(pares)} pares.")


if __name__ == "__main__":
    main()
