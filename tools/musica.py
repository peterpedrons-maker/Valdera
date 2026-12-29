#!/usr/bin/python3
"""Músicas e vinhetas do Valdera: partitura escrita aqui, tocada por instrumentos gravados, gravada em src/assets/musica/*.mp3.

Uso: python3 tools/musica.py [nome ...]      (sem nome: todas)
Precisa: apt install fluidsynth fluid-soundfont-gm ffmpeg; pip install numpy scipy.
Os instrumentos são do banco FluidR3 GM, de Frank Wen (licença MIT): aqui só vai a gravação pronta.

Cada música é um trecho que emenda nele mesmo: o arquivo tem a volta inteira mais uma cauda, e o jogo começa a volta seguinte
no segundo `volta` (src/assets/musica/tabela.json), por cima da cauda. Partes têm volume-alvo medido (LUFS), não chutado.
"""
import json, os, random, re, subprocess, sys, tempfile
import warnings
from concurrent.futures import ThreadPoolExecutor
import numpy as np
from scipy.io import wavfile
from scipy.signal import butter, fftconvolve, sosfilt

warnings.filterwarnings("ignore")
SR = 44100
FONTE = "/usr/share/sounds/sf2/FluidR3_GM.sf2"
AQUI = os.path.dirname(os.path.abspath(__file__))
SAIDA = os.path.join(AQUI, "../src/assets/musica")
CAUDA = 5.0

# ---------------------------------------------------------------- notas e acordes
PC = dict(C=0, D=2, E=4, F=5, G=7, A=9, B=11)
def nota(s):
    m = re.fullmatch(r"([A-G])([#b]?)(-?\d)", s)
    assert m, s
    return 12 * (int(m[3]) + 1) + PC[m[1]] + {"#": 1, "b": -1, "": 0}[m[2]]
TIPOS = {"": (0, 4, 7), "m": (0, 3, 7), "5": (0, 7), "7": (0, 4, 7, 10), "m7": (0, 3, 7, 10), "sus": (0, 5, 7), "2": (0, 2, 7)}
class Acorde:
    def __init__(s, t):
        m = re.fullmatch(r"([A-G][#b]?)(m7|m|5|7|sus|2|)(?:/([A-G][#b]?))?", t)
        assert m, t
        pc = lambda q: (PC[q[0]] + {"#": 1, "b": -1}.get(q[1:], 0)) % 12
        s.t, s.r = t, pc(m[1])
        s.pcs = [(s.r + i) % 12 for i in TIPOS[m[2]]]
        s.b = pc(m[3]) if m[3] else s.r
        s.quinta = (s.r + 7) % 12
def perto(pc, alvo):
    """a nota de classe pc mais perto de alvo"""
    d = (pc - alvo) % 12
    return alvo + (d if d <= 6 else d - 12)
def acordes(s):
    """'Dm | C G | ...' → [(acorde, começo, duração)] em compassos"""
    out = []
    for i, c in enumerate(s.split("|")):
        q = c.split()
        for j, t in enumerate(q):
            out.append((Acorde(t), i + j / len(q), 1 / len(q)))
    return out

# ---------------------------------------------------------------- registro
# O Valdera toca GRAVE e discreto (SOM.md): a música é o fundo do lugar, não um solo no ouvido de quem joga. Tudo aqui vale pra toda faixa:
# desce `tom` semitons; a voz que ainda ficar acima do lá médio desce uma oitava e troca de instrumento pelo irmão grave.
TOM = -4
TETO = 66          # nota média (MIDI) a partir da qual a voz desce uma oitava
IRMAO = {73: 71, 74: 71, 79: 71, 75: 71, 72: 71, 68: 69, 110: 41, 40: 41, 56: 57, 109: 70, 52: 53, 15: 24, 9: 46, 10: 46, 8: 46, 14: 46, 13: 12, 11: 46}
SOLO = {73, 74, 79, 75, 72, 68, 69, 110, 40, 41, 56, 60, 71, 109}   # quem costuma levar a melodia
def registro(p):
    """(quanto a parte desce, instrumento) """
    if p.bateria or not p.ev or p.m.tom is None: return 0, p.prog   # tom=None: toca como está escrito (efeito sonoro)
    t = p.m.tom
    media = sum(k * min(d, 4) for _, d, k, _ in p.ev) / sum(min(d, 4) for _, d, _, _ in p.ev) + t
    if media > TETO: return t - 12, IRMAO.get(p.prog, p.prog)
    return t, IRMAO.get(p.prog, p.prog) if p.prog in (73, 74, 79, 75, 109) else p.prog

class Musica:
    def __init__(s, nome, bpm, tempos, compassos, semente=1, sala="campo", lufs=-19, vinheta=False, tom=TOM):
        s.tom = tom
        s.nome, s.bpm, s.t, s.n = nome, bpm, tempos, compassos
        s.sala, s.lufs, s.vinheta, s.partes = sala, lufs, vinheta, []
        s.r = random.Random(semente)
    @property
    def volta(s):
        return s.n * s.t * 60 / s.bpm
    def parte(s, prog, alvo, pan=0.0, eco=0.25, solto=0.012, bateria=False, grave=0, agudo=0):
        p = Parte(s, prog, alvo, pan, eco, solto, bateria, grave, agudo)
        s.partes.append(p)
        return p

class Parte:
    def __init__(s, m, prog, alvo, pan, eco, solto, bateria, grave, agudo):
        s.m, s.prog, s.alvo, s.pan, s.eco, s.solto, s.bateria, s.grave, s.agudo, s.ev = m, prog, alvo, pan, eco, solto, bateria, grave, agudo, []
        s.curva = []  # expressão: (tempo, 0..127)
    def n(s, t, d, k, v, solto=None):
        r, z = s.m.r, s.solto if solto is None else solto
        s.ev.append((max(0, t + r.gauss(0, z)), max(0.05, d), int(k), int(max(1, min(127, v + r.gauss(0, 3))))))
    # melodia: "A4:1.5 D5:.5 r:1 | ..."; ~ enfeita com a nota de cima, ! acentua
    def canto(s, comp, txt, v=84, oitava=0, liga=1.02, vibra=True):
        m = s.m
        for i, c in enumerate(txt.split("|")):
            t = (comp + i) * m.t
            soma = 0
            for q in c.split():
                a, d = q.split(":")
                enf, ac = "~" in d, "!" in d
                d = float(d.strip("~!"))
                if a != "r":
                    k = nota(a) + 12 * oitava
                    vv = v + (7 if soma == 0 else 0) + (10 if ac else 0)
                    if enf:
                        s.n(t + soma, 0.09, k, vv - 8, 0.004), s.n(t + soma + 0.09, 0.09, k + (2 if (k % 12) not in (4, 11, 9) else 1), vv - 14, 0.004)
                        s.n(t + soma + 0.18, (d - 0.18) * liga, k, vv, 0.004)
                    else:
                        s.n(t + soma, d * liga, k, vv)
                soma += d
            assert abs(soma - m.t) < 1e-6, (m.nome, "compasso", comp + i, soma, c)
    # dedilhado: pat = lista de (tempo, grau da pilha de notas, força)
    def dedilha(s, comp, acs, pat, base=50, v=64, soa=1.6, n=6):
        m = s.m
        for ac, ini, dur in acordes(acs):
            pilha = [perto(ac.b, base)]
            k = pilha[0] + 1
            while len(pilha) < n:
                if k % 12 in ac.pcs and k - pilha[-1] >= (5 if len(pilha) == 1 else 2):
                    pilha.append(k)
                k += 1
            for t, g, f in pat:
                if t < dur * m.t - 1e-6:
                    s.n((comp + ini) * m.t + t, soa, pilha[min(g, n - 1)], v * f)
    # rasgueado: todas as cordas, com a mão descendo (ou subindo, força negativa)
    def rasga(s, comp, acs, pat, base=50, v=62, soa=0.8, n=5):
        m = s.m
        for ac, ini, dur in acordes(acs):
            pilha, k = [perto(ac.b, base)], perto(ac.b, base) + 1
            while len(pilha) < n:
                if k % 12 in ac.pcs and k - pilha[-1] >= 3: pilha.append(k)
                k += 1
            for t, f in pat:
                if t >= dur * m.t - 1e-6: continue
                ks = pilha if f > 0 else pilha[:1:-1]
                for i, q in enumerate(ks):
                    s.n((comp + ini) * m.t + t + i * 0.022 * m.bpm / 60, soa, q, v * abs(f) * (1 - i * 0.04), 0.004)
    # colchão: acorde inteiro, cada voz andando o mínimo
    def cama(s, comp, acs, centro=60, vozes=3, v=58, liga=1.04):
        m, ant = s.m, [centro + i * 5 - 5 for i in range(vozes)]
        for ac, ini, dur in acordes(acs):
            usados, novo = set(), []
            for i, a in enumerate(ant):
                ops = sorted(((abs(perto(pc, a) - a) + (4 if pc in usados and len(usados) < len(ac.pcs) else 0), perto(pc, a), pc) for pc in ac.pcs))
                novo.append(ops[0][1]), usados.add(ops[0][2])
            novo = [max(centro - 12, min(centro + 14, k)) if False else (k - 12 if k > centro + 15 else k + 12 if k < centro - 13 else k) for k in novo]
            for k in sorted(set(novo)):
                s.n((comp + ini) * m.t, dur * m.t * liga, k, v, 0.02)
            ant = novo
    def baixo(s, comp, acs, pat, base=38, v=74):
        """pat: (tempo, 'r' raiz | 'q' quinta | 'o' oitava, duração, força)"""
        m = s.m
        for ac, ini, dur in acordes(acs):
            b = perto(ac.b, base)
            q = perto(ac.quinta, b + 5)
            for t, g, d, f in pat:
                if t < dur * m.t - 1e-6:
                    s.n((comp + ini) * m.t + t, min(d, dur * m.t - t), {"r": b, "q": q, "o": b + 12}[g], v * f)
    def bate(s, comp, n, pat, v=80):
        """tambor: pat = {tecla: [(tempo, força)]} repetido por n compassos"""
        for c in range(n):
            for k, l in pat.items():
                for t, f in l:
                    s.n((comp + c) * s.m.t + t, 0.2, k, v * f)
    def expr(s, *pts):
        s.curva += [(c * s.m.t, v) for c, v in pts]

# ---------------------------------------------------------------- MIDI e gravação
def vlq(n):
    b = [n & 127]
    while n := n >> 7: b.append(n & 127 | 128)
    return bytes(reversed(b))
def midi(p, arq, desloca=0.0):
    PPQ, m = 480, p.m
    ch = 9 if p.bateria else 0
    desce, prog = registro(p)
    ev = [(0, 0, bytes([0xB0 | ch, 0, 0])), (0, 1, bytes([0xC0 | ch, prog])), (0, 1, bytes([0xB0 | ch, 7, 110])), (0, 1, bytes([0xB0 | ch, 91, 0])), (0, 1, bytes([0xB0 | ch, 93, 0]))]
    # expressão em rampa
    c = sorted(p.curva)
    for (t0, v0), (t1, v1) in zip(c, c[1:]):
        for i in range(17):
            ev.append((round((t0 + (t1 - t0) * i / 16) * PPQ), 1, bytes([0xB0 | ch, 11, int(v0 + (v1 - v0) * i / 16)])))
    # a mesma tecla não pode soar por cima dela mesma: a nota nova corta a antiga
    por = {}
    for t, d, k, v in sorted((t, d, max(24, k + desce), v) for t, d, k, v in p.ev): por.setdefault(k, []).append([t, d, v])
    for k, l in por.items():
        for a, b in zip(l, l[1:] + [None]):
            fim = a[0] + a[1]
            if b: fim = min(fim, max(a[0] + 0.03, b[0] - 0.01))
            ev += [(round(a[0] * PPQ), 3, bytes([0x90 | ch, k, a[2]])), (round(fim * PPQ), 2, bytes([0x80 | ch, k, 0]))]
    ev.sort(key=lambda e: (e[0], e[1]))
    trk, t = b"\0\xff\x51\x03" + int(6e7 / m.bpm).to_bytes(3, "big"), 0
    for q, _, b in ev:
        trk += vlq(q - t) + b
        t = q
    trk += vlq(PPQ * 8) + b"\xff\x2f\0"
    open(arq, "wb").write(b"MThd" + (6).to_bytes(4, "big") + bytes([0, 0, 0, 1]) + PPQ.to_bytes(2, "big") + b"MTrk" + len(trk).to_bytes(4, "big") + trk)

def lufs(x):
    """sonoridade integrada (BS.1770, com portão)"""
    y = np.asarray(x, np.float64)
    # filtro K a 44,1 kHz
    from scipy.signal import lfilter
    y = lfilter([1.5308412300, -2.6509799951, 1.1690790799], [1, -1.6636551132, 0.7125954280], y, axis=0)
    y = lfilter([1.0, -2.0, 1.0], [1, -1.9891696736, 0.9891990357], y, axis=0)
    w, h = int(0.4 * SR), int(0.1 * SR)
    e = np.cumsum(np.vstack([np.zeros((1, y.shape[1])), y ** 2]), axis=0)
    p = np.sum((e[w::h] - e[:-w:h][: len(e[w::h])]) / w, axis=1)
    l = -0.691 + 10 * np.log10(p + 1e-12)
    g = p[l > -70]
    if not len(g): return -70.0
    r = -0.691 + 10 * np.log10(g.mean()) - 10
    g = p[(l > -70) & (l > r)]
    return float(-0.691 + 10 * np.log10(g.mean()))

SALAS = dict(campo=(1.6, 0.30, 5200), taverna=(0.9, 0.24, 5000), salao=(2.6, 0.36, 4600), igreja=(4.0, 0.42, 3600), caverna=(5.0, 0.55, 2400))
def resposta(sala):
    T, _, corte = SALAS[sala]
    g = np.random.default_rng(7)
    n = int(T * 1.1 * SR)
    t = np.arange(n) / SR
    out = []
    for ch in range(2):
        r = g.standard_normal(n)
        a = sosfilt(butter(2, corte, "low", fs=SR, output="sos"), r) * 10 ** (-3 * t / T)
        b = sosfilt(butter(2, corte / 3.2, "low", fs=SR, output="sos"), r) * 10 ** (-3 * t / (T * 1.35)) * 1.2
        ir = a + b
        ir[: int(0.012 * SR)] *= 0
        for k in range(7): ir[int((0.011 + 0.009 * k + 0.004 * g.random()) * SR)] += (0.9 ** k) * 8 * (1 if g.random() > 0.4 else -1)
        out.append(ir)
    ir = np.stack(out, 1)
    ir = sosfilt(butter(2, 160, "high", fs=SR, output="sos"), ir, axis=0)
    return ir / np.sqrt((ir ** 2).sum(0).mean())

def grava(m, pasta, relatorio=True):
    def uma(iq):
        i, p = iq
        a, w = f"{pasta}/{m.nome}-{i}.mid", f"{pasta}/{m.nome}-{i}.wav"
        midi(p, a)
        subprocess.run(["fluidsynth", "-ni", "-q", "-g", "0.7", "-R", "0", "-C", "0", "-r", str(SR), "-o", "synth.polyphony=512", "-O", "float", "-T", "wav", "-F", w, FONTE, a], check=True, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
        r, x = wavfile.read(w)
        os.unlink(w)
        x = x.astype(np.float64) if x.dtype.kind == "f" else x / 32768.0
        if p.grave: x = sosfilt(butter(2, p.grave, "high", fs=SR, output="sos"), x, axis=0)
        if p.agudo: x = sosfilt(butter(1, p.agudo, "low", fs=SR, output="sos"), x, axis=0)
        return x
    with ThreadPoolExecutor(4) as ex: pistas = list(ex.map(uma, enumerate(m.partes)))
    n = int((m.volta + (2.5 if m.vinheta else CAUDA)) * SR)
    seco, molha, rel = np.zeros((n, 2)), np.zeros((n, 2)), []
    for p, x in zip(m.partes, pistas):
        x = x[:n]
        if len(x) < n: x = np.vstack([x, np.zeros((n - len(x), 2))])
        l = lufs(x)
        # melodia e percussão um passo atrás: o colchão e o baixo é que seguram o lugar
        g = 10 ** ((p.alvo - (2.5 if p.bateria else 1.8 if p.prog in SOLO else 0) - l) / 20)
        mono = x.mean(1, keepdims=True)
        x = (x * 0.35 + mono * 0.65) * g  # instrumento num ponto do palco
        a = (p.pan + 1) * np.pi / 4
        x = x * np.array([[np.cos(a), np.sin(a)]]) * np.sqrt(2)
        seco += x
        molha += x * p.eco
        rel.append(f"{p.prog}:{l:.0f}→{p.alvo}")
    ir = resposta(m.sala)
    y = seco + np.stack([fftconvolve(molha[:, c], ir[:, c])[:n] for c in range(2)], 1) * SALAS[m.sala][1] * 1.6
    y = sosfilt(butter(2, 38, "high", fs=SR, output="sos"), y, axis=0)
    # brilho aparado: acima de 1,8 kHz cai uns 6 dB, e o corpo (abaixo de 300 Hz) ganha 1
    claro = y - sosfilt(butter(1, 1800, "low", fs=SR, output="sos"), y, axis=0)
    y = y - 0.52 * claro + 0.12 * sosfilt(butter(1, 300, "low", fs=SR, output="sos"), y, axis=0)
    y *= 10 ** ((m.lufs - lufs(y)) / 20)
    # limitador macio: só segura pico
    pico = np.abs(y).max()
    lim = 0.84
    y = np.where(np.abs(y) > 0.6, np.sign(y) * (0.6 + (lim - 0.6) * np.tanh((np.abs(y) - 0.6) / (lim - 0.6))), y)
    f = int((1.8 if m.vinheta else 3.2) * SR)
    y[-f:] *= (np.cos(np.linspace(0, np.pi, f)) * 0.5 + 0.5)[:, None]
    os.makedirs(SAIDA, exist_ok=True)
    w = f"{pasta}/{m.nome}.wav"
    wavfile.write(w, SR, (y * 32767).astype(np.int16))
    mp3 = f"{SAIDA}/{m.nome}.mp3"
    subprocess.run(["ffmpeg", "-y", "-loglevel", "error", "-i", w, "-c:a", "libmp3lame", "-b:a", "112k", "-joint_stereo", "1", "-map_metadata", "-1", mp3], check=True)
    print(f"{m.nome:12} volta {m.volta:5.1f}s  pico {pico:.2f}  {lufs(y):.1f} LUFS  {os.path.getsize(mp3) // 1024} KB  {' '.join(rel)}", flush=True)

# ---------------------------------------------------------------- conferência: melodia contra acorde
def confere(nome, ini, acs, canto, tempos):
    """aponta nota longa, no tempo forte, a meio tom de uma nota do acorde (choque que não se escreve sem querer)"""
    l = acordes(acs)
    for i, c in enumerate(canto.split("|")):
        t = 0
        for q in c.split():
            a, d = q.split(":")
            d = float(d.strip("~!"))
            if a != "r" and (d >= 2 or (d >= 1 and t % (tempos / 2 if tempos in (4, 6) else tempos) == 0)):  # passagem em tempo fraco pode
                ac = next(x for x, s, w in l if s <= i + t / tempos + 1e-6 < s + w)
                pc = nota(a) % 12
                if pc not in ac.pcs and any((pc - x) % 12 in (1, 11) for x in ac.pcs):
                    print(f"  ? {nome} compasso {ini + i + 1}, tempo {t + 1:g}: {a} sobre {ac.t}")
            t += d

if __name__ == "__main__":
    sys.path.insert(0, AQUI)
    from partituras import MUSICAS
    quer = sys.argv[1:] or list(MUSICAS)
    with tempfile.TemporaryDirectory() as tmp:
        for q in quer: grava(MUSICAS[q](), tmp)
    voltas = {k: round(f().volta, 4) for k, f in sorted(MUSICAS.items())}
    open(f"{SAIDA}/tabela.json", "w").write(json.dumps(voltas, indent=1) + "\n")
