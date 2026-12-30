// Exercise the state of controls and boxes (groups, limits, items, cells)
// under node, with a minimal fake DOM.
// Run via tests/test_controls_state.py, or directly:
//   node tests/controls_state.mjs

// --- fake DOM ---
class FakeElement {
    constructor(tag) {
        this.tagName = tag.toUpperCase();
        this.childNodes = [];
        this.parentNode = null;
        this.style = { setProperty(k, v) { this[k] = v; } };
        this.listeners = {};
        this.value = '';
        const names = new Set();
        this.classList = {
            add: (...a) => a.forEach((x) => names.add(x)),
            remove: (...a) => a.forEach((x) => names.delete(x)),
            contains: (n) => names.has(n),
        };
    }
    setAttribute() {}
    insertBefore(c, ref) {
        c.parentNode?.removeChild(c);
        const i = ref ? this.childNodes.indexOf(ref) : this.childNodes.length;
        this.childNodes.splice(i, 0, c);
        c.parentNode = this;
        return c;
    }
    appendChild(c) { return this.insertBefore(c, null); }
    removeChild(c) {
        this.childNodes.splice(this.childNodes.indexOf(c), 1);
        c.parentNode = null;
        return c;
    }
    addEventListener(type, fn) { (this.listeners[type] ??= []).push(fn); }
    removeEventListener() {}
    querySelectorAll() { return []; }
    querySelector(sel) {
        for (const c of this.childNodes) {
            if (c.className === sel.slice(1)) return c;
            const found = c.querySelector(sel);
            if (found) return found;
        }
        return null;
    }
    fire(type, props = {}) {
        const e = { type, target: this, preventDefault() {},
                    stopPropagation() {}, ...props };
        for (const fn of this.listeners[type] ?? []) fn(e);
    }
}

globalThis.document = {
    body: new FakeElement('body'),
    documentElement: new FakeElement('html'),
    createElement: (tag) => new FakeElement(tag),
    createElementNS: (ns, tag) => new FakeElement(tag),
    addEventListener() {},
    removeEventListener() {},
};
globalThis.window = globalThis;
globalThis.getComputedStyle = () => ({});
globalThis.ResizeObserver = class {
    observe() {} unobserve() {} disconnect() {}
};
globalThis.IntersectionObserver = globalThis.ResizeObserver;
globalThis.MutationObserver = globalThis.ResizeObserver;
globalThis.requestAnimationFrame = () => 0;

const assert = (await import('node:assert')).default;
const load = async (name) => (
    await import(`../pgwidgets_js/static/modules/${name}.js`))[name];
const { TextEntry } = await import(
    '../pgwidgets_js/static/modules/TextEntry.js');
const { Expander } = await import('../pgwidgets_js/static/modules/Expander.js');
const { TopLevel } = await import(
    '../pgwidgets_js/static/modules/TopLevel.js');
const [RadioButton, SpinBox, Dial, ComboBox, TextEntrySet, HBox, GridBox,
       Label] = await Promise.all(
    ['RadioButton', 'SpinBox', 'Dial', 'ComboBox', 'TextEntrySet', 'HBox',
     'GridBox', 'Label'].map((name) => (
        name === 'HBox' ?
            import('../pgwidgets_js/static/modules/Box.js').then(
                (m) => m.HBox) : load(name))));

// --- RadioButton: only the user's changes are reported, for both buttons
{
    const a = new RadioButton('a');
    const b = new RadioButton('b', { group: a });
    const log = [];
    a.add_callback('activated', (w, state) => log.push(['a', state]));
    b.add_callback('activated', (w, state) => log.push(['b', state]));
    a.set_state(true);
    b.set_state(true);
    a.set_state(true);
    assert.deepEqual([a.get_state(), b.get_state()], [true, false]);
    assert.deepEqual(log, []);
    b.element.fire('click');
    assert.deepEqual(log, [['a', false], ['b', true]]);
    b.element.fire('click');
    assert.equal(log.length, 2);
}

// --- SpinBox
{
    const w = new SpinBox({ dtype: 'float', min: 0, max: 10, step: 0.1,
                            value: 7 });
    const log = [];
    w.add_callback('activated', (_, val) => log.push(val));
    for (let i = 0; i < 4; i++) w.upButton.fire('click');
    assert.deepEqual(log, [7.1, 7.2, 7.3, 7.4]);
    assert.equal(w.input.value, '7.4');

    // ENTER, then losing the focus
    w.input.value = '3';
    w.input.fire('keydown', { key: 'Enter' });
    w.input.fire('change');
    assert.deepEqual(log.slice(4), [3]);

    // a whole step doesn't hide the decimals
    w.set_limits(0, 10, 2);
    w.set_value(2.5);
    assert.equal(w.input.value, '2.5');
    w.set_value(1 / 3);
    assert.equal(w.input.value, '0.33');
    w.set_value(4);
    assert.equal(w.input.value, '4');
    // no step given: it is kept
    w.set_limits(0, 20, null);
    assert.equal(w.incrval, 2);

    assert.equal(new SpinBox({ max: 10, value: 50 }).get_value(), 10);
    const big = new SpinBox({ max: 1e15, value: 123456789012345 - 1 });
    big.upButton.fire('click');
    assert.equal(big.get_value(), 123456789012345);
}

// --- Dial
{
    const w = new Dial({ max: 20 });
    assert.equal(w.get_value(), 20);
    w.set_value(-5);
    assert.equal(w.get_value(), 0);

    // turned by the user
    const log = [];
    w.add_callback('activated', (_, val) => log.push(val));
    const key = (name, props = {}) => {
        w.element.fire('keydown', { key: name, ...props });
        return log.splice(0);
    };
    const wheel = (deltaY) => {
        w._svg.fire('wheel', { deltaY });
        return log.splice(0);
    };
    assert.deepEqual(key('ArrowUp'), [1]);
    assert.deepEqual(key('ArrowRight'), [2]);
    assert.deepEqual(key('PageUp'), [12]);
    assert.deepEqual(key('PageUp'), [20]);
    assert.deepEqual(key('ArrowUp'), []);       // no wrap
    assert.deepEqual(wheel(-1), []);
    assert.deepEqual(wheel(1), [19]);
    assert.deepEqual(wheel(0), []);
    assert.deepEqual(key('Home'), [0]);
    assert.deepEqual(key('ArrowDown'), []);
    w.set_wrap(true);
    assert.deepEqual(key('ArrowDown'), [20]);
    assert.deepEqual(wheel(-1), [0]);
    assert.deepEqual(key('End'), [20]);
    assert.deepEqual(key('ArrowLeft'), [19]);
    assert.deepEqual(key('PageDown'), [9]);
    assert.deepEqual(key('PageDown'), [0]);
    assert.deepEqual(key('x'), []);
    assert.deepEqual(key('ArrowUp', { ctrlKey: true }), []);
    w.set_enabled(false);
    assert.deepEqual(key('ArrowUp'), []);

    const f = new Dial({ dtype: 'float', max: 1, step: 0.1, value: 0,
                         wrap: true });
    for (let i = 0; i < 3; i++) f.element.fire('keydown', { key: 'ArrowUp' });
    assert.equal(f.get_value(), 0.3);
}

// --- Dial: turned with the mouse
{
    const w = new Dial({ value: 0, step: 5 });
    w._svg.getBoundingClientRect = () => (
        { left: 0, top: 0, width: 200, height: 200 });
    const log = [];
    w.add_callback('activated', (_, val) => log.push(val));
    // the mouse at a part of the range
    const at = (frac) => {
        const rad = w._angleOf(frac);
        return { clientX: 100 + 50 * Math.sin(rad),
                 clientY: 100 - 50 * Math.cos(rad), preventDefault() {} };
    };
    w.element.focus = () => {};
    const drag = (...fracs) => {
        w._svg.fire('mousedown', at(fracs[0]));
        for (const frac of fracs.slice(1)) w._onMouseMove(at(frac));
        const before = log.length;
        w._onMouseUp(at(fracs.at(-1)));
        return [log.splice(0), before];
    };
    assert.deepEqual(drag(0.21, 0.52), [[50], 0]);
    assert.deepEqual(drag(0.51), [[], 0]);      // no change
    w.set_tracking(true);
    assert.deepEqual(drag(0.21, 0.22, 0.52), [[20, 50], 2]);
    w.set_tracking(false);
    // the steps are from the minimum, but the maximum can be reached
    w.set_limits(5, 28, 10);
    assert.deepEqual(drag(0.4), [[15], 0]);
    assert.deepEqual(drag(0.99), [[28], 0]);

    // all the way around
    w.set_limits(0, 360, 1);
    w.set_wrap(true);
    assert.deepEqual(drag(0.25), [[90], 0]);
    assert.deepEqual([90, 180].map((v) => {
        const e = at(v / 360);
        return [Math.round(e.clientX), Math.round(e.clientY)];
    }), [[50, 100], [100, 50]]);
}

// --- Dial: marks, and where the value is shown
{
    const w = new Dial({ value: 0, max: 5, show_value: true,
                         show_value_position: 'k',
                         marks: [[0, 'U'], [1, 'B'], 2, [5, 'I'], [9, 'x']] });
    const labels = () => w._ticks.childNodes.filter(
        (n) => n.tagName === 'TEXT').map((n) => n.textContent);
    assert.deepEqual(labels(), ['U', 'B', '2', 'I']);
    assert.equal(w._valueText.textContent, '0');
    assert.ok(w._scale < 1);
    w.set_value(3);
    assert.equal(w.get_value(), 3);
    w.set_marks(null);
    assert.deepEqual(labels(), []);
    assert.equal(w._ticks.childNodes.length, 6);
    assert.equal(w._scale, 1);
    for (const [pos, over, corner] of [
        ['none', false, false], ['top', true, false], ['knob', true, false],
        ['bottom', true, false], ['ur', false, true]]) {
        w.set_value_position(pos);
        assert.equal(w._valueText.style.display !== 'none', over);
        assert.equal(w._valueLabel.style.display !== 'none', corner);
    }

    const m = new Dial({ value: 0, max: 8, marks_only: true,
                         marks: [[1, 'U'], [2, 'B'], [6, 'V']] });
    const log = [];
    m.add_callback('activated', (_, val) => log.push(val));
    const key = (name) => m.element.fire('keydown', { key: name });
    assert.equal(m.get_value(), 1);
    assert.equal(m._valueText.textContent, 'U');
    for (const name of ['ArrowUp', 'ArrowUp', 'ArrowUp', 'Home', 'End']) {
        key(name);
    }
    assert.deepEqual(log.splice(0), [2, 6, 1, 6]);
    m.set_wrap(true);
    key('ArrowUp');
    assert.deepEqual(log.splice(0), [1]);
    m.set_value(5);
    assert.equal(m.get_value(), 6);
    assert.equal(m._nearestStop([1, 2, 6], 8, 8), 0);
    assert.equal(m._nearestStop([1, 2, 6], 8), 2);

    // the text grows with the dial, up to a limit, but never gets smaller
    // than normal
    const pixels = (side) => {
        m._svg.clientWidth = m._svg.clientHeight = side;
        m._layout();
        return [m._knobFontSize, m._fontSize].map(
            (size) => Math.round(size * side) / 100);
    };
    assert.deepEqual([50, 120, 240, 2000].map(pixels),
                     [[11, 11], [11, 11], [22, 17.6], [27.5, 22]]);
    // a long value has to fit
    w._svg.clientWidth = w._svg.clientHeight = 200;
    w.set_value_position('knob');
    const size = () => parseFloat(w._valueText.style.fontSize);
    w._layout();
    const normal = size();
    w.set_decimals(6);
    assert.ok(size() < normal);
}

// --- ComboBox
{
    const w = new ComboBox();
    for (const text of ['a', 'b', 'c']) w.append_text(text);
    w.set_index(1);
    w.delete_alpha('b');
    assert.deepEqual([w.get_text(), w.get_index()], ['c', 1]);
    w.delete_alpha('a');
    assert.deepEqual([w.get_text(), w._selectedIdx], ['c', 0]);
    w.delete_alpha('c');
    assert.deepEqual([w.get_text(), w.get_index()], ['', -1]);
    w.append_text('z');
    assert.deepEqual([w.get_text(), w.get_index()], ['z', 0]);
    w.insert_alpha('b');
    assert.deepEqual([w.get_text(), w._selectedIdx], ['z', 1]);

    const e = new ComboBox({ editable: true });
    e.append_text('a');
    e.append_text('b');
    e.delete_alpha('a');
    assert.deepEqual([e.get_text(), e.get_index()], ['a', -1]);
}

// --- the font goes to the entry
{
    const w = new TextEntrySet('hello');
    w.set_font('Courier', 16);
    assert.equal(w._input.style.fontFamily, 'Courier');
    assert.equal(w._input.style.fontSize, '16pt');

    const TextArea = await load('TextArea');
    const t = new TextArea('hello');
    t.set_font('Courier', 16);
    assert.equal(t._textarea.style.fontFamily, 'Courier');
    assert.equal(t._textarea.style.fontSize, '16pt');
}

// --- boxes
{
    const [a, b, c] = ['a', 'b', 'c'].map((text) => new Label(text));
    const box = new HBox();
    box.add_widget(a);
    box.insert_widget(-1, b);
    box.insert_widget(0, c);
    assert.deepEqual(box.children, [c, a, b]);
}
{
    const [a, b, c] = ['a', 'b', 'c'].map((text) => new Label(text));
    const grid = new GridBox({ rows: 2, columns: 2 });
    grid.add_widget(a, 0, 0);
    grid.add_widget(b, 1, 1);
    // takes the place of `a`
    grid.add_widget(c, 0, 0);
    assert.equal(grid.get_widget_at_cell(0, 0), c);
    assert.deepEqual(grid.children, [b, c]);
    assert.equal(a.get_element().parentNode, null);
    // moves
    grid.add_widget(c, 0, 1);
    assert.equal(grid.get_widget_at_cell(0, 0), null);
    assert.deepEqual(grid.children, [b, c]);

    for (const index of [-1, 2]) {
        assert.throws(() => grid.delete_row(index), RangeError);
        assert.throws(() => grid.delete_column(index), RangeError);
    }
    assert.deepEqual(grid.get_row_column_count(), [2, 2]);
    grid.delete_row(0);
    assert.deepEqual(grid.children, [b]);
    assert.equal(grid.get_widget_at_cell(0, 1), b);
}

// --- the stretch of rows and columns of a grid
{
    const grid = new GridBox({ rows: 2, columns: 2, column_stretch: [0, 3] });
    const style = grid.element.style;
    const fr = (n) => `minmax(min-content, ${n}fr)`;
    assert.equal(style.gridTemplateRows, 'auto auto');
    assert.equal(style.gridTemplateColumns, `auto ${fr(3)}`);
    grid.set_row_stretch(1, 1);
    // a row that doesn't exist yet
    grid.set_row_stretch(2, 2);
    assert.equal(style.gridTemplateRows, `auto ${fr(1)}`);
    grid.append_row([new Label('a')]);
    assert.equal(style.gridTemplateRows, `auto ${fr(1)} ${fr(2)}`);
    // it moves with the row
    grid.insert_row(1);
    assert.equal(style.gridTemplateRows, `auto auto ${fr(1)} ${fr(2)}`);
    grid.delete_row(2);
    assert.equal(style.gridTemplateRows, `auto auto ${fr(2)}`);
    grid.insert_column(0);
    grid.set_column_stretch(2, 0);
    assert.equal(style.gridTemplateColumns, 'auto auto auto');
    assert.throws(() => grid.set_row_stretch(0, -1), RangeError);
    assert.throws(() => grid.set_column_stretch(-1, 1), RangeError);
}

// --- an expander reports its state, also if the user can't toggle it
for (const collapsible of [true, false]) {
    const w = new Expander({ title: 'test', collapsible });
    const log = [];
    w.add_callback('toggled', (_, collapsed) => log.push(collapsed));
    const shown = () => w.contentContainer.style.display === 'block';
    w.set_collapsed(true);
    assert.ok(!shown());
    log.length = 0;
    w.set_collapsed(false);
    assert.ok(shown());
    w.set_collapsed(false);
    w.set_collapsed(true);
    assert.ok(!shown());
    assert.deepEqual(log, [false, true]);
}

// --- fullscreen keeps the geometry of the window
{
    const w = new TopLevel({ title: 'test' });
    const style = w.element.style;
    const has = () => w.element.classList.contains('toplevel-fullscreen');
    const log = [];
    w.add_callback('window-state', (_, state) => log.push(state));
    w.set_position(30, 40);
    const before = [style.left, style.top, style.width, style.height];
    w.set_window_state('fullscreen');
    assert.ok(has());
    w.set_window_state('normal');
    assert.ok(!has());
    assert.deepEqual([style.left, style.top, style.width, style.height],
                     before);
    assert.deepEqual(log, ['fullscreen', 'normal']);
}

// --- a dialog can be maximized, also before it is shown
{
    const Dialog = await load('Dialog');
    const w = new Dialog('test', []);
    const style = w.element.style;
    globalThis.innerWidth = 800;
    globalThis.innerHeight = 600;
    w.set_window_state('maximized');
    assert.deepEqual([style.width, style.height], ['800px', '600px']);
    w.set_window_state('normal');
    assert.deepEqual([style.width, style.height], ['', '']);
}

// --- the text of an entry can be made read-only and editable again
for (const cls of [TextEntry, TextEntrySet]) {
    const w = new cls('abc', { editable: false });
    const input = w._input;
    assert.equal(input.readOnly, true);
    w.set_editable(true);
    assert.equal(input.readOnly, false);
    w.set_editable(false);
    assert.equal(input.readOnly, true);
    w.set_text('def');      // (only the user can't change it)
    assert.equal(w.get_text(), 'def');
}

// --- the title of a frame
{
    const Frame = await load('Frame');
    const w = new Frame({ title: null });
    assert.equal(w.element.childNodes.length, 1);
    w.set_font('serif', 20);
    w.set_title('abc');
    const legend = w.element.childNodes[0];
    assert.equal(legend.style.fontSize, '20pt');
    assert.equal(w.element.style.fontSize, undefined);
    legend.offsetWidth = 100;
    w.set_title_pos(0.5);
    assert.equal(legend.style.marginLeft,
                 'max(0px, 0.5 * (100% - 100px))');
    assert.throws(() => w.set_title_pos(1.5), RangeError);
    w.set_title(null);
    assert.equal(w.get_text(), '');
    assert.equal(w.element.childNodes.length, 1);
}

console.log('all passed');
