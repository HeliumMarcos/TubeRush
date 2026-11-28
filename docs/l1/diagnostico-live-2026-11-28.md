# Diagnóstico da live 2160p no perfil Equilibrado

Em 28/11/2026, o usuário relatou travadas e cortes durante um jogo ao vivo.
Foi feita observação por ADB sem reiniciar a reprodução, trocar qualidade ou
alterar o perfil salvo. A causa completa das travadas ainda não foi demonstrada.

## Base verificada

- Checkout inicialmente limpo na main, HEAD c0011ab39520cb71128cbde72ecae6bd70568977.
- GitHub main no mesmo commit; release Latest v2.1.5-c7k-l1 com TubeRush-armv7.apk.
- Cinco últimos workflows consultados concluídos com success.
- TV: pacote io.gh.heliummarcos.tizentube.cobalt, versionName2.1.5/versionCode215,
  PID5274 durante a coleta. Não foi feita comparação binária do APK instalado.
- 52 testes existentes passaram e u.js tinha sintaxe válida antes das alterações.
- O APK em execução não expôs socket DevTools reconhecível; o forward para9222
  não forneceu uma página. Não foi possível ler diretamente estado JS/buffer.

## Evidência física

A coleta principal recebeu logs do PID do app durante316,1s, em30 janelas.
Foram registrados349 avisos Video frame dropped;16 janelas tiveram avisos e o
maior frames in the backlog foi356. São avisos nativos, não uma medição de349
quadros únicos nem uma porcentagem: faltou o denominador total de quadros.
O significado do backlog não deve ser confundido com ocupação do buffer de rede.

Os logs também registraram mudanças de playbackRate:

```text
17:35:19.032  1.00 -> 1.12
17:35:20.232  1.12 -> 1.07
17:35:21.433  1.07 -> 1.00
17:35:39.431  1.00 -> 1.07
17:35:40.632  1.07 -> 1.06
17:35:41.832  1.06 -> 1.00
```

Estes horários são os do prefixo interno do log Cobalt; não misturar com os
prefixos UTC de starboard ao correlacionar eventos. Há descartes próximos a
essas mudanças, mas não houve comparação controlada a1x para estabelecer causa.

Na janela auxiliar válida de61,5s, o leitor permaneceu ativo. As janelas de40s
e50s registraram, respectivamente,23 e20 avisos de descarte junto a ciclos
1→1,12→1,07/1,06→1. A coincidência em janelas de10s reforça a hipótese de
contribuição do catch-up, sem provar exclusividade ou ordem causal por quadro.

Media metrics continha registro anterior da sessão/UID do app com decoder
c2.mtk.vp9.decoder,3840x2160 e aproximadamente60fps, encerrado17:22:19.
Esse registro histórico não comprova o codec da reprodução no instante atual.
Uma captura confirmou o jogo na tela, sem as estatísticas para nerds visíveis.

Arquivos locais no workspace Codex
<workspace>/work/recovery:

- live_20261128_metrics.jsonl: coleta principal,316,1s.
- live_native_events_20261128.txt: extrato de eventos nativos de rate/drop.
- live_20261128_initial.png: captura do jogo, não prova de buffer/codec.
- monitor_live_20261128.py: coletor filtrado, sem URLs/tokens.
- live_20261128_rate_metrics.jsonl: janela auxiliar posterior; sobrepõe parte da
  principal, não somar contagens. A primeira tentativa desse coletor auxiliar
  falhou no parser de playbackRate e foi substituída; dados inválidos excluídos.

## Achados no controlador atual

1. Equilibrado usa alvos de buffer diferentes, mas compartilha as mesmas taxas
   de aceleração, podendo chegar a1,25x. Também permite seek periódico e salto
   dentro do buffer durante reprodução contínua, não apenas após Pause/PiP.
   São mecanismos plausíveis para cortes e pressão sobre4K60;1,25x é possibilidade
   do código, não taxa observada nesta coleta.
2. Quando não encontra latência real, estima ll a partir de bh e duração de
   segmento. Essa estimativa também alimenta decisões de aceleração/salto.
   Não tratar latência estimada como medida da distância à borda ao vivo.
3. A proteção de drops filtrava r.allowed e procurava r.selected, campos que não
   existem nas linhas retornadas por qualityController.getRows(). O catálogo usa
   blocked e itag. Assim, esse caminho não conseguia escolher o fallback.

O item3 foi reproduzido em teste e corrigido localmente. Os itens1/2 continuam
como investigação e não foram modificados neste patch.

## Correção local preparada

Em scripts/build_u_js.py, a proteção identifica o itag do vídeo efetivamente
tocado pelos stats e procura a próxima resolução inferior não bloqueada, sem
aumentar FPS. Em empate preserva preferencialmente codec e HDR. Não usa seleção
pendente como prova do decoder atual e conta ajuste somente quando select retorna
true. Mantém o limiar existente: duas janelas de6s com pelo menos15% de perdas e
120 quadros por janela; apenas um ajuste bem-sucedido por vídeo.

Cinco testes novos executam a string real do controlador em VM: fallback com
seleção pendente divergente, itag desconhecido, falha/retry, ordenação e FPS,
perdas abaixo do limiar e proteção de um único ajuste. Duas falhas de regressão
foram observadas antes do patch. Depois:57/57 testes passaram, sintaxe de u.js
e git diff --check aprovados. CI atualizado para incluir o novo arquivo de teste.
Revisão independente sem defeito confirmado; sugestões de cobertura incorporadas.

u.js foi regenerado como main. Nenhum APK foi gerado/instalado, e não houve
commit, push, publicação, purge de CDN ou aplicação dessa correção na sessão TV.
O patch ainda requer validação física; ele não comprova resolução das travadas.
Coletores foram encerrados e o forward temporário9222 foi removido ao concluir.
Evidências úteis e APK preexistente foram preservados; nenhum build intermediário
ou cache de teste foi criado para esta investigação.

## Próximo teste

Obter estatísticas para nerds e comparar a mesma live/qualidade por alguns
minutos no perfil Equilibrado e no Padrão do YouTube, com confirmação do usuário
antes de interromper sua experiência. Medir deltas de frames e total, buffer,
codec/itag, mudanças de rate e eventos de seek. Não baixar resolução para mascarar
o problema antes de isolar o efeito da aceleração. Se os cortes persistirem a1x,
investigar separadamente rede/buffer, decoder, áudio e origem da transmissão.

Antes de publicar, testar a proteção corrigida em candidato isolado e verificar
se a migração para faixa inferior preserva a live e não produz reloads repetidos.

## Segunda coleta no Equilibrado com estatísticas visíveis

O usuário pediu acompanhamento autônomo, sem precisar avisar quando travasse.
A primeira captura encontrou a tela inicial; esse período foi separado em
live_20261128_balanced_setup.jsonl. A live selecionada foi reaberta por ADB e
reiniciou-se a janela útil. O perfil foi informado pelo usuário como Equilibrado;
não houve inspeção direta do valor salvo nem aplicação de nova configuração.

A janela planejada de15min foi encerrada após650s (10min50s), quando o usuário
questionou a necessidade de continuar. Os nomes de arquivo ainda contêm15min,
mas **não representam15min de observação**. Coletores encerrados; nenhum patch
aplicado à TV e nenhuma alteração de qualidade/perfil durante a janela.

Resultados:

- VP9 itag315,3840x2160@60 e áudio AAC itag140 confirmados nas estatísticas.
-99 mudanças de playbackRate registradas, máximo observado1,25x. A fase inicial
  também teve buscas de posição nos logs nativos; no coletor específico iniciado
  após essa fase não houve novas buscas. Não contar rate0→1 como prova de seek.
-1690 avisos nativos de descarte. Avisos não equivalem a quadros únicos.
- Na captura final:1264 dropped of39849 (3,17%), buffer3,51s e latência8,59s.
  A captura anterior à fase estabilizada marcou500/5649; o trecho entre essa
  leitura e a final teve764/34200≈2,23% de perda. Antes disso o contador havia
  recuado506→500 após buscas, impedindo uma única subtração desde a abertura.
- A partir de520s, capturas periódicas foram suspensas para avaliar interferência.
  Nos130s finais sem capturas periódicas houve112 avisos de descarte. Portanto,
  screencap não explica todos os eventos; ele ainda pode influenciar medições.
- As leituras periódicas mostraram buffer disponível e o mesmo codec/resolução;
  não foi demonstrada troca para AV1 nem esgotamento de rede no instante das fotos.
  O jogo saiu do intervalo e voltou ao segundo tempo até a captura final.

Evidências no mesmo work/recovery do workspace:

```text
live_20261128_balanced_15min.jsonl
live_20261128_balanced_stats.jsonl
live_20261128_balanced_seek_events.jsonl
live_20261128_balanced_summary.json
live_20261128_balanced_stats_end.png
```

OCR foi conferido visualmente em capturas de referência e final; campos ausentes
não foram preenchidos por suposição. A coleta confirma perdas e atuação frequente
do catch-up, mas a comparação com perfiloff ainda é necessária para atribuir causa.
O perfiloff desliga o controlador, porém o código atual continua instalando flags
globais Proxima/ULL e seeds independentemente do perfil: não é baseline integral
do app oficial YouTube. Não iniciar outra janela longa sem explicar sua finalidade.

## Comparação com Padrão do YouTube

O usuário selecionou o perfil e deixou o jogo destacado. A transmissão foi aberta
por ADB, mantendo as estatísticas visíveis. Não houve patch ou instalação entre
os dois testes. Foram coletados300s de logs, com leitor ativo em todas as30 janelas,
sem capturas periódicas. Capturas de início e fim envolveram margens fora dessa
janela; não tratar o delta dos contadores como amostra perfeitamente sincronizada
com os300s de logs.

| Medida | Equilibrado | Padrão do YouTube |
| --- | --- | --- |
| Janela de logs | 650s | 300s |
| Formato nas capturas | VP9 itag315,2160p60, AAC140 | Mesmo formato |
| Mudanças de velocidade nos logs |99 |0 |
| Maior velocidade registrada |1,25x | Nenhuma mudança registrada |
| Perda após aproximação inicial |764/34200≈2,23% |82/20670≈0,40% entre capturas |
| Buffer na última captura |3,51s |22,88s |
| Latência na última captura |8,59s |26,81s |

Captura inicial padrão:5 dropped of630, buffer11,36s, latência26,92s.
Captura final padrão:87 dropped of21300, buffer22,88s, latência26,81s.
**Zero avisos Video frame dropped no log não significa zero perdas**: o contador
visual aumentou82. Usar os contadores visuais para a porcentagem, não os avisos.

A comparação sequencial, com conteúdo/condições de rede não idênticos, aponta a
atuação do catch-up e a menor margem de buffer como contribuintes importantes.
Não distingue isoladamente o efeito do playbackRate do efeito do buffer. Não
prova que todos os cortes tenham a mesma causa, nem que o decoder perdeu zero
frames a1x. Também não exige baixar resolução para observar a melhora:2160p60
foi mantido nas capturas.

Próxima correção deve priorizar estabilidade do Equilibrado: evitar buscas
periódicas durante reprodução normal e reduzir a atuação do catch-up em4K60,
com política de buffer coerente. A estratégia exata ainda precisa ser definida
e testada; nenhuma mudança desse comportamento foi implementada nesta etapa.
O patch local da proteção contra drops corrige um contrato quebrado, mas não
deve ser apresentado sozinho como solução dessa causa: reduzir qualidade durante
aceleração poderia mascarar perdas induzidas pelo próprio controlador.

Evidências em work/recovery do workspace Codex:

```text
live_20261128_standard_5min.jsonl
live_20261128_standard_start.png
live_20261128_standard_end.png
```

Coleta encerrada; TV permaneceu no perfil Padrão do YouTube escolhido pelo usuário.
