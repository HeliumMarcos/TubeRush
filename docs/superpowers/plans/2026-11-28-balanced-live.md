# Balanced Live Implementation Plan

> **For agentic workers:** Use superpowers:executing-plans inline, with one final independent review.

**Goal:** reduzir perdas e cortes induzidos pelo controlador Equilibrado.
**Architecture:** política pura de decisão; integração mínima no controller existente.
**Tech Stack:** JavaScript UMD, node:test/VM e gerador Python existente.
**Spec:** docs/superpowers/specs/2026-11-28-balanced-live-design.md

## Global Constraints

Preservar dados/configuração, velocidade manual e DVR; não publicar/instalar como
efeito implícito. Sem dependências novas. Manter variante low e mídia originais.

## Review Focus

Latência inválida, buffer descontínuo, cooldown com valor antigo, eventos de pausa
causados pelo próprio seek, perdas induzidas por aceleração e navegação entre vídeos.

## Task 1 Policy

- [x] Escrever testes RED para1x, janela8–30s, uma aproximação, dados não confiáveis,
  reservas NORMAL/LOW/ULL, resume20s/cooldown30s e salto contido em buffered.
- [x] Implementar scripts/l1/src/live-policy.js e verificar GREEN.

## Task 2 Controller

- [x] Expandir scripts/tests/live_controller.test.cjs com relógio/eventos/métricas
  controláveis e reprovar aceleração/busca recorrente, flags indevidas e cooldown.
- [x] Integrar política no builder/bundle; limitar seeds/overrides ao modo low;
  atualizar métricas antes do cooldown; avaliar drops somente em velocidade base
  após estabilizar. Provar ausência de loops, respeito de pausa/DVR e troca de vídeo.
- [x] Regenerar u.js, incluir testes no CI e executar suíte/sintaxe/diff check.

## Task 3 Review and candidate

- [x] Revisão independente do diff completo e correções com regressões dirigidas.
- [x] Registrar hash/limitações e preparar candidata isolada para teste físico.
- [x] Atualizar diagnóstico/progresso; nenhuma publicação automática.
- [ ] Validar a correção na TV: rotaHTTP por ADBreverse não carregou runtime;
  APK original restaurado por hash. Próxima rota requer candidata HTTPS remota.

## Execution ledger

Ruling: reusar checkout existente em branch codex, preservando alterações locais;
nenhum worktree/cópia de repo adicional. Pedido explícito de implementação após
A/B autoriza esta direção; valores são escolhas técnicas, não preferências
atribuídas ao usuário. Não fazer commit/push para cumprir exemplos de skills.

Resultados:75 testes passaram; revisão identificou eventos atrasados de vídeo e
grace de seek manual, ambos corrigidos com regressões RED/GREEN. Rerevisão limpa.
TesteQA loopback falhou antes de confirmar execução do runtime; não contabilizar
como prova física. Restauro do APK original confirmado por SHA256. Servidor local
e reverse encerrados; perfil salvo não foi alterado. Intermediário descartável
verificado removido (80.709.698bytes); base e artefatos úteis preservados.
