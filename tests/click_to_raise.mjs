// Exercise raising windows (MDI sub-windows, TopLevels, Dialogs) by a
// press inside them, under node, with a minimal fake DOM.
// Run via tests/test_click_to_raise.py, or directly:
//   node tests/click_to_raise.mjs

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
        this.rect = { left: 0, top: 0, width: 0, height: 0 };
        const el = this;
        this.classList = {
            add(...names) { for (const n of names) el._classes().add(n); el._sync(); },
            remove(...names) { for (const n of names) el._classes().delete(n); el._sync(); },
            contains(n) { return el._classes().has(n); },
        };
    }
    _classes() { return new Set(this.className.split(/\s+/).filter(x => x)); }
    _sync() {}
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
    getBoundingClientRect() {
        const r = this.rect;
        return { ...r, right: r.left + r.width, bottom: r.top + r.height };
    }
}

const documentElement = new FakeElement('html');
const body = new FakeElement('body');
documentElement.appendChild(body);
const docListeners = {};
globalThis.document = {
    body, documentElement,
    createElement: (tag) => new FakeElement(tag),
    addEventListener(type, fn) { (docListeners[type] ??= []).push(fn); },
    removeEventListener() {},
};
globalThis.window = globalThis;
globalThis.ResizeObserver = class { observe() {} disconnect() {} unobserve() {} };
globalThis.IntersectionObserver = globalThis.ResizeObserver;
globalThis.MutationObserver = globalThis.ResizeObserver;

const assert = (await import('node:assert')).default;
const { TopLevel } = await import('../pgwidgets_js/static/modules/TopLevel.js');
const { Dialog } = await import('../pgwidgets_js/static/modules/Dialog.js');
const { MDIWidget } = await import('../pgwidgets_js/static/modules/MDIWidget.js');
const { Label } = await import('../pgwidgets_js/static/modules/Label.js');

globalThis.requestAnimationFrame = () => 0;

// Press on `target`, inside the window whose outer element is `win`.
const press = (win, target) => {
    for (const fn of win.listeners.pointerdown) fn({ button: 0, target });
};
const z = (w) => parseInt(w.get_element().style.zIndex, 10) || 0;

// --- MDI sub-windows ---
{
    const mdi = new MDIWidget();
    const kids = [new Label('a'), new Label('b')];
    const [a, b] = kids.map((k) => mdi.add_widget(k, { title: 't' }));
    const switches = [];
    mdi.add_callback('page-switch', (w, child) => switches.push(child));

    press(a.get_element(), kids[0].get_element());
    assert.equal(mdi.get_index(), 0);
    assert.deepEqual(switches, [kids[0]]);

    // already on top: nothing happens
    press(a.get_element(), kids[0].get_element());
    assert.equal(switches.length, 1);

    // the lower button doesn't raise
    press(b.get_element(), b.lowerButton);
    assert.equal(mdi.get_index(), 0);
    assert.equal(switches.length, 1);
}

// --- TopLevels ---
{
    const [a, b] = [0, 1].map(() => {
        const t = new TopLevel({ title: 't', lowerable: true });
        body.appendChild(t.get_element());
        return t;
    });
    press(a.get_element(), a.get_element());
    assert.ok(z(a) > z(b));
    press(b.get_element(), b._lowerButton);
    assert.ok(z(a) > z(b));

    // an open popup menu stays above
    const menu = new FakeElement('div');
    menu.style.zIndex = '1000000';
    body.appendChild(menu);
    press(b.get_element(), b.get_element());
    assert.ok(z(b) > z(a));
    assert.ok(z(b) < 1000000);

    // a modal dialog keeps the z-index of the stylesheet; others raise
    const modal = new Dialog('m', [], { modal: true });
    const plain = new Dialog('p', []);
    body.appendChild(modal.get_element());
    body.appendChild(plain.get_element());
    press(modal.get_element(), modal.get_element());
    modal.raise_();
    assert.ok(!modal.get_element().style.zIndex);
    press(plain.get_element(), plain.get_element());
    assert.ok(z(plain) > z(b));
}

console.log('all passed');
