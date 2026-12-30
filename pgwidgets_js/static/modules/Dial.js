"use_strict";

import {Widget} from "./Widget.js";

// number of steps taken by the page up and page down keys
const PAGE_STEPS = 10;

// keys that turn the dial, and the number of steps
const STEP_KEYS = {
    ArrowUp: 1, ArrowRight: 1, ArrowDown: -1, ArrowLeft: -1,
    PageUp: PAGE_STEPS, PageDown: -PAGE_STEPS,
};

const SVG_NS = 'http://www.w3.org/2000/svg';

// NOTE: these are for a dial with a size of 100
const KNOB_RADIUS = 39;
const MAX_KNOB_RADIUS = 41;
// free space below the knob, between the ends of the scale
const SCALE_GAP = 8.5;

// up to this size, in pixels, the text has its normal size
const NORMAL_SIZE = 120;
// size of the text in pixels, if it can't be found from the style
const DEFAULT_FONT_SIZE = 11;
// estimates of the size of text, for a font size of 1
const CHAR_WIDTH = 0.6;
const LINE_HEIGHT = 1.2;

// most spaces between the ticks
const MAX_TICKS = 50;

// where the value can be shown: over the dial, or in a corner of the widget
const SVG_POSITIONS = { t: 't', top: 't', k: 'k', knob: 'k',
                        b: 'b', bottom: 'b' };
const CORNER_POSITIONS = {
    ul: ['top', 'left'], ur: ['top', 'right'],
    ll: ['bottom', 'left'], lr: ['bottom', 'right'],
};

/** Creates an SVG element with the given attributes. */
const svgElement = (tag, attrs = {}) => {
    const elt = document.createElementNS(SVG_NS, tag);
    for (const [name, value] of Object.entries(attrs)) {
        elt.setAttribute(name, value);
    }
    return elt;
};

/**
 * A rotary dial (knob) widget for selecting numeric values.
 * Supports integer and float data types, optional continuous tracking,
 * and configurable limits. Fires 'activated' callback with the current value.
 * It can be turned by dragging, with the mouse wheel or, when it has the
 * focus, with the arrow, page up, page down, home and end keys.
 * @extends Widget
 */
class Dial extends Widget {

    /**
     * Creates a new Dial widget.
     * @param {Object} [options] - Configuration options.
     * @param {boolean} [options.track=false] - If true, fires callback continuously while dragging;
     *   if false, only fires on mouse release.
     * @param {string} [options.dtype='int'] - Data type: 'int' or 'float'.
     * @param {number} [options.min=0] - Minimum value.
     * @param {number} [options.max=100] - Maximum value.
     * @param {number} [options.step=1] - Step increment.
     * @param {number} [options.value=50] - Initial value.
     * @param {boolean} [options.show_value=false] - Whether to display the current value.
     * @param {string} [options.show_value_position='b'] - Position of the value label:
     *   'b' (below the knob), 't' (above the dial), 'k' (on the knob), 'ur' (upper right),
     *   'ul' (upper left), 'lr' (lower right), 'll' (lower left).
     * @param {boolean} [options.wrap=false] - If true, a further step (with the wheel or a key)
     *   from one limit goes to the other one, and the dial goes all the way around.
     * @param {Array} [options.marks=[]] - Values to mark around the dial (see set_marks()).
     * @param {boolean} [options.marks_only=false] - If true, the dial only goes to the values
     *   in marks, and shows their labels.
     * @param {HTMLElement} [options.element=null] - Optional pre-existing DOM element to use.
     */
    constructor(options = {}) {
        super();
        this.element = this.get_option(options, 'element', null);
        if (this.element == null) {
            this.element = document.createElement('div');
        }
        this.element.className = 'dial-widget';

        this.dtype = this.get_option(options, 'dtype', 'int');
        this.min = this.get_option(options, 'min', 0);
        this.max = this.get_option(options, 'max', 100);
        this.step = this.get_option(options, 'step', 1);
        this._wrap = this.get_option(options, 'wrap', false);
        this._marksOnly = this.get_option(options, 'marks_only', false);
        this._marks = this._parseMarks(this.get_option(options, 'marks', []));
        this.value = this._clamp(this.get_option(options, 'value', 50));
        this.track = this.get_option(options, 'track', false);
        this._showValue = this.get_option(options, 'show_value', false);
        this._showValuePosition = this.get_option(options, 'show_value_position', 'b');
        this._decimals = this.get_option(options, 'decimals', null);

        // the value that a drag was last known to have
        this._dragValue = null;

        // build the knob SVG
        this._svg = svgElement('svg', { viewBox: '0 0 100 100' });
        this._svg.classList.add('dial-svg');
        this._defs = svgElement('defs');
        this._svg.appendChild(this._defs);
        const gradient = (name, stops, attrs) => {
            const id = `dial-${name}-${this.wid}`;
            const elt = svgElement(
                name === 'shadow' ? 'radialGradient' : 'linearGradient',
                { id, ...attrs });
            for (const [offset, color, opacity] of stops) {
                elt.appendChild(svgElement('stop', {
                    offset, 'stop-color': color, 'stop-opacity': opacity }));
            }
            this._defs.appendChild(elt);
            return `url(#${id})`;
        };
        const down = { x1: 0, y1: 0, x2: 0, y2: 1 };

        // the dial, which is made smaller if there are labels around it
        this._dial = svgElement('g');
        this._svg.appendChild(this._dial);

        this._ticks = svgElement('g');
        this._ticks.classList.add('dial-ticks');
        this._dial.appendChild(this._ticks);

        // knob radius in viewBox units
        this._knobR = KNOB_RADIUS;

        // clip path to keep any knob icon inside the knob circle
        this._clipId = 'dial-clip-' + this.wid;
        this._clipPath = svgElement('clipPath', { id: this._clipId });
        this._clipCircle = svgElement('circle', { cx: 50, cy: 50 });
        this._clipPath.appendChild(this._clipCircle);
        this._defs.appendChild(this._clipPath);

        // knob: a shadow, the knob and a lighter edge
        this._shadow = svgElement('circle', { cx: 50, cy: 51.5,
            fill: gradient('shadow', [[0.86, '#000', 0.35], [1, '#000', 0]]) });
        this._dial.appendChild(this._shadow);
        this._knob = svgElement('circle', { cx: 50, cy: 50,
            fill: gradient('knob', [[0, '#fcfcfc', 1], [1, '#d4d4d4', 1]],
                           down) });
        this._knob.classList.add('dial-knob');
        this._dial.appendChild(this._knob);
        this._edge = svgElement('circle', { cx: 50, cy: 50, fill: 'none',
            'stroke-width': 1.2,
            stroke: gradient('edge', [[0, '#fff', 1], [1, '#fff', 0.25]],
                             down) });
        this._dial.appendChild(this._edge);

        // optional icon image displayed inside the knob
        this._knobIcon = null;
        this._knobIconUrl = null;
        this._knobIconSize = null;

        // pointer: a dent in the knob, with a notch from there to the edge
        this._notch = svgElement('line');
        this._notch.classList.add('dial-notch');
        this._dial.appendChild(this._notch);
        this._indicator = svgElement('circle', { r: 6,
            fill: gradient('indicator', [[0, '#adadad', 1], [1, '#ebebeb', 1]],
                           down) });
        this._indicator.classList.add('dial-indicator');
        this._dial.appendChild(this._indicator);

        // the value, over the dial or in a corner
        this._valueText = svgElement('text', { x: 50 });
        this._valueText.classList.add('dial-text');
        this._valueText.classList.add('dial-value-text');
        this._svg.appendChild(this._valueText);

        this.element.appendChild(this._svg);

        // value label
        this._valueLabel = document.createElement('span');
        this._valueLabel.className = 'dial-value';
        this.element.appendChild(this._valueLabel);

        this._svg.addEventListener('mousedown', this._onMouseDown);
        this._svg.addEventListener('wheel', (e) => {
            e.preventDefault();
            if (e.deltaY !== 0) this._turn(e.deltaY < 0 ? 1 : -1);
        });
        this.element.tabIndex = 0;
        this.element.addEventListener('keydown', this._onKeyDown);

        this.enable_callback('activated');
        this._layout();
        // the size of the text depends on that of the dial
        this._resizeObserver = new ResizeObserver(() => {
            if (this._getSide() !== this._side) this._layout();
        });
        this._resizeObserver.observe(this.element);
    }

    /**
     * Gives all of the marks a label.
     * @returns {Array} [value, label] pairs.
     * @private
     */
    _parseMarks(marks) {
        return (marks ?? []).map((mark) => {
            const [value, label] = Array.isArray(mark) ? mark
                : [mark, Number(mark.toPrecision(10))];
            return [value, String(label)];
        });
    }

    /**
     * The marks that are within the limits.
     * @private
     */
    _visibleMarks() {
        return this._marks.filter(
            ([value]) => value >= this.min && value <= this.max);
    }

    /**
     * The only values that the dial goes to, sorted; empty for all steps.
     * @private
     */
    _stops() {
        if (!this._marksOnly) return [];
        return this._visibleMarks().map(([value]) => value)
            .sort((a, b) => a - b);
    }

    /**
     * Returns the index of the stop that is closest to a value.
     * @param {number[]} stops - The result of _stops(), not empty.
     * @param {number} value - The value.
     * @param {number|null} [span=null] - The size of the range, if its ends
     *   are the same place on the dial.
     * @private
     */
    _nearestStop(stops, value, span = null) {
        const dist = stops.map((stop) => {
            const d = Math.abs(stop - value);
            return span === null ? d : Math.min(d, Math.abs(span - d));
        });
        return dist.indexOf(Math.min(...dist));
    }

    /**
     * Returns the size of the SVG in pixels (that before it is laid out is
     * a guess).
     * @private
     */
    _getSide() {
        return Math.min(this._svg.clientWidth || 100,
                        this._svg.clientHeight || 100);
    }

    /**
     * Chooses the sizes of the text, in viewBox units.  It grows with the
     * dial, but not as much, and doesn't get smaller than normal.
     * @private
     */
    _setFontSizes() {
        this._side = this._getSide();
        const base = (0.8 * parseFloat(getComputedStyle(this.element).fontSize)
                      || DEFAULT_FONT_SIZE) * 100 / this._side;
        const ratio = Math.max(1, this._side / NORMAL_SIZE);
        // on the knob, and around the dial (which takes room from the knob)
        this._knobFontSize = base * Math.min(2.5, ratio);
        this._fontSize = base * Math.min(2, 1 + 0.6 * (ratio - 1));
    }

    /** Sets the font of the value and the labels. */
    set_font(font, size = null, weight = null, style = null) {
        super.set_font(font, size, weight, style);
        this._layout();
    }

    /**
     * Lays out the dial, with room for the labels and the value around it.
     * @private
     */
    _layout() {
        // clockwise from the top: from lower-left to lower-right, with a gap
        // at the bottom, or all the way around
        [this._startAngle, this._endAngle] = this._wrap ? [180, 540]
                                                        : [210, 510];
        this._setFontSizes();
        const textHeight = this._fontSize * LINE_HEIGHT;
        const pos = this._showValue ? this._showValuePosition : null;
        const svgPos = SVG_POSITIONS[pos];
        const marks = this._visibleMarks();
        // (an estimate of the width of the labels)
        const labelWidth = Math.max(0, ...marks.map(([, l]) => l.length)) *
              this._fontSize * CHAR_WIDTH;
        const marginX = marks.length > 0 ? labelWidth + 3 : 0;
        const marginY = marks.length > 0 ? textHeight : 0;
        const top = svgPos === 't' ? textHeight : 0;
        let bottom = 0;
        if (svgPos === 'b') {
            bottom = this._wrap ? textHeight
                : Math.max(0, textHeight - SCALE_GAP - marginY);
        }
        const size = Math.max(10, Math.min(
            100 - 2 * marginX, 100 - top - bottom - 2 * marginY));
        this._scale = size / 100;
        this._centerY = top + (100 - top - bottom) / 2;
        this._dial.setAttribute('transform',
            `translate(50 ${this._centerY}) scale(${this._scale}) ` +
            `translate(-50 -50)`);

        // the value
        this._valueText.style.display = svgPos ? '' : 'none';
        this._valueText.classList[svgPos === 'k' ? 'add' : 'remove'](
            'dial-on-knob');
        let y = this._centerY;
        if (svgPos === 't') {
            y = textHeight / 2;
        } else if (svgPos === 'b') {
            y += (this._wrap ? size / 2 + marginY
                             : size / 2 * (1 - 2 * SCALE_GAP / 100)) +
                textHeight / 2;
        }
        this._valueText.setAttribute('y', y);
        const corner = CORNER_POSITIONS[pos];
        const style = this._valueLabel.style;
        style.display = corner ? '' : 'none';
        for (const side of ['top', 'bottom', 'left', 'right']) {
            style[side] = corner?.includes(side) ? '2px' : '';
        }

        this._buildTicks(marks, labelWidth);
        this._updateVisual();
    }

    /**
     * Updates the value label display.
     * @private
     */
    _updateValueLabel() {
        const val = this.get_value();
        let text = null;
        if (this._marksOnly) {
            text = this._marks.find(([value]) => value === val)?.[1] ?? null;
        }
        if (text === null) {
            let decimals = this._decimals;
            if (decimals == null) {
                // as many as the steps have
                const count = (num) =>
                    (String(num).split('.')[1] ?? '').length;
                decimals = this.dtype === 'float' ?
                    Math.min(6, Math.max(count(this.min), count(this.step))) : 0;
            }
            text = val.toFixed(decimals);
        }
        this._valueText.textContent = text;
        let size = this._fontSize;
        if (SVG_POSITIONS[this._showValuePosition] === 'k') {
            // smaller if the pointer would touch it
            const width = text.length * CHAR_WIDTH * this._knobFontSize;
            size = this._knobFontSize * Math.max(0.55, Math.min(
                1, 42 * this._scale / Math.max(width, 1)));
        }
        this._valueText.style.fontSize = size + 'px';
        this._valueLabel.textContent = text;
    }

    /**
     * Returns the ticks for a dial without marks: one for every 1, 2, 5, 10,
     * 20... steps, so that there aren't too many.
     * @returns {Array} [part of the range, whether it is a longer one] pairs.
     * @private
     */
    _chooseTicks() {
        const range = this.max - this.min;
        if (!(range > 0)) return [];
        const num = this.step > 0 ? range / this.step : 100;
        let scale = 1;
        while (num / scale > MAX_TICKS) {
            scale *= String(scale).startsWith('2') ? 2.5 : 2;
        }
        const count = Math.floor(num / scale + 1e-6) + 1;
        return Array.from({ length: count }, (_, i) => (
            [i * scale / num, i % 5 === 0]));
    }

    /**
     * Returns the angle for a part of the range, in radians clockwise from
     * the top.
     * @private
     */
    _angleOf(frac) {
        return (this._startAngle +
                frac * (this._endAngle - this._startAngle)) * Math.PI / 180;
    }

    /**
     * Builds the ticks around the dial, and the labels of the marks.
     * @private
     */
    _buildTicks(marks, labelWidth) {
        while (this._ticks.childNodes.length > 0) {
            this._ticks.removeChild(this._ticks.childNodes[0]);
        }
        const range = (this.max - this.min) || 1;
        const ticks = marks.length === 0 ? this._chooseTicks()
            : marks.map(([value, label]) => (
                [(value - this.min) / range, true, label]));
        for (const [frac, isLong, label] of ticks) {
            const rad = this._angleOf(frac);
            const [c, s] = [Math.sin(rad), -Math.cos(rad)];
            const end = isLong ? 49.5 : 46;
            const tick = svgElement('line', {
                x1: 50 + 42.5 * c, y1: 50 + 42.5 * s,
                x2: 50 + end * c, y2: 50 + end * s });
            tick.classList.add('dial-tick');
            this._ticks.appendChild(tick);
            if (label === undefined) continue;
            // (its size doesn't depend on that of the dial)
            const width = label.length * CHAR_WIDTH * this._fontSize /
                  this._scale;
            const text = svgElement('text', {
                x: 50 + (51 + width / 2) * c,
                y: 50 + (51 + this._fontSize * LINE_HEIGHT /
                         this._scale / 2) * s });
            text.style.fontSize = this._fontSize / this._scale + 'px';
            text.classList.add('dial-text');
            text.textContent = label;
            this._ticks.appendChild(text);
        }
    }

    /**
     * Updates the visual state of the dial to reflect the current value.
     * @private
     */
    _updateVisual() {
        let frac = (this.value - this.min) / ((this.max - this.min) || 1);
        frac = Math.max(0, Math.min(1, frac));
        const rad = this._angleOf(frac);
        const angle = rad * 180 / Math.PI;

        // keep the parts of the knob in sync with the current radius
        this._knob.setAttribute('r', this._knobR);
        this._edge.setAttribute('r', Math.max(0, this._knobR - 1.4));
        this._shadow.setAttribute('r', this._knobR + 3);
        this._clipCircle.setAttribute('r', this._knobR);

        // When a knob icon is set, it replaces the default knob and
        // indicator — the icon itself rotates with the value and the user
        // is expected to draw their own pointer mark into the image.
        const display = this._knobIcon ? 'none' : '';
        for (const elt of [this._knob, this._edge, this._shadow,
                           this._notch, this._indicator]) {
            elt.style.display = display;
        }

        // update indicator (stay inside the knob)
        const at = (dist) => {
            dist *= this._knobR / KNOB_RADIUS;
            return [50 + dist * Math.sin(rad), 50 - dist * Math.cos(rad)];
        };
        const [cx, cy] = at(28);
        this._indicator.setAttribute('cx', cx);
        this._indicator.setAttribute('cy', cy);
        const [[x1, y1], [x2, y2]] = [at(33), at(KNOB_RADIUS)];
        for (const [name, val] of Object.entries({ x1, y1, x2, y2 })) {
            this._notch.setAttribute(name, val);
        }
        this._indicator.setAttribute('r', this._knobR * 6 / KNOB_RADIUS);

        // update knob icon, if any — rotate with the dial value. The icon's
        // natural (unrotated) orientation corresponds to the middle of the
        // dial range (pointing straight up).
        if (this._knobIcon) {
            let size = this._knobIconSize != null
                ? this._knobIconSize
                : this._knobR * 2;
            this._knobIcon.setAttribute('x', 50 - size / 2);
            this._knobIcon.setAttribute('y', 50 - size / 2);
            this._knobIcon.setAttribute('width', size);
            this._knobIcon.setAttribute('height', size);
            let rotDeg = angle - 360;
            this._knobIcon.setAttribute('transform',
                `rotate(${rotDeg} 50 50)`);
        }

        this._updateValueLabel();
    }

    /**
     * Converts a pixel length to viewBox units using the current SVG size.
     * The SVG viewBox is fixed at 100x100, and the dial may be scaled in it.
     * @param {number} px - Length in pixels.
     * @returns {number} Length in viewBox units.
     * @private
     */
    _pxToVb(px) {
        let rect = this._svg.getBoundingClientRect();
        let side = Math.min(rect.width, rect.height);
        if (!side) return px;  // fallback: treat as viewBox units
        return px * 100 / side / this._scale;
    }

    /**
     * Sets the diameter of the knob in pixels.
     * @param {number} len_px - Knob diameter in pixels.
     */
    set_knob_diameter(len_px) {
        let vb = this._pxToVb(len_px);
        // clamp so the knob stays inside the ticks
        this._knobR = Math.max(1, Math.min(MAX_KNOB_RADIUS, vb / 2));
        this._updateVisual();
    }

    /**
     * Sets an icon image to display inside the knob.
     * If `size` is omitted, the icon fills most of the knob area.
     * Pass `url=null` to remove a previously set icon.
     * @param {string|null} url - Image URL, or null to clear.
     * @param {number} [size] - Icon size in pixels (square).
     */
    set_icon(url, size) {
        if (url == null) {
            if (this._knobIcon) {
                this._dial.removeChild(this._knobIcon);
                this._knobIcon = null;
            }
            this._knobIconUrl = null;
            this._knobIconSize = null;
            this._updateVisual();
            return;
        }
        this._knobIconUrl = url;
        this._knobIconSize = (size != null) ? this._pxToVb(size) : null;
        if (!this._knobIcon) {
            this._knobIcon = document.createElementNS(
                'http://www.w3.org/2000/svg', 'image');
            this._knobIcon.setAttribute('preserveAspectRatio', 'xMidYMid meet');
            this._knobIcon.setAttribute('clip-path', 'url(#' + this._clipId + ')');
            this._knobIcon.classList.add('dial-knob-icon');
            // Insert above knob but below indicator
            this._dial.insertBefore(this._knobIcon, this._notch);
        }
        this._knobIcon.setAttributeNS(
            'http://www.w3.org/1999/xlink', 'href', url);
        this._knobIcon.setAttribute('href', url);
        this._updateVisual();
    }

    /**
     * Converts a mouse event to a dial value based on angle from center.
     * @param {MouseEvent} e - The mouse event.
     * @returns {number} The computed value.
     * @private
     */
    _eventToValue(e) {
        let rect = this._svg.getBoundingClientRect();
        let cx = rect.left + rect.width / 2;
        let cy = rect.top + rect.height / 2 +
            (this._centerY - 50) * Math.min(rect.width, rect.height) / 100;
        let dx = e.clientX - cx;
        let dy = e.clientY - cy;
        // angle in degrees, 0 = top, clockwise positive
        let angle = Math.atan2(dx, -dy) * 180 / Math.PI;
        if (angle < 0) angle += 360;

        // shift into the start..end range (which wraps past 360)
        if (angle < this._startAngle) angle += 360;

        // clamp to arc range, snapping to nearest end in the dead zone
        if (angle > this._endAngle) {
            let midDead = (this._endAngle + this._startAngle + 360) / 2;
            angle = (angle < midDead) ? this._endAngle : this._startAngle;
        }

        let frac = (angle - this._startAngle) / (this._endAngle - this._startAngle);
        let val = this.min + frac * (this.max - this.min);

        const stops = this._stops();
        if (stops.length > 0) {
            return stops[this._nearestStop(
                stops, val, this._wrap ? this.max - this.min : null)];
        }
        // snap to a number of steps from the minimum, or to the maximum
        if (this.step > 0) {
            const snapped = this._clamp(this.min + this.step *
                Math.round((val - this.min) / this.step));
            val = this.max - val < Math.abs(snapped - val) ? this.max
                                                           : snapped;
        }
        return this.dtype === 'int' ? Math.round(val) : val;
    }

    /**
     * Turns the dial by a number of steps, for the user.  A step that would
     * pass a limit stops there; from a limit, a further step in the same
     * direction goes to the other one, if wrap is set.
     * @param {number} num - Number of steps, negative to decrease the value.
     * @private
     */
    _turn(num) {
        const stops = this._stops();
        if (stops.length > 0) {
            const idx = this._nearestStop(stops, this.value);
            const [from, to] = (num >= 0) ? [0, stops.length - 1]
                                          : [stops.length - 1, 0];
            this._userSet(stops[(this._wrap && idx === to) ? from :
                Math.min(stops.length - 1, Math.max(0, idx + num))]);
            return;
        }
        let [first, last] = (num >= 0) ? [this.min, this.max]
                                       : [this.max, this.min];
        this._userSet((this._wrap && this.value === last)
                      ? first : this.value + num * this.step);
    }

    /**
     * Sets the value for the user: fires the callback if it changes.
     * @private
     */
    _userSet(val) {
        val = this._clamp(val);
        if (this.dtype === 'int') {
            val = Math.round(val);
        }
        if (val === this.value) return;
        this.value = val;
        this._updateVisual();
        this.make_callback('activated', this.get_value());
    }

    /** @private */
    _onKeyDown = (e) => {
        if (!this._enabled || e.ctrlKey || e.altKey || e.metaKey) return;
        if (Object.hasOwn(STEP_KEYS, e.key)) {
            this._turn(STEP_KEYS[e.key]);
        } else if (e.key === 'Home') {
            this._userSet(this._stops()[0] ?? this.min);
        } else if (e.key === 'End') {
            this._userSet(this._stops().at(-1) ?? this.max);
        } else {
            return;
        }
        // (or else the page scrolls)
        e.preventDefault();
        e.stopPropagation();
    }

    /** @private */
    _onMouseDown = (e) => {
        // (this also keeps the browser from giving us the focus)
        e.preventDefault();
        this.element.focus({preventScroll: true});
        this._dragValue = this.get_value();
        this._drag(e, this.track);
        document.addEventListener('mousemove', this._onMouseMove);
        document.addEventListener('mouseup', this._onMouseUp);
    }

    /** @private */
    _onMouseMove = (e) => {
        this._drag(e, this.track);
    }

    /** @private */
    _onMouseUp = (e) => {
        document.removeEventListener('mousemove', this._onMouseMove);
        document.removeEventListener('mouseup', this._onMouseUp);
        this._drag(e, true);
    }

    /**
     * Turns the dial to the mouse.
     * @param {MouseEvent} e - The mouse event.
     * @param {boolean} report - If true, fire the callback for a value that
     *   it wasn't fired for yet.
     * @private
     */
    _drag(e, report) {
        this.value = this._eventToValue(e);
        this._updateVisual();
        const val = this.get_value();
        if (report && val !== this._dragValue) {
            this._dragValue = val;
            this.make_callback('activated', val);
        }
    }

    /**
     * Returns the value within the limits (or that of the closest mark, if
     * the dial only goes to those), and without the error of calculating
     * with e.g. 0.1.
     * @private
     */
    _clamp(val) {
        const stops = this._stops();
        if (stops.length > 0) return stops[this._nearestStop(stops, val)];
        val = Number(val.toPrecision(15));
        return Math.min(this.max, Math.max(this.min, val));
    }

    /**
     * Sets the dial value, clamped to the configured limits.
     * @param {number} num - The value to set.
     */
    set_value(num) {
        this.value = this._clamp(num);
        this._updateVisual();
    }

    /**
     * Returns the current dial value, cast to the configured dtype.
     * @returns {number} The current value (int or float).
     */
    get_value() {
        let val = this.value;
        if (this.dtype === 'int') {
            val = Math.round(val);
        }
        return val;
    }

    /**
     * Sets whether the dial fires callbacks continuously while dragging.
     * @param {boolean} track - If true, fire continuously; if false, only on release.
     */
    set_tracking(track) {
        this.track = track;
    }

    /**
     * Sets whether a further step (with the wheel or a key) from one limit
     * goes to the other one.  The dial then goes all the way around, with the
     * limits at the bottom.
     * @param {boolean} tf - If true, wrap around.
     */
    set_wrap(tf) {
        this._wrap = tf;
        this._layout();
    }

    /**
     * Marks values around the dial, instead of the plain ticks.
     * @param {Array|null} marks - Values, or [value, label] pairs; null for
     *   plain ticks.  Those outside of the limits are not shown.
     */
    set_marks(marks) {
        this._marks = this._parseMarks(marks);
        this.value = this._clamp(this.value);
        this._layout();
    }

    /**
     * Sets where the value is shown.
     * @param {string|null} pos - A position as for the show_value_position
     *   option (or 'top', 'knob', 'bottom'); 'none' or null to not show it.
     */
    set_value_position(pos) {
        this._showValue = pos != null && pos !== 'none';
        if (this._showValue) this._showValuePosition = pos;
        this._layout();
    }

    /**
     * Sets the minimum, maximum, and optional step values. Clamps current value to new range.
     * @param {number} minval - Minimum value.
     * @param {number} maxval - Maximum value.
     * @param {number} [incrval] - Step increment (optional).
     */
    set_limits(minval, maxval, incrval) {
        this.min = minval;
        this.max = maxval;
        if (incrval !== undefined && incrval !== null) {
            this.step = incrval;
        }
        this.value = this._clamp(this.value);
        this._layout();
    }

    /**
     * Sets the number of decimal places for the value display.
     * Pass null to revert to deriving it from the step value.
     * Has no effect when dtype is 'int' and decimals is null.
     * @param {number|null} num - Decimal places, or null for auto.
     */
    set_decimals(num) {
        this._decimals = (num == null) ? null : Math.max(0, num|0);
        this._updateValueLabel();
    }
}

export { Dial };
