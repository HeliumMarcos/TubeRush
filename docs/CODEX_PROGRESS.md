## Publicação estável concluída — 2026-11-28

Usuário autorizou commit/push, APK e promoção estável. PR#1 integrado àmain em
5527abd542e2189de138343215f280c2b203b0ae. CI da integração46196308331success.
ReleaseLatest pública e estável: https://github.com/HeliumMarcos/TubeRush/releases/tag/v2.1.7
AssetTubeRush-armv7.apk,80.781.332bytes,versionName2.1.7/code217.
SHA256:50499e9112f8fd763b60b2468ed9d2e609791c25262c0855755afe67d9eb3c90.
DigestGitHub igual ao arquivo local. Certificado igual aoAPK2.1.5; duas refs
CDN fixadas@v2.1.7 e runtimeCDN igual ao gerado. Tag apontaaec7d8ffc92fc3330a726ec0a3a007026175208c.

APK2.1.7 instalou naTV comSuccess antes da desconexão; tela do atualizador
mostrou versão atual2.1.7 e release anterior2.1.5 (Latest ainda não promovida
naquele instante). Isso confirma execução do runtime suficiente para abrir o
atualizador, não teste físico do refinamento completo. ADB ficouoffline e depois
indisponível. Validação final de pausa/drift continua pendente e está explícita
nas notas da release. Não alegar teste de estabilidade prolongada da versão final.

Para retomar: reconectarTV, confirmarAPK/hash e Equilibrado selecionado, testar
pausa>=8s/drift>30s e DVR sem regressão, acompanhar1x/quadros/buffer. Não reinstalar
candidata loopback. Artefatos locais úteis e rollback2.1.5 preservados; tentativa
de limpeza das cópiasQA substituídas foi bloqueada pela revisão automática, logo
não afirmar exclusão desses arquivos. Intermediário zipalign80.709.698bytes já
havia sido removido com verificação na etapa anterior.

## Refinamento para estável v2.1.7 — histórico

Usuário autorizou publicação estável e pediu recuperação de atraso acumulado.
v2.1.6 ficou candidata HTTPS sem release: naTV teve49/12600≈0,39% de perdas após
estabilizar,4K60,buffer15,72s/latência19,35s e apenas uma busca inicial. Não acelerou.
Pausa12s mostrou stats0,00 inválido, motivando ajuste antes de promover estável.

Nova política: atraso>30s sustentado30s pode recuperar com mesma reserva segura,
cooldown120s, sem aceleração. Dados0 usam progresso relativo de uma medida real
recente (clock monotônico menos avanço da mídia), validade120s. Sem medida válida
não força recuperação. Intenção de live atravessa pausa/PiP; DVR manual cancela
gerenciamento, inclusive na abertura ou logo após busca automática. Busca própria
é reconhecida por alvo esperado, não por janela que ignoraria entradas do usuário.
84 testes passaram; revisão independente com regressões DVR corrigidas e limpa.
Preparar tagv2.1.7/code217 e validarAPK antes de promover main/Latest autorizados.

## Histórico de preparação inicial

Usuário autorizou commit/push da candidata e publicação do APK. Preparar tagv2.1.6, versionName2.1.6/code216, release de teste sem alterar main ou Latest estável. Validação física pendente até confirmar carregamentoHTTPS.

# Equilibrado corrigido localmente — 2026-11-28

RepoHeliumMarcos/TubeRush, branchcodex/live-balanced-stability,
HEADc0011ab39520cb71128cbde72ecae6bd70568977. Alterações sem commit/push.

## Implementado

Política scripts/l1/src/live-policy.js; Equilibrado em velocidade base, sem
buscas periódicas. Aproximação única na abertura8–30s ou retorno explícito de
pausa longa/PiP, condicionada a latência real e intervalo buffered contíguo.
NORMAL: entrada18s/reserva12s/alvo16s. LOW8/5/8; ULL5/3/5. Cooldown30s/resume20s.
Valores são parâmetros iniciais, ainda sem aprovação física da nova candidata.

FlagsULL e seed de banda passam a ser exclusivos de low. Não apaga cache antigo
nem falsifica buffer/latência. Padrão/off não é alegado idêntico ao app oficial:
valores antigos de cache e modificações nativas existentes foram preservados.

Drop protection identifica itag real e usa blocked, aguarda30s de reprodução
e10s após seek/rebuffer, e não usa perdas coletadas em aceleração para rebaixar
qualidade. Métricas são atualizadas antes do cooldown; eventos de elementos de
vídeo antigos são ignorados. Estado de pausa/resume é zerado ao navegar.

## Verificação

75 testes unitários passaram, sintaxe e diffcheck aprovados. Cenários de
aceleração, seek prematuro/estimado, cooldown e navegação tiveram RED/GREEN.
Revisão independente encontrou dois problemas de eventos/grace corrigidos e
reverificados sem bloqueios. Simulação de20min sem novos saltos ou aceleração
no Equilibrado. Isso não equivale a20min físicos na TV.

## Teste físico e restauração

Baseline A/B está em docs/l1/diagnostico-live-2026-11-28.md. O runtime novo NÃO
teve execução confirmada na TV: candidato de mesmo pacote/certificado com URL
loopback não carregou u.js pelo adb reverse, embora servidor respondesse no PC.
Não atribuir melhoria física ao patch nem presumir causa exata desse bloqueio.

APK original reinstalado sem limpar dados/login. SHA256 instalado confirmado:
df1fdc9c865a3a6e647d1d23ed1331d097d5a0aacce4ae847f40c2f971162aa2.
Preferências preservadas; última escolha do usuário era Padrão/off. Servidor e
reverse de teste encerrados. Não houve publicação/CDNpurge nem build nativo.

Workspace de evidências:
<workspace>/work/recovery.
balanced-qa-manifest.json identifica o runtime de produção e a cópia de teste
(override de perfil/overlay só em memória, sem gravação de preferências).
Intermediário ZIPalign removido após verificar assinatura/manifesto:80.709.698bytes.

## Próximo passo

Preparar distribuiçãoHTTPS da candidata em ref curta e isolada para não modificar
main. Isso requer autorização de commit/push/publicação remota. Depois usar o
empacotador com verificação de hashCDN e instalar o teste reversível, confirmar
versão executada e medir4K60/latência/buffer e Pause/DVR. Não promover sem essa prova.
