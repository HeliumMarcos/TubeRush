<p align="center"><a href="README.md">Português (Brasil)</a> · <b>English</b></p>

![TubeRush · Android TV + Google TV · 4K HDR · AV1 · VP9 · DD+ 5.1](.github/assets/tuberush-tv.svg)

<p align="center"><strong>Switch between Cobalt and Media3, check 5.1 audio and tune live latency on your TV.</strong></p>

<p align="center">
  <a href="https://github.com/HeliumMarcos/TubeRush/releases/latest"><img alt="Release" src="https://img.shields.io/github/v/release/HeliumMarcos/TubeRush?label=stable&amp;color=057ba5"></a>
  <a href="https://github.com/HeliumMarcos/TubeRush/releases"><img alt="Downloads" src="https://img.shields.io/github/downloads/HeliumMarcos/TubeRush/total?color=086c7a"></a>
  <a href="https://github.com/HeliumMarcos/TubeRush/actions/workflows/tuberush-ci.yml"><img alt="TubeRush CI" src="https://img.shields.io/github/actions/workflow/status/HeliumMarcos/TubeRush/tuberush-ci.yml?branch=main&amp;label=CI"></a>
  <a href="https://github.com/HeliumMarcos/TubeRush/releases/latest"><img alt="Stable ARMv7" src="https://img.shields.io/badge/APK-ARMv7-304f88"></a>
  <a href="https://cobalt.dev"><img alt="Cobalt" src="https://img.shields.io/badge/Cobalt-27.LTS.30-584cb3"></a>
  <a href="#player"><img alt="AndroidX Media3" src="https://img.shields.io/badge/Media3-ExoPlayer-18794e"></a>
</p>

<p align="center"><a href="https://github.com/HeliumMarcos/TubeRush/releases/latest"><b>Download APKs</b></a> &nbsp; · &nbsp; <a href="#installation"><b>Installation</b></a> &nbsp; · &nbsp; <a href="https://github.com/HeliumMarcos/TubeRush/releases"><b>Releases</b></a> &nbsp; · &nbsp; <a href="https://github.com/HeliumMarcos/TubeRush/actions/workflows/tuberush-ci.yml"><b>Tests</b></a></p>

## TubeRush for Android TV and Google TV

TubeRush is an independent YouTube client designed for a TV remote. The quality menu shows resolution, codec, HDR, frame rate and bitrate so you can compare two 2160p streams without leaving the video.

## Which TubeRush 2.3.0 APK should I use?

Both players are included in all three editions. For Android 7–9, keep [2.2.0 for ARMv7](https://github.com/HeliumMarcos/TubeRush/releases/tag/v2.2.0).

| Android TV app compatibility | APK | Requirement |
|---|---|---|
| 32-bit ARM apps with 4K output, including TCL C7K | **[TubeRush-4k-a14-v7.apk](https://github.com/HeliumMarcos/TubeRush/releases/download/v2.3.0/TubeRush-4k-a14-v7.apk)** | Android 14+ |
| 32-bit ARM apps, Full HD or 4K | **[TubeRush-armv7.apk](https://github.com/HeliumMarcos/TubeRush/releases/download/v2.3.0/TubeRush-armv7.apk)** | Android 10+ |
| 64-bit ARM apps, Full HD or 4K | ARM64 (64-bit, <code>arm64-v8a</code>) · build in progress | Android 10+ |

Check the Android runtime with `adb shell getprop ro.product.cpu.abilist`. Choose the 64-bit APK only if the list includes `arm64-v8a`. Physical ARM64 playback testing is pending. An ARMv8-A processor can run 32-bit Android. If the OS only lists 32-bit ARM ABIs, choose ARMv7.

In **4K Edition**, the **2160p** preference prioritizes an eligible UHD track from the first frame of on-demand videos. Android controls the UI resolution. If no 4K track meets your bitrate limits or the video only offers lower resolutions, compatible tracks remain available. Choose **Automática** in the quality menu to allow adaptive resolution. Live streams follow their own policy.

The editions share one package. Install one at a time. Updates keep the current edition. To switch, open **Atualizador do TubeRush** and choose another compatible edition of the same published version. Existing preferences carry over. Android may block a direct downgrade to 2.2.0 after installing 2.3.0.

### Playback features

| What you watch | What you can adjust |
|---|---|
| **4K films and videos** | Use Auto or pick a video track. Compare AV1, VP9 and AVC/H.264, with HDR and up to 60 fps where available. |
| **TV or soundbar audio** | Choose a language and audio track. Dolby Digital Plus (E-AC-3) and Dolby Digital (AC-3) 5.1 require compatible content and audio equipment. |
| **Live streams** | Start with Balanced. Try Low Latency to get closer to the live edge or YouTube Default for the original behavior. |
| **Preferences** | TubeRush menus are in Brazilian Portuguese. Features include playback speed, ad blocking, SponsorBlock, DeArrow and update checks. |

<a id="installation"></a>
## Stable installation

1. Download the APK for your TV from the table above. The ADB example uses generic ARMv7. Replace the filename if you picked a different edition.
2. Copy the APK to the TV and open it with a file manager. If you already have ADB connected to your TV, you can run the following command from the APK folder.
3. Open the quality menu. Select **2160p** for 4K startup in 4K Edition or **Automática** for adaptive quality.

```sh
adb install -r TubeRush-armv7.apk
```

Use [SHA256SUMS.txt](https://github.com/HeliumMarcos/TubeRush/releases/latest/download/SHA256SUMS.txt) to verify the APK. Updating in place requires a compatible package ID and signing certificate.

## Video quality and live playback

[TubeRush v2.3.0](https://github.com/HeliumMarcos/TubeRush/releases/tag/v2.3.0) runs on **Cobalt 27.LTS.30**. This release keeps the fix for a track selection issue that could prevent high-peak-bitrate 4K AV1 videos from playing.

<a id="player"></a>
### Switch players

1. Press the **green button** on your remote to open TubeRush settings.
2. Open **Configurações do Reprodutor de Vídeo → Player de vídeo** (Video Player Settings → Video Player).
3. Choose **Padrão do Cobalt** (default) or **Media3 (ExoPlayer)**. The TV remembers your choice.

Switching reopens the video near your current position and preserves pause. Live streams return to the live edge, losing the DVR position.

### Bitrate limits and live latency

Average and peak limits are independent. Defaults are **55 and 100 Mbps for AV1** and **100 and 150 Mbps for VP9, HEVC, AVC and other codecs**. These guide track selection. Actual playback depends on the TV, network and content.

Balanced keeps playback at 1× under normal conditions. If latency stays above 30 seconds for at least 30 seconds, the app can move closer to the live edge while retaining buffered video. It respects intentional DVR use and waits two minutes between corrections.

<details>
<summary><b>Troubleshooting video and sound</b></summary>

- **Playback fails or stutters** — switch between AV1 and VP9 at the same resolution. Note the video URL, timestamp, resolution, codec and dropped frames.
- **No 5.1 audio** — compare a stereo track and check the TV output and HDMI eARC receiver. A selected track alone cannot confirm physical audio output.
- **Delayed live playback** — note the profile and latency before and after pausing. An intentional DVR pause can leave playback behind the live edge.

The reference setup is a TCL C7K running Android 14 with an LG S95TR soundbar. Available tracks vary with content, session, network and hardware.

</details>

[AV1 4K and 5.1 audio regression checklist](docs/l1/av1-uhd-regression.md#english)

## Development

The [client script](u.js) contains the customizations. Platform integration lives in [Cobalt](cobalt/) and [Starboard](starboard/). See the [scripts](scripts/), [technical notes](docs/l1/) and [test history](https://github.com/HeliumMarcos/TubeRush/actions/workflows/tuberush-ci.yml). When proposing a change, include your TV model, Android and APK versions, reproduction steps and test results.

## Credits

Maintained by **HeliumMarcos (L1)** and based on [TizenTubeCobalt](https://github.com/reisxd/TizenTubeCobalt), [TizenTube](https://github.com/reisxd/TizenTube), [Cobalt](https://cobalt.dev) and Chromium. Individual components retain their original licenses. TubeRush is independent and unaffiliated with YouTube or Google.
