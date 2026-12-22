/* ============================================
   SYNNOUS drag: pushing the drawer away with a finger (changes/102_sidebar-motion). A classic script: it shares the
   global scope with the other scripts (see index.html for the order). sidebar.js calls makeDrawerDraggable().
   Positions are in px from the open place: 0 is open, minus the drawer's width is closed.
   ============================================ */

const DRAG_START = 10;       // px before a movement counts as a drag
const DRAG_MEMORY = 100;     // ms of the last movement that make the speed at release
const SPRING_RESPONSE = 0.3; // seconds; critically damped, so it never bounces by itself

// Where something let go at `speed` (px a second) would come to rest, slowing down as a scrolled page does.
function restingPoint(x, speed) {
    const keeps = 0.998; // of its speed each millisecond
    return x + speed / 1000 * keeps / (1 - keeps);
}

// How far it follows a finger that is `over` px past its end: less and less.
function resist(over, size) {
    return over * size * 0.55 / (size + 0.55 * over);
}

// A spring from `from` to `to` that starts at `speed`, as the time and easing of a CSS transition: a transition starts
// from where the panel is seen, so it can be caught and turned round on its way.
function springTiming(from, to, speed) {
    const w = 2 * Math.PI / SPRING_RESPONSE, d = from - to, step = 1 / 60;
    if (Math.abs(d) < 1) return { duration: 0, easing: 'linear' };
    const left = t => (d + (speed + w * d) * t) * Math.exp(-w * t); // px still to go
    const points = [0];
    let t = 0;
    do {
        t += step;
        points.push(1 - left(t) / d);
    } while (t < 1 && (Math.abs(left(t)) > 0.5 || Math.abs(left(t + step)) > 0.5));
    points[points.length - 1] = 1;
    return { duration: Math.round(t * 1000), easing: `linear(${points.map(p => p.toFixed(4)).join(', ')})` };
}

// Touch and pen only. `setOpen(open)` is what the buttons do too: this file moves the panel, the caller keeps the state.
function makeDrawerDraggable(drawer, panel, setOpen) {
    let hold = null;       // the finger on the panel
    let draggedAt = -Infinity;
    let settling = 0;
    const place = x => { // follows the finger, and so does the dimming
        panel.style.transition = drawer.style.transition = 'none';
        panel.style.translate = `${x}px 0`;
        drawer.style.setProperty('--shown', 1 + Math.min(0, x) / hold.width);
    };
    const seenAt = () => panel.getBoundingClientRect().left - drawer.getBoundingClientRect().left;

    function letGo(open, speed) {
        const still = scrollBehavior() === 'auto', from = seenAt();
        const { duration, easing } = still ? { duration: 0, easing: 'linear' } : springTiming(from, open ? 0 : -hold.width, speed);
        hold = null;
        panel.style.transition = `translate ${duration}ms ${easing}`;
        drawer.style.transition = `background-color ${duration}ms ${easing}, display ${duration}ms allow-discrete, overlay ${duration}ms allow-discrete`;
        const rest = () => { panel.style.translate = ''; drawer.style.removeProperty('--shown'); }; // back to style.css
        if (open || !still) rest(); // with reduced motion it fades out where it was let go
        if (!open) setOpen(false);
        settling = setTimeout(() => { rest(); panel.style.transition = drawer.style.transition = ''; }, duration + 250);
    }

    panel.addEventListener('pointerdown', event => {
        if (event.pointerType === 'mouse' || !event.isPrimary || !drawer.contains(panel) || event.target.closest('input')) return;
        clearTimeout(settling);
        const x = seenAt();
        hold = { id: event.pointerId, x: event.clientX, y: event.clientY, from: x, width: panel.offsetWidth, caught: Math.abs(x) > 1, dragging: false, trail: [] };
        if (!hold.caught) return;
        place(x);
        if (!drawer.open) setOpen(true); // caught on its way out
    });

    panel.addEventListener('pointermove', event => {
        if (event.pointerId !== hold?.id) return;
        const dx = event.clientX - hold.x, dy = event.clientY - hold.y;
        if (!hold.dragging) {
            if (Math.hypot(dx, dy) < DRAG_START) return;
            if (Math.abs(dy) >= Math.abs(dx)) { // up or down: the list scrolls
                if (hold.caught) letGo(true, 0);
                else hold = null;
                return;
            }
            Object.assign(hold, { dragging: true, x: event.clientX }); // from here, so it does not jump
            panel.setPointerCapture(event.pointerId);
        }
        const x = hold.from + event.clientX - hold.x;
        place(x > 0 ? resist(x, hold.width) : x);
        hold.trail = [...hold.trail.filter(p => event.timeStamp - p.at < DRAG_MEMORY), { at: event.timeStamp, x: event.clientX }];
    });

    const end = event => {
        if (event.pointerId !== hold?.id) return;
        if (!hold.dragging && !hold.caught) { hold = null; return; }
        if (hold.dragging) draggedAt = event.timeStamp;
        const trail = hold.trail.filter(p => event.timeStamp - p.at < DRAG_MEMORY), first = trail[0], last = trail.at(-1);
        const speed = trail.length > 1 && last.at > first.at ? (last.x - first.x) / (last.at - first.at) * 1000 : 0;
        letGo(event.type === 'pointercancel' || restingPoint(seenAt(), speed) > -hold.width / 2, speed);
    };
    panel.addEventListener('pointerup', end);
    panel.addEventListener('pointercancel', end);

    // The click that ends a drag is not a press on the row, nor one beside the drawer.
    drawer.addEventListener('click', event => {
        if (event.timeStamp - draggedAt > 300) return;
        event.stopPropagation();
        event.preventDefault();
    }, true);
}
