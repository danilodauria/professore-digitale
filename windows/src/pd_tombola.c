/* Professore Digitale per Windows - Tombola digitale (cartelle sui telefoni via QR)
 * Stesso comportamento di src/server/pd_tombola.py:
 *   - il cartellone resta sul PC; i telefoni aprono /tombola.html con il codice della
 *     condivisione tablet (?c=CODICE), scrivono nome e cognome, ricevono una cartella
 *     con un numero progressivo e toccano i numeri usciti;
 *   - una sola partita per programma, protetta da un lucchetto (richieste insieme);
 *   - stato solo in memoria: nessun dato personale su disco, si azzera alla chiusura;
 *   - cartella 3x9 valida: 15 numeri, 5 per riga, al massimo 3 per colonna, numeri
 *     della colonna c presi da 10*c+1 .. 10*c+10 e in ordine crescente.
 * API: GET /api/tombola, /api/tombola/cartelle (solo PC);
 *      POST /api/tombola/giocatore, /segna (telefoni e PC), /estrai, /nuova (solo PC).
 * Compatibile con Windows XP SP3 (CryptGenRandom). Ideato e sviluppato da Danilo D'Auria - Licenza MIT */
#include "pd.h"
#include <wincrypt.h>
#include <time.h>

#define TB_MAX_GIOCATORI 200

typedef struct {
    char token[33];
    char id[13];
    char nome[160];
    char cognome[160];
    int numero;
    unsigned char cartella[3][9];
    unsigned char segnati[91];
} tb_giocatore;

static CRITICAL_SECTION TB;
static LONG tb_init = 0;
static tb_giocatore tb_g[TB_MAX_GIOCATORI];
static int tb_ng = 0;
static unsigned char tb_estratti[91];      /* tb_estratti[n] = 1 se il numero n e' uscito */
static unsigned char tb_ordine[90];        /* i numeri usciti, nell'ordine di estrazione */
static int tb_ne = 0, tb_ultimo = 0, tb_finita = 0;
static long tb_partita = 0;

static void tlock(void) { if (InterlockedCompareExchange(&tb_init, 1, 0) == 0) InitializeCriticalSection(&TB); EnterCriticalSection(&TB); }
static void tunlock(void) { LeaveCriticalSection(&TB); }

/* ------------------------------------------------------------------ numeri casuali (CryptGenRandom, presente in XP) */
static int tb_casuale(unsigned char *b, DWORD n) {
    HCRYPTPROV p;
    if (!CryptAcquireContextW(&p, NULL, NULL, PROV_RSA_FULL, CRYPT_VERIFYCONTEXT | CRYPT_SILENT)) return 0;
    BOOL ok = CryptGenRandom(p, n, b);
    CryptReleaseContext(p, 0);
    return ok ? 1 : 0;
}
static unsigned tb_seme = 0;
static unsigned tb_intero(unsigned max) {          /* 0 <= valore < max */
    unsigned char b[4] = { 0, 0, 0, 0 };
    if (!tb_casuale(b, 4)) {                       /* rete di sicurezza: orologio e contatore */
        LARGE_INTEGER q; QueryPerformanceCounter(&q);
        unsigned v = (unsigned)q.LowPart ^ (unsigned)GetTickCount() ^ (++tb_seme * 2654435761u);
        b[0] = (unsigned char)v; b[1] = (unsigned char)(v >> 8); b[2] = (unsigned char)(v >> 16); b[3] = (unsigned char)(v >> 24);
    }
    unsigned v = ((unsigned)b[0] << 24) | ((unsigned)b[1] << 16) | ((unsigned)b[2] << 8) | b[3];
    return max ? v % max : 0;
}
static void tb_esadecimale(char *out, int nbyte) {
    unsigned char b[32];
    if (nbyte > 32) nbyte = 32;
    if (!tb_casuale(b, (DWORD)nbyte)) for (int i = 0; i < nbyte; i++) b[i] = (unsigned char)tb_intero(256);
    for (int i = 0; i < nbyte; i++) snprintf(out + 2 * i, 3, "%02x", b[i]);
}

/* ------------------------------------------------------------------ nome e cognome (come _pulisci di pd_tombola.py) */
static unsigned tb_cp(const unsigned char *s, int *len) {
    unsigned c = s[0];
    if (c < 0x80) { *len = 1; return c; }
    if (c >= 0xC2 && c <= 0xDF && (s[1] & 0xC0) == 0x80) {
        *len = 2; return ((c & 0x1Fu) << 6) | (s[1] & 0x3Fu);
    }
    if (c >= 0xE0 && c <= 0xEF && (s[1] & 0xC0) == 0x80 && (s[2] & 0xC0) == 0x80) {
        *len = 3; return ((c & 0x0Fu) << 12) | ((s[1] & 0x3Fu) << 6) | (s[2] & 0x3Fu);
    }
    if (c >= 0xF0 && c <= 0xF4 && (s[1] & 0xC0) == 0x80 && (s[2] & 0xC0) == 0x80 && (s[3] & 0xC0) == 0x80) {
        *len = 4; return ((c & 0x07u) << 18) | ((s[1] & 0x3Fu) << 12) | ((s[2] & 0x3Fu) << 6) | (s[3] & 0x3Fu);
    }
    *len = 0; return 0xFFFFFFFFu;
}
/* spazi ridotti a uno, senza spazi ai lati; 2-30 caratteri tra lettere, cifre, apostrofo, punto, trattino */
static int tb_pulisci(const char *in, char *out, size_t n) {
    const unsigned char *p = (const unsigned char *)(in ? in : "");
    while (*p == ' ' || *p == '\t' || *p == '\n' || *p == '\r') p++;
    size_t o = 0; int caratteri = 0, spazio = 0;
    while (*p) {
        unsigned char ch = *p;
        if (ch == ' ' || ch == '\t' || ch == '\n' || ch == '\r') { spazio = 1; p++; continue; }
        if (spazio && caratteri) {
            if (o + 1 >= n || ++caratteri > 30) return 0;
            out[o++] = ' ';
        }
        spazio = 0;
        int passo = 0; unsigned cp = tb_cp(p, &passo);
        if (!passo) return 0;
        int ok = (cp >= '0' && cp <= '9') || (cp >= 'A' && cp <= 'Z') || (cp >= 'a' && cp <= 'z') ||
                 cp == '\'' || cp == '.' || cp == '-' ||
                 (cp >= 0xC0 && cp <= 0xD6) || (cp >= 0xD8 && cp <= 0xF6) || (cp >= 0xF8 && cp <= 0xFF);
        if (!ok || o + (size_t)passo >= n || ++caratteri > 30) return 0;
        memcpy(out + o, p, (size_t)passo);
        o += (size_t)passo; p += passo;
    }
    out[o] = 0;
    return caratteri >= 2;
}

/* ------------------------------------------------------------------ cartella e vittoria (come genera_cartella / _vittoria) */
static int tb_genera(unsigned char cart[3][9]) {
    for (int tentativo = 0; tentativo < 200; tentativo++) {
        int conteggio[9] = { 0, 0, 0, 0, 0, 0, 0, 0, 0 }, righe[3][5], ok = 1;
        for (int r = 0; r < 3; r++) {
            int col[9];
            for (int c = 0; c < 9; c++) col[c] = c;
            for (int i = 8; i > 0; i--) { int j = (int)tb_intero((unsigned)(i + 1)); int t = col[i]; col[i] = col[j]; col[j] = t; }
            /* ordine crescente di conteggio, stabile (prima le colonne piu' libere) */
            for (int i = 1; i < 9; i++) {
                int x = col[i], j = i - 1;
                while (j >= 0 && conteggio[col[j]] > conteggio[x]) { col[j + 1] = col[j]; j--; }
                col[j + 1] = x;
            }
            int k = 0;
            for (int i = 0; i < 9 && k < 5; i++) { int c = col[i]; if (conteggio[c] < 3) righe[r][k++] = c; }
            if (k != 5) { ok = 0; break; }
            for (int i = 0; i < 5; i++) conteggio[righe[r][i]]++;
        }
        if (!ok) continue;
        memset(cart, 0, 27);
        for (int c = 0; c < 9; c++) {
            int righe_col[3], nr = 0;
            for (int r = 0; r < 3; r++) {
                int dentro = 0;
                for (int i = 0; i < 5; i++) if (righe[r][i] == c) dentro = 1;
                if (dentro) righe_col[nr++] = r;
            }
            if (!nr) continue;
            int numeri[10];
            for (int i = 0; i < 10; i++) numeri[i] = c * 10 + 1 + i;
            for (int i = 9; i > 0; i--) { int j = (int)tb_intero((unsigned)(i + 1)); int t = numeri[i]; numeri[i] = numeri[j]; numeri[j] = t; }
            for (int i = 1; i < nr; i++) {
                int x = numeri[i], j = i - 1;
                while (j >= 0 && numeri[j] > x) { numeri[j + 1] = numeri[j]; j--; }
                numeri[j + 1] = x;
            }
            for (int i = 0; i < nr; i++) cart[righe_col[i]][c] = (unsigned char)numeri[i];
        }
        int valida = 1;
        for (int r = 0; r < 3; r++) {
            int q = 0;
            for (int c = 0; c < 9; c++) if (cart[r][c]) q++;
            if (q != 5) valida = 0;
        }
        if (valida) return 1;
    }
    return 0;
}
static const char *tb_vittoria(const unsigned char cart[3][9], const unsigned char seg[91]) {
    int totale = 0, tutti = 1;
    for (int r = 0; r < 3; r++)
        for (int c = 0; c < 9; c++) {
            int v = cart[r][c];
            if (v) { totale++; if (!seg[v]) tutti = 0; }
        }
    if (totale && tutti) return "Tombola!";
    static const char *nomi[6] = { "", "", "Ambo", "Terno", "Quaterna", "Cinquina" };
    int migliore = 0;
    for (int r = 0; r < 3; r++) {
        int cnt = 0;
        for (int c = 0; c < 9; c++) if (cart[r][c] && seg[cart[r][c]]) cnt++;
        if (cnt >= 2 && cnt <= 5 && cnt > migliore) migliore = cnt;
    }
    return migliore ? nomi[migliore] : "";
}
static int tb_trova(const char *token) {          /* con il lock preso */
    if (!token || !*token) return -1;
    for (int i = 0; i < tb_ng; i++) if (!strcmp(tb_g[i].token, token)) return i;
    return -1;
}

/* ------------------------------------------------------------------ JSON (stesse risposte di pd_tombola.py) */
static void tb_giocatore_json(buf_t *b, const tb_giocatore *g) {
    buf_addf(b, "{\"numero\": %d, \"nome\": ", g->numero);
    json_str(b, g->nome);
    buf_adds(b, ", \"cognome\": ");
    json_str(b, g->cognome);
    buf_adds(b, ", \"cartella\": [");
    for (int r = 0; r < 3; r++) {
        if (r) buf_adds(b, ", ");
        buf_adds(b, "[");
        for (int c = 0; c < 9; c++) { if (c) buf_adds(b, ", "); buf_addf(b, "%d", (int)g->cartella[r][c]); }
        buf_adds(b, "]");
    }
    buf_adds(b, "], \"segnati\": [");
    int primo = 1;
    for (int n = 1; n <= 90; n++) if (g->segnati[n]) { if (!primo) buf_adds(b, ", "); primo = 0; buf_addf(b, "%d", n); }
    buf_adds(b, "], \"vittoria\": ");
    json_str(b, tb_vittoria(g->cartella, g->segnati));
    buf_adds(b, "}");
}
static void tb_stato_json(buf_t *b, const char *token) {
    tlock();
    if (!tb_partita) tb_partita = (long)time(NULL);
    buf_adds(b, "{\"ok\": true, \"partita\": ");
    buf_addf(b, "%ld", tb_partita);
    buf_adds(b, ", \"estratti\": [");
    for (int i = 0; i < tb_ne; i++) { if (i) buf_adds(b, ", "); buf_addf(b, "%d", (int)tb_ordine[i]); }
    buf_adds(b, "], \"ultimo\": ");
    if (tb_ultimo) buf_addf(b, "%d", tb_ultimo); else buf_adds(b, "null");
    buf_addf(b, ", \"finita\": %s, \"giocatori\": [", tb_finita ? "true" : "false");
    for (int i = 0; i < tb_ng; i++) {
        int quanti = 0;
        for (int n = 1; n <= 90; n++) if (tb_g[i].segnati[n]) quanti++;
        if (i) buf_adds(b, ", ");
        buf_addf(b, "{\"numero\": %d, \"nome\": ", tb_g[i].numero);
        json_str(b, tb_g[i].nome);
        buf_adds(b, ", \"cognome\": ");
        json_str(b, tb_g[i].cognome);
        buf_addf(b, ", \"segnati\": %d, \"vittoria\": ", quanti);
        json_str(b, tb_vittoria(tb_g[i].cartella, tb_g[i].segnati));
        buf_adds(b, "}");
    }
    buf_adds(b, "], \"mio\": ");
    int i = tb_trova(token);
    if (i >= 0) tb_giocatore_json(b, &tb_g[i]); else buf_adds(b, "null");
    buf_adds(b, "}");
    tunlock();
}
static void tb_cartelle_json(buf_t *b) {
    tlock();
    buf_adds(b, "{\"ok\": true, \"cartelle\": [");
    for (int i = 0; i < tb_ng; i++) { if (i) buf_adds(b, ", "); tb_giocatore_json(b, &tb_g[i]); }
    buf_adds(b, "]}");
    tunlock();
}

/* ------------------------------------------------------------------ azioni */
static int tb_registra(const char *nome, const char *cognome, const char *token, buf_t *out, char *err, size_t errn) {
    char n[160], c[160];
    if (!tb_pulisci(nome, n, sizeof n) || !tb_pulisci(cognome, c, sizeof c)) {
        snprintf(err, errn, "nome o cognome non valido (2-30 lettere)");
        return 400;
    }
    if (!token || !*token) { snprintf(err, errn, "aprite la pagina dal collegamento del telefono"); return 400; }
    tlock();
    int i = tb_trova(token);
    if (i >= 0) {
        snprintf(tb_g[i].nome, sizeof tb_g[i].nome, "%s", n);
        snprintf(tb_g[i].cognome, sizeof tb_g[i].cognome, "%s", c);
        tb_giocatore_json(out, &tb_g[i]);
        tunlock();
        return 200;
    }
    if (tb_ng >= TB_MAX_GIOCATORI) {
        tunlock();
        snprintf(err, errn, "la partita è piena");
        return 400;
    }
    tb_giocatore g;
    memset(&g, 0, sizeof g);
    if (!tb_genera(g.cartella)) {
        tunlock();
        snprintf(err, errn, "non riesco a generare una cartella");
        return 500;
    }
    snprintf(g.token, sizeof g.token, "%s", token);
    tb_esadecimale(g.id, 6);
    snprintf(g.nome, sizeof g.nome, "%s", n);
    snprintf(g.cognome, sizeof g.cognome, "%s", c);
    g.numero = tb_ng + 1;
    tb_g[tb_ng++] = g;
    tb_giocatore_json(out, &tb_g[tb_ng - 1]);
    tunlock();
    return 200;
}
static int tb_segna(int numero, const char *token, buf_t *out, char *err, size_t errn) {
    tlock();
    int uscito = numero >= 1 && numero <= 90 && tb_estratti[numero];
    if (!uscito) { tunlock(); snprintf(err, errn, "questo numero non è ancora uscito"); return 400; }
    int i = tb_trova(token);
    if (i < 0) { tunlock(); snprintf(err, errn, "prima scrivete nome e cognome"); return 400; }
    int dentro = 0;
    for (int r = 0; r < 3; r++)
        for (int c = 0; c < 9; c++) if (tb_g[i].cartella[r][c] == numero) dentro = 1;
    if (!dentro) { tunlock(); snprintf(err, errn, "il numero non è nella vostra cartella"); return 400; }
    tb_g[i].segnati[numero] = tb_g[i].segnati[numero] ? 0 : 1;   /* un tocco sbagliato si puo' annullare */
    tb_giocatore_json(out, &tb_g[i]);
    tunlock();
    return 200;
}
static void tb_estrai(void) {
    tlock();
    if (!tb_finita) {
        int disponibili = 0;
        for (int n = 1; n <= 90; n++) if (!tb_estratti[n]) disponibili++;
        if (!disponibili) tb_finita = 1;
        else {
            int k = (int)tb_intero((unsigned)disponibili), scelto = 0;
            for (int n = 1; n <= 90; n++) if (!tb_estratti[n]) { if (k-- == 0) { scelto = n; break; } }
            tb_estratti[scelto] = 1;
            tb_ordine[tb_ne++] = (unsigned char)scelto;
            tb_ultimo = scelto;
            if (tb_ne >= 90) tb_finita = 1;
        }
    }
    tunlock();
}
static void tb_nuova(void) {
    tlock();
    tb_partita = (long)time(NULL);
    tb_ne = 0; tb_ultimo = 0; tb_finita = 0; tb_ng = 0;
    memset(tb_estratti, 0, sizeof tb_estratti);
    tunlock();
}

/* ------------------------------------------------------------------ API */
static jv *tb_corpo(req_t *r, char *err, size_t errn) {
    if (strcmp(r->ctype, "application/json")) { snprintf(err, errn, "Content-Type deve essere application/json"); return NULL; }
    if (!r->body_len) return jnew(J_OBJ);
    return json_parse(r->body, r->body_len, err, errn);
}
static int tb_numero(const jv *v, int *fuori) {
    *fuori = 0;
    if (!v) return 0;
    if (v->t == J_NUM) { *fuori = (int)v->num; return 1; }
    if (v->t == J_TRUE) { *fuori = 1; return 1; }
    if (v->t == J_FALSE) { *fuori = 0; return 1; }
    if (v->t == J_STR) {
        const char *p = v->str;
        while (*p == ' ' || *p == '\t') p++;
        char *fine = NULL;
        long x = strtol(p, &fine, 10);
        if (fine == p) return 0;
        while (*fine == ' ' || *fine == '\t') fine++;
        if (*fine) return 0;
        *fuori = (int)x;
        return 1;
    }
    return 0;
}

void tombola_api(req_t *r, int post) {
    const char *path = r->path;
    int code = 200;
    char err[300] = "";
    buf_t b; buf_init(&b);
    jv *req = NULL;

    if (!post) {
        if (!strcmp(path, "/api/tombola")) tb_stato_json(&b, r->token);
        else if (!strcmp(path, "/api/tombola/cartelle")) {
            if (r->ospite) { code = 403; snprintf(err, sizeof err, "le cartelle si stampano dal computer del facilitatore"); }
            else tb_cartelle_json(&b);
        } else { code = 400; snprintf(err, sizeof err, "API tombola sconosciuta"); }
    } else {
        req = tb_corpo(r, err, sizeof err);
        if (!req) code = 400;
        else if (!strcmp(path, "/api/tombola/giocatore")) {
            if (!r->token[0]) { code = 403; snprintf(err, sizeof err, "aprite la pagina dal telefono"); }
            else code = tb_registra(jstr(req, "nome", ""), jstr(req, "cognome", ""), r->token, &b, err, sizeof err);
        } else if (!strcmp(path, "/api/tombola/segna")) {
            int fuori = 0;
            if (!r->token[0]) { code = 403; snprintf(err, sizeof err, "aprite la pagina dal telefono"); }
            else if (!tb_numero(jget(req, "numero"), &fuori)) { code = 400; snprintf(err, sizeof err, "numero non valido"); }
            else code = tb_segna(fuori, r->token, &b, err, sizeof err);
        } else if (r->ospite) {     /* estrazione e nuova partita solo dal PC del facilitatore */
            code = 403; snprintf(err, sizeof err, "l'estrazione si fa dal computer del facilitatore");
        } else if (!strcmp(path, "/api/tombola/estrai")) { tb_estrai(); tb_stato_json(&b, r->token); }
        else if (!strcmp(path, "/api/tombola/nuova")) { tb_nuova(); tb_stato_json(&b, r->token); }
        else { code = 400; snprintf(err, sizeof err, "API tombola sconosciuta"); }
    }
    if (code == 200) send_json(r, code, &b); else send_error(r, code, err);
    buf_free(&b);
    json_free(req);
}
