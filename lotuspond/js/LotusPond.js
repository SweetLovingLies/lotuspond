// The lotus pond under the footer: flat pond water with an ink wave line, and logomark lotuses
// that drift and can be pushed with the mouse. The canvas names its lotus pictures in data-lotus
// and data-lotus-dark, stamped with a relative path so it works from any folder.
(() => {
    const canvas = document.getElementById('LotusPond');
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    const html = document.documentElement;

    const height = 70;
    const waterTop = 42;
    const lotusW = 56;
    const lotusH = lotusW * 118 / 180;
    const maxSpeed = 2;
    const lotuses = [];

    // Color-blind palettes have their own lotus pictures (<name>-<cv>.svg, from devStuff/imageTools/cvArt.mjs).
    const images = {};
    const lotusImageFor = dark => {
        const cv = ['deut', 'prot', 'trit'].includes(html.dataset.cv) ? html.dataset.cv : '';
        let src = dark ? canvas.dataset.lotusDark || canvas.dataset.lotus : canvas.dataset.lotus;
        if (cv) src = src.replace(/\.svg$/, `-${cv}.svg`);
        return images[src] || (images[src] = Object.assign(new Image(), { src }));
    };

    const colors = () => {
        const css = getComputedStyle(html);
        const dark = html.dataset.theme === 'dark';
        return {
            water: css.getPropertyValue('--pond').trim() || '#5CC8E8',
            line: (dark ? css.getPropertyValue('--cream') : css.getPropertyValue('--ink')).trim() || '#111111',
        };
    };

    const resize = () => {
        const ratio = window.devicePixelRatio || 1;
        canvas.width = Math.round(window.innerWidth * ratio);
        canvas.height = Math.round(height * ratio);
        ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
        lotuses.forEach(l => { l.x = Math.min(l.x, window.innerWidth - lotusW); });
    };

    const makeLotuses = () => {
        const count = window.innerWidth < 600 ? 3 : 5;
        const spacing = window.innerWidth / (count + 1);
        for (let i = 0; i < count; i++) {
            lotuses.push({ x: (i + 1) * spacing - lotusW / 2, vx: Math.random() < 0.5 ? -1 : 1, bob: Math.random() * Math.PI * 2 });
        }
    };

    canvas.addEventListener('mousemove', e => {
        const rect = canvas.getBoundingClientRect();
        const mx = e.clientX - rect.left;
        const my = e.clientY - rect.top;
        lotuses.forEach(l => {
            const dx = mx - (l.x + lotusW / 2);
            const dy = my - (waterTop - lotusH / 2);
            const dist = Math.hypot(dx, dy);
            const force = Math.min(2 / (dist * dist), 1);
            l.vx += (dx / dist) * force * 60;
        });
    });

    let t = 0;
    const draw = () => {
        const w = window.innerWidth;
        const { water, line } = colors();
        ctx.clearRect(0, 0, w, height);

        // Water with a wave edge, then the edge again as a 3px line.
        const wave = x => waterTop + Math.sin(x / 20 + t / 40) * 3;
        ctx.beginPath();
        ctx.moveTo(0, height);
        for (let x = 0; x <= w; x += 4) ctx.lineTo(x, wave(x));
        ctx.lineTo(w, height);
        ctx.closePath();
        ctx.fillStyle = water;
        ctx.fill();

        ctx.beginPath();
        for (let x = 0; x <= w; x += 4) x === 0 ? ctx.moveTo(x, wave(x)) : ctx.lineTo(x, wave(x));
        ctx.lineWidth = 3;
        ctx.lineJoin = 'round';
        ctx.strokeStyle = line;
        ctx.stroke();

        const lotusImage = lotusImageFor(html.dataset.theme === 'dark');
        lotuses.forEach(l => {
            const y = wave(l.x + lotusW / 2) - lotusH + 6 + Math.sin(t / 30 + l.bob) * 1.5;
            if (lotusImage.complete && lotusImage.naturalWidth) ctx.drawImage(lotusImage, l.x, y, lotusW, lotusH);
        });
    };

    const step = () => {
        lotuses.forEach(l => {
            l.vx = Math.max(-maxSpeed, Math.min(maxSpeed, l.vx));
            l.x += l.vx;
            if (l.x < 0) { l.x = 0; l.vx *= -1; }
            if (l.x + lotusW > window.innerWidth) { l.x = window.innerWidth - lotusW; l.vx *= -1; }
        });
        for (let i = 0; i < lotuses.length; i++) {
            for (let j = i + 1; j < lotuses.length; j++) {
                const a = lotuses[i];
                const b = lotuses[j];
                if (a.x < b.x + lotusW && a.x + lotusW > b.x) {
                    a.vx *= -1;
                    b.vx *= -1;
                    const push = (lotusW - Math.abs(a.x - b.x)) / 2 + 0.5;
                    if (a.x < b.x) { a.x -= push; b.x += push; } else { a.x += push; b.x -= push; }
                }
            }
        }
        t++;
        draw();
        requestAnimationFrame(step);
    };

    resize();
    makeLotuses();
    window.addEventListener('resize', resize);
    requestAnimationFrame(step);
})();
