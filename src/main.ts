/**
 * Project: Space Station — Main Entry Point
 * Embeds Apple2TS emulator to play the game, with our premium CRT UI wrapper.
 */

// ── Starfield Background ────────────────────────────────────
function initStarfield() {
  const c = document.getElementById('starfield') as HTMLCanvasElement;
  if (!c) return;
  const ctx = c.getContext('2d')!;
  const stars: { x: number; y: number; r: number; s: number }[] = [];
  const resize = () => { c.width = innerWidth; c.height = innerHeight; };
  resize();
  addEventListener('resize', resize);
  for (let i = 0; i < 200; i++) {
    stars.push({
      x: Math.random() * c.width,
      y: Math.random() * c.height,
      r: Math.random() * 1.5 + 0.3,
      s: Math.random() * 0.3 + 0.05,
    });
  }
  (function draw() {
    ctx.clearRect(0, 0, c.width, c.height);
    for (const s of stars) {
      s.y += s.s;
      if (s.y > c.height) { s.y = 0; s.x = Math.random() * c.width; }
      ctx.beginPath();
      ctx.arc(s.x, s.y, s.r, 0, Math.PI * 2);
      ctx.fillStyle = `rgba(200,220,255,${0.3 + s.r * 0.3})`;
      ctx.fill();
    }
    requestAnimationFrame(draw);
  })();
}

// ── Status Updater ──────────────────────────────────────────
function setStatus(msg: string) {
  const el = document.getElementById('load-status');
  if (el) el.textContent = msg;
}

// ── Build the emulator URL ──────────────────────────────────
const COLOR_MAP: Record<string, string> = {
  color: 'color',
  green: 'green',
  amber: 'amber',
  white: 'white',
};

const SPEED_MAP: Record<string, string> = {
  '1': 'normal',
  '2': 'two',
  '4': 'fast',
  '0': 'warp',
};

function getSelectedColor(): string {
  const colorSelect = document.getElementById('color-select') as HTMLSelectElement | null;
  return (colorSelect && COLOR_MAP[colorSelect.value]) || 'color';
}

function getSelectedSpeed(): string {
  const speedSelect = document.getElementById('speed-select') as HTMLSelectElement | null;
  return (speedSelect && SPEED_MAP[speedSelect.value]) || 'normal';
}

function getEmulatorURL(color = 'color', speed = 'normal'): string {
  // The disk images are served from our own Cloudflare Worker.
  const origin = window.location.origin;
  const diskURL = `${origin}/disks/pss_side_a.dsk`;
  
  const params = new URLSearchParams({
    machine: 'apple2ee',
    appmode: 'embed',
    color: color,
    speed: speed,
  });

  return `/emulator/index.html?${params.toString()}#${diskURL}`;
}

// ── Boot ─────────────────────────────────────────────────────
async function boot() {
  initStarfield();
  const overlay = document.getElementById('loading-overlay')!;
  const led = document.getElementById('drive-led')!;
  const emulatorFrame = document.getElementById('emulator-frame') as HTMLIFrameElement;
  const screen = document.getElementById('screen') as HTMLCanvasElement;

  try {
    // Verify disk images are accessible
    setStatus('Verifying disk images…');
    const checkA = await fetch('/disks/pss_side_a.dsk', { method: 'HEAD' });
    const checkB = await fetch('/disks/pss_side_b.dsk', { method: 'HEAD' });
    
    if (!checkA.ok || !checkB.ok) {
      throw new Error('Disk images not found on server');
    }
    
    setStatus('Disk images verified ✓');
    
    // Flash drive LED
    led.classList.add('active');
    
    setStatus('Loading Apple IIe emulator…');
    
    // Build the emulator URL and load it
    let loadedColor = getSelectedColor();
    let loadedSpeed = getSelectedSpeed();
    let emulatorReady = false;
    const emulatorURL = getEmulatorURL(loadedColor, loadedSpeed);
    console.log('[PSS] Emulator URL:', emulatorURL);
    
    const applyEmulatorParameters = () => {
      const color = getSelectedColor();
      const speed = getSelectedSpeed();
      if (emulatorReady && emulatorFrame.contentWindow) {
        emulatorFrame.contentWindow.postMessage(
          {
            type: 'updateParameters',
            params: { color, speed },
          },
          window.location.origin
        );
        loadedColor = color;
        loadedSpeed = speed;
      }
    };

    // Show the iframe, hide the canvas placeholder
    screen.style.display = 'none';
    emulatorFrame.style.display = 'block';
    emulatorFrame.src = emulatorURL;
    
    // Wait for iframe to load
    emulatorFrame.addEventListener('load', () => {
      emulatorReady = true;
      if (getSelectedColor() !== loadedColor || getSelectedSpeed() !== loadedSpeed) {
        applyEmulatorParameters();
      }
      setStatus('Apple IIe booting from disk…');
      setTimeout(() => {
        overlay.classList.add('hidden');
        led.classList.remove('active');
      }, 1500);
    });
    
    // Timeout fallback — hide overlay after 8 seconds regardless
    setTimeout(() => {
      overlay.classList.add('hidden');
    }, 8000);

    // ── Control buttons ────────────────────────────────────
    document.getElementById('btn-reset')?.addEventListener('click', () => {
      emulatorReady = false;
      loadedColor = getSelectedColor();
      loadedSpeed = getSelectedSpeed();
      emulatorFrame.src = getEmulatorURL(loadedColor, loadedSpeed);
      led.classList.add('active');
      setTimeout(() => led.classList.remove('active'), 2000);
    });

    document.getElementById('btn-side-b')?.addEventListener('click', () => {
      const origin = window.location.origin;
      const diskURL = `${origin}/disks/pss_side_b.dsk`;
      
      // Send message to our local apple2ts emulator to mount disk into Drive 1 (index 0)
      if (emulatorFrame.contentWindow) {
        emulatorFrame.contentWindow.postMessage({
          type: 'mountDiskFromUrl',
          url: diskURL,
          driveIndex: 0
        }, origin);
        
        setStatus('Side B Inserted');
        led.classList.add('active');
        setTimeout(() => led.classList.remove('active'), 500);
      }
    });

    document.getElementById('btn-save')?.addEventListener('click', () => {
      if (emulatorFrame.contentWindow) {
        emulatorFrame.contentWindow.postMessage({ type: 'saveState' }, window.location.origin);
        setStatus('Saving Game State...');
        led.classList.add('active');
        setTimeout(() => led.classList.remove('active'), 500);
      }
    });

    const fileInput = document.getElementById('load-file-input') as HTMLInputElement;
    document.getElementById('btn-load')?.addEventListener('click', () => {
      fileInput?.click();
    });

    fileInput?.addEventListener('change', (e) => {
      const input = e.target as HTMLInputElement;
      const file = input.files?.[0];
      if (file && emulatorFrame.contentWindow) {
        const reader = new FileReader();
        reader.onload = (event) => {
          const buffer = event.target?.result as ArrayBuffer;
          const dataArray = Array.from(new Uint8Array(buffer));
          emulatorFrame.contentWindow!.postMessage({
            type: 'loadState',
            filename: file.name,
            data: dataArray
          }, window.location.origin);
          setStatus('Game State Loaded');
          led.classList.add('active');
          setTimeout(() => led.classList.remove('active'), 500);
        };
        reader.readAsArrayBuffer(file);
      }
      input.value = '';
    });

    document.getElementById('btn-fullscreen')?.addEventListener('click', () => {
      const monitor = document.querySelector('.monitor-inner') as HTMLElement;
      if (document.fullscreenElement) {
        document.exitFullscreen();
      } else {
        monitor.requestFullscreen();
      }
    });

    // Color mode selector — update live without rebooting emulator
    document.getElementById('color-select')?.addEventListener('change', () => {
      applyEmulatorParameters();
    });

    // Speed selector — update live without rebooting emulator
    document.getElementById('speed-select')?.addEventListener('change', () => {
      applyEmulatorParameters();
    });

    // Focus the iframe when clicking the monitor area
    document.querySelector('.monitor-inner')?.addEventListener('click', () => {
      emulatorFrame.focus();
    });

    console.log('[PSS] Apple IIe emulator loaded via Apple2TS');
    console.log('[PSS] Disk A:', checkA.headers.get('content-length'), 'bytes');
    console.log('[PSS] Disk B:', checkB.headers.get('content-length'), 'bytes');

  } catch (err) {
    setStatus(`ERROR: ${err}`);
    console.error('[PSS] Boot failed:', err);
  }
}

document.addEventListener('DOMContentLoaded', boot);
