# Equilibrado com reprodução contínua estável

## Escopo autorizado e evidência

O usuário pediu analisar e melhorar o modo Equilibrado após os testes A/B.
VP9 2160p60: Equilibrado teve99 mudanças de velocidade/650s e cerca de2,23%
de perda após aproximação inicial; Padrão teve0 mudanças/300s e cerca de0,40%
entre capturas. Buffer final3,51s versus22,88s. Não atribuir toda perda ao codec.

## Abordagens consideradas

Manter o controlador e apenas aumentar limiares ainda permite aceleração e
buscas recorrentes. Tornar Equilibrado idêntico ao perfiloff perde a aproximação
inicial e o retorno de Pause/PiP. A direção escolhida pelo implementador dentro
do pedido de estabilidade é reprodução contínua em velocidade base, com apenas
uma aproximação conservadora na abertura ou após retorno explícito autorizado.
Os valores abaixo são decisões técnicas iniciais, sujeitos à validação física.

## Comportamento

- Nunca acelerar nem buscar periodicamente no Equilibrado durante reprodução
  normal, seja30 ou60fps. Respeitar velocidade customizada e DVR manual.
- Latência NORMAL: só aproximar com pelo menos18s de buffer, preservando12s e
  buscando alvo de16s de latência; salto deve ser maior que2,5s e contido no
  intervalo buffered que contém currentTime. Não usar seekTo(Infinity).
- LOW: entrada8s, reserva5s, alvo8s. ULTRA_LOW: entrada5s, reserva3s, alvo5s.
  Classe explícita prevalece; duração curta de segmento não prova classeULL.
- Na abertura, aproximação somente entre8 e30s após troca de vídeo, no máximo
  uma vez. Se a oportunidade expirar, manter1x sem salto tardio.
- Retorno explícito de pausa>=8s/PiP/visibilidade: aproximação única, opcional
  conforme configuração existente, com solicitação válida por20s e cooldown30s
  entre saltos. Falta de buffer não gera aceleração ou busca fora do buffer.
- Sem latência real positiva/confiável, não buscar com estimativa derivada de
  buffer. Dados inconsistentes também bloqueiam a aproximação.
- Não forçar flagsULL nem largura de banda fictícia em Equilibrado/off. Preservar
  armazenamento existente e comportamento específico do modo Baixa Latência.
- Proteção contra drops só avalia reprodução em velocidade base e fora da fase
  de inicialização/rebuffer/seek; identificar itag real e obedecer bloqueios.
- Atualizar métricas antes do cooldown: buffer antigo não pode prender a
  recuperação indefinidamente. Estado de vídeo/solicitação não vaza para outro.

## Refinamento solicitado antes da publicação estável

O usuário pediu não deixar atraso acumulado crescer indefinidamente e autorizou
publicação estável. Além da abertura/resume, permitir recuperação somente quando
latência>30s persistir30s, com intervalo mínimo120s entre buscas e a mesma reserva
segura de buffer. Não é limite rígido garantido quando rede/telemetria impedem
recuperação; não provocar underrun para impor um número de atraso.

Pausa real na TV mostrou latência0,00s inválida. Usar última medida real consistente
mais tempo monotônico decorrido menos avanço da mídia, com validade máxima120s,
mesmo vídeo e rejeição de valores não finitos/negativos/discontinuidades>300s.
Isso é medição relativa identificada, não aproximação a partir de bh. Sem âncora
válida manter reprodução e aguardar dado confiável. Preservar intenção de live
através de pausa/PiP; seek manual para trás>2s desliga recuperação gerenciada.

v2.1.6 permaneceu tag de candidata não lançada. Publicação final previstav2.1.7
após testar o refinamento; não retaggear a versão já distribuída pelaCDN.

## Arquitetura e validação

Política pura pequena em scripts/l1/src/live-policy.js. Controller existente
permanece em build_u_js.py, com ligação explícita à política no bundle. Sem nova
UI, dependência, alteração de mídia, conta, assinatura ou configuração salva.
RED/GREEN na política e VM do controller, regressões dos52 testes, geração e
CI. Revisão independente final. TV exige candidata isolada e prova física;
resultado do código local não será apresentado como APK instalado/publicado.

## Limitações de entrega

Não publicar main/jsDelivr nem instalar APK implicitamente. Preservar baseline
instalado e login. Branch local codex/live-balanced-stability, sem commits nesta
etapa. Consulta atual do APK QA não dispõe de DevTools; o meio de validação da
candidata será preparado separadamente sem confundir build/repack com motor.
