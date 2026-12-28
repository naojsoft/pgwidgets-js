# pgwidgets-js agents instructions

See the README.md for a description of the pgwidgets-js package.


## Code style

- For Javascript code, follow the existing patterns.

- Prefer snake-case to camel-case for Python code. If there is a question
  about matching some existing camel-case style or renaming an existing variable,
  ask me first.

- Python code needs to pass ruff tests, with the exceptions that are defined.


## Working with Git

- Before merging a branch or making a commit, run all code formatting
  checks (e.g. ruff) and unit tests that can be run in the development
  environment

- When committing bug fixes or new features, or significant changes to
  existing bahavior that a user may notice, add a bullet to the doc/WhatsNew.rst
  file.  Follow the conventions you see there; the update to the WhatsNew
  should be part of the overall commit and not separate.  Use concise
  explanations there, with references to code or Sphinx documentation for
  more information.  For minor items that a user may not really notice,
  ask me before adding a bullet point.
  

## Testing

- Put all tests in the `tests` folder unless I ask you to do otherwise.

- Add guards for tests that use optional (not required) packages.

- Tests should avoid the use of large data files.


## Documentation

- Use American English when writing comments and documentation

- Avoid using words that have an association with war or violence.
  Examples:
  Use "impact radius" instead of "blast radius"
  Use "hidden hazard" instead of "land mine"
  Use "self-inflicted hazard" instead of "footgun"
  etc.

- All functions and classes (except for some unit tests) should include
  docstrings that explain their purpose, input parameters, and outputs.

- If the Sphinx documentation has been updated, be sure to run a Sphinx build
  before committing or merging

- Follow the docstring style found within the repository, try to be consistent.
  For Python code, Astropy/Numpy style docstrings are preferred.

- Package documentation for users is held in the `doc` directory, which is built
  using Sphinx and hosted on ReadTheDocs at https://pgwidgets-js.readthedocs.io/.
  The 

- A complete rebuild of the documentation is performed by executing the bash
  command `cd doc; make clean ; make html`.


## External Resources

- pgwidgets-js widgets is strongly associated with another repo:
  https://github.com/naojsoft/pgwidgets-python
  which provides language bindings for Python when used through a web
  socket.  Other language bindings may follow in other repos.
