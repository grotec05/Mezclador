# Builds tropas.mezclador from the zoomed "Colección de unidades" pages: crops each owned card.
import base64, hashlib, json, sys, os
from PIL import Image, ImageStat

SRC = sys.argv[1]  # folder with the zoomed page PNGs
OUT = sys.argv[2]
PAGES = {
 'bwkz8o': [(0,0,'Lancero'),(0,1,'Espadachín'),(0,2,'Espadachín largo'),(0,3,'Espadachín poderoso'),(0,4,'Espadachín real'),
            (1,0,'Arquero ligero'),(1,1,'Arquero medio'),(1,2,'Arquero pesado'),(1,3,'Arquero poderoso'),
            (2,0,'Caballero arquero ligero'),(2,1,'Caballero arquero medio'),(2,2,'Caballero arquero pesado'),(2,3,'Caballero arquero poderoso'),
            (3,0,'Caballero ligero'),(3,1,'Caballero medio'),(3,2,'Caballero pesado'),(3,3,'Caballero poderoso'),(3,4,'Caballero real')],
 '95xfy4': [(0,0,'Monje'),(0,1,'Ingeniero'),(0,2,'Sanador'),(0,3,'Caballero de la alianza'),(1,0,'Jinete de elefante'),(2,0,'Ent'),(2,3,'Neptuno')],
 'sev9yj': [(1,0,'Mago'),(1,1,'Mago rojo'),(1,2,'Mago de tierra'),(1,3,'Mago blanco'),(3,3,'Esqueleto')],
 '38yvwt': [(0,0,'Ariete'),(0,1,'Escorpión'),(0,2,'Catapulta'),(0,3,'Cañón'),(0,4,'Cañón de fuego'),(1,1,'Catapulta avanzada'),(2,3,'Gólem de piedra')],
 'ze7m84': [(0,0,'Princesa guerrera'),(0,1,'Príncipe Arturo'),(0,2,'Explorador'),(0,3,'Valquiria'),(1,1,'Thor'),(1,2,'Alto elfo')],
 '61dpv3': [(3,0,'Trol amable')],
 'x1fhn0': [(1,0,'Draggy')],
 'ih0q9j': [(1,0,'Draggy dinastía')],
 'g9r9o0': [(0,0,'Arquero chino'),(0,1,'Guerrero azteca'),(1,0,'Avatar de Anubis'),(1,1,'Guerrero egipcio'),(1,2,'Jinete de camello'),(2,0,'Espadachín guardián')],
 'z0bv12': [(3,0,'Guerrero atlante'),(3,2,'Caballero cangrejo')],
 '7zb26a': [(0,1,'Arquero elfo'),(0,2,'Druida elfo'),(0,3,'Tigre élfico')],
 'citbcs': [(0,0,'Ballestero élfico'),(1,0,'Guerrero infernal'),(1,2,'Arquero infernal'),(2,1,'Soldado celestial'),(2,2,'Mecha celestial'),(3,1,'Lancero celestial'),(3,2,'Supremo celestial')],
 'rwsswc': [(3,0,'Mosca')],
 'l3uziy': [(2,1,'Esbirro del pantano')],
 '5fhwmm': [(1,1,'Medusa')],
 'ok8wyf': [(0,4,'Aquiles')],
 'uks7lr': [(0,0,'Necroguerrero alado')],
 'afd793': [(1,0,'Gladiador con maza')],
 'vsbzl5': [(1,0,'Vikingo'),(1,1,'Vikingo con hacha')],
}
COL_X = [7, 111, 215, 319, 423]
ROW_Y = [8, 115, 221, 328]
SIZE = 91

files = {f.split('-')[-1].split('.')[0]: os.path.join(SRC, f) for f in os.listdir(SRC) if f.endswith('.png')}
tropas, imagenes, crops = {}, {}, []
for key, cells in PAGES.items():
    img = Image.open(files[key]).convert('RGB')
    for r, c, name in cells:
        x, y = COL_X[c], ROW_Y[r]
        crop = img.crop((x + 2, y + 2, x + SIZE - 2, y + SIZE - 2))
        sat = ImageStat.Stat(crop.convert('HSV')).mean[1]
        if sat < 25: print('WARNING low colour (maybe not owned):', name, round(sat))
        import io; buf = io.BytesIO(); crop.save(buf, 'PNG'); data = buf.getvalue()
        fname = hashlib.sha1(data).hexdigest()[:16] + '.png'
        tid = 'r' + hashlib.sha1(name.encode()).hexdigest()[:10]
        assert tid not in tropas, name
        tropas[tid] = {'nombre': name, 'img': fname}
        imagenes[fname] = base64.b64encode(data).decode()
        crops.append((name, crop))

assert len(tropas) == 72, len(tropas)
json.dump({'v': 1, 'tropas': tropas, 'mezclas': {}, 'imagenes': imagenes}, open(OUT, 'w', encoding='utf-8'), ensure_ascii=False)
# contact sheet to eyeball crops
cols = 12; sheet = Image.new('RGB', (cols * 90, ((len(crops) + cols - 1) // cols) * 90), 'white')
for i, (_, cr) in enumerate(crops): sheet.paste(cr.resize((88, 88)), ((i % cols) * 90, (i // cols) * 90))
sheet.save(os.path.join(os.path.dirname(OUT), 'hoja-de-control.png'))
print('ok', len(tropas), 'tropas', os.path.getsize(OUT) // 1024, 'KB')
