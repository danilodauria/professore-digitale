/* ==============================================================================
 *  PROFESSORE DIGITALE - Festivita
 *  Sezione con calendario ad albero (12 mesi -> feste principali italiane),
 *  apertura automatica del nodo del periodo in corso, e tombola interattiva dentro
 *  il nodo "Natale". Riusa il motore quiz esistente per alcune domande sulle feste.
 *  JavaScript puro (ES5), nessuna libreria. Ideato e sviluppato da Danilo D'Auria - Licenza MIT
 *  Contenuti CC BY-NC-SA 4.0
 * ============================================================================== */
(function () {
  "use strict";
  var PD = window.PD || (window.PD = {});
  var $ = PD.$;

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

  var TOM = { estratti: [], cartella: [], finita: false };
  function nuovaTombola() {
    TOM.estratti = [];
    TOM.finita = false;
    var nums = [];
    for (var i = 1; i <= 90; i++) nums.push(i);
    for (var a = nums.length - 1; a > 0; a--) { var b = Math.floor(Math.random() * (a + 1)), t = nums[a]; nums[a] = nums[b]; nums[b] = t; }
    var scelti = nums.slice(0, 15).sort(function (x, y) { return x - y; });
    TOM.cartella = [[], [], []];
    for (var r = 0; r < 3; r++) {
      var riga = scelti.slice(r * 5, r * 5 + 5);
      var cols = [[], [], [], [], [], [], [], [], []];
      riga.forEach(function (n) {
        var c = Math.min(8, Math.floor((n - 1) / 10));
        cols[c].push(n);
      });
      var riga9 = [];
      for (var c = 0; c < 9; c++) {
        if (cols[c].length) { riga9.push(cols[c].shift()); }
        else riga9.push(0);
      }
      TOM.cartella[r] = riga9;
    }
    renderTombola();
  }
  function estraiNumero() {
    if (TOM.finita) return;
    var disponibili = [];
    for (var i = 1; i <= 90; i++) if (TOM.estratti.indexOf(i) < 0) disponibili.push(i);
    if (!disponibili.length) { TOM.finita = true; renderTombola(); return; }
    var n = disponibili[Math.floor(Math.random() * disponibili.length)];
    TOM.estratti.push(n);
    if (PD.speak) PD.speak("Numero " + n, true);
    controllaVittorie();
    renderTombola();
  }
  function controllaVittorie() {
    var msg = "";
    for (var r = 0; r < 3; r++) {
      var cnt = 0;
      for (var c = 0; c < 9; c++) {
        var v = TOM.cartella[r][c];
        if (v && TOM.estratti.indexOf(v) >= 0) cnt++;
      }
      if (cnt === 2) msg = "Ambo!";
      if (cnt === 3) msg = "Terno!";
      if (cnt === 4) msg = "Quaterna!";
      if (cnt === 5) msg = "Cinquina!";
    }
    var segnati = 0;
    for (var r = 0; r < 3; r++) for (var c = 0; c < 9; c++) { var v = TOM.cartella[r][c]; if (v && TOM.estratti.indexOf(v) >= 0) segnati++; }
    if (segnati === 15) { msg = "TOMBOLA! 🎉"; TOM.finita = true; if (PD.speak) PD.speak("Tombola!", true); }
    var el = document.getElementById("fest-tombola-esito");
    if (el) el.textContent = msg;
  }
  function renderTombola() {
    var box = document.getElementById("fest-tombola");
    if (!box) return;
    var html = '<div class="fest-tombola">';
    html += '<div class="tabellone">';
    for (var i = 1; i <= 90; i++) {
      var cls = TOM.estratti.indexOf(i) >= 0 ? "num estratto" : "num";
      if (i === TOM.estratti[TOM.estratti.length - 1]) cls += " ultimo";
      html += '<div class="' + cls + '">' + i + '</div>';
    }
    html += '</div>';
    html += '<div class="cartella">';
    for (var r = 0; r < 3; r++) {
      for (var c = 0; c < 9; c++) {
        var v = TOM.cartella[r][c];
        if (!v) { html += '<div class="cella vuota"></div>'; }
        else {
          var cls = "cella";
          if (TOM.estratti.indexOf(v) >= 0) cls += " estratto segnato";
          html += '<div class="' + cls + '">' + v + '</div>';
        }
      }
    }
    html += '</div>';
    html += '<div class="controlli">';
    html += '<button class="btn big" id="fest-estrai">🎲 Estrai numero</button>';
    html += '<button class="btn ghost" id="fest-nuova">🔄 Nuova partita</button>';
    html += '<span class="small muted">Estratti: ' + TOM.estratti.length + ' / 90</span>';
    html += '</div>';
    html += '<div class="esito" id="fest-tombola-esito"></div>';
    html += '</div>';
    box.innerHTML = html;
    var b1 = document.getElementById("fest-estrai");
    if (b1) b1.addEventListener("click", estraiNumero);
    var b2 = document.getElementById("fest-nuova");
    if (b2) b2.addEventListener("click", nuovaTombola);
  }

  function renderAlbero(el) {
    var inCorso = nodoInCorso();
    var html = '<h1>🎉 Festività</h1>';
    html += '<p class="lead">Un calendario ad albero con le feste italiane. Il Professore cambia aspetto in base al periodo (provate ad aprirlo a Natale!).</p>';
    html += '<ul class="fest-tree">';
    ALBERO.forEach(function (m) {
      var aperto = (inCorso && inCorso.mese.id === m.id) ? " open" : "";
      html += '<li>';
      html += '<div class="fest-month" data-mese="' + m.id + '"><span class="ico">' + m.ico + '</span><span class="nome">' + m.nome + '</span><span class="aperto">' + (aperto ? "▾" : "▸") + '</span></div>';
      html += '<ul class="fest-children' + aperto + '">';
      m.figli.forEach(function (f) {
        var attivo = (inCorso && inCorso.festa.id === f.id) ? " attivo" : "";
        html += '<li class="fest-item' + attivo + '" data-festa="' + f.id + '">' + f.ico + " " + f.nome + '</li>';
      });
      html += '</ul></li>';
    });
    html += '</ul>';
    html += '<div class="fest-panel" id="fest-panel">';
    if (inCorso) {
      html += '<h2>' + inCorso.festa.ico + " " + inCorso.festa.nome + '</h2>';
      if (inCorso.festa.gioco === "tombola") {
        html += '<p>Gioca alla tombola con il Professore: estrai i numeri e segna la tua cartella.</p>';
        html += '<div id="fest-tombola"></div>';
      } else {
        html += '<p>Per questa festa ci saranno presto giochi e quiz dedicati. Torna a trovarmi!</p>';
      }
    } else {
      html += '<h2>Scegli una festa dall\'albero</h2>';
      html += '<p>Clicca su un mese e poi su una festa per vedere i contenuti.</p>';
    }
    html += '</div>';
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
        var id = this.getAttribute("data-festa");
        var festa = null;
        for (var a = 0; a < ALBERO.length; a++) {
          for (var b = 0; b < ALBERO[a].figli.length; b++) {
            if (ALBERO[a].figli[b].id === id) festa = ALBERO[a].figli[b];
          }
        }
        var panel = document.getElementById("fest-panel");
        if (!panel || !festa) return;
        var h = '<h2>' + festa.ico + " " + festa.nome + '</h2>';
        if (festa.gioco === "tombola") {
          h += '<p>Gioca alla tombola con il Professore: estrai i numeri e segna la tua cartella.</p>';
          h += '<div id="fest-tombola"></div>';
        } else {
          h += '<p>Per questa festa ci saranno presto giochi e quiz dedicati. Torna a trovarmi!</p>';
        }
        panel.innerHTML = h;
        if (festa.gioco === "tombola") nuovaTombola();
      });
    }
    if (inCorso && inCorso.festa.gioco === "tombola") nuovaTombola();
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