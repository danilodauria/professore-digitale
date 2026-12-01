# -*- coding: utf-8 -*-
# ==============================================================================
#  Professore Digitale - Tombola digitale (cartelle sui telefoni via QR)
#  Autore: Danilo D'Auria - Licenza MIT
#
#  Il cartellone resta sul computer del facilitatore; i telefoni della stessa
#  rete Wi-Fi aprono la pagina /tombola.html (QR con il codice della
#  condivisione tablet), scrivono nome e cognome, ricevono una cartella con un
#  numero progressivo e toccano i numeri usciti. Lo stato vive in memoria in
#  questo processo: il server principale (127.0.0.1) e il server dei tablet
#  (0.0.0.0:8768) condividono lo stesso oggetto TOMBO.
#  Nessun dato personale viene salvato su disco e la partita si azzera alla
#  chiusura del programma.
# ==============================================================================
import random
import re
import secrets
import threading
import time

MAX_GIOCATORI = 200
RE_NOME = re.compile(r"^[0-9A-Za-zÀ-ÖØ-öø-ÿ' .-]{2,30}$")


def _pulisci(testo):
    s = re.sub(r"\s+", " ", str(testo or "")).strip()
    if not RE_NOME.match(s):
        raise ValueError("nome o cognome non valido (2-30 lettere)")
    return s


def genera_cartella(rnd=None):
    """Cartella 3x9 valida: 15 numeri, 5 per riga, al massimo 3 per colonna,
    numeri della colonna c presi da 10*c+1 .. 10*c+10 e in ordine crescente."""
    rnd = rnd or random
    for _tentativo in range(200):
        conteggio = [0] * 9
        righe = []
        for _r in range(3):
            colonne = list(range(9))
            rnd.shuffle(colonne)
            colonne.sort(key=lambda c: conteggio[c])       # prima le colonne piu' libere
            scelte = []
            for c in colonne:
                if conteggio[c] < 3:
                    scelte.append(c)
                if len(scelte) == 5:
                    break
            if len(scelte) != 5:
                break
            for c in scelte:
                conteggio[c] += 1
            righe.append(sorted(scelte))
        if len(righe) != 3:
            continue
        cartella = [[0] * 9 for _ in range(3)]
        for c in range(9):
            righe_col = [r for r in range(3) if c in righe[r]]
            if not righe_col:
                continue
            numeri = sorted(rnd.sample(range(c * 10 + 1, c * 10 + 11), len(righe_col)))
            for r, n in zip(righe_col, numeri):
                cartella[r][c] = n
        if all(sum(1 for v in riga if v) == 5 for riga in cartella):
            return cartella
    raise RuntimeError("non riesco a generare una cartella")


def _vittoria(cartella, segnati):
    """Etichetta della vittoria migliore: Ambo, Terno, Quaterna, Cinquina, Tombola."""
    tutti = [v for riga in cartella for v in riga if v]
    if tutti and all(v in segnati for v in tutti):
        return "Tombola!"
    migliore = ""
    valori = {"Ambo": 2, "Terno": 3, "Quaterna": 4, "Cinquina": 5}
    for riga in cartella:
        numeri = [v for v in riga if v]
        if not numeri:
            continue
        cnt = sum(1 for v in numeri if v in segnati)
        for nome, soglia in valori.items():
            if cnt == soglia and (not migliore or valori[nome] > valori[migliore]):
                migliore = nome
    return migliore


class Tombola(object):
    """Una sola partita per server, protetta da un lucchetto (richieste concorrenti)."""

    def __init__(self):
        self.lock = threading.RLock()
        self.partita = time.time()
        self.estratti = []
        self.ultimo = None
        self.finita = False
        self.giocatori = []

    def nuova(self):
        with self.lock:
            self.partita = time.time()
            self.estratti = []
            self.ultimo = None
            self.finita = False
            self.giocatori = []
            return self.stato(None)

    def registra(self, nome, cognome, token):
        nome, cognome = _pulisci(nome), _pulisci(cognome)
        if not token:
            raise ValueError("aprite la pagina dal collegamento del telefono")
        with self.lock:
            for g in self.giocatori:
                if g["token"] == token:
                    g["nome"], g["cognome"] = nome, cognome
                    return self._giocatore(g)
            if len(self.giocatori) >= MAX_GIOCATORI:
                raise ValueError("la partita è piena")
            g = {"id": secrets.token_hex(6), "token": token, "nome": nome, "cognome": cognome,
                 "numero": len(self.giocatori) + 1, "cartella": genera_cartella(), "segnati": set()}
            self.giocatori.append(g)
            return self._giocatore(g)

    def estrai(self):
        with self.lock:
            if self.finita:
                return self.stato(None)
            disponibili = [n for n in range(1, 91) if n not in self.estratti]
            if not disponibili:
                self.finita = True
                return self.stato(None)
            numero = random.choice(disponibili)
            self.estratti.append(numero)
            self.ultimo = numero
            if len(self.estratti) >= 90:
                self.finita = True
            return self.stato(None)

    def segna(self, numero, token):
        try:
            n = int(numero)
        except (TypeError, ValueError):
            raise ValueError("numero non valido")
        with self.lock:
            if n not in self.estratti:
                raise ValueError("questo numero non è ancora uscito")
            g = None
            for x in self.giocatori:
                if x["token"] == token:
                    g = x
                    break
            if not g:
                raise ValueError("prima scrivete nome e cognome")
            if n not in [v for riga in g["cartella"] for v in riga if v]:
                raise ValueError("il numero non è nella vostra cartella")
            if n in g["segnati"]:
                g["segnati"].discard(n)          # un tocco sbagliato si puo' annullare
            else:
                g["segnati"].add(n)
            return self._giocatore(g)

    def cartelle(self):
        """Tutte le cartelle (solo per la stampa dal computer del facilitatore)."""
        with self.lock:
            return [{"numero": g["numero"], "nome": g["nome"], "cognome": g["cognome"],
                     "cartella": g["cartella"], "segnati": sorted(g["segnati"]),
                     "vittoria": _vittoria(g["cartella"], g["segnati"])} for g in self.giocatori]

    def _giocatore(self, g):
        return {"numero": g["numero"], "nome": g["nome"], "cognome": g["cognome"],
                "cartella": g["cartella"], "segnati": sorted(g["segnati"]),
                "vittoria": _vittoria(g["cartella"], g["segnati"])}

    def stato(self, token):
        with self.lock:
            mio = None
            if token:
                for g in self.giocatori:
                    if g["token"] == token:
                        mio = self._giocatore(g)
                        break
            giocatori = [{"numero": g["numero"], "nome": g["nome"], "cognome": g["cognome"],
                          "segnati": len(g["segnati"]),
                          "vittoria": _vittoria(g["cartella"], g["segnati"])}
                         for g in self.giocatori]
            return {"ok": True, "partita": int(self.partita), "estratti": list(self.estratti),
                    "ultimo": self.ultimo, "finita": self.finita,
                    "giocatori": giocatori, "mio": mio}


TOMBO = Tombola()


def gestisci(metodo, path, corpo, token, ospite):
    """Dispatcher delle API /api/tombola*. Restituisce (codice, oggetto)."""
    if metodo == "GET" and path == "/api/tombola":
        return 200, TOMBO.stato(token)
    if metodo == "GET" and path == "/api/tombola/cartelle":
        if ospite:
            raise PermissionError("le cartelle si stampano dal computer del facilitatore")
        return 200, {"ok": True, "cartelle": TOMBO.cartelle()}
    if metodo == "POST":
        corpo = corpo or {}
        if path == "/api/tombola/giocatore":
            if not token:
                raise PermissionError("aprite la pagina dal telefono")
            return 200, TOMBO.registra(corpo.get("nome"), corpo.get("cognome"), token)
        if path == "/api/tombola/segna":
            if not token:
                raise PermissionError("aprite la pagina dal telefono")
            return 200, TOMBO.segna(corpo.get("numero"), token)
        if ospite:      # estrazione e nuova partita solo dal computer del facilitatore
            raise PermissionError("l'estrazione si fa dal computer del facilitatore")
        if path == "/api/tombola/estrai":
            return 200, TOMBO.estrai()
        if path == "/api/tombola/nuova":
            return 200, TOMBO.nuova()
    raise ValueError("API tombola sconosciuta")
