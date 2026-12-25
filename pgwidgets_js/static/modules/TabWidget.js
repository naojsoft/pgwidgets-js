"use_strict";

import {ContainerWidget} from "./Widget.js";

/**
 * MIME type under which a tab drag carries its (JSON) description.
 * Only drags within the same page are acted on; the description leaves
 * room for drags between pages in the future.
 */
const TAB_MIME_TYPE = 'application/x-pgwidgets-tab';

// the tab being dragged, if any: {src, tab_id, child}.  The browser
// hides the dragged data until the drop, so the drop targets look here
// to decide whether they would accept it.
let _tabDrag = null;

// the drop handlers for the "desktop" (the page background), which
// take tabs that are detached from their TabWidget
let _desktopInstalled = false;

function _isDesktop(target) {
    return (target === document.body || target === document.documentElement);
}

function _canDetach(drag) {
    const src = drag.src;
    const cbs = src.cb['page-detach'];
    return src.detachable && cbs !== undefined && cbs.length > 0;
}

function _installDesktop() {
    if (_desktopInstalled) return;
    _desktopInstalled = true;
    document.addEventListener('dragover', (event) => {
        if (_tabDrag !== null && _isDesktop(event.target)
                && _canDetach(_tabDrag)) {
            event.preventDefault();
            event.dataTransfer.dropEffect = 'move';
        }
    });
    document.addEventListener('drop', (event) => {
        if (_tabDrag !== null && _isDesktop(event.target)
                && _canDetach(_tabDrag)) {
            event.preventDefault();
            const drag = _tabDrag;
            _tabDrag = null;
            drag.src.make_callback('page-detach', drag.child,
                                   event.pageX, event.pageY);
        }
    });
}

/**
 * A tabbed container widget similar to Qt's QTabWidget.
 * Displays child widgets as selectable tabs with support for closable tabs,
 * drag-to-reorder, and configurable tab positions (top, bottom, left, right).
 * @extends ContainerWidget
 *
 * Callbacks:
 * - 'page-switch': fired when the active tab changes.
 * - 'page-close': fired when a tab close button is clicked.
 * - 'page-move' (src, child, index): fired on the destination after a
 *   tab has been dragged here from TabWidget `src` and inserted at
 *   `index`.
 * - 'page-reorder' (child, index): fired after a tab has been dragged
 *   to position `index` within this widget.
 * - 'page-detach' (child, x, y): fired when a tab is dropped on the page
 *   background at page position x, y.  The tab is NOT removed: it is up
 *   to the handler to give it a new home (e.g. a TabWidget in a new
 *   TopLevel).  A tab can be dropped there only if someone handles this.
 *
 * Dragging tabs:
 * - `reorderable`: a tab can be dragged to another position in the tab bar
 * - `movable`: a tab can be dragged to another movable TabWidget having
 *   the same `group`; it can be dropped on that widget's tab bar or page
 * - `detachable`: a tab can be dropped on the page background
 * A drop anywhere else cancels the drag.
 */
class TabWidget extends ContainerWidget {

    /**
     * Creates a new TabWidget.
     * @param {Object} [options] - Configuration options.
     * @param {boolean} [options.closable=false] - Whether tabs have close buttons.
     * @param {boolean} [options.reorderable=false] - Whether tabs can be reordered by dragging.
     * @param {boolean} [options.movable=false] - Whether tabs can be dragged to another TabWidget of the same group.
     * @param {boolean} [options.detachable=false] - Whether tabs can be dropped on the page background.
     * @param {number} [options.group=0] - Tabs move only between TabWidgets of the same group.
     * @param {string} [options.tab_position='top'] - Position of tabs: 'top', 'bottom', 'left', 'right', or 'none'.
     * @param {HTMLElement} [options.element=null] - Optional pre-existing DOM element to use.
     */
    constructor(options = { closable: false, reorderable: false, tab_position: 'top' }) {
        super();
        this.element = this.get_option(options, 'element', null);
        if (this.element == null) {
            this.element = document.createElement('div');
        }
        this.element.className = 'tab-widget';
        this.tabs = [];
        this.tab_info = new Map();
        this.tab_id_counter = 0;
        this.current_tab_id = -1;
        this.closable = false;
        this.closable = this.get_option(options, 'closable', false);
        this.reorderable = this.get_option(options, 'reorderable', false);
        this.movable = this.get_option(options, 'movable', false);
        this.detachable = this.get_option(options, 'detachable', false);
        this.group = this.get_option(options, 'group', 0);
        this.tabPos = this.get_option(options, 'tab_position', 'top');

        this.tabContentContainer = document.createElement('div');
        this.tabContentContainer.className = 'tab-content-container';

        if (this.tabPos !== 'none') {
            this.tabHeader = document.createElement('div');
            this.tabHeader.className = 'tab-header';
        }

        this.set_tab_position(this.tabPos);

        for (let name of ['page-switch', 'page-close', 'page-move',
                          'page-reorder', 'page-detach']) {
            this.enable_callback(name);
        }

        // tabs dragged from another TabWidget can be dropped anywhere
        // on this one
        this.element.addEventListener('dragover', this._handleDragOver);
        this.element.addEventListener('drop', this._handleDrop);
        if (this.detachable) {
            _installDesktop();
        }
    }

    /**
     * Returns the tab record for the given tab ID.
     * @param {string} tab_id - The internal tab identifier.
     * @returns {Object|null} The tab record {title, content, tabButton, child}, or null.
     */
    get_child(tab_id) {
        for (let [_tab_id, tab_rec] of this.tab_info.entries()) {
            if (_tab_id === tab_id) {
                return tab_rec;
            }
        }
        return null;
    }
    
    /**
     * Returns the internal tab ID for the given child widget.
     * @param {Widget} child - The child widget to look up.
     * @returns {string|null} The tab ID, or null if not found.
     */
    get_tab_id(child) {
        for (let [tab_id, tab_rec] of this.tab_info.entries()) {
            if (tab_rec.child == child) {
                return tab_id;
            }
        }
        return null;
    }
    
    _addTab(title, child, index = -1) {
        if (index < 0 || index > this.tabs.length) {
            index = this.tabs.length;
        }
        const tab_id = `tab_${this.tab_id_counter++}`;
        let tabButton = null;
        let closeButton = null;
        let content = child.get_element();
        
        if (this.tabPos !== 'none') {
            tabButton = document.createElement('button');
            tabButton.textContent = title;

            if (this.closable) {
                closeButton = document.createElement('span');
                closeButton.className = 'tab-close';
                closeButton.innerHTML =
                    '<svg viewBox="0 0 10 10">' +
                    '<line x1="1" y1="1" x2="9" y2="9"/>' +
                    '<line x1="9" y1="1" x2="1" y2="9"/>' +
                    '</svg>';
                closeButton.addEventListener('click', (event) => {
                    event.stopPropagation();
                    this.signal_close(tab_id);
                });
                tabButton.appendChild(closeButton);
            }

            if (this.reorderable || this.movable || this.detachable) {
                tabButton.setAttribute('draggable', true);
                tabButton.classList.add('draggable');
                tabButton.addEventListener('dragstart', (event) => this._handleDragStart(event, tab_id));
                tabButton.addEventListener('dragend', this._handleDragEnd);
            }

            tabButton.addEventListener('click', () => this._showTab(tab_id));

            if (index < this.tabs.length) {
                const before = this.tab_info.get(this.tabs[index]).tabButton;
                this.tabHeader.insertBefore(tabButton, before);
            } else {
                this.tabHeader.appendChild(tabButton);
            }
        }

        let tab_rec = { title, content, tabButton, closeButton, child };
        this.tab_info.set(tab_id, tab_rec);
        this.tabs.splice(index, 0, tab_id);

        if (this.tabs.length === 1) {
            this._showTab(tab_id);
        }
        return tab_id;
    }

    _showTab(tab_id) {
        const tab_rec = this.tab_info.get(tab_id);
        if (tab_rec && tab_id !== this.current_tab_id) {
            if (this.current_tab_id !== -1) {
                const cur_tab_rec = this.tab_info.get(this.current_tab_id);
                if (cur_tab_rec.tabButton !== null) {
                    cur_tab_rec.tabButton.classList.remove('active');
                }
                this.tabContentContainer.removeChild(cur_tab_rec.content);
            }

            this.current_tab_id = tab_id;
            if (tab_rec.tabButton !== null) {
                tab_rec.tabButton.classList.add('active');
            }
            this.tabContentContainer.appendChild(tab_rec.content);

            const tab_index = this.tabs.indexOf(tab_id);
            this.make_callback('page-switch', tab_rec.child, tab_index);
        }
    }

    _closeTab(tab_id) {
        const tab_rec = this.tab_info.get(tab_id);
        if (tab_rec) {
            const was_current = (tab_id === this.current_tab_id);
            if (was_current) {
                this.current_tab_id = -1;
            }

            // remove content and tab button from the DOM
            const index = this.tabs.indexOf(tab_id);
            this.tabs.splice(index, 1);
            if (tab_rec.tabButton !== null) {
                this.tabHeader.removeChild(tab_rec.tabButton);
            }
            // only the current tab's content is in the container
            if (tab_rec.content.parentNode === this.tabContentContainer) {
                this.tabContentContainer.removeChild(tab_rec.content);
            }
            this.tab_info.delete(tab_id);

            // if the current tab was closed and there are any tabs left
            // to show, show one
            if (was_current && this.tabs.length > 0) {
                const new_index = Math.min(index, this.tabs.length - 1);
                let new_tab_id = this.tabs[new_index];
                this._showTab(new_tab_id);
            }
        }
    }

    // --- dragging tabs ---

    _handleDragStart(event, tab_id) {
        const tab_rec = this.tab_info.get(tab_id);
        if (!tab_rec) return;
        _tabDrag = { src: this, tab_id: tab_id, child: tab_rec.child };
        event.dataTransfer.effectAllowed = 'move';
        event.dataTransfer.setData(TAB_MIME_TYPE, JSON.stringify(
            { group: this.group, title: tab_rec.title,
              index: this.tabs.indexOf(tab_id) }));
        event.target.classList.add('dragging');
        if (this.detachable) {
            _installDesktop();
        }
    }

    _handleDragEnd = (event) => {
        event.target.classList.remove('dragging');
        _tabDrag = null;
    }

    /**
     * True if this widget would take the tab being dragged, if it were
     * dropped on `target` (a DOM element in this widget).
     */
    _acceptsDrag(drag, target) {
        if (drag.src === this) {
            // only a reorder, within the tab bar
            return (this.reorderable && this.tabHeader !== undefined
                    && this.tabHeader.contains(target));
        }
        if (!(this.movable && drag.src.movable
              && drag.src.group === this.group)) {
            return false;
        }
        if (drag.src.get_tab_id(drag.child) !== drag.tab_id) {
            return false;   // no longer there
        }
        // a tab can't be dropped into a widget inside of itself
        return !drag.child.get_element().contains(this.element);
    }

    /** The index at which a tab dropped at (x, y) would be inserted. */
    _dropIndex(x, y) {
        const vertical = (this.tabPos === 'left' || this.tabPos === 'right');
        for (let i = 0; i < this.tabs.length; i++) {
            const btn = this.tab_info.get(this.tabs[i]).tabButton;
            if (btn === null) continue;
            const r = btn.getBoundingClientRect();
            if (vertical ? (y < r.top + r.height / 2)
                         : (x < r.left + r.width / 2)) {
                return i;
            }
        }
        return this.tabs.length;
    }

    _handleDragOver = (event) => {
        if (_tabDrag === null || !this._acceptsDrag(_tabDrag, event.target)) {
            // let an enclosing widget, or the desktop, consider it
            return;
        }
        event.preventDefault();
        event.stopPropagation();
        event.dataTransfer.dropEffect = 'move';
    }

    _handleDrop = (event) => {
        if (_tabDrag === null || !this._acceptsDrag(_tabDrag, event.target)) {
            return;
        }
        event.preventDefault();
        event.stopPropagation();
        const drag = _tabDrag;
        _tabDrag = null;

        let index = this.tabs.length;
        if (this.tabHeader !== undefined
                && this.tabHeader.contains(event.target)) {
            index = this._dropIndex(event.clientX, event.clientY);
        }
        if (drag.src === this) {
            const old_index = this.tabs.indexOf(drag.tab_id);
            if (index > old_index) {
                index -= 1;  // allow for the tab leaving its old place
            }
            if (index !== old_index) {
                this.move_tab(drag.child, index);
                this.make_callback('page-reorder', drag.child, index);
            }
        } else {
            this.move_tab_from(drag.src, drag.child, index);
            this.make_callback('page-move', drag.src, drag.child,
                               this.index_of(drag.child));
        }
    }

    /**
     * Moves the tab holding `child` to position `index` in this widget
     * and makes it the current tab.  Fires no callbacks.
     * @param {Widget} child - The child widget whose tab to move.
     * @param {number} index - Its new 0-based position.
     */
    move_tab(child, index) {
        const tab_id = this.get_tab_id(child);
        if (tab_id === null) return;
        const old_index = this.tabs.indexOf(tab_id);
        index = Math.max(0, Math.min(index, this.tabs.length - 1));
        this.tabs.splice(old_index, 1);
        this.tabs.splice(index, 0, tab_id);
        const btn = this.tab_info.get(tab_id).tabButton;
        if (btn !== null) {
            const next = (index + 1 < this.tabs.length)
                ? this.tab_info.get(this.tabs[index + 1]).tabButton : null;
            this.tabHeader.insertBefore(btn, next);
        }
        // keep the children in tab order
        const idx = this.children.indexOf(child);
        if (idx > -1) {
            this.children.splice(idx, 1);
            this.children.splice(index, 0, child);
        }
        this._showTab(tab_id);
    }

    /**
     * Moves the tab holding `child` from TabWidget `src` to position
     * `index` in this widget (appended if -1) and makes it the current
     * tab.  Fires no 'page-move' callback.
     * @param {TabWidget} src - The TabWidget the tab is in.
     * @param {Widget} child - The child widget whose tab to move.
     * @param {number} [index=-1] - Its position in this widget.
     */
    move_tab_from(src, child, index = -1) {
        const tab_id = src.get_tab_id(child);
        if (tab_id === null) return;
        const title = src.tab_info.get(tab_id).title;
        src.remove(child);
        this.insert_widget(index, child, { title: title });
        this.show_widget(child);
    }

    /**
     * Fires the 'page-close' callback for the given tab.
     * @param {string} tab_id - The tab to signal close for.
     */
    signal_close(tab_id) {
        const close_rec = this.tab_info.get(tab_id);
        if (close_rec) {
            this.make_callback('page-close', close_rec.child);
        }
    }

    /**
     * Adds a child widget as a new tab.
     * @param {Widget} child - The widget to add.
     * @param {Object} [options] - Tab options.
     * @param {string} [options.title=''] - The title shown on the tab header.
     */
    add_widget(child, options = { title: "" }) {
        this.insert_widget(-1, child, options);
    }

    /**
     * Inserts a child widget as a new tab at the given position.
     * @param {number} index - The 0-based position; -1 appends.
     * @param {Widget} child - The widget to add.
     * @param {Object} [options] - Tab options.
     * @param {string} [options.title=''] - The title shown on the tab header.
     */
    insert_widget(index, child, options = { title: "" }) {
        if (index < 0 || index > this.tabs.length) {
            index = this.tabs.length;
        }
        const title = (options && options.title) ? options.title : "";
        this._addTab(title, child, index);
        this.children.splice(index, 0, child);
        this.make_callback('child-added', child);
    }
    
    /**
     * Switches to the tab containing the given child widget.
     * @param {Widget} child - The child widget to display.
     */
    show_widget(child) {
        const tab_id = this.get_tab_id(child);
        if (tab_id !== null) {
            this._showTab(tab_id);
        }
    }
    
    /**
     * Closes (removes) the tab containing the given child widget.
     * @param {Widget} child - The child widget whose tab to close.
     */
    /**
     * Removes a child widget from the tab widget, cleaning up the
     * tab button and metadata.
     * @param {Widget} child - The child widget to remove.
     * @param {boolean} [destroy=false] - If true, also destroy the child.
     */
    remove(child, destroy=false) {
        const tab_id = this.get_tab_id(child);
        if (tab_id !== null) {
            this._closeTab(tab_id);
        }
        super.remove(child, destroy);
    }

    close_widget(child) {
        this.remove(child);
    }

    /**
     * Switches to the tab at the given index.
     * @param {number} index - The 0-based tab index to display.
     */
    set_index(index) {
        const tab_id = this.tabs[index];
        this._showTab(tab_id);
    }

    /**
     * Returns the index of the currently displayed tab.
     * @returns {number} The 0-based tab index, or -1 if no tab is shown.
     */
    get_index() {
        if (this.current_tab_id === -1) {
            return -1;
        }
        const index = this.tabs.indexOf(this.current_tab_id);
        return index;
    }

    /**
     * Changes the title shown on the tab of the given child widget.  The
     * tab keeps the new title if it is later moved to another TabWidget.
     * @param {Widget} child - The child widget whose tab to retitle.
     * @param {string} title - The new title.
     */
    set_tab_title(child, title) {
        const tab_id = this.get_tab_id(child);
        if (tab_id === null) return;
        const tab_rec = this.tab_info.get(tab_id);
        tab_rec.title = title;
        const button = tab_rec.tabButton;
        if (button) {
            // setting the text removes the close button: put it back
            button.textContent = title;
            if (tab_rec.closeButton) {
                button.appendChild(tab_rec.closeButton);
            }
        }
    }

    /**
     * Highlights the tab for the given child widget with a background color.
     * Pass null to restore the default background.
     * @param {Widget} child - The child widget whose tab to highlight.
     * @param {string|null} bgcolor - CSS background color, or null to clear.
     */
    highlight_tab(child, bgcolor) {
        const tab_id = this.get_tab_id(child);
        if (tab_id === null) return;
        const tab_rec = this.tab_info.get(tab_id);
        if (tab_rec && tab_rec.tabButton) {
            tab_rec.tabButton.style.backgroundColor = bgcolor !== null ? bgcolor : '';
        }
    }

    /**
     * Returns the child widget at the given tab index, or null if out of range.
     * @param {number} index - The 0-based tab index.
     * @returns {Widget|null} The child widget, or null.
     */
    index_to_widget(index) {
        if (index < 0 || index >= this.tabs.length) {
            return null;
        }
        const tab_id = this.tabs[index];
        const tab_rec = this.tab_info.get(tab_id);
        return tab_rec ? tab_rec.child : null;
    }

    /**
     * Returns the tab index of the given child widget.
     * @param {Widget} child - The child widget to look up.
     * @returns {number} The 0-based tab index, or -1 if not found.
     */
    index_of(child) {
        const tab_id = this.get_tab_id(child);
        if (tab_id === null) {
            return -1;
        }
        return this.tabs.indexOf(tab_id);
    }

    /**
     * Sets the tab header position. Rearranges the DOM and updates CSS classes.
     * @param {string} tabpos - Position: 'top', 'bottom', 'left', or 'right'.
     */
    set_tab_position(tabpos) {
        this.tabPos = tabpos;

        // remove position-related classes
        this.element.classList.remove('vertical', 'tab-header-bottom',
                                     'tab-header-left', 'tab-header-right');

        // detach header and content so we can reorder them
        if (this.tabHeader && this.tabHeader.parentElement) {
            this.element.removeChild(this.tabHeader);
        }
        if (this.tabContentContainer.parentElement) {
            this.element.removeChild(this.tabContentContainer);
        }

        if (tabpos === 'none') {
            this.element.appendChild(this.tabContentContainer);
        } else if (tabpos === 'bottom') {
            this.element.classList.add('tab-header-bottom');
            this.element.appendChild(this.tabContentContainer);
            this.element.appendChild(this.tabHeader);
        } else if (tabpos === 'left') {
            this.element.classList.add('vertical', 'tab-header-left');
            this.element.appendChild(this.tabHeader);
            this.element.appendChild(this.tabContentContainer);
        } else if (tabpos === 'right') {
            this.element.classList.add('vertical', 'tab-header-right');
            this.element.appendChild(this.tabContentContainer);
            this.element.appendChild(this.tabHeader);
        } else {
            // 'top' (default)
            this.element.appendChild(this.tabHeader);
            this.element.appendChild(this.tabContentContainer);
        }
    }

}

/**
 * A stack of widgets where only one is visible at a time (no tab headers).
 * Equivalent to a TabWidget with tab_position='none'.
 * @extends TabWidget
 */
class StackWidget extends TabWidget {

    /**
     * Creates a new StackWidget.
     * @param {Object} [options] - Configuration options.
     * @param {HTMLElement} [options.element=null] - Optional pre-existing DOM element to use.
     */
    constructor(options = {}) {
        const element = options.element || null;
        super({ element: element, closable: false, reorderable: false,
                tab_position: 'none' });
    }
}

export { TabWidget, StackWidget };
