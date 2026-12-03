"""Integra los recursos del panel en un HTML que funciona sin servidor."""
from pathlib import Path

BASE = Path(__file__).resolve().parent
WEB = BASE / "dist"


def main():
    pagina = (WEB / "index.html").read_text(encoding="utf-8")
    estilos = (WEB / "estilos.css").read_text(encoding="utf-8")
    pagina = pagina.replace('<link rel="stylesheet" href="estilos.css">', f"<style>\n{estilos}\n</style>")
    scripts = []
    for archivo in ("datos.js", "modelo.js", "red3d.js", "panel.js"):
        referencia = f'<script defer src="{archivo}"></script>'
        if referencia not in pagina:
            raise ValueError(f"Recurso ausente en el HTML: {archivo}")
        pagina = pagina.replace(referencia, "", 1)
        codigo = (WEB / archivo).read_text(encoding="utf-8")
        if archivo == "datos.js":
            codigo = codigo.replace("<", "\\u003c")
        scripts.append(f"<script>\n{codigo}\n</script>")
    salida = pagina.replace("</body>", "\n".join(scripts) + "\n</body>", 1)
    (BASE / "Abrir_Explorador_Teams.html").write_text(salida, encoding="utf-8")


if __name__ == "__main__":
    main()
