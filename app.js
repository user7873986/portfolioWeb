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
        TextHoverFX.setText(this.artistEl, album.artist);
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
        const desktopEl = document.getElementById('desktopView');
        if (desktopEl && desktopEl.style.display === 'none') return;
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
  // 6. SECCIÓN ROPA: PERCHERO ARQUEADO 3D (REFERENCIA AFTER)
  // ========================================================
  class RopaRack {
    constructor(items, audio, onReturnHome) {
      this.items = items;
      this.audio = audio;
      this.onReturnHome = onReturnHome;

      const initIdx = Math.min(items.length - 1, Math.max(0, CONFIG.ROPA_RACK.INITIAL_INDEX || 0));
      this.currentIndex = initIdx;
      this.targetPos = initIdx;
      this.currentPos = initIdx;
      this.velocity = 0;
      this.swayAngles = items.map(() => 0);
      this.swayVels = items.map(() => 0);

      this.viewMode = 'rack';
      this.isActive = false;
      this.isDragging = false;
      this.dragMoved = false;
      this.dragStartX = 0;
      this.dragStartPos = 0;
      this.rafId = null;

      this.homeBtn = document.getElementById('ropaHomeBtn');
      this.btnRack = document.getElementById('ropaBtnRack');
      this.btnList = document.getElementById('ropaBtnList');
      this.rackView = document.getElementById('ropaRackView');
      this.listView = document.getElementById('ropaListView');
      this.rackStage = document.getElementById('ropaRackStage');
      this.rackTrack = document.getElementById('ropaRackTrack');
      this.listRows = document.getElementById('ropaListRows');

      this.prevBtn = document.getElementById('ropaPrevBtn');
      this.nextBtn = document.getElementById('ropaNextBtn');
      this.tagType = document.getElementById('ropaTagType');
      this.tagCollection = document.getElementById('ropaTagCollection');
      this.tagName = document.getElementById('ropaTagName');
      this.tagSizes = document.getElementById('ropaTagSizes');
      this.tagCounter = document.getElementById('ropaTagCounter');
      this.openHdBtn = document.getElementById('ropaOpenHdBtn');

      this.itemNodes = [];
      this.pivotNodes = [];

      this.init();
    }

    init() {
      this.renderRackItems();
      this.renderListRows();
      this.updatePlate();
      this.setupEvents();
      this.layoutRack();
    }

    buildWireHookSvg(index) {
      const gradId = `wireChrome-${index}`;
      return `
        <svg class="ropa-wire-hook" viewBox="0 0 60 72" fill="none" aria-hidden="true">
          <defs>
            <linearGradient id="${gradId}" x1="0" y1="0" x2="1" y2="1">
              <stop offset="0%" stop-color="#f5f8fc"/>
              <stop offset="48%" stop-color="#8c94a0"/>
              <stop offset="100%" stop-color="#2b3038"/>
            </linearGradient>
          </defs>
          <!-- Gancho rodeando la barra metálica -->
          <path d="M30 5 C39 5 42 15 35 22 C31 26 30 30 30 39" stroke="url(#${gradId})" stroke-width="3.2" stroke-linecap="round"/>
          <!-- Hombros metálicos finos de la percha -->
          <path d="M30 38 L7 62 M30 38 L53 62" stroke="url(#${gradId})" stroke-width="2.6" stroke-linecap="round"/>
          <circle cx="30" cy="39" r="3" fill="#cfd6df" stroke="#2d323b" stroke-width="1"/>
        </svg>
      `;
    }

    getImgPath(item) {
      return encodeURI(`${ROPA_DIR}/${item.file}`);
    }

    openItemHd(item) {
      if (!item || !window.openLightbox) return;
      window.openLightbox({
        title: item.name,
        artist: `${item.collection} (${item.year}) • ${item.typeLabel}`,
        file: `${ROPA_DIR}/${item.file}`,
        fullDesc: item.detail
      });
    }

    renderRackItems() {
      this.rackTrack.innerHTML = '';
      this.itemNodes = [];
      this.pivotNodes = [];

      this.items.forEach((item, idx) => {
        const el = document.createElement('div');
        el.className = 'ropa-rack-item';
        el.dataset.index = idx;

        el.innerHTML = `
          <div class="ropa-hanger-pivot">
            ${this.buildWireHookSvg(idx)}
            <div class="ropa-garment-frame">
              <img class="ropa-garment-img" src="${this.getImgPath(item)}" alt="${item.name}" decoding="async">
              <span class="ropa-center-badge">VER EN HD ↗</span>
            </div>
          </div>
        `;

        el.addEventListener('click', () => {
          if (this.dragMoved) return;
          if (idx === this.currentIndex) {
            this.openItemHd(item);
          } else {
            this.goToIndex(idx);
          }
        });

        this.rackTrack.appendChild(el);
        this.itemNodes.push(el);
        this.pivotNodes.push(el.querySelector('.ropa-hanger-pivot'));
      });
    }

    renderListRows() {
      this.listRows.innerHTML = '';

      this.items.forEach((item, idx) => {
        const row = document.createElement('div');
        row.className = 'ropa-list-row';
        row.innerHTML = `
          <div class="ropa-list-item-cell">
            <div class="ropa-list-thumb">
              <img src="${this.getImgPath(item)}" alt="${item.name}" loading="lazy" decoding="async">
            </div>
            <div>
              <div class="ropa-list-name">${item.name}</div>
              <div class="ropa-list-sub">${item.detail}</div>
            </div>
          </div>
          <div class="ropa-list-col">${item.collection}</div>
          <div class="ropa-list-sizes">
            ${item.sizes.map((s) => `<span class="ropa-list-size-chip">${s}</span>`).join('')}
          </div>
          <div class="ropa-list-actions">
            <button type="button" class="ropa-list-btn" data-action="rack">RACK</button>
            <button type="button" class="ropa-list-btn ropa-list-btn--blue" data-action="hd">VER HD ↗</button>
          </div>
        `;

        row.querySelector('[data-action="rack"]').addEventListener('click', () => {
          this.setViewMode('rack');
          this.goToIndex(idx);
        });

        row.querySelector('[data-action="hd"]').addEventListener('click', () => {
          this.openItemHd(item);
        });

        this.listRows.appendChild(row);
      });
    }

    setViewMode(mode) {
      this.viewMode = mode;
      const isRack = mode === 'rack';
      this.rackView.classList.toggle('hidden', !isRack);
      this.listView.classList.toggle('hidden', isRack);
      this.btnRack.classList.toggle('active', isRack);
      this.btnList.classList.toggle('active', !isRack);
      this.btnRack.setAttribute('aria-selected', String(isRack));
      this.btnList.setAttribute('aria-selected', String(!isRack));
      this.audio.playButtonClick();

      if (isRack && this.isActive) {
        this.layoutRack();
        this.startPhysicsLoop();
      }
    }

    goToIndex(newIndex, playSound = true) {
      const clamped = Math.max(0, Math.min(this.items.length - 1, newIndex));
      const impulse = (clamped - this.targetPos) * 4.8;
      this.targetPos = clamped;

      if (clamped !== this.currentIndex) {
        this.currentIndex = clamped;
        if (playSound) this.audio.playTick();
        this.updatePlate();
      }

      for (let i = 0; i < this.swayVels.length; i++) {
        const weight = Math.max(0.25, 1 - Math.abs(i - clamped) * 0.2);
        this.swayVels[i] -= impulse * weight;
      }
    }

    updatePlate() {
      const item = this.items[this.currentIndex];
      if (!item) return;

      this.tagType.textContent = item.typeLabel.toUpperCase();
      this.tagCollection.textContent = item.collection.toUpperCase();
      TextHoverFX.setText(this.tagName, item.name.toUpperCase());
      this.tagCounter.textContent = `${String(this.currentIndex + 1).padStart(2, '0')} / ${String(this.items.length).padStart(2, '0')}`;

      this.tagSizes.innerHTML = item.sizes
        .map((s, i) => `<button type="button" class="ropa-size-btn ${i === 1 || (item.sizes.length === 1 && i === 0) ? 'selected' : ''}">${s}</button>`)
        .join('');

      this.tagSizes.querySelectorAll('.ropa-size-btn').forEach((btn) => {
        btn.addEventListener('click', () => {
          this.tagSizes.querySelectorAll('.ropa-size-btn').forEach((b) => b.classList.remove('selected'));
          btn.classList.add('selected');
          this.audio.playTick();
        });
      });
    }

    layoutRack() {
      const stageW = this.rackStage ? (this.rackStage.clientWidth || window.innerWidth) : window.innerWidth;
      const isCompact = stageW <= 760;
      const centerGap = isCompact ? 175 : Math.min(325, stageW * 0.245);
      const sideStep = isCompact ? 74 : Math.min(115, stageW * 0.088);

      this.itemNodes.forEach((node, idx) => {
        const diff = idx - this.currentPos;
        const absDiff = Math.abs(diff);

        // Separación estilo perchero real: amplia en el centro y prendas juntas en perspectiva a los lados
        let x = 0;
        if (absDiff <= 1) {
          x = diff * centerGap;
        } else {
          const sign = diff > 0 ? 1 : -1;
          x = sign * (centerGap + (absDiff - 1) * sideStep);
        }

        // Seguimiento exacto de la curvatura arqueada de la barra superior
        const normX = x / (stageW * 0.5);
        const rodArcY = Math.min(34, normX * normX * 22);

        // Rotación 3D en perspectiva para las prendas laterales (igual que la referencia)
        const angleFactor = Math.min(1, absDiff);
        const rotY = diff === 0 ? 0 : (diff < 0 ? 54 * angleFactor : -54 * angleFactor);
        const scale = Math.max(0.74, 1 - absDiff * 0.075);
        const zDepth = -absDiff * 55;
        const brightness = absDiff < 0.35 ? 1 : Math.max(0.72, 0.94 - absDiff * 0.06);
        const zIndex = Math.round(100 - absDiff * 14);

        node.style.zIndex = zIndex;
        node.style.filter = `brightness(${brightness.toFixed(3)})`;
        node.style.transform = `translate3d(calc(-50% + ${x.toFixed(1)}px), ${rodArcY.toFixed(1)}px, ${zDepth.toFixed(1)}px) rotateY(${rotY.toFixed(1)}deg) scale(${scale.toFixed(3)})`;
        node.classList.toggle('is-center', Math.round(this.currentPos) === idx);

        this.pivotNodes[idx].style.transform = `rotate(${this.swayAngles[idx].toFixed(2)}deg)`;
      });
    }

    startPhysicsLoop() {
      if (this.rafId) return;

      const tick = () => {
        if (!this.isActive || this.viewMode !== 'rack') {
          this.rafId = null;
          return;
        }

        const cfg = CONFIG.ROPA_RACK;
        if (!this.isDragging) {
          const force = (this.targetPos - this.currentPos) * cfg.SPRING_K;
          this.velocity = (this.velocity + force) * cfg.DAMPING;
          this.currentPos += this.velocity;

          if (Math.abs(this.targetPos - this.currentPos) < 0.001 && Math.abs(this.velocity) < 0.001) {
            this.currentPos = this.targetPos;
            this.velocity = 0;
          }
        }

        for (let i = 0; i < this.swayAngles.length; i++) {
          const restore = -this.swayAngles[i] * 0.095;
          this.swayVels[i] = (this.swayVels[i] + restore) * 0.87;
          this.swayAngles[i] += this.swayVels[i];
          this.swayAngles[i] = Math.max(-cfg.MAX_SWAY_DEG, Math.min(cfg.MAX_SWAY_DEG, this.swayAngles[i]));
        }

        this.layoutRack();
        this.rafId = requestAnimationFrame(tick);
      };

      this.rafId = requestAnimationFrame(tick);
    }

    stopPhysicsLoop() {
      if (this.rafId) {
        cancelAnimationFrame(this.rafId);
        this.rafId = null;
      }
    }

    setupEvents() {
      if (this.homeBtn) {
        this.homeBtn.addEventListener('click', () => {
          this.audio.playButtonClick();
          if (this.onReturnHome) this.onReturnHome();
        });
      }

      this.btnRack.addEventListener('click', () => this.setViewMode('rack'));
      this.btnList.addEventListener('click', () => this.setViewMode('list'));
      this.prevBtn.addEventListener('click', () => this.goToIndex(this.currentIndex - 1));
      this.nextBtn.addEventListener('click', () => this.goToIndex(this.currentIndex + 1));
      this.openHdBtn.addEventListener('click', () => this.openItemHd(this.items[this.currentIndex]));

      // Arrastre interactivo sobre el perchero
      this.rackStage.addEventListener('pointerdown', (e) => {
        if (e.button !== 0 && e.pointerType === 'mouse') return;
        this.isDragging = true;
        this.dragMoved = false;
        this.dragStartX = e.clientX;
        this.dragStartPos = this.currentPos;
      });

      window.addEventListener('pointermove', (e) => {
        if (!this.isDragging) return;
        const dx = e.clientX - this.dragStartX;
        if (Math.abs(dx) > 6) this.dragMoved = true;

        const stepPx = Math.max(150, window.innerWidth * 0.16);
        const nextPos = Math.max(-0.35, Math.min(this.items.length - 0.65, this.dragStartPos - (dx / stepPx)));
        const deltaPos = nextPos - this.currentPos;
        this.currentPos = nextPos;

        for (let i = 0; i < this.swayVels.length; i++) {
          this.swayVels[i] -= deltaPos * 14 * CONFIG.ROPA_RACK.SWAY_FACTOR;
        }

        const nearest = Math.max(0, Math.min(this.items.length - 1, Math.round(this.currentPos)));
        if (nearest !== this.currentIndex) {
          this.currentIndex = nearest;
          this.audio.playTick();
          this.updatePlate();
        }
      });

      const onDragEnd = () => {
        if (!this.isDragging) return;
        this.isDragging = false;
        const snapped = Math.max(0, Math.min(this.items.length - 1, Math.round(this.currentPos)));
        this.goToIndex(snapped, false);
        setTimeout(() => { this.dragMoved = false; }, 40);
      };

      window.addEventListener('pointerup', onDragEnd);
      window.addEventListener('pointercancel', onDragEnd);

      // Rueda del ratón
      let wheelLock = false;
      this.rackStage.addEventListener('wheel', (e) => {
        if (!this.isActive || this.viewMode !== 'rack') return;
        e.preventDefault();
        if (wheelLock) return;
        const delta = Math.abs(e.deltaX) > Math.abs(e.deltaY) ? e.deltaX : e.deltaY;
        if (Math.abs(delta) > 15) {
          this.goToIndex(this.currentIndex + (delta > 0 ? 1 : -1));
          wheelLock = true;
          setTimeout(() => { wheelLock = false; }, 150);
        }
      }, { passive: false });

      // Teclado en Ropa
      window.addEventListener('keydown', (e) => {
        if (!this.isActive || this.viewMode !== 'rack') return;
        const lightbox = document.getElementById('lightboxModal');
        if (lightbox && !lightbox.classList.contains('hidden')) return;

        if (e.key === 'ArrowRight') this.goToIndex(this.currentIndex + 1);
        else if (e.key === 'ArrowLeft') this.goToIndex(this.currentIndex - 1);
        else if (e.key === 'Enter') this.openItemHd(this.items[this.currentIndex]);
      });

      window.addEventListener('resize', () => {
        if (this.isActive && this.viewMode === 'rack') {
          this.layoutRack();
        }
      });
    }

    setActive(active) {
      this.isActive = active;
      if (active && this.viewMode === 'rack') {
        this.layoutRack();
        this.startPhysicsLoop();
      } else {
        this.stopPhysicsLoop();
      }
    }
  }

  // ========================================================
  // 7. NAVEGACIÓN ENTRE SECCIONES (Portadas / Fútbol / Ropa)
  // ========================================================
  function setupNavigation(ropaRack, coverFlow) {
    const btnPortadas = document.getElementById('btnNavPortadas');
    const btnFutbol = document.getElementById('btnNavFutbol');
    const btnRopa = document.getElementById('btnNavRopa');
    const desktopView = document.getElementById('desktopView');
    const mobileView = document.getElementById('mobileView');
    const futbolView = document.getElementById('futbolView');
    const ropaView = document.getElementById('ropaView');

    if (!btnPortadas || !btnFutbol || !btnRopa) return null;

    const validSections = ['portadas', 'futbol', 'ropa'];

    function showSection(section, updateHash = true) {
      const target = validSections.includes(section) ? section : 'portadas';

      btnPortadas.classList.toggle('active', target === 'portadas');
      btnFutbol.classList.toggle('active', target === 'futbol');
      btnRopa.classList.toggle('active', target === 'ropa');

      if (desktopView) desktopView.style.display = target === 'portadas' ? '' : 'none';
      if (mobileView) mobileView.style.display = target === 'portadas' ? '' : 'none';
      if (futbolView) futbolView.classList.toggle('hidden', target !== 'futbol');
      if (ropaView) ropaView.classList.toggle('hidden', target !== 'ropa');

      if (ropaRack) ropaRack.setActive(target === 'ropa');
      if (target === 'portadas' && coverFlow) coverFlow.update(true);

      if (updateHash) {
        const nextHash = `#${target}`;
        if (window.location.hash !== nextHash) {
          history.replaceState(null, '', nextHash);
        }
      }
    }

    btnPortadas.addEventListener('click', () => showSection('portadas'));
    btnFutbol.addEventListener('click', () => showSection('futbol'));
    btnRopa.addEventListener('click', () => showSection('ropa'));

    window.addEventListener('hashchange', () => {
      const h = (window.location.hash || '').replace(/^#/, '').toLowerCase();
      if (validSections.includes(h)) showSection(h, false);
    });

    const initialHash = (window.location.hash || '').replace(/^#/, '').toLowerCase();
    if (validSections.includes(initialHash)) {
      showSection(initialHash, false);
    }

    return showSection;
  }

  // ========================================================
  // 8. GALERÍA DE FÚTBOL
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

      cols[index % 4].appendChild(card);
    });
  }

  // ========================================================
  // 9. MOTOR DE EFECTOS: TEXTO CINÉTICO, CURSOR CYBER Y TRIBALES
  // ========================================================
  const TextHoverFX = {
    init() {
      document.querySelectorAll('[data-fx-text="wave"]').forEach((el) => {
        this.setText(el, el.textContent);
      });
    },

    setText(el, rawText) {
      if (!el) return;
      const text = String(rawText || '').trim();
      el.setAttribute('aria-label', text);
      el.innerHTML = Array.from(text).map((ch, idx) => {
        const safeChar = ch === ' ' ? '&nbsp;' : ch.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
        return `<span class="fx-char" style="--char-i:${idx}" aria-hidden="true">${safeChar}</span>`;
      }).join('');
    }
  };

  class CyberCursor {
    constructor() {
      this.cursorEl = document.getElementById('cyberCursor');
      this.ringEl = document.getElementById('cyberCursorRing');
      this.trailLayer = document.getElementById('cyberTrailLayer');

      this.enabled = Boolean(
        this.cursorEl &&
        this.ringEl &&
        this.trailLayer &&
        window.matchMedia('(hover: hover) and (pointer: fine)').matches
      );
      if (!this.enabled) return;

      this.targetX = window.innerWidth / 2;
      this.targetY = window.innerHeight / 2;
      this.curX = this.targetX;
      this.curY = this.targetY;
      this.ringX = this.targetX;
      this.ringY = this.targetY;
      this.lastSparkX = this.targetX;
      this.lastSparkY = this.targetY;
      this.visible = false;
      this.rafId = null;

      this.interactiveSelector = 'button, a, .cf-card, .futbol-card, .ropa-rack-item, .fx-text-kinetic, .fx-text-shimmer, .classic-menu-item';
      this.dragSelector = '.cf-viewport, .ropa-rack-stage';

      this.setupEvents();
    }

    setupEvents() {
      window.addEventListener('pointermove', (e) => {
        if (e.pointerType !== 'mouse') return;
        this.targetX = e.clientX;
        this.targetY = e.clientY;

        if (!this.visible) {
          this.visible = true;
          this.curX = this.targetX;
          this.curY = this.targetY;
          this.ringX = this.targetX;
          this.ringY = this.targetY;
          document.body.classList.add('has-custom-cursor');
          this.cursorEl.classList.add('is-visible');
          this.ringEl.classList.add('is-visible');
        }

        const target = e.target;
        const isInteractive = Boolean(target && target.closest && target.closest(this.interactiveSelector));
        this.cursorEl.classList.toggle('is-hover', isInteractive);
        this.ringEl.classList.toggle('is-hover', isInteractive);

        const dist = Math.hypot(this.targetX - this.lastSparkX, this.targetY - this.lastSparkY);
        if (dist >= CONFIG.FX.TRAIL_MIN_DIST) {
          this.lastSparkX = this.targetX;
          this.lastSparkY = this.targetY;
          this.spawnSpark(this.targetX, this.targetY);
        }

        this.startLoop();
      }, { passive: true });

      document.addEventListener('mouseleave', () => {
        this.visible = false;
        this.cursorEl.classList.remove('is-visible');
        this.ringEl.classList.remove('is-visible');
      });

      window.addEventListener('pointerdown', (e) => {
        if (e.pointerType !== 'mouse') return;
        this.cursorEl.classList.add('is-clicking');
        this.ringEl.classList.add('is-clicking');
        if (e.target && e.target.closest && e.target.closest(this.dragSelector)) {
          this.cursorEl.classList.add('is-dragging');
        }
        this.spawnTribalBurst(e.clientX, e.clientY);
      });

      window.addEventListener('pointerup', () => {
        this.cursorEl.classList.remove('is-clicking', 'is-dragging');
        this.ringEl.classList.remove('is-clicking');
      });
    }

    spawnSpark(x, y) {
      if (this.trailLayer.childElementCount >= CONFIG.FX.TRAIL_MAX_PARTICLES) return;
      const spark = document.createElement('div');
      spark.className = 'cyber-trail-spark';
      spark.style.setProperty('--tx', `${x.toFixed(1)}px`);
      spark.style.setProperty('--ty', `${y.toFixed(1)}px`);
      spark.innerHTML = `
        <svg viewBox="0 0 16 16" fill="none">
          <path d="M8 0 L9.4 6.6 L16 8 L9.4 9.4 L8 16 L6.6 9.4 L0 8 L6.6 6.6 Z" fill="#ffffff" stroke="#0d1016" stroke-width="1"/>
        </svg>
      `;
      this.trailLayer.appendChild(spark);
      setTimeout(() => spark.remove(), 540);
    }

    spawnTribalBurst(x, y) {
      const burst = document.createElement('div');
      burst.className = 'cyber-click-burst';
      burst.style.setProperty('--bx', `${x.toFixed(1)}px`);
      burst.style.setProperty('--by', `${y.toFixed(1)}px`);
      burst.innerHTML = `
        <svg viewBox="0 0 64 64" fill="none">
          <path d="M32 2 C34 22 42 30 62 32 C42 34 34 42 32 62 C30 42 22 34 2 32 C22 30 30 22 32 2 Z" stroke="#ff0d41" stroke-width="1.8" fill="none"/>
          <path d="M12 12 L24 24 M52 12 L40 24 M12 52 L24 40 M52 52 L40 40" stroke="#ffffff" stroke-width="1.4" stroke-linecap="round"/>
        </svg>
      `;
      this.trailLayer.appendChild(burst);
      setTimeout(() => burst.remove(), 460);
    }

    startLoop() {
      if (this.rafId) return;

      const tick = () => {
        this.curX += (this.targetX - this.curX) * CONFIG.FX.CURSOR_LERP;
        this.curY += (this.targetY - this.curY) * CONFIG.FX.CURSOR_LERP;
        this.ringX += (this.targetX - this.ringX) * CONFIG.FX.CURSOR_RING_LERP;
        this.ringY += (this.targetY - this.ringY) * CONFIG.FX.CURSOR_RING_LERP;

        this.cursorEl.style.transform = `translate3d(${this.curX.toFixed(2)}px, ${this.curY.toFixed(2)}px, 0)`;
        this.ringEl.style.transform = `translate3d(${this.ringX.toFixed(2)}px, ${this.ringY.toFixed(2)}px, 0)`;

        const settled =
          Math.abs(this.targetX - this.ringX) < 0.2 &&
          Math.abs(this.targetY - this.ringY) < 0.2;

        if (!settled) {
          this.rafId = requestAnimationFrame(tick);
        } else {
          this.rafId = null;
        }
      };

      this.rafId = requestAnimationFrame(tick);
    }
  }

  class TribalAnimator {
    constructor() {
      this.nodes = Array.from(document.querySelectorAll('[data-tribal-parallax]'));
      if (!this.nodes.length || !window.matchMedia('(hover: hover) and (pointer: fine)').matches) return;

      this.nx = 0;
      this.ny = 0;
      this.rafId = null;

      window.addEventListener('pointermove', (e) => {
        if (e.pointerType !== 'mouse') return;
        this.nx = (e.clientX / window.innerWidth) - 0.5;
        this.ny = (e.clientY / window.innerHeight) - 0.5;

        if (!this.rafId) {
          this.rafId = requestAnimationFrame(() => {
            this.nodes.forEach((node) => {
              const depth = parseFloat(node.dataset.tribalParallax) || CONFIG.FX.TRIBAL_PARALLAX_PX;
              node.style.transform = `translate3d(${(-this.nx * depth).toFixed(2)}px, ${(-this.ny * depth).toFixed(2)}px, 0)`;
            });
            this.rafId = null;
          });
        }
      }, { passive: true });
    }
  }

  // ========================================================
  // 10. INICIALIZACIÓN
  // ========================================================
  document.addEventListener('DOMContentLoaded', () => {
    const audio = new iPodAudioSystem();
    const state = new GalleryState(ALBUMS_DATA, audio);

    TextHoverFX.init();
    new CyberCursor();
    new TribalAnimator();

    const coverFlow = new DesktopCoverFlow(state, audio);
    new MobileClassicIpod(state, audio);
    setupLightbox();
    setupFutbolGallery();

    let navigateTo = null;
    const ropaRack = new RopaRack(ROPA_DATA, audio, () => {
      if (navigateTo) navigateTo('portadas');
    });
    navigateTo = setupNavigation(ropaRack, coverFlow);
  });

})();
