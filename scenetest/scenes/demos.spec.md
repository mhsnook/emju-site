<!--
  The demos page: the sentence picks an app, the views bar picks a screen of it. What happens
  inside a live demo's frame is checked by the demos kit, not here.
  Needs `pnpm dev`, which builds the demos first.
-->

# visitor can still open the demos page while it is left out of the nav

<!-- The demos-page flag defaults to off, and the local flag store starts empty. -->

visitor:

- openTo /
- see site-header
- notSee header-demos-link
- notSee footer-demos-link
- openTo /demos
- see demos-page
- see demo-picker
- see demo-window
- seeText Lately we’ve been making

# visitor sees Sporelight running, and can switch its view

visitor:

- openTo /demos
- see demo-window
- see demo-frame
- see demo-address
- seeText sporelight.emju.in/news/review
- wait 1500
- click demo-view 2
- seeText What a reader sees
- seeText sporelight.emju.in/q/health-bill

# visitor can pick an app that is not live yet and see its illustration

visitor:

- openTo /demos
- wait 1000
- click demo-word sunlo
- see demo-illustration
- seeText An illustration
- seeText Phrases asked for by learners
- see demo-contact-link
- click demo-tab sporelight
- see demo-frame

# a shared link opens the page at that app and view

visitor:

- openTo /demos?demo=sporelight&view=2
- see demo-window
- seeText What a reader sees
- seeText sporelight.emju.in/q/health-bill

# visitor sees the contract harness's recorded run, opening on production

visitor:

- openTo /demos?demo=harness
- see demo-frame
- seeText Slower in production
- seeText localhost:4800/
- seeText A recorded run, on simulated sites
- wait 1000
- click demo-view 1
- seeText Measure what every route of the old site does today

# visitor sees two members' Pomoduo screens sharing one session

visitor:

- openTo /demos?demo=pomoduo
- see demo-frame #1
- see demo-frame #2
- seeText Sam’s screen
- seeText Esha’s screen
- seeText pomoduo.emju.in/s/demo
- seeText Music from YouTube, on Sam’s screen
