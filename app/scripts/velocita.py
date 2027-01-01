"""Rifà `app/src/screens/Home/velocita.webp`, il bersaglio sfocato dallo zoom e dal giro.

Uso: velocita.py bersaglio.png uscita.webp
L'immagine di partenza è il bersaglio senza freccetta, quadrata e con il bull al centro,
largo 200 unità del disegno (il raggio del bordo è 88).
"""
import sys
import numpy as np
from PIL import Image

LATO = 900
RAGGI, ANGOLI = 900, 2880


def leggi(img, x, y):
    x, y = np.clip(x, 0, img.shape[1] - 1.01), np.clip(y, 0, img.shape[0] - 1.01)
    a, b = x.astype(int), y.astype(int)
    fx, fy = (x - a)[..., None], (y - b)[..., None]
    return (img[b, a] * (1 - fx) + img[b, a + 1] * fx) * (1 - fy) + (img[b + 1, a] * (1 - fx) + img[b + 1, a + 1] * fx) * fy


def media(m, n):
    """Media mobile lungo i raggi. In scala logaritmica la stessa finestra sfoca di più verso il bordo."""
    c = np.cumsum(np.pad(m, ((n, n), (0, 0), (0, 0)), 'edge'), axis=0)
    return (c[2 * n:] - c[:-2 * n]) / (2 * n)


img = np.asarray(Image.open(sys.argv[1]).convert('RGB')).astype(float)
meta = img.shape[0] / 2
minimo = np.log(0.03)
r = np.exp(np.linspace(minimo, 0, RAGGI)) * meta
t = np.linspace(0, 2 * np.pi, ANGOLI, endpoint=False)
polare = leggi(img, meta + r[:, None] * np.cos(t), meta + r[:, None] * np.sin(t))
# Lo zoom: due passate, così non restano scalini.
polare = media(media(polare, 34), 34)
# Il giro: circa 5 gradi.
polare = sum(np.roll(polare, k, axis=1) for k in range(-20, 21)) / 41
# Scie chiare e scure dal centro.
rng = np.random.default_rng(3)
scie = np.repeat(rng.normal(0, 1, ANGOLI // 6), 6)
scie = np.convolve(np.r_[scie[-4:], scie, scie[:4]], np.ones(9) / 9, 'valid')
polare = np.clip(polare * (1 + 0.16 * scie)[None, :, None], 0, 255)

y, x = np.mgrid[0:LATO, 0:LATO] + 0.5 - LATO / 2
d = np.hypot(x, y) / (LATO / 2)
riga = (np.log(np.maximum(d, 0.031)) - minimo) / -minimo * (RAGGI - 1)
colonna = (np.arctan2(y, x) % (2 * np.pi)) / (2 * np.pi) * ANGOLI
polare = np.concatenate([polare, polare[:, :2]], axis=1)
fuori = leggi(polare, colonna, riga)
# Al centro resta nitido. Fuori dal bersaglio sparisce piano.
morbido = lambda a, b: (lambda k: k * k * (3 - 2 * k))(np.clip((d - a) / (b - a), 0, 1))
alfa = morbido(0.12, 0.42) * (1 - morbido(0.84, 0.99))
Image.fromarray(np.dstack([fuori, alfa * 255]).round().astype('uint8'), 'RGBA').save(sys.argv[2], quality=82, method=6)
