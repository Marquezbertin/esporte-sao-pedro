# Auditoria e Plano de Melhorias — Esporte São Pedro

Data da auditoria: 2026-12-17  
Repositório: `Marquezbertin/esporte-sao-pedro`  
Site: `https://esportesaopedro.com.br/`  
Status: documento vivo. Atualizar quando uma tarefa for concluída.

## 1. Objetivo

Registrar, de forma objetiva, o estado atual do portal, os pontos fortes, os riscos técnicos e o plano de correções priorizadas. Este documento também serve de fonte para o projeto no GitHub, onde cada tarefa abaixo será acompanhada com responsável e prazo.

## 2. Síntese executiva

O portal evoluiu de uma página estática para uma plataforma esportiva local automatizada. Hoje há:

- frontend estático em HTML, CSS e JavaScript puro;
- dados centralizados no Supabase, na tabela `portal_data`;
- autenticação administrativa via Supabase Auth;
- mídia no Cloudinary;
- PWA com cache e notificações;
- integração com Instagram/Meta por IA;
- publicação contínua de notícias a partir de posts do Instagram.

A integração Instagram → IA → Supabase é o maior ganho de maturidade do projeto. Ela reduz trabalho manual e mantém o portal sempre atualizado. O próximo passo não é criar mais funcionalidades, e sim governança: validação editorial, segurança, idempotência, observabilidade e manutenção.

## 3. Estado verificado

### 3.1 Publicação

- Deploy: GitHub Pages com domínio próprio.
- `CNAME:1` declara `esportesaopedro.com.br`.
- HTML público referencia `style.css?v=8` e `app.js?v=11`.
- Service worker: `esporte-sp-v4`.
- Commit de referência da correção das fotos: `8c17300`.

### 3.2 Dados

A tabela `portal_data` possui aproximadamente 24 chaves. As principais:

| Chave | Formato | Observação |
|---|---|---|
| `noticias` | array com 80 itens | 79 reescritas + 1 gerada pela automação |
| `galeria` | array com 18 itens | mídia global |
| `videos` | array com 17 itens | mídia global |
| `opinioes` | array com 1 item | colunas |
| `newsletter` | array com 15 e-mails | leitura pública expõe endereços |
| `push_subscriptions` | array com 7 itens | leitura pública expõe endpoints/keys |
| `enquetes` | array com 1 item | votação |
| `sobre`, `site_logo`, `radio_config`, `live` | objetos | configuração |

Campos de notícia: `id`, `data`, `tags`, `autor`, `corpo`, `fonte`, `video`, `cidade`, `imagem`, `status`, `titulo`, `galeria`, `rascunho`, `categoria`, `dataAgendada`.

### 3.3 Editorial

- 80 notícias publicadas.
- Período: `2026-04-02` a `2026-12-17`.
- 80/80 com imagem.
- 1 notícia com galeria interna.
- Categorias: `geral=73`, `futebol=5`, `corrida=2`.
- Tags mais comuns: `São Pedro` em 80, `Esporte` em 27, `Futsal` em 17, `Futebol` em 11.
- Textos genéricos anteriores foram removidos nas 79 matérias revisadas.
- A 80ª matéria, gerada pela automação, já mostra o fluxo funcionando, mas ainda com HTML cru no corpo.

### 3.4 Pipeline de importação e reescrita

Arquivos de trabalho em `F:\esporte-sao-pedro-trabalho\`:

| Arquivo | Função |
|---|---|
| `posts_parse.json` | 132 posts extraídos do HTML do Instagram |
| `hashes_originais.json` | hashes das mídias originais do ZIP |
| `image_mapping.json` | mapeamento exato das 79 imagens para posts/slides |
| `ocr_all.txt` | OCR das 79 imagens |
| `rewrite_news_v2.py` | geração e aplicação das 79 matérias |
| `rewrite_preview_v2.json` | prévia dos títulos e tags aplicados |
| `noticias_antes_rewriter_v2.json` | backup do estado anterior |

O mapeamento por hash resultou em distância 0 para as 79 imagens. Isso corrigiu o problema anterior de imagens associadas a posts errados.

### 3.5 Automação Instagram

Fluxo documentado em `MANUAL_AUTOMACAO_INSTAGRAM.md:7`:

1. GitHub Actions roda periodicamente.
2. A Instagram Graph API fornece posts novos.
3. A IA gera título, texto e metadados.
4. O resultado é salvo em `portal_data.noticias`.

Evidence observada: matéria `Capoeira gratuita em São Pedro: aulas do Legado Negro com o Mestre Cleo, terças e quintas`, datada de `2026-12-17`, criada fora do lote manual.

## 4. Pontos fortes

### Estratégicos

- Custo operacional extremamente baixo.
- Conteúdo local com identidade própria.
- Instagram como fonte contínua de pauta.
- Portal sempre atualizado sem depender de entrada manual.
- Valor crescente para atletas, torcedores, escolas e imprensa regional.

### Técnicos

- Supabase centraliza dados e autenticação.
- RLS protege a escrita administrativa.
- Cache local reduz dependência de rede.
- Service worker dá suporte offline e push.
- Deploy via GitHub Pages é simples e estável.
- Fotos das matérias foram corrigidas e publicadas.

### Editoriais

- Títulos específicos e informativos.
- Corpo das matérias reescrito em estilo jornalístico.
- Imagem e texto corretamente associados.
- Automação já começou a gerar conteúdo novo.

## 5. Riscos e débitos técnicos

### 5.1 Segurança

| Risco | Local | Impacto |
|---|---|---|
| Escrita pública altera documento inteiro de `newsletter`, `enquetes`, `views` | `supabase-rls-admin.sql:100` | Qualquer anônimo pode sobrescrever arrays |
| Push function sem verificação JWT | `supabase\functions\send-push\index.ts:2` | Invocação não autenticada |
| VAPID privado enviado no corpo da requisição | `app.js:686`, `app.js:733` | Vazamento de segredo |
| Gemini key em `localStorage` | `app.js:2540` | Chave acessível no navegador |
| `hyper-responder` busca URL arbitrária no servidor | `supabase\functions\hyper-responder\index.ts:7` | Potencial proxy/SSRF |
| Cloudinary com preset unsigned | `upload.js:6` | Abuso de cota se desprotegido |
| Admin fixo no SQL versionado | `supabase-rls-admin.sql:32` | Segredo/identificador no repositório |
| Sanitização por blacklist | `app.js:62` | HTML inesperado pode passar |
| Credencial local em arquivo de texto | fora do repositório | Risco operacional se exposto |

### 5.2 Qualidade da automação

- Corpo gerado pela IA ainda contém `<div><br></div>`.
- Não há idempotência explícita por ID do post do Instagram.
- Não há registro de versão do prompt/modelo por matéria.
- Categoria e tags ainda muito genéricas.
- Não há fila clara de rascunho/revisão antes da publicação.

### 5.3 Arquitetura e manutenção

- `app.js` com cerca de 7.508 linhas.
- `style.css` com cerca de 5.666 linhas.
- Funções globais, `onclick` embutido e HTML montado por concatenação.
- `innerHTML +=` em loops pode degradar performance.
- `app.min.js` e `style.min.css` são artefatos antigos e não usados por `index.html`.
- `app.js:1` ainda afirma “localStorage | Zero backend”.
- `README.md:85` e `AGENTS.md:16` têm contagens desatualizadas.
- `AGENTS.md:6` aponta para caminho local antigo.
- URLs canônicas misturam domínio próprio e GitHub Pages.

### 5.4 Referências quebradas

- `salvarPauta()` chama `renderPautas()` em `app.js:2219`; função/id não localizados.
- `selectCampTab()` chamado em `app.js:1526`; definição não localizada.
- `monitorTitulo` referenciado em `app.js:2379`; elemento não localizado.
- `supaLoading` verificado em `app.js:1369`; elemento não localizado.

### 5.5 SEO e acessibilidade

Pontos bons:

- `lang="pt-br"`.
- Open Graph e Twitter Cards.
- JSON-LD estático e dinâmico.
- RSS, sitemap e robots.

Pontos fracos:

- poucos `aria-*` e `role=`;
- modais sem `role="dialog"` e `aria-modal`;
- formulários dependentes de placeholder;
- sem `prefers-reduced-motion`;
- gráficos sem alternativa textual;
- imagens sem `srcset` e dimensões explícitas na maior parte dos cards.

## 6. Plano de ações priorizado

Legenda: P0 = urgentíssimo, P1 = importante, P2 = melhoria de médio prazo.

| ID | Prioridade | Tarefa | Área | Prazo |
|---|---|---|---|---|
| PROT-01 | P0 | Proteger `send-push` com JWT e mover VAPID privado somente para Secrets | Segurança | 2026-12-19 |
| SEC-01 | P0 | Remover admin fixo do SQL versionado e mover credenciais locais para variáveis de ambiente | Segurança | 2026-12-19 |
| IA-01 | P0 | Sanitizar HTML da automação e eliminar `<div><br></div>` antes de salvar | IA | 2026-12-19 |
| IA-02 | P0 | Adicionar idempotência por `ig_post_id` e log de importação | IA | 2026-12-20 |
| DAD-01 | P0 | Substituir escrita pública de JSON compartilhado por RPCs atômicas ou tabelas dedicadas | Dados | 2026-12-22 |
| BUG-01 | P0 | Corrigir referências quebradas no JS | Estabilidade | 2026-12-22 |
| DOC-01 | P1 | Atualizar README, AGENTS e manual; remover minificados obsoletos | Documentação | 2027-01-05 |
| URL-01 | P1 | Normalizar URL canônica entre domínio próprio e GitHub Pages | Infraestrutura | 2027-01-08 |
| EDT-01 | P1 | Criar dicionário de categorias/tags e regras editoriais para título e corpo | Editorial | 2027-01-10 |
| OPS-01 | P1 | Criar fila de rascunhos com revisão rápida e alertas de falha da automação | Operação | 2027-01-15 |
| A11Y-01 | P1 | Melhorar acessibilidade: labels, modais, foco, reduced motion | Acessibilidade | 2027-02-05 |
| PERF-01 | P2 | Adicionar `srcset`, dimensões de imagem e otimizar loops `innerHTML +=` | Performance | 2027-02-20 |
| ARQ-01 | P2 | Modularizar `app.js`/`style.css`, criar build simples, lint e testes | Arquitetura | 2027-02-28 |
| OBS-01 | P2 | Criar observabilidade da automação com logs, alertas e painel operacional | Operação | 2027-03-15 |

## 7. Critérios de aceite sugeridos

### PROT-01

- Função `send-push` sem `--no-verify-jwt`.
- Chave privada VAPID apenas em Supabase Secrets.
- Requisição do cliente sem VAPID privado no corpo.

### IA-01

- Corpo da notícia gerada contém apenas `<p>` e, no máximo, `<strong>/<em>` quando permitido.
- Nenhum `<div>`, `<br>` solto ou style inline.
- Teste com pelo menos 10 posts reais.

### IA-02

- Rodar a automação duas vezes não duplica notícias.
- Cada notícia gerada registra `igPostId`, `importadoEm`, `origem` e `versaoPrompt`.

### DAD-01

- Usuário anônimo não consegue sobrescrever arrays inteiros.
- Newsletter, votação e view são operações atômicas.
- Assinaturas push e relatos do torcedor são gravados com política própria.

### EDT-01

- Lista fechada de categorias e tags.
- Título com no máximo 80 caracteres, sem emoji e sem hashtag.
- Corpo sem autopromoção e sem chamadas genéricas.

### ARQ-01

- `app.js` dividido em módulos por domínio.
- `style.css` organizado por camada/componente.
- Lint e teste básico rodando no CI.

## 8. Projeto de acompanhamento

Projeto GitHub: https://github.com/users/Marquezbertin/projects/5 (nº 5, privado), com 14 tarefas importadas em 2026-12-17.

Todas as tarefas desta tabela foram importadas para o projeto com:

- título no formato `[P0][2026-12-19] PROT-01 — Proteger send-push`;
- corpo citando este repositório e o arquivo `docs/AUDITORIA_E_PLANO_DE_MELHORIAS.md`;
- campo `Prazo` preenchido;
- campo `Prioridade` preenchido;
- campo `Área` preenchido;
- campo `Repositório` preenchido com `Marquezbertin/esporte-sao-pedro`.
