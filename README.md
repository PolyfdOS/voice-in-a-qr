# Voice in a QR code

One QR code that holds a whole AI voice. Scan it, type a sentence in English, and your phone speaks it.

The voice is 8,979 numbers packed into 2,795 bytes. They travel in the QR code's link, after the `#`, a part browsers do not send to the server.

![QR code containing the voice](assets/voice-qr.png)

## How it works

1. The page reads the voice from the link, or from the pixels of a QR image.
2. `src/frontend.js` turns English text into speech sounds with the CMU Pronouncing Dictionary.
3. The voice, a very small neural network, predicts the length, pitch and tone of each sound.
4. The sanoTTS speech engine turns those predictions into 24 kHz audio on your device.

**What is not in the QR code:** the page's program, the speech engine and the pronunciation dictionary (about 2 MB, 0.75 MB compressed). The page loads them like any website.

## Run it

```bash
python3 -m http.server 8917
```

Open http://localhost:8917 and press **Speak**.

```bash
npm test
```

## Publish it at another address

The QR code contains the page address, so build it again for yours:

```bash
uv run tools/build_qr.py https://your-site.example/
```

The code is dense (177 × 177 squares). Show it large and sharp; compressed or small copies may not scan.

## Limits

- English only.
- The voice sounds robotic. Ampixa Labs measured 11% word errors for it, using a different text reader from ours.
- Words missing from the dictionary are spelled out.

## Credits and licences

This project is **GPL-3.0-or-later**. The voice has an extra **non-commercial** restriction. See [NOTICE.md](NOTICE.md).

The voice and speech engine are by [Ampixa Labs (sanoTTS)](https://github.com/Ampixa/sanoTTS). This project adds the page, the text reader and the QR builder. It is not affiliated with Ampixa Labs.
