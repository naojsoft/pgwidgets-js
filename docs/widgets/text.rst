Text Widgets
============

.. _widget-label:

Label
-----

Static text with alignment, color, and font options.

**Constructor:** ``new Widgets.Label(text, {halign})``

**Options:**

- ``halign`` -- horizontal alignment (``"left"``, ``"center"``, ``"right"``)

**Methods:**

.. list-table::
   :header-rows: 1
   :widths: 40 60

   * - Method
     - Description
   * - ``set_text(text)``
     - Set label text.
   * - ``get_text()``
     - Return current text.
   * - ``set_color(bg, fg)``
     - Set background and foreground colors.
   * - ``set_halign(align)``
     - Set horizontal alignment (``"left"`` / ``"center"`` /
       ``"right"``).
   * - ``set_valign(align)``
     - Set vertical alignment (``"top"`` / ``"center"`` /
       ``"bottom"``) of the label text.  Only visible when the
       label is allocated more height than its text needs --
       typically inside a stretched Box cell.

**Callbacks:** None.

.. code-block:: javascript

   let label = new Widgets.Label("Status: OK", {halign: "left"});
   label.set_color(null, "green");

.. _widget-textentry:

TextEntry
---------

Single-line text input with optional line history.

**Constructor:** ``new Widgets.TextEntry(text, {editable, linehistory, password})``

**Arguments:** ``text`` -- initial text.

**Options:**

- ``editable`` -- whether text is editable
- ``linehistory`` -- number of lines to recall with the up/down arrows
- ``password`` -- mask input as password

**Methods:**

.. list-table::
   :header-rows: 1
   :widths: 40 60

   * - Method
     - Description
   * - ``set_text(text)``
     - Set text content.
   * - ``get_text()``
     - Return current text.
   * - ``clear()``
     - Clear the text field.
   * - ``set_editable(tf)``
     - Set whether the user can change the text.
   * - ``set_length(numchars)``
     - Set display width in characters.

**Callbacks:**

- ``activated`` -- fired when Enter is pressed.

.. code-block:: javascript

   let entry = new Widgets.TextEntry("", {linehistory: 10});
   entry.add_callback('activated', (w) => {
       console.log("Entered:", w.get_text());
       w.clear();
   });

.. _widget-textentryset:

TextEntrySet
------------

Text entry with a submit button.

**Constructor:** ``new Widgets.TextEntrySet(text, {label, editable, linehistory})``

**Arguments:** ``text`` -- initial entry text.

**Options:**

- ``label`` -- button label text (default ``"Set"``)
- ``editable`` -- whether text is editable
- ``linehistory`` -- number of lines to recall

**Methods:**

.. list-table::
   :header-rows: 1
   :widths: 40 60

   * - Method
     - Description
   * - ``set_button_text(text)``
     - Set the button label.
   * - ``set_text(text)``
     - Set entry text.
   * - ``get_text()``
     - Return current text.
   * - ``clear()``
     - Clear the text field.
   * - ``set_editable(tf)``
     - Set whether the user can change the text.
   * - ``set_length(numchars)``
     - Set display width in characters.

**Callbacks:**

- ``activated`` -- fired when the button is pressed or Enter is pressed.

.. _widget-textarea:

TextArea
--------

Multi-line text editor.

**Constructor:** ``new Widgets.TextArea(text, {wrap, editable})``

**Options:**

- ``wrap`` -- enable text wrapping
- ``editable`` -- whether text is editable

**Methods:**

.. list-table::
   :header-rows: 1
   :widths: 40 60

   * - Method
     - Description
   * - ``set_text(text)``
     - Set text content.
   * - ``get_text()``
     - Return current text.
   * - ``append_text(text)``
     - Append text at the end.
   * - ``clear()``
     - Clear all text.
   * - ``set_editable(tf)``
     - Set editable state.
   * - ``set_wrap(tf)``
     - Set word-wrap mode.
   * - ``set_limit(numlines)``
     - Limit visible lines (scrollback).
   * - ``scroll_to_lineno(lineno, align="nearest")``
     - Scroll so line *lineno* (0-based, clamped to the text) is in
       view.  ``align`` is ``"nearest"`` (scroll the least amount
       that brings the line into view), ``"center"`` or ``"top"``.
       A ``<textarea>`` has no per-line elements, so the line's
       position is computed from the line height -- approximate when
       ``wrap`` is on.
   * - ``scroll_to_end()``
     - Scroll to the last line.

**Callbacks:** None.

.. code-block:: javascript

   let log = new Widgets.TextArea("", {wrap: true, editable: false});
   log.set_limit(1000);
   log.append_text("Application started.\n");

.. _widget-htmlview:

HtmlView
--------

Read-only rich HTML content display with pgwidgets-style scrollbars.

**Constructor:** ``new Widgets.HtmlView(html)``

**Methods:**

.. list-table::
   :header-rows: 1
   :widths: 40 60

   * - Method
     - Description
   * - ``set_html(html)``
     - Set HTML content, replacing existing content.
   * - ``get_html()``
     - Return current HTML content.
   * - ``append_html(html)``
     - Append HTML to existing content.
   * - ``clear()``
     - Remove all content.
   * - ``scroll_to_top()``
     - Scroll to the top.
   * - ``scroll_to_bottom()``
     - Scroll to the bottom.

**Callbacks:** None.

.. code-block:: javascript

   let view = new Widgets.HtmlView("<h1>Hello</h1><p>Rich content here.</p>");
   vbox.add_widget(view, 1);

   // Update content dynamically
   view.set_html("<h2>Updated</h2><p>New content.</p>");
   view.append_html("<p>Another paragraph.</p>");

.. _widget-textsource:

TextSource
----------

Source code editor with line numbers, syntax highlighting support, tags,
undo/redo, and find/replace.

**Constructor:** ``new Widgets.TextSource(text, {wrap, line_numbers, icon_gutter, editable, font_family, font_size})``

**Options:**

- ``wrap`` -- wrap mode
- ``line_numbers`` -- show line numbers
- ``icon_gutter`` -- show icon gutter
- ``editable`` -- whether text is editable
- ``font_family`` -- font family name
- ``font_size`` -- font size

Positions in the buffer are expressed as ``TextBufferRef`` instances —
live references that automatically track edits.  The only place a
caller deals in raw integer offsets is when minting a ref via
``create_ref(offset, gravity)``.  Every other position-taking or
position-returning method on the public API uses refs.

**Methods:**

.. list-table::
   :header-rows: 1
   :widths: 45 55

   * - Method
     - Description
   * - ``set_text(text)`` / ``get_text()``
     - Set or get text content.  ``set_text`` invalidates all
       outstanding refs.
   * - ``get_length()``
     - Return text length (characters).
   * - ``get_text_range(start_ref, end_ref)``
     - Return the text between two refs as a plain string.  Smaller
       offset becomes the start.
   * - ``insert_text(ref, text, tags)``
     - Insert text at the position of *ref* with optional tag names.
   * - ``delete_range(start_ref, end_ref)``
     - Delete the text between two refs.
   * - ``clear()``
     - Clear all text.
   * - ``set_editable(tf)``
     - Set editable state.
   * - ``set_wrap(mode)``
     - Set wrap mode.
   * - ``set_line_numbers(tf)``
     - Show/hide line numbers.
   * - ``set_icon_gutter(tf)``
     - Show/hide icon gutter.
   * - ``set_icon(ref, icon_url)``
     - Anchor an icon to *ref*; it follows the ref's line as the
       buffer is edited.  ``icon_url = null`` removes the icon for
       that ref.
   * - ``get_cursor()`` → ref / ``set_cursor(ref)``
     - Get a live ref at the cursor, or move the cursor to a ref.
   * - ``get_selection_range()`` → ``[start_ref, end_ref]`` or null
       / ``set_selection_range(start_ref, end_ref)``
     - Get or set the selection range as a pair of live refs.
   * - ``create_tag(name, attrs)``
     - Create a named style tag.
   * - ``remove_tag_def(name)``
     - Remove a tag definition.
   * - ``apply_tag(name, start_ref, end_ref)``
     - Apply a tag to a range.
   * - ``remove_tag(name, start_ref, end_ref)``
     - Remove a tag from a range.
   * - ``get_tags_at(ref)``
     - Return tag names active at the position of *ref*.
   * - ``get_tags_range(start_ref, end_ref)``
     - Return tag names active anywhere in the range.
   * - ``has_tag(name)``
     - True if any interval of *name* is currently applied anywhere
       in the buffer.  Cheap (scans the tag-interval list, not the
       buffer text).
   * - ``create_ref(offset, gravity)``
     - Create a live ``TextBufferRef`` at *offset*.  ``gravity`` is
       ``'left'`` or ``'right'`` (default ``'right'``).  This is the
       only API that takes a raw integer offset.
   * - ``remove_ref(ref)``
     - Stop tracking *ref*.
   * - ``create_named_ref(name, offset, gravity)``
     - Like ``create_ref`` but also binds *name* to the new ref.
       If *name* was already bound, the previous ref is removed and
       invalidated first.
   * - ``get_named_ref(name)``
     - Return the ref bound to *name*, or ``null`` if none.
   * - ``remove_named_ref(name)``
     - Drop the binding for *name* and invalidate the ref.  No-op if
       *name* is not bound.
   * - ``get_ref_start()`` / ``get_ref_end()``
     - Fresh refs at the start / end of the buffer.
   * - ``get_ref_bounds()``
     - Returns ``[start_ref, end_ref]`` covering the whole buffer.
   * - ``get_ref_line_start(lineno)`` / ``get_ref_line_end(lineno)``
     - Fresh refs at the start / end of line *lineno*.
   * - ``undo()`` / ``redo()``
     - Undo or redo.
   * - ``can_undo()`` / ``can_redo()``
     - Check undo/redo availability.
   * - ``find(query, {start_ref, case_insensitive})``
     - Find next match; returns ``[start_ref, end_ref]`` or null.
   * - ``find_all(query, {start_ref, case_insensitive})``
     - Find all non-overlapping matches; returns an array of ref pairs.
   * - ``replace(query, replacement, {all, start_ref, case_insensitive})``
     - Find and replace; returns the number of replacements.
   * - ``scroll_to_ref(ref, align="nearest")``
     - Scroll the view so the line containing *ref* is visible.
       ``align`` is ``"nearest"`` (the default), ``"center"`` or
       ``"top"``, mapped onto ``scrollIntoView``'s ``block`` value,
       so a search can put its match in the middle of the view
       rather than merely bringing it into sight.
       To scroll to a line number, mint a ref for it first with
       ``get_ref_line_start(lineno)``.
   * - ``scroll_to_cursor()``
     - Scroll to cursor position.
   * - ``set_cursor_style(style="line", color=null)``
     - Style the caret: ``style`` is ``"line"`` or ``"block"``,
       ``color`` any CSS colour (``null`` restores the browser's).
       This styles the browser's own caret through ``caret-color``
       / ``caret-shape``, so it is drawn only while the editor has
       the focus, and ``"block"`` needs a browser that supports
       ``caret-shape``.

**Callbacks:**

- ``changed`` -- text content changed.
- ``cursor_moved`` -- cursor position changed; fires with a fresh
  ``TextBufferRef`` at the new cursor position.
- ``line_clicked`` -- a line number was clicked; fires with the line
  index.
- ``icon_clicked`` -- a gutter icon was clicked; fires with
  ``(line, ref)``, where ``ref`` is the registered ref that owns the
  icon (or ``null`` if the click was on a line with no icon).

.. code-block:: javascript

   let editor = new Widgets.TextSource("", {
       line_numbers: true,
       editable: true,
       font_family: "monospace",
       font_size: 14
   });
   editor.create_tag("keyword", {color: "blue", fontWeight: "bold"});
   editor.add_callback('changed', (w) => console.log("Modified"));

TextBufferRef
~~~~~~~~~~~~~

A live reference to a position in a :ref:`widget-textsource` buffer.
Created via ``editor.create_ref(offset, gravity)``.  As the buffer
is edited the ref's offset auto-tracks insertions and deletions, so
a ref keeps pointing at the same logical position even when text
shifts before it.

**Gravity** controls behaviour when text is inserted exactly *at*
the ref's position:

- ``'right'`` (default) -- the ref moves with the inserted text and
  ends up after it.
- ``'left'`` -- the ref stays before the inserted text.

If a delete range covers the ref's position, the ref snaps to the
start of the deleted range.

**Lifecycle.**  Anonymous refs created via ``create_ref`` are tracked
weakly by the buffer — once you drop your last reference they
become eligible for garbage collection without an explicit
``remove_ref(ref)`` call.  Refs anchored by the buffer (named refs
from ``create_named_ref``, icon refs registered via ``set_icon(ref,
url)``) are held strongly and live until you explicitly drop the
binding (``remove_named_ref(name)``, ``set_icon(ref, null)``) or
until ``set_text`` invalidates everything.

**Inspection:**

.. list-table::
   :header-rows: 1
   :widths: 35 65

   * - Method
     - Description
   * - ``get_offset()``
     - Return the current character offset.
   * - ``get_gravity()``
     - Return ``'left'`` or ``'right'``.
   * - ``is_valid()``
     - Whether the ref is still tracked (false after
       ``editor.remove_ref(ref)`` or after ``set_text`` on the
       owning buffer).
   * - ``get_line()``
     - Return the 0-based line number this ref is on.
   * - ``get_line_column()``
     - Return ``[line, column]`` (both 0-based).

**Mutation -- absolute position:**

.. list-table::
   :header-rows: 1
   :widths: 35 65

   * - Method
     - Description
   * - ``set_offset(offset)``
     - Move to *offset*; clamped to ``[0, length]``.
   * - ``set_line(lineno)``
     - Move to the start of line *lineno*; clamped to the last line.
   * - ``to_ref(other)``
     - Move to the same offset as *other* (must belong to the same
       buffer).
   * - ``copy()``
     - Return a new live ref at the same offset and gravity.

**Mutation -- relative movement:**

.. list-table::
   :header-rows: 1
   :widths: 35 65

   * - Method
     - Description
   * - ``to_line_start()`` / ``to_line_end()``
     - Move to the start / end of the current line.
   * - ``to_next_line()`` / ``to_prev_line()``
     - Move to the start of the adjacent line; no-op at the buffer
       boundaries.
   * - ``to_next_char()`` / ``to_prev_char()``
     - Move forward / backward one character; clamped at the buffer
       boundaries.

If the ref carries an icon (registered via ``editor.set_icon(ref,
url)``), moving the ref re-renders the icon gutter so the icon
follows.

Mutating methods on an invalidated ref throw.  Inspection methods
on an invalidated ref still return the last known state.

.. code-block:: javascript

   let ref = editor.create_ref(0);
   ref.set_line(10);            // jump to line 10
   ref.to_line_end();           // end of line 10
   let endOfLine10 = ref.copy();
   ref.to_next_line();          // start of line 11
   editor.apply_tag("hilite", ref, endOfLine10);  // wrong order:
   // apply_tag swaps internally if start > end.
