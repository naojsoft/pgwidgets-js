"use_strict";

import {ContainerWidget} from "./Widget.js";

/**
 * A CSS Grid-based table layout container, similar to Qt's QGridLayout.
 * Widgets are placed at (row, col) positions using 0-based indices.
 * The grid auto-expands when widgets are placed beyond the current bounds.
 * Supports dynamic row/column insertion, appending, and deletion.
 * @extends ContainerWidget
 */
class GridBox extends ContainerWidget {

    /**
     * Creates a new GridBox layout.
     * @param {Object} [options] - Configuration options.
     * @param {number} [options.rows=1] - Initial number of rows.
     * @param {number} [options.columns=1] - Initial number of columns.
     * @param {number[]} [options.row_stretch=[]] - The stretch of each row (see set_row_stretch()).
     * @param {number[]} [options.column_stretch=[]] - The stretch of each column.
     * @param {HTMLElement} [options.element=null] - Optional pre-existing DOM element to use.
     */
    constructor(options={}) {
        super();
        this.element = this.get_option(options, 'element', null);
        if (this.element == null) {
            this.element = document.createElement('div');
        }
        this.element.className = 'gridbox-widget';

        this.rows = this.get_option(options, 'rows', 1);
        this.columns = this.get_option(options, 'columns', 1);

        this.element.style.display = 'grid';
        this._rowStretch = [...this.get_option(options, 'row_stretch', [])];
        this._columnStretch = [
            ...this.get_option(options, 'column_stretch', [])];
        this._update_grid();
        this.element.style.gap = '2px';

        // map from child -> {row, col} for removal
        this.cellMap = new Map();

    }

    _update_grid() {
        // NOTE: without any stretch, 'auto' tracks share the extra space
        const tracks = (size, stretch) => Array.from(
            { length: size },
            (_, i) => (stretch[i] > 0 ?
                       `minmax(min-content, ${stretch[i]}fr)` : 'auto')
        ).join(' ');
        this.element.style.gridTemplateRows =
            tracks(this.rows, this._rowStretch);
        this.element.style.gridTemplateColumns =
            tracks(this.columns, this._columnStretch);
    }

    /** @private */
    _setStretch(array, index, stretch) {
        if (!(index >= 0 && stretch >= 0)) {
            throw new RangeError(
                `invalid index or stretch: ${index}, ${stretch}`);
        }
        while (array.length <= index) array.push(0);
        array[index] = stretch;
        this._update_grid();
    }

    /**
     * Sets the share of the extra height that a row gets.  If this is set
     * for some rows, the others only get the height that they need.
     * @param {number} row - 0-based row index (may be a row that is added later).
     * @param {number} stretch - The share, relative to that of the other rows; 0 for none.
     */
    set_row_stretch(row, stretch) {
        this._setStretch(this._rowStretch, row, stretch);
    }

    /**
     * Sets the share of the extra width that a column gets.  If this is set
     * for some columns, the others only get the width that they need.
     * @param {number} col - 0-based column index (may be a column that is added later).
     * @param {number} stretch - The share, relative to that of the other columns; 0 for none.
     */
    set_column_stretch(col, stretch) {
        this._setStretch(this._columnStretch, col, stretch);
    }

    /**
     * Adds a widget at the specified grid position, in place of the widget
     * that is there (if any). Auto-expands the grid if needed.
     * @param {Widget} child - The widget to add.
     * @param {number} row - 0-based row index.
     * @param {number} col - 0-based column index.
     */
    add_widget(child, row, col) {
        // expand grid if needed
        if (row >= this.rows) {
            this.rows = row + 1;
        }
        if (col >= this.columns) {
            this.columns = col + 1;
        }
        this._update_grid();

        if (this.cellMap.has(child)) {
            // move it
            this.remove(child);
        }

        // take the place of the widget that is in the cell
        let old_child = this.get_widget_at_cell(row, col);
        if (old_child !== null) {
            this.remove(old_child);
        }

        let elt = child.get_element();
        // CSS grid uses 1-based indices
        elt.style.gridRow = (row + 1).toString();
        elt.style.gridColumn = (col + 1).toString();
        elt.style.minWidth = '0';
        elt.style.minHeight = '0';

        this.cellMap.set(child, {row: row, col: col});
        super.add_child(child);
        this.element.appendChild(elt);
    }

    /**
     * Removes a widget from the grid.
     * @param {Widget} child - The widget to remove.
     */
    remove(child) {
        this.cellMap.delete(child);
        let idx = this.children.indexOf(child);
        if (idx > -1) {
            this.children.splice(idx, 1);
            this.element.removeChild(child.get_element());
        }
    }

    /**
     * Sets the vertical gap between rows.
     * @param {number} px - Spacing in pixels.
     */
    set_row_spacing(px) {
        this.element.style.rowGap = px + 'px';
    }

    /**
     * Sets the horizontal gap between columns.
     * @param {number} px - Spacing in pixels.
     */
    set_column_spacing(px) {
        this.element.style.columnGap = px + 'px';
    }

    /**
     * Sets both row and column spacing to the same value.
     * @param {number} px - Spacing in pixels.
     */
    set_spacing(px) {
        this.element.style.gap = px + 'px';
    }

    /**
     * Returns the current grid dimensions.
     * @returns {number[]} A [rows, columns] array.
     */
    get_row_column_count() {
        return [this.rows, this.columns];
    }

    /**
     * Returns the widget at the specified grid cell, or null if empty.
     * @param {number} row - 0-based row index.
     * @param {number} col - 0-based column index.
     * @returns {Widget|null} The widget at the cell, or null.
     */
    get_widget_at_cell(row, col) {
        for (let [child, pos] of this.cellMap.entries()) {
            if (pos.row === row && pos.col === col) {
                return child;
            }
        }
        return null;
    }

    /**
     * Inserts a new row at the given index, shifting existing rows down.
     * @param {number} index - 0-based row index where the new row is inserted.
     * @param {Widget[]|null} [widgets=null] - Optional array of widgets to place in the new row.
     */
    insert_row(index, widgets=null) {
        // shift all widgets at or below index down by one row
        for (let [child, pos] of this.cellMap.entries()) {
            if (pos.row >= index) {
                pos.row += 1;
                child.get_element().style.gridRow = (pos.row + 1).toString();
            }
        }
        if (index < Math.min(this.rows, this._rowStretch.length)) {
            this._rowStretch.splice(index, 0, 0);
        }
        this.rows += 1;

        // add widgets to the new row if provided
        if (widgets !== null) {
            for (let c = 0; c < widgets.length; c++) {
                this.add_widget(widgets[c], index, c);
            }
        }

        this._update_grid();
    }

    /**
     * Appends a new row at the bottom of the grid.
     * @param {Widget[]} widgets - Array of widgets to place in the new row.
     */
    append_row(widgets) {
        let row = this.rows;
        for (let c = 0; c < widgets.length; c++) {
            this.add_widget(widgets[c], row, c);
        }
    }

    /**
     * Deletes a row and all its widgets, shifting rows below it up.
     * Throws a RangeError if there is no such row.
     * @param {number} index - 0-based row index to delete.
     */
    delete_row(index) {
        if (index < 0 || index >= this.rows) {
            throw new RangeError(`no row ${index} in a grid of ${this.rows}`);
        }
        // remove all widgets in the target row
        let toRemove = [];
        for (let [child, pos] of this.cellMap.entries()) {
            if (pos.row === index) {
                toRemove.push(child);
            }
        }
        for (let child of toRemove) {
            this.remove(child);
        }

        // shift all widgets below the deleted row up by one
        for (let [child, pos] of this.cellMap.entries()) {
            if (pos.row > index) {
                pos.row -= 1;
                child.get_element().style.gridRow = (pos.row + 1).toString();
            }
        }
        this._rowStretch.splice(index, 1);
        this.rows = Math.max(1, this.rows - 1);
        this._update_grid();
    }
    /**
     * Inserts a new column at the given index, shifting existing columns right.
     * @param {number} index - 0-based column index where the new column is inserted.
     * @param {Widget[]|null} [widgets=null] - Optional array of widgets to place in the new column.
     */
    insert_column(index, widgets=null) {
        // shift all widgets at or to the right of index over by one column
        for (let [child, pos] of this.cellMap.entries()) {
            if (pos.col >= index) {
                pos.col += 1;
                child.get_element().style.gridColumn = (pos.col + 1).toString();
            }
        }
        if (index < Math.min(this.columns, this._columnStretch.length)) {
            this._columnStretch.splice(index, 0, 0);
        }
        this.columns += 1;

        // add widgets to the new column if provided
        if (widgets !== null) {
            for (let r = 0; r < widgets.length; r++) {
                this.add_widget(widgets[r], r, index);
            }
        }

        this._update_grid();
    }

    /**
     * Appends a new column at the right side of the grid.
     * @param {Widget[]} widgets - Array of widgets to place in the new column.
     */
    append_column(widgets) {
        let col = this.columns;
        for (let r = 0; r < widgets.length; r++) {
            this.add_widget(widgets[r], r, col);
        }
    }

    /**
     * Deletes a column and all its widgets, shifting columns to the right left.
     * Throws a RangeError if there is no such column.
     * @param {number} index - 0-based column index to delete.
     */
    delete_column(index) {
        if (index < 0 || index >= this.columns) {
            throw new RangeError(
                `no column ${index} in a grid of ${this.columns}`);
        }
        // remove all widgets in the target column
        let toRemove = [];
        for (let [child, pos] of this.cellMap.entries()) {
            if (pos.col === index) {
                toRemove.push(child);
            }
        }
        for (let child of toRemove) {
            this.remove(child);
        }

        // shift all widgets to the right of the deleted column left by one
        for (let [child, pos] of this.cellMap.entries()) {
            if (pos.col > index) {
                pos.col -= 1;
                child.get_element().style.gridColumn = (pos.col + 1).toString();
            }
        }
        this._columnStretch.splice(index, 1);
        this.columns = Math.max(1, this.columns - 1);
        this._update_grid();
    }
}

export { GridBox };
