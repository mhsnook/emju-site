<!--
  The scripted panels for the apps that are hard to run live. Each plays its script on a loop
  and hands over to the visitor at the first touch. Needs `pnpm dev`.
-->

# visitor watches Sunlo's library feed its review

visitor:

- openTo /demos?demo=sunlo
- see demo-vignette
- seeText A scripted replay
- see sunlo-library
- see library-result sonja-rila
- see sunlo-review-card sonja-rila
- see library-next

# visitor takes over Sunlo's showcase, and the script stops

visitor:

- openTo /demos?demo=sunlo
- see library-result sonja-rila
- click library-result selamat-sonja library-bookmark
- see sunlo-review-card
- click reveal-answer-button
- see rating-easy-button
- click rating-easy-button
- see sunlo-score-coin
- wait 5000
- see library-result sonja-rila

# visitor watches a Scenetest scene drive Sunlo, with Sunlo's own checks passing

visitor:

- openTo /demos?demo=scenetest
- see scenetest-runner
- see library-result sonja-rila
- seeText user_card insert returned rows matching the optimistic cards
- see library-next
- seeText user_card_review insert returned one row per review submitted

# visitor takes over the app Scenetest is driving, and the scene stops

visitor:

- openTo /demos?demo=scenetest
- see library-result sonja-rila
- click library-result selamat-sonja library-bookmark
- see scenetest-stopped

# visitor takes over the RSVP reader, and the script leaves it alone

visitor:

- openTo /demos?demo=rsvp-reader
- see rsvp-screen
- wait 500
- click rsvp-chunk 5
- click rsvp-chunk 1
- see rsvp-focus-letter
- wait 9000
- see rsvp-focus-letter

# visitor watches the RSVP reader read, then switch to three words at a time

visitor:

- openTo /demos?demo=rsvp-reader
- see rsvp-screen
- see rsvp-focus-letter
- wait 10000
- notSee rsvp-focus-letter
