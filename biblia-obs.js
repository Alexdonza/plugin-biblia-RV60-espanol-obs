/* ============================================================
   BIBLIA RV60 - Plugin para OBS  |  biblia-obs.js
   Desarrollado por a
   ============================================================ */

'use strict';

/* ----------------------------------------------------------
   STORAGE KEY
   ---------------------------------------------------------- */
const STORAGE_KEY_HISTORY  = 'rv60_history';
const STORAGE_KEY_VERSE    = 'rv60_current_verse';
const DISPLAY_POLL_MS      = 500;

/* ----------------------------------------------------------
   UTILIDADES
   ---------------------------------------------------------- */
function $(sel, ctx) { return (ctx || document).querySelector(sel); }
function $$(sel, ctx) { return Array.from((ctx || document).querySelectorAll(sel)); }

function saveToStorage(key, value) {
  try { localStorage.setItem(key, JSON.stringify(value)); } catch(e) {}
}

function loadFromStorage(key, fallback) {
  try {
    const v = localStorage.getItem(key);
    return v !== null ? JSON.parse(v) : fallback;
  } catch(e) { return fallback; }
}

function truncate(str, n) {
  return str.length > n ? str.slice(0, n) + '…' : str;
}

/* ----------------------------------------------------------
   MÓDULO: PANEL DE CONTROL  (index.html)
   ---------------------------------------------------------- */
function initControl(bibleData) {
  const books     = Object.keys(bibleData.books);
  const OT_COUNT  = 39;   // primeros 39 = Antiguo Testamento

  let selectedBook    = null;
  let history         = loadFromStorage(STORAGE_KEY_HISTORY, []);

  /* ---- Construir lista de libros ---- */
  const bookList = $('#bookList');

  books.forEach((bookName, idx) => {
    if (idx === 0) {
      bookList.insertAdjacentHTML('beforeend',
        `<div class="testament-label">Antiguo Testamento</div>`);
    }
    if (idx === OT_COUNT) {
      bookList.insertAdjacentHTML('beforeend',
        `<div class="testament-label">Nuevo Testamento</div>`);
    }

    const btn = document.createElement('button');
    btn.className = 'book-btn';
    btn.dataset.book = bookName;
    btn.textContent = bookName;
    btn.addEventListener('click', () => selectBook(bookName));
    bookList.appendChild(btn);
  });

  /* ---- Seleccionar libro ---- */
  function selectBook(name) {
    selectedBook = name;
    $$('.book-btn').forEach(b => b.classList.toggle('active', b.dataset.book === name));
    $('#selectedBookLabel').textContent = name;
    updatePreview();
  }

  /* ---- Buscar libro ---- */
  $('#bookSearch').addEventListener('input', function() {
    const q = this.value.toLowerCase().trim();
    $$('.book-btn').forEach(btn => {
      btn.classList.toggle('hidden',
        q.length > 0 && !btn.dataset.book.toLowerCase().includes(q));
    });
  });

  /* ---- Vista previa ---- */
  function getVerse() {
    if (!selectedBook) return null;
    const ch  = ($('#inputChapter').value || '').trim();
    const vs  = ($('#inputVerse').value  || '').trim();
    if (!ch || !vs) return null;

    const bookData = bibleData.books[selectedBook];
    if (!bookData) return null;
    const chapters = bookData.chapters || {};
    const chData   = chapters[ch];
    if (!chData)   return null;
    const text = chData[vs];
    if (!text)     return null;

    return {
      book: selectedBook,
      chapter: ch,
      verse: vs,
      text: text,
      ref: `${selectedBook} ${ch}:${vs}`
    };
  }

  function updatePreview() {
    const v = getVerse();
    if (!v) {
      $('#versePreviewRef').textContent  = '';
      $('#versePreviewText').innerHTML   =
        '<span class="verse-preview-empty">Selecciona libro, capítulo y versículo…</span>';
      $('#btnSendObs').disabled = true;
      return;
    }
    $('#versePreviewRef').textContent = v.ref;
    $('#versePreviewText').textContent = v.text;
    $('#btnSendObs').disabled = false;
  }

  $('#inputChapter').addEventListener('input', updatePreview);
  $('#inputVerse').addEventListener('input', updatePreview);

  /* ---- Buscar (Enter en los inputs) ---- */
  ['#inputChapter','#inputVerse'].forEach(id => {
    $(id).addEventListener('keydown', e => {
      if (e.key === 'Enter') sendToObs();
    });
  });

  /* ---- Enviar a OBS ---- */
  function sendToObs() {
    const v = getVerse();
    if (!v) { showMsg('Versículo no encontrado. Verifica los datos.', 'error'); return; }

    saveToStorage(STORAGE_KEY_VERSE, v);
    addToHistory(v);
    showMsg(`Enviado: ${v.ref}`, 'success');

    // Indicador de envío
    const dot = $('#statusDot');
    dot.className = 'status-dot sending';
    $('#statusText').textContent = 'Enviando';
    setTimeout(() => {
      dot.className = 'status-dot live';
      $('#statusText').textContent = 'En vivo';
    }, 900);
  }

  $('#btnSearch').addEventListener('click', updatePreview);
  $('#btnSendObs').addEventListener('click', sendToObs);

  /* ---- Limpiar pantalla OBS ---- */
  $('#btnClear').addEventListener('click', () => {
    saveToStorage(STORAGE_KEY_VERSE, null);
    showMsg('Pantalla OBS limpiada.', 'success');
    $('#statusDot').className = 'status-dot';
    $('#statusText').textContent = 'En espera';
  });

  /* ---- Historial ---- */
  function addToHistory(v) {
    // Evitar duplicados consecutivos
    if (history.length && history[0].ref === v.ref) return;
    history.unshift(v);
    if (history.length > 20) history = history.slice(0, 20);
    saveToStorage(STORAGE_KEY_HISTORY, history);
    renderHistory();
  }

  function renderHistory() {
    const list = $('#historyList');
    list.innerHTML = '';
    if (!history.length) {
      list.innerHTML = '<p class="verse-preview-empty" style="padding:8px 2px">Sin historial aún.</p>';
      return;
    }
    history.forEach(v => {
      const item = document.createElement('div');
      item.className = 'history-item';
      item.innerHTML = `
        <span class="history-ref">${v.ref}</span>
        <span class="history-text">${truncate(v.text, 60)}</span>
        <button class="history-send" title="Enviar a OBS">▶</button>
      `;
      item.querySelector('.history-send').addEventListener('click', (e) => {
        e.stopPropagation();
        saveToStorage(STORAGE_KEY_VERSE, v);
        showMsg(`Reenviado: ${v.ref}`, 'success');
      });
      item.addEventListener('click', () => {
        // Cargar en el panel
        selectBook(v.book);
        $('#inputChapter').value = v.chapter;
        $('#inputVerse').value   = v.verse;
        updatePreview();
      });
      list.appendChild(item);
    });
  }

  renderHistory();

  /* ---- Mensajes ---- */
  let msgTimer = null;
  function showMsg(text, type) {
    const el = $('#msgBox');
    el.textContent = text;
    el.className   = `msg ${type}`;
    clearTimeout(msgTimer);
    msgTimer = setTimeout(() => { el.className = 'msg'; }, 3500);
  }

  /* ---- Abrir pantalla de presentación ---- */
  $('#btnOpenDisplay').addEventListener('click', () => {
    window.open('display.html', 'RV60_Display',
      'width=1280,height=720,menubar=no,toolbar=no,location=no,status=no');
  });

  /* ---- Seleccionar primer libro por defecto ---- */
  selectBook(books[0]);
}

/* ----------------------------------------------------------
   MÓDULO: PANTALLA DE PRESENTACIÓN  (display.html)
   ---------------------------------------------------------- */
function initDisplay() {
  let currentRef = null;

  function render(verse) {
    const container = document.body;

    if (!verse) {
      container.innerHTML = '<p class="obs-waiting">En espera…</p>';
      container.className = 'display-mode empty';
      currentRef = null;
      return;
    }

    if (verse.ref === currentRef) return; // sin cambios
    currentRef = verse.ref;

    container.className = 'display-mode';
    container.innerHTML = `
      <div class="obs-verse" id="verseBlock">
        <div class="obs-verse-inner">
          <div class="obs-ref">${escHtml(verse.ref)}</div>
          <div class="obs-divider"></div>
          <div class="obs-text">${escHtml(verse.text)}</div>
          <div class="obs-credit">Reina-Valera 1960 · Desarrollado por a</div>
        </div>
      </div>
    `;
  }

  function escHtml(str) {
    const d = document.createElement('div');
    d.appendChild(document.createTextNode(str));
    return d.innerHTML;
  }

  function poll() {
    const verse = loadFromStorage(STORAGE_KEY_VERSE, null);
    render(verse);
  }

  poll();
  setInterval(poll, DISPLAY_POLL_MS);
}

/* ----------------------------------------------------------
   PUNTO DE ENTRADA
   ---------------------------------------------------------- */
document.addEventListener('DOMContentLoaded', () => {

  // ¿Estamos en la pantalla de presentación?
  if (document.body.classList.contains('display-mode')) {
    initDisplay();
    return;
  }

  // Panel de control: cargar la biblia
  const scriptTag = document.getElementById('bibleDataScript');
  const biblePath = scriptTag ? scriptTag.dataset.src : 'biblia_rv60.json';

  fetch(biblePath)
    .then(r => {
      if (!r.ok) throw new Error(`HTTP ${r.status}`);
      return r.json();
    })
    .then(data => {
      initControl(data);
    })
    .catch(err => {
      document.body.innerHTML = `
        <div style="display:flex;align-items:center;justify-content:center;height:100vh;
                    font-family:'EB Garamond',serif;color:#e74c3c;text-align:center;padding:40px;">
          <div>
            <div style="font-size:2rem;margin-bottom:16px;">⚠</div>
            <strong>No se pudo cargar la Biblia</strong><br><br>
            <span style="font-size:0.9rem;color:#8a8070;">
              Asegúrate de que <code>biblia_rv60.json</code> esté en la misma carpeta<br>
              y que estés abriendo el archivo desde un servidor local.<br><br>
              <em>Error: ${err.message}</em>
            </span>
          </div>
        </div>`;
    });
});
