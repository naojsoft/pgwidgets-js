// Exercise minimizing, maximizing, restoring and resizing MDI sub-windows
// with the mouse, under node, with a minimal fake DOM.
// Run via tests/test_mdi_states.py, or directly:
//   node tests/mdi_states.mjs

// size of a sub-window that is only a title bar
const TITLE = [180, 26];
const AREA = [600, 500];

// --- fake DOM ---
class FakeElement {
    constructor(tag) {
        this.tagName = tag.toUpperCase();
        this.childNodes = [];
        this.parentNode = null;
        this.style = { setProperty(k, v) { this[k] = v; } };
        this.attrs = {};
        this.listeners = {};
        this.textContent = '';
        this.innerHTML = '';
        this.className = '';
        const names = () => this.className.split(/\s+/).filter((x) => x);
        const set = (list) => { this.className = [...new Set(list)].join(' '); };
        this.classList = {
            add: (...a) => set([...names(), ...a]),
            remove: (...a) => set(names().filter((x) => !a.includes(x))),
            contains: (n) => names().includes(n),
        };
    }
    get parentElement() { return this.parentNode; }
    get firstChild() { return this.childNodes[0] ?? null; }
    get nextSibling() {
        if (!this.parentNode) return null;
        const sibs = this.parentNode.childNodes;
        return sibs[sibs.indexOf(this) + 1] ?? null;
    }
    setAttribute(k, v) { this.attrs[k] = v; }
    appendChild(c) { return this.insertBefore(c, null); }
    insertBefore(c, ref) {
        if (c.parentNode) c.parentNode.removeChild(c);
        const i = ref === null ? this.childNodes.length : this.childNodes.indexOf(ref);
        if (i < 0) throw new Error('insertBefore: ref not a child');
        this.childNodes.splice(i, 0, c);
        c.parentNode = this;
        return c;
    }
    get children() { return this.childNodes; }
    removeChild(c) {
        const i = this.childNodes.indexOf(c);
        if (i < 0) throw new Error('removeChild: not a child');
        this.childNodes.splice(i, 1);
        c.parentNode = null;
        return c;
    }
    remove() { this.parentNode?.removeChild(this); }
    contains(other) {
        for (let n = other; n; n = n.parentNode) if (n === this) return true;
        return false;
    }
    closest(sel) {
        for (let n = this; n; n = n.parentNode) {
            if (n.classList.contains(sel.slice(1))) return n;
        }
        return null;
    }
    addEventListener(type, fn) { (this.listeners[type] ??= []).push(fn); }
    removeEventListener(type, fn) {
        const l = this.listeners[type] ?? [];
        const i = l.indexOf(fn);
        if (i >= 0) l.splice(i, 1);
    }
    // a very simple layout: explicit sizes, or that of a title bar
    get clientWidth() { return parseInt(this.style.width) || TITLE[0]; }
    get clientHeight() { return parseInt(this.style.height) || TITLE[1]; }
    get offsetWidth() { return this.clientWidth; }
    get offsetHeight() { return this.clientHeight; }
    get offsetLeft() { return parseInt(this.style.left) || 0; }
    get offsetTop() { return parseInt(this.style.top) || 0; }
    get scrollWidth() { return this.clientWidth; }
    get scrollHeight() { return this.clientHeight; }
    getBoundingClientRect() {
        const r = { left: this.offsetLeft, top: this.offsetTop,
                    width: this.offsetWidth, height: this.offsetHeight };
        return { ...r, right: r.left + r.width, bottom: r.top + r.height };
    }
}

const docListeners = {};
globalThis.document = {
    body: new FakeElement('body'),
    documentElement: new FakeElement('html'),
    createElement: (tag) => new FakeElement(tag),
    addEventListener(type, fn) { (docListeners[type] ??= []).push(fn); },
    removeEventListener(type, fn) {
        docListeners[type] = docListeners[type].filter((f) => f !== fn);
    },
};
globalThis.window = globalThis;
globalThis.ResizeObserver = class { observe() {} disconnect() {} unobserve() {} };
globalThis.IntersectionObserver = globalThis.ResizeObserver;
globalThis.MutationObserver = globalThis.ResizeObserver;
globalThis.requestAnimationFrame = () => 0;

const assert = (await import('node:assert')).default;
const { MDIWidget } = await import('../pgwidgets_js/static/modules/MDIWidget.js');
const { Label } = await import('../pgwidgets_js/static/modules/Label.js');

const event = (target, x, y) => ({
    button: 0, target, x, y, clientX: x, clientY: y,
    preventDefault() {}, stopPropagation() {},
});
// Press on `target`, move the mouse, and release it.  `handler` is the
// element with the listener that a real event would bubble to.
const drag = (handler, target, dx, dy) => {
    for (const fn of handler.listeners.mousedown) fn(event(target, 50, 5));
    for (const fn of [...(docListeners.mousemove ?? [])]) {
        fn(event(target, 50 + dx, 5 + dy));
    }
    for (const fn of [...(docListeners.mouseup ?? [])]) fn(event(target, 0, 0));
};
// Click on a button of the title bar, with a mouse that isn't held still.
const click = (subwin, button) => {
    drag(subwin.titleBar, button, 1, 0);
    button.onclick();
};
const grip = (subwin, corner) => {
    const elt = subwin.get_element().childNodes.find(
        (c) => c.className.includes('mdi-grip-' + corner));
    return (dx, dy) => drag(elt, elt, dx, dy);
};
const geometry = (subwin) => {
    const e = subwin.get_element();
    return [e.offsetLeft, e.offsetTop, e.offsetWidth, e.offsetHeight];
};
const isRestore = (button) => button.innerHTML.split('<rect').length === 3;
// which buttons restore: minimize, maximize
const restores = (s) => [isRestore(s.minimizeButton), isRestore(s.maximizeButton)];
const isShown = (subwin) => subwin.child_container.style.display !== 'none';

const make = (n) => {
    const mdi = new MDIWidget();
    [mdi._viewport.style.width, mdi._viewport.style.height] =
        AREA.map((v) => v + 'px');
    const subwins = [];
    for (let i = 0; i < n; i++) {
        subwins.push(mdi.add_widget(new Label('x'), {
            title: 't', x: 10 + 20 * i, y: 30, width: 300, height: 200 }));
    }
    return [mdi, subwins];
};

// --- minimize and restore ---
{
    const [, [s]] = make(1);
    assert.deepEqual(restores(s), [false, false]);
    click(s, s.minimizeButton);
    assert.deepEqual(restores(s), [true, false]);
    assert.deepEqual(geometry(s), [0, AREA[1] - TITLE[1], ...TITLE]);
    assert.ok(!isShown(s));

    // moving it doesn't change where it will be restored
    drag(s.titleBar, s.titleText, 40, -50);
    assert.deepEqual(geometry(s), [40, AREA[1] - TITLE[1] - 50, ...TITLE]);
    click(s, s.minimizeButton);
    assert.deepEqual(restores(s), [false, false]);
    assert.deepEqual(geometry(s), [10, 30, 300, 200]);
    assert.ok(isShown(s));
}

// --- maximize and restore ---
{
    const [, [s]] = make(1);
    click(s, s.maximizeButton);
    assert.deepEqual(restores(s), [false, true]);
    const maximized = geometry(s);
    assert.ok(maximized[2] > 500 && maximized[3] > 400);
    // it stays in place
    drag(s.titleBar, s.titleText, 40, 50);
    assert.deepEqual(geometry(s), maximized);
    // by way of minimized
    click(s, s.minimizeButton);
    assert.deepEqual(restores(s), [true, false]);
    click(s, s.maximizeButton);
    assert.deepEqual(restores(s), [false, true]);
    assert.ok(isShown(s));
    click(s, s.maximizeButton);
    assert.deepEqual(restores(s), [false, false]);
    assert.deepEqual(geometry(s), [10, 30, 300, 200]);
}

// --- resizing makes it normal ---
for (const button of ['minimizeButton', 'maximizeButton']) {
    const [mdi, [s]] = make(1);
    click(s, s[button]);
    const before = geometry(s);
    // just a press doesn't
    grip(s, 'se')(0, 0);
    assert.ok(restores(s).includes(true));
    grip(s, 'se')(-20, 60);
    assert.deepEqual(restores(s), [false, false]);
    assert.ok(isShown(s));
    const after = [before[0], before[1], before[2] - 20, before[3] + 60];
    assert.deepEqual(geometry(s), after);
    // ... and that is the geometry to go back to
    click(s, s[button]);
    click(s, s[button]);
    assert.deepEqual(geometry(s), after);

    // by the program
    click(s, s[button]);
    mdi.resize_child(s.get_child(), 250, 150);
    assert.deepEqual(restores(s), [false, false]);
    assert.deepEqual(geometry(s), [after[0], after[1], 250, 150]);
}

// --- minimized sub-windows don't cover each other ---
{
    const [mdi, subwins] = make(5);
    for (const s of subwins) click(s, s.minimizeButton);
    const y = AREA[1] - TITLE[1];
    const places = () => subwins.map((s) => geometry(s).slice(0, 2));
    assert.deepEqual(places(), [
        [0, y], [182, y], [364, y], [0, y - TITLE[1]], [182, y - TITLE[1]]]);
    // the others close the gap, however one leaves the row
    click(subwins[1], subwins[1].minimizeButton);
    assert.deepEqual(places().filter((p, i) => i !== 1), [
        [0, y], [182, y], [364, y], [0, y - TITLE[1]]]);
    click(subwins[0], subwins[0].maximizeButton);
    assert.deepEqual(places().slice(2), [[0, y], [182, y], [364, y]]);
    // (now the last one)
    click(subwins[1], subwins[1].minimizeButton);
    assert.deepEqual(places()[1], [0, y - TITLE[1]]);
    mdi.close_child(subwins[2].get_child());
    assert.deepEqual([3, 4, 1].map((i) => places()[i]),
                     [[0, y], [182, y], [364, y]]);
    // one that was moved stays where it is, until it is minimized again
    drag(subwins[3].titleBar, subwins[3].titleText, 30, -200);
    assert.deepEqual([3, 4, 1].map((i) => places()[i]),
                     [[30, y - 200], [0, y], [182, y]]);
    click(subwins[4], subwins[4].minimizeButton);
    assert.deepEqual([3, 1].map((i) => places()[i]),
                     [[30, y - 200], [0, y]]);
    click(subwins[3], subwins[3].minimizeButton);
    click(subwins[3], subwins[3].minimizeButton);
    assert.deepEqual(places()[3], [182, y]);
}

// --- arranging all of them ---
{
    const [mdi, subwins] = make(3);
    for (const arrange of ['tile_windows', 'cascade_windows']) {
        click(subwins[0], subwins[0].minimizeButton);
        click(subwins[1], subwins[1].maximizeButton);
        mdi[arrange]();
        for (const s of subwins) {
            assert.deepEqual(restores(s), [false, false]);
            assert.ok(isShown(s));
        }
    }
}

// --- initial positions, before there is a layout ---
{
    const mdi = new MDIWidget();
    mdi.workspace.getBoundingClientRect = () => (
        { left: 0, top: 0, width: 0, height: 0 });
    const places = [0, 1, 2].map(() => geometry(
        mdi.add_widget(new Label('x'), { title: 't' })).slice(0, 2));
    assert.deepEqual(places, [[0, 0], [30, 30], [60, 60]]);
}

// --- shaded ---
{
    const [, [s]] = make(1);
    s.toggle_shade();
    click(s, s.maximizeButton);
    assert.ok(!s.get_element().classList.contains('mdi-shaded'));
    click(s, s.maximizeButton);
    assert.deepEqual(geometry(s), [10, 30, 300, 200]);
}

// --- by the content widget; only the user's changes fire the callback ---
{
    const [mdi, [s, other]] = make(2);
    const child = s.get_child();
    const log = [];
    mdi.add_callback('window-state', (_, c, state) => log.push([c, state]));
    const state = () => mdi.get_child_state(child);
    assert.equal(state(), 'normal');
    mdi.set_child_state(child, 'maximized');
    assert.equal(state(), 'maximized');
    assert.deepEqual(geometry(s), [0, 0, AREA[0] - 5, AREA[1] - 5]);
    mdi.set_child_state(child, 'minimized');
    assert.equal(state(), 'minimized');
    assert.ok(!isShown(s));
    mdi.set_child_state(child, 'normal');
    assert.equal(state(), 'normal');
    assert.deepEqual(geometry(s), [10, 30, 300, 200]);
    mdi.tile_windows();
    assert.equal(state(), 'normal');
    assert.deepEqual(log, []);

    click(s, s.maximizeButton);
    click(s, s.minimizeButton);
    click(s, s.minimizeButton);
    grip(s, 'se')(10, 10);      // (it is normal already)
    click(s, s.maximizeButton);
    grip(s, 'se')(10, 10);
    assert.deepEqual(log.map(([c]) => c === child), Array(5).fill(true));
    assert.deepEqual(log.map(([, st]) => st), [
        'maximized', 'minimized', 'normal', 'maximized', 'normal']);

    mdi.lower_child(other.get_child());
    assert.equal(mdi.get_index(), 0);
    mdi.lower_child(child);
    assert.equal(mdi.get_index(), 1);
}

// --- initial state ---
{
    const mdi = new MDIWidget();
    [mdi._viewport.style.width, mdi._viewport.style.height] =
        AREA.map((v) => v + 'px');
    for (const state of ['maximized', 'minimized']) {
        const s = mdi.add_widget(new Label('x'), {
            x: 10, y: 30, width: 300, height: 200, state: state });
        assert.equal(s.get_window_state(), state);
        s.set_window_state('normal');
        assert.deepEqual(geometry(s), [10, 30, 300, 200]);
    }
}

console.log('all passed');
