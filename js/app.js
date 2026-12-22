// -----------------------------------------------------------
// POIN 5: TOAST NOTIFICATION HALUS (NON-BLOKIR)
// -----------------------------------------------------------
function showToast(message, type = 'info', durationMs = 2800) {
    let container = document.getElementById('ui-toast-container');
    if (!container) {
        container = document.createElement('div');
        container.id = 'ui-toast-container';
        container.setAttribute('aria-live', 'polite');
        document.body.appendChild(container);
    }

    const toast = document.createElement('div');
    toast.className = `ui-toast ui-toast--${type}`;
    toast.textContent = message;
    container.appendChild(toast);

    requestAnimationFrame(() => toast.classList.add('is-visible'));

    setTimeout(() => {
        toast.classList.remove('is-visible');
        setTimeout(() => toast.remove(), 240);
    }, durationMs);
}

// -----------------------------------------------------------
// DUST MOTES, CONSTELLATION & BURST (IDE #3)
// -----------------------------------------------------------
const particleEffects = { burst() {} };

(() => {
    const canvas = document.getElementById('dust-canvas');
    if (!canvas) return;
    const ctx = canvas.getContext('2d');

    const pointer = { x: -9999, y: -9999, active: false };
    const isMobile = window.matchMedia('(max-width: 768px)').matches;
    const count = isMobile ? 35 : 75;

    let width = 0;
    let height = 0;
    let motes = [];
    let bursts = [];

    function resize() {
        const dpr = Math.min(window.devicePixelRatio || 1, 2);
        width = window.innerWidth;
        height = window.innerHeight;
        canvas.width = Math.floor(width * dpr);
        canvas.height = Math.floor(height * dpr);
        ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    }

    function createMote() {
        const anchorX = Math.random() * width;
        const anchorY = Math.random() * height;
        const coreRadius = 0.8 + Math.random() * 1.3;
        return {
            anchorX,
            anchorY,
            x: anchorX + (Math.random() - 0.5) * 20,
            y: anchorY + (Math.random() - 0.5) * 20,
            vx: 0,
            vy: 0,
            driftRadiusX: 10 + Math.random() * 18,
            driftRadiusY: 8 + Math.random() * 16,
            driftSpeedX: 0.004 + Math.random() * 0.006,
            driftSpeedY: 0.003 + Math.random() * 0.005,
            coreRadius,
            bloomRadius: coreRadius * (3.2 + Math.random() * 2.0),
            baseAlpha: 0.65 + Math.random() * 0.3,
            phaseX: Math.random() * Math.PI * 2,
            phaseY: Math.random() * Math.PI * 2,
            glowPhase: Math.random() * Math.PI * 2,
            glowSpeed: 0.006 + Math.random() * 0.01
        };
    }

    function spawnBurst(x, y, amount = 16) {
        const originX = typeof x === 'number' && x > 0 ? x : width / 2;
        const originY = typeof y === 'number' && y > 0 ? y : height / 2;
        const total = isMobile ? Math.max(8, Math.floor(amount * 0.65)) : amount;

        for (let i = 0; i < total; i++) {
            const angle = (Math.PI * 2 * i) / total + (Math.random() - 0.5) * 0.35;
            const speed = 1.4 + Math.random() * 3.8;
            bursts.push({
                x: originX,
                y: originY,
                vx: Math.cos(angle) * speed,
                vy: Math.sin(angle) * speed,
                radius: 1.2 + Math.random() * 2.1,
                alpha: 0.95,
                decay: 0.022 + Math.random() * 0.018
            });
        }
    }

    particleEffects.burst = spawnBurst;

    function init() {
        resize();
        motes = Array.from({ length: count }, createMote);
    }

    window.addEventListener('resize', resize);
    window.addEventListener('mousemove', (e) => {
        pointer.x = e.clientX;
        pointer.y = e.clientY;
        pointer.active = true;
    }, { passive: true });
    window.addEventListener('mouseleave', () => {
        pointer.active = false;
    });
    window.addEventListener('pointerdown', (e) => {
        if (e.button === 0 || e.pointerType !== 'mouse') {
            spawnBurst(e.clientX, e.clientY, 10);
        }
    }, { passive: true });

    const repelRadius = 85;
    const linkRadius = isMobile ? 95 : 135;

    function tick() {
        ctx.clearRect(0, 0, width, height);
        const isMidnight = document.body.classList.contains('theme-midnight');
        const lineRgb = isMidnight ? '176, 212, 255' : '255, 248, 236';

        if (pointer.active) {
            const nearby = [];
            for (const m of motes) {
                const dist = Math.hypot(m.x - pointer.x, m.y - pointer.y);
                if (dist < linkRadius) {
                    nearby.push({ m, dist });
                }
            }

            for (let i = 0; i < nearby.length; i++) {
                const a = nearby[i];
                const pointerAlpha = (1 - a.dist / linkRadius) * 0.28;
                ctx.beginPath();
                ctx.strokeStyle = `rgba(${lineRgb}, ${pointerAlpha.toFixed(3)})`;
                ctx.lineWidth = 0.8;
                ctx.moveTo(pointer.x, pointer.y);
                ctx.lineTo(a.m.x, a.m.y);
                ctx.stroke();

                for (let j = i + 1; j < nearby.length; j++) {
                    const b = nearby[j];
                    const pairDist = Math.hypot(a.m.x - b.m.x, a.m.y - b.m.y);
                    if (pairDist < linkRadius * 0.72) {
                        const pairAlpha = (1 - pairDist / (linkRadius * 0.72)) * 0.22;
                        ctx.beginPath();
                        ctx.strokeStyle = `rgba(${lineRgb}, ${pairAlpha.toFixed(3)})`;
                        ctx.lineWidth = 0.7;
                        ctx.moveTo(a.m.x, a.m.y);
                        ctx.lineTo(b.m.x, b.m.y);
                        ctx.stroke();
                    }
                }
            }
        }

        for (const m of motes) {
            m.phaseX += m.driftSpeedX;
            m.phaseY += m.driftSpeedY;
            m.glowPhase += m.glowSpeed;

            let targetX = m.anchorX + Math.sin(m.phaseX) * m.driftRadiusX;
            let targetY = m.anchorY + Math.cos(m.phaseY) * m.driftRadiusY;

            if (pointer.active) {
                const dx = m.x - pointer.x;
                const dy = m.y - pointer.y;
                const dist = Math.hypot(dx, dy);
                if (dist > 0.001 && dist < repelRadius) {
                    const force = (1 - dist / repelRadius) ** 1.5;
                    targetX += (dx / dist) * force * 26;
                    targetY += (dy / dist) * force * 26;
                }
            }

            const pullX = (targetX - m.x) * 0.018;
            const pullY = (targetY - m.y) * 0.018;

            m.vx = (m.vx + pullX) * 0.9;
            m.vy = (m.vy + pullY) * 0.9;

            m.x += m.vx;
            m.y += m.vy;

            const pulse = 0.55 + 0.45 * Math.sin(m.glowPhase);
            const alpha = Math.min(1, m.baseAlpha * pulse);
            const currentBloom = m.bloomRadius * (0.85 + 0.25 * pulse);

            const bloom = ctx.createRadialGradient(m.x, m.y, 0, m.x, m.y, currentBloom);
            bloom.addColorStop(0, `rgba(255, 255, 255, ${alpha * 0.65})`);
            bloom.addColorStop(0.35, `rgba(255, 252, 246, ${alpha * 0.22})`);
            bloom.addColorStop(1, 'rgba(255, 252, 246, 0)');

            ctx.beginPath();
            ctx.fillStyle = bloom;
            ctx.arc(m.x, m.y, currentBloom, 0, Math.PI * 2);
            ctx.fill();

            ctx.beginPath();
            ctx.fillStyle = `rgba(255, 255, 255, ${Math.min(1, alpha * 1.1)})`;
            ctx.arc(m.x, m.y, m.coreRadius, 0, Math.PI * 2);
            ctx.fill();
        }

        for (let i = bursts.length - 1; i >= 0; i--) {
            const p = bursts[i];
            p.x += p.vx;
            p.y += p.vy;
            p.vx *= 0.95;
            p.vy *= 0.95;
            p.alpha -= p.decay;

            if (p.alpha <= 0) {
                bursts.splice(i, 1);
                continue;
            }

            ctx.beginPath();
            ctx.fillStyle = `rgba(${lineRgb}, ${p.alpha.toFixed(3)})`;
            ctx.arc(p.x, p.y, p.radius, 0, Math.PI * 2);
            ctx.fill();
        }

        requestAnimationFrame(tick);
    }

    init();
    requestAnimationFrame(tick);
})();

// -----------------------------------------------------------
// IDE #1: 3D TILT / MAGNETIC HOVER & RIPPLE/GLOW PADA 8 FOLDER
// -----------------------------------------------------------
(() => {
    const supportsFinePointer = window.matchMedia('(hover: hover) and (pointer: fine)').matches;

    function attachFolderInteractions() {
        const items = document.querySelectorAll('.desktop-item');
        items.forEach((item) => {
            const panel = item.querySelector('.glass-panel');

            if (supportsFinePointer) {
                item.addEventListener('pointermove', (e) => {
                    const rect = item.getBoundingClientRect();
                    const relX = (e.clientX - rect.left) / rect.width;
                    const relY = (e.clientY - rect.top) / rect.height;

                    const tiltY = (relX - 0.5) * 24;
                    const tiltX = (0.5 - relY) * 24;
                    const magX = (relX - 0.5) * 8;
                    const magY = (relY - 0.5) * 8;

                    item.classList.add('is-tilting');
                    item.style.setProperty('--tilt-x', `${tiltX.toFixed(2)}deg`);
                    item.style.setProperty('--tilt-y', `${tiltY.toFixed(2)}deg`);
                    item.style.setProperty('--mag-x', `${magX.toFixed(2)}px`);
                    item.style.setProperty('--mag-y', `${magY.toFixed(2)}px`);
                    item.style.setProperty('--scale', '1.06');

                    if (panel) {
                        const panelRect = panel.getBoundingClientRect();
                        const gx = e.clientX - panelRect.left;
                        const gy = e.clientY - panelRect.top;
                        panel.style.setProperty('--glow-x', `${gx.toFixed(1)}px`);
                        panel.style.setProperty('--glow-y', `${gy.toFixed(1)}px`);
                    }
                });

                item.addEventListener('pointerleave', () => {
                    item.classList.remove('is-tilting', 'is-pressed');
                    item.style.setProperty('--tilt-x', '0deg');
                    item.style.setProperty('--tilt-y', '0deg');
                    item.style.setProperty('--mag-x', '0px');
                    item.style.setProperty('--mag-y', '0px');
                    item.style.setProperty('--scale', '1');
                });
            }

            item.addEventListener('pointerdown', (e) => {
                item.classList.add('is-pressed');
                playUiSound('open');
                if (!panel) return;

                const panelRect = panel.getBoundingClientRect();
                const hasClientCoords = typeof e.clientX === 'number' && e.clientX > 0;
                const x = hasClientCoords ? e.clientX - panelRect.left : panelRect.width / 2;
                const y = hasClientCoords ? e.clientY - panelRect.top : panelRect.height / 2;
                const size = Math.max(panelRect.width, panelRect.height);

                const ripple = document.createElement('span');
                ripple.className = 'folder-ripple';
                ripple.style.width = `${size}px`;
                ripple.style.height = `${size}px`;
                ripple.style.left = `${x}px`;
                ripple.style.top = `${y}px`;
                panel.appendChild(ripple);

                ripple.addEventListener('animationend', () => ripple.remove(), { once: true });
            });

            const releasePress = () => item.classList.remove('is-pressed');
            item.addEventListener('pointerup', releasePress);
            item.addEventListener('pointercancel', releasePress);
        });
    }

    if (document.readyState === 'loading') {
        window.addEventListener('DOMContentLoaded', attachFolderInteractions, { once: true });
    } else {
        attachFolderInteractions();
    }
})();

// -----------------------------------------------------------
// IDE #2: SUBTLE UI SOUND (WEB AUDIO API) & SFX TOGGLE
// -----------------------------------------------------------
let sfxEnabled = true;
let uiAudioCtx = null;

function ensureUiAudioCtx() {
    if (!sfxEnabled) return null;
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtx) return null;
    if (!uiAudioCtx) uiAudioCtx = new AudioCtx();
    if (uiAudioCtx.state === 'suspended') {
        uiAudioCtx.resume().catch(() => {});
    }
    return uiAudioCtx;
}

function playUiSound(type = 'click') {
    const ctx = ensureUiAudioCtx();
    if (!ctx) return;

    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();

    if (type === 'open') {
        osc.type = 'sine';
        osc.frequency.setValueAtTime(520, now);
        osc.frequency.exponentialRampToValueAtTime(760, now + 0.075);
        gain.gain.setValueAtTime(0.001, now);
        gain.gain.linearRampToValueAtTime(0.035, now + 0.012);
        gain.gain.exponentialRampToValueAtTime(0.0008, now + 0.09);
    } else if (type === 'close') {
        osc.type = 'sine';
        osc.frequency.setValueAtTime(640, now);
        osc.frequency.exponentialRampToValueAtTime(420, now + 0.07);
        gain.gain.setValueAtTime(0.001, now);
        gain.gain.linearRampToValueAtTime(0.03, now + 0.01);
        gain.gain.exponentialRampToValueAtTime(0.0008, now + 0.08);
    } else if (type === 'theme') {
        osc.type = 'triangle';
        osc.frequency.setValueAtTime(390, now);
        osc.frequency.exponentialRampToValueAtTime(585, now + 0.14);
        gain.gain.setValueAtTime(0.001, now);
        gain.gain.linearRampToValueAtTime(0.032, now + 0.02);
        gain.gain.exponentialRampToValueAtTime(0.0008, now + 0.16);
    } else {
        osc.type = 'sine';
        osc.frequency.setValueAtTime(680, now);
        osc.frequency.exponentialRampToValueAtTime(560, now + 0.04);
        gain.gain.setValueAtTime(0.001, now);
        gain.gain.linearRampToValueAtTime(0.022, now + 0.008);
        gain.gain.exponentialRampToValueAtTime(0.0008, now + 0.045);
    }

    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.18);
}

function toggleSfx() {
    sfxEnabled = !sfxEnabled;
    const btn = document.getElementById('sfx-toggle-btn');
    if (btn) {
        btn.innerHTML = sfxEnabled ? '<span>🔊</span><span>SFX On</span>' : '<span>🔇</span><span>SFX Off</span>';
        btn.setAttribute('aria-pressed', String(sfxEnabled));
    }
    if (sfxEnabled) playUiSound('click');
    showToast(sfxEnabled ? 'Suara UI diaktifkan' : 'Suara UI dimatikan', 'info', 1800);
}

function injectSfxToggleButton() {
    const bgBtn = document.getElementById('bg-toggle-btn');
    if (!bgBtn || document.getElementById('sfx-toggle-btn')) return;

    const btn = document.createElement('button');
    btn.id = 'sfx-toggle-btn';
    btn.type = 'button';
    btn.setAttribute('aria-pressed', 'true');
    btn.title = 'Toggle suara UI halus';
    btn.className = 'glass-panel px-3 py-2 rounded-2xl shadow-lg text-xs font-semibold text-gray-900 flex items-center space-x-1.5 hover:bg-white/40 transition cursor-pointer';
    btn.innerHTML = '<span>🔊</span><span>SFX On</span>';
    btn.onclick = toggleSfx;

    bgBtn.parentElement.insertBefore(btn, bgBtn);
}

// -----------------------------------------------------------
// KONTROL SUPABASE
// -----------------------------------------------------------
const SUPABASE_URL = 'https://mfjnittwxbelgkfupwrf.supabase.co';
const SUPABASE_ANON_KEY = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6Im1mam5pdHR3eGJlbGdrZnVwd3JmIiwicm9sZSI6ImFub24iLCJpYXQiOjE3ODYzOTE4NjIsImV4cCI6MjEwMTk2Nzg2Mn0.qUVLnq3BPky0KOsv8QdRVNQI0e6vlm04O_ToVzo7_rI';
const _supabase = supabase.createClient(SUPABASE_URL, SUPABASE_ANON_KEY);

let stickyNotesData = [];

async function fetchStickyNotes() {
    const { data, error } = await _supabase
        .from('sticky_notes')
        .select('*')
        .order('created_at', { ascending: false });

    if (error) {
        console.error('Gagal memuat pesan:', error);
        showToast('Gagal memuat Sticky Note Wall', 'error');
    } else {
        stickyNotesData = data || [];
        renderWall();
    }
}

// -----------------------------------------------------------
// KONTROL WAKTU
// -----------------------------------------------------------
setInterval(() => {
    const now = new Date();
    document.getElementById('live-time').innerText = now.toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit', second: '2-digit' });
    document.getElementById('live-date').innerText = now.toLocaleDateString('id-ID', {
        weekday: 'long',
        day: 'numeric',
        month: 'long',
        year: 'numeric'
    });
}, 1000);

// -----------------------------------------------------------
// KONTROL LOGO SOSMED (DAWN / MIDNIGHT)
// -----------------------------------------------------------
function syncSosmedIcons(isMidnight) {
    const folder = isMidnight ? 'midnight' : 'dawn';
    const fallbackFolder = isMidnight ? 'dawn' : 'midnight';
    const icons = document.querySelectorAll('#sosmed-dock img[data-sosmed]');

    icons.forEach((img) => {
        const fileName = img.getAttribute('data-sosmed');
        const primarySrc = `icon/sosmed/${folder}/${fileName}`;
        const fallbackSrc = `icon/sosmed/${fallbackFolder}/${fileName}`;

        img.style.opacity = '0.35';
        img.onerror = () => {
            img.onerror = null;
            img.src = fallbackSrc;
            img.style.opacity = '1';
        };
        img.onload = () => {
            img.style.opacity = '1';
        };
        img.src = primarySrc;
    });
}

// -----------------------------------------------------------
// KONTROL PERGANTIAN BACKGROUND (Circular Reveal dari Tombol)
// -----------------------------------------------------------
let isMidnightBg = false;
let activeVideoSlot = 'a';
let isBgSwitching = false;

function toggleBackground() {
    if (isBgSwitching) return;
    playUiSound('theme');

    const videoA = document.getElementById('bg-video-a');
    const videoB = document.getElementById('bg-video-b');
    const toggleBtn = document.getElementById('bg-toggle-btn');
    const icon = document.getElementById('bg-toggle-icon');
    const label = document.getElementById('bg-toggle-label');
    if (!videoA || !videoB) return;

    isBgSwitching = true;
    isMidnightBg = !isMidnightBg;

    const currentVideo = activeVideoSlot === 'a' ? videoA : videoB;
    const nextVideo = activeVideoSlot === 'a' ? videoB : videoA;
    const targetSrc = isMidnightBg ? 'background2.mp4' : 'background.mp4';

    const srcEl = nextVideo.querySelector('source');
    if (srcEl && srcEl.getAttribute('src') !== targetSrc) {
        srcEl.setAttribute('src', targetSrc);
        nextVideo.load();
    }

    const rect = toggleBtn
        ? toggleBtn.getBoundingClientRect()
        : { left: window.innerWidth - 80, top: 80, width: 80, height: 36 };
    const originX = rect.left + rect.width / 2;
    const originY = rect.top + rect.height / 2;

    const maxRadius = Math.hypot(
        Math.max(originX, window.innerWidth - originX),
        Math.max(originY, window.innerHeight - originY)
    );

    particleEffects.burst(originX, originY, 22);

    const runRadialReveal = () => {
        if (
            currentVideo.duration &&
            nextVideo.duration &&
            Math.abs(currentVideo.duration - nextVideo.duration) < 0.5
        ) {
            try {
                nextVideo.currentTime = currentVideo.currentTime % nextVideo.duration;
            } catch (_) {}
        }

        nextVideo.play().catch(() => {});

        nextVideo.classList.remove('is-revealing', 'is-under');
        nextVideo.style.transition = 'none';
        nextVideo.style.clipPath = `circle(0px at ${originX}px ${originY}px)`;
        nextVideo.style.webkitClipPath = `circle(0px at ${originX}px ${originY}px)`;
        nextVideo.style.zIndex = '-9';
        currentVideo.style.zIndex = '-10';

        void nextVideo.offsetWidth;

        document.body.classList.toggle('theme-midnight', isMidnightBg);
        syncSosmedIcons(isMidnightBg);
        nextVideo.classList.add('is-revealing');
        nextVideo.style.transition = 'clip-path 0.95s cubic-bezier(0.22, 1, 0.36, 1), -webkit-clip-path 0.95s cubic-bezier(0.22, 1, 0.36, 1)';
        nextVideo.style.clipPath = `circle(${Math.ceil(maxRadius)}px at ${originX}px ${originY}px)`;
        nextVideo.style.webkitClipPath = `circle(${Math.ceil(maxRadius)}px at ${originX}px ${originY}px)`;

        if (icon && label) {
            icon.innerText = isMidnightBg ? '🌅' : '🌙';
            label.innerText = isMidnightBg ? 'Default' : 'Midnight';
        }

        setTimeout(() => {
            currentVideo.pause();
            currentVideo.classList.add('is-under');
            currentVideo.classList.remove('is-revealing');
            currentVideo.style.zIndex = '-11';
            currentVideo.style.clipPath = '';
            currentVideo.style.webkitClipPath = '';

            nextVideo.classList.remove('is-revealing');
            nextVideo.style.zIndex = '-10';
            nextVideo.style.clipPath = 'none';
            nextVideo.style.webkitClipPath = 'none';
            nextVideo.style.transition = '';

            activeVideoSlot = activeVideoSlot === 'a' ? 'b' : 'a';
            isBgSwitching = false;
        }, 980);
    };

    if (nextVideo.readyState >= 2) {
        runRadialReveal();
    } else {
        nextVideo.addEventListener('canplay', runRadialReveal, { once: true });
        nextVideo.load();
    }
}

// -----------------------------------------------------------
// KONTROL PLAYLIST & PEMUTAR MUSIK
// -----------------------------------------------------------
const playlist = [
    { title: "The Beginning - RandomBeats, Rifti Beats", file: "music/the beginning.mp3" },
    { title: "On Our Way - RandomBeats, Rifti Beats", file: "music/on our way.mp3" },
    { title: "Aerith's Theme Lofi - Rifti Beats", file: "music/aeriths theme lofi.mp3" }
];

let currentSongIndex = 0;
let activeAudio = document.getElementById('bg-audio');
let standbyAudio = document.getElementById('bg-audio-next');
const playIcon = document.getElementById('play-icon');
const pauseIcon = document.getElementById('pause-icon');
const volSlider = document.getElementById('volume-slider');
const seekSlider = document.getElementById('seek-slider');
const songTimer = document.getElementById('song-timer');
const currentSongTitle = document.getElementById('current-song-title');

let isPlaying = false;
let isSeeking = false;
let crossfadeRafId = null;
let singleFadeRafId = null;

function cancelAudioFades() {
    if (crossfadeRafId !== null) {
        cancelAnimationFrame(crossfadeRafId);
        crossfadeRafId = null;
    }
    if (singleFadeRafId !== null) {
        cancelAnimationFrame(singleFadeRafId);
        singleFadeRafId = null;
    }
}

function fadeSingleAudio(el, targetVol, durationMs = 600, onComplete = null) {
    cancelAudioFades();
    const startVol = el.volume;
    const startTime = performance.now();
    const clampedTarget = Math.max(0, Math.min(1, targetVol));

    function step(now) {
        const progress = Math.min(1, (now - startTime) / durationMs);
        el.volume = startVol + (clampedTarget - startVol) * progress;
        if (progress < 1) {
            singleFadeRafId = requestAnimationFrame(step);
        } else {
            singleFadeRafId = null;
            if (onComplete) onComplete();
        }
    }
    singleFadeRafId = requestAnimationFrame(step);
}

function initPlaylistUI() {
    const container = document.getElementById('playlist-container');
    container.innerHTML = '';
    playlist.forEach((song, idx) => {
        const item = document.createElement('div');
        const isActive = idx === currentSongIndex;
        item.className = `flex items-center space-x-2 cursor-pointer transition ${isActive ? 'opacity-100 font-semibold' : 'opacity-60 hover:opacity-100'}`;
        item.innerHTML = `
            <span class="w-3 text-right">${idx + 1}</span>
            <span class="truncate flex-1">${song.title}</span>
        `;
        item.onclick = () => {
            if (idx === currentSongIndex && isPlaying) return;
            playUiSound('click');
            currentSongIndex = idx;
            switchSongWithCrossfade(currentSongIndex, true);
        };
        container.appendChild(item);
    });
}

function bindAudioEvents(el) {
    el.ontimeupdate = () => {
        if (el !== activeAudio) return;
        if (!isSeeking && el.duration) {
            const progressPercent = (el.currentTime / el.duration) * 100;
            seekSlider.value = progressPercent;

            const minutes = Math.floor(el.currentTime / 60);
            const seconds = Math.floor(el.currentTime % 60);
            songTimer.innerText = `${minutes.toString().padStart(2, '0')}:${seconds.toString().padStart(2, '0')}`;
        }
    };
    el.onended = () => {
        if (el !== activeAudio) return;
        nextSong();
    };
}

function loadSong(index) {
    const song = playlist[index];
    activeAudio.src = song.file;
    bindAudioEvents(activeAudio);
    currentSongTitle.innerText = song.title;
    seekSlider.value = 0;
    songTimer.innerText = '00:00';
    initPlaylistUI();
}

function switchSongWithCrossfade(index, shouldPlay = true) {
    const targetVol = parseFloat(volSlider.value) || 0.30;
    const song = playlist[index];
    currentSongTitle.innerText = song.title;
    initPlaylistUI();

    if (!shouldPlay || activeAudio.paused || !isPlaying) {
        cancelAudioFades();
        activeAudio.pause();
        loadSong(index);
        if (shouldPlay) {
            activeAudio.volume = 0;
            activeAudio.play().then(() => {
                playIcon.classList.add('hidden');
                pauseIcon.classList.remove('hidden');
                isPlaying = true;
                fadeSingleAudio(activeAudio, targetVol, 900);
            }).catch(() => {});
        }
        return;
    }

    cancelAudioFades();
    const outgoing = activeAudio;
    const incoming = standbyAudio;

    incoming.src = song.file;
    incoming.currentTime = 0;
    incoming.volume = 0;
    bindAudioEvents(incoming);

    incoming.play().then(() => {
        const startOutVol = outgoing.volume;
        const durationMs = 1300;
        const startTime = performance.now();

        function crossStep(now) {
            const t = Math.min(1, (now - startTime) / durationMs);
            outgoing.volume = Math.max(0, startOutVol * (1 - t));
            incoming.volume = Math.min(targetVol, targetVol * t);

            if (t < 1) {
                crossfadeRafId = requestAnimationFrame(crossStep);
            } else {
                crossfadeRafId = null;
                outgoing.pause();
                outgoing.currentTime = 0;

                const prevActive = activeAudio;
                activeAudio = incoming;
                standbyAudio = prevActive;
                isPlaying = true;
                playIcon.classList.add('hidden');
                pauseIcon.classList.remove('hidden');
            }
        }
        crossfadeRafId = requestAnimationFrame(crossStep);
    }).catch(() => {
        loadSong(index);
        activeAudio.volume = targetVol;
        activeAudio.play().catch(() => {});
    });
}

function togglePlay() {
    playUiSound('click');
    const targetVol = parseFloat(volSlider.value) || 0.30;
    if (isPlaying) {
        fadeSingleAudio(activeAudio, 0, 400, () => {
            activeAudio.pause();
            playIcon.classList.remove('hidden');
            pauseIcon.classList.add('hidden');
            isPlaying = false;
        });
    } else {
        activeAudio.volume = 0;
        activeAudio.play().then(() => {
            playIcon.classList.add('hidden');
            pauseIcon.classList.remove('hidden');
            isPlaying = true;
            fadeSingleAudio(activeAudio, targetVol, 800);
        }).catch(() => {});
    }
}

function nextSong() {
    playUiSound('click');
    currentSongIndex = (currentSongIndex + 1) % playlist.length;
    switchSongWithCrossfade(currentSongIndex, isPlaying);
}

function prevSong() {
    playUiSound('click');
    currentSongIndex = (currentSongIndex - 1 + playlist.length) % playlist.length;
    switchSongWithCrossfade(currentSongIndex, isPlaying);
}

seekSlider.addEventListener('mousedown', () => { isSeeking = true; });
seekSlider.addEventListener('input', () => { isSeeking = true; });
seekSlider.addEventListener('mouseup', () => {
    isSeeking = false;
    if (activeAudio.duration) {
        activeAudio.currentTime = (seekSlider.value / 100) * activeAudio.duration;
    }
});
seekSlider.addEventListener('touchstart', () => { isSeeking = true; });
seekSlider.addEventListener('touchend', () => {
    isSeeking = false;
    if (activeAudio.duration) {
        activeAudio.currentTime = (seekSlider.value / 100) * activeAudio.duration;
    }
});

volSlider.addEventListener('input', (e) => {
    cancelAudioFades();
    activeAudio.volume = parseFloat(e.target.value);
});

loadSong(0);

window.addEventListener('DOMContentLoaded', () => {
    injectSfxToggleButton();
    syncSosmedIcons(isMidnightBg);

    const initialVol = parseFloat(volSlider.value) || 0.30;
    activeAudio.volume = 0;

    const startInitialPlayback = () => {
        if (!isPlaying) {
            activeAudio.play().then(() => {
                playIcon.classList.add('hidden');
                pauseIcon.classList.remove('hidden');
                isPlaying = true;
                fadeSingleAudio(activeAudio, initialVol, 1400);
            }).catch(() => {});
        }
    };

    startInitialPlayback();

    const triggerAutoplay = () => {
        startInitialPlayback();
        window.removeEventListener('click', triggerAutoplay);
        window.removeEventListener('keydown', triggerAutoplay);
        window.removeEventListener('touchstart', triggerAutoplay);
    };
    window.addEventListener('click', triggerAutoplay);
    window.addEventListener('keydown', triggerAutoplay);
    window.addEventListener('touchstart', triggerAutoplay);

    fetchStickyNotes();
    fetchSuggestions();
});

// -----------------------------------------------------------
// FUNGSI NOTEBOOK & JENDELA UMUM
// -----------------------------------------------------------
const notebookFiles = {
    'note (1).txt': {
        title: 'Introduce',
        date: '06 Aug 2026',
        content: '<h2>Perkenalan</h2><p>Wahai rakyat sipil sekalian wkwkwk, saya Setyawan disini sedang belajar caranya membuat website, terimaksihXD.</p>'
    }
};

function openNotebookApp() {
    document.getElementById('notebook-modal').classList.remove('hidden');
    renderNotebookSidebar();
    loadNoteContent('note (1).txt');
}

function closeNotebookApp() {
    playUiSound('close');
    document.getElementById('notebook-modal').classList.add('hidden');
}

function renderNotebookSidebar() {
    const sidebar = document.getElementById('notes-sidebar-list');
    sidebar.innerHTML = '';
    Object.keys(notebookFiles).forEach((filename, idx) => {
        const note = notebookFiles[filename];
        const item = document.createElement('div');
        item.className = `note-sidebar-item p-2.5 cursor-pointer transition ${idx === 0 ? 'active' : ''}`;
        item.innerHTML = `
            <div class="text-xs font-semibold text-gray-900 truncate">${note.title}</div>
            <div class="flex justify-between items-center mt-1">
                <span class="text-[10px] text-gray-500">${note.date}</span>
                <span class="text-[9px] text-gray-400">${filename}</span>
            </div>
        `;
        item.onclick = () => {
            playUiSound('click');
            document.querySelectorAll('.note-sidebar-item').forEach(el => el.classList.remove('active'));
            item.classList.add('active');
            loadNoteContent(filename);
        };
        sidebar.appendChild(item);
    });
}

function loadNoteContent(filename) {
    const note = notebookFiles[filename];
    document.getElementById('note-file-indicator').innerText = `Notebook/${filename}`;
    document.getElementById('note-content-area').innerHTML = note.content;
}

function openWindow(title, icon, content) {
    document.getElementById('modal-title').innerText = `${icon}  ${title}`;
    document.getElementById('modal-body').innerHTML = `<p>${content}</p>`;
    document.getElementById('app-modal').classList.remove('hidden');
}

function closeWindow() {
    playUiSound('close');
    document.getElementById('app-modal').classList.add('hidden');
}

// -----------------------------------------------------------
// KONTROL COMMUNITY SUGGESTIONS
// -----------------------------------------------------------
let suggestionsData = [];
let currentTab = 'suggestions';

async function fetchSuggestions() {
    const { data, error } = await _supabase
        .from('suggestions')
        .select('*')
        .order('created_at', { ascending: false });

    if (error) {
        console.error('Gagal memuat suggestions:', error);
        showToast('Gagal memuat suggestions', 'error');
    } else {
        suggestionsData = data || [];
        renderSuggestions();
    }
}

async function addSuggestion() {
    const input = document.getElementById('suggestion-input');
    const val = input.value.trim();
    if (val !== "") {
        playUiSound('click');
        const { error } = await _supabase
            .from('suggestions')
            .insert([{ suggestion_text: val, status: 'active' }]);

        if (error) {
            showToast('Gagal menambahkan suggestion!', 'error');
            console.error(error);
        } else {
            input.value = "";
            particleEffects.burst(window.innerWidth / 2, window.innerHeight / 2, 18);
            showToast('Suggestion terkirim ✨', 'success');
            await fetchSuggestions();
        }
    }
}

function switchTab(tab) {
    playUiSound('click');
    currentTab = tab;
    const tabS = document.getElementById('tab-suggestions');
    const tabA = document.getElementById('tab-archive');

    if (tab === 'suggestions') {
        tabS.className = "font-semibold text-slate-900 border-b-2 border-slate-900 pb-0.5 cursor-pointer";
        tabA.className = "text-gray-500 hover:text-slate-800 pb-0.5 cursor-pointer";
    } else {
        tabA.className = "font-semibold text-slate-900 border-b-2 border-slate-900 pb-0.5 cursor-pointer";
        tabS.className = "text-gray-500 hover:text-slate-800 pb-0.5 cursor-pointer";
    }
    renderSuggestions();
}

function renderSuggestions() {
    const container = document.getElementById('suggestion-list-container');
    const activeList = suggestionsData.filter(item => currentTab === 'suggestions' ? item.status === 'active' : item.status === 'archive');

    document.getElementById('count-suggestions').innerText = suggestionsData.filter(i => i.status === 'active').length;
    document.getElementById('count-archive').innerText = suggestionsData.filter(i => i.status === 'archive').length;

    container.innerHTML = "";

    if (activeList.length === 0) {
        container.innerHTML = '<div class="text-center text-gray-500 text-xs py-4">Belum ada item di sini.</div>';
        return;
    }

    activeList.forEach((item) => {
        const div = document.createElement('div');
        div.className = "bg-white/65 backdrop-blur-sm border border-white/45 px-3 py-2 rounded-xl text-xs text-slate-700 shadow-sm flex justify-between items-center group";
        div.innerHTML = `
            <span>${item.suggestion_text}</span>
            <button onclick="toggleArchive(${item.id}, '${item.status}')" class="text-[10px] text-gray-400 hover:text-red-600 opacity-0 group-hover:opacity-100 transition cursor-pointer" title="Pindah tab">✕</button>
        `;
        container.appendChild(div);
    });
}

async function toggleArchive(id, currentStatus) {
    playUiSound('click');
    const newStatus = currentStatus === 'active' ? 'archive' : 'active';
    const { error } = await _supabase
        .from('suggestions')
        .update({ status: newStatus })
        .eq('id', id);

    if (error) {
        console.error('Gagal memperbarui status:', error);
        showToast('Gagal memperbarui status suggestion', 'error');
    } else {
        showToast(newStatus === 'archive' ? 'Dipindah ke archive' : 'Dikembalikan ke suggestions', 'info', 1900);
        await fetchSuggestions();
    }
}

// -----------------------------------------------------------
// STICKY NOTE CANVAS
// -----------------------------------------------------------
let canvas, ctx;
let isDrawing = false;
let currentTool = 'pen';
let currentColor = '#FF0000';
let undoStack = [];
let redoStack = [];
let currentWallFilter = 'all';

const REACTION_STORAGE_KEY = 'sticky_wall_reactions_v1';
let wallReactions = {};
try {
    wallReactions = JSON.parse(localStorage.getItem(REACTION_STORAGE_KEY) || '{}') || {};
} catch (_) {
    wallReactions = {};
}

function saveWallReactions() {
    try {
        localStorage.setItem(REACTION_STORAGE_KEY, JSON.stringify(wallReactions));
    } catch (_) {}
}

function toggleWallReaction(noteKey, type, event) {
    if (event) event.stopPropagation();
    playUiSound('click');
    const current = wallReactions[noteKey] || { heart: 0, spark: 0 };
    current[type] = (current[type] || 0) + 1;
    wallReactions[noteKey] = current;
    saveWallReactions();
    renderWall();
}

function setWallFilter(filter) {
    playUiSound('click');
    currentWallFilter = filter;
    document.querySelectorAll('.wall-filter-chip').forEach((chip) => {
        chip.classList.toggle('is-active', chip.dataset.filter === filter);
    });
    renderWall();
}

function ensureWallToolbar() {
    const grid = document.getElementById('wall-grid');
    if (!grid || !grid.parentElement) return;
    if (document.getElementById('wall-filter-bar')) return;

    const bar = document.createElement('div');
    bar.id = 'wall-filter-bar';
    bar.className = 'flex flex-wrap items-center gap-1.5 mb-3';
    bar.innerHTML = `
        <button type="button" class="wall-filter-chip is-active" data-filter="all" onclick="setWallFilter('all')">All</button>
        <button type="button" class="wall-filter-chip" data-filter="sketch" onclick="setWallFilter('sketch')">With Sketch</button>
        <button type="button" class="wall-filter-chip" data-filter="text" onclick="setWallFilter('text')">Text Only</button>
    `;
    grid.parentElement.insertBefore(bar, grid);
}

function saveCanvasState() {
    if (!canvas) return;
    undoStack.push(ctx.getImageData(0, 0, canvas.width, canvas.height));
    if (undoStack.length > 30) undoStack.shift();
    redoStack = [];
}

function undoCanvas() {
    if (undoStack.length > 0) {
        playUiSound('click');
        redoStack.push(ctx.getImageData(0, 0, canvas.width, canvas.height));
        const prevState = undoStack.pop();
        ctx.putImageData(prevState, 0, 0);
        checkCanvasPlaceholder();
    }
}

function redoCanvas() {
    if (redoStack.length > 0) {
        playUiSound('click');
        undoStack.push(ctx.getImageData(0, 0, canvas.width, canvas.height));
        const nextState = redoStack.pop();
        ctx.putImageData(nextState, 0, 0);
        checkCanvasPlaceholder();
    }
}

function checkCanvasPlaceholder() {
    const placeholder = document.getElementById('canvas-placeholder');
    if (!placeholder || !canvas) return;
    const imgData = ctx.getImageData(0, 0, canvas.width, canvas.height);
    const data = imgData.data;
    let hasDrawing = false;
    for (let i = 3; i < data.length; i += 4) {
        if (data[i] > 0) {
            hasDrawing = true;
            break;
        }
    }
    placeholder.style.display = hasDrawing ? 'none' : 'block';
}

function openStickyWindow() {
    document.getElementById('sticky-modal').classList.remove('hidden');
    ensureWallToolbar();
    initCanvas();
    fetchStickyNotes();
}

function closeStickyWindow() {
    playUiSound('close');
    document.getElementById('sticky-modal').classList.add('hidden');
}

function initCanvas() {
    canvas = document.getElementById('sticky-canvas');
    ctx = canvas.getContext('2d', { willReadFrequently: true });
    const rect = canvas.parentElement.getBoundingClientRect();
    canvas.width = rect.width;
    canvas.height = rect.height;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';

    undoStack = [];
    redoStack = [];
    saveCanvasState();

    canvas.onmousedown = handleCanvasDown;
    canvas.onmousemove = draw;
    canvas.onmouseup = stopDraw;
    canvas.onmouseleave = stopDraw;

    canvas.ontouchstart = (e) => {
        e.preventDefault();
        const touch = e.touches[0];
        const mouseEvent = new MouseEvent('mousedown', {
            clientX: touch.clientX,
            clientY: touch.clientY
        });
        canvas.dispatchEvent(mouseEvent);
    };

    canvas.ontouchmove = (e) => {
        e.preventDefault();
        const touch = e.touches[0];
        const mouseEvent = new MouseEvent('mousemove', {
            clientX: touch.clientX,
            clientY: touch.clientY
        });
        canvas.dispatchEvent(mouseEvent);
    };

    canvas.ontouchend = (e) => {
        e.preventDefault();
        const mouseEvent = new MouseEvent('mouseup', {});
        canvas.dispatchEvent(mouseEvent);
    };
}

function handleCanvasDown(e) {
    saveCanvasState();
    if (currentTool === 'fill') {
        floodFill(e);
    } else {
        startDraw(e);
    }
}

function startDraw(e) {
    isDrawing = true;
    document.getElementById('canvas-placeholder').style.display = 'none';
    ctx.beginPath();
    const rect = canvas.getBoundingClientRect();
    ctx.moveTo(e.clientX - rect.left, e.clientY - rect.top);
}

function draw(e) {
    if (!isDrawing || currentTool === 'fill') return;
    const rect = canvas.getBoundingClientRect();
    const x = e.clientX - rect.left;
    const y = e.clientY - rect.top;
    const size = document.getElementById('brush-size').value;

    if (currentTool === 'pen') {
        ctx.globalCompositeOperation = 'source-over';
        ctx.strokeStyle = currentColor;
        ctx.lineWidth = size;
    } else if (currentTool === 'eraser') {
        ctx.globalCompositeOperation = 'destination-out';
        ctx.lineWidth = size * 3;
    }
    ctx.lineTo(x, y);
    ctx.stroke();
}

function stopDraw() { isDrawing = false; }
function setTool(tool) {
    playUiSound('click');
    currentTool = tool;
}
function setColor(color) {
    playUiSound('click');
    currentColor = color;
    if (currentTool === 'fill') currentTool = 'pen';
}

function floodFill(e) {
    document.getElementById('canvas-placeholder').style.display = 'none';
    const rect = canvas.getBoundingClientRect();
    const startX = Math.floor(e.clientX - rect.left);
    const startY = Math.floor(e.clientY - rect.top);

    const imgData = ctx.getImageData(0, 0, canvas.width, canvas.height);
    const data = imgData.data;
    const width = canvas.width;
    const height = canvas.height;

    if (startX < 0 || startX >= width || startY < 0 || startY >= height) return;

    const startIndex = (startY * width + startX) * 4;
    const startR = data[startIndex];
    const startG = data[startIndex + 1];
    const startB = data[startIndex + 2];
    const startA = data[startIndex + 3];

    const tempDiv = document.createElement('div');
    tempDiv.style.color = currentColor;
    document.body.appendChild(tempDiv);
    const rgbComputed = window.getComputedStyle(tempDiv).color;
    document.body.removeChild(tempDiv);
    const rgbMatch = rgbComputed.match(/\d+/g);
    if (!rgbMatch) return;
    const fillR = parseInt(rgbMatch[0]);
    const fillG = parseInt(rgbMatch[1]);
    const fillB = parseInt(rgbMatch[2]);
    const fillA = 255;

    if (startR === fillR && startG === fillG && startB === fillB && startA === fillA) return;

    function matchStartColor(idx) {
        return (
            data[idx] === startR &&
            data[idx + 1] === startG &&
            data[idx + 2] === startB &&
            data[idx + 3] === startA
        );
    }

    function colorPixel(idx) {
        data[idx] = fillR;
        data[idx + 1] = fillG;
        data[idx + 2] = fillB;
        data[idx + 3] = fillA;
    }

    const queue = [[startX, startY]];
    const visited = new Uint8Array(width * height);

    while (queue.length > 0) {
        const [x, y] = queue.pop();
        const pixelIdx = (y * width + x);
        if (visited[pixelIdx]) continue;

        let cx = x;
        let idx = (y * width + cx) * 4;

        while (cx >= 0 && matchStartColor(idx)) {
            cx--;
            idx -= 4;
        }
        cx++;
        idx += 4;

        let spanAbove = false;
        let spanBelow = false;

        while (cx < width && matchStartColor(idx)) {
            colorPixel(idx);
            visited[y * width + cx] = 1;

            if (y > 0) {
                const upIdx = ((y - 1) * width + cx) * 4;
                if (!visited[(y - 1) * width + cx] && matchStartColor(upIdx)) {
                    if (!spanAbove) {
                        queue.push([cx, y - 1]);
                        spanAbove = true;
                    }
                } else {
                    spanAbove = false;
                }
            }

            if (y < height - 1) {
                const downIdx = ((y + 1) * width + cx) * 4;
                if (!visited[(y + 1) * width + cx] && matchStartColor(downIdx)) {
                    if (!spanBelow) {
                        queue.push([cx, y + 1]);
                        spanBelow = true;
                    }
                } else {
                    spanBelow = false;
                }
            }

            cx++;
            idx += 4;
        }
    }

    ctx.putImageData(imgData, 0, 0);
}

function switchStickyTab(tab) {
    playUiSound('click');
    const viewCreate = document.getElementById('view-create');
    const viewWall = document.getElementById('view-wall');
    const tabCreate = document.getElementById('tab-create');
    const tabWall = document.getElementById('tab-wall');

    if (tab === 'create') {
        viewCreate.classList.remove('hidden');
        viewWall.classList.add('hidden');

        tabCreate.className = "text-stone-900 border-b-2 border-stone-900 pb-1 cursor-pointer";
        tabWall.className = "text-stone-500 hover:text-stone-800 pb-1 cursor-pointer";
    } else {
        ensureWallToolbar();
        viewWall.classList.remove('hidden');
        viewCreate.classList.add('hidden');

        tabWall.className = "text-stone-900 border-b-2 border-stone-900 pb-1 cursor-pointer";
        tabCreate.className = "text-stone-500 hover:text-stone-800 pb-1 cursor-pointer";

        fetchStickyNotes();
    }
}

async function postStickyNote() {
    playUiSound('click');
    const authorInput = document.getElementById('author-input');
    const messageInput = document.getElementById('message-input');

    const author = authorInput.value.trim() || "-";
    const message = messageInput.value.trim() || "-";

    let publicImageUrl = null;

    try {
        const dataURL = canvas.toDataURL('image/png');
        const blob = await fetch(dataURL).then(res => res.blob());
        const fileName = `note_${Date.now()}.png`;

        const { error: storageError } = await _supabase.storage
            .from('note-images')
            .upload(fileName, blob);

        if (!storageError) {
            const { data: publicURLData } = _supabase.storage
                .from('note-images')
                .getPublicUrl(fileName);
            publicImageUrl = publicURLData ? publicURLData.publicUrl : null;
        } else {
            console.warn('Gagal upload gambar, melanjutkan dengan teks saja:', storageError.message);
        }
    } catch (err) {
        console.warn('Canvas/Storage error:', err);
    }

    const { error: dbError } = await _supabase
        .from('sticky_notes')
        .insert([{
            name: author.toUpperCase(),
            message: message.toUpperCase(),
            image_url: publicImageUrl
        }]);

    if (dbError) {
        showToast('Gagal mengirim pesan, coba lagi!', 'error');
        console.error('Gagal simpan ke database:', dbError);
    } else {
        authorInput.value = "";
        messageInput.value = "";
        ctx.clearRect(0, 0, canvas.width, canvas.height);
        document.getElementById('canvas-placeholder').style.display = 'block';
        undoStack = [];
        redoStack = [];
        saveCanvasState();

        particleEffects.burst(window.innerWidth / 2, window.innerHeight / 2, 28);
        showToast('Sticky note berhasil diposting 📌', 'success');
        await fetchStickyNotes();
        switchStickyTab('wall');
    }
}

function renderWall() {
    const grid = document.getElementById('wall-grid');
    const wallCountElem = document.getElementById('wall-count');
    if (wallCountElem) wallCountElem.innerText = stickyNotesData.length;

    if (!grid) return;
    ensureWallToolbar();
    grid.innerHTML = "";

    const filteredNotes = stickyNotesData.filter((note) => {
        if (currentWallFilter === 'sketch') return Boolean(note.image_url);
        if (currentWallFilter === 'text') return !note.image_url;
        return true;
    });

    if (filteredNotes.length === 0) {
        grid.innerHTML = '<div class="col-span-3 text-center text-stone-500 text-xs py-8">Belum ada pesan yang cocok dengan filter ini. ✨</div>';
        return;
    }

    filteredNotes.forEach((note, idx) => {
        const noteKey = String(note.id ?? `${note.created_at || ''}_${idx}`);
        const rx = wallReactions[noteKey] || { heart: 0, spark: 0 };

        const card = document.createElement('div');
        card.className = "bg-[#c5dbcc]/75 backdrop-blur-md p-4 rounded-xl shadow-sm flex flex-col justify-between h-64 border border-white/40 relative overflow-hidden cursor-pointer hover:shadow-md hover:scale-[1.02] transition";

        let imageHtml = '';
        if (note.image_url) {
            imageHtml = `<div class="flex-1 flex items-center justify-center overflow-hidden my-1"><img src="${note.image_url}" loading="lazy" class="max-h-32 object-contain rounded"></div>`;
        } else {
            imageHtml = `<div class="flex-1"></div>`;
        }

        card.innerHTML = `
            ${imageHtml}
            <div class="mt-auto pt-2 border-t border-black/10 flex items-end justify-between gap-2">
                <div class="min-w-0">
                    <div class="text-xs font-semibold text-stone-900 truncate">${note.name}</div>
                    <div class="text-[11px] font-normal text-stone-700 truncate">${note.message}</div>
                </div>
                <div class="flex items-center gap-1 shrink-0">
                    <button type="button" class="wall-reaction-btn" title="Suka">❤️ ${rx.heart || 0}</button>
                    <button type="button" class="wall-reaction-btn" title="Keren">✨ ${rx.spark || 0}</button>
                </div>
            </div>
        `;

        const [heartBtn, sparkBtn] = card.querySelectorAll('.wall-reaction-btn');
        heartBtn.onclick = (e) => toggleWallReaction(noteKey, 'heart', e);
        sparkBtn.onclick = (e) => toggleWallReaction(noteKey, 'spark', e);

        card.onclick = () => {
            playUiSound('open');
            openNoteDetail(note);
        };
        grid.appendChild(card);
    });
}

function openNoteDetail(note) {
    const modal = document.getElementById('note-detail-modal');
    const imgContainer = document.getElementById('detail-image-container');
    const authorElem = document.getElementById('detail-author');
    const messageElem = document.getElementById('detail-message');

    authorElem.innerText = note.name;
    messageElem.innerText = note.message;

    if (note.image_url) {
        imgContainer.innerHTML = `<img src="${note.image_url}" class="max-h-full max-w-full object-contain rounded">`;
        imgContainer.style.display = 'flex';
    } else {
        imgContainer.innerHTML = `<span class="text-xs text-stone-400 italic">Tidak ada coretan gambar</span>`;
    }

    modal.classList.remove('hidden');
}

function closeNoteDetail() {
    playUiSound('close');
    document.getElementById('note-detail-modal').classList.add('hidden');
}

function openMyselfWindow() {
    document.getElementById('myself-modal').classList.remove('hidden');
    fetchSuggestions();
}
function closeMyselfWindow() {
    playUiSound('close');
    document.getElementById('myself-modal').classList.add('hidden');
}

function openPhotosWindow() {
    document.getElementById('photos-modal').classList.remove('hidden');
    loadFolderWithLoading('photos', 'photo-grid', 'photo-loading');
}
function closePhotosWindow() {
    playUiSound('close');
    document.getElementById('photos-modal').classList.add('hidden');
}

function openSketchWindow() {
    document.getElementById('sketch-modal').classList.remove('hidden');
    loadFolderWithLoading('sketch', 'sketch-grid', 'sketch-loading');
}
function closeSketchWindow() {
    playUiSound('close');
    document.getElementById('sketch-modal').classList.add('hidden');
}

// Poin 3: Early stop + lazy loading untuk galeri gambar
function loadFolderWithLoading(folderName, gridId, loadingId) {
    const grid = document.getElementById(gridId);
    const loading = document.getElementById(loadingId);
    grid.innerHTML = '';
    loading.style.display = 'block';

    const maxItems = 100;
    const missLimit = 6;
    let index = 1;
    let consecutiveMisses = 0;
    let loadedCount = 0;
    let stopped = false;

    const finishLoading = () => {
        loading.style.display = 'none';
    };

    const loadNext = () => {
        if (stopped || index > maxItems || consecutiveMisses >= missLimit) {
            finishLoading();
            return;
        }

        const i = index++;
        const prefix = folderName === 'sketch' ? 'sketch' : 'foto';
        const imgPath = `${folderName}/${prefix} (${i}).jpg`;

        const item = document.createElement('div');
        item.className = 'masonry-item bg-gray-200/70 rounded-lg overflow-hidden shadow cursor-pointer transform hover:scale-[1.02] transition relative group';

        const img = document.createElement('img');
        img.className = 'w-full h-auto object-contain block';
        img.loading = 'lazy';
        img.decoding = 'async';

        img.onload = () => {
            consecutiveMisses = 0;
            loadedCount++;
            if (loadedCount >= 6) finishLoading();
            loadNext();
        };

        img.onerror = () => {
            item.remove();
            consecutiveMisses++;
            loadNext();
        };

        item.appendChild(img);

        const overlay = document.createElement('div');
        overlay.className = 'absolute inset-0 bg-black/30 opacity-0 group-hover:opacity-100 transition flex items-center justify-center text-white text-xs font-semibold';
        overlay.innerText = 'Buka';
        item.appendChild(overlay);

        item.onclick = () => {
            playUiSound('open');
            openImageViewer(imgPath);
        };

        grid.appendChild(item);
        img.src = imgPath;
    };

    for (let b = 0; b < 3; b++) loadNext();
    setTimeout(finishLoading, 2200);
}

// -----------------------------------------------------------
// IDE #4: BEFORE / AFTER COMPARE (SLIDER BAWAH + GARIS LURUS)
// -----------------------------------------------------------
let sketchAutoFade = true;
let compareModalEl = null;

function ensureCompareModal() {
    if (compareModalEl) return compareModalEl;

    const modal = document.createElement('div');
    modal.id = 'compare-viewer-modal';
    modal.className = 'fixed inset-0 z-[70] hidden bg-black/80 backdrop-blur-md flex flex-col items-center justify-center p-4';
    modal.innerHTML = `
        <div class="w-full max-w-[720px] flex items-center justify-between text-white text-xs mb-2.5">
            <span class="font-semibold tracking-wide">Before / After Compare</span>
            <button type="button" id="close-compare-btn" class="px-3 py-1 rounded-full bg-white/15 hover:bg-white/25 cursor-pointer">✕ Tutup</button>
        </div>
        <div class="compare-stage" id="compare-stage" style="--split: 50%;">
            <img id="compare-after-img" alt="After">
            <div class="compare-before-clip" id="compare-before-clip">
                <img id="compare-before-img" alt="Before">
            </div>
            <div class="compare-divider" id="compare-divider"></div>
        </div>
        <div class="w-full max-w-[720px] flex items-center gap-3 mt-3 text-white text-xs">
            <span class="opacity-80">Before</span>
            <input type="range" id="compare-range" min="0" max="100" value="50" class="flex-1 accent-white cursor-pointer">
            <span class="opacity-80">After</span>
        </div>
    `;

    document.body.appendChild(modal);
    compareModalEl = modal;

    const stage = modal.querySelector('#compare-stage');
    const range = modal.querySelector('#compare-range');
    const closeBtn = modal.querySelector('#close-compare-btn');

    const setSplit = (pct) => {
        const clamped = Math.max(0, Math.min(100, pct));
        stage.style.setProperty('--split', `${clamped}%`);
        range.value = String(Math.round(clamped));
    };

    range.addEventListener('input', (e) => setSplit(parseFloat(e.target.value)));
    closeBtn.addEventListener('click', closeCompareViewer);
    modal.addEventListener('click', (e) => {
        if (e.target === modal) closeCompareViewer();
    });

    return modal;
}

function openCompareViewer(beforeSrc, afterSrc) {
    const modal = ensureCompareModal();
    modal.querySelector('#compare-before-img').src = beforeSrc;
    modal.querySelector('#compare-after-img').src = afterSrc;
    modal.querySelector('#compare-stage').style.setProperty('--split', '50%');
    modal.querySelector('#compare-range').value = '50';
    modal.classList.remove('hidden');
}

function closeCompareViewer() {
    if (!compareModalEl || compareModalEl.classList.contains('hidden')) return;
    playUiSound('close');
    compareModalEl.classList.add('hidden');
}

function toggleSketchAutoFade() {
    playUiSound('click');
    sketchAutoFade = !sketchAutoFade;
    const btn = document.getElementById('sketch-autofade-btn');
    if (btn) btn.innerText = sketchAutoFade ? 'Auto-Fade: ON' : 'Auto-Fade: OFF';

    document.querySelectorAll('#next-level-sketch-grid .fade-img-before').forEach((img) => {
        img.style.animationPlayState = sketchAutoFade ? 'running' : 'paused';
        img.style.opacity = sketchAutoFade ? '' : '1';
    });
    document.querySelectorAll('#next-level-sketch-grid .fade-img-after').forEach((img) => {
        img.style.animationPlayState = sketchAutoFade ? 'running' : 'paused';
        img.style.opacity = sketchAutoFade ? '' : '0';
    });
}

function ensureSketchToolbar() {
    const grid = document.getElementById('next-level-sketch-grid');
    if (!grid || !grid.parentElement) return;
    if (document.getElementById('sketch-compare-toolbar')) return;

    const bar = document.createElement('div');
    bar.id = 'sketch-compare-toolbar';
    bar.className = 'flex items-center justify-between gap-2 mb-3 text-xs';
    bar.innerHTML = `
        <span class="text-slate-600">Klik kartu untuk bandingkan Before / After</span>
        <button type="button" id="sketch-autofade-btn" onclick="toggleSketchAutoFade()" class="px-3 py-1 rounded-full bg-white/70 border border-white/50 font-semibold text-slate-800 hover:bg-white cursor-pointer">
            Auto-Fade: ON
        </button>
    `;
    grid.parentElement.insertBefore(bar, grid);
}

function openNextLevelSketchWindow() {
    document.getElementById('next-level-sketch-modal').classList.remove('hidden');
    ensureSketchToolbar();
    loadNextLevelSketchFolder();
}

function closeNextLevelSketchWindow() {
    playUiSound('close');
    document.getElementById('next-level-sketch-modal').classList.add('hidden');
}

// Poin 3: Early stop + lazy loading untuk Next Level Sketch
function loadNextLevelSketchFolder() {
    const grid = document.getElementById('next-level-sketch-grid');
    const loading = document.getElementById('next-level-sketch-loading');
    grid.innerHTML = '';
    loading.style.display = 'block';

    const maxItems = 30;
    const missLimit = 5;
    let index = 1;
    let consecutiveMisses = 0;
    let loadedCount = 0;

    const finishLoading = () => {
        loading.style.display = 'none';
    };

    const loadNext = () => {
        if (index > maxItems || consecutiveMisses >= missLimit) {
            finishLoading();
            return;
        }

        const i = index++;
        const beforePath = `next level sketch/before/before (${i}).jpg`;
        const afterPath = `next level sketch/after/after (${i}).jpg`;

        const item = document.createElement('div');
        item.className = 'masonry-item bg-gray-200/70 rounded-lg overflow-hidden shadow relative group cursor-pointer';
        item.innerHTML = `
            <div class="w-full relative">
                <img class="w-full h-auto object-contain block fade-img-before" loading="lazy" decoding="async" alt="Before ${i}">
                <img class="w-full h-auto object-contain block absolute inset-0 fade-img-after" loading="lazy" decoding="async" alt="After ${i}">
            </div>
            <div class="absolute inset-0 bg-black/30 opacity-0 group-hover:opacity-100 transition flex items-center justify-center text-white text-xs font-semibold z-10">Compare Slider</div>
        `;

        const [beforeImg, afterImg] = item.querySelectorAll('img');
        let pairResolved = false;

        beforeImg.onload = () => {
            if (pairResolved) return;
            pairResolved = true;
            consecutiveMisses = 0;
            loadedCount++;
            if (loadedCount >= 4) finishLoading();
            loadNext();
        };

        beforeImg.onerror = () => {
            if (pairResolved) return;
            pairResolved = true;
            item.remove();
            consecutiveMisses++;
            loadNext();
        };

        afterImg.onerror = () => {
            afterImg.style.display = 'none';
        };

        item.onclick = () => {
            playUiSound('open');
            openCompareViewer(beforePath, afterPath);
        };

        grid.appendChild(item);
        beforeImg.src = beforePath;
        afterImg.src = afterPath;
    };

    for (let b = 0; b < 2; b++) loadNext();
    setTimeout(finishLoading, 2200);
}

function openImageViewer(src) {
    document.getElementById('viewer-img').src = src;
    document.getElementById('image-viewer-modal').classList.remove('hidden');
}
function closeImageViewer() {
    playUiSound('close');
    document.getElementById('image-viewer-modal').classList.add('hidden');
}

function openVideosWindow() {
    document.getElementById('videos-modal').classList.remove('hidden');
    loadVideoFolder();
}

function closeVideosWindow() {
    playUiSound('close');
    document.getElementById('videos-modal').classList.add('hidden');
}

// Poin 3: Early stop + preload="none" untuk thumbnail video
function loadVideoFolder() {
    const grid = document.getElementById('video-grid');
    const loading = document.getElementById('video-loading');
    grid.innerHTML = '';
    loading.style.display = 'block';

    const maxVideos = 30;
    const missLimit = 5;
    let index = 1;
    let consecutiveMisses = 0;
    let foundCount = 0;

    const finishLoading = () => {
        loading.style.display = 'none';
    };

    const loadNext = () => {
        if (index > maxVideos || consecutiveMisses >= missLimit) {
            finishLoading();
            return;
        }

        const i = index++;
        const videoPath = `videos/videos (${i}).mp4`;
        const item = document.createElement('div');
        item.className = 'masonry-item bg-gray-800/80 rounded-lg overflow-hidden shadow cursor-pointer transform hover:scale-[1.02] transition relative group flex items-center justify-center';
        item.innerHTML = `
            <video class="w-full h-auto object-contain block" preload="none" muted playsinline></video>
            <div class="absolute inset-0 bg-black/40 opacity-0 group-hover:opacity-100 transition flex items-center justify-center text-white text-3xl">▶</div>
        `;
        item.style.display = 'none';

        const vidElem = item.querySelector('video');
        vidElem.onloadedmetadata = () => {
            consecutiveMisses = 0;
            foundCount++;
            item.style.display = 'block';
            if (foundCount >= 4) finishLoading();
            loadNext();
        };
        vidElem.onerror = () => {
            item.remove();
            consecutiveMisses++;
            loadNext();
        };

        item.onclick = () => {
            playUiSound('open');
            openVideoViewer(videoPath);
        };

        grid.appendChild(item);
        vidElem.preload = 'metadata';
        vidElem.src = videoPath;
    };

    for (let b = 0; b < 2; b++) loadNext();
    setTimeout(finishLoading, 2400);
}

function openVideoViewer(src) {
    const modal = document.getElementById('video-viewer-modal');
    const videoViewer = document.getElementById('viewer-video');
    videoViewer.src = src;
    videoViewer.play().catch(e => console.log("Gagal auto-play: ", e));
    modal.classList.remove('hidden');
}

function closeVideoViewer() {
    playUiSound('close');
    document.getElementById('video-viewer-modal').classList.add('hidden');
    const videoViewer = document.getElementById('viewer-video');
    videoViewer.pause();
    videoViewer.src = "";
}

function openCredentialsWindow() {
    document.getElementById('credentials-modal').classList.remove('hidden');
    loadCredentialsFolder();
}

function closeCredentialsWindow() {
    playUiSound('close');
    document.getElementById('credentials-modal').classList.add('hidden');
}

// Poin 3: Early stop + multi-folder/ekstensi fallback untuk Credentials
async function loadCredentialsFolder() {
    const grid = document.getElementById('credentials-grid');
    const loading = document.getElementById('credentials-loading');
    if (!grid || !loading) return;

    grid.innerHTML = '';
    loading.style.display = 'block';
    loading.innerText = 'Memuat sertifikat...';

    const folders = ['Credentials', 'credentials'];
    const extensions = ['jpg', 'jpeg', 'png', 'webp', 'JPG', 'PNG'];
    const maxItems = 20;
    const missLimit = 4;

    const checkImageExists = (url) => new Promise((resolve) => {
        const probe = new Image();
        probe.onload = () => resolve(true);
        probe.onerror = () => resolve(false);
        probe.src = url;
    });

    const foundUrls = [];
    let activeFolder = null;
    let activeExt = null;

    for (const folder of folders) {
        for (const ext of extensions) {
            const testUrl = `${folder}/Credentials (1).${ext}`;
            if (await checkImageExists(testUrl)) {
                activeFolder = folder;
                activeExt = ext;
                break;
            }
        }
        if (activeFolder) break;
    }

    if (!activeFolder || !activeExt) {
        loading.style.display = 'none';
        grid.innerHTML = `
            <div class="w-full bg-white/75 backdrop-blur-md rounded-xl p-6 text-center border border-white/45 text-xs text-slate-700">
                Tidak ada file sertifikat ditemukan. Pastikan file berada di folder <b>Credentials/</b> dengan format <b>Credentials (1).jpg</b> (atau .png/.webp).
            </div>
        `;
        return;
    }

    let consecutiveMisses = 0;
    for (let i = 1; i <= maxItems; i++) {
        const url = `${activeFolder}/Credentials (${i}).${activeExt}`;
        const exists = await checkImageExists(url);
        if (exists) {
            consecutiveMisses = 0;
            foundUrls.push(url);
        } else {
            consecutiveMisses++;
            if (i > 1 && consecutiveMisses >= missLimit) break;
        }
    }

    loading.style.display = 'none';

    if (foundUrls.length === 0) {
        grid.innerHTML = `
            <div class="w-full bg-white/75 backdrop-blur-md rounded-xl p-6 text-center border border-white/45 text-xs text-slate-700">
                Sertifikat belum tersedia.
            </div>
        `;
        return;
    }

    foundUrls.forEach((imgPath) => {
        const item = document.createElement('div');
        item.className = 'w-full bg-white/75 backdrop-blur-md rounded-xl shadow-md overflow-hidden border border-white/45 cursor-pointer transform hover:scale-[1.01] transition relative group';

        const img = document.createElement('img');
        img.src = imgPath;
        img.className = 'w-full h-auto object-contain block';
        img.loading = 'lazy';
        img.decoding = 'async';

        const overlay = document.createElement('div');
        overlay.className = 'absolute inset-0 bg-black/20 opacity-0 group-hover:opacity-100 transition flex items-center justify-center text-white text-xs font-semibold tracking-wider';
        overlay.innerText = 'KLIK UNTUK MEMPERBESAR';

        item.appendChild(img);
        item.appendChild(overlay);

        item.onclick = () => {
            playUiSound('open');
            openImageViewer(imgPath);
        };

        grid.appendChild(item);
    });
}

// -----------------------------------------------------------
// IDE #4: KEYBOARD SHORTCUTS (ESC, SPACE, UNDO/REDO)
// -----------------------------------------------------------
document.addEventListener('keydown', (e) => {
    const tag = (e.target && e.target.tagName) ? e.target.tagName.toLowerCase() : '';
    const isTyping = tag === 'input' || tag === 'textarea' || e.target?.isContentEditable;

    const stickyModal = document.getElementById('sticky-modal');
    if (stickyModal && !stickyModal.classList.contains('hidden')) {
        if (e.ctrlKey && e.key.toLowerCase() === 'z') {
            e.preventDefault();
            if (e.shiftKey) redoCanvas();
            else undoCanvas();
            return;
        }
        if (e.ctrlKey && e.key.toLowerCase() === 'y') {
            e.preventDefault();
            redoCanvas();
            return;
        }
    }

    if (e.key === 'Escape') {
        if (compareModalEl && !compareModalEl.classList.contains('hidden')) return closeCompareViewer();
        if (!document.getElementById('note-detail-modal')?.classList.contains('hidden')) return closeNoteDetail();
        if (!document.getElementById('image-viewer-modal')?.classList.contains('hidden')) return closeImageViewer();
        if (!document.getElementById('video-viewer-modal')?.classList.contains('hidden')) return closeVideoViewer();
        if (!document.getElementById('sticky-modal')?.classList.contains('hidden')) return closeStickyWindow();
        if (!document.getElementById('notebook-modal')?.classList.contains('hidden')) return closeNotebookApp();
        if (!document.getElementById('myself-modal')?.classList.contains('hidden')) return closeMyselfWindow();
        if (!document.getElementById('photos-modal')?.classList.contains('hidden')) return closePhotosWindow();
        if (!document.getElementById('sketch-modal')?.classList.contains('hidden')) return closeSketchWindow();
        if (!document.getElementById('next-level-sketch-modal')?.classList.contains('hidden')) return closeNextLevelSketchWindow();
        if (!document.getElementById('videos-modal')?.classList.contains('hidden')) return closeVideosWindow();
        if (!document.getElementById('credentials-modal')?.classList.contains('hidden')) return closeCredentialsWindow();
        if (!document.getElementById('app-modal')?.classList.contains('hidden')) return closeWindow();
        return;
    }

    if (e.code === 'Space' && !isTyping) {
        e.preventDefault();
        togglePlay();
    }
});
