// Default State
const DEFAULT_STATE = {
  config: {
    title: '24 Días Contigo',
    recipient: 'Mi Amor',
    sender: 'Tu novio',
    year: 2026,
    colors: {
      bg: '#0f172a',
      door: '#1e293b',
      accent: '#f43f5e',
      text: '#f8fafc',
    },
    font: 'playfair',
    numberStyle: 'classic',
    bgEffect: 'snow',
    doorAnim: 'swing',
    modalStyle: 'glass',
  },
  days: {},
  openedDays: [],
  redeemedCoupons: [],
};

const PALETTES = {
  classic: { bg: '#450a0a', door: '#14532d', accent: '#fbbf24', text: '#fef2f2' },
  romantic: { bg: '#500724', door: '#831843', accent: '#f472b6', text: '#fdf2f8' },
  starry: { bg: '#0f172a', door: '#1e293b', accent: '#38bdf8', text: '#f8fafc' },
  cozy: { bg: '#1c1917', door: '#451a03', accent: '#f59e0b', text: '#fef3c7' },
  winter: { bg: '#022c22', door: '#065f46', accent: '#34d399', text: '#ecfdf5' },
};

const FONTS = {
  playfair: "'Playfair Display', serif",
  dancing: "'Dancing Script', cursive",
  poppins: "'Poppins', sans-serif",
  quicksand: "'Quicksand', sans-serif",
  cormorant: "'Cormorant Garamond', serif",
};

const TYPE_ICONS = {
  photo: '📸',
  video: '🎥',
  audio: '🎵',
  spotify: '🎧',
  coupon: '🎟️',
  letter: '💌',
  trivia: '❓',
  scratch: '🎁',
};

const STORAGE_KEY = 'advent_calendar_creator_v1';
const IS_EXPORTED_GIFT = typeof window.EXPORTED_CALENDAR_DATA !== 'undefined';

let state = loadState();
let currentMode = IS_EXPORTED_GIFT ? 'gift' : 'editor';
let editingDay = null;
let tempMediaData = '';

// =====================================================
// IMPORTAR CALENDARIO DESDE UN HTML EXPORTADO
// =====================================================

function importCalendarFromHTML() {
  const input = document.createElement('input');
  input.type = 'file';
  input.accept = '.html,text/html';

  input.addEventListener('change', async (event) => {
    const file = event.target.files[0];

    if (!file) return;

    try {
      showToast('📂 Leyendo calendario...');

      const html = await file.text();

      // Buscar el objeto window.EXPORTED_CALENDAR_DATA
      const match = html.match(
        /window\.EXPORTED_CALENDAR_DATA\s*=\s*(\{[\s\S]*?\});/
      );

      if (!match) {
        alert(
          '❌ No encontré los datos del calendario dentro de este HTML.\n\n' +
          'Asegúrate de seleccionar el index.html que exportaste con los 24 días.'
        );
        return;
      }

      let importedData;

      try {
        importedData = JSON.parse(match[1]);
      } catch (parseError) {
        console.error('Error al interpretar los datos:', parseError);
        alert(
          '❌ Encontré los datos, pero no pude interpretarlos correctamente.'
        );
        return;
      }

      if (
        !importedData ||
        !importedData.config ||
        !importedData.days
      ) {
        alert('❌ El archivo no contiene un calendario válido.');
        return;
      }

      const numberOfDays = Object.keys(importedData.days).length;

      const confirmed = confirm(
        `📥 Calendario encontrado.\n\n` +
        `Se encontraron ${numberOfDays} días.\n\n` +
        `Esto reemplazará los datos actuales del editor por los del archivo seleccionado.\n\n` +
        `¿Quieres continuar?`
      );

      if (!confirmed) return;

      state = {
        ...JSON.parse(JSON.stringify(DEFAULT_STATE)),
        ...importedData,
        openedDays: [],
        redeemedCoupons: [],
      };

      saveState();

      renderGrid();
      applyCustomization();

      showToast(
        `✅ Calendario importado: ${numberOfDays} días recuperados`
      );

    } catch (error) {
      console.error('Error importando calendario:', error);

      alert(
        '❌ Ocurrió un error al importar el calendario.\n\n' +
        error.message
      );
    }
  });

  input.click();
}

function loadState() {
  if (IS_EXPORTED_GIFT) {
    const savedProgress = JSON.parse(localStorage.getItem('advent_gift_progress') || '{}');
    return {
      ...window.EXPORTED_CALENDAR_DATA,
      openedDays: savedProgress.openedDays || [],
      redeemedCoupons: savedProgress.redeemedCoupons || [],
    };
  }
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      return {
        ...DEFAULT_STATE,
        ...parsed,
        config: { ...DEFAULT_STATE.config, ...(parsed.config || {}) },
      };
    }
  } catch (e) {
    console.warn('Error loading state', e);
  }
  return JSON.parse(JSON.stringify(DEFAULT_STATE));
}

function saveState() {
  if (IS_EXPORTED_GIFT) {
    localStorage.setItem(
      'advent_gift_progress',
      JSON.stringify({
        openedDays: state.openedDays,
        redeemedCoupons: state.redeemedCoupons,
      })
    );
    return;
  }
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch (e) {
    showToast('⚠️ El archivo es muy pesado para guardar localmente. Usa enlaces URL para videos largos.');
  }
}

// DOM Elements
const elTopbar = document.getElementById('editor-topbar');
const elCustomizer = document.getElementById('customizer-panel');
const elPreviewBar = document.getElementById('preview-bar');
const elEditorHint = document.getElementById('editor-hint');
const elGrid = document.getElementById('calendar-grid');

// Initialize
function init() {
  if (IS_EXPORTED_GIFT) {
    document.body.classList.add('is-gift-mode');
    elTopbar.classList.add('hidden');
    elCustomizer.classList.add('hidden');
    elPreviewBar.classList.add('hidden');
    elEditorHint.classList.add('hidden');
    setupEntranceDoor();
  } else {
    bindEditorControls();
  }

  bindModalControls();
  applyCustomization();
  renderGrid();
  initBackgroundEffect();
}

function setupEntranceDoor() {
  const overlay = document.getElementById('entrance-overlay');
  const frame = document.getElementById('entrance-door-frame');
  const btn = document.getElementById('btn-enter-door');
  if (!overlay || !frame || !btn) return;
  overlay.classList.remove('hidden');

  const openDoor = () => {
    frame.classList.add('swinging');
    setTimeout(() => {
      overlay.classList.add('opened');
      setTimeout(() => overlay.classList.add('hidden'), 700);
    }, 450);
  };

  frame.addEventListener('click', openDoor);
  btn.addEventListener('click', openDoor);
}

function bindEditorControls() {  
  const btnImport = document.getElementById('btn-import-html');

  if (btnImport) {
    btnImport.addEventListener('click', importCalendarFromHTML);
  }

  // Mode switching
  document.getElementById('btn-mode-editor').addEventListener('click', () => setMode('editor'));
  document.getElementById('btn-mode-preview').addEventListener('click', () => setMode('preview'));
  document.getElementById('btn-back-editor').addEventListener('click', () => setMode('editor'));

  // Config inputs
  const mapInput = (id, path, isNum = false) => {
    const el = document.getElementById(id);
    if (!el) return;
    const keys = path.split('.');
    el.value = keys.reduce((o, k) => o[k], state.config);
    el.addEventListener('input', () => {
      let val = isNum ? parseInt(el.value, 10) || 2026 : el.value;
      if (keys.length === 1) state.config[keys[0]] = val;
      if (keys.length === 2) state.config[keys[0]][keys[1]] = val;
      saveState();
      applyCustomization();
      renderGrid();
    });
  };

  mapInput('cfg-title', 'title');
  mapInput('cfg-recipient', 'recipient');
  mapInput('cfg-sender', 'sender');
  mapInput('cfg-year', 'year', true);
  mapInput('cfg-color-bg', 'colors.bg');
  mapInput('cfg-color-door', 'colors.door');
  mapInput('cfg-color-accent', 'colors.accent');
  mapInput('cfg-color-text', 'colors.text');
  mapInput('cfg-font', 'font');
  mapInput('cfg-number-style', 'numberStyle');
  mapInput('cfg-bg-effect', 'bgEffect');
  mapInput('cfg-door-anim', 'doorAnim');
  mapInput('cfg-modal-style', 'modalStyle');

  // Palette presets
  document.querySelectorAll('.palette-chip').forEach((btn) => {
    btn.addEventListener('click', () => {
      const p = PALETTES[btn.dataset.palette];
      if (!p) return;
      state.config.colors = { ...p };
      document.getElementById('cfg-color-bg').value = p.bg;
      document.getElementById('cfg-color-door').value = p.door;
      document.getElementById('cfg-color-accent').value = p.accent;
      document.getElementById('cfg-color-text').value = p.text;
      saveState();
      applyCustomization();
    });
  });

  // Preview simulation controls
  document.getElementById('sim-date-input').addEventListener('change', renderGrid);
  document.getElementById('sim-unlock-all').addEventListener('change', renderGrid);

  // Demo fill
  document.getElementById('btn-demo-fill').addEventListener('click', fillDemoDays);

  // Export HTML
  document.getElementById('btn-export-html').addEventListener('click', exportStandaloneHTML);
}

function setMode(mode) {
  currentMode = mode;
  document.getElementById('btn-mode-editor').classList.toggle('active', mode === 'editor');
  document.getElementById('btn-mode-preview').classList.toggle('active', mode === 'preview');

  if (mode === 'editor') {
    elCustomizer.classList.remove('hidden');
    elPreviewBar.classList.add('hidden');
    elEditorHint.classList.remove('hidden');
  } else {
    elCustomizer.classList.add('hidden');
    elPreviewBar.classList.remove('hidden');
    elEditorHint.classList.add('hidden');
  }
  renderGrid();
}

function applyCustomization() {
  const { colors, font, title, recipient, sender, year } = state.config;
  const root = document.documentElement;
  root.style.setProperty('--bg-color', colors.bg);
  root.style.setProperty('--door-color', colors.door);
  root.style.setProperty('--accent-color', colors.accent);
  root.style.setProperty('--text-color', colors.text);
  root.style.setProperty('--font-display', FONTS[font] || FONTS.playfair);

  document.getElementById('hero-title').textContent = title || '24 Días Contigo';
  document.getElementById('hero-recipient').textContent = recipient || 'Mi Amor';
  document.getElementById('hero-sender').textContent = sender || 'Tu novio';
  document.getElementById('hero-date-pill').textContent = `Diciembre ${year}`;
}

function getEffectiveNow() {
  if (currentMode === 'preview') {
    const simVal = document.getElementById('sim-date-input').value;
    if (simVal) return new Date(simVal);
  }
  return new Date();
}

function isDayUnlocked(day) {
  if (currentMode === 'editor') return true;
  if (currentMode === 'preview' && document.getElementById('sim-unlock-all').checked) {
    return true;
  }
  const now = getEffectiveNow();
  const unlockDate = new Date(state.config.year, 11, day, 0, 0, 0); // Dec = month 11, 12:00 AM
  return now >= unlockDate;
}

function getCountdownText(day) {
  const now = getEffectiveNow();
  const unlockDate = new Date(state.config.year, 11, day, 0, 0, 0);
  const diff = unlockDate - now;
  if (diff <= 0) return '';
  const days = Math.floor(diff / (1000 * 60 * 60 * 24));
  const hours = Math.floor((diff / (1000 * 60 * 60)) % 24);
  const mins = Math.floor((diff / (1000 * 60)) % 60);
  if (days > 0) return `Faltan ${days}d ${hours}h para el ${day} de dic`;
  return `Faltan ${hours}h ${mins}m (abre a las 12:00 AM)`;
}

const GIFT_ORDER = [14, 3, 21, 7, 1, 18, 9, 24, 5, 12, 16, 2, 20, 8, 23, 11, 4, 19, 13, 6, 22, 10, 15, 17];
const GIFT_SIZES = ['wide', 'sm', 'tall', 'sm', 'lg', 'sm', 'wide', 'lg', 'sm', 'tall', 'sm', 'wide'];
const GIFT_WRAPS = ['wrap-stripes', 'wrap-dots', 'wrap-plaid', 'wrap-solid'];

function renderGrid() {
  elGrid.innerHTML = '';
  const { numberStyle, doorAnim } = state.config;
  const order = currentMode === 'editor' ? Array.from({ length: 24 }, (_, i) => i + 1) : GIFT_ORDER;

  order.forEach((day, idx) => {
    const dayData = state.days[day];
    const unlocked = isDayUnlocked(day);
    const opened = state.openedDays.includes(day);
    const sizeClass = currentMode === 'editor' ? '' : `door-size-${GIFT_SIZES[idx % GIFT_SIZES.length]}`;
    const wrapClass = currentMode === 'editor' ? '' : GIFT_WRAPS[day % GIFT_WRAPS.length];

    const wrapper = document.createElement('div');
    wrapper.className = `door-wrapper num-${numberStyle} anim-${doorAnim} ${sizeClass} ${wrapClass}`;

    const card = document.createElement('div');
    card.className = 'door-card';

    if (currentMode !== 'editor') {
      const rv = document.createElement('div');
      rv.className = 'gift-ribbon-v';
      card.appendChild(rv);
      if (day % 2 === 0) {
        const rh = document.createElement('div');
        rh.className = 'gift-ribbon-h';
        card.appendChild(rh);
      }
      const bow = document.createElement('span');
      bow.className = 'gift-bow';
      bow.textContent = '🎀';
      card.appendChild(bow);
    }

    const numEl = document.createElement('div');
    numEl.className = 'door-number';
    numEl.textContent = day;
    numEl.style.position = 'relative';
    numEl.style.zIndex = '2';
    card.appendChild(numEl);

    if (currentMode === 'editor') {
      if (dayData) {
        const dot = document.createElement('span');
        dot.className = 'door-configured-dot';
        dot.title = 'Día configurado';
        card.appendChild(dot);

        const tag = document.createElement('div');
        tag.className = 'door-status-tag';
        tag.textContent = `${TYPE_ICONS[dayData.type] || '🎁'} ${dayData.title || 'Sorpresa'}`;
        card.appendChild(tag);
      } else {
        const tag = document.createElement('div');
        tag.className = 'door-status-tag';
        tag.textContent = '+ Agregar';
        card.appendChild(tag);
      }
    } else {
      if (!unlocked) {
        const lock = document.createElement('span');
        lock.className = 'door-lock-icon';
        lock.textContent = '🔒';
        card.appendChild(lock);
      } else if (opened) {
        const badge = document.createElement('span');
        badge.className = 'door-opened-badge';
        badge.textContent = '✨';
        card.appendChild(badge);
      }
    }

    wrapper.appendChild(card);
    wrapper.addEventListener('click', () => handleDoorClick(day, wrapper));
    elGrid.appendChild(wrapper);
  });
}

function handleDoorClick(day, wrapper) {
  if (currentMode === 'editor') {
    openDayEditor(day);
    return;
  }

  if (!isDayUnlocked(day)) {
    wrapper.classList.remove('locked-shake');
    void wrapper.offsetWidth;
    wrapper.classList.add('locked-shake');
    showToast(`🔒 ${getCountdownText(day)}`);
    return;
  }

  wrapper.classList.add('opening');
  setTimeout(() => {
    wrapper.classList.remove('opening');
    if (!state.openedDays.includes(day)) {
      state.openedDays.push(day);
      saveState();
      renderGrid();
    }
    openRevealModal(day);
  }, 380);
}

// Day Editor Modal
function bindModalControls() {
  document.getElementById('close-editor-modal').addEventListener('click', closeDayEditor);
  document.getElementById('close-reveal-modal').addEventListener('click', () => {
    document.getElementById('reveal-modal').classList.add('hidden');
  });

  document.getElementById('edit-type').addEventListener('change', toggleEditorFields);
  document.getElementById('edit-file-input').addEventListener('change', handleFileUpload);
  document.getElementById('btn-save-day').addEventListener('click', saveDayEditor);
  document.getElementById('btn-clear-day').addEventListener('click', clearDayEditor);
}

function toggleEditorFields() {
  const type = document.getElementById('edit-type').value;
  document.getElementById('edit-media-group').classList.toggle('hidden', !['photo', 'video', 'audio'].includes(type));
  document.getElementById('edit-spotify-group').classList.toggle('hidden', type !== 'spotify');
  document.getElementById('edit-coupon-group').classList.toggle('hidden', type !== 'coupon');
  document.getElementById('edit-trivia-group').classList.toggle('hidden', type !== 'trivia');
  document.getElementById('edit-scratch-group').classList.toggle('hidden', type !== 'scratch');
}

function handleFileUpload(e) {
  const file = e.target.files[0];
  if (!file) return;
  const reader = new FileReader();
  reader.onload = () => {
    tempMediaData = reader.result;
    document.getElementById('edit-media-url').value = '';
    showMediaPreview(tempMediaData, document.getElementById('edit-type').value);
  };
  reader.readAsDataURL(file);
}

function showMediaPreview(src, type) {
  const box = document.getElementById('edit-media-preview');
  if (!src) {
    box.classList.add('hidden');
    box.innerHTML = '';
    return;
  }
  box.classList.remove('hidden');
  if (type === 'photo') box.innerHTML = `<img src="${src}" alt="Preview" />`;
  else if (type === 'video') box.innerHTML = `<video src="${src}" controls></video>`;
  else if (type === 'audio') box.innerHTML = `<audio src="${src}" controls></audio>`;
}

function openDayEditor(day) {
  editingDay = day;
  const data = state.days[day] || { type: 'photo', title: '', message: '' };
  tempMediaData = data.mediaData || '';

  document.getElementById('edit-day-num').textContent = day;
  document.getElementById('edit-type').value = data.type || 'photo';
  document.getElementById('edit-title').value = data.title || '';
  document.getElementById('edit-message').value = data.message || '';
  document.getElementById('edit-media-url').value = data.mediaUrl || '';
  document.getElementById('edit-spotify-url').value = data.spotifyUrl || '';
  document.getElementById('edit-file-input').value = '';
  document.getElementById('edit-coupon-text').value = data.couponText || '';
  document.getElementById('edit-coupon-emoji').value = data.couponEmoji || '🎟️';
  document.getElementById('edit-trivia-q').value = data.triviaQ || '';
  document.getElementById('edit-trivia-a1').value = data.triviaA1 || '';
  document.getElementById('edit-trivia-a2').value = data.triviaA2 || '';
  document.getElementById('edit-trivia-a3').value = data.triviaA3 || '';
  document.getElementById('edit-scratch-prize').value = data.scratchPrize || '';

  toggleEditorFields();
  showMediaPreview(tempMediaData || data.mediaUrl, data.type);
  document.getElementById('day-editor-modal').classList.remove('hidden');
}

function closeDayEditor() {
  document.getElementById('day-editor-modal').classList.add('hidden');
  editingDay = null;
}

function saveDayEditor() {
  if (!editingDay) return;
  const type = document.getElementById('edit-type').value;
  state.days[editingDay] = {
    type,
    title: document.getElementById('edit-title').value.trim(),
    message: document.getElementById('edit-message').value.trim(),
    mediaUrl: document.getElementById('edit-media-url').value.trim(),
    mediaData: tempMediaData,
    spotifyUrl: document.getElementById('edit-spotify-url').value.trim(),
    couponText: document.getElementById('edit-coupon-text').value.trim(),
    couponEmoji: document.getElementById('edit-coupon-emoji').value.trim() || '🎟️',
    triviaQ: document.getElementById('edit-trivia-q').value.trim(),
    triviaA1: document.getElementById('edit-trivia-a1').value.trim(),
    triviaA2: document.getElementById('edit-trivia-a2').value.trim(),
    triviaA3: document.getElementById('edit-trivia-a3').value.trim(),
    scratchPrize: document.getElementById('edit-scratch-prize').value.trim(),
  };
  saveState();
  renderGrid();
  closeDayEditor();
  showToast(`✅ Día ${editingDay} guardado`);
}

function clearDayEditor() {
  if (!editingDay) return;
  delete state.days[editingDay];
  saveState();
  renderGrid();
  closeDayEditor();
  showToast(`🗑️ Día ${editingDay} limpiado`);
}

// Reveal Modal
function openRevealModal(day) {
  const data = state.days[day] || {
    type: 'letter',
    title: `¡Feliz Día ${day}!`,
    message: 'Te quiero muchísimo ❤️',
  };

  const card = document.getElementById('reveal-card');
  card.className = `reveal-card style-${state.config.modalStyle}`;
  document.getElementById('reveal-day-num').textContent = day;
  document.getElementById('reveal-title').textContent = data.title || `Día ${day} de Diciembre`;
  document.getElementById('reveal-message').textContent = data.message || '';

  const content = document.getElementById('reveal-content');
  content.innerHTML = '';

  const src = data.mediaData || data.mediaUrl;

  if (data.type === 'photo' && src) {
    content.innerHTML = `<img src="${src}" alt="Recuerdo" />`;
  } else if (data.type === 'video' && src) {
    content.innerHTML = `<video src="${src}" controls autoplay></video>`;
  } else if (data.type === 'audio' && src) {
    content.innerHTML = `<audio src="${src}" controls autoplay></audio>`;
  } else if (data.type === 'spotify' && data.spotifyUrl) {
    const rawUrl = data.spotifyUrl.trim();

    content.innerHTML = `
      <div class="spotify-box spotify-artwork-box">
        <div class="spotify-loading">
          🎵 Cargando la canción...
        </div>

        <a href="${rawUrl}" target="_blank" rel="noopener noreferrer" class="btn-spotify">
          🎧 Escuchar en Spotify
        </a>
      </div>
    `;

    const artworkBox = content.querySelector('.spotify-artwork-box');

    fetch(
      `https://open.spotify.com/oembed?url=${encodeURIComponent(rawUrl)}`
    )
      .then(response => {
        if (!response.ok) {
          throw new Error('Spotify no pudo encontrar la canción.');
        }

        return response.json();
      })
      .then(song => {
        artworkBox.innerHTML = `
          <div class="spotify-artwork">
            ${
              song.thumbnail_url
                ? `<img
                    src="${song.thumbnail_url}"
                    alt="${song.title || 'Canción de Spotify'}"
                  />`
                : ''
            }

            <div class="spotify-song-title">
              ${song.title || 'Canción de Spotify'}
            </div>

            <a
              href="${rawUrl}"
              target="_blank"
              rel="noopener noreferrer"
              class="btn-spotify"
            >
              🎧 Escuchar en Spotify
            </a>
          </div>
        `;
      })
      .catch(error => {
        console.error('Error obteniendo portada de Spotify:', error);

        artworkBox.innerHTML = `
          <div class="spotify-error">
            <div>🎵</div>
            <p>No pude cargar la portada de esta canción.</p>

            <a
              href="${rawUrl}"
              target="_blank"
              rel="noopener noreferrer"
              class="btn-spotify"
            >
              🎧 Abrir en Spotify
            </a>
          </div>
        `;
      });
  } else if (data.type === 'coupon') {
    const isRedeemed = state.redeemedCoupons.includes(day);
    content.innerHTML = `
      <div class="coupon-box">
        <div class="coupon-emoji">${data.couponEmoji || '🎟️'}</div>
        <div class="coupon-text">${data.couponText || 'Vale por un momento especial'}</div>
        <button class="btn-redeem ${isRedeemed ? 'redeemed' : ''}" id="btn-redeem-coupon">
          ${isRedeemed ? '✅ Cupón Canjeado' : '✨ Canjear Cupón'}
        </button>
      </div>
    `;
    if (!isRedeemed) {
      document.getElementById('btn-redeem-coupon').addEventListener('click', (e) => {
        state.redeemedCoupons.push(day);
        saveState();
        e.target.textContent = '✅ Cupón Canjeado';
        e.target.classList.add('redeemed');
        showToast('🎉 ¡Cupón canjeado! Tómale captura y mándasela.');
      });
    }
  } else if (data.type === 'trivia') {
    const options = [
      { text: data.triviaA1 || '¡Correcto!', correct: true },
      { text: data.triviaA2 || 'Opción B', correct: false },
      { text: data.triviaA3 || 'Opción C', correct: false },
    ].sort(() => Math.random() - 0.5);

    const qEl = document.createElement('p');
    qEl.style.fontWeight = '600';
    qEl.textContent = data.triviaQ || '¿Cuánto te quiero?';
    content.appendChild(qEl);

    const optsDiv = document.createElement('div');
    optsDiv.className = 'trivia-options';
    options.forEach((opt) => {
      const btn = document.createElement('button');
      btn.className = 'trivia-btn';
      btn.textContent = opt.text;
      btn.addEventListener('click', () => {
        btn.classList.add(opt.correct ? 'correct' : 'wrong');
        if (opt.correct) showToast('💖 ¡Exacto! Me conoces tan bien.');
      });
      optsDiv.appendChild(btn);
    });
    content.appendChild(optsDiv);
  } else if (data.type === 'scratch') {
    content.innerHTML = `
      <div class="scratch-container">
        <div class="scratch-prize">${data.scratchPrize || '🎁 ¡Un abrazo gigante!'}</div>
        <canvas class="scratch-canvas" id="scratch-canvas"></canvas>
      </div>
    `;
    setTimeout(initScratchCard, 50);
  }

  document.getElementById('reveal-modal').classList.remove('hidden');
}

function initScratchCard() {
  const canvas = document.getElementById('scratch-canvas');
  if (!canvas) return;
  const ctx = canvas.getContext('2d');
  canvas.width = canvas.offsetWidth;
  canvas.height = canvas.offsetHeight;

  ctx.fillStyle = '#94a3b8';
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  ctx.fillStyle = '#1e293b';
  ctx.font = 'bold 16px Poppins, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('✨ Raspa aquí para descubrir ✨', canvas.width / 2, canvas.height / 2 + 6);

  let drawing = false;
  const scratch = (x, y) => {
    ctx.globalCompositeOperation = 'destination-out';
    ctx.beginPath();
    ctx.arc(x, y, 22, 0, Math.PI * 2);
    ctx.fill();
  };

  const getPos = (e) => {
    const rect = canvas.getBoundingClientRect();
    const clientX = e.touches ? e.touches[0].clientX : e.clientX;
    const clientY = e.touches ? e.touches[0].clientY : e.clientY;
    return { x: clientX - rect.left, y: clientY - rect.top };
  };

  canvas.addEventListener('mousedown', (e) => { drawing = true; const p = getPos(e); scratch(p.x, p.y); });
  canvas.addEventListener('mousemove', (e) => { if (drawing) { const p = getPos(e); scratch(p.x, p.y); } });
  window.addEventListener('mouseup', () => { drawing = false; });

  canvas.addEventListener('touchstart', (e) => { drawing = true; const p = getPos(e); scratch(p.x, p.y); });
  canvas.addEventListener('touchmove', (e) => { if (drawing) { e.preventDefault(); const p = getPos(e); scratch(p.x, p.y); } });
  window.addEventListener('touchend', () => { drawing = false; });
}

// Demo Fill
function fillDemoDays() {
  state.days[1] = {
    type: 'letter',
    title: '¡Empieza nuestro diciembre!',
    message: 'Cada día de este mes tiene un pedacito de nosotros. Te amo ❤️',
  };
  state.days[2] = {
    type: 'coupon',
    title: 'Noche de Cine',
    message: 'Tú eliges la película y yo pongo las palomitas.',
    couponEmoji: '🍿',
    couponText: 'Vale por una Noche de Cine juntos',
  };
  state.days[3] = {
    type: 'scratch',
    title: 'Sorpresa Oculta',
    message: 'Raspa la tarjeta de arriba para ver tu premio.',
    scratchPrize: '💆‍♀️ ¡Un masaje relajante de 30 minutos!',
  };
  state.days[4] = {
    type: 'trivia',
    title: '¿Qué tanto recuerdas?',
    message: 'A ver si le atinas a la primera 😘',
    triviaQ: '¿Cuál es mi comida favorita contigo?',
    triviaA1: 'Tacos / Pizza juntos',
    triviaA2: 'Ensalada sin aderezo',
    triviaA3: 'Sopa fría',
  };
  saveState();
  renderGrid();
  showToast('✨ Días 1 al 4 llenados con ejemplos');
}

// Export Standalone HTML
async function exportStandaloneHTML() {
  try {
    const cssText = await fetch('styles.css').then((r) => r.text());
    const jsText = await fetch('app.js').then((r) => r.text());
    const dataScript = `<script>window.EXPORTED_CALENDAR_DATA = ${JSON.stringify({
      config: state.config,
      days: state.days,
    })};<\/script>`;

    const docClone = document.documentElement.cloneNode(true);
    // =====================================================
// MODO REGALO: ocultar el editor ANTES de que cargue
// =====================================================

const giftBody = docClone.querySelector('body');

if (giftBody) {
  giftBody.classList.add('gift-mode');
}

const giftCriticalStyle = document.createElement('style');

giftCriticalStyle.textContent = `
  body.gift-mode #editor-topbar,
  body.gift-mode #customizer-panel,
  body.gift-mode #preview-bar,
  body.gift-mode #editor-hint {
    display: none !important;
  }
`;

docClone.querySelector('head')?.appendChild(giftCriticalStyle);
    // Remove external css/js links and inline them
    const linkEl = docClone.querySelector('link[href="styles.css"]');
    if (linkEl) {
      const styleEl = document.createElement('style');
      styleEl.textContent = cssText;
      linkEl.replaceWith(styleEl);
    }
    const scriptEl = docClone.querySelector('script[src="app.js"]');
    if (scriptEl) {
      const inlineData = document.createElement('script');
      inlineData.textContent = `window.EXPORTED_CALENDAR_DATA = ${JSON.stringify({
        config: state.config,
        days: state.days,
      })};`;
      const inlineApp = document.createElement('script');
      inlineApp.textContent = jsText;
      scriptEl.replaceWith(inlineData, inlineApp);
    }

    const htmlContent = '<!DOCTYPE html>\n' + docClone.outerHTML;
    const blob = new Blob([htmlContent], { type: 'text/html;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    const safeName = (state.config.recipient || 'mi-amor').toLowerCase().replace(/[^a-z0-9]+/g, '-');
    a.href = url;
    a.download = `calendario-para-${safeName}.html`;
    a.click();
    URL.revokeObjectURL(url);
    showToast('🎁 ¡Calendario exportado! Mándaselo por WhatsApp o Drive.');
  } catch (err) {
    console.error(err);
    showToast('⚠️ Abre la app desde un servidor local para exportar.');
  }
}

// Background Particle Canvas
function initBackgroundEffect() {
  const canvas = document.getElementById('bg-canvas');
  const ctx = canvas.getContext('2d');
  let particles = [];

  const resize = () => {
    canvas.width = window.innerWidth;
    canvas.height = window.innerHeight;
  };
  window.addEventListener('resize', resize);
  resize();

  const MIX_EMOJIS = ['💕', '❄️', '✨', '🦥', '💖', '💕'];
  for (let i = 0; i < 60; i++) {
    particles.push({
      x: Math.random() * canvas.width,
      y: Math.random() * canvas.height,
      r: Math.random() * 3 + 1,
      speed: Math.random() * 1 + 0.3,
      alpha: Math.random() * 0.6 + 0.2,
      emoji: MIX_EMOJIS[i % MIX_EMOJIS.length],
    });
  }

  function draw() {
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    const effect = state.config.bgEffect;
    if (effect !== 'none') {
      particles.forEach((p) => {
        ctx.globalAlpha = p.alpha;
        if (effect === 'snow') {
          ctx.fillStyle = '#ffffff';
          ctx.beginPath();
          ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
          ctx.fill();
          p.y += p.speed;
          if (p.y > canvas.height) { p.y = -5; p.x = Math.random() * canvas.width; }
        } else if (effect === 'stars') {
          ctx.fillStyle = '#fde68a';
          ctx.beginPath();
          ctx.arc(p.x, p.y, p.r * 0.8, 0, Math.PI * 2);
          ctx.fill();
          p.alpha += (Math.random() - 0.5) * 0.05;
          p.alpha = Math.max(0.1, Math.min(0.9, p.alpha));
        } else if (effect === 'hearts') {
          ctx.font = `${Math.max(14, p.r * 5)}px sans-serif`;
          ctx.fillText(p.emoji || '💕', p.x, p.y);
          p.y -= p.speed * 0.7;
          if (p.y < -20) { p.y = canvas.height + 10; p.x = Math.random() * canvas.width; }
        }
      });
    }
    requestAnimationFrame(draw);
  }
  draw();
}

function showToast(msg) {
  const t = document.getElementById('toast');
  t.textContent = msg;
  t.classList.remove('hidden');
  clearTimeout(window._toastTimer);
  window._toastTimer = setTimeout(() => t.classList.add('hidden'), 3200);
}

init();
