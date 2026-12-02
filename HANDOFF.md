# Handoff — Tombola digitale (3.9.x)

## Stato
- Rilascio 3.9.1 pubblicato su GitHub (tag `v3.9.1`), solo binario Linux (.deb) + portatile HTML.
- Windows non compilabile in questo ambiente (mancano mingw-w64 e NSIS); macOS saltato (mancava rsvg-convert).
- I file da allegare alla Release restano in `pd/dist/github/rilascio-3.9.1/`.

## Modulo tombola
- Python: `src/server/pd_tombola.py` (importato da `pd_server.py` come `pd_tombola`).
- C (Windows): `windows/src/pd_tombola.c`, prototipo in `windows/src/pd.h`, dispatch in `windows/src/pd_api.c`
  (`/api/tombola*` prima di `/api/tablet`).
- Partita in memoria (`TOMBO`), protetta da `RLock`; nessun dato su disco; si azzera alla chiusura.
- Cartelle 3×9 valide (`genera_cartella`), max 200 giocatori, registrazione con nome/cognome (regex 2–30),
  estrazione senza ripetizioni, segnatura con toggle, vittorie Ambo→Tombola, stampa cartelle dal PC.

## API
- `GET /api/tombola` — stato + propria cartella (se token).
- `GET /api/tombola/cartelle` — tutte le cartelle (solo PC, per stampa).
- `POST /api/tombola/giocatore` — nome/cognome → cartella.
- `POST /api/tombola/segna` — toggle numero.
- `POST /api/tombola/estrai` — estrae un numero (solo PC).
- `POST /api/tombola/nuova` — nuova partita (solo PC).
- Ai tablet (ospite): solo lettura `/api/tombola` e `giocatore`/`segna`; `cartelle`/`estrai`/`nuova` → 403.

## Pagina e QR
- `src/web/tombola.html`: il telefono apre il cartellone, scrive nome/cognome, riceve la cartella con numero
  progressivo, tocca i numeri usciti; il cartellone (estrazione, stampa) resta sul PC.
- Flusso QR: la condivisione tablet (`?c=CODICE`) vale anche per la tombola — `/tombola.html?c=CODICE`
  → 303 + cookie di sessione; `pd_tablet` accetta `/tombola.html` nella lista bianca e `/api/tombola*`
  (solo lettura + giocatore/segna). Estrazioni e stampa restano sul PC (403 dai telefoni).

## Limite del server Windows
- L'ascolto dei tablet (TCP 8768) condivide lo stesso oggetto `TOMBO` con il server principale.
- Il server Windows è a 32 bit e usa solo API presenti in XP; nessun dato della tombola su disco.
- Test: `tests/test_windows_api.py` copre il flusso (QR → registrazione → estrazione → segnatura → 403).

## File toccati (3.9.0/3.9.1)
- `src/server/pd_tombola.py`, `windows/src/pd_tombola.c`, `windows/src/pd_api.c`, `windows/src/pd_tablet.c`,
  `windows/src/pd.h`, `src/web/tombola.html`, `src/web/js/festivita.js`, `tests/test_windows_api.py`.
