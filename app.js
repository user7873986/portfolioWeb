/**
 * Portfolio de Portadas - Aplicación Dual
 * Escritorio (Cover Flow Directo Inmersivo) + Móvil (iPod Classic)
 */

(function () {
  'use strict';

  // ========================================================
  // 1. SISTEMA DE AUDIO NATIVO (Web Audio API)
  // ========================================================
  class iPodAudioSystem {
    constructor() {
      this.ctx = null;
      this.isPlayingBeat = false;
      this.beatInterval = null;
      this.step = 0;
    }

    init() {
      if (!this.ctx) {
        const AudioCtx = window.AudioContext || window.webkitAudioContext;
        if (AudioCtx) this.ctx = new AudioCtx();
      }
      if (this.ctx && this.ctx.state === 'suspended') {
        this.ctx.resume();
      }
    }

    // Tick mecánico clásico de la rueda del iPod
    playTick() {
      this.init();
      if (!this.ctx) return;

      const now = this.ctx.currentTime;
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      const filter = this.ctx.createBiquadFilter();

      osc.type = 'triangle';
      osc.frequency.setValueAtTime(2600, now);
      osc.frequency.exponentialRampToValueAtTime(800, now + 0.012);

      filter.type = 'highpass';
      filter.frequency.setValueAtTime(1800, now);

      gain.gain.setValueAtTime(0.35, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.012);

      osc.connect(filter);
      filter.connect(gain);
      gain.connect(this.ctx.destination);

      osc.start(now);
      osc.stop(now + 0.015);
    }

    // Clic del botón físico
    playButtonClick() {
      this.init();
      if (!this.ctx) return;

      const now = this.ctx.currentTime;
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();

      osc.type = 'sine';
      osc.frequency.setValueAtTime(180, now);
      osc.frequency.exponentialRampToValueAtTime(60, now + 0.025);

      gain.gain.setValueAtTime(0.4, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.03);

      osc.connect(gain);
      gain.connect(this.ctx.destination);

      osc.start(now);
      osc.stop(now + 0.035);
    }

    // Reproductor de beats lo-fi en el iPod Classic
    toggleBeat(onStateChange) {
      this.init();
      if (this.isPlayingBeat) {
        this.stopBeat();
        if (onStateChange) onStateChange(false);
      } else {
        this.startBeat();
        if (onStateChange) onStateChange(true);
      }
    }

    startBeat() {
      this.isPlayingBeat = true;
      this.step = 0;
      const stepTime = (60 / 120) / 2 * 1000;

      const chordNotes = [
        [220, 261.63, 329.63, 392],    // Am7
        [174.61, 220, 261.63, 329.63], // Fmaj7
        [261.63, 329.63, 392, 493.88], // Cmaj7
        [196, 246.94, 293.66, 349.23]  // G7
      ];

      this.beatInterval = setInterval(() => {
        if (!this.ctx) return;
        const now = this.ctx.currentTime;

        if (this.step % 8 === 0 || this.step % 8 === 6) this._playKick(now);
        if (this.step % 8 === 4) this._playSnare(now);
        if (this.step % 2 === 0) this._playHihat(now);

        if (this.step % 8 === 0) {
          const chordIndex = Math.floor(this.step / 8) % chordNotes.length;
          chordNotes[chordIndex].forEach((freq, idx) => {
            this._playSynthNote(freq, now + idx * 0.04);
          });
        }

        this.step = (this.step + 1) % 32;
      }, stepTime);
    }

    stopBeat() {
      this.isPlayingBeat = false;
      if (this.beatInterval) {
        clearInterval(this.beatInterval);
        this.beatInterval = null;
      }
    }

    _playKick(time) {
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.frequency.setValueAtTime(130, time);
      osc.frequency.exponentialRampToValueAtTime(38, time + 0.12);
      gain.gain.setValueAtTime(0.7, time);
      gain.gain.exponentialRampToValueAtTime(0.001, time + 0.18);
      osc.connect(gain);
      gain.connect(this.ctx.destination);
      osc.start(time);
      osc.stop(time + 0.2);
    }

    _playSnare(time) {
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(220, time);
      gain.gain.setValueAtTime(0.3, time);
      gain.gain.exponentialRampToValueAtTime(0.001, time + 0.08);
      osc.connect(gain);
      gain.connect(this.ctx.destination);
      osc.start(time);
      osc.stop(time + 0.09);
    }

    _playHihat(time) {
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      const filter = this.ctx.createBiquadFilter();
      osc.type = 'square';
      osc.frequency.setValueAtTime(8000, time);
      filter.type = 'highpass';
      filter.frequency.setValueAtTime(6000, time);
      gain.gain.setValueAtTime(0.08, time);
      gain.gain.exponentialRampToValueAtTime(0.001, time + 0.04);
      osc.connect(filter);
      filter.connect(gain);
      gain.connect(this.ctx.destination);
      osc.start(time);
      osc.stop(time + 0.05);
    }

    _playSynthNote(freq, time) {
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, time);
      gain.gain.setValueAtTime(0.06, time);
      gain.gain.exponentialRampToValueAtTime(0.001, time + 0.5);
      osc.connect(gain);
      gain.connect(this.ctx.destination);
      osc.start(time);
      osc.stop(time + 0.55);
    }
  }

  // ========================================================
  // 2. ESTADO SINCRONIZADO DE LA GALERÍA
  // ========================================================
  class GalleryState {
    constructor(albums, audio) {
      this.albums = albums;
      this.audio = audio;
      this.currentIndex = CONFIG.INITIAL_INDEX || 0;
      this.listeners = [];
    }

    subscribe(listener) {
      this.listeners.push(listener);
    }

    setIndex(newIndex, notifyAudio = true) {
      const clamped = Math.max(0, Math.min(this.albums.length - 1, newIndex));
      if (clamped !== this.currentIndex) {
        this.currentIndex = clamped;
        if (notifyAudio) this.audio.playTick();
        this.listeners.forEach(fn => fn(this.currentIndex));
      }
    }

    getCurrentAlbum() {
      return this.albums[this.currentIndex];
    }
  }

  // ========================================================
  // 3. MOTOR DE ESCRITORIO: COVER FLOW DIRECTO (PANTALLA)
  // ========================================================
  class DesktopCoverFlow {
    constructor(state, audio) {
      this.state = state;
      this.audio = audio;
      this.albums = state.albums;

      this.viewport = document.getElementById('cfViewport');
      this.stage = document.getElementById('cfStage');
      this.artistEl = document.getElementById('cfCurrentArtist');
      this.titleEl = document.getElementById('cfCurrentTitle');

      this.cards = [];
      this.isDragging = false;
      this.startX = 0;

      this.init();
    }

    init() {
      this.renderCards();
      this.setupEvents();
      this.update(true);

      this.state.subscribe(() => {
        this.update();
      });
    }

    renderCards() {
      this.stage.innerHTML = '';
      this.cards = [];

      this.albums.forEach((album, idx) => {
        const card = document.createElement('div');
        card.className = 'cf-card';
        card.dataset.index = idx;

        const imgPath = encodeURI(`images/${album.file}`);

        card.innerHTML = `
          <div class="cf-card-front">
            <img class="cf-cover-img" src="${imgPath}" alt="${album.title} - ${album.artist}">
          </div>
          <div class="cf-refl-overlay" aria-hidden="true"></div>
        `;

        this.stage.appendChild(card);
        this.cards.push(card);
      });
    }

    update(instant = false) {
      const cur = this.state.currentIndex;
      const isUltraWide = window.innerWidth >= 2000;
      const isLarge = window.innerWidth > 1300;
      const centerGap = isUltraWide ? 264 : (isLarge ? 224 : 170);
      const spacing = isUltraWide ? 53 : (isLarge ? 46 : 38);
      const depth = -150;
      const angle = 66;

      this.cards.forEach((card, idx) => {
        const diff = idx - cur;
        let x = 0, z = 0, r = 0, b = 1, zIndex = 100 - Math.abs(diff);

        if (diff === 0) {
          x = 0; z = 0; r = 0; b = 1; zIndex = 150;
        } else if (diff < 0) {
          x = -centerGap + (diff + 1) * spacing;
          z = depth;
          r = angle;
          b = Math.max(0.32, 0.75 + (diff + 1) * 0.05);
        } else {
          x = centerGap + (diff - 1) * spacing;
          z = depth;
          r = -angle;
          b = Math.max(0.32, 0.75 - (diff - 1) * 0.05);
        }

        card.style.zIndex = zIndex;
        card.style.filter = `brightness(${b})`;
        card.style.transform = `translateX(${x}px) translateZ(${z}px) rotateY(${r}deg)`;

        if (instant) {
          card.style.transition = 'none';
          card.offsetHeight;
          card.style.transition = '';
        }
      });

      const album = this.state.getCurrentAlbum();
      if (album) {
        this.artistEl.textContent = album.artist;
        this.titleEl.textContent = album.title;
      }
    }

    setupEvents() {
      // Clics en el escenario
      this.stage.addEventListener('click', (e) => {
        const card = e.target.closest('.cf-card');
        if (!card) return;

        const idx = parseInt(card.dataset.index, 10);
        if (idx === this.state.currentIndex) {
          // Si tocas el central, abre Lightbox en máxima calidad
          window.openLightbox(this.albums[idx]);
        } else {
          this.state.setIndex(idx);
        }
      });

      // Rueda del ratón
      let wheelTimeout = null;
      this.viewport.addEventListener('wheel', (e) => {
        e.preventDefault();
        if (wheelTimeout) return;
        const delta = e.deltaX !== 0 ? e.deltaX : e.deltaY;
        if (Math.abs(delta) > 15) {
          if (delta > 0) this.state.setIndex(this.state.currentIndex + 1);
          else this.state.setIndex(this.state.currentIndex - 1);
          wheelTimeout = setTimeout(() => { wheelTimeout = null; }, 90);
        }
      }, { passive: false });

      // Arrastrar con ratón
      this.viewport.addEventListener('mousedown', (e) => {
        if (e.button !== 0) return;
        this.isDragging = true;
        this.startX = e.clientX;
      });

      window.addEventListener('mousemove', (e) => {
        if (!this.isDragging) return;
        const diff = e.clientX - this.startX;
        if (Math.abs(diff) > 50) {
          const step = diff > 0 ? -1 : 1;
          this.state.setIndex(this.state.currentIndex + step);
          this.startX = e.clientX;
        }
      });

      window.addEventListener('mouseup', () => {
        this.isDragging = false;
      });

      // Teclado
      window.addEventListener('keydown', (e) => {
        const lightbox = document.getElementById('lightboxModal');
        if (!lightbox.classList.contains('hidden')) return;

        if (e.key === 'ArrowRight' || e.key === 'l') {
          this.state.setIndex(this.state.currentIndex + 1);
        } else if (e.key === 'ArrowLeft' || e.key === 'h') {
          this.state.setIndex(this.state.currentIndex - 1);
        } else if (e.key === 'Enter') {
          window.openLightbox(this.state.getCurrentAlbum());
        }
      });

      window.addEventListener('resize', () => {
        this.update();
      });
    }
  }

  // ========================================================
  // 4. MOTOR DE MÓVIL: IPOD CLASSIC CON CLICK WHEEL INTERACTIVA
  // ========================================================
  class MobileClassicIpod {
    constructor(state, audio) {
      this.state = state;
      this.audio = audio;
      this.albums = state.albums;

      // Modos de vista: 'menu' (años), 'nowPlaying' (carátula), 'tracklist' (canciones)
      this.currentViewMode = 'menu';
      this.selectedYearIndex = 0;

      // Calcular lista de años únicos
      this.yearsList = this.calculateYearsList();

      this.statusTitle = document.getElementById('classicStatusTitle');
      this.yearsMenuView = document.getElementById('classicYearsMenuView');
      this.yearsListEl = document.getElementById('classicYearsList');

      this.coverImg = document.getElementById('classicCoverImg');
      this.titleEl = document.getElementById('classicTitle');
      this.artistEl = document.getElementById('classicArtist');
      this.genreEl = document.getElementById('classicGenre');
      this.counterEl = document.getElementById('classicCounter');
      this.playStatusIcon = document.getElementById('classicPlayStatus');
      this.nowPlayingView = document.getElementById('classicNowPlaying');
      this.tracklistView = document.getElementById('classicTracklistView');
      this.tracklistTitle = document.getElementById('classicTracklistTitle');
      this.descBox = document.getElementById('classicDescBox');
      this.tracklistList = document.getElementById('classicTracklistList');
      this.hdBtn = document.getElementById('classicHdBtn');

      this.wheel = document.getElementById('clickWheel');
      this.btnMenu = document.getElementById('wheelBtnMenu');
      this.btnPrev = document.getElementById('wheelBtnPrev');
      this.btnNext = document.getElementById('wheelBtnNext');
      this.btnPlayPause = document.getElementById('wheelBtnPlayPause');
      this.btnCenter = document.getElementById('wheelBtnCenter');

      this.isSpinning = false;
      this.lastAngle = 0;
      this.accumulatedAngle = 0;

      this.init();
    }

    calculateYearsList() {
      const yearMap = new Map();
      this.albums.forEach(album => {
        const y = album.year || 'Otros';
        yearMap.set(y, (yearMap.get(y) || 0) + 1);
      });

      // Orden descendente de años
      const sortedYears = Array.from(yearMap.keys()).sort((a, b) => {
        const numA = parseInt(a, 10) || 0;
        const numB = parseInt(b, 10) || 0;
        return numB - numA;
      });

      return sortedYears.map(year => ({
        year,
        count: yearMap.get(year),
        firstAlbumIndex: this.albums.findIndex(a => (a.year || 'Otros') === year)
      }));
    }

    init() {
      this.renderYearsMenu();
      this.showView('menu');
      this.updateNowPlayingScreen();
      this.setupWheelEvents();

      this.state.subscribe(() => {
        this.updateNowPlayingScreen();
      });
    }

    renderYearsMenu() {
      this.yearsListEl.innerHTML = '';
      this.yearsList.forEach((item, index) => {
        const li = document.createElement('li');
        li.className = `classic-menu-item ${index === this.selectedYearIndex ? 'selected' : ''}`;
        li.dataset.index = index;
        li.innerHTML = `
          <span>${item.year}</span>
          <span class="menu-item-count">${item.count}</span>
          <span class="menu-arrow">›</span>
        `;

        li.addEventListener('click', (e) => {
          e.stopPropagation();
          this.selectedYearIndex = index;
          this.updateMenuHighlight();
          this.selectYearAndOpen();
        });

        this.yearsListEl.appendChild(li);
      });
    }

    updateMenuHighlight() {
      const items = this.yearsListEl.querySelectorAll('.classic-menu-item');
      items.forEach((item, idx) => {
        const isSel = idx === this.selectedYearIndex;
        item.classList.toggle('selected', isSel);
        if (isSel) {
          item.scrollIntoView({ block: 'nearest' });
        }
      });
    }

    showView(viewMode) {
      this.currentViewMode = viewMode;

      if (viewMode === 'menu') {
        if (this.statusTitle) this.statusTitle.textContent = 'iPod';
        this.yearsMenuView.classList.remove('hidden');
        this.nowPlayingView.classList.add('hidden');
        this.tracklistView.classList.add('hidden');
      } else if (viewMode === 'nowPlaying') {
        if (this.statusTitle) this.statusTitle.textContent = 'Now Playing';
        this.yearsMenuView.classList.add('hidden');
        this.nowPlayingView.classList.remove('hidden');
        this.tracklistView.classList.add('hidden');
      } else if (viewMode === 'tracklist') {
        if (this.statusTitle) this.statusTitle.textContent = 'Detalles';
        this.yearsMenuView.classList.add('hidden');
        this.nowPlayingView.classList.add('hidden');
        this.tracklistView.classList.remove('hidden');
      }
    }

    selectYearAndOpen() {
      this.audio.playButtonClick();
      const targetYear = this.yearsList[this.selectedYearIndex];
      if (targetYear && targetYear.firstAlbumIndex !== -1) {
        this.state.setIndex(targetYear.firstAlbumIndex, false);
      }
      this.showView('nowPlaying');
    }

    updateNowPlayingScreen() {
      const album = this.state.getCurrentAlbum();
      if (!album) return;

      const imgPath = encodeURI(`images/${album.file}`);
      this.coverImg.src = imgPath;
      this.titleEl.textContent = album.title;
      this.artistEl.textContent = album.artist;
      this.genreEl.textContent = `${album.year} • ${album.genre}`;
      this.counterEl.textContent = `${this.state.currentIndex + 1} de ${this.albums.length}`;

      this.tracklistTitle.textContent = album.title;
      this.descBox.textContent = album.shortDesc;

      let listHtml = '';
      album.tracks.forEach(t => {
        listHtml += `<li><span>${t.num}. ${t.title}</span> <span>${t.duration}</span></li>`;
      });
      this.tracklistList.innerHTML = listHtml;
    }

    handleMenuButton() {
      this.audio.playButtonClick();
      if (this.currentViewMode === 'tracklist') {
        this.showView('nowPlaying');
      } else if (this.currentViewMode === 'nowPlaying') {
        this.showView('menu');
      }
    }

    handleCenterButton() {
      this.audio.playButtonClick();
      if (this.currentViewMode === 'menu') {
        this.selectYearAndOpen();
      } else if (this.currentViewMode === 'nowPlaying') {
        this.showView('tracklist');
      } else if (this.currentViewMode === 'tracklist') {
        window.openLightbox(this.state.getCurrentAlbum());
      }
    }

    handleNavigation(direction) {
      if (this.currentViewMode === 'menu') {
        const newIndex = Math.max(0, Math.min(this.yearsList.length - 1, this.selectedYearIndex + direction));
        if (newIndex !== this.selectedYearIndex) {
          this.selectedYearIndex = newIndex;
          this.audio.playTick();
          this.updateMenuHighlight();
        }
      } else {
        this.state.setIndex(this.state.currentIndex + direction);
      }
    }

    setupWheelEvents() {
      this.btnPrev.addEventListener('click', (e) => {
        e.stopPropagation();
        this.handleNavigation(-1);
      });

      this.btnNext.addEventListener('click', (e) => {
        e.stopPropagation();
        this.handleNavigation(1);
      });

      this.btnMenu.addEventListener('click', (e) => {
        e.stopPropagation();
        this.handleMenuButton();
      });

      this.btnCenter.addEventListener('click', (e) => {
        e.stopPropagation();
        this.handleCenterButton();
      });

      this.btnPlayPause.addEventListener('click', (e) => {
        e.stopPropagation();
        this.audio.toggleBeat((isPlaying) => {
          this.playStatusIcon.classList.toggle('hidden', !isPlaying);
        });
      });

      this.hdBtn.addEventListener('click', (e) => {
        e.stopPropagation();
        window.openLightbox(this.state.getCurrentAlbum());
      });

      // Detección rotatoria de la Click Wheel
      const getWheelAngle = (clientX, clientY) => {
        const rect = this.wheel.getBoundingClientRect();
        const centerX = rect.left + rect.width / 2;
        const centerY = rect.top + rect.height / 2;
        return Math.atan2(clientY - centerY, clientX - centerX) * (180 / Math.PI);
      };

      const onWheelStart = (clientX, clientY) => {
        this.isSpinning = true;
        this.lastAngle = getWheelAngle(clientX, clientY);
        this.accumulatedAngle = 0;
      };

      const onWheelMove = (clientX, clientY) => {
        if (!this.isSpinning) return;
        const currentAngle = getWheelAngle(clientX, clientY);
        let diff = currentAngle - this.lastAngle;

        if (diff > 180) diff -= 360;
        if (diff < -180) diff += 360;

        this.accumulatedAngle += diff;
        this.lastAngle = currentAngle;

        const tickDeg = CONFIG.CLICKWHEEL.TICK_DEGREES || 22;
        if (Math.abs(this.accumulatedAngle) >= tickDeg) {
          if (this.accumulatedAngle > 0) {
            this.handleNavigation(1);
          } else {
            this.handleNavigation(-1);
          }
          this.accumulatedAngle = 0;
        }
      };

      const onWheelEnd = () => {
        this.isSpinning = false;
      };

      // Táctil en móviles
      this.wheel.addEventListener('touchstart', (e) => {
        if (e.touches.length === 1) {
          onWheelStart(e.touches[0].clientX, e.touches[0].clientY);
        }
      }, { passive: true });

      window.addEventListener('touchmove', (e) => {
        if (this.isSpinning && e.touches.length === 1) {
          onWheelMove(e.touches[0].clientX, e.touches[0].clientY);
        }
      }, { passive: true });

      window.addEventListener('touchend', onWheelEnd);

      // Ratón
      this.wheel.addEventListener('mousedown', (e) => {
        if (e.target.closest('.wheel-btn') || e.target.closest('.wheel-center-button')) return;
        onWheelStart(e.clientX, e.clientY);
      });

      window.addEventListener('mousemove', (e) => {
        if (this.isSpinning) onWheelMove(e.clientX, e.clientY);
      });

      window.addEventListener('mouseup', onWheelEnd);
    }
  }

  // ========================================================
  // 5. LIGHTBOX MODAL HD
  // ========================================================
  function setupLightbox() {
    const lightboxModal = document.getElementById('lightboxModal');
    const lightboxImg = document.getElementById('lightboxImage');
    const lightboxTitle = document.getElementById('lightboxTitle');
    const lightboxArtist = document.getElementById('lightboxArtist');
    const lightboxDesc = document.getElementById('lightboxDescription');
    const lightboxDownload = document.getElementById('lightboxDownloadBtn');
    const lightboxClose = document.getElementById('lightboxCloseBtn');
    const lightboxBackdrop = document.getElementById('lightboxBackdrop');

    window.openLightbox = function (album) {
      if (!album) return;
      const imgPath = album.file && (album.file.startsWith('static/') || album.file.startsWith('../'))
        ? encodeURI(album.file.replace(/^\.\.\//, ''))
        : encodeURI(`images/${album.file}`);
      lightboxImg.src = imgPath;
      lightboxTitle.textContent = album.title;
      lightboxArtist.textContent = album.year
        ? `${album.artist} (${album.year}) • ${album.genre}`
        : album.artist;
      lightboxDesc.textContent = album.fullDesc || album.shortDesc || '';
      lightboxDownload.href = imgPath;
      lightboxDownload.setAttribute('download', album.file);
      lightboxModal.classList.remove('hidden');
    };

    function closeLightbox() {
      lightboxModal.classList.add('hidden');
      lightboxImg.src = '';
    }

    lightboxClose.addEventListener('click', closeLightbox);
    lightboxBackdrop.addEventListener('click', closeLightbox);

    window.addEventListener('keydown', (e) => {
      if (e.key === 'Escape') closeLightbox();
    });
  }

  // ========================================================
  // 6. NAVEGACIÓN ENTRE SECCIONES (Portadas / Fútbol)
  // ========================================================
  function setupNavigation() {
    const btnPortadas = document.getElementById('btnNavPortadas');
    const btnFutbol = document.getElementById('btnNavFutbol');
    const desktopView = document.getElementById('desktopView');
    const mobileView = document.getElementById('mobileView');
    const futbolView = document.getElementById('futbolView');

    if (!btnPortadas || !btnFutbol) return;

    function showSection(section) {
      if (section === 'portadas') {
        btnPortadas.classList.add('active');
        btnFutbol.classList.remove('active');
        if (futbolView) futbolView.classList.add('hidden');
        if (desktopView) desktopView.style.display = '';
        if (mobileView) mobileView.style.display = '';
      } else if (section === 'futbol') {
        btnFutbol.classList.add('active');
        btnPortadas.classList.remove('active');
        if (desktopView) desktopView.style.display = 'none';
        if (mobileView) mobileView.style.display = 'none';
        if (futbolView) futbolView.classList.remove('hidden');
      }
    }

    btnPortadas.addEventListener('click', () => showSection('portadas'));
    btnFutbol.addEventListener('click', () => showSection('futbol'));
  }

  // ========================================================
  // 7. GALERÍA DE FÚTBOL
  // ========================================================
  function setupFutbolGallery() {
    const col1 = document.getElementById('futbolCol1');
    const col2 = document.getElementById('futbolCol2');
    const col3 = document.getElementById('futbolCol3');
    const col4 = document.getElementById('futbolCol4');

    if (!col1 || !col2 || !col3 || !col4 || typeof FUTBOL_DATA === 'undefined') return;

    col1.innerHTML = '';
    col2.innerHTML = '';
    col3.innerHTML = '';
    col4.innerHTML = '';

    const cols = [col1, col2, col3, col4];

    FUTBOL_DATA.forEach((item, index) => {
      const card = document.createElement('div');
      card.className = 'futbol-card';
      const imgPath = encodeURI(`static/futbol/${item.file}`);
      card.innerHTML = `<img class="futbol-card-img" src="${imgPath}" alt="${item.title}" loading="lazy">`;

      card.addEventListener('click', () => {
        if (window.openLightbox) {
          window.openLightbox({
            title: item.title,
            artist: `Diseño de Fútbol (${item.year || '2026'})`,
            file: `static/futbol/${item.file}`,
            fullDesc: item.title
          });
        }
      });

      // Distribuir en las 4 columnas de izquierda a derecha manteniendo el orden
      cols[index % 4].appendChild(card);
    });
  }

  // ========================================================
  // 8. INICIALIZACIÓN
  // ========================================================
  document.addEventListener('DOMContentLoaded', () => {
    const audio = new iPodAudioSystem();
    const state = new GalleryState(ALBUMS_DATA, audio);

    new DesktopCoverFlow(state, audio);
    new MobileClassicIpod(state, audio);
    setupLightbox();
    setupNavigation();
    setupFutbolGallery();

    console.log('Portfolio de Portadas inicializado ✨');
  });

})();
