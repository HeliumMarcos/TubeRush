# TubeRush • Cobalt 27.LTS.30 • AV1 UHD

[English checklist](#english) · [Vídeo de regressão](https://youtu.be/ujgysGodH1I) · [Controle 4K60](https://youtu.be/LXb3EKWsInQ)

## O que falhou

Na TCL C7K com Android 14, a seleção de AV1 2160p HDR voltava a 1440p e terminava em `sabr.no_video_selected` nos dois players. A faixa 701 constava no menu. O suporte do navegador, a seleção no menu e a faixa entregue são três verificações distintas.

A auditoria de 13/11/2026 registrou 12 entradas 701 no teste 4, seis HTTPS e seis DASH segmentado, com o mesmo perfil AV1 HDR10 a 30 fps. Os sufixos identificam entradas de clientes ou transportes distintos. Na sessão da TCL, antes dos filtros, havia 41 faixas, apenas uma 701 e nenhuma URL de manifesto HLS ou DASH. Essa contagem pode mudar. Consulte a [seleção histórica de 42 formatos](../../scripts/l1/tests/fixtures/selected-42.json) como referência de metadados.

| Faixa na sessão da TCL | Média | Pico anunciado |
|---|---:|---:|
| AV1 701 • 3840×2160 HDR | 24.105.804 bps | 82.493.197 bps |
| AV1 700 • 2560×1440 HDR | 9.785.315 bps | 29.143.647 bps |
| VP9 337 • 3840×2160 HDR | 22.633.217 bps | 24.327.989 bps |

O controle AV1 4K60 anunciou pico de 26.160.357 bps e funcionava. Na requisição SABR do vídeo afetado, o cliente informava **36.700.160 bps** para AV1 UHD. Essa capacidade cobria a faixa 700 e o controle, mas ficava abaixo do pico da 701 no vídeo afetado. Alterar apenas o teto do menu e as consultas de capacidade não resolveu. Ao enviar o teto de 100.000.000 bps no campo de capacidade, a TV passou a receber 701 com áudio 328.

## O que preservar nas atualizações

1. Em [bitrate-policy.js](../../scripts/l1/src/bitrate-policy.js), trate média e pico separadamente. Nesta candidata, AV1 usa 55/100 Mbps e VP9, HEVC, AVC e demais usam 100/150. São padrões configuráveis. Não arredonde antes de comparar. Preserve o bitrate original da faixa. Se uma live só tem pico, não apresente esse valor como média.
2. Em [quality_formats.js](../../scripts/quality_formats.js), preserve o catálogo bruto e todas as faixas de áudio. A seleção automática volta a comparar os codecs elegíveis. Não force VP9 por haver DD+ e não associe a correção a um ID específico de vídeo.
3. Em [vp9_fallback.js](../../scripts/vp9_fallback.js), `noteAv1` associa o limite à transmissão de vídeo gravado elegível. `alignAv1Peak` atua somente no formato observado de AV1 UHD (codec 8, 3840×2160, valor anterior 36.700.160). A cadeia de campos protobuf observada é 1 → 38 → 1 → 12. O último campo é a capacidade máxima de vídeo em bits por segundo. Não confundir com a largura de banda estimada. O ajuste é limitado a 200 Mbps mesmo quando a preferência é ilimitada.
4. Preserve a requisição original. Ao mudar o campo, copie o conteúdo em outro buffer e envie uma nova Request. Uma vista Uint8Array sobre o mesmo ArrayBuffer fez a comparação de identidade ignorar a alteração no primeiro experimento. Formatos inesperados, outras origens, áudio, outras resoluções e campos desconhecidos devem passar intactos. Não registre URLs assinadas, cookies ou tokens.
5. Se uma seleção manual AV1 UHD HDR falhar no início com erro 5, a recuperação tenta VP9 equivalente uma vez no mesmo vídeo e segundo, preservando a lista. Verifique que a navegação, pausa e nova seleção cancelam ou impedem a tentativa. Não confunda recuperação VP9 com sucesso AV1.

## Verificação antes de distribuir

Na raiz do projeto, com Node, Python e Jinja2 disponíveis, execute os testes e confira que o script versionado corresponde ao gerador.

```sh
python scripts/build_u_js.py --variant main
git diff --exit-code -- u.js
node --check u.js
node --test scripts/l1/tests/*.test.cjs scripts/tests/*.test.cjs
python scripts/tests/native_integration_test.py
```

- Confira o menu em [quality_menu_dom.html](../../scripts/tests/quality_menu_dom.html). A suíte inclui testes com uma Request real e casos negativos para limite, live, origem, formato e navegação.
- Fixe o commit do script verificado nas duas referências do [patch Blink](../../scripts/cobalt-27.lts.30-blink.patch) e na verificação de [build_native.py](../../scripts/build_native.py). Compare o SHA-256 do script distribuído com o local. A árvore completa do Cobalt é separada. Não aplique o overlay em alterações pessoais.
- Compile QA e Gold para ARMv7. Verifique assinatura compatível, alinhamento, motor, script e as dez imagens de ícone e banner. Guarde a versão anterior para reversão.
- Na TV livre, teste o vídeo em Automática e em AV1 2160p. Registre formato efetivo 701, 3840×2160, HDR PQ, áudio 328 e saída E-AC-3 com seis canais por eARC. Confirme som audível separadamente. Teste os trechos de 4min e 13min55s, pausas, buscas e retomada. Registre perdas e interrupções, inclusive na abertura.
- Repita no player padrão e no Media3. Compare VP9 337, AV1 700 e o controle 4K60. Na mesma live, alterne três aberturas por player, pause aos 25 s e retome aos 35 s. Meça a mediana de atraso entre 10–24 s e 50–65 s. Preserve resultados fora da média.
- A validação inicial da correção integrada ocorreu na QA com script local no player padrão. Foram 5.253 quadros sem novas perdas no intervalo medido de 175,4 s, após a abertura. Um protótipo anterior teve perdas. Esse resultado não certifica o vídeo inteiro, o Media3 nem a Gold.

<a id="english"></a>
## English

The TV advertised a 36,700,160 bps ceiling for AV1 UHD. The affected 701 track averaged 24,105,804 bps but advertised a peak of 82,493,197 bps. The 1440p track and the 4K60 control both peaked below that ceiling. Preserving the source metadata and sending the configured 100 Mbps capability for eligible UHD VOD restored 701 playback on the reference TV.

Keep average and peak limits independent, use a distinct buffer for the outgoing Request, and preserve unrelated fields. Treat the observed SABR layout as version-specific. Recheck the actual format after every engine or player change. A menu entry, a successful capability query or a VP9 recovery alone cannot verify AV1 playback.

Run the commands above, compare the pinned and distributed script hashes, then check both players on the two linked videos and repeat three live trials per player. Verify 701, HDR PQ, DD+ 328 and six-channel eARC separately from audible sound. Record startup, dropped frames, stalls, seeking and resume. Test signed QA and Gold independently before promoting a release.

## Player selector regression checks

Build the UI from `scripts/player_mode.js` via `scripts/build_u_js.py`. Pin the generated script by commit in Blink and in the APK verifier. The early script restores `tubeRushPlayer` from `ytaf-configuration`. Android receives 0 (standard) or 1 (Media3) through `TubeRush.PlayerMode` from the top-level YouTube origin. The choice applies when Starboard creates the next player. Keep existing DRM and output constraints. An explicit preference overrides the QA startup flag.

Use the green key, open video player settings, then open the first item. Switch both ways while playing. Check the video ID, playlist, approximate position, pause state, and persistence after cold launch. A live switch intentionally returns to the live edge. Check for an active ExoPlayerBridge or video_decoder thread. ExoPlayer:Frame can outlive a switch and is insufficient evidence by itself. Confirm the hardware codec via media.resource_manager, display PQ via SurfaceFlinger and E-AC3 with six channels via audio_flinger. Confirm sound with a listener.
