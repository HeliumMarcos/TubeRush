<p align="center"><b>Português (Brasil)</b> · <a href="README.en.md">English</a></p>

![TubeRush · Android TV + Google TV · 4K HDR · AV1 · VP9 · DD+ 5.1](.github/assets/tuberush-tv.svg)

<p align="center"><strong>Escolha entre Cobalt e Media3, confira o áudio 5.1 e ajuste a latência das lives na TV.</strong></p>

<p align="center">
  <a href="https://github.com/HeliumMarcos/TubeRush/releases/latest"><img alt="Release" src="https://img.shields.io/github/v/release/HeliumMarcos/TubeRush?label=stable&amp;color=057ba5"></a>
  <a href="https://github.com/HeliumMarcos/TubeRush/releases"><img alt="Downloads" src="https://img.shields.io/github/downloads/HeliumMarcos/TubeRush/total?color=086c7a"></a>
  <a href="https://github.com/HeliumMarcos/TubeRush/actions/workflows/tuberush-ci.yml"><img alt="TubeRush CI" src="https://img.shields.io/github/actions/workflow/status/HeliumMarcos/TubeRush/tuberush-ci.yml?branch=main&amp;label=CI"></a>
  <a href="https://github.com/HeliumMarcos/TubeRush/releases/latest"><img alt="ARMv7" src="https://img.shields.io/badge/APK-ARMv7-304f88"></a>
  <a href="https://cobalt.dev"><img alt="Cobalt" src="https://img.shields.io/badge/Cobalt-27.LTS.30-584cb3"></a>
  <a href="#player"><img alt="AndroidX Media3" src="https://img.shields.io/badge/Media3-ExoPlayer-18794e"></a>
</p>

<p align="center"><a href="https://github.com/HeliumMarcos/TubeRush/releases/latest/download/TubeRush-armv7.apk"><b>Baixar APK</b></a> &nbsp; · &nbsp; <a href="#instalacao"><b>Instalação</b></a> &nbsp; · &nbsp; <a href="https://github.com/HeliumMarcos/TubeRush/releases"><b>Versões</b></a> &nbsp; · &nbsp; <a href="https://github.com/HeliumMarcos/TubeRush/actions/workflows/tuberush-ci.yml"><b>Testes</b></a></p>

## TubeRush para Android TV e Google TV

O TubeRush é um cliente independente do YouTube para usar com o controle remoto. O menu de qualidade mostra resolução, codec, HDR, taxa de quadros e bitrate. Assim você pode comparar duas opções de 2160p sem sair do vídeo.

| Para assistir | O que ajustar |
|---|---|
| **Filmes e vídeos em 4K** | Deixe em Automática ou escolha uma faixa de vídeo. Confira as opções AV1, VP9 e AVC/H.264, com HDR e até 60 fps quando disponíveis. |
| **Áudio na TV ou soundbar** | Escolha o idioma e a faixa de áudio. Dolby Digital Plus (E-AC-3) e Dolby Digital (AC-3) em 5.1 dependem do vídeo e de toda a cadeia de áudio. |
| **Transmissões ao vivo** | Comece pelo perfil Equilibrado. Experimente Baixa Latência para reduzir o atraso ou Padrão do YouTube para usar o comportamento original. |
| **Preferências** | Os menus do TubeRush estão em português do Brasil. Há controles de velocidade, bloqueio de anúncios, SponsorBlock, DeArrow e consulta de atualizações. |

<a id="instalacao"></a>
## Instalação

1. Em [Releases](https://github.com/HeliumMarcos/TubeRush/releases/latest), baixe **TubeRush-armv7.apk**. A TV precisa aceitar aplicativos Android de 32 bits para ARMv7 (`armeabi-v7a`).
2. Transfira o APK para a TV e abra-o pelo gerenciador de arquivos. Se preferir usar o ADB já conectado à TV, execute o comando abaixo na pasta do APK.
3. Abra o TubeRush. Comece em **Automática** e confira no menu de qualidade qual faixa está em reprodução.

```sh
adb install -r TubeRush-armv7.apk
```

O arquivo [SHA256SUMS.txt](https://github.com/HeliumMarcos/TubeRush/releases/latest/download/SHA256SUMS.txt) contém a soma de verificação do APK. Para atualizar preservando dados, o pacote e a assinatura precisam ser compatíveis.

## Qualidade e reprodução ao vivo

O [TubeRush v2.2.0](https://github.com/HeliumMarcos/TubeRush/releases/tag/v2.2.0) usa **Cobalt 27.LTS.30**. Esta versão corrige a seleção de faixas AV1 4K com picos de bitrate que antes podiam impedir a reprodução.

<a id="player"></a>
### Como trocar o player

1. Pressione o **botão verde** do controle para abrir as configurações do TubeRush.
2. Entre em **Configurações do Reprodutor de Vídeo → Player de vídeo**.
3. Escolha **Padrão do Cobalt** ou **Media3 (ExoPlayer)**. A TV salva a preferência.

A troca reabre o vídeo perto do ponto atual e mantém a pausa. Em lives, a troca volta ao vivo e perde a posição do DVR.

### Limites de bitrate e latência

Os limites de média e pico são independentes. Os valores iniciais são **55 e 100 Mbps para AV1** e **100 e 150 Mbps para VP9, HEVC, AVC e demais codecs**. Eles orientam a seleção de faixas. A capacidade real depende da TV, da rede e do conteúdo.

O perfil Equilibrado mantém 1× durante a reprodução normal. Se o atraso superar 30 segundos por pelo menos 30 segundos, o app pode adiantar a transmissão preservando parte do buffer. Ele respeita o uso do DVR e espera dois minutos entre correções.

<details>
<summary><b>Como diagnosticar problemas de imagem ou som</b></summary>

- **Vídeo não abre ou engasga** — escolha outra faixa na mesma resolução e compare AV1 e VP9. Anote o link, o minuto da falha, a resolução, o codec e os quadros perdidos.
- **Sem som em 5.1** — compare com uma faixa estéreo e verifique a saída de áudio da TV e o equipamento conectado por HDMI eARC. Uma faixa selecionada no menu não confirma a saída física.
- **Live atrasada** — anote o perfil e o atraso antes e depois de pausar. Uma pausa intencional em DVR pode manter a transmissão atrás do ponto ao vivo.

O dispositivo de referência é uma TCL C7K com Android 14 e soundbar LG S95TR. As opções variam por conteúdo, sessão, conexão e hardware.

</details>

[Guia de regressão AV1 4K e áudio 5.1](docs/l1/av1-uhd-regression.md)

## Desenvolvimento

O [script do cliente](u.js) reúne as personalizações. O código de integração está em [Cobalt](cobalt/) e [Starboard](starboard/). Consulte os [scripts](scripts/), as [notas técnicas](docs/l1/) e o [histórico de testes](https://github.com/HeliumMarcos/TubeRush/actions/workflows/tuberush-ci.yml). Ao propor uma alteração, inclua modelo da TV, versão do Android e do APK, passos para reproduzir e resultados.

## Créditos

Mantido por **HeliumMarcos (L1)**, com base em [TizenTubeCobalt](https://github.com/reisxd/TizenTubeCobalt), [TizenTube](https://github.com/reisxd/TizenTube), [Cobalt](https://cobalt.dev) e Chromium. Cada componente mantém sua licença original. Projeto independente, sem vínculo oficial com o YouTube ou o Google.
