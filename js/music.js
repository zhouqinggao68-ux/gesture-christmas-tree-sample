/**
 * 背景音乐：点「开始」或第一次点击页面后播放，循环；右上角按钮 / M 键开关。
 * 浏览器禁止无手势自动播放声音，所以不要在 boot() 里直接 play()，
 * 等用户第一次点按（点「开始」也算）再起播。
 * 换音乐：把 mp3 放进 assets/，改 js/config.js 里 music.src 即可。
 */
import { CONFIG } from './config.js';

let audio = null;
let btn = null;
let playing = false;

export function initMusic() {
    if (!CONFIG.music?.enabled) return;
    audio = document.getElementById('bg-music');
    btn = document.getElementById('music-btn');
    if (!audio) return;

    audio.src = CONFIG.music.src;
    audio.volume = CONFIG.music.volume ?? 0.5;
    audio.loop = true;

    // 第一次用户手势就起播；被浏览器拦了就下次手势再试，不报错、不挡画面
    const tryStart = () => {
        audio.play().then(() => {
            playing = true;
            updateBtn();
        }).catch(() => {
            document.addEventListener('pointerdown', tryStart, { once: true });
        });
    };
    document.addEventListener('pointerdown', tryStart, { once: true });
    document.addEventListener('keydown', tryStart, { once: true });

    btn?.addEventListener('click', toggleMusic);
    updateBtn();
}

export function toggleMusic() {
    if (!audio) return;
    if (playing) {
        audio.pause();
        playing = false;
    } else {
        audio.play().then(() => { playing = true; }).catch(() => {});
    }
    updateBtn();
}

function updateBtn() {
    if (btn) btn.textContent = playing ? '音乐：开' : '音乐：关';
}
