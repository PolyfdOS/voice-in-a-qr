# Third-party work

| Part | Source | Licence |
| --- | --- | --- |
| `src/vendor/sanotts/*.js` | [Ampixa/sanoTTS](https://github.com/Ampixa/sanoTTS), commit `fda16d2e12deff2bafa9214db26bcff4329b3d5a`, unmodified | GPL-3.0-or-later |
| `voice/payload.txt` and the voice inside `assets/voice-qr.png` | sanoTTS `qr/sanotts_9k_qr.png`, same commit, unmodified voice data | GPL-3.0-or-later as published; see below |
| `src/vendor/jsQR.js` | [jsQR](https://github.com/cozmo/jsQR) 1.4.0, unmodified | Apache-2.0 |
| `data/dict.txt` | [CMU Pronouncing Dictionary](https://github.com/cmusphinx/cmudict), converted by `tools/build_dict.py` | BSD-style, see `data/CMUDICT-LICENSE` |

## The voice is for non-commercial use

The voice appears to descend from the Piper `hfc_female` voice, whose model card names the Hi-Fi-CAPTAIN dataset under
CC BY-NC-SA 4.0. Ampixa Labs also asks to be contacted for commercial use (ashish@ampixa.com).
Treat the voice as non-commercial unless you have their permission.
