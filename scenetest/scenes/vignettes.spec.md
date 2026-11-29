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
