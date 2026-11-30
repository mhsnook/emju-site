<!--
  The content admin. In `vite dev` with no Access application configured, the admin signs
  everyone in as dev@localhost, so these run without Cloudflare Access. They write to the local
  D1 (`pnpm db:migrate` first) and put the copy back when they finish.
-->

# owner renames an app, publishes it, and the demos page shows the new name

visitor:

- openTo /admin
- see admin-index
- seeText dev@localhost
- click admin-doc demo/scenetest
- see admin-editor
- wait 1000
- typeInto root_name 'Scenes in a row'
- click save-button
- see doc-saved
- seeText Draft
- click publish-button
- seeText Published
- openTo /demos?demo=scenetest
- see demo-window
- seeText About Scenes in a row
- openTo /admin
- see admin-index
- click admin-doc demo/scenetest
- see admin-editor
- wait 1000
- click archive-button
- see doc-saved
- openTo /demos?demo=scenetest
- see demo-window
- seeText About Scenetest

# a draft shows on the page only for the owner who asks to see drafts

visitor:

- openTo /admin/demo/sunlo
- see admin-editor
- wait 1000
- typeInto root_name 'Draft name for Sunlo'
- click save-button
- see doc-saved
- openTo /demos?demo=sunlo
- see demo-window
- seeText About Sunlo
- openTo /admin
- see admin-index
- click admin-preview-toggle
- seeText Showing my drafts
- openTo /demos?demo=sunlo
- seeText About Draft name for Sunlo
- openTo /admin
- see admin-index
- click admin-preview-toggle
- seeText Show my drafts on the site
- openTo /admin/demo/sunlo
- see admin-editor
- wait 1000
- click discard-button
- see doc-saved
