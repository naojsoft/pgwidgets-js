"use strict";

import {ContainerWidget} from "./Widget.js";
import {ScrollBar} from "./ScrollBar.js";
import {showWindowMenu} from "./WindowMenu.js";

const default_icon_url = new URL("../icons/pgicon.svg", import.meta.url).href;

// title bar buttons that depend on the state of the window
const ICONS = {
    // horizontal line at bottom
    minimize: '<svg viewBox="0 0 10 10">' +
        '<line x1="2" y1="8" x2="8" y2="8" />' +
        '</svg>',
    // square outline
    maximize: '<svg viewBox="0 0 10 10">' +
        '<rect x="1.5" y="1.5" width="7" height="7" fill="none" />' +
        '</svg>',
    // two overlapping squares
    restore: '<svg viewBox="0 0 10 10">' +
        '<rect x="1" y="3" width="6" height="6" fill="none" />' +
        '<rect x="3" y="1" width="6" height="6" fill="none" />' +
        '</svg>',
};

/**
 * An individual sub-window within an MDIWidget workspace.
 * Supports dragging, resizing, minimize, maximize, raise, lower, and close.
 * @extends ContainerWidget
 */
class MDISubWindow extends ContainerWidget {

    /**
     * Creates a new MDI sub-window.
     * @param {MDIWidget} mdi_widget - The parent MDI workspace.
     * @param {Widget} child - The child widget displayed in this sub-window.
     * @param {string} title - Window title text.
     * @param {number} width - Initial width in pixels.
     * @param {number} height - Initial height in pixels.
     * @param {string} icon_url - URL of the title bar icon.
     * @param {Object} [opts] - Optional flags.
     * @param {boolean} [opts.shadeable=false] - If true, the right-click
     *   context menu offers Shade/Unshade (collapse to title bar in place).
     */
    constructor(mdi_widget, child, title, width, height, icon_url,
                opts={}) {
        super();
        // the MDI window we belong to
        this.mdi_widget = mdi_widget
        //this.mdi_widget = null;

        // shadeable defaults to true; pass shadeable: false to disable.
        this._shadeable = (opts && opts.shadeable !== undefined)
            ? !!opts.shadeable : true;
        this._savedHeight = null;  // set when shaded
        this._movedMinimized = false;  // moved since it was minimized?

        this.enable_callback('move');

        this.element = document.createElement('div');
        this.element.className = 'mdi-window';
        let style = this.element.style;
        style.width = width + 'px';
        style.height = height + 'px';
        style.zIndex = 1;
        
        this.titleBar = document.createElement('div');
        this.titleBar.className = 'mdi-title-bar';

        this.icon = document.createElement('img');
        if (icon_url) {
            this.icon.src = icon_url;
            this.icon.width = 20;
        }

        this.titleText = document.createElement('span');
        this.titleText.innerHTML = title;

        this.buttons = document.createElement('div');
        this.buttons.className = 'mdi-buttons';

        // lower: downward arrow
        this.lowerButton = document.createElement('div');
        this.lowerButton.className = 'mdi-button';
        this.lowerButton.innerHTML =
            '<svg viewBox="0 0 10 10">' +
            '<polyline points="2,4 5,8 8,4" />' +
            '<line x1="5" y1="1" x2="5" y2="8" />' +
            '</svg>';
        this.lowerButton.onclick = () => this.lower();

        // minimize (or restore)
        this.minimizeButton = document.createElement('div');
        this.minimizeButton.className = 'mdi-button';
        this.minimizeButton.innerHTML = ICONS.minimize;
        this.minimizeButton.onclick = () => this._userDoes(
            () => this.toggle_minimize());

        // maximize (or restore)
        this.maximizeButton = document.createElement('div');
        this.maximizeButton.className = 'mdi-button';
        this.maximizeButton.innerHTML = ICONS.maximize;
        this.maximizeButton.onclick = () => this._userDoes(
            () => this.toggle_maximize());

        // close: X
        this.closeButton = document.createElement('div');
        this.closeButton.className = 'mdi-button mdi-close';
        this.closeButton.innerHTML =
            '<svg viewBox="0 0 10 10">' +
            '<line x1="1" y1="1" x2="9" y2="9" />' +
            '<line x1="9" y1="1" x2="1" y2="9" />' +
            '</svg>';
        this.closeButton.onclick = () => this.signal_close();

        this.buttons.appendChild(this.lowerButton);
        this.buttons.appendChild(this.minimizeButton);
        this.buttons.appendChild(this.maximizeButton);
        if (this.mdi_widget.closable) {
            this.buttons.appendChild(this.closeButton);
        }

        this.child_container = document.createElement('div');
        this.child_container.className = 'mdi-child-container';
        this.child_container.appendChild(child.get_element());
        
        this.titleBar.appendChild(this.icon);
        this.titleBar.appendChild(this.titleText);
        this.titleBar.appendChild(this.buttons);
        
        this.element.appendChild(this.titleBar);
        this.element.appendChild(this.child_container);
        this.children.push(child);

        let wsRect = this.mdi_widget.workspace.getBoundingClientRect();
        if (wsRect.width === 0 || wsRect.height === 0) {
            // The workspace is not laid out yet: stagger the subwindows, so
            // that they don't hide each other's title bar
            const offset = 30 * (this.mdi_widget.children.length % 10);
            style.left = offset + 'px';
            style.top = offset + 'px';
        } else {
            // Random placement of subwindow
            let maxX = Math.max(0, wsRect.width - width);
            let maxY = Math.max(0, wsRect.height - height);
            style.left = Math.floor(Math.random() * maxX) + 'px';
            style.top = Math.floor(Math.random() * maxY) + 'px';
        }

        //this.mdi_widget.add_widget(this);

        this.makeDraggable(this.element, this.titleBar);
        this.makeResizable(this.element);

        // A press anywhere in the window brings it to the top, in addition
        // to whatever else the press does.  Listen in the capture phase,
        // so that this works even if the content stops propagation.
        this.element.addEventListener('pointerdown', (e) => {
            // don't raise a window that is about to be lowered
            if (this.lowerButton.contains(e.target)) return;
            if (!this._isOnTop()) this.raise_();
        }, true);

        // Right-press on the title bar opens the context menu.  Use
        // mousedown so press-drag-release behaves like the menubar.
        this.titleBar.addEventListener('mousedown', (e) => {
            if (e.button !== 2) return;
            e.preventDefault();
            e.stopPropagation();
            this._showContextMenu(e.clientX, e.clientY, e);
        });
        // Suppress the browser's native context menu (which would
        // otherwise pop on the matching mouseup).
        this.titleBar.addEventListener('contextmenu', (e) => {
            e.preventDefault();
        });

        // Double-click to shade/unshade.  Skip if shadeable is off, or
        // if the click landed on one of the title bar buttons.
        this.titleBar.addEventListener('dblclick', (e) => {
            if (e.button !== 0) return;
            if (!this._shadeable) return;
            if (e.target.closest('.mdi-button')) return;
            e.preventDefault();
            e.stopPropagation();
            this.toggle_shade();
        });

        this.update_state(this.get_state());
    }

    /**
     * Sets the position of the sub-window within the MDI workspace.
     * A maximized sub-window is restored first.
     * @param {number} x - Left position in pixels.
     * @param {number} y - Top position in pixels.
     */
    set_position(x, y) {
        if (this.get_state().state === 'maximized') {
            this._restore();
        }
        this.element.style.left = x + 'px';
        this.element.style.top = y + 'px';
        this._minimizedMoved();
        if (this.mdi_widget) {
            this.mdi_widget._updateWorkspaceSize();
        }
    }

    /** Alias for set_position. */
    move(x, y) {
        this.set_position(x, y);
    }

    /**
     * Resizes the sub-window.  A minimized or maximized sub-window is
     * restored first.
     * @param {number} width - Width in pixels.
     * @param {number} height - Height in pixels.
     */
    resize(width, height) {
        this._restore();
        super.resize(width, height);
        if (this.mdi_widget) {
            this.mdi_widget._updateWorkspaceSize();
        }
    }

    /**
     * Sets the title text of the sub-window.
     * @param {string} title - The new title text.
     */
    set_title(title) {
        this.titleText.innerHTML = title;
    }

    /**
     * Saves the current window geometry into the state record.
     * @param {Object} rec - The state record to update.
     * @returns {Object} The updated state record.
     */
    update_state(rec) {
        let style = this.element.style;
        rec.width = style.width;
        rec.height = style.height;
        rec.left = style.left;
        rec.top = style.top;
        return rec;
    }
    
    /**
     * Returns the current window state record, creating one if needed.
     * @returns {Object} The state record with {state, width, height, left, top}.
     */
    get_state() {
        const rec = this.mdi_widget.windowStateMap.get(this.element);
        if (rec) {
            return rec;
        } else {
            // create record and store window's state
            let newrec = this.update_state({state: 'normal'});
            this.mdi_widget.windowStateMap.set(this.element, newrec);
            return newrec;
        }
    };

    /**
     * Changes the state, and what depends on it: whether the content is
     * shown, and the icons of the buttons.  Not the geometry.
     * @param {string} state - 'normal', 'tiled', 'minimized' or 'maximized'.
     * @private
     */
    _setState(state) {
        const wasMinimized = (this.get_state().state === 'minimized');
        this.get_state().state = state;
        this._movedMinimized = false;
        this.child_container.style.display =
            (state === 'minimized') ? 'none' : '';
        this.minimizeButton.innerHTML =
            (state === 'minimized') ? ICONS.restore : ICONS.minimize;
        this.maximizeButton.innerHTML =
            (state === 'maximized') ? ICONS.restore : ICONS.maximize;
        if (wasMinimized) {
            this.mdi_widget._arrangeMinimized();
        }
    }

    /**
     * Returns the state of the window.
     * @returns {string} 'normal' (also if it is tiled), 'minimized' or
     *   'maximized'.
     */
    get_window_state() {
        return this._hasOwnGeometry() ? 'normal' : this.get_state().state;
    }

    /**
     * Minimizes, maximizes or restores the sub-window, and raises it.
     * @param {string} state - 'normal', 'minimized' or 'maximized'.
     */
    set_window_state(state) {
        const current = this.get_window_state();
        if (state === current) return;
        // (toggling the current state restores it)
        const toggled = (state === 'normal') ? current : state;
        if (toggled === 'minimized') {
            this.toggle_minimize();
        } else if (toggled === 'maximized') {
            this.toggle_maximize();
        }
    }

    /**
     * Does something for the user: fires the 'window-state' callback of the
     * MDIWidget if it changes the state.
     * @param {function} func - Called without arguments.
     * @private
     */
    _userDoes(func) {
        const before = this.get_window_state();
        func();
        const state = this.get_window_state();
        if (state !== before) {
            this.mdi_widget.make_callback('window-state', this.get_child(),
                                          state);
        }
    }

    /**
     * Notes that the sub-window was moved, if it is minimized: it then stays
     * where it is, and the others close the gap.
     * @private
     */
    _minimizedMoved() {
        if (this.get_state().state === 'minimized') {
            this._movedMinimized = true;
            this.mdi_widget._arrangeMinimized();
        }
    }

    /**
     * Whether the geometry is one to go back to, i.e. the sub-window is
     * neither minimized nor maximized.
     * @private
     */
    _hasOwnGeometry() {
        const state = this.get_state().state;
        return state !== 'minimized' && state !== 'maximized';
    }

    /**
     * Undoes minimizing or maximizing: goes back to the saved geometry.
     * @private
     */
    _restore() {
        if (this._hasOwnGeometry()) return;
        const rec = this.get_state();
        const style = this.element.style;
        style.width = rec.width;
        style.height = rec.height;
        style.left = rec.left;
        style.top = rec.top;
        this._setState('normal');
        this.mdi_widget._updateWorkspaceSize();
    }

    /**
     * Returns the child widget contained in this sub-window.
     * @returns {Widget} The child widget.
     */
    get_child() {
        return this.children[0];
    }

    /**
     * Makes the sub-window draggable via the given handle element.
     * @param {HTMLElement} element - The window element to move.
     * @param {HTMLElement} handle - The element that initiates dragging (title bar).
     */
    makeDraggable(element, handle) {
        let baseX, baseY;
        let offsetX, offsetY;
        let isMoving = false;
        let hasMoved = false;
        let rec = this.get_state();

        handle.addEventListener('mousedown', (e) => {
            if (e.button !== 0) return;  // left button only
            // a press on a button is not the start of a move
            if (e.target.closest('.mdi-button')) return;
            // a maximized window stays where it is
            if (this.get_state().state === 'maximized') return;
            e.preventDefault();
            let wsRect = this.mdi_widget.workspace.getBoundingClientRect();
            baseX = Math.floor(wsRect.left);
            baseY = Math.floor(wsRect.top);
            offsetX = Math.floor(e.x - this.element.getBoundingClientRect().left);
            offsetY = Math.floor(e.y - this.element.getBoundingClientRect().top);
            isMoving = true;
            hasMoved = false;
        });

        this.handleDrag = (e) => {
            if (isMoving) {
                const x = Math.floor(e.x - offsetX - baseX);
                const y = Math.floor(e.y - offsetY - baseY);

                element.style.left = x + 'px';
                element.style.top = y + 'px';
                hasMoved = true;
                if (this._hasOwnGeometry()) {
                    this.update_state(rec);
                }

                this.raise_();
                this.mdi_widget._updateWorkspaceSize();
            }
        };

        document.addEventListener('mousemove', this.handleDrag);
        document.addEventListener('mouseup', () => {
            if (isMoving) {
                isMoving = false;
                if (hasMoved) this._minimizedMoved();
                this.make_callback('move',
                    parseInt(element.style.left) || 0,
                    parseInt(element.style.top) || 0);
            }
        });
    }
    
    /**
     * Makes the sub-window resizable via grip handles at all four corners.
     * Grips appear on hover and allow dragging to resize from any corner.
     * @param {HTMLElement} element - The window element to resize.
     */
    makeResizable(element) {
        const corners = [
            { name: 'nw', cursor: 'nwse-resize' },
            { name: 'ne', cursor: 'nesw-resize' },
            { name: 'sw', cursor: 'nesw-resize' },
            { name: 'se', cursor: 'nwse-resize' },
        ];

        for (let corner of corners) {
            let grip = document.createElement('div');
            grip.className = 'mdi-grip mdi-grip-' + corner.name;
            grip.style.cursor = corner.cursor;

            // no inner content needed - CSS handles the triangle
            grip.innerHTML = '';

            element.appendChild(grip);
            this._setupCornerResize(element, grip, corner.name);
        }
    }

    /**
     * Sets up mouse event handling for a single corner resize grip.
     * @param {HTMLElement} element - The window element to resize.
     * @param {HTMLElement} grip - The grip DOM element.
     * @param {string} corner - Corner identifier: 'nw', 'ne', 'sw', or 'se'.
     */
    _setupCornerResize(element, grip, corner) {
        let startX, startY, startW, startH, startLeft, startTop;
        let rec = this.get_state();

        const onMouseMove = (e) => {
            let dx = e.clientX - startX;
            let dy = e.clientY - startY;
            const minW = 60;
            const minH = 40;

            if (dx === 0 && dy === 0 && !this._hasOwnGeometry()) return;
            // a minimized or maximized window becomes a normal one
            this._userDoes(() => {
                this._unshade();
                this._setState('normal');
            });

            if (corner === 'se') {
                element.style.width = Math.max(minW, startW + dx) + 'px';
                element.style.height = Math.max(minH, startH + dy) + 'px';
            } else if (corner === 'sw') {
                let newW = Math.max(minW, startW - dx);
                element.style.width = newW + 'px';
                element.style.left = (startLeft + startW - newW) + 'px';
                element.style.height = Math.max(minH, startH + dy) + 'px';
            } else if (corner === 'ne') {
                element.style.width = Math.max(minW, startW + dx) + 'px';
                let newH = Math.max(minH, startH - dy);
                element.style.height = newH + 'px';
                element.style.top = (startTop + startH - newH) + 'px';
            } else if (corner === 'nw') {
                let newW = Math.max(minW, startW - dx);
                element.style.width = newW + 'px';
                element.style.left = (startLeft + startW - newW) + 'px';
                let newH = Math.max(minH, startH - dy);
                element.style.height = newH + 'px';
                element.style.top = (startTop + startH - newH) + 'px';
            }

            this.update_state(rec);
            this.raise_();
            this.mdi_widget._updateWorkspaceSize();
        };

        const onMouseUp = () => {
            document.removeEventListener('mousemove', onMouseMove);
            document.removeEventListener('mouseup', onMouseUp);
            // nw/sw/ne corners also move the window origin.
            // 'resize' is emitted automatically via ResizeObserver.
            if (corner !== 'se') {
                this.make_callback('move',
                    parseInt(element.style.left) || 0,
                    parseInt(element.style.top) || 0);
            }
        };

        grip.addEventListener('mousedown', (e) => {
            if (e.button !== 0) return;  // left button only
            e.preventDefault();
            e.stopPropagation();
            startX = e.clientX;
            startY = e.clientY;
            // (without the border, like the size in the style)
            startW = element.clientWidth;
            startH = element.clientHeight;
            startLeft = parseInt(element.style.left) || 0;
            startTop = parseInt(element.style.top) || 0;
            document.addEventListener('mousemove', onMouseMove);
            document.addEventListener('mouseup', onMouseUp);
        });
    }

    /** Toggles the sub-window between minimized and normal states. */
    toggle_minimize() {
        const rec = this.get_state();
        if (rec.state === 'minimized') {
            this._restore();
        } else {
            // Minimize: save state, hide content, show only title bar
            if (this._hasOwnGeometry()) {
                this.update_state(rec);
            }
            this._setState('minimized');
            this.mdi_widget._placeMinimized(this);
        }

        this.raise_();
    }

    /** @private Gives a maximized sub-window the size of the workspace. */
    _fillWorkspace() {
        const workspace = this.mdi_widget._viewport;
        const pad = 5;
        const style = this.element.style;
        style.width = Math.max(
            0, Math.floor(workspace.clientWidth - pad)) + 'px';
        style.height = Math.max(
            0, Math.floor(workspace.clientHeight - pad)) + 'px';
        style.left = '0';
        style.top = '0';
    }

    /** Toggles the sub-window between maximized and normal states. */
    toggle_maximize() {
        const rec = this.get_state();
        if (rec.state === 'maximized') {
            this._restore();
        } else {
            this._unshade();
            // Maximize the window and store its state
            if (this._hasOwnGeometry()) {
                this.update_state(rec);
            }
            this._fillWorkspace();
            this._setState('maximized');
            this.mdi_widget._updateWorkspaceSize();
        }

        // Bring the window to the top when maximized or restored
        this.raise_();
    }

    /**
     * Whether this sub-window is strictly above all of the others.
     * @private
     */
    _isOnTop() {
        const zOf = (subwin) =>
            parseInt(subwin.get_element().style.zIndex, 10) || 0;
        const myZ = zOf(this);
        return this.mdi_widget.children.every(
            (subwin) => subwin === this || zOf(subwin) < myZ);
    }

    /** Raises the sub-window to the top of the z-order. */
    raise_() {
        // Place this window above all others.  Use (max existing z)+1
        // rather than children.length: the z-indices can drift above the
        // child count (e.g. after closing windows or repeated raise/lower),
        // which previously left a freshly added/raised window stacked
        // *under* existing ones, hiding it.
        let maxZ = 0;
        for (let subwin of this.mdi_widget.children) {
            if (subwin !== this) {
                let z = parseInt(subwin.get_element().style.zIndex, 10) || 0;
                if (z > maxZ) maxZ = z;
            }
        }
        this.element.style.zIndex = maxZ + 1;

        this.mdi_widget._refreshActiveSubWindow();
        this.mdi_widget.make_callback('page-switch', this.get_child());
    }

    /** Lowers the sub-window to the bottom of the z-order. */
    lower() {
        this.element.style.zIndex = 1;
        for (let subwin of this.mdi_widget.children) {
            if (subwin != this) {
                let win_elt = subwin.get_element();
                if (win_elt.style.zIndex == 1) {
                    win_elt.style.zIndex++;
                }
            }
        }

        this.mdi_widget._refreshActiveSubWindow();
        // TODO: some child should get the page-switch callback
        //this.mdi_widget.make_callback('page-switch', ??);
    }
    
    /**
     * Toggle "shaded" (rolled-up) state: collapse to just the title bar
     * in place, preserving the current x/y/width.  Different from
     * minimize, which auto-stacks at the bottom of the workspace.
     */
    toggle_shade() {
        // a minimized window has nothing more to hide
        if (this.get_state().state === 'minimized') return;
        if (this.element.classList.contains('mdi-shaded')) {
            this._unshade();
        } else {
            // Save current height so we can restore.
            this._savedHeight = this.element.style.height
                || (this.element.offsetHeight + 'px');
            this.element.classList.add('mdi-shaded');
            this.element.style.height = 'auto';
        }
        this.raise_();
    }

    /** @private Undo toggle_shade(), if shaded. */
    _unshade() {
        if (!this.element.classList.contains('mdi-shaded')) return;
        this.element.classList.remove('mdi-shaded');
        if (this._savedHeight != null) {
            this.element.style.height = this._savedHeight;
            const rec = this.get_state();
            if (rec.height === 'auto') {
                // (minimized while it was shaded)
                rec.height = this._savedHeight;
            }
            this._savedHeight = null;
        }
    }

    /** @private Build and show the right-click context menu.
     *  @param x mouse clientX
     *  @param y mouse clientY
     *  @param openEvent the originating mousedown event (for press-drag
     *    mode), or undefined for click-release callers.
     */
    _showContextMenu(x, y, openEvent) {
        // Lazy-import to avoid pulling WindowMenu into modules that
        // don't use it.  showWindowMenu lives at top-level scope of
        // this module file via the import below.
        let items = [];
        items.push({label: 'Raise', action: () => this.raise_()});
        items.push({label: 'Lower', action: () => this.lower()});
        items.push(null);
        if (this._shadeable) {
            items.push({
                label: this.element.classList.contains('mdi-shaded')
                    ? 'Unshade' : 'Shade',
                action: () => this.toggle_shade(),
            });
        }
        const rec = this.get_state();
        items.push({
            label: rec.state === 'minimized' ? 'Unminimize' : 'Minimize',
            action: () => this._userDoes(() => this.toggle_minimize()),
        });
        items.push({
            label: rec.state === 'maximized' ? 'Unmaximize' : 'Maximize',
            action: () => this._userDoes(() => this.toggle_maximize()),
        });
        if (this.mdi_widget.closable) {
            items.push(null);
            items.push({label: 'Close', action: () => this.signal_close()});
        }
        showWindowMenu(x, y, items, {armed: !!openEvent,
                                     openEvent: openEvent});
    }

    /**
     * Fires the 'page-close' callback: the user asks to close this
     * sub-window.  It is not closed: that is up to the application (e.g.
     * with MDIWidget.close_child() or remove()), which may ask the user
     * first, or keep it.
     */
    signal_close() {
        this.mdi_widget.make_callback('page-close', this.get_child());
    }

    /** Closes and removes this sub-window from the MDI workspace. */
    close() {
        let mdi = this.mdi_widget;
        mdi.remove_child(this);
        mdi.windowStateMap.delete(this.element);
        this.element.remove();
        mdi._arrangeMinimized();
        mdi._updateWorkspaceSize();
        mdi.make_callback('child-removed', this._child);
    }
}
    
/**
 * A Multiple Document Interface (MDI) workspace container.
 * Manages multiple draggable, resizable sub-windows with cascade and tile layouts.
 * @extends ContainerWidget
 *
 * Callbacks:
 * - 'page-switch': fired when a sub-window is raised/focused.
 * - 'page-close': fired when the user asks to close a sub-window (its
 *   close button, or Close in its menu).  The sub-window is not closed:
 *   the application closes it (close_child() or remove()) if it wants.
 * - 'window-state': fired with the child and 'normal', 'minimized' or
 *   'maximized' when the user changes the state of its sub-window.
 */
class MDIWidget extends ContainerWidget {

    /**
     * Creates a new MDI workspace.
     * @param {Object} [options] - Configuration options.
     * @param {HTMLElement} [options.element=null] - Optional pre-existing DOM element to use.
     * @param {boolean} [options.closable=true] - Whether sub-windows have a
     *   close button (and a Close item in their menu).
     */
    constructor(options = { }) {
        super();
        this.closable = this.get_option(options, 'closable', true);
        this.element = this.get_option(options, 'element', null);
        if (this.element == null) {
            this.element = document.createElement('div');
        }
        this.element.className = 'mdi-widget';

        // viewport clips the workspace
        this._viewport = document.createElement('div');
        this._viewport.className = 'mdi-viewport';
        this.element.appendChild(this._viewport);

        // inner workspace holds all sub-windows; sized to fit content
        this.workspace = document.createElement('div');
        this.workspace.className = 'mdi-workspace';
        this._viewport.appendChild(this.workspace);

        // custom scrollbars
        this._hScrollBar = new ScrollBar({orientation: 'horizontal'});
        this._vScrollBar = new ScrollBar({orientation: 'vertical'});
        this._hScrollBar.get_element().classList.add('mdi-hbar');
        this._vScrollBar.get_element().classList.add('mdi-vbar');

        this._corner = document.createElement('div');
        this._corner.className = 'mdi-scrollbar-corner';

        this.element.appendChild(this._hScrollBar.get_element());
        this.element.appendChild(this._vScrollBar.get_element());
        this.element.appendChild(this._corner);

        this._scrollTimer = null;
        this._scrollReady = false;

        // scrollbar callbacks
        this._hScrollBar.add_callback('activated', (w, pct) => {
            let maxScroll = this.workspace.scrollWidth - this._viewport.clientWidth;
            this._viewport.scrollLeft = pct * maxScroll;
            this._syncFromScroll();
        });
        this._vScrollBar.add_callback('activated', (w, pct) => {
            let maxScroll = this.workspace.scrollHeight - this._viewport.clientHeight;
            this._viewport.scrollTop = pct * maxScroll;
            this._syncFromScroll();
        });

        // native scroll (e.g. touch, programmatic)
        this._viewport.addEventListener('scroll', () => this._syncFromScroll());

        // prevent mouse wheel from scrolling the viewport
        this._viewport.addEventListener('wheel', (e) => {
            e.preventDefault();
        });

        this.windowStateMap = new Map();

        // observe viewport size changes
        this._resizeObserver = new ResizeObserver(() => {
            // maximized sub-windows still fill the area, and minimized ones
            // stay at the bottom
            for (let subwin of this.children) {
                if (subwin.get_window_state() === 'maximized') {
                    subwin._fillWorkspace();
                }
            }
            this._arrangeMinimized();
            this._updateWorkspaceSize();
        });
        this._resizeObserver.observe(this._viewport);

        for (let name of ['page-switch', 'page-close', 'window-state',
                          'scrolled']) {
            this.enable_callback(name);
        }

        requestAnimationFrame(() => { this._scrollReady = true; });
    }

    /**
     * Sets the workspace expansion resistance.
     * 0.0 = frictionless (workspace expands immediately with window movement).
     * 1.0 = locked (windows cannot be moved outside the workspace).
     * @param {number} value - Resistance factor between 0.0 and 1.0.
     */
    set_resistance(value) {
        this.resistance = Math.max(0, Math.min(1, value));
    }

    /**
     * Adds a child widget as a new sub-window in the MDI workspace.
     * @param {Widget} child - The widget to display in the sub-window.
     * @param {Object} [options] - Sub-window options.
     * @param {string} [options.title=''] - Window title text.
     * @param {number} [options.width=300] - Initial width in pixels.
     * @param {number} [options.height=300] - Initial height in pixels.
     * @param {string|null} [options.icon_url=null] - Title bar icon URL.
     * @param {number|null} [options.x=null] - Initial left position in pixels.
     * @param {number|null} [options.y=null] - Initial top position in pixels.
     * @param {string} [options.state='normal'] - 'normal', 'minimized' or
     *   'maximized'.
     * @returns {MDISubWindow} The created sub-window.
     */
    add_widget(child, options = { title: "", width: 300, height: 300, icon_url: null }) {
        const title = this.get_option(options, 'title', '');
        const width = this.get_option(options, 'width', 300);
        const height = this.get_option(options, 'height', 300);
        const icon_url = this.get_option(options, 'icon_url', default_icon_url);
        const x = this.get_option(options, 'x', null);
        const y = this.get_option(options, 'y', null);
        // shadeable defaults to true; pass shadeable: false to disable.
        const shadeable = this.get_option(options, 'shadeable', true);

        const subwin = new MDISubWindow(this, child, title, width, height,
                                        icon_url, {shadeable: shadeable});
        this.children.push(subwin);
        this.workspace.appendChild(subwin.get_element());

        if (x !== null && y !== null) {
            subwin.set_position(x, y);
        }

        subwin.raise_();
        subwin.set_window_state(this.get_option(options, 'state', 'normal'));
        this._updateWorkspaceSize();
        this.make_callback('child-added', child);
        return subwin;
    }
    
    /** Arranges all sub-windows in a cascading (staggered) layout. */
    cascade_windows() {
        let offsetX = 0;
        let offsetY = 0;
        let vpW = this._viewport.clientWidth;
        let vpH = this._viewport.clientHeight;

        for (let i = 0; i < this.children.length; i++) {
            let subwin = this.children[i];
            let win_elt = subwin.get_element();
            let rec = subwin.get_state();

            // restore saved size (e.g. after tile, minimize, maximize)
            win_elt.style.width = rec.width;
            win_elt.style.height = rec.height;
            win_elt.style.left = offsetX + 'px';
            win_elt.style.top = offsetY + 'px';
            win_elt.style.zIndex = i + 1;
            subwin._setState('normal');

            offsetX += 20;
            offsetY += 20;

            if (offsetX + win_elt.clientWidth > vpW) {
                offsetX = 0;
            }
            if (offsetY + win_elt.clientHeight > vpH) {
                offsetY = 0;
            }
        }
        this._updateWorkspaceSize();
    }

    /** Arranges all sub-windows in a tiled grid layout. */
    tile_windows() {
        const containerWidth = this._viewport.clientWidth;
        const containerHeight = this._viewport.clientHeight;
        const columns = Math.ceil(Math.sqrt(this.children.length));
        const rows = Math.ceil(this.children.length / columns);
        const tileWidth = containerWidth / columns;
        const tileHeight = containerHeight / rows;

        let row = 0;
        let col = 0;
        
        for (let subwin of this.children) {
            let win_elt = subwin.get_element();
            let rec = subwin.get_state();
            // save original size if in normal state, before tiling overwrites it
            if (rec.state === 'normal') {
                subwin.update_state(rec);
            }
            win_elt.style.width = tileWidth + 'px';
            win_elt.style.height = tileHeight + 'px';
            win_elt.style.left = col * tileWidth + 'px';
            win_elt.style.top = row * tileHeight + 'px';
            subwin._setState('tiled');

            col++;
            if (col >= columns) {
                col = 0;
                row++;
            }
        }
        this._updateWorkspaceSize();
    }

    /**
     * Places a sub-window that was just minimized: in the first free place
     * along the bottom of the workspace, from left to right and then upwards.
     * @param {MDISubWindow} subwin - The minimized sub-window.
     * @private
     */
    _placeMinimized(subwin) {
        const el = subwin.get_element();
        // just the title bar, with all of the title
        el.style.width = 'max-content';
        el.style.height = 'auto';
        this._placeInRow(el, this._getMinimized()
            .filter((other) => other !== subwin)
            .map((other) => other.get_element()));
        this._updateWorkspaceSize();
    }

    /** @private The minimized sub-windows. */
    _getMinimized() {
        return this.children.filter(
            (subwin) => subwin.get_state().state === 'minimized');
    }

    /**
     * Closes the gaps between the minimized sub-windows.  They keep their
     * order.  The ones that the user moved stay where they are.
     * @private
     */
    _arrangeMinimized() {
        const minimized = this._getMinimized();
        const placed = minimized.filter((s) => s._movedMinimized)
            .map((s) => s.get_element());
        const row = minimized.filter((s) => !s._movedMinimized)
            .map((s) => s.get_element());
        // from left to right and then upwards
        const bottom = (el) => el.offsetTop + el.offsetHeight;
        row.sort((a, b) => (bottom(b) - bottom(a)) ||
                           (a.offsetLeft - b.offsetLeft));
        for (let el of row) {
            this._placeInRow(el, placed);
            placed.push(el);
        }
    }

    /**
     * Moves an element to the first free place along the bottom, from left
     * to right and then upwards.
     * @param {HTMLElement} el - The element of a minimized sub-window.
     * @param {HTMLElement[]} otherElts - The ones that it shouldn't cover.
     * @private
     */
    _placeInRow(el, otherElts) {
        const gap = 2;
        const [w, h] = [el.offsetWidth, el.offsetHeight];
        const others = otherElts.map((o) => ({
            left: o.offsetLeft, top: o.offsetTop,
            right: o.offsetLeft + o.offsetWidth,
            bottom: o.offsetTop + o.offsetHeight}));

        const place = () => {
            let y = Math.max(0, this._viewport.clientHeight - h);
            for (;;) {
                const row = others.filter(
                    (o) => o.top < y + h && y < o.bottom);
                const xs = [0, ...row.map((o) => o.right + gap)];
                for (let x of xs.sort((a, b) => a - b)) {
                    const fits = (x === 0
                                  || x + w <= this._viewport.clientWidth);
                    if (fits && !row.some(
                        (o) => o.left < x + w && x < o.right)) {
                        return [x, y];
                    }
                }
                // no place left at all?
                if (h <= 0 || y < h) return [0, y];
                y -= h;
            }
        };
        const [x, y] = place();
        el.style.left = x + 'px';
        el.style.top = y + 'px';
    }

    /**
     * Updates the workspace div size to encompass all sub-windows,
     * then syncs the custom scrollbars.
     */
    _updateWorkspaceSize() {
        let maxRight = 0;
        let maxBottom = 0;
        let vw = this._viewport.clientWidth;
        let vh = this._viewport.clientHeight;

        for (let subwin of this.children) {
            let el = subwin.get_element();
            let left = parseInt(el.style.left) || 0;
            let top = parseInt(el.style.top) || 0;
            let right = left + el.offsetWidth;
            let bottom = top + el.offsetHeight;
            if (right > maxRight) maxRight = right;
            if (bottom > maxBottom) maxBottom = bottom;
        }

        this.workspace.style.width = Math.max(vw, maxRight) + 'px';
        this.workspace.style.height = Math.max(vh, maxBottom) + 'px';

        this._syncScrollbars();
    }

    /**
     * Updates scrollbar thumb sizes and visibility based on workspace vs viewport.
     * @private
     */
    _syncScrollbars() {
        if (!this._viewport || !this._hScrollBar
            || !this._hScrollBar.get_element()) return;
        let vw = this._viewport.clientWidth;
        let vh = this._viewport.clientHeight;
        let ww = this.workspace.scrollWidth;
        let wh = this.workspace.scrollHeight;

        let showH = ww > vw + 1;
        let showV = wh > vh + 1;

        this._hScrollBar.get_element().style.display = showH ? '' : 'none';
        this._vScrollBar.get_element().style.display = showV ? '' : 'none';
        this._corner.style.display = (showH && showV) ? '' : 'none';

        if (showH) {
            this._hScrollBar.set_thumb_percent(Math.min(1, vw / Math.max(1, ww)));
        }
        if (showV) {
            this._vScrollBar.set_thumb_percent(Math.min(1, vh / Math.max(1, wh)));
        }

        this._syncFromScroll();
    }

    /**
     * Sets the scroll position using percentages (0–1).
     * @param {number} h_pct - Horizontal scroll percentage.
     * @param {number} v_pct - Vertical scroll percentage.
     */
    set_scroll_position(h_pct, v_pct) {
        let maxX = this.workspace.scrollWidth - this._viewport.clientWidth;
        let maxY = this.workspace.scrollHeight - this._viewport.clientHeight;
        if (maxX > 0) this._viewport.scrollLeft = h_pct * maxX;
        if (maxY > 0) this._viewport.scrollTop = v_pct * maxY;
        this._scrollSilent = true;
        this._syncFromScroll();
        this._scrollSilent = false;
    }

    /**
     * Returns the current scroll position as [h_pct, v_pct] (0–1).
     * @returns {number[]}
     */
    get_scroll_position() {
        let maxX = this.workspace.scrollWidth - this._viewport.clientWidth;
        let maxY = this.workspace.scrollHeight - this._viewport.clientHeight;
        return [
            maxX > 0 ? this._viewport.scrollLeft / maxX : 0,
            maxY > 0 ? this._viewport.scrollTop / maxY : 0,
        ];
    }

    /**
     * Syncs scrollbar positions from the viewport's current scroll offset.
     * @private
     */
    _syncFromScroll() {
        let maxScrollX = this.workspace.scrollWidth - this._viewport.clientWidth;
        let maxScrollY = this.workspace.scrollHeight - this._viewport.clientHeight;

        let hPct = maxScrollX > 0 ? this._viewport.scrollLeft / maxScrollX : 0;
        let vPct = maxScrollY > 0 ? this._viewport.scrollTop / maxScrollY : 0;

        if (maxScrollX > 0) this._hScrollBar.set_scroll_percent(hPct);
        if (maxScrollY > 0) this._vScrollBar.set_scroll_percent(vPct);

        // Debounced scroll-end callback (suppressed for programmatic scrolls
        // and during initial construction before layout settles)
        if (this._scrollTimer) clearTimeout(this._scrollTimer);
        if (this._scrollReady && !this._scrollSilent) {
            this._scrollTimer = setTimeout(() => {
                this._scrollTimer = null;
                this.make_callback('scrolled', hPct, vPct);
            }, 150);
        }
    }

    /**
     * Returns the MDISubWindow containing the given child widget.
     * @param {Widget} child - The child widget to look up.
     * @returns {MDISubWindow|null} The sub-window, or null if not found.
     */
    get_subwin(child) {
        for (let subwin of this.children) {
            let subwin_child = subwin.get_child();
            if (subwin_child === child) {
                return subwin;
            }
        }
        return null;
    }

    /**
     * Changes the title shown on the sub-window of the given child widget.
     * @param {Widget} child - The child widget whose sub-window to retitle.
     * @param {string} title - The new title.
     */
    set_tab_title(child, title) {
        const subwin = this.get_subwin(child);
        if (subwin) {
            subwin.set_title(title);
        }
    }

    /**
     * Returns the content child widgets (not the MDISubWindow wrappers).
     * @returns {Widget[]} Array of content widgets.
     */
    get_children() {
        return this.children.map(subwin => subwin.get_child());
    }

    /**
     * Returns the MDISubWindow wrappers.
     * @returns {MDISubWindow[]} Array of sub-window objects.
     */
    get_subwindows() {
        return this.children.slice();
    }

    /**
     * Returns the configuration of the sub-window containing the given child.
     * @param {Widget} child - The child widget to look up.
     * @returns {Object|null} Configuration object with x, y, width, height,
     *   and title, or null if the child is not found.
     */
    get_configuration(child) {
        let subwin = this.get_subwin(child);
        if (subwin === null) {
            return null;
        }
        let style = subwin.get_element().style;
        return {
            x: parseInt(style.left, 10) || 0,
            y: parseInt(style.top, 10) || 0,
            width: parseInt(style.width, 10) || 0,
            height: parseInt(style.height, 10) || 0,
            title: subwin.titleText.innerHTML,
        };
    }

    /**
     * Moves the sub-window containing the given child widget.
     * @param {Widget} child - The child widget to look up.
     * @param {number} x - Left position in pixels.
     * @param {number} y - Top position in pixels.
     */
    move_child(child, x, y) {
        let subwin = this.get_subwin(child);
        if (subwin !== null) {
            subwin.set_position(x, y);
        }
    }

    /**
     * Resizes the sub-window containing the given child widget.
     * @param {Widget} child - The child widget to look up.
     * @param {number} width - Width in pixels.
     * @param {number} height - Height in pixels.
     */
    resize_child(child, width, height) {
        let subwin = this.get_subwin(child);
        if (subwin !== null) {
            subwin.resize(width, height);
        }
    }

    /**
     * Returns the size of the sub-window containing the given child.
     * @param {Widget} child - The child widget to look up.
     * @returns {number[]} [width, height] in pixels, or [0, 0] if not found.
     */
    get_child_size(child) {
        let subwin = this.get_subwin(child);
        if (subwin === null) return [0, 0];
        return subwin.get_size();
    }

    /**
     * Returns the position of the sub-window containing the given child.
     * @param {Widget} child - The child widget to look up.
     * @returns {number[]} [x, y] in pixels, or [0, 0] if not found.
     */
    get_child_position(child) {
        let subwin = this.get_subwin(child);
        if (subwin === null) return [0, 0];
        let style = subwin.get_element().style;
        return [parseInt(style.left, 10) || 0, parseInt(style.top, 10) || 0];
    }

    /**
     * Returns the 0-based index of the currently active (topmost) sub-window's
     * child widget, or -1 if there are no children.
     * @returns {number} The index, or -1.
     */
    get_index() {
        if (this.children.length === 0) return -1;
        // find the subwindow with the highest z-index
        let maxZ = -1;
        let activeIdx = 0;
        for (let i = 0; i < this.children.length; i++) {
            let z = parseInt(this.children[i].get_element().style.zIndex) || 0;
            if (z > maxZ) {
                maxZ = z;
                activeIdx = i;
            }
        }
        return activeIdx;
    }

    /**
     * Tag the topmost (active) sub-window with the `mdi-active` class
     * so its title bar can be styled distinctly, and clear it on the
     * others.  Called from raise_/lower (on MDISubWindow) and after
     * adding/removing children.
     * @private
     */
    _refreshActiveSubWindow() {
        let activeIdx = this.get_index();
        for (let i = 0; i < this.children.length; i++) {
            let el = this.children[i].get_element();
            if (i === activeIdx) {
                el.classList.add('mdi-active');
            } else {
                el.classList.remove('mdi-active');
            }
        }
    }

    /**
     * Raises the sub-window at the given index to the top (makes it active).
     * @param {number} index - 0-based index into the children list.
     */
    set_index(index) {
        if (index >= 0 && index < this.children.length) {
            let subwin = this.children[index];
            subwin.raise_();
        }
    }

    /**
     * Returns the index of the given child widget, or -1 if not found.
     * @param {Widget} child - The child widget to look up.
     * @returns {number} The 0-based index, or -1.
     */
    index_of(child) {
        for (let i = 0; i < this.children.length; i++) {
            if (this.children[i].get_child() === child) {
                return i;
            }
        }
        return -1;
    }

    /**
     * Returns the child widget at the given index, or null if out of range.
     * @param {number} index - 0-based index.
     * @returns {Widget|null} The child widget, or null.
     */
    index_to_widget(index) {
        if (index < 0 || index >= this.children.length) {
            return null;
        }
        return this.children[index].get_child();
    }

    /**
     * Closes and removes the sub-window containing the given child widget.
     * @param {Widget} child - The child widget whose sub-window to close.
     */
    /**
     * Removes a child widget (or its subwindow) from the MDI workspace.
     * Accepts either a content widget or an MDISubWindow.
     */
    remove(child, destroy=false) {
        let subwin = this.get_subwin(child);
        if (subwin !== null) {
            subwin.close();
        } else {
            // Maybe it's a subwindow directly
            super.remove(child, destroy);
        }
    }

    /**
     * Override remove_child to suppress the base class child-removed
     * callback — MDISubWindow.close() fires it with the content widget.
     */
    remove_child(child) {
        let idx = this.children.indexOf(child);
        if (idx > -1) {
            this.children.splice(idx, 1);
        }
        this._refreshActiveSubWindow();
        return idx;
    }

    close_child(child) {
        let subwin = this.get_subwin(child);
        if (subwin !== null) {
            subwin.close();
        }
    }

    /**
     * Lowers the sub-window of the given child below the others.  (To raise
     * it, use set_index().)
     * @param {Widget} child - The child widget to look up.
     */
    lower_child(child) {
        this.get_subwin(child)?.lower();
    }

    /**
     * Minimizes, maximizes or restores the sub-window of the given child.
     * This doesn't fire 'window-state', which is for the user's changes.
     * @param {Widget} child - The child widget to look up.
     * @param {string} state - 'normal', 'minimized' or 'maximized'.
     */
    set_child_state(child, state) {
        this.get_subwin(child)?.set_window_state(state);
    }

    /**
     * Returns the state of the sub-window of the given child.
     * @param {Widget} child - The child widget to look up.
     * @returns {string} 'normal', 'minimized' or 'maximized'.
     */
    get_child_state(child) {
        return this.get_subwin(child)?.get_window_state() ?? 'normal';
    }

}

export { MDISubWindow, MDIWidget };

