# Changelog - FutTeam App

Todas as modificações relevantes deste projeto são documentadas neste arquivo.

## [3.1.0] - 2026-12-10

### Adicionado
- **Ranking e Detalhes de Contribuições de Jogadores (Financeiro):**
  - Novo endpoint `GET /finance/contributions?seasonId=` retornando o ranking de contribuições por jogador na temporada (jogos participados, jogos em que contribuiu, valor total, percentual e última contribuição).
  - Novo endpoint `GET /finance/contributions/:playerId?seasonId=` retornando o histórico completo do jogador na temporada (jogos com status de presença e contribuição, totais em jogos/avulsas e lista de contribuições avulsas).
  - Ambas as rotas protegidas por `authMiddleware`, `adminMiddleware` e `financeMiddleware` (somente admin com gestão financeira habilitada e sem cache).
- **Auditoria de Usuários (Criação e Edição):**
  - Armazenamento do usuário criador (`createdById`) e editor (`updatedById`) para partidas (`Match`), presenças (`Presence`), gols (`Goal`) e transações financeiras (`FinancialTransaction`).
  - Relacionamentos diretos com chave estrangeira para o model `User` (`createdBy` e `updatedBy` com `onDelete: SetNull`), permitindo joins automáticos e visualização associada diretamente no console/tabelas do Neon.
  - Adicionado campo `updatedAt` nos models `Goal` e `Presence`.
  - Atualização dos controllers (`matches`, `lineup`, `presences`, `goals`, `finance`) para persistir automaticamente `req.auth.userId` e retornar os dados do usuário associado.
  - Migration `20261102153500_add_user_audit_relations`.

### Corrigido
- **Ocultar Usuário Master/Manager em Membros do Time:** O endpoint `/teams/active/members` agora exclui usuários com flag `isManager: true` da listagem de membros do clube.
- **Seleção de Time e Contexto no Login:** As rotas de login (`/auth/login`, `/auth/google`) agora aceitam `teamSlug` opcional para direcionar e atualizar imediatamente o `lastTeamId` para o clube acessado pelo usuário (ou para o clube informado caso ele seja manager/membro).
- **Filtro de Acessos no Admin Dashboard:** O endpoint `/admin/stats` agora ignora acessos do usuário MASTER (`isManager: true`) tanto na contagem total quanto na listagem de últimos acessos de usuários.
- **Validação de Placar ao Adicionar Gols:** A API agora exige placar do time (`ourScore`) definido e maior que zero para permitir a adição de gols na partida (`SCORE_REQUIRED` e `NO_GOALS_TO_ASSOCIATE`).

## [3.0.0] - 2026-10-30

### Adicionado
- **Gestão Financeira do Time (API e Banco):**
  - Nova coluna `financeEnabled` (default `false`) em `Team`, configurável apenas pelo usuário MASTER em `PATCH /admin/teams/:id` e retornada em `GET /teams/active`.
  - Nova tabela `FinancialTransaction` e enum `TransactionType` (`INCOME` / `EXPENSE`), com valores em centavos, vínculo com temporada (`seasonId`), e vínculo opcional com jogo (`matchId`, `onDelete: SetNull`) e jogador (`playerId`, `onDelete: SetNull`).
  - Índice único parcial `(matchId, playerId)` garantindo um único pagamento por jogador por partida.
  - Middleware `financeMiddleware` validando autenticação, perfil admin do time e flag `financeEnabled` ativa (sem cache).
  - Rotas financeiras: `GET /finance/summary`, `GET /finance/transactions`, `POST /finance/transactions`, `PATCH /finance/transactions/:id`, `DELETE /finance/transactions/:id`, `GET /matches/:id/finance` e `PUT /matches/:id/finance/player-payments`.

## [2.8.0] - 2026-09-30

### Adicionado
- **Visibilidade de Times:** Implementado novo campo de visibilidade (PUBLIC, MEMBERS, ADMIN) na tabela Team, e adicionado controle de acesso (lastAccessedAt) em tempo real no UserTeam.
- **Acesso de Administradores:** Refinamento do middleware p�blico e rota de busca de times para permitir que System Admins (isManager: true) acessem e visualizem times restritos na tela de onboarding sem bloqueios de autoriza��o.



### Corrigido
- **Estatísticas do Jogador (Presenças, Gols, Assistências):** Corrigido o cálculo individual de estatísticas e histórico de partidas de um jogador (`getPlayerStats`, `getPlayerPresenceMatches`, etc.) para considerar apenas jogos que já tenham o placar registrado (jogos finalizados), alinhando o comportamento com o Dashboard.

## [1.2.0] - 2026-09-22

### Adicionado
- **Ranking e Lógica de Assistências:** 
  - Adicionado suporte completo à contagem de assistências, incluindo média de assistências por jogo no Dashboard e rotas para obter partidas com assistência do jogador.
- **Competição em Gols:** 
  - Adicionado envio de `competition` e `competitionPhase` no endpoint de gols por jogador.
- **Painel Admin:** Adicionadas rotas seguras para listagem (`getAllTeams`), edição (`updateTeamAdmin`) e soft delete (`softDeleteTeam`) global de times. O criador de um time agora recebe a permissão de dono `OWNER` imediatamente na resposta da criação.
- **Gols Contra:** Exibição estruturada de gols contra nos detalhamentos e histórico de partidas.

### Corrigido
- **Jogos sem Placar:** Correção de bug no Dashboard e nos rankings (Artilharia, Assistência, Frequência) que listavam jogos com placar nulo como finalizados. Agora apenas jogos com `ourScore` e `theirScore` preenchidos são contabilizados nas estatísticas.

## [1.1.0] - Anterior

### Modificado
- **Refatoração da Home Page (Dashboard):**
  - Quebra do endpoint monolítico `getDashboardStats` em 4 endpoints granulares e paralelos (`/summary`, `/last-matches`, `/top-scorers`, `/attendance`) na API autenticada e pública.
  - Correção de bug no cache manual antigo do controller (que nunca era invalidado). O cache da dashboard agora delega 100% para o `cacheMiddleware` automático na rota.

- **Otimização de Performance (Jogos e Clube):**
  - Redução drástica do payload do endpoint de listagem de jogos (`listMatches`): os objetos aninhados de presenças e gols agora retornam apenas os campos essenciais do jogador (`id`, `name`, `nickname`), economizando banda de rede e acelerando o carregamento da tela de Jogos e do modal de "Resumo do Mês".
  - Otimização do banco de dados na tela do Clube (`getTeamStats`): removida a inclusão (include) duplicada e desnecessária de todos os gols do time no carregamento das partidas base, diminuindo o uso de memória do Prisma e tempo de query.

- **Refatoração do Sistema de Cache:**
  - Transição de um modelo de cache dependente de TTL (5 min) para um modelo baseado primariamente em invalidação por eventos, com TTL de 1h (3600s) atuando apenas como rede de segurança de memória.
  - Criação de middlewares distintos (`logoCacheMiddleware`, `photoCacheMiddleware`) resolvendo o bug onde rotas não-autenticadas (escudos e fotos) nunca eram cacheadas devido à ausência do `teamId` no JWT.
  - Limpeza de dead-code na invalidação de cache (remoção de `delStartWith('dashboard:')` inoperante).
  - Remoção de todos os imports dinâmicos (`require`) de cache injetados nos controllers, que poderiam falhar silenciosamente. Utilização de imports estáticos.
  - Correção de vazamento de cache stale no controller de `replaceSeasonPlayers`, que não realizava invalidação após a modificação da lista de jogadores da temporada.
  - Invalidação específica de foto do jogador (`invalidatePlayerPhoto`) adicionada à rota de atualização de jogador, garantindo consistência com o TTL estendido.

