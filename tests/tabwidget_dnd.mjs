// Exercise TabWidget tab moves (reorder, move between widgets, detach)
// under node, with a minimal fake DOM.
// Run via tests/test_tabwidget_dnd.py, or directly:
//   node tests/tabwidget_dnd.mjs
//
// The fake DOM only does what TabWidget needs: a tree of elements,
// classes, listeners and bounding boxes.  Drags are simulated by calling
// the handlers the way the browser does: dragstart on the tab button,
// dragover/drop on the target (bubbling up to the document), dragend.

// --- fake DOM ---
class FakeElement {
    constructor(tag) {
        this.tagName = tag.toUpperCase();
        this.childNodes = [];
        this.parentNode = null;
        this.style = {};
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
        const tag = sel.toUpperCase();
        for (let n = this; n; n = n.parentNode) if (n.tagName === tag) return n;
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
globalThis.requestAnimationFrame = (fn) => 0;
globalThis.cancelAnimationFrame = () => {};
globalThis.getComputedStyle = () => ({});

// dispatch an event at `target`, bubbling up the tree and then to the
// document, as the browser does
function dispatch(type, target, props = {}) {
    let stopped = false, prevented = false;
    const ev = {
        type, target, ...props,
        dataTransfer: props.dataTransfer,
        preventDefault() { prevented = true; },
        stopPropagation() { stopped = true; },
    };
    for (let n = target; n && !stopped; n = n.parentNode) {
        for (const fn of (n.listeners[type] ?? [])) fn(ev);
    }
    if (!stopped) for (const fn of (docListeners[type] ?? [])) fn(ev);
    return prevented;
}

function makeDataTransfer() {
    const data = {};
    return { effectAllowed: 'none', dropEffect: 'none',
             setData(t, v) { data[t] = v; }, getData(t) { return data[t] ?? ''; },
             data };
}

// --- harness ---
const { TabWidget } = await import('../pgwidgets_js/static/modules/TabWidget.js');
const { Widget } = await import('../pgwidgets_js/static/modules/Widget.js');

let failures = 0;
function check(name, cond, extra) {
    if (cond) { console.log(`  ok   ${name}`); }
    else { failures++; console.log(`  FAIL ${name}`, extra ?? ''); }
}
function eq(name, a, b) {
    check(name, JSON.stringify(a) === JSON.stringify(b),
          `\n     got      ${JSON.stringify(a)}\n     expected ${JSON.stringify(b)}`);
}

class Leaf extends Widget {
    constructor(name) {
        super();
        this.name = name;
        this.element = document.createElement('div');
    }
}

function make(prefix, opts, n = 3) {
    const tw = new TabWidget({ tab_position: 'top', ...opts });
    body.appendChild(tw.get_element());
    for (let i = 0; i < n; i++) {
        tw.add_widget(new Leaf(`${prefix}${i}`), { title: `${prefix}${i}` });
    }
    layout(tw);
    return tw;
}

// lay the tab buttons out in a row, 100px apart
function layout(tw) {
    tw.tabs.forEach((id, i) => {
        tw.tab_info.get(id).tabButton.rect =
            { left: i * 100, top: 0, width: 100, height: 20 };
    });
}

function titles(tw) {
    return tw.tabs.map(id => tw.tab_info.get(id).title);
}
function headerTitles(tw) {
    return tw.tabHeader.childNodes.map(b => b.textContent);
}
function childNames(tw) {
    return tw.children.map(c => c.name);
}
function record(tw, action) {
    const got = [];
    tw.add_callback(action, (w, ...args) => got.push(args));
    return got;
}

// drag tab `idx` of `src` and drop it on `target` at x (an element);
// returns whether the drop target took it
function drag(src, idx, target, x = 0) {
    const btn = src.tab_info.get(src.tabs[idx]).tabButton;
    const dt = makeDataTransfer();
    dispatch('dragstart', btn, { dataTransfer: dt });
    const over = dispatch('dragover', target, { dataTransfer: dt, clientX: x, clientY: 5 });
    if (over) {
        dispatch('drop', target, { dataTransfer: dt, clientX: x, clientY: 5,
                                   pageX: 300, pageY: 200 });
    }
    dispatch('dragend', btn, { dataTransfer: dt });
    return over;
}

// --- tests ---
console.log('insert_widget');
{
    const tw = make('a', {});
    tw.insert_widget(1, new Leaf('x'), { title: 'x' });
    eq('tab order', titles(tw), ['a0', 'x', 'a1', 'a2']);
    eq('header order', headerTitles(tw), ['a0', 'x', 'a1', 'a2']);
    eq('children order', childNames(tw), ['a0', 'x', 'a1', 'a2']);
    eq('first tab still current', tw.get_index(), 0);
    tw.insert_widget(-1, new Leaf('y'), { title: 'y' });
    eq('-1 appends', titles(tw), ['a0', 'x', 'a1', 'a2', 'y']);
}

console.log('removing a tab that is not current');
{
    const tw = make('a', {});
    tw.remove(tw.index_to_widget(2));
    eq('removed', titles(tw), ['a0', 'a1']);
    eq('current unchanged', tw.get_index(), 0);
}

console.log('move_tab');
{
    const tw = make('a', {});
    tw.move_tab(tw.index_to_widget(0), 2);
    eq('tab order', titles(tw), ['a1', 'a2', 'a0']);
    eq('header order', headerTitles(tw), ['a1', 'a2', 'a0']);
    eq('children order', childNames(tw), ['a1', 'a2', 'a0']);
    eq('moved tab is current', tw.get_index(), 2);
}

console.log('move_tab_from');
{
    const a = make('a', {}), b = make('b', {});
    const child = a.index_to_widget(1);
    b.move_tab_from(a, child, 1);
    eq('src', titles(a), ['a0', 'a2']);
    eq('dst', titles(b), ['b0', 'a1', 'b1', 'b2']);
    eq('dst children', childNames(b), ['b0', 'a1', 'b1', 'b2']);
    eq('moved tab is current', b.get_index(), 1);
    check('content shown', child.get_element().parentNode === b.tabContentContainer);
}

console.log('drag to reorder');
{
    const tw = make('a', { reorderable: true });
    const got = record(tw, 'page-reorder');
    // drop tab 0 on the right half of tab 2 -> after it
    check('accepted', drag(tw, 0, tw.tabHeader, 260));
    eq('order', titles(tw), ['a1', 'a2', 'a0']);
    eq('callback', got.map(([c, i]) => [c.name, i]), [['a0', 2]]);
    layout(tw);
    // drop tab 2 on the left half of tab 0 -> first
    drag(tw, 2, tw.tabHeader, 10);
    eq('order', titles(tw), ['a0', 'a1', 'a2']);
}

console.log('not reorderable');
{
    const tw = make('a', { movable: true });
    check('refused', !drag(tw, 0, tw.tabHeader, 260));
    eq('order', titles(tw), ['a0', 'a1', 'a2']);
}

console.log('drag between widgets of a group');
{
    const a = make('a', { movable: true, group: 1 });
    const b = make('b', { movable: true, group: 1 });
    const got = record(b, 'page-move');
    const switched = record(b, 'page-switch');
    check('accepted on tab bar', drag(a, 1, b.tabHeader, 130));
    eq('src', titles(a), ['a0', 'a2']);
    eq('dst', titles(b), ['b0', 'a1', 'b1', 'b2']);
    eq('page-move', got.map(([s, c, i]) => [s === a, c.name, i]), [[true, 'a1', 1]]);
    eq('page-switch', switched.map(([c, i]) => [c.name, i]), [['a1', 1]]);
    // a drop on the page area appends
    check('accepted on page', drag(a, 0, b.tabContentContainer));
    eq('appended', titles(b), ['b0', 'a1', 'b1', 'b2', 'a0']);
}

console.log('refused between widgets');
{
    const a = make('a', { movable: true, group: 1 });
    const other = make('c', { movable: true, group: 2 });
    check('other group', !drag(a, 0, other.tabHeader, 10));
    const fixed = make('d', { movable: false, group: 1 });
    check('dst not movable', !drag(a, 0, fixed.tabHeader, 10));
    const src = make('e', { reorderable: true, detachable: true, group: 1 });
    check('src not movable', !drag(src, 0, a.tabHeader, 10));
    eq('unchanged', titles(a), ['a0', 'a1', 'a2']);
    // a tab can't go into a widget inside of itself
    const inner = new TabWidget({ movable: true, group: 1 });
    inner.add_widget(new Leaf('i0'), { title: 'i0' });
    a.add_widget(inner, { title: 'inner' });
    check('not into itself', !drag(a, 3, inner.tabHeader, 10));
    eq('still there', titles(a), ['a0', 'a1', 'a2', 'inner']);
}

console.log('a refused drop falls through to an enclosing widget');
{
    const outer = make('o', { movable: true, group: 1 });
    const inner = new TabWidget({ movable: true, group: 2 });
    inner.add_widget(new Leaf('i0'), { title: 'i0' });
    outer.add_widget(inner, { title: 'inner' });
    outer.set_index(3);
    const a = make('a', { movable: true, group: 1 });
    check('outer took it', drag(a, 0, inner.tabContentContainer));
    eq('outer', titles(outer), ['o0', 'o1', 'o2', 'inner', 'a0']);
    eq('inner', titles(inner), ['i0']);
}

console.log('detach');
{
    const a = make('a', { movable: true, detachable: true, group: 1 });
    check('refused without a listener', !drag(a, 0, body));
    const got = record(a, 'page-detach');
    check('accepted with a listener', drag(a, 1, body));
    eq('callback', got.map(([c, x, y]) => [c.name, x, y]), [['a1', 300, 200]]);
    eq('tab is left for the handler', titles(a), ['a0', 'a1', 'a2']);
    const b = make('b', { movable: true, detachable: false, group: 1 });
    record(b, 'page-detach');
    check('not detachable', !drag(b, 0, body));
}

console.log('set_tab_title');
{
    const a = make('a', { closable: true, movable: true, group: 1 });
    const child = a.index_to_widget(1);
    const closeButton = a.tab_info.get(a.tabs[1]).closeButton;
    a.set_tab_title(child, 'renamed');
    eq('title', titles(a), ['a0', 'renamed', 'a2']);
    eq('header', headerTitles(a), ['a0', 'renamed', 'a2']);
    const btn = a.tab_info.get(a.tabs[1]).tabButton;
    check('keeps its close button', btn.childNodes.includes(closeButton));
    a.set_tab_title(new Leaf('z'), 'nothing');
    eq('a child that is not a tab: no change', titles(a), ['a0', 'renamed', 'a2']);
    // the new title goes with the tab to another widget
    const b = make('b', { movable: true, group: 1 }, 1);
    b.move_tab_from(a, child, -1);
    eq('moved with its new title', titles(b), ['b0', 'renamed']);
}

if (failures) {
    console.log(`${failures} failure(s)`);
    process.exit(1);
}
console.log('all passed');
