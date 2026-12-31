What's New
==========

Recent changes — since ``v0.6.0``
---------------------------------

* TreeView and TableView: new callback ``column_resized``, made when the user
  has dragged the edge of a column.

Recent changes — since ``v0.5.3``
---------------------------------

* MDIWidget: the minimize and maximize buttons of a sub-window show a
  "restore" icon while it is minimized or maximized.  Resizing it makes it
  a normal sub-window again, with the standard icons.
* MDIWidget: fixed restoring a minimized sub-window, which stayed small if
  the mouse moved at all during the press on the button.
* MDIWidget: minimized sub-windows no longer cover each other: each gets
  the first free place along the bottom, continuing in another row above.
  When one is restored, maximized or closed, the others close the gap.
* MDIWidget: sub-windows added before the widget is shown are staggered,
  instead of all being in the upper left corner.
* ToolBar: if a toolbar is too small for its contents, a button appears at
  each end that scrolls to more of them; so does the mouse wheel.  See
  :ref:`widget-toolbar`.
* MDIWidget: a maximized sub-window can no longer be dragged by its title
  bar, which made it lose the geometry to go back to.
* TreeView, TableView: **behavior change** -- ``selected`` is no longer fired
  if the program deselects something (e.g. ``update_tree()`` or
  ``delete_tree()`` removing a selected item), and ``cell_edited`` is no
  longer fired by a cut or paste that leaves the value the same.
* RadioButton: **behavior change** -- ``set_state()`` no longer fires
  ``activated`` (as with the other widgets, only the user's changes do),
  and when the user selects a button, the one that gets deselected fires
  it, too, with the state ``false``.
* SpinBox: ENTER no longer fires ``activated`` if the value is the same,
  nor a second time when the input loses the focus.  Steps like 0.1 no
  longer add up to values like 7.3999999999999995, and with a whole number
  as the step, up to two decimals of the value are shown.
* SpinBox and Dial: a value given in the options or (Dial) to
  ``set_value()`` is kept within the limits.
* ComboBox: deleting the selected item selects the one that takes its
  place (unless the combo box is editable).
* GridBox: a widget added to a cell takes the place of the one that is
  there, instead of covering it.  Deleting a row or column that doesn't
  exist raises a ``RangeError``, instead of making the grid smaller.
* GridBox: ``set_row_stretch()`` and ``set_column_stretch()`` (or the options
  ``row_stretch`` and ``column_stretch``, with a list) say how the rows and
  columns share the extra space.
* Box: ``insert_widget()`` with the index -1 appends, as in a TabWidget.
* TextEntrySet, ComboBox and SpinBox: ``set_font()`` now changes the font
  of the entry; TextArea: it also changes the size, and not just the family.
* Image: keeps its proportions when there isn't enough space for it.
* TopLevel: new window state ``"fullscreen"`` for ``set_window_state()``, that
  fills the web page, without a title bar.
* MDIWidget: the background is a darker gray, so the sub-windows stand out.
* Dial: gets smaller in a box without enough space, instead of being cut
  off.
* Expander: ``set_collapsed()`` works if ``collapsible`` is ``false`` (it
  raised an error), and ``toggled`` is also available without a remote
  interface.
* TextEntry and TextEntrySet: new method ``set_editable()``.
* Dialog: ``raise_()``, ``lower()``, ``set_window_state()`` and
  ``get_window_state()`` are also available through the remote interface.
  A dialog that is maximized before it is shown gets its normal size, in
  the center, when it is restored.
* MDIWidget: ``set_child_state()`` minimizes, maximizes or restores the
  sub-window of a child, ``get_child_state()`` returns its state, and
  ``lower_child()`` lowers it.  ``add_widget()`` takes a ``state`` option.
  New callback ``window-state``, with the child and the state, when the user
  changes it.  A maximized sub-window still fills the area when that is
  resized.
* Dial: can be turned with the keyboard, when it has the focus (arrow, page
  up, page down, home and end keys).  With the new option ``wrap`` (or
  ``set_wrap()``), a further step from one limit goes to the other one.
  The dial then goes all the way around.  The mouse wheel no longer fires
  ``activated`` if the value is the same, and neither does dragging.
* Dial: is drawn with a shaded knob, and with ticks that depend on the
  limits and the step (the arc for the value is gone).  Values can be marked
  around it with the new option ``marks`` (or ``set_marks()``); with
  ``marks_only`` it only goes to those.  The value can also be shown above
  the dial or on the knob (``show_value_position`` ``'t'`` and ``'k'``), and
  ``set_value_position()`` changes the position.  The text gets larger with
  the dial, and uses the font of ``set_font()``.
* Frame: the new option ``title_pos`` (or ``set_title_pos()``) says where the
  title is in the top line, from 0 (at the left) to 1 (at the right).  A null
  or empty title removes it, leaving an unbroken line, and ``set_font()``
  sets the font of the title, instead of that of the contents.

Recent changes — since ``v0.5.0``
---------------------------------

* MDIWidget, TopLevel and Dialog: pressing a mouse button anywhere in a
  window that is not on top now raises it, in addition to whatever else
  the press does there.  (Presses inside an embedded iframe are not seen
  by the page, so they don't raise the window.)
* MDIWidget: ``page-switch`` no longer fires for a press on the title bar
  of the sub-window that is already on top.
* TopLevel: ``raise_()`` no longer puts the window above open popup menus,
  and no longer puts a modal Dialog behind its own overlay.
* MDIWidget: new ``closable`` option (default ``true``); with ``false``,
  sub-windows have no close button, and no Close item in their menu.
* MDIWidget: **behavior change** -- the close button (or Close in the
  menu) of a sub-window now only fires ``page-close``, as a TabWidget's
  does; the sub-window is no longer closed by itself.  The application
  closes it, with ``close_child(child)`` or ``remove(child)``, if it wants
  to; it can now ask the user first, or keep the sub-window.  An
  application that relied on the sub-window closing by itself must now
  close it in its ``page-close`` callback.
* TabWidget, StackWidget and MDIWidget: new ``set_tab_title(child,
  title)`` method, to change the title of a tab (or of an MDI sub-window)
  after it has been added.
* Interactive widgets (Image, Canvas, Label): new ``pinch`` callback for
  a touchpad pinch (Chrome, Edge and Safari; Firefox on Linux doesn't
  pass a pinch on to the page).  The browser no longer zooms the whole
  page on a pinch or Ctrl+wheel over an interactive widget.
* ``scroll`` payloads have new ``source`` (``"wheel"`` or
  ``"touchpad"``, a best guess), ``wheel_delta_x`` and ``wheel_delta_y``
  fields.
* Touchpad ``scroll`` and ``pinch`` callbacks are coalesced to at most one
  per ``Widget.COALESCE_MS`` (50 ms), with their deltas or scales merged,
  so a remote or in-browser Python handler isn't swamped.
* When something listens to a widget's ``scroll`` callback, the browser
  no longer also acts on the wheel event: e.g. Safari scrolling or
  rubber-banding the page, or swiping back in history, on a two-finger
  touchpad pan.

Recent changes — since ``v0.4.3``
---------------------------------

* TabWidget: new ``movable``, ``detachable`` and ``group`` options.
  Tabs can be dragged between movable TabWidgets of the same group, and
  dropped on the page background to detach them (``page-detach``); see
  :ref:`tab-dragging`.
* TabWidget: new ``insert_widget()``, ``move_tab()`` and
  ``move_tab_from()`` methods, and ``page-move``/``page-reorder``
  callbacks reporting tabs the user dragged.  A drag-reorder used to go
  unreported.
* TabWidget: closing a tab that isn't the current one no longer switches
  to another tab, nor fails.

Recent changes — since ``v0.4.2``
---------------------------------

* TreeView / TableView: a column descriptor can now carry
  ``sortable: false`` to take that column out of the header-click
  sort.  Clicking its header does nothing (in cell-selection mode it
  selects the column instead), and the header drops the pointer cursor
  that advertises a sort.  This guards against an accidental sort on a
  column whose values are all equal: it leaves nothing on screen to show
  it happened, and the next edit in that column re-sorts the rows and
  makes the edited row jump.
* The per-column flag only narrows: ``sortable: true`` on a table built
  with ``sortable=False`` still does not sort.  It gates the user's
  gesture only, so ``sort_by_column()`` still works on an opted-out
  column.  Columns without the flag behave as before.

Recent changes — since ``v0.4.0``
---------------------------------

TreeView: a header drag resizes one column, qt-style
~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~

Dragging a header divider now resizes the column to its left and
nothing else.  The columns after it keep their widths and slide along,
and the table grows past the viewport into the horizontal scrollbar --
what a qt ``QHeaderView`` does in its default Interactive mode.  A drag
first pins every column to the width it is rendering at, so a column
still on ``"1fr"`` stops re-dividing the leftover space and drifting
while an unrelated boundary is dragged.

Previously a drag behaved like a splitter: every pixel the column
gained came out of the next one, so widening a column ate its
neighbour down to the 5 px floor before anything to the right would
move.  For the same reason the last column had no divider -- it has no
neighbour to take width from.  It has one now.

TreeView: ``select_path()`` and friends default ``state`` to true
~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~

``select_path(path, state = true)``, ``select_paths()`` and
``select_all()`` now default ``state``, matching ``select_cell()`` /
``select_cells()`` and the Python API, where a caller writes
``select_path(path)`` to select a row.

A bridge that forwards only the arguments it was given -- as the Python
proxy does, being generated from the ``defs.py`` parameter lists --
passed ``undefined`` otherwise, and the call quietly did nothing.
``select_all()`` was worse than a no-op: it took the ``else`` branch
and cleared the selection instead of filling it.

TreeView / TableView: selecting from code no longer fires ``selected``
~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~

``clear_selection()``, ``set_selected()``, ``select_path()``,
``select_paths()`` and ``select_all()`` now change the selection
silently: selecting from code is not the user selecting something.  The
caller already knows what it did, and two views that clear each other's
selection would otherwise ping-pong.  Only pointer and keyboard
interaction reports a selection.

This is a behaviour change -- ``clear_selection()`` previously
documented that it fires ``selected`` with an empty list -- and it
brings these widgets in line with what the desktop toolkits already
did.  A caller that leaned on the callback to update itself should now
call its handler directly after selecting.  ``TableView`` inherits all
of these from ``TreeView``; it also declares ``clear_selection`` in
``defs.py`` now, which only ``TreeView`` had.

``cell_action`` names the clicked row by path as well as by value
~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~

A button cell fired ``cell_action(row_values, col_key)``, which is what
a table wants but not what a tree does -- a tree names a row by its
path.  The callback now sends both, as
``cell_action(path, row_values, col_key)``, and the consumer keeps
whichever suits the widget it is presenting.  Existing handlers take one
more leading argument.

TreeView / TableView: ``get_column_widths()``
~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~

Returns the width of every column, left to right.  The widths are
measured from the rendered header cells, so an auto-sized (``1fr``)
column reports a real number rather than nothing; when the view is not
on screen yet it falls back to the widths that were set.

Text widgets: scroll alignment, and a styleable ``TextSource`` caret
~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~

``TextArea`` gains ``scroll_to_lineno(lineno, align)`` and
``scroll_to_end()``.  A ``<textarea>`` has no per-line elements, so the
line's position is computed from the line height -- approximate when
wrapping is on.

``TextSource.scroll_to_ref()`` takes the same ``align`` -- ``'nearest'``
(the default, as before), ``'center'`` or ``'top'`` -- mapped onto
``scrollIntoView``'s ``block`` value, so a search that scrolls to its
match can put the match in the middle of the view instead of merely
bringing it into sight.  ``set_cursor_style(style, color)`` styles the
caret through CSS ``caret-color`` / ``caret-shape``: it is the browser's
own caret, so it is drawn only while the editor has the focus, and the
``'block'`` shape needs a browser that supports ``caret-shape``.

Recent changes — since ``v0.3.6``
---------------------------------

TreeView / TableView: incremental updates and batched painting
~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~

Bulk updates previously cost one full re-render per call, so a
repeating refresh of a few hundred coloured cells was slow and
repainted in visible stages.

* ``update_tree`` now reconciles against the existing nodes instead of
  clearing and rebuilding, so surviving rows keep their identity --
  and with it expansion state, selection, cell colours, scroll
  position, and any open cell editor.  ``update_data`` (``update_rows``
  on ``TableView``) does the same for flat tables, matching rows by
  position.  Colour overrides for removed nodes are dropped so a later
  node reusing the key can't inherit them.
* ``set_colors(spec)`` applies many cell / row / column / table colour
  overrides in a single re-render.
* A new ``batch`` protocol message applies a list of calls as a unit
  with rendering suspended on each widget it touches, so a burst from
  the Python driver redraws once.  Errors are collected rather than
  aborting the batch.
* Editable cells now show a dotted underline plus a hover tint (the
  text cursor alone was undiscoverable), and ``cell_cursor`` is a
  constructor option for both widgets so an editable ``TreeView`` can
  offer keyboard editing too.

TopLevel: readable title bar with no window buttons
~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~

A ``TopLevel`` built with all the window buttons turned off collapsed
its title bar to a couple of pixels, cramping the title against the
frame (the title text is absolutely positioned and the icon is hidden
until set, so nothing in the bar's flow gave it height).  The bar now
carries a ``min-height`` matching a button row, so it looks the same
with or without buttons.

Recent changes — since ``v0.3.3``
---------------------------------

TableView: spreadsheet-style cell cursor and editing
~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~

``TableView`` gained a current-cell cursor navigated with the arrow keys
and Tab.  ``set_editable(tf)`` makes every text column editable in one
call.  With editing on, typing a printable character starts an edit
pre-filled with that character (replacing the cell), Enter or F2 edits
the existing contents, and Delete/Backspace clears the cell.  While
editing, the arrow keys commit and move in that direction (Excel-style),
Tab commits and moves right, Enter commits and moves down, and Esc
cancels.

TableView/TreeView: header font and more compact tables
~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~

New ``set_header_font(family, size, weight, style)`` sets the
column-header font.  Headers are now non-bold by default for a more
compact table (pass a bold weight to embolden), and
``set_optimal_column_widths`` only reserves sort-indicator padding on
sortable columns, so unsorted/non-sortable columns pack more tightly.

Menu icons: ``icon_only`` and top-level menubar icons
~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~

``MenuAction`` already accepted ``icon_url`` / ``iconsize``; it now also
takes ``icon_only``, which shows just the icon (keeping the text as an
accessible tooltip) and falls back to the text label when no icon is set.
``MenuBar.add_menu(menu, name, options)`` gained an optional ``options``
argument so top-level menubar entries can carry an icon
(``icon_url`` / ``iconsize`` / ``icon_only``) too.  Icon creation now uses a
truthy guard (matching ``ToolBarAction``) so an unset icon arriving as
``null``/``undefined``/``''`` no longer renders a broken image.

RadioButton: robust ``group`` handling
~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~

``RadioButton`` now uses a truthy check for the ``group`` option, so an
unset group arriving as ``null``/``undefined``/``''`` (varies by backend,
e.g. ``to_js(None)`` under Pyodide) reliably starts a new group instead of
risking a crash on ``undefined.group``.

TextSource: text no longer clipped when scrolling long files
~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~

A ``TextSource`` holding more than a screenful of text showed only the
first screen -- the scrollbar reported the full length, but scrolling
past the first page revealed blank space.  The edit area is now laid out
so it grows to the full content height, and the widget scrolls through
all of it.

TextSource: fonts, hover tooltips, and scroll helpers
~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~

``set_font(family, size)`` sets the editor font.  Hover tooltips can be
enabled with ``set_tooltips_enabled(True)``: while enabled the widget
fires a ``tooltip`` callback carrying the line, column and text under the
pointer, leaving the host to decide what (if anything) to display.  New
scroll helpers address the buffer by offset (used by ``scroll_to_ref``
and the remote-driver scroll methods), and ``set_wrap`` now also accepts
a boolean.

TextSource: selection and tag-region queries
~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~

Four query methods now match Ginga's qt/gtk ``TextSource``:
``has_selection()``; ``get_selection_bounds()`` returning the selected
``[start, end]`` refs (or ``None``); ``get_tag_region(name)`` returning a
tag's overall span; and ``get_tag_regions(name)`` returning one
``[start, end]`` pair per contiguous run of the tag.  They are declared in
the widget spec, so the Python proxy -- and thus Ginga's pgw
``TextSource`` -- can call them.

New widget: Separator
~~~~~~~~~~~~~~~~~~~~~

``Separator`` is a thin horizontal or vertical rule for visually
dividing a layout.

Button: per-button hover highlight (``set_hover``)
~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~

``set_hover(bg, fg)`` mirrors the qt/gtk backends' per-button hover:
while the pointer is over the button its colors switch to the supplied
values and revert on mouse-out.  Passing ``(None, None)`` clears it.  It
is a setter, so it round-trips and replays on browser reconnect (like
``set_color``).

ButtonBox: ``min_button_width`` option
~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~

A ``ButtonBox`` already sizes its buttons to the widest member; the new
``min_button_width`` constructor option sets a floor so buttons never
render narrower than the given width.

Dialog: ``set_title``, and correct content-area handling
~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~

``set_title`` is now callable on a ``Dialog`` across all wrappers;
previously the method was undeclared on the ``Dialog`` spec and raised
``AttributeError``.  Also, ``remove_all`` / ``remove_widget`` /
``get_children`` / ``num_children`` now target the dialog's content area,
matching ``add_widget``.  Previously ``remove_all`` tore out the whole
content-plus-buttons layout, so a rebuilt dialog (e.g. a ``MessageDialog``
re-showing its message) could leave its content orphaned and blank.

TableView: ``set_row_spacing`` / ``set_column_spacing``
~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~

The Python proxy for ``TableView`` now exposes ``set_row_spacing`` and
``set_column_spacing`` (already implemented by its ``TreeView`` base), so
cell spacing can be set on a ``TableView``.

Recent changes — since ``v0.3.2``
---------------------------------

MDIWidget: new and raised sub-windows come to the top
~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~

Raising a sub-window (including the implicit raise when one is created)
now sets its ``z-index`` to one above the current maximum, rather than to
the sub-window count.  The count could drift below the live z-indices
(after closing windows, or repeated raise/lower), which previously left a
freshly created window stacked *underneath* existing ones and hidden.

TextArea: scrollbars, and ``set_limit`` is a history limit
~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~

Scrollbars now appear correctly for an over-full ``TextArea``.  Also,
``set_limit(n)`` now bounds the *retained* text to the last ``n`` lines
(a scrollback/history limit, trimming the oldest lines as new text is
appended) instead of setting the number of visible rows.

Pyodide: keyword args for positional constructor parameters
~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~

In the in-situ (Pyodide) backend, constructing a widget with keyword
arguments that name positional constructor parameters -- e.g.
``Dialog(title=..., buttons=...)`` -- now fills those constructor slots,
matching the sync backend.  Previously such kwargs fell through to
``set_<name>`` setter dispatch and raised when no such setter existed, so
affected widgets (e.g. ``Dialog``) could not be constructed in-situ.

Pyodide: widgets expose their definition for ``has_callback``
~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~

In-situ widget classes now carry their definition, so ``has_callback(name)``
reports the callbacks a widget *declares* (e.g. ``page-switch`` /
``page-close``), matching the sync backend.  Host code that wires a callback
only ``if widget.has_callback(name)`` -- such as a workspace connecting
``page-close`` -- now works in-situ; previously that gate returned ``False``
and the callback was never connected.

Recent changes — since ``v0.3.0``
---------------------------------

Containers report their children: ``get_children``
~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~

More widgets are now treated as containers and expose the full
container method set (``get_children`` / ``num_children`` /
``remove`` / ``remove_widget`` / ``remove_all``):

* ``Frame``, ``Expander``, ``TopLevel`` and ``Page`` -- single-child
  containers (one child via ``set_widget``); ``get_children()``
  returns a 0- or 1-element list.
* ``Menu``, ``MenuBar`` and ``ToolBar`` -- these now extend
  ``ContainerWidget`` and route their item additions
  (``add_name`` / ``add_menu`` / ``add_action`` / ``add_widget``)
  through ``add_child``, so the menu actions / submenus / toolbar
  items they hold are reported by ``get_children()``.  Separators
  and spacers (which are not widgets) are excluded.

This matches the behaviour generic code expects of any container.

ScrollArea: content fills the viewport
~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~

The scroll content wrapper is now a flex column.  A child that opts
to fill (e.g. via ``set_expanding`` or a ``Box`` stretch factor) now
fills the viewport when its content is smaller, while still growing
and scrolling when the content exceeds it.  A child with no expand
policy keeps its natural size (top-aligned), exactly as before.

TreeView / TableView: ``set_row_spacing`` / ``set_column_spacing``
~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~

Two new methods set the vertical (row) and horizontal (column) cell
padding, driving the ``--tv-row-pad`` / ``--tv-col-pad`` CSS variables
that ``.treeview-cell`` consumes (defaults ``2px`` / ``6px``).
``set_row_spacing`` additionally relaxes the fixed row ``min-height``
(``--tv-row-minheight``) so rows can tighten to their content +
padding instead of being held at the 24px floor.

``open-url``: open a link in the user's browser
~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~

A new remote-protocol message type, ``open-url``, opens a URL in the
connected browser (``window.open(url, "_blank", "noopener")``) -- so
host-side code can open a link in the *user's* browser rather than on
the machine running Python.  (Note: a popup blocker may suppress it
if the user-activation from the originating click has lapsed.)

ProgressBar: visible height inside a vertical box
~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~

The progress bar now carries a ``min-height`` so it stays visible
when packed in a vertical ``Box``.  (Its fill / label are absolutely
positioned, and a vertical ``Box`` forces inline ``height: auto`` on
children, which previously collapsed the bar to zero height --
leaving only the border line.)

Custom fonts: ``register-font`` / ``set-default-font``
~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~

Two new remote-protocol message types let the Python side push
custom font files to the browser and apply a document-wide
default font.

* ``register-font`` -- the JS handler creates a ``FontFace``,
  awaits its ``load()``, and adds it to ``document.fonts``,
  after which any widget ``set_font(family, ...)`` resolves
  against it.  The accompanying ``url`` is resolved against
  ``window.location.href`` so the same path works under the
  built-in HTTP server, Flask / nginx, and pyodide.
* ``set-default-font`` -- manages a single
  ``<style id="pg-default-font">`` element on ``<head>`` that
  writes ``--pg-default-font-{family,size,weight,style}`` CSS
  variables on ``:root``.  The base ``body`` rule consumes
  those variables with safe fallbacks
  (``sans-serif`` / ``13px`` / ``normal`` / ``normal``), so
  apps that never opt in see no behavioural change.  Per-
  widget ``set_font(...)`` still wins via inline-style
  specificity.

Weight / style normalisation in the JS handler translates
descriptive TTF metadata names -- ``thin``, ``light``,
``medium``, ``semibold``, ``extrabold``, ``black``, ``heavy``,
etc. -- to the numeric CSS values per the CSS Fonts spec, so
fonts shipped with descriptive weight names load without
raising ``Invalid font descriptor`` errors.  Numeric strings
and valid CSS keywords pass through unchanged.

See :ref:`custom-fonts` for the matching Python-side API.

TreeView: column-boundary alignment
~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~

Three related fixes keep the header columns pinned to the body
columns in every case:

* ``_syncScrollbars`` writes ``this._header.style.width =
  this._body.scrollWidth`` so ``1fr`` grid units resolve to
  identical pixel widths in the header and body grids -- a
  body grown to ``max-content`` by wide row content no longer
  drifts wider than the header.
* ``_gridTemplate`` wraps every ``fr`` track in
  ``minmax(0, fr)``.  Without it a single widget cell whose
  content can't shrink (a ``<button>Reset</button>`` or
  ``<select>``) forces its column wider than the matching
  empty-content header track; ``minmax(0, fr)`` lets the
  ``fr`` distribution dominate.  Oversize content is clipped
  by the cell's own ``overflow: hidden``.
* ``_setupColumnResize`` lowers the minimum drag width from
  30 px to 5 px so genuinely small icon / checkbox columns
  (``colwidth: 10`` and similar) can be resized instead of
  inflating to 30 the moment a drag starts.

Image (animation-frame): wrapper div
~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~

Animation-frame ``Image`` mode wraps its canvas in a
``<div class="image-widget">`` and positions the canvas
``absolute; inset: 0; width: 100%; height: 100%``.  The wrapper
sits in the layout chain like any plain block, and absolutely-
positioned children contribute zero to their parent's
auto-resolved size -- so writing ``canvas.width`` /
``canvas.height`` in the resize callback (which the browser
mirrors back as an ``aspect-ratio: auto W/H`` presentational
hint) can no longer feed back into layout.  Resolves the
runaway-vertical-growth feedback loop that ``contain: size`` on
a bare canvas couldn't fully gate.

The wrapper has no width/height of its own -- callers must
give it size via ``set_expanding(True, True)``, packing with
``stretch > 0``, or ``resize(w, h)``.

Box / Widget: respect user-set min sizes
~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~

``Box._applyBoxChildSizing`` (in the ``stretch > 0`` and
``mainExpand`` branches) and ``Widget.set_expanding`` were
both writing ``min-width: 0`` / ``min-height: 0`` unconditionally
to override the browser's default ``min: auto`` on flex items.
Either of them running second silently erased a floor declared
via ``set_min_size``.  Both call sites now guard with
``if (!s.minWidth) s.minWidth = '0'`` so user-set mins survive
regardless of call order.

TreeView / TableView: widget-typed cells
~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~

Column descriptors gained an optional ``widget`` field that
swaps a column's plain-text cells for a real DOM input element:

* ``"checkbox"`` -- ``<input type="checkbox">`` bound to a
  boolean cell value;
* ``"combobox"`` -- ``<select>`` populated from a ``choices``
  array;
* ``"progress"`` -- ``<progress>`` driven by ``min`` / ``max``
  (read-only);
* ``"button"`` -- ``<button>`` whose label is the cell value
  (or the column's ``text`` fallback).

Editable widget cells fire ``cell_edited(widget, path, col_key,
old, new)``; buttons fire a new ``cell_action(widget,
row_values, col_key)`` callback.  Two more column-descriptor
keys gate the per-row widget by row-dict field name:
``enabled_key`` (greys the widget out when the named field is
falsy) and ``visible_key`` (suppresses the widget entirely on
that row -- the cell stays empty).

.. code-block:: javascript

   table.set_columns([
       {label: "Name", key: "NAME", type: "string"},
       {label: "Done", key: "DONE", type: "bool",
        widget: "checkbox", enabled_key: "CAN_EDIT"},
       {label: "",     key: "GO",   type: "string",
        widget: "button", text: "Open",
        visible_key: "OPENABLE"},
   ]);

Cell / row / column / table colour overrides
~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~

Four new override layers paint cells without touching the
underlying data: ``set_cell_color(path, col_key, fg, bg, bold)``,
``set_row_color(path, fg, bg, bold)``, ``set_column_color(col_key,
fg, bg, bold)``, and ``set_table_color(fg, bg, bold)``.
Specificity cascades cell → row → column → table per-channel,
so a row-level fg + column-level bg compose into the same
cell.  Each method also accepts an optional ``bold`` argument
that toggles the cell font weight.

Matching ``clear_*_color`` helpers and ``clear_all_colors()``
drop overrides at any layer.

Cell-level selection and clipboard
~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~

TreeView / TableView gained two new ``selection_mode`` values --
``"single-cell"`` and ``"multiple-cell"`` -- that let the user
select individual cells rather than whole rows.  Cell selections
fire a new ``cell_selected`` callback with the list of selected
``{path, col_key, value}`` cells.

Widget-level Ctrl/Cmd+C/X/V keyboard handlers feed three new
callbacks: ``copy``, ``cut``, ``paste``.  The
``copy_selection`` / ``cut_selection`` / ``paste_selection``
methods do the same programmatically.  Cell-mode cuts emit a
TSV payload built from the selected cells; row mode emits the
whole row.

``activated`` callback now reports the clicked column
~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~

The ``activated`` callback signature gained a 4th argument:
``(widget, values, path, col_key)``.  Handlers that destructure
the first three keep working; new code can branch on which
column the user double-clicked.

Widget: ``set_bg`` + Label: ``set_valign``
~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~

Two small style helpers:

* ``Widget.set_bg(color)`` on the base class -- generic
  background-colour setter, accepts a CSS string or ``null``
  to clear.  Works on transparent containers (Box / Grid /
  ScrollArea) too.
* ``Label.set_valign(align)`` -- ``"top"`` / ``"center"`` /
  ``"bottom"`` vertical placement of the label text within
  whatever vertical space the parent allocates.  Only visible
  when the label is given more height than its text needs.

Box: ``set_align`` (cross-axis)
~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~

Boxes (and the ``HBox`` / ``VBox`` shortcuts) gained a single
orientation-aware ``set_align(align)`` method controlling the
cross-axis placement of children:

* horizontal box → ``"top"`` / ``"center"`` / ``"bottom"``;
* vertical box   → ``"left"`` / ``"center"`` / ``"right"``.

Mismatched names raise.  Maps to flex ``align-items`` on the
box element.

TableView: positional row API
~~~~~~~~~~~~~~~~~~~~~~~~~~~~~

``TableView`` gained an explicit positional-row API so callers
that maintain row data as positional arrays (one common
cross-backend pattern) don't have to wrap every row in a dict:

* ``set_data(rows)`` now accepts either a list of dicts
  (preferred, keyed by column key) *or* a list of positional
  arrays mapped to columns in order.
* ``insert_row(index, values)`` -- new method.  ``values`` is
  a dict or an array; ``index`` is the 0-based visible
  position, out-of-range clamps to append.  Returns the new
  row's path so the caller can address it afterwards.
* ``append_row(values)`` is the index-at-end shortcut.

The row-key generator stays internal (``row0``, ``row1`` ...);
sort order, selection, and the per-cell colour overrides all
follow rows by key rather than by visible index, so positional
inserts compose with the existing higher-level APIs.

Other improvements
~~~~~~~~~~~~~~~~~~

* TreeView: fix two cell-editing / rendering bugs.  The per-
  cell ``dblclick`` handler captured the loop counter ``i``
  from the *outer* scope -- which had already advanced past
  the row by the time the click fired -- and a sibling
  rendering path miscomputed the row index when columns were
  hidden.  Both surfaced when wiring inline editing through
  cross-backend table widgets.

----

Recent changes — since ``v0.2.3``
---------------------------------

Chunked binary transport (both directions, raw frames)
~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~

The remote interface gained a unified chunked binary transport
that works in both directions and ships raw binary WebSocket
frames by default.  A new ``binary-call-chunked`` announce opens
a transfer; subsequent ``binary-chunk`` messages each carry a
JSON header plus one raw binary frame (or, optionally, an
inline base64 payload).  Optional ``shape`` + ``dtype`` fields on
the announce promote the reassembled payload from a raw
``ArrayBuffer`` to a typed array (``Uint8Array``,
``Float32Array``, …) before dispatch — the JS-side companion to
pgwidgets-python's new :class:`pgwidgets.Buffer` descriptor.

The browser-side file upload path was migrated to the same
envelope.  Drag-and-drop and ``FileDialog`` now read files with
``readAsArrayBuffer`` instead of ``readAsDataURL`` and ship the
bytes via binary frames; the ``payload.files[i].data`` field is
now an ``ArrayBuffer`` (JavaScript side) / ``bytes`` (Python
side) rather than a ``"data:<mime>;base64,…"`` string.  Each
file dict carries an explicit ``encoding`` field (currently
always ``"bytes"``; reserved for future ``"base64"``) so
receivers can branch on it.

**Pre-1.0 API break**: any drop or FileDialog handler that did
``base64.b64decode(data.split(",", 1)[1])`` should now just use
``data`` directly.

Constructor-bind hack removed
~~~~~~~~~~~~~~~~~~~~~~~~~~~~~

The legacy ``this.foo = this.foo.bind(this)`` constructor lines
were removed from every widget module — 443 line deletions
across 48 files.  The codebase never relied on bare method
references (DOM handlers etc. use arrow wrappers), so the
preemptive binding was redundant.  A handful of places that
*did* register handlers via ``addEventListener("event",
this.method)`` were converted to class-field arrow methods
(``onMouseMove = (e) => { ... }``) so the handler identity is
stable per instance — critical for the paired
``removeEventListener`` to find the same function.

**Pre-1.0 API break**: code outside the library that passed a
pgwidgets method as a bare reference (``setTimeout(button.set_text,
0)``, ``el.addEventListener("click", widget.foo)``, etc.) must
now wrap with an arrow at the call site (``() =>
button.set_text(s)``) or apply ``.bind`` itself.

Wid-collision fix in ``_handleCreate``
~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~

When a class registered in ``classMap`` doesn't extend
``Callback`` (e.g. a plain JS class layered on top of
pgwidgets-js — gingajs's ``Controller`` is one), its constructor
doesn't allocate a wid.  The next widget's ``super()`` would
then auto-assign a wid that the previous Python-allocated widget
was sitting at, silently overwriting it in the registry.
Two complementary safeguards:

- ``_handleCreate`` now bumps ``Callback._nextId`` past
  ``msg.wid`` *before* calling ``new cls(...)``.
- ``Callback``'s constructor skips occupied registry slots when
  allocating, as a defensive backstop.

A binding that only ever uses classes which extend ``Callback``
is safe without either mitigation, but having both removes a
whole class of mysterious "Unknown widget id" errors.

TreeView: per-column ``colwidth``
~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~

Column descriptors accept an optional ``colwidth`` field set
initial column widths declaratively::

    tree.set_columns([
        {label: "Name", key: "NAME", type: "string", colwidth: 240},
        {label: "Type", key: "TYPE", type: "string", colwidth: "10em"},
        {label: "Size", key: "SIZE", type: "integer"},   // -> 1fr
    ])

Numbers are treated as pixels; strings pass through as CSS grid
track values.  Columns without ``colwidth`` keep the previous
default of ``"1fr"``.  ``set_column_width(key, w)`` continues to
work for runtime adjustments.

Other improvements
~~~~~~~~~~~~~~~~~~

- ``TextSource`` gained internal ``_setCursorOffset`` /
  ``_setSelectionOffsets`` helpers used by the ref-binding
  machinery on reconstruction.
- For-developers documentation expanded: the "Things That Will
  Bite You" section now covers the wid-collision rule, the
  ``encoding`` field on chunks, atomic chunk emission, indexed
  reassembly, dtype-falls-back-to-ArrayBuffer, and the
  ``f.data``-is-bytes API break.

----

Recent changes — since ``v0.2.1``
---------------------------------

TextSource: TextBufferRef objects replace raw offsets
~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~

``TextSource`` and ``TextArea`` (which embeds a ``TextSource``) now
take and return ``TextBufferRef`` objects in place of raw character
offsets.  A ref tracks a position in the buffer as edits happen
around it, so a cursor or selection endpoint stays attached to "the
character it was on" rather than being silently shifted by an
unrelated insert.

``TextBufferRef`` is itself a ``Callback`` subclass with a wid, so
refs are first-class objects that cross the WebSocket wire.  This
lets the Python binding return refs from ``create_ref`` /
``get_cursor`` / ``set_cursor`` and pass them straight into other
methods.  Named refs (``create_ref("bookmark1", ...)``) make it
easy to revisit a tracked location, and unused refs are reclaimed
via weak-reference tracking.

New ``TextBufferRef`` navigation / mutation methods include
``next_char``, ``prev_char``, ``next_word``, ``prev_word``,
``line_start``, ``line_end``, ``insert``, ``delete_forward``,
``delete_backward``, and comparison helpers.

Widget: ``map`` lifecycle callback
~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~

Every visual widget now fires a one-shot ``map`` callback the first
time it gains a non-zero visible box on the page.  This is the
right hook for code that needs the widget's real laid-out size
before it can run — for example, generating a server-side bitmap
that exactly matches an ``Image`` widget's flex-allocated size.

``map`` fires reliably across reconnection / reconstruction.  The
``RemoteInterface`` keeps two ``requestAnimationFrame`` backstops
at the end of reconstruction: a visibility-aware re-check, and a
force-fire pass for widgets in detached subtrees (e.g. inactive
``TabWidget`` pages) so handlers run even before the user opens
that tab.

``set_expanding(horizontal, vertical)``
~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~

New base-class size policy method, mirroring Qt's
``QSizePolicy::Expanding``.  A widget with ``set_expanding(True,
True)`` will fill the available space along both axes inside a
flex container.

Image: native-resolution rendering, no drawImage scaling
~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~

In ``use_animation_frame`` mode the canvas drawing-buffer is now
pinned to the image's natural size and ``drawImage`` runs at native
scale.  The browser's CSS-box scaling handles display sizing
without us re-encoding pixels — so a server-generated image that
was rendered to match the widget's reported size never gets
re-scaled into a mismatched aspect ratio.

``set_min_size`` / ``set_max_size`` work again in animation mode,
and the canvas can shrink inside a flex container (``min-width:
0``).  After reconstruction, a synthetic ``resize`` and
``area-resize`` are fired at the final layout-settled size so
handlers that regenerate sized content catch up.

Other improvements
~~~~~~~~~~~~~~~~~~

- ``Menu`` popup z-index raised to ``1000000`` so popups stay above
  any ``TopLevel`` that has been ``raise_()``-d a few times
  (``raise_()`` assigns ``max + 1`` across all ``document.body``
  children, including open menus, so a small menu z-index could
  eventually be overtaken).
- ``RadioButton`` defaults to ``sans-serif`` to match
  ``Label`` / ``Menu`` / ``ToolBar`` / ``StatusBar`` / etc.
- New documentation page: :doc:`for-developers`, aimed at someone
  implementing a new language binding or transport.  Covers the
  WebSocket message protocol, serialization rules, widget identity
  and creation, callback subscription, server-side state tracking,
  and the full step-by-step of reconstruction (including the
  subtle passive-vs-user-set-state distinction).
- New project logo.

----

Earlier — since ``v0.1.2``
--------------------------

Major changes
~~~~~~~~~~~~~

TreeView: dict-tree model with stable key paths
^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^

``TreeView`` (and its subclass ``TableView``) now stores tree data as
a hierarchy of dicts keyed by stable string identifiers.  Paths to
nodes are arrays of those keys, so a path stays valid no matter how
the visible tree is sorted.

.. code-block:: javascript

   tree.set_tree({
       "Documents": {
           "report.pdf": {TYPE: "PDF",  SIZE: 2400},
           "notes.txt":  {TYPE: "Text", SIZE: 12},
       },
       "Pictures": {
           "photo.jpg": {TYPE: "JPEG", SIZE: 3200},
       },
   });

The first column auto-displays the node's dict key when the row
supplies no value for it, so most interiors need no explicit values
at all.  Mixed dicts (primitives plus nested objects) split
automatically: the primitives become the interior's own column
values; the objects become its children.  An ``__values__`` sentinel
is available for the rare case where the split is ambiguous.  See
:ref:`widget-treeview` for the full reference.

Column descriptors and types
""""""""""""""""""""""""""""

Columns now carry a stable ``key`` (auto-generated as ``_col0``,
``_col1`` ... if not supplied), and a richer set of types:
``"string"`` (alias ``"str"``), ``"integer"`` (alias ``"int"``),
``"float"`` (alias ``"number"``), ``"boolean"`` (renders ✓ when
truthy), and ``"icon"``.  An ``halign`` field controls horizontal
alignment with sensible per-type defaults (numeric → right,
boolean / icon → center, otherwise left).

All per-column / per-row methods now take a key (not an index):
``set_column_width(col_key, width)``,
``sort_by_column(col_key, ascending)``,
``insert_column(column, before=null)``, ``delete_column(col_key)``,
``set_cell(path, col_key, value)``, etc.

Auto-spanning
"""""""""""""

Within a row, a column whose key is missing (or whose value is
``null``/``undefined``) is "absent" and the preceding present cell
extends across it via CSS grid spans.  Explicit empty strings still
render as their own (empty) cell.  This lets parent rows be terse:
``{NAME: "Documents"}`` with the rest of the columns omitted
renders as a single cell across the row.

New tree methods
""""""""""""""""

- ``add_tree(tree, parent=null)`` -- merge a dict-tree under a
  parent path; existing same-key children are replaced subtree-deep.
- ``update_tree(tree)`` -- replace the tree, but preserve selection
  by path (previously ``set_tree`` cleared selection unconditionally).
- ``get_subtree(status)`` -- return a dict-tree containing
  ``"all"``, ``"selected"``, ``"expanded"``, or ``"collapsed"``
  nodes (with descendants and ancestors so the result is connected).
- ``clear_selection()`` -- explicit method to drop all selection.
- ``set_sortable(tf)`` -- toggle click-to-sort.

Window controls (TopLevel and MDISubWindow)
^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^

``TopLevel`` now supports the same window controls that
``MDISubWindow`` has, plus a "shade" (roll up to title bar) state
on both.

New ``TopLevel`` options (all default ``false`` except
``shadeable`` which defaults ``true``):

- ``minimizable`` -- show a minimize button.  Minimized windows
  auto-stack along the bottom of the viewport, wrapping rows when
  full.
- ``maximizable`` -- show a maximize button.  Maximize fills the
  browser viewport (snapshot at click time; doesn't follow viewport
  resizes).
- ``lowerable`` -- show a send-to-back button.
- ``shadeable`` -- allow rolling up to just the title bar.  Default
  ``true``.  Available from the right-click context menu and via
  double-click on the title bar.
- ``icon`` -- URL or ``data:`` URI for a title-bar icon.

New methods: ``set_icon(url)``, ``toggle_minimize()``,
``toggle_maximize()``, ``toggle_shade()``,
``set_window_state(state)``, ``get_window_state()``.

New callback: ``window-state`` -- fires with the new state name
(``"normal"``, ``"shaded"``, ``"minimized"``, ``"maximized"``).
The Python side syncs this so window state survives reconnect.

``MDIWidget.add_widget`` accepts ``shadeable`` (default ``true``).
Sub-windows gain ``toggle_shade()`` and the right-click context menu.
The active (topmost) sub-window's title bar is now drawn slightly
lighter, like the active tab in a TabWidget.

Right-click title-bar context menu
""""""""""""""""""""""""""""""""""

Both ``TopLevel`` and ``MDISubWindow`` show a context menu on
right-click of the title bar.  Items are gated by the relevant
options (Raise is always shown; Lower / Shade / Minimize / Maximize
/ Close appear when the corresponding option is enabled).  The menu
supports both click-release and press-drag-release styles, like a
menubar.  Drag (title bar) and resize (corner grips) are now
restricted to the left mouse button so right- and middle-click
gestures don't accidentally move or resize the window.

Image: binary-frame protocol
^^^^^^^^^^^^^^^^^^^^^^^^^^^^

``Image.set_binary_image(format, buffer)`` accepts raw bytes from a
WebSocket binary frame and renders them via a ``Blob`` of the
matching MIME type (``"jpeg"`` / ``"png"`` / ``"webp"`` / ``"gif"``).
This avoids the ~33% base64 overhead of the JSON ``set_image`` path
and is intended for streaming use cases (animation, video frames,
etc.).  The Python side's binding stores the latest frame so it is
replayed on reconnect.

Browser text-select disabled by default
^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^

Drag-to-highlight inside widgets is now disabled by default — it
interferes with row click/drag, shift-click range select, etc.
Form controls (``TextEntry``, ``TextArea``, ``TextSource``,
``TextEntrySet``, the ``treeview`` cell editor) and ``contenteditable``
elements always allow selection regardless.  Per-widget opt-in via
the new ``set_allow_text_selection(tf)`` method on the ``Widget``
base class (or via constructor option on ``TreeView`` / ``TableView``).

Other notable additions
~~~~~~~~~~~~~~~~~~~~~~~

- ``MenuAction`` ``activated`` callback signature simplified.  Old:
  ``handler(widget, text, checked)``.  New: ``handler(widget)`` for
  non-checkable actions; ``handler(widget, checked)`` for checkable
  ones.  The label can still be queried via ``widget.get_text()``.
  *This is a breaking change for any handler that took the text arg.*
- ``Button.set_color(bg)`` now uses the ``background`` shorthand so
  the requested colour shows through the new sculpted gradient and
  ``:hover`` / ``:active`` rules.  Pass an empty string to revert.
- New ``WindowMenu`` shared helper module powers both context menus.
- ``Widget`` base class now adds a ``pgwidgets-widget`` class to
  every widget element and exposes ``set_allow_text_selection``.
- Restyled widgets: sans-serif default, sculpted buttons, distinct
  slider/dial thumbs, etc.
- ``ScrollArea`` and ``AbstractScrollArea`` improvements; new
  ``set_thumb_percent`` API and shared scrollbar code.
- ``Box`` / ``GridBox`` layout fixes: rigid ``stretch=0`` children,
  cells that re-flow on resize, ``set_min_size`` / ``set_max_size``
  on layout containers.
- Reconstruction hardening: ``MenuBar`` menus rebuild correctly,
  ``TabWidget`` tab removal respects state, ``MDISubWindow`` is
  restored properly.
- ``ComboBox`` auto-selects the first item; dropdown raised above
  modal dialogs.
- ``StatusBar`` widget added; ``Label`` interactive + context menu.
- ``FixedLayout`` container added: places children at fixed
  ``(x, y)`` offsets at their natural size (or whatever
  ``resize()`` set).  See :ref:`widget-fixedlayout`.

Bug fixes
~~~~~~~~~

- Sub-widgets created during a widget's constructor (e.g.
  ``ScrollBar`` instances inside ``TreeView``) no longer collide
  with later-allocated Python widget IDs.  ``_handleCreate`` now
  relocates a displaced occupant and reports the new
  ``next_wid`` to the Python side so future allocations skip past
  any auto-allocated IDs.  This was the cause of "callback fires on
  the wrong widget" reports.
