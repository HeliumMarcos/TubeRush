<p align="center"><a href="README.md">Português (Brasil)</a> · <b>English</b></p>

![TubeRush · Android TV + Google TV · 4K HDR · AV1 · VP9 · DD+ 5.1](.github/assets/tuberush-tv.svg)

<p align="center"><strong>Choose your codec, check audio tracks and tune live latency on YouTube for TV.</strong></p>

<p align="center">
  <a href="https://github.com/HeliumMarcos/TubeRush/releases/latest"><img alt="Release" src="https://img.shields.io/github/v/release/HeliumMarcos/TubeRush?label=stable&amp;color=057ba5"></a>
  <a href="https://github.com/HeliumMarcos/TubeRush/releases"><img alt="Downloads" src="https://img.shields.io/github/downloads/HeliumMarcos/TubeRush/total?color=086c7a"></a>
  <a href="https://github.com/HeliumMarcos/TubeRush/actions/workflows/tuberush-ci.yml"><img alt="TubeRush CI" src="https://img.shields.io/github/actions/workflow/status/HeliumMarcos/TubeRush/tuberush-ci.yml?branch=main&amp;label=CI"></a>
  <a href="https://github.com/HeliumMarcos/TubeRush/releases/latest"><img alt="ARMv7" src="https://img.shields.io/badge/APK-ARMv7-304f88"></a>
  <a href="https://cobalt.dev"><img alt="Cobalt" src="https://img.shields.io/badge/engine-Cobalt-584cb3"></a>
</p>

<p align="center"><a href="https://github.com/HeliumMarcos/TubeRush/releases/latest/download/TubeRush-armv7.apk"><b>Download APK</b></a> &nbsp; · &nbsp; <a href="#installation"><b>Installation</b></a> &nbsp; · &nbsp; <a href="https://github.com/HeliumMarcos/TubeRush/releases"><b>Releases</b></a> &nbsp; · &nbsp; <a href="https://github.com/HeliumMarcos/TubeRush/actions/workflows/tuberush-ci.yml"><b>Tests</b></a></p>

## TubeRush for Android TV and Google TV

TubeRush is an independent YouTube client designed for a TV remote. The quality menu shows resolution, codec, HDR, frame rate and bitrate so you can compare two 2160p streams without leaving the video.

| What you watch | What you can adjust |
|---|---|
| **4K films and videos** | Use Auto or pick a video track. Compare AV1, VP9 and AVC/H.264, with HDR and up to 60 fps where available. |
| **TV or soundbar audio** | Choose a language and audio track. Dolby Digital Plus (E-AC-3) and Dolby Digital (AC-3) 5.1 require compatible content and audio equipment. |
| **Live streams** | Start with Balanced. Try Low Latency to get closer to the live edge or YouTube Default for the original behavior. |
| **Preferences** | TubeRush menus are in Brazilian Portuguese. Features include playback speed, ad blocking, SponsorBlock, DeArrow and update checks. |

## Installation

1. Download **TubeRush-armv7.apk** from [Releases](https://github.com/HeliumMarcos/TubeRush/releases/latest). Your TV must support 32-bit ARMv7 Android apps (`armeabi-v7a`).
2. Copy the APK to the TV and open it with a file manager. If you already have ADB connected to your TV, you can run the following command from the APK folder.
3. Open TubeRush. Start with **Automática** (Auto) and check the active track in the quality menu.

```sh
adb install -r TubeRush-armv7.apk
```

Use [SHA256SUMS.txt](https://github.com/HeliumMarcos/TubeRush/releases/latest/download/SHA256SUMS.txt) to verify the APK. Updating in place requires a compatible package ID and signing certificate.

## Video quality and live playback

The stable [v2.1.7 release](https://github.com/HeliumMarcos/TubeRush/releases/tag/v2.1.7) defaults to 40 Mbps for AV1 and 100 Mbps for other codecs. The [upgrade branch](https://github.com/HeliumMarcos/TubeRush/tree/upgrade/cobalt-27-lts-30) tests Cobalt 27.LTS.30 and separate average and peak limits. Use the stable release for everyday playback.

**Choose a player in this branch’s 2.2.0-alpha.1 build**

Press the green button on the remote to open TubeRush settings. Under Video Player Settings, select **Player de vídeo** and choose **Padrão do Cobalt** (default) or **Media3 (ExoPlayer)**. The TV remembers your choice. Switching reopens the video near your current position and may take a few seconds. Live streams return to the live edge, losing the DVR position. Stable 2.1.7 does not include this selector.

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
