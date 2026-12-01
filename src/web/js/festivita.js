/* ==============================================================================
 *  PROFESSORE DIGITALE - Festivita
 *  Sezione con calendario ad albero (12 mesi -> feste principali italiane),
 *  apertura automatica del nodo del periodo in corso, tombola interattiva con
 *  cartellone, cartelle digitali sui telefoni (QR) e stampa delle cartelle.
 *  Il Professore cambia aspetto seguendo lo stesso calendario (js/eyes.js).
 *  JavaScript puro (ES5), nessuna libreria. Ideato e sviluppato da Danilo D'Auria - Licenza MIT
 *  Contenuti CC BY-NC-SA 4.0
 * ============================================================================== */
(function () {
  "use strict";
  var PD = window.PD || (window.PD = {});
  var esc = PD.esc || function (s) {
    return String(s == null ? "" : s).replace(/[&<>"']/g, function (c) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c];
    });
  };

  var ALBERO = [
    { id: "gen", nome: "Gennaio", ico: "❄️", figli: [
      { id: "capodanno", nome: "Capodanno (1 gennaio)", ico: "🎆", dal: "12-31", al: "01-02", gioco: null },
      { id: "befana", nome: "Epifania / Befana (6 gennaio)", ico: "🧙‍♀️", dal: "01-03", al: "01-08", gioco: null }
    ]},
    { id: "feb", nome: "Febbraio", ico: "🎭", figli: [
      { id: "carnevale", nome: "Carnevale", ico: "🎭", dal: "02-01", al: "02-20", gioco: null }
    ]},
    { id: "mar", nome: "Marzo", ico: "🌸", figli: [
      { id: "primavera", nome: "Inizio primavera (21 marzo)", ico: "🌸", dal: "03-19", al: "03-23", gioco: null }
    ]},
    { id: "apr", nome: "Aprile", ico: "🐣", figli: [
      { id: "pasqua", nome: "Pasqua e Pasquetta", ico: "🐣", dal: "03-25", al: "04-10", gioco: null },
      { id: "liberazione", nome: "Festa della Liberazione (25 aprile)", ico: "🇮🇹", dal: "04-23", al: "04-27", gioco: null }
    ]},
    { id: "mag", nome: "Maggio", ico: "🌸", figli: [
      { id: "lavoro", nome: "Festa dei Lavoratori (1 maggio)", ico: "🛠️", dal: "04-29", al: "05-03", gioco: null },
      { id: "mamma", nome: "Festa della mamma (seconda domenica)", ico: "💐", dal: "05-08", al: "05-14", gioco: null }
    ]},
    { id: "giu", nome: "Giugno", ico: "☀️", figli: [
      { id: "repubblica", nome: "Festa della Repubblica (2 giugno)", ico: "🇮🇹", dal: "05-31", al: "06-04", gioco: null }
    ]},
    { id: "lug", nome: "Luglio", ico: "☀️", figli: [
      { id: "estate", nome: "Inizio estate", ico: "☀️", dal: "06-20", al: "07-05", gioco: null }
    ]},
    { id: "ago", nome: "Agosto", ico: "🏖️", figli: [
      { id: "ferragosto", nome: "Ferragosto (15 agosto)", ico: "🏖️", dal: "08-13", al: "08-17", gioco: null }
    ]},
    { id: "set", nome: "Settembre", ico: "🍂", figli: [
      { id: "autunno", nome: "Inizio autunno", ico: "🍂", dal: "09-21", al: "09-25", gioco: null }
    ]},
    { id: "ott", nome: "Ottobre", ico: "🎃", figli: [
      { id: "sanfrancesco", nome: "San Francesco (4 ottobre)", ico: "🕊️", dal: "10-02", al: "10-06", gioco: null }
    ]},
    { id: "nov", nome: "Novembre", ico: "🕯️", figli: [
      { id: "ognissanti", nome: "Ognissanti (1 novembre)", ico: "🕯️", dal: "10-30", al: "11-03", gioco: null },
      { id: "morti", nome: "Commemorazione dei defunti (2 novembre)", ico: "🕯️", dal: "11-01", al: "11-03", gioco: null }
    ]},
    { id: "dic", nome: "Dicembre", ico: "🎄", figli: [
      { id: "immacolata", nome: "Immacolata (8 dicembre)", ico: "✨", dal: "12-06", al: "12-10", gioco: null },
      { id: "natale", nome: "Natale (25 dicembre)", ico: "🎄", dal: "12-01", al: "12-26", gioco: "tombola" },
      { id: "stefano", nome: "Santo Stefano (26 dicembre)", ico: "🎄", dal: "12-25", al: "12-27", gioco: null },
      { id: "capodanno2", nome: "Vigilia di Capodanno (31 dicembre)", ico: "🎆", dal: "12-29", al: "12-31", gioco: null }
    ]}
  ];

  function oggiKey() {
    var d = new Date();
    var m = d.getMonth() + 1, g = d.getDate();
    return (m < 10 ? "0" : "") + m + "-" + (g < 10 ? "0" : "") + g;
  }
  function inPeriodo(dal, al) {
    var k = oggiKey();
    if (dal <= al) return k >= dal && k <= al;
    return k >= dal || k <= al;
  }
  function nodoInCorso() {
    for (var i = 0; i < ALBERO.length; i++) {
      var m = ALBERO[i];
      for (var j = 0; j < m.figli.length; j++) {
        var f = m.figli[j];
        if (inPeriodo(f.dal, f.al)) return { mese: m, festa: f };
      }
    }
    return null;
  }

  /* Il costume del Professore (js/eyes.js) usa questa stessa fonte. */
  PD.festaOggi = function () {
    var n = nodoInCorso();
    return n ? { id: n.festa.id, nome: n.festa.nome, ico: n.festa.ico, dal: n.festa.dal, al: n.festa.al } : null;
  };
  PD.festeCalendario = ALBERO;

  /* -------------------------------------------------------------------------
   *  Cartelle (stessa regola del server, per la modalita' senza rete)
   * ----------------------------------------------------------------------- */
  function mescola(a) {
    for (var i = a.length - 1; i > 0; i--) { var j = Math.floor(Math.random() * (i + 1)), t = a[i]; a[i] = a[j]; a[j] = t; }
    return a;
  }
  function generaCartella() {
    for (var tentativo = 0; tentativo < 200; tentativo++) {
      var conteggio = [0, 0, 0, 0, 0, 0, 0, 0, 0], righe = [], ok = true;
      for (var r = 0; r < 3; r++) {
        var colonne = mescola([0, 1, 2, 3, 4, 5, 6, 7, 8]);
        colonne.sort(function (a, b) { return conteggio[a] - conteggio[b]; });
        var scelte = [];
        for (var i = 0; i < colonne.length && scelte.length < 5; i++) {
          if (conteggio[colonne[i]] < 3) scelte.push(colonne[i]);
        }
        if (scelte.length !== 5) { ok = false; break; }
        for (var s = 0; s < scelte.length; s++) conteggio[scelte[s]]++;
        scelte.sort(function (a, b) { return a - b; });
        righe.push(scelte);
      }
      if (!ok) continue;
      var cartella = [[0, 0, 0, 0, 0, 0, 0, 0, 0], [0, 0, 0, 0, 0, 0, 0, 0, 0], [0, 0, 0, 0, 0, 0, 0, 0, 0]];
      for (var c = 0; c < 9; c++) {
        var righeCol = [];
        for (var rr = 0; rr < 3; rr++) if (righe[rr].indexOf(c) >= 0) righeCol.push(rr);
        if (!righeCol.length) continue;
        var pool = [];
        for (var n = c * 10 + 1; n <= c * 10 + 10; n++) pool.push(n);
        var presi = [];
        for (var k = 0; k < righeCol.length; k++) presi.push(pool.splice(Math.floor(Math.random() * pool.length), 1)[0]);
        presi.sort(function (a, b) { return a - b; });
        for (var z = 0; z < righeCol.length; z++) cartella[righeCol[z]][c] = presi[z];
      }
      return cartella;
    }
    return [[0, 0, 0, 0, 0, 0, 0, 0, 0], [0, 0, 0, 0, 0, 0, 0, 0, 0], [0, 0, 0, 0, 0, 0, 0, 0, 0]];
  }
  function vittoria(cartella, segnati) {
    var tutti = [], r, c, v;
    for (r = 0; r < 3; r++) for (c = 0; c < 9; c++) { v = cartella[r][c]; if (v) tutti.push(v); }
    if (tutti.length && tutti.every(function (n) { return segnati.indexOf(n) >= 0; })) return "Tombola!";
    var migliore = "", valori = { Ambo: 2, Terno: 3, Quaterna: 4, Cinquina: 5 };
    for (r = 0; r < 3; r++) {
      var cnt = 0;
      for (c = 0; c < 9; c++) { v = cartella[r][c]; if (v && segnati.indexOf(v) >= 0) cnt++; }
      for (var nome in valori) {
        if (valori.hasOwnProperty(nome) && cnt === valori[nome] && (!migliore || valori[nome] > valori[migliore])) migliore = nome;
      }
    }
    return migliore;
  }

  /* -------------------------------------------------------------------------
   *  Stato della tombola
   * ----------------------------------------------------------------------- */
  var TOM = {
    server: false, rilevato: false, promessa: null,
    estratti: [], ultimo: null, finita: false, giocatori: [], condivisione: null,
    cartella: [], segnati: [], esito: "", caricando: false, poll: 0, firma: "", mio: null
  };

  function parla(testo) { if (PD.speak) { try { PD.speak(testo, true); } catch (e) {} } }
  function avviso(testo) {
    if (PD.toast) PD.toast(testo, 6000);
    var el = document.getElementById("fest-tombola-esito");
    if (el) el.textContent = testo;
  }
  function codiceBello(c) { return c ? c.slice(0, 3) + " " + c.slice(3) : ""; }

  function firmaStato() {
    var f = TOM.estratti.length + "|" + TOM.ultimo + "|" + (TOM.finita ? 1 : 0) + "|" + TOM.giocatori.length + "|";
    for (var i = 0; i < TOM.giocatori.length; i++) f += TOM.giocatori[i].numero + ":" + TOM.giocatori[i].segnati + ":" + (TOM.giocatori[i].vittoria || "") + ";";
    var st = TOM.condivisione;
    f += "|" + (st ? (st.attivo ? 1 : 0) + st.codice + (st.dispositivi ? st.dispositivi.length : 0) : "-");
    return f;
  }

  function applicaStato(s) {
    TOM.estratti = s.estratti || [];
    TOM.ultimo = s.ultimo == null ? null : s.ultimo;
    TOM.finita = !!s.finita;
    TOM.giocatori = s.giocatori || [];
    if (s.mio) TOM.mio = s.mio;
    for (var i = 0; i < TOM.giocatori.length; i++) {
      if (TOM.giocatori[i].vittoria) {
        TOM.esito = "🎉 Cartella n. " + TOM.giocatori[i].numero + " (" +
          TOM.giocatori[i].nome + " " + TOM.giocatori[i].cognome + "): " + TOM.giocatori[i].vittoria;
        break;
      }
    }
  }

  function rilevaServer() {
    if (TOM.rilevato) return TOM.promessa || Promise.resolve();
    TOM.rilevato = true;
    if (PD.ospite || !PD.api) { TOM.server = false; return Promise.resolve(); }
    TOM.promessa = PD.api("/api/tombola").then(function (s) {
      if (!s || s.ok !== true || !s.estratti) throw new Error("non è il server della tombola");
      TOM.server = true;
      applicaStato(s);
      return PD.api("/api/tablet").then(function (st) { TOM.condivisione = st; })
        .catch(function () { TOM.condivisione = null; });
    }).catch(function () { TOM.server = false; });
    return TOM.promessa;
  }

  function caricaStato(force) {
    if (!TOM.server) return Promise.resolve();
    return PD.api("/api/tombola").then(function (s) {
      applicaStato(s);
      var f = firmaStato();
      if (force || f !== TOM.firma) { TOM.firma = f; renderTombola(); }
    }).catch(function () {});
  }

  function urlGiocatori(st) {
    var u = (st.indirizzi && st.indirizzi[0]) || "";
    if (!u) return "";
    var i = u.indexOf("?");
    var base = (i >= 0 ? u.slice(0, i) : u).replace(/\/+$/, "");
    var coda = i >= 0 ? u.slice(i) : "";
    if (coda.indexOf("c=") < 0 && st.codice) coda = "?c=" + st.codice;
    return base + "/tombola.html" + coda;
  }

  function htmlCartella(cartella, segnati) {
    var html = '<div class="fest-cartella">';
    for (var r = 0; r < 3; r++) {
      for (var c = 0; c < 9; c++) {
        var v = cartella[r][c];
        if (!v) { html += '<div class="fest-cella vuota"></div>'; continue; }
        var cls = "fest-cella";
        if (segnati.indexOf(v) >= 0) cls += " segnato";
        else if (TOM.estratti.indexOf(v) >= 0) cls += " estratto";
        html += '<div class="' + cls + '">' + v + "</div>";
      }
    }
    return html + "</div>";
  }

  function htmlDigitale() {
    if (!TOM.server) {
      return '<div class="fest-digitale"><h3>📱 Cartelle sui telefoni</h3>' +
        '<p class="small muted">Per far giocare i telefoni aprite il programma sul computer: nella versione portatile non c\'è il server di rete.</p></div>';
    }
    var st = TOM.condivisione;
    if (!st || !st.attivo) {
      return '<div class="fest-digitale"><h3>📱 Cartelle sui telefoni</h3>' +
        '<p>Accendete la condivisione: i telefoni della stessa Wi-Fi inquadrano il QR code, scrivono <b>nome e cognome</b> e ricevono una cartella con il loro numero.</p>' +
        '<button class="btn" id="fest-attiva" type="button">📱 Accendi i telefoni</button>' +
        (st && st.errore ? '<p class="small">⚠️ ' + esc(st.errore) + "</p>" : "") + "</div>";
    }
    var url = urlGiocatori(st), qr = "";
    try { qr = (PD.qr && url) ? PD.qr.svg(url, 190) : ""; } catch (e) { qr = ""; }
    var html = '<div class="fest-digitale"><h3>📱 Cartelle sui telefoni</h3><div class="fest-digitale-riga">' +
      '<div class="fest-qr">' + (qr || '<p class="small">QR non disponibile</p>') + "</div>" +
      '<div class="fest-qr-info"><p><b>Inquadrate il QR</b> con la fotocamera del telefono.</p>' +
      '<p class="small">Oppure aprite nel browser:<br><code class="fest-url">' + esc(url) + "</code></p>" +
      '<p class="small">Codice: <b>' + esc(codiceBello(st.codice)) + "</b> · Telefoni collegati: <b>" +
      (st.dispositivi ? st.dispositivi.length : 0) + "</b></p></div></div>";
    if (TOM.giocatori.length) {
      html += '<h4>Giocatori iscritti</h4><ol class="fest-giocatori">';
      for (var i = 0; i < TOM.giocatori.length; i++) {
        var g = TOM.giocatori[i];
        html += "<li><b>Cartella n. " + g.numero + "</b> " + esc(g.nome + " " + g.cognome) +
          ' <span class="small muted">(' + g.segnati + " segnati" + (g.vittoria ? " · " + esc(g.vittoria) : "") + ")</span></li>";
      }
      html += "</ol>";
    } else {
      html += '<p class="small muted">Nessun giocatore ancora: aspettate che i telefoni si registrino.</p>';
    }
    return html + "</div>";
  }

  function renderTombola() {
    var box = document.getElementById("fest-tombola");
    if (!box) return;
    var i, n, html = '<div class="fest-tombola">';

    html += '<div class="fest-ultimo-riga"><div class="fest-palla" aria-label="Ultimo numero">' +
      (TOM.ultimo == null ? "–" : TOM.ultimo) + '</div><div><div class="small muted">Ultimo numero uscito</div>' +
      '<div class="fest-ultimo-testo">' + (TOM.ultimo == null ? "Pronti a estrarre?" : "Numero " + TOM.ultimo) + "</div>" +
      '<div class="small muted">Estratti: <b>' + TOM.estratti.length + "</b> / 90" + (TOM.finita ? " · partita conclusa" : "") + "</div></div></div>";

    html += '<div class="fest-tabellone">';
    for (var d = 0; d < 9; d++) {
      html += '<div class="fest-decina"><div class="fest-decina-titolo">' + (d * 10 + 1) + "–" + (d * 10 + 10) + "</div>";
      for (n = d * 10 + 1; n <= d * 10 + 10; n++) {
        var cls = "fest-num";
        if (TOM.estratti.indexOf(n) >= 0) cls += " estratto";
        if (n === TOM.ultimo) cls += " ultimo";
        html += '<div class="' + cls + '">' + n + "</div>";
      }
      html += "</div>";
    }
    html += "</div>";

    html += '<div class="fest-comandi">' +
      '<button class="btn big" id="fest-estrai" type="button">🎲 Estrai numero</button>' +
      '<button class="btn ghost" id="fest-nuova" type="button">🔄 Nuova partita</button>' +
      '<button class="btn ghost" id="fest-stampa" type="button">🖨️ Stampa cartelle</button>' +
      "</div>";
    html += '<div class="fest-esito" id="fest-tombola-esito" aria-live="polite">' + esc(TOM.esito || "") + "</div>";
    html += htmlDigitale();

    if (!TOM.server) {
      html += "<h3>La tua cartella</h3>" + htmlCartella(TOM.cartella, TOM.segnati) +
        '<p class="small muted">I numeri usciti si colorano da soli: cercali sulla tua cartella.</p>';
    }
    html += "</div>";
    box.innerHTML = html;

    var b = document.getElementById("fest-estrai"); if (b) b.onclick = estrai;
    b = document.getElementById("fest-nuova"); if (b) b.onclick = nuova;
    b = document.getElementById("fest-stampa"); if (b) b.onclick = stampa;
    b = document.getElementById("fest-attiva"); if (b) b.onclick = attiva;
  }

  /* -------------------------------------------------------------------------
   *  Azioni
   * ----------------------------------------------------------------------- */
  function estrai() {
    if (TOM.caricando) return;
    if (!TOM.server) { estraiLocale(); return; }
    TOM.caricando = true;
    PD.api("/api/tombola/estrai", {}).then(function (s) {
      applicaStato(s);
      if (s.ultimo != null) parla("Numero " + s.ultimo);
      var v = null;
      for (var i = 0; i < TOM.giocatori.length; i++) if (TOM.giocatori[i].vittoria) { v = TOM.giocatori[i]; break; }
      TOM.esito = v ? "🎉 Cartella n. " + v.numero + " (" + v.nome + " " + v.cognome + "): " + v.vittoria : "";
      TOM.firma = firmaStato();
      renderTombola();
    }).catch(function (e) { avviso("Non riesco a estrarre: " + e.message); })
      .then(function () { TOM.caricando = false; });
  }

  function estraiLocale() {
    if (TOM.finita) return;
    var disponibili = [], i;
    for (i = 1; i <= 90; i++) if (TOM.estratti.indexOf(i) < 0) disponibili.push(i);
    if (!disponibili.length) { TOM.finita = true; renderTombola(); return; }
    var n = disponibili[Math.floor(Math.random() * disponibili.length)];
    TOM.estratti.push(n);
    TOM.ultimo = n;
    var trovato = false;
    for (var r = 0; r < 3; r++) for (var c = 0; c < 9; c++) if (TOM.cartella[r][c] === n) trovato = true;
    if (trovato && TOM.segnati.indexOf(n) < 0) TOM.segnati.push(n);
    TOM.esito = vittoria(TOM.cartella, TOM.segnati);
    if (TOM.esito === "Tombola!") TOM.finita = true;
    parla("Numero " + n + (TOM.esito === "Tombola!" ? ". Tombola!" : ""));
    renderTombola();
  }

  function nuova() {
    if (TOM.caricando) return;
    if (!TOM.server) {
      TOM.cartella = generaCartella(); TOM.estratti = []; TOM.segnati = []; TOM.ultimo = null;
      TOM.finita = false; TOM.esito = ""; renderTombola(); return;
    }
    TOM.caricando = true;
    PD.api("/api/tombola/nuova", {}).then(function (s) {
      applicaStato(s); TOM.esito = ""; TOM.mio = null; TOM.firma = firmaStato(); renderTombola();
    }).catch(function (e) { avviso("Non riesco a ricominciare: " + e.message); })
      .then(function () { TOM.caricando = false; });
  }

  function attiva() {
    PD.api("/api/tablet", { azione: "accendi" }).then(function (st) {
      TOM.condivisione = st;
      if (PD.settings) { PD.settings.tabletCondividi = true; if (PD.saveSettings) PD.saveSettings(); }
      if (PD.toast) PD.toast("📱 Telefoni accesi: inquadrate il QR code.", 4500);
      TOM.firma = firmaStato(); renderTombola();
    }).catch(function (e) { avviso("Non riesco ad accendere i telefoni: " + e.message); });
  }

  function disegnaStampa(cartelle) {
    if (!cartelle || !cartelle.length) {
      avviso("Nessuna cartella da stampare: fate registrare almeno un giocatore.");
      return;
    }
    var box = document.createElement("div");
    box.className = "fest-stampa";
    var html = '<h1>Tombola del Professore</h1><p class="fest-stampa-sotto">Cartelle della partita · ' +
      new Date().toLocaleDateString("it-IT") + '</p><div class="fest-stampa-griglia">';
    for (var i = 0; i < cartelle.length; i++) {
      var g = cartelle[i], r, c;
      html += '<div class="fest-cartella-stampa"><div class="fest-cs-testa"><b>Cartella n. ' + g.numero +
        "</b><span>" + esc((g.nome || "") + " " + (g.cognome || "")) + "</span></div>" +
        '<table class="fest-cs-tabella"><tbody>';
      for (r = 0; r < 3; r++) {
        html += "<tr>";
        for (c = 0; c < 9; c++) html += "<td>" + (g.cartella[r][c] || "") + "</td>";
        html += "</tr>";
      }
      html += "</tbody></table></div>";
    }
    html += "</div>";
    box.innerHTML = html;
    document.body.appendChild(box);
    var togli = function () {
      if (box.parentNode) box.parentNode.removeChild(box);
      window.removeEventListener("afterprint", togli);
    };
    window.addEventListener("afterprint", togli);
    setTimeout(function () { window.print(); }, 80);
    setTimeout(togli, 120000);
  }

  function stampa() {
    if (!TOM.server) {
      var lista = (TOM.cartella && TOM.cartella.length) ? [{ numero: 1, nome: "Cartella", cognome: "del Professore", cartella: TOM.cartella }] : [];
      disegnaStampa(lista);
      return;
    }
    PD.api("/api/tombola/cartelle").then(function (r) { disegnaStampa(r.cartelle || []); })
      .catch(function (e) { avviso("Non riesco a leggere le cartelle: " + e.message); });
  }

  function avviaPolling() {
    if (TOM.poll) return;
    TOM.poll = setInterval(function () {
      if (!document.getElementById("fest-tombola")) { clearInterval(TOM.poll); TOM.poll = 0; return; }
      if (!TOM.server) return;
      if (!document.hidden) caricaStato(false);
      else PD.api("/api/tablet").then(function (st) { TOM.condivisione = st; }).catch(function () {});
    }, 2500);
  }

  function apriTombola() {
    if (!TOM.cartella || !TOM.cartella.length) {
      TOM.cartella = generaCartella();
      TOM.segnati = [];
      var i, r, c;
      for (i = 0; i < TOM.estratti.length; i++) {
        for (r = 0; r < 3; r++) for (c = 0; c < 9; c++) {
          if (TOM.cartella[r][c] === TOM.estratti[i]) TOM.segnati.push(TOM.estratti[i]);
        }
      }
    }
    TOM.esito = TOM.server ? "" : vittoria(TOM.cartella, TOM.segnati);
    renderTombola();
    rilevaServer().then(function () {
      if (TOM.server) return caricaStato(true);
    }).then(function () { renderTombola(); avviaPolling(); });
  }

  /* -------------------------------------------------------------------------
   *  Albero
   * ----------------------------------------------------------------------- */
  function pannelloHTML(festa) {
    var h = "<h2>" + festa.ico + " " + festa.nome + "</h2>";
    if (festa.gioco === "tombola") {
      h += "<p>Gioca alla tombola: il cartellone è qui, le cartelle arrivano sui telefoni con un QR code. " +
        "Chi non ha il telefono può usare la cartella qui sotto.</p><div id=\"fest-tombola\"></div>";
    } else {
      h += "<p>Per questa festa ci saranno presto giochi e quiz dedicati. Torna a trovarmi!</p>";
    }
    return h;
  }

  function renderAlbero(el) {
    var inCorso = nodoInCorso();
    var html = '<h1>🎉 Festività</h1>';
    html += '<p class="lead">Un calendario ad albero con le feste italiane. Il Professore cambia aspetto in base al periodo del calendario (a Natale indossa cappello e barba).</p>';
    html += '<ul class="fest-tree">';
    ALBERO.forEach(function (m) {
      var aperto = (inCorso && inCorso.mese.id === m.id) ? " open" : "";
      html += "<li>";
      html += '<div class="fest-month" data-mese="' + m.id + '"><span class="ico">' + m.ico + '</span><span class="nome">' + m.nome + '</span><span class="aperto">' + (aperto ? "▾" : "▸") + "</span></div>";
      html += '<ul class="fest-children' + aperto + '">';
      m.figli.forEach(function (f) {
        var attivo = (inCorso && inCorso.festa.id === f.id) ? " attivo" : "";
        html += '<li class="fest-item' + attivo + '" data-festa="' + f.id + '">' + f.ico + " " + f.nome + "</li>";
      });
      html += "</ul></li>";
    });
    html += "</ul>";
    html += '<div class="fest-panel" id="fest-panel">';
    if (inCorso) html += pannelloHTML(inCorso.festa);
    else html += "<h2>Scegli una festa dall'albero</h2><p>Clicca su un mese e poi su una festa per vedere i contenuti.</p>";
    html += "</div>";
    el.innerHTML = html;

    var mesi = el.querySelectorAll(".fest-month");
    for (var i = 0; i < mesi.length; i++) {
      mesi[i].addEventListener("click", function () {
        var ul = this.parentNode.querySelector(".fest-children");
        if (ul) ul.classList.toggle("open");
        var ap = this.querySelector(".aperto");
        if (ap) ap.textContent = ul.classList.contains("open") ? "▾" : "▸";
      });
    }
    var items = el.querySelectorAll(".fest-item");
    for (var j = 0; j < items.length; j++) {
      items[j].addEventListener("click", function () {
        var id = this.getAttribute("data-festa"), festa = null;
        for (var a = 0; a < ALBERO.length; a++) {
          for (var b = 0; b < ALBERO[a].figli.length; b++) {
            if (ALBERO[a].figli[b].id === id) festa = ALBERO[a].figli[b];
          }
        }
        var panel = document.getElementById("fest-panel");
        if (!panel || !festa) return;
        panel.innerHTML = pannelloHTML(festa);
        if (festa.gioco === "tombola") apriTombola();
      });
    }
    if (inCorso && inCorso.festa.gioco === "tombola") apriTombola();
  }

  PD.views.festivita = function (el, args) { renderAlbero(el); };

  PD.hooks.homeTiles.push(function () {
    return PD.tileHTML("🎉", "Festività", "Calendario ad albero con le feste italiane e giochi.", "#/festivita");
  });

  PD.hooks.dopoCaricamento.push(function () {
    if (PD.settings && PD.settings.festivitaAttiva === undefined) PD.settings.festivitaAttiva = true;
  });

  PD.festivitaQuiz = [
    { domanda: "Quale festa si celebra il 25 dicembre?", opzioni: ["Pasqua", "Natale", "Epifania", "Ferragosto"], corretta: 1 },
    { domanda: "Chi porta i regali la notte dell'Epifania?", opzioni: ["Babbo Natale", "La Befana", "Il Coniglio pasquale", "San Valentino"], corretta: 1 },
    { domanda: "Il 15 agosto in Italia si festeggia:", opzioni: ["Ferragosto", "Ognissanti", "La Liberazione", "La Repubblica"], corretta: 0 }
  ];
})();
