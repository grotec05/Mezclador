import os, sqlite3, random
from flask import Flask, request, redirect, render_template_string, send_from_directory, g

BASE = os.path.dirname(os.path.abspath(__file__))
DB = os.path.join(BASE, "mezclador.db")
IMG = os.path.join(BASE, "imagenes")
os.makedirs(IMG, exist_ok=True)
app = Flask(__name__)

def db():
    if "db" not in g:
        g.db = sqlite3.connect(DB)
        g.db.row_factory = sqlite3.Row
    return g.db

@app.teardown_appcontext
def cerrar(e):
    d = g.pop("db", None)
    if d:
        d.close()

def iniciar():
    c = sqlite3.connect(DB)
    c.executescript("""
    CREATE TABLE IF NOT EXISTS tropas(id INTEGER PRIMARY KEY, nombre TEXT, estrellas INTEGER DEFAULT 1, imagen TEXT);
    CREATE TABLE IF NOT EXISTS combos(id INTEGER PRIMARY KEY, a INTEGER, b INTEGER, veces INTEGER DEFAULT 0);
    CREATE TABLE IF NOT EXISTS resultados(id INTEGER PRIMARY KEY, combo INTEGER, tropa INTEGER, porcentaje REAL);
    """)
    c.commit()
    c.close()

def guardar_imagen(f):
    if f and f.filename:
        n = str(random.randint(10**8, 10**9)) + os.path.splitext(f.filename)[1]
        f.save(os.path.join(IMG, n))
        return n
    return None

LAYOUT = """<!doctype html><html><head><meta charset=utf-8><title>Mezclador</title>
<style>body{font-family:sans-serif;background:#2b1b3d;color:#fff;max-width:900px;margin:auto;padding:15px}
a{color:#ffd966}.card{display:inline-block;background:#fff;color:#000;border-radius:8px;padding:6px;margin:5px;text-align:center;width:110px;vertical-align:top}
.card img{width:100px;height:100px;object-fit:contain}input,select,button{padding:6px;margin:3px}
button{background:#2e8b3d;color:#fff;border:0;border-radius:5px;cursor:pointer}.rojo{background:#b33}</style></head><body>
<h1>Mezclador de Almas</h1><p><a href=/>Mezclar</a> | <a href=/tropas>Tropas</a> | <a href=/combos>Combinaciones</a></p>
BODY</body></html>"""

def pagina(cuerpo, **datos):
    return render_template_string(LAYOUT.replace("BODY", cuerpo), **datos)

@app.route("/img/<n>")
def img(n):
    return send_from_directory(IMG, n)

def buscar(a, b):
    return db().execute("SELECT * FROM combos WHERE (a=? AND b=?) OR (a=? AND b=?)", (a, b, b, a)).fetchone()

CARD = """{% macro card(t, extra='') %}<div class=card>{% if t['imagen'] %}<img src=/img/{{t['imagen']}}>{% endif %}<br><b>{{t['nombre']}}</b><br>{{'★'*t['estrellas']}}<br>{{extra}}</div>{% endmacro %}"""

@app.route("/")
def inicio():
    a, b = request.args.get("a"), request.args.get("b")
    tropas = db().execute("SELECT * FROM tropas ORDER BY nombre").fetchall()
    res, sorteo, combo = [], None, None
    if a and b:
        combo = buscar(a, b)
        if combo:
            res = db().execute("SELECT t.*, r.porcentaje FROM resultados r JOIN tropas t ON t.id=r.tropa WHERE r.combo=? ORDER BY r.porcentaje DESC", (combo["id"],)).fetchall()
            if request.args.get("mezclar") and res:
                sorteo = random.choices(res, weights=[r["porcentaje"] for r in res])[0]
                db().execute("UPDATE combos SET veces=veces+1 WHERE id=?", (combo["id"],))
                db().commit()
    cuerpo = CARD + """<form>
<select name=a>{% for t in tropas %}<option value={{t['id']}} {{'selected' if t['id']|string==request.args.get('a')}}>{{t['nombre']}}</option>{% endfor %}</select>
<select name=b>{% for t in tropas %}<option value={{t['id']}} {{'selected' if t['id']|string==request.args.get('b')}}>{{t['nombre']}}</option>{% endfor %}</select>
<button>Ver posibles</button><button name=mezclar value=1>MEZCLAR</button></form>
{% if sorteo %}<h2>Resultado</h2>{{card(sorteo, sorteo['porcentaje']|string+' %')}}{% endif %}
{% if combo %}<p>Veces mezclado: {{combo['veces']}}</p><h3>Pueden salir {{res|length}} tropas</h3>
{% for r in res %}{{card(r, r['porcentaje']|string+' %')}}{% endfor %}
{% elif request.args.get('a') %}<p>Esa combinación aún no existe. Créala en Combinaciones.</p>{% endif %}"""
    return pagina(cuerpo, tropas=tropas, res=res, sorteo=sorteo, combo=combo)

@app.route("/tropas")
def ver_tropas():
    tropas = db().execute("SELECT * FROM tropas ORDER BY nombre").fetchall()
    cuerpo = """<h2>Tropas</h2>
<form method=post action=/tropas/guardar enctype=multipart/form-data>
Nombre <input name=nombre required> Estrellas <input name=estrellas type=number value=1 min=1 max=5 style=width:50px>
Imagen <input type=file name=imagen><button>Agregar tropa</button></form><hr>
{% for t in tropas %}<form method=post action=/tropas/guardar enctype=multipart/form-data class=card style=width:200px>
{% if t['imagen'] %}<img src=/img/{{t['imagen']}}>{% endif %}<input type=hidden name=id value={{t['id']}}>
<input name=nombre value="{{t['nombre']}}"><input name=estrellas type=number value={{t['estrellas']}} min=1 max=5>
<input type=file name=imagen><button>Guardar</button>
<button class=rojo formaction=/tropas/borrar/{{t['id']}}>Borrar</button></form>{% endfor %}"""
    return pagina(cuerpo, tropas=tropas)

@app.route("/tropas/guardar", methods=["POST"])
def guardar_tropa():
    f = request.form
    n = guardar_imagen(request.files.get("imagen"))
    if f.get("id"):
        db().execute("UPDATE tropas SET nombre=?, estrellas=? WHERE id=?", (f["nombre"], f["estrellas"], f["id"]))
        if n:
            db().execute("UPDATE tropas SET imagen=? WHERE id=?", (n, f["id"]))
    else:
        db().execute("INSERT INTO tropas(nombre, estrellas, imagen) VALUES(?,?,?)", (f["nombre"], f["estrellas"], n))
    db().commit()
    return redirect("/tropas")

@app.route("/tropas/borrar/<int:i>", methods=["POST"])
def borrar_tropa(i):
    db().execute("DELETE FROM tropas WHERE id=?", (i,))
    db().commit()
    return redirect("/tropas")

@app.route("/combos")
def ver_combos():
    tropas = db().execute("SELECT * FROM tropas ORDER BY nombre").fetchall()
    combos = db().execute("SELECT c.*, ta.nombre na, tb.nombre nb FROM combos c JOIN tropas ta ON ta.id=c.a JOIN tropas tb ON tb.id=c.b").fetchall()
    cuerpo = """<h2>Combinaciones</h2><form method=post action=/combos/nueva>
<select name=a>{% for t in tropas %}<option value={{t['id']}}>{{t['nombre']}}</option>{% endfor %}</select> +
<select name=b>{% for t in tropas %}<option value={{t['id']}}>{{t['nombre']}}</option>{% endfor %}</select><button>Crear</button></form>
<ul>{% for c in combos %}<li><a href=/combos/{{c['id']}}>{{c['na']}} + {{c['nb']}}</a> ({{c['veces']}} veces)</li>{% endfor %}</ul>"""
    return pagina(cuerpo, tropas=tropas, combos=combos)

@app.route("/combos/nueva", methods=["POST"])
def nueva_combo():
    a, b = request.form["a"], request.form["b"]
    c = buscar(a, b)
    if not c:
        cur = db().execute("INSERT INTO combos(a, b) VALUES(?,?)", (a, b))
        db().commit()
        return redirect("/combos/%d" % cur.lastrowid)
    return redirect("/combos/%d" % c["id"])

@app.route("/combos/<int:i>")
def editar_combo(i):
    c = db().execute("SELECT c.*, ta.nombre na, tb.nombre nb FROM combos c JOIN tropas ta ON ta.id=c.a JOIN tropas tb ON tb.id=c.b WHERE c.id=?", (i,)).fetchone()
    tropas = db().execute("SELECT * FROM tropas ORDER BY nombre").fetchall()
    res = db().execute("SELECT r.id rid, r.porcentaje, t.nombre FROM resultados r JOIN tropas t ON t.id=r.tropa WHERE r.combo=?", (i,)).fetchall()
    cuerpo = """<h2>{{c['na']}} + {{c['nb']}}</h2>
<form method=post action=/combos/{{c['id']}}/veces>Veces mezclado <input name=veces type=number value={{c['veces']}}><button>Guardar</button></form>
<h3>Resultados posibles</h3>
{% for r in res %}<form method=post action=/resultados/{{r['rid']}}>{{r['nombre']}} <input name=porcentaje value={{r['porcentaje']}} style=width:70px> %
<button>Guardar</button><button class=rojo formaction=/resultados/{{r['rid']}}/borrar>Quitar</button></form>{% endfor %}
<form method=post action=/combos/{{c['id']}}/agregar><select name=tropa>{% for t in tropas %}<option value={{t['id']}}>{{t['nombre']}}</option>{% endfor %}</select>
<input name=porcentaje placeholder="% de probabilidad"><button>Agregar resultado</button></form>
<form method=post action=/combos/{{c['id']}}/borrar><button class=rojo>Borrar combinación</button></form>"""
    return pagina(cuerpo, c=c, tropas=tropas, res=res)

@app.route("/combos/<int:i>/veces", methods=["POST"])
def set_veces(i):
    db().execute("UPDATE combos SET veces=? WHERE id=?", (request.form["veces"], i))
    db().commit()
    return redirect("/combos/%d" % i)

@app.route("/combos/<int:i>/agregar", methods=["POST"])
def agregar_res(i):
    p = request.form["porcentaje"].replace(",", ".")
    db().execute("INSERT INTO resultados(combo, tropa, porcentaje) VALUES(?,?,?)", (i, request.form["tropa"], p))
    db().commit()
    return redirect("/combos/%d" % i)

@app.route("/resultados/<int:r>", methods=["POST"])
def cambiar_res(r):
    p = request.form["porcentaje"].replace(",", ".")
    db().execute("UPDATE resultados SET porcentaje=? WHERE id=?", (p, r))
    c = db().execute("SELECT combo FROM resultados WHERE id=?", (r,)).fetchone()[0]
    db().commit()
    return redirect("/combos/%d" % c)

@app.route("/resultados/<int:r>/borrar", methods=["POST"])
def borrar_res(r):
    c = db().execute("SELECT combo FROM resultados WHERE id=?", (r,)).fetchone()[0]
    db().execute("DELETE FROM resultados WHERE id=?", (r,))
    db().commit()
    return redirect("/combos/%d" % c)

@app.route("/combos/<int:i>/borrar", methods=["POST"])
def borrar_combo(i):
    db().execute("DELETE FROM resultados WHERE combo=?", (i,))
    db().execute("DELETE FROM combos WHERE id=?", (i,))
    db().commit()
    return redirect("/combos")

if __name__ == "__main__":
    iniciar()
    app.run(debug=False)