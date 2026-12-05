import { CONFIG } from './config.js';

let audio = null;
let btn = null;
let initialized = false;
/** 用户亲手暂停后保持静默，不再因页面点击自动恢复 */
let userPaused = false;

const AUTO_START_EVENTS = ['pointerdown', 'click', 'keydown'];

function setBtnText(text) {
    if (btn) btn.textContent = text;
}

/** 首次起播成功或用户手动暂停后，移除全局手势监听 */
function removeAutoStartListeners() {
    for (const ev of AUTO_START_EVENTS) {
        document.removeEventListener(ev, tryAutoStart);
    }
}

function startPlayback() {
    if (!audio) return;
    // 若此前加载出错，先重置媒体元素再重试
    if (audio.error) {
        audio.load();
    }
    const playPromise = audio.play();
    if (playPromise && typeof playPromise.catch === 'function') {
        playPromise.catch(() => {
            // 播放被浏览器策略拦截或被随后的 pause() 中断时，按真实状态同步按钮
            if (audio.paused || audio.error) {
                setBtnText('音乐：关');
            }
        });
    }
}

function tryAutoStart(e) {
    if (!audio || userPaused || !audio.paused) return;
    // 避开音乐按钮（含焦点在按钮上按 Enter/Space）和 M 快捷键，避免与 toggleMusic 冲突
    if (e?.target?.closest?.('#music-btn')) return;
    if (e?.key?.toLowerCase() === 'm' || e?.code === 'KeyM') return;

    startPlayback();
}

export function initMusic() {
    if (initialized || !CONFIG.music?.enabled) return;
    audio = document.getElementById('bg-music');
    btn = document.getElementById('music-btn');
    if (!audio) return;

    initialized = true;
    audio.src = CONFIG.music.src;
    audio.volume = CONFIG.music.volume ?? 0.5;
    audio.loop = true;

    // 完全由 audio 真实事件驱动按钮文字，不自行维护 playing 标志位
    audio.addEventListener('play', () => {
        if (audio.readyState < HTMLMediaElement.HAVE_FUTURE_DATA) {
            setBtnText('音乐：加载中');
        }
    });
    audio.addEventListener('waiting', () => {
        if (!audio.paused) setBtnText('音乐：加载中');
    });
    audio.addEventListener('playing', () => {
        if (!audio.paused) {
            setBtnText('音乐：开');
            removeAutoStartListeners();
        }
    });
    audio.addEventListener('pause', () => {
        setBtnText('音乐：关');
    });
    audio.addEventListener('ended', () => {
        setBtnText('音乐：关');
    });
    audio.addEventListener('error', () => {
        setBtnText('音乐：关');
    });

    for (const ev of AUTO_START_EVENTS) {
        document.addEventListener(ev, tryAutoStart);
    }
    btn?.addEventListener('click', toggleMusic);
    setBtnText('音乐：关');
}

export function toggleMusic() {
    if (!audio) return;
    if (!audio.paused) {
        // 正在播放或缓冲中，用户手动关闭
        userPaused = true;
        removeAutoStartListeners();
        audio.pause();
    } else {
        userPaused = false;
        startPlayback();
    }
}
