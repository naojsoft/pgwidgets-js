"use_strict";

import {ContainerWidget} from "./Widget.js";

/**
 * A frame container with an optional titled border, similar to GTK's GtkFrame.
 * Uses an HTML fieldset/legend for the etched border appearance.
 * @extends ContainerWidget
 */
class Frame extends ContainerWidget {

    /**
     * Creates a new Frame widget.
     * @param {Object} [options] - Configuration options.
     * @param {string} [options.title=''] - Title text displayed in the frame border.
     * @param {number} [options.title_pos=0.1] - Where the title is (see set_title_pos()).
     * @param {HTMLElement} [options.element=null] - Optional pre-existing DOM element to use.
     */
    constructor(options={}) {
        super();
        this.element = this.get_option(options, 'element', null);
        if (this.element == null) {
            this.element = document.createElement('fieldset');
        }
        this.element.className = 'frame-widget';

        this._titlePos = 0.1;
        this._titleFont = null;
        this.legend = null;
        // the free space depends on the size of the title
        this._resizeObserver = new ResizeObserver(() => this._placeTitle());

        this.contentContainer = document.createElement('div');
        this.contentContainer.className = 'frame-content';
        this.element.appendChild(this.contentContainer);

        this.set_title(this.get_option(options, 'title', ''));
        this.set_title_pos(this.get_option(options, 'title_pos', 0.1));
    }

    /**
     * Sets the single child widget inside the frame. Replaces any existing child.
     * @param {Widget} child - The widget to display inside the frame.
     */
    set_widget(child) {
        if (this.children.length > 0) {
            this.contentContainer.removeChild(this.children[0].get_element());
            this.remove_child(this.children[0]);
        }
        super.add_child(child);
        let elt = child.get_element();
        this.contentContainer.appendChild(elt);

        // The content container owns the child's size via flex:1 and
        // align-items: stretch.  Wrap resize() so a caller-supplied
        // pixel size doesn't override the stretch once the container
        // is shrunk and re-expanded.
        if (typeof child.resize === 'function') {
            let origResize = child.resize.bind(child);
            child.resize = function(w, h) {
                origResize(w, h);
                elt.style.width = '';
                elt.style.height = '';
            };
        }
    }

    /**
     * Sets or updates the frame title text.
     * Without one, the border is an unbroken line.
     * @param {string|null} text - The title text to display; null or an
     *     empty string for no title.
     */
    set_title(text) {
        this.title = text ?? '';
        if (this.title === '') {
            if (this.legend) {
                this._resizeObserver.unobserve(this.legend);
                this.element.removeChild(this.legend);
                this.legend = null;
            }
            return;
        }
        if (!this.legend) {
            this.legend = document.createElement('legend');
            this.legend.className = 'frame-title';
            this.element.insertBefore(this.legend, this.contentContainer);
            if (this._titleFont) this.set_font(...this._titleFont);
            this._resizeObserver.observe(this.legend);
        }
        this.legend.textContent = this.title;
        this._placeTitle();
    }

    /**
     * Sets where the title is in the top part of the border.
     * @param {number} pos - The part of the free space that is to the left
     *     of the title, from 0 (title at the left) to 1 (at the right).
     */
    set_title_pos(pos) {
        if (!(pos >= 0 && pos <= 1)) {
            throw new RangeError(`title position should be from 0 to 1: ${pos}`);
        }
        this._titlePos = pos;
        this._placeTitle();
    }

    /** @private */
    _placeTitle() {
        if (!this.legend) return;
        // NOTE: relative to the width of the frame, as a margin in pixels
        // would keep the frame from getting smaller
        this.legend.style.marginLeft = `max(0px, ${this._titlePos} * ` +
            `(100% - ${this.legend.offsetWidth}px))`;
    }

    /**
     * Sets the font of the title (and not of the contents).
     * @param {string} font - The font family.
     * @param {number} [size=null] - The size in points.
     * @param {string} [weight=null] - The font weight.
     * @param {string} [style=null] - The font style.
     */
    set_font(font, size = null, weight = null, style = null) {
        this._titleFont = [font, size, weight, style];
        if (!this.legend) return;
        const css = this.legend.style;
        css.fontFamily = font;
        if (size !== null) css.fontSize = size + 'pt';
        if (weight !== null) css.fontWeight = weight;
        if (style !== null) css.fontStyle = style;
        this._placeTitle();
    }

    /**
     * Sets the frame title text. Alias for set_title().
     * @param {string} text - The title text.
     */
    set_text(text) {
        this.set_title(text);
    }

    /**
     * Returns the current frame title text.
     * @returns {string} The title text.
     */
    get_text() {
        return this.title;
    }
}

export { Frame };
