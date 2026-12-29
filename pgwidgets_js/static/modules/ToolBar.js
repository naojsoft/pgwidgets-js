"use_strict";

import {ContainerWidget} from "./Widget.js";
import {ToolBarAction} from "./ToolBarAction.js";

// part of the visible contents to scroll for a click on a scroll button
const PAGE_FRACTION = 0.8;
// distance in pixels for a line, if the mouse wheel reports lines
const LINE_PX = 30;

/**
 * A toolbar widget that arranges actions and other widgets in a
 * horizontal or vertical strip. Supports buttons, toggle actions,
 * separators, and spacers.
 *
 * If the toolbar is too small for its contents, a button appears at each
 * end that scrolls to more of them. The mouse wheel does that, too.
 * @extends ContainerWidget
 */
class ToolBar extends ContainerWidget {

    /**
     * Creates a new ToolBar widget.
     * @param {Object} [options] - Configuration options.
     * @param {string} [options.orientation='horizontal'] - 'horizontal' or 'vertical'.
     * @param {HTMLElement} [options.element=null] - Optional pre-existing DOM element to use.
     */
    constructor(options = {}) {
        super();
        this.element = this.get_option(options, 'element', null);
        if (this.element == null) {
            this.element = document.createElement('div');
        }
        this.element.className = 'toolbar-widget';

        this.orientation = this.get_option(options, 'orientation', 'horizontal');
        if (this.orientation === 'vertical') {
            this.element.classList.add('vertical');
        } else {
            this.element.classList.add('horizontal');
        }

        // the contents, between the two buttons to scroll them
        this._strip = document.createElement('div');
        this._strip.className = 'toolbar-strip';
        this._strip.addEventListener('scroll', () => this._syncScrollButtons());
        this._scrollButtons = [-1, 1].map((direction) => {
            let button = document.createElement('div');
            button.className = 'toolbar-scroll-button ' +
                (direction < 0 ? 'start' : 'end');
            button.style.display = 'none';
            button.addEventListener('click', () => this._scrollPage(direction));
            return button;
        });
        this.element.appendChild(this._scrollButtons[0]);
        this.element.appendChild(this._strip);
        this.element.appendChild(this._scrollButtons[1]);

        // before the contents get it (e.g. a SpinBox changes its value)
        this.element.addEventListener('wheel', (e) => this._onWheel(e),
                                      {capture: true, passive: false});

        this._resizeObserver = new ResizeObserver(() => this._syncScrollButtons());
        this._resizeObserver.observe(this.element);
        this._resizeObserver.observe(this._strip);
    }

    /**
     * Returns the sizes along the toolbar, in pixels.
     * @returns {Object} total (space for everything), visible (visible part
     *   of the contents), contents, and pos (the scroll position).
     */
    _getScrollInfo() {
        let strip = this._strip;
        // the space inside of the padding
        let style = getComputedStyle(this.element);
        if (this.orientation === 'vertical') {
            return {total: this.element.clientHeight -
                        (parseFloat(style.paddingTop) || 0) -
                        (parseFloat(style.paddingBottom) || 0),
                    visible: strip.clientHeight,
                    contents: strip.scrollHeight, pos: strip.scrollTop};
        }
        return {total: this.element.clientWidth -
                    (parseFloat(style.paddingLeft) || 0) -
                    (parseFloat(style.paddingRight) || 0),
                visible: strip.clientWidth,
                contents: strip.scrollWidth, pos: strip.scrollLeft};
    }

    /**
     * Shows the scroll buttons if the contents wouldn't fit without them,
     * and enables those that have something to scroll to.
     */
    _syncScrollButtons() {
        if (this._destroyed) return;
        let isOverflowing = () => {
            let {total, contents} = this._getScrollInfo();
            // (sizes are rounded)
            return contents > total + 1;
        };
        let display = isOverflowing() ? '' : 'none';
        for (let button of this._scrollButtons) {
            button.style.display = display;
        }
        // NOTE: the buttons take space from the contents
        let {visible, contents, pos} = this._getScrollInfo();
        let [start, end] = this._scrollButtons;
        start.classList[pos > 1 ? 'remove' : 'add']('disabled');
        end.classList[pos < contents - visible - 1 ? 'remove' : 'add']('disabled');
    }

    /**
     * Scrolls the contents, if they don't fit.
     * @param {number} px - Distance in pixels, negative towards the start.
     * @param {string} [behavior='auto'] - 'smooth' for an animation.
     * @returns {boolean} false if there is nothing to scroll.
     */
    _scrollBy(px, behavior = 'auto') {
        let {visible, contents} = this._getScrollInfo();
        if (contents <= visible + 1) return false;
        let key = (this.orientation === 'vertical') ? 'top' : 'left';
        this._strip.scrollBy({[key]: px, behavior: behavior});
        return true;
    }

    /**
     * Scrolls by most of what is visible.
     * @param {number} direction - -1 towards the start, 1 towards the end.
     */
    _scrollPage(direction) {
        let {visible} = this._getScrollInfo();
        this._scrollBy(direction * visible * PAGE_FRACTION, 'smooth');
    }

    /**
     * Scrolls the contents with the mouse wheel, in either direction.
     * @param {WheelEvent} e - The event.
     */
    _onWheel(e) {
        // (this is to zoom the page)
        if (e.ctrlKey) return;
        let delta = Math.abs(e.deltaX) > Math.abs(e.deltaY) ? e.deltaX : e.deltaY;
        if (e.deltaMode === 1) {
            delta *= LINE_PX;
        } else if (e.deltaMode === 2) {
            delta *= this._getScrollInfo().visible;
        }
        if (this._scrollBy(delta)) {
            e.preventDefault();
            e.stopPropagation();
        }
    }

    /**
     * Adds an element to the end of the contents.
     * @param {HTMLElement} elt - The element.
     */
    _appendElement(elt) {
        this._strip.appendChild(elt);
        // its size may change later, e.g. when an icon is loaded
        this._resizeObserver.observe(elt);
        this._syncScrollButtons();
    }

    /**
     * Adds a widget to the toolbar.
     * @param {Widget} child - The widget to add.
     */
    add_widget(child) {
        this.add_child(child);
        let elt = child.get_element();
        elt.classList.add('toolbar-child');
        this._appendElement(elt);
    }

    /** Alias for add_widget(). */
    add(child) {
        this.add_widget(child);
    }

    /**
     * Removes a widget from the toolbar.
     * @param {Widget} child - The widget to remove.
     * @param {boolean} [destroy=false] - If true, also destroy the widget.
     */
    remove(child, destroy=false) {
        if (this.children.includes(child)) {
            this._resizeObserver.unobserve(child.get_element());
        }
        super.remove(child, destroy);
        this._syncScrollButtons();
    }

    /**
     * Adds a separator line to the toolbar.
     */
    add_separator() {
        let sep = document.createElement('div');
        sep.className = 'toolbar-separator';
        this._appendElement(sep);
    }

    /**
     * Adds stretchable space at the current position.
     */
    add_spacer() {
        let spacer = document.createElement('div');
        spacer.className = 'toolbar-spacer';
        spacer.style.flex = '1';
        this._appendElement(spacer);
    }

    /**
     * Creates and adds a ToolBarAction to the toolbar.
     * @param {Object} [options] - Configuration options.
     * @param {string|null} [options.text=null] - Label text.
     * @param {string|null} [options.icon_url=null] - URL of an icon image.
     * @param {number[]|null} [options.iconsize=null] - Icon size as [width, height] in pixels.
     * @param {boolean} [options.toggle=false] - If true, behaves as a toggle action.
     * @returns {ToolBarAction} The newly created action.
     */
    add_action(options = {}) {
        if (typeof options === 'string') {
            options = {text: options};
        }
        let action = new ToolBarAction(options);
        this.add_widget(action);
        return action;
    }

    /**
     * Destroys the toolbar and the widgets in it.
     */
    destroy() {
        this._resizeObserver.disconnect();
        super.destroy();
    }
}

export { ToolBar };
