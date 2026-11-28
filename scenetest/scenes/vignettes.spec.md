<!--
  The scripted panels for the apps that are hard to run live. Each plays its script on a loop
  and hands over to the visitor at the first touch. Needs `pnpm dev`.
-->

# visitor watches Sunlo's review card play its script

visitor:

- openTo /demos?demo=sunlo
- see demo-vignette
- seeText A scripted replay
- see rating-good-button
- see sunlo-score-coin

# visitor takes over Sunlo's review card, and the script stops

visitor:

- openTo /demos?demo=sunlo
- see rating-easy-button
- click rating-easy-button
- see sunlo-score-coin
- wait 5000
- see rating-easy-button
