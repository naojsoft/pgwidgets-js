Display Widgets
===============

.. _widget-image:

Image
-----

Image display widget with optional interactive pointer/keyboard events.

**Constructor:** ``new Widgets.Image({url, interactive, use_animation_frame})``

**Options:**

- ``url`` -- initial image URL
- ``interactive`` -- enable pointer and keyboard events
- ``use_animation_frame`` -- throttle updates to animation frame rate

**Methods:**

.. list-table::
   :header-rows: 1
   :widths: 40 60

   * - Method
     - Description
   * - ``set_image(url)``
     - Set image from URL or data URI.
   * - ``set_binary_image(format, buffer)``
     - Set image from a raw ``ArrayBuffer`` or ``Uint8Array``
       received as a binary WebSocket frame.  ``format`` is one
       of ``"jpeg"``, ``"png"``, ``"webp"``, or ``"gif"``; the
       buffer is wrapped in a ``Blob`` of the matching MIME type
       and rendered.  Used by the Python-side
       ``Image.set_binary_image`` to skip base64 framing for
       streaming use cases.
   * - ``get_draw_context()``
     - Return a 2D canvas drawing context for overlay drawing.
   * - ``update()``
     - Flush pending draw operations.

**Callbacks:**

- ``pointer-down``, ``pointer-up``, ``pointer-move`` -- mouse/touch
- ``enter``, ``leave`` -- pointer enters/leaves
- ``click``, ``dblclick`` -- click events
- ``scroll`` -- scroll wheel
- ``key-down``, ``key-up``, ``key-press`` -- keyboard
- ``focus-in``, ``focus-out`` -- focus changes
- ``drop-start``, ``drop-end``, ``drop-progress``, ``drag-over`` -- file drag-and-drop
- ``contextmenu`` -- right-click

.. code-block:: javascript

   let img = new Widgets.Image({interactive: true});
   img.set_image("photo.jpg");
   img.add_callback('click', (w, ev) => {
       console.log("Clicked at:", ev.data_x, ev.data_y);
   });

.. _widget-canvas:

Canvas
------

HTML5 canvas for custom drawing with interactive events.

**Constructor:** ``new Widgets.Canvas({use_animation_frame, interactive})``

**Options:**

- ``use_animation_frame`` -- throttle updates to animation frame rate
- ``interactive`` -- enable pointer and keyboard events

**Methods:**

.. list-table::
   :header-rows: 1
   :widths: 40 60

   * - Method
     - Description
   * - ``draw_image(imgInfo)``
     - Draw an image onto the canvas.
   * - ``get_draw_context()``
     - Return the 2D canvas drawing context.
   * - ``update()``
     - Flush pending draw operations.

**Callbacks:**

- ``pointer-down``, ``pointer-up``, ``pointer-move`` -- mouse/touch
- ``enter``, ``leave`` -- pointer enters/leaves
- ``click``, ``dblclick`` -- click events
- ``scroll`` -- scroll wheel
- ``key-down``, ``key-up``, ``key-press`` -- keyboard
- ``focus-in``, ``focus-out`` -- focus changes
- ``drop-start``, ``drop-end``, ``drag-over`` -- file drag-and-drop
- ``contextmenu`` -- right-click
- ``activated`` -- general activation

.. code-block:: javascript

   let canvas = new Widgets.Canvas({interactive: true});
   canvas.resize(640, 480);
   let ctx = canvas.get_draw_context();
   ctx.fillStyle = "red";
   ctx.fillRect(10, 10, 100, 50);
   canvas.update();

.. _widget-colorwidget:

ColorWidget
-----------

Inline color swatch with optional picker.

**Constructor:** ``new Widgets.ColorWidget({color})``

**Options:**

- ``color`` -- initial color as hex string (e.g. ``"#ff0000"``)

**Methods:**

.. list-table::
   :header-rows: 1
   :widths: 40 60

   * - Method
     - Description
   * - ``get_color()``
     - Return current color as hex string.
   * - ``set_color(hex_string)``
     - Set color.

**Callbacks:**

- ``pick`` -- fired when a color is selected.

.. code-block:: javascript

   let cw = new Widgets.ColorWidget({color: "#3366cc"});
   cw.add_callback('pick', (w) => {
       console.log("Color:", w.get_color());
   });

.. _widget-videowidget:

VideoWidget
-----------

Video display widget with playback controls. Supports video files via URL
and live streams via WebRTC or ``getUserMedia``.

**Constructor:** ``new Widgets.VideoWidget({url, autoplay, controls, muted, loop})``

**Options:**

- ``url`` -- initial video URL
- ``autoplay`` -- start playback automatically
- ``controls`` -- show native browser playback controls
- ``muted`` -- start muted
- ``loop`` -- loop playback

**Methods:**

.. list-table::
   :header-rows: 1
   :widths: 45 55

   * - Method
     - Description
   * - ``set_url(url)``
     - Set video source from a URL (mp4, webm, etc.).
   * - ``set_stream(stream)``
     - Set a MediaStream as the source (WebRTC, getUserMedia).
   * - ``get_video_element()``
     - Return the underlying ``<video>`` DOM element.
   * - ``play()`` / ``pause()`` / ``stop()``
     - Playback controls. Stop resets to the beginning.
   * - ``set_muted(tf)`` / ``get_muted()``
     - Mute state.
   * - ``set_volume(vol)`` / ``get_volume()``
     - Volume (0.0 to 1.0).
   * - ``set_loop(tf)`` / ``get_loop()``
     - Loop state.
   * - ``set_controls(tf)`` / ``get_controls()``
     - Show/hide native browser controls.
   * - ``set_current_time(seconds)`` / ``get_current_time()``
     - Seek position.
   * - ``get_duration()``
     - Total duration in seconds.
   * - ``get_paused()``
     - Whether playback is paused.
   * - ``fullscreen()``
     - Request fullscreen display.

**Callbacks:**

- ``play`` -- playback started.
- ``pause`` -- playback paused.
- ``ended`` -- playback reached the end.
- ``error`` -- a playback error occurred.
- ``timeupdate`` -- playback position changed (receives current time, duration).
- ``volumechange`` -- volume or mute state changed.

.. code-block:: javascript

   // Video file
   let video = new Widgets.VideoWidget({url: "demo.mp4", controls: true});
   vbox.add_widget(video, 1);

   // WebRTC stream
   let cam = new Widgets.VideoWidget({autoplay: true, muted: true});
   navigator.mediaDevices.getUserMedia({video: true})
       .then(stream => cam.set_stream(stream));

.. _widget-externalwidget:

ExternalWidget
--------------

A container for embedding third-party library content (Plotly charts,
Bokeh plots, Leaflet maps, etc.) into pgwidgets layouts. See
:doc:`../external-widgets` for full examples.

**Constructor:** ``new Widgets.ExternalWidget()``

**Methods:**

.. list-table::
   :header-rows: 1
   :widths: 40 60

   * - Method
     - Description
   * - ``get_content_element()``
     - Return the inner DOM element for third-party libraries to render into.
   * - ``set_content(html)``
     - Set inner HTML content directly.
   * - ``clear()``
     - Remove all content.

**Callbacks:** None (inherits ``resize`` from Widget).

.. code-block:: javascript

   let chart = new Widgets.ExternalWidget();
   vbox.add_widget(chart, 1);

   Plotly.newPlot(chart.get_content_element(), data, layout,
                  {responsive: true});

   // If the library needs explicit resize notification:
   chart.add_callback('resize', () => {
       Plotly.Plots.resize(chart.get_content_element());
   });

.. _widget-treeview:

TreeView
--------

Hierarchical tree/table with columns, sorting, icons, and multi-selection.
Tree data is stored as a hierarchy of dicts keyed by stable string
identifiers; paths are arrays of those keys, so a path stays valid no
matter how the visible tree is sorted.

**Constructor:** ``new Widgets.TreeView({columns, show_header,
selection_mode, alternate_row_colors, show_grid, show_row_numbers,
sortable, allow_text_selection, cell_cursor})``

``selection_mode`` is one of ``"single"`` / ``"multiple"`` (rows)
or ``"single-cell"`` / ``"multiple-cell"`` (cells).  See
"Cell-level selection" below.

``cell_cursor`` (default ``false`` on a TreeView, ``true`` on a
TableView) enables the spreadsheet-style current-cell cursor: the
arrow and Tab keys move a highlighted cell, and on an ``editable``
column typing replaces the cell, Delete clears it, and Enter opens
it for editing.  Turn it on for a tree with editable columns --
otherwise double-click is the only way to start an edit.  Turning
it on replaces the tree's own arrow-key navigation.

**Column descriptors:** each column is a string (label only) or an
object with the following keys:

- ``label`` -- header text.
- ``key`` -- stable string identifier for the column.  All
  per-column methods take a key.  Auto-generated if omitted
  (``_col0``, ``_col1``, ...).
- ``type`` -- one of ``"string"`` (alias ``"str"``), ``"integer"``
  (alias ``"int"``), ``"float"`` (alias ``"number"``), ``"boolean"``
  (renders ✓ when truthy), or ``"icon"`` (cell value is a URL or
  ``data:`` URL used as the image source).
- ``halign`` -- ``"left"`` / ``"center"`` / ``"right"``.  Default
  depends on type: numeric → right, boolean / icon → center,
  otherwise left.
- ``editable`` -- whether cells in the column can be edited via
  double-click (or, with ``cell_cursor`` on, from the keyboard).
  Editable cells are marked with a dotted underline and an I-beam
  cursor so they are distinguishable from read-only ones.
- ``icon_size`` -- pixel size for icon columns (default 16).
- ``colwidth`` -- initial column width.  Numbers are pixels;
  strings pass through as CSS grid track values (e.g.
  ``"10em"``, ``"1fr"``).  Default is ``"1fr"``.
- ``widget`` -- one of ``"checkbox"`` / ``"combobox"`` /
  ``"progress"`` / ``"button"``.  Replaces the column's
  plain-text cells with a real DOM input.  See "Widget cells"
  below.
- ``choices`` -- ``Array`` of option strings (combobox only).
- ``min`` / ``max`` -- numeric bounds (progress only).
- ``text`` -- default button label when the row value is
  ``null`` (button only).
- ``enabled_key`` -- name of a row-dict field whose truthiness
  gates the embedded widget's enabled state per row.
- ``visible_key`` -- name of a row-dict field whose truthiness
  gates whether the widget appears on a given row.  When
  falsy, the cell stays empty.

**Tree shape (set_tree):**

The tree is a JS object keyed by stable string identifiers.  Each
sub-object is detected as either:

- a **leaf** -- all values primitive; the dict IS the row's
  column-key → value mapping;
- an **interior** -- any value is a nested object; the entries
  become children, keyed by their dict key.  Primitive entries in
  the same dict are taken as the interior's own column values;
- an **interior with explicit values** -- when ambiguity could
  arise, an ``__values__`` sentinel can hold the interior's column
  values explicitly;
- an **empty interior** -- ``{}`` (a folder with no contents).

The first column auto-displays the node's dict key when the row
supplies no value for it, so most interiors need no
``__values__`` at all.

**Methods:**

.. list-table::
   :header-rows: 1
   :widths: 45 55

   * - Method
     - Description
   * - ``set_columns(columns)``
     - Set column definitions.
   * - ``set_tree(tree)``
     - Replace the tree with a dict-shaped hierarchy.  Selection is
       cleared.
   * - ``add_tree(tree, parent=null)``
     - Merge a dict-tree under the given parent path.  Existing
       same-key children are replaced subtree-deep.  Selections
       whose paths still resolve survive; vanished paths are
       dropped.
   * - ``update_tree(tree)``
     - Bring the tree to `tree`, changing only what differs.  Walks the
       existing nodes and applies the minimal set of additions,
       removals and cell writes, so surviving rows keep their identity
       and with it their expansion state, selection, per-cell colours,
       scroll position and any open cell editor.  This is what makes a
       repeating refresh usable; ``set_tree`` rebuilds and loses all of
       it.  Colour overrides for removed nodes are discarded.
   * - ``update_data(data)``
     - The flat-table counterpart of ``update_tree``: rows are matched
       by position and only the differing cells are written.  On a
       TableView it is also spelled ``update_rows(rows)``, mirroring
       ``set_rows``.
   * - ``set_data(data)``
     - Flat-table data.  Each row is a dict (preferred) or an
       array; arrays are mapped to column keys in order.  Synthetic
       row keys (``row0``, ``row1``, ...) are generated internally.
   * - ``add_item(parent, key, values)``
     - Add a single child under a parent path.
   * - ``remove_item(path)`` / ``remove_items(paths)``
     - Remove by path (array of keys) or in batch.
   * - ``clear()``
     - Remove all rows (preserves columns).
   * - ``expand_all()`` / ``collapse_all()``
     - Expand or collapse the entire tree.
   * - ``expand_item(path)`` / ``collapse_item(path)``
     - Expand or collapse a single node by key path.
   * - ``get_selected()`` / ``set_selected(paths)``
     - Get or set selection.  ``set_selected`` accepts a single
       path or an array of paths.  Setting is silent -- see
       "Selecting from code" below.
   * - ``clear_selection()``
     - Drop all selection.  Silent, like the other selection
       setters.
   * - ``select_path(path, state=true)`` / ``select_paths(paths, state=true)``
     - Select or deselect by key path(s).  ``state`` defaults to
       true, so ``select_path(path)`` selects.
   * - ``select_all(state=true)``
     - Select or deselect all nodes.  ``state`` defaults to true.
   * - ``get_subtree(status='all')``
     - Return a dict-tree containing a subset.  ``status`` is
       ``"all"``, ``"selected"``, ``"expanded"``, or ``"collapsed"``.
       Each match brings its descendants along; ancestors are
       included so the result is a connected tree.
       Round-trippable through ``set_tree``.
   * - ``sort_by_column(col_key, ascending)``
     - Sort by column key.  The underlying tree retains insertion
       order; only the displayed view is sorted.
   * - ``scroll_to_path(path)`` / ``scroll_to_end()``
     - Scroll to a row.
   * - ``set_cell(path, col_key, value)``
     - Update a single cell.
   * - ``insert_row(values, key=null, before=null)``
     - Top-level row insert with optional explicit key and
       optional sibling-key for placement.
   * - ``append_row(values)`` / ``delete_row(path_or_key)``
     - Row manipulation.
   * - ``insert_column(column, before=null)`` / ``append_column(column)`` / ``delete_column(col_key)``
     - Column manipulation.  ``before`` is a column key.
   * - ``set_column_width(col_key, width)``
     - Set column width.
   * - ``get_column_widths()``
     - The width of every column, left to right, in pixels.
       Measured from the rendered header cells, so an auto-sized
       (``"1fr"``) column reports a real number; falls back to the
       widths that were set when the view is not on screen yet.
   * - ``set_optimal_column_widths()``
     - Auto-size all columns to their header and cell content.
   * - ``set_row_spacing(px)`` / ``set_column_spacing(px)``
     - Set the vertical (row) / horizontal (column) cell padding in
       pixels.  ``set_row_spacing(0)`` also relaxes the row min-height
       floor, giving tight rows.
   * - ``set_show_grid(tf)`` / ``set_show_row_numbers(tf)`` / ``set_sortable(tf)``
     - Toggle grid lines, row numbers, and click-to-sort.
   * - ``set_column_editable(col_key, tf)``
     - Make a column editable.
   * - ``set_colors(spec)``
     - Apply many overrides at once, rendering once at the end.
       ``spec`` is ``{cells: [{path, col_key, fg, bg, bold}, ...],
       rows: [{path, ...}], columns: [{col_key, ...}], table: {...},
       clear: bool}``.  Every single-cell call re-renders the whole
       view, so use this whenever more than a handful of cells change
       at once -- restoring a few hundred coloured cells one call at a
       time is slow and visibly iterative.  ``clear`` drops the
       existing overrides first, making the spec the complete colour
       state.
   * - ``set_cell_color(path, col_key, fg, bg, bold)`` /
       ``set_row_color(path, fg, bg, bold)`` /
       ``set_column_color(col_key, fg, bg, bold)`` /
       ``set_table_color(fg, bg, bold)``
     - Per-cell / row / column / table style overrides.  Each
       channel cascades cell → row → column → table.  See
       "Colour overrides" below.
   * - ``clear_cell_color`` / ``clear_row_color`` /
       ``clear_column_color`` / ``clear_all_colors``
     - Drop overrides at the matching layer.
   * - ``select_cell(path, col_key, state)`` /
       ``select_cells(cells, state)`` /
       ``clear_cell_selection()``
     - Cell-mode selection API.  ``cells`` is an array of
       ``{path, col_key}`` objects.
   * - ``copy_selection()`` / ``cut_selection()`` /
       ``paste_selection(tsv)``
     - Programmatic equivalents of Ctrl/Cmd+C/X/V.

**Auto-spanning:** within a row, a column whose key is missing is
"absent" and the preceding present cell extends across it via CSS
grid spans.  Explicit empty strings render as their own (empty)
cell.  This lets parent rows be terse: ``{NAME: "Documents"}``
(with the rest of the columns omitted) renders as a single cell
across the row.

**Callbacks:**

- ``activated`` -- handler signature ``(widget, values, path,
  col_key)``; fires on row double-click or Enter.  ``col_key``
  is the column the click landed on (``null`` for
  keyboard-triggered activation).
- ``selected`` -- the user changed the selection; handler
  receives an array of ``{path, values}`` objects.  Selecting
  from code does not fire it -- see "Selecting from code" below.
- ``expanded`` / ``collapsed`` -- handler ``(widget, values, path)``.
- ``cell_edited`` -- ``(widget, path, col_key, oldValue, newValue)``.
- ``cell_selected`` -- the user changed the cell-mode selection;
  handler receives ``(widget, cells)`` where each cell is
  ``{path, col_key, value}``.  Like ``selected``, it does not
  fire for selection made from code.
- ``cell_action`` -- ``(widget, path, row_values, col_key)``;
  fires when the user clicks a ``widget: "button"`` cell.  Both
  names for the row are sent: a table normally wants
  ``row_values``, a tree its ``path``.  (Before v0.4.1 the
  ``path`` argument was not there.)
- ``copy`` / ``cut`` / ``paste`` -- ``(widget, tsv)``; fire from
  Ctrl/Cmd+C/X/V and from the programmatic helpers.
- ``sorted`` -- ``(widget, col_key, ascending)``.
- ``column_resized`` -- ``(widget, widths)``.  The user dragged the edge
  of a column; called when the button is released.  ``widths`` has the
  width in pixels of every column, by key.
- ``scrolled`` -- ``(widget, h_pct, v_pct)``.

**Widget cells.** A column with ``widget`` set hosts a real
DOM input per cell:

* ``"checkbox"`` -- bound to a boolean cell value; toggling
  fires ``cell_edited``.
* ``"combobox"`` -- ``<select>`` populated from ``choices``;
  changing fires ``cell_edited``.
* ``"progress"`` -- read-only ``<progress>`` driven by
  ``min`` / ``max`` and the numeric cell value.
* ``"button"`` -- ``<button>`` whose label is the cell value
  (or the column's ``text`` fallback when null); clicking
  fires ``cell_action``.

``enabled_key`` and ``visible_key`` name row-dict fields that
gate the per-row widget.  An empty row value of ``null`` /
``false`` on a button column suppresses that row's button if
``visible_key`` is also unset.

**Resizing columns.** Every header cell carries a divider on its right
edge, the last column included.  Dragging one resizes *that* column and
leaves the rest alone: the columns after it keep their widths and slide
along, and the table grows past the viewport into the horizontal
scrollbar.  This is what a qt ``QHeaderView`` does in its default
Interactive mode.  A drag pins every column to the width it is
rendering at, so a column still on ``"1fr"`` stops re-dividing the
leftover space and drifting.  (Before v0.4.2 a drag behaved like a
splitter, taking the width it gained out of the next column, and the
last column had no divider at all because it has no neighbour to take
from.)

**Selecting from code.** ``set_selected``, ``select_path``,
``select_paths``, ``select_all``, ``clear_selection`` and their
cell-mode counterparts ``select_cell`` / ``select_cells`` /
``clear_cell_selection`` all change the selection *silently*:
``selected`` and ``cell_selected`` report pointer and keyboard
interaction only.  The caller already knows what it selected, and
two views that clear each other's selection would otherwise
ping-pong.  Call your own handler after selecting if it needs to
run.  (Before v0.4.1, ``clear_selection`` fired ``selected`` with
an empty list, and the desktop toolkits ginga wraps disagreed
among themselves on the rest.)

**Colour overrides.** Each of the four ``set_*_color`` methods
takes ``fg`` (text), ``bg`` (background), and ``bold``.  All
three are optional; passing all-null clears that layer's
override.  Resolved style cascades per-channel cell → row →
column → table, so a row-level fg can compose with a
column-level bg.

**Cell-level selection.** Setting ``selection_mode`` to
``"single-cell"`` or ``"multiple-cell"`` switches the
behaviour from row selection to cell selection.  Selection
state is reported via the new ``cell_selected`` callback;
``select_cell`` / ``select_cells`` / ``clear_cell_selection``
mutate it programmatically.  The widget-level
``copy_selection`` / ``cut_selection`` honour cell-mode and
emit a TSV payload.

.. code-block:: javascript

   let tree = new Widgets.TreeView({
       columns: [
           {label: "Name", key: "NAME", type: "string"},
           {label: "Type", key: "TYPE", type: "string"},
           {label: "Size", key: "SIZE", type: "integer"},
       ],
       sortable: true,
   });
   tree.set_tree({
       "Documents": {
           "report.pdf": {TYPE: "PDF",  SIZE: 2400},
           "notes.txt":  {TYPE: "Text", SIZE: 12},
       },
       "Pictures": {
           "__values__": {TYPE: "Folder"},
           "photo.jpg":  {TYPE: "JPEG", SIZE: 3200},
       },
   });
   tree.add_callback('activated',
       (w, values, path) => console.log("opened", path, values));

.. _widget-tableview:

TableView
---------

Flat table (no hierarchy).  Subclass of TreeView with table-style
defaults (header on, grid lines on).  Shares the full TreeView API
including key-based per-column / per-row methods, sortable toggling,
and the same column descriptors.

**Constructor:** ``new Widgets.TableView({columns, show_header,
selection_mode, alternate_row_colors, show_grid, show_row_numbers,
sortable, allow_text_selection, cell_cursor})``

``set_data`` (or its alias ``set_rows``) accepts either a list of
dicts (preferred) or a list of positional arrays:

.. code-block:: javascript

   let table = new Widgets.TableView({
       columns: [
           {label: "Name",       key: "NAME",   type: "string"},
           {label: "Department", key: "DEPT",   type: "string"},
           {label: "Salary",     key: "SALARY", type: "integer"},
       ],
       sortable: true,
   });
   table.set_data([
       {NAME: "Alice", DEPT: "Engineering", SALARY: 95000},
       {NAME: "Bob",   DEPT: "Marketing",   SALARY: 72000},
   ]);
   table.append_row({NAME: "Carol", DEPT: "Sales", SALARY: 71000});
   table.sort_by_column("SALARY", false);  // descending

**Callbacks:** identical to TreeView, including the
``activated`` 4-arg signature with ``col_key``, the
``cell_selected`` / ``cell_action`` / ``copy`` / ``cut`` /
``paste`` callbacks, and the per-cell ``cell_edited``
signature.  ``cell_action`` carries the clicked row's ``path``
ahead of its values here too, even though a flat table normally
reads the values; the path is a single-element array of the
row's key.  Selecting from code is silent, as on a TreeView.

TableView ``set_columns`` accepts the same column descriptor
fields as TreeView, including ``widget`` / ``choices`` /
``min`` / ``max`` / ``text`` / ``enabled_key`` /
``visible_key`` / ``colwidth``.  Colour overrides
(``set_*_color`` / ``clear_*_color``) work identically.

For per-row Mute checkbox + Reset button -- the canonical
"widget cells" use case -- declare two columns::

    table.set_columns([
        {label: "Time", key: "TIME", type: "string"},
        {label: "ID",   key: "ID",   type: "string"},
        {label: "Mute", key: "MUTE", type: "bool",
         widget: "checkbox", enabled_key: "CAN_MUTE"},
        {label: "",     key: "RESET", type: "string",
         widget: "button", text: "Reset",
         visible_key: "CAN_RESET"},
    ]);
