// Exercise scrolling a ToolBar that is too small for its contents, under
// node, with a minimal fake DOM.
// Run via tests/test_toolbar_scroll.py, or directly:
//   node tests/toolbar_scroll.mjs

// sizes in pixels, along the toolbar
const ITEM = 50, BUTTON = 14;

// --- fake DOM ---
class FakeElement {
    constructor(tag) {
        this.tagName = tag.toUpperCase();
        this.childNodes = [];
        this.parentNode = null;
        this.style = { setProperty(k, v) { this[k] = v; } };
        this.listeners = {};
        this.className = '';
        this.length = 0;    // size of a toolbar, set by the tests
        this.pos = 0;
        const names = () => this.className.split(/\s+/).filter((x) => x);
        const set = (list) => { this.className = [...new Set(list)].join(' '); };
        this.classList = {
            add: (...a) => set([...names(), ...a]),
            remove: (...a) => set(names().filter((x) => !a.includes(x))),
            contains: (n) => names().includes(n),
        };
    }
    setAttribute() {}
    appendChild(c) {
        c.parentNode?.removeChild(c);
        this.childNodes.push(c);
        c.parentNode = this;
        return c;
    }
    removeChild(c) {
        this.childNodes.splice(this.childNodes.indexOf(c), 1);
        c.parentNode = null;
        return c;
    }
    addEventListener(type, fn) { (this.listeners[type] ??= []).push(fn); }
    removeEventListener() {}
    querySelectorAll() { return []; }
    fire(type, props = {}) {
        const e = { type, target: this, used: false, deltaX: 0, deltaY: 0,
                    deltaMode: 0, preventDefault() { this.used = true; },
                    stopPropagation() {}, ...props };
        for (const fn of this.listeners[type] ?? []) fn(e);
        return e.used;
    }
    // layout: a toolbar has a given length, and its strip gets what the
    // visible buttons leave
    get clientLength() {
        if (!this.classList.contains('toolbar-strip')) return this.length;
        const buttons = this.parentNode.childNodes.filter(
            (c) => c !== this && c.style.display !== 'none');
        return this.parentNode.length - BUTTON * buttons.length;
    }
    get scrollLength() {
        return Math.max(this.clientLength, ITEM * this.childNodes.length);
    }
    get clientWidth() { return this.clientLength; }
    get clientHeight() { return this.clientLength; }
    get scrollWidth() { return this.scrollLength; }
    get scrollHeight() { return this.scrollLength; }
    get scrollLeft() { return this.pos; }
    get scrollTop() { return this.pos; }
    scrollBy({ left, top }) {
        // only along the toolbar
        const vertical = this.parentNode.classList.contains('vertical');
        const px = vertical ? top : left;
        this.pos = Math.max(0, Math.min(
            this.pos + px, this.scrollLength - this.clientLength));
        this.fire('scroll');
    }
}

globalThis.document = {
    body: new FakeElement('body'),
    documentElement: new FakeElement('html'),
    createElement: (tag) => new FakeElement(tag),
    addEventListener() {},
    removeEventListener() {},
};
globalThis.window = globalThis;
globalThis.getComputedStyle = () => ({});
const observed = new Set();
globalThis.ResizeObserver = class {
    observe(e) { observed.add(e); }
    unobserve(e) { observed.delete(e); }
    disconnect() {}
};
globalThis.IntersectionObserver = globalThis.ResizeObserver;
globalThis.MutationObserver = class { observe() {} disconnect() {} };
globalThis.requestAnimationFrame = () => 0;

const assert = (await import('node:assert')).default;
const { ToolBar } = await import('../pgwidgets_js/static/modules/ToolBar.js');
const { Menu } = await import('../pgwidgets_js/static/modules/Menu.js');
const { Label } = await import('../pgwidgets_js/static/modules/Label.js');

// what the buttons look like: 'hidden', 'disabled' or 'enabled'
const buttons = (bar) => bar._scrollButtons.map((b) => (
    b.style.display === 'none' ? 'hidden' :
    b.classList.contains('disabled') ? 'disabled' : 'enabled'));

for (const orientation of ['horizontal', 'vertical']) {
    const bar = new ToolBar({ orientation });
    const elt = bar.get_element();
    elt.length = 300;
    const items = [];
    for (let i = 0; i < 6; i++) {
        items.push(new Label('x'));
        bar.add_widget(items[i]);
    }

    // it fits exactly: no buttons, and the wheel is for the contents
    assert.deepEqual(buttons(bar), ['hidden', 'hidden']);
    assert.equal(elt.fire('wheel', { deltaY: 100 }), false);

    // too many items
    bar.add_separator();
    bar.add_spacer();
    assert.deepEqual(buttons(bar), ['disabled', 'enabled']);
    const [start, end] = bar._scrollButtons;
    const max = 8 * ITEM - (300 - 2 * BUTTON);

    // clicks go to the end, and back
    bar._strip.scrollBy({ left: 10, top: 10 });
    assert.deepEqual(buttons(bar), ['enabled', 'enabled']);
    end.fire('click');
    assert.equal(bar._strip.pos, max);
    assert.deepEqual(buttons(bar), ['enabled', 'disabled']);
    start.fire('click');
    assert.equal(bar._strip.pos, 0);
    assert.deepEqual(buttons(bar), ['disabled', 'enabled']);

    // the wheel, in either direction, in pixels or lines
    assert.equal(elt.fire('wheel', { deltaY: 20 }), true);
    assert.equal(bar._strip.pos, 20);
    elt.fire('wheel', { deltaX: -5 });
    assert.equal(bar._strip.pos, 15);
    elt.fire('wheel', { deltaY: 1, deltaMode: 1 });
    assert.equal(bar._strip.pos, 45);
    // this zooms the page
    assert.equal(elt.fire('wheel', { deltaY: 20, ctrlKey: true }), false);
    assert.equal(bar._strip.pos, 45);

    // removing items removes the need for the buttons
    bar.remove(items[0]);
    assert.ok(!observed.has(items[0].get_element()));
    assert.deepEqual(buttons(bar).includes('hidden'), false);
    bar.remove(items[1]);
    assert.deepEqual(buttons(bar), ['hidden', 'hidden']);
    assert.equal(bar.num_children(), 4);

    // and so does more space
    elt.length = 200;
    bar._syncScrollButtons();
    assert.notDeepEqual(buttons(bar), ['hidden', 'hidden']);
    elt.length = 301;
    bar._syncScrollButtons();
    assert.deepEqual(buttons(bar), ['hidden', 'hidden']);

    bar.remove_all(true);
    bar.destroy();
    // a late call does nothing
    bar._syncScrollButtons();
}

// the menu of an action isn't cut off by the toolbar: while it is open, it
// is in the body, at the action
{
    const bar = new ToolBar();
    const menu = new Menu();
    const action = bar.add_action({ text: 'x', menu });
    const elt = action.get_element(), menu_elt = menu.get_element();
    const { body } = document;
    elt.getBoundingClientRect = () => ({ left: 30, bottom: 25 });
    elt.contains = (e) => e === elt;
    menu_elt.contains = (e) => e === item;
    const item = { closest: () => item, click() { this.clicked = true; } };

    assert.equal(menu_elt.style.display, 'none');
    elt.fire('mousedown');
    assert.equal(menu_elt.parentNode, body);
    assert.equal(menu_elt.style.display, '');
    assert.deepEqual([menu_elt.style.position, menu_elt.style.left,
                      menu_elt.style.top], ['fixed', '30px', '25px']);
    // a press in the menu leaves it open, and releasing on an item chooses it
    action._onDocumentMouseDown({ target: item });
    assert.equal(menu_elt.parentNode, body);
    action._onDocumentMouseUp({ target: item });
    assert.ok(item.clicked);
    menu_elt.fire('menuaction-select');
    assert.equal(menu_elt.parentNode, elt);
    assert.equal(menu_elt.style.display, 'none');

    // a press elsewhere closes it, and so does removing the action
    elt.fire('mousedown');
    action._onDocumentMouseDown({ target: body });
    assert.equal(menu_elt.parentNode, elt);
    elt.fire('mousedown');
    bar.remove(action, true);
    assert.equal(menu_elt.parentNode, elt);
}

console.log('all passed');
