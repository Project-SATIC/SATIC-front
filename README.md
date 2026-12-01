# SATIC-front — HTML + CSS + JavaScript Puro

Front-end do **SATIC** (*Sistema de Alocação de Turmas do Instituto de Computação — UFAL*) desenvolvido em **HTML, CSS e JavaScript puro**, conectado via API REST ao **`SATIC-back`** com **regras isomórficas (`/shared/*.js`)**, modelo de **aulas de 50 minutos (`SEG–SAB`)**, suporte aos **3 PPCs oficiais (`CC`, `EC`, `IA`)**, **rascunho transacional em lote**, **central de conflitos com motor de sugestões** e **5 exportadores nativos** (`PDF`, `XLSX`, `CSV` e `ICS`).

---

## Estrutura do Projeto

* **`index.html` e `favicon.png`**: Aplicação principal em SPA (6 telas e painéis laterais contextuais redimensionáveis) seguindo o guia editorial definido em [`DESIGN_SYSTEM.md`](DESIGN_SYSTEM.md).
* **`docs/`**
  * [`roteiro-apresentacao-satic.md`](docs/roteiro-apresentacao-satic.md): Roteiro passo a passo de demonstração ao vivo (5 Atos) com consultas SQL de verificação de persistência e auditoria no PostgreSQL.
  * [`satic-apresentacao.html`](docs/satic-apresentacao.html): Apresentação interativa autossuficiente (14 slides em palco 16:9 responsivo).
* **`css/`**: Tokens visuais e badges cromáticos (`tokens.css`), layout principal com reflow de painéis laterais (`layout.css`), estilos da grade semanal, tabelas ordenáveis e layout institucional `@media print` (`views.css`).
* **`js/`**
  * `icons.js`: Biblioteca de ícones SVG inline sem dependências externas.
  * `helpers.js`: Funções puras de formatação de horários SIGAA, escape XSS, busca e geração de agenda `.ics` (RFC 5545).
  * `data.js`: Adaptador REST para a API do `SATIC-back`, sincronização das regras `/shared/*.js` e controle de rascunho em lote.
  * `exporters.js`: Exportadores puros no navegador (PDF Oficial, PDF por Professor, CSV de Ocupação de Salas e Planilha SIAP `.xlsx` em ZIP/OOXML).
  * `app.js`: Controlador central de estado, renderização das telas, filtros multi-curso/período, ordenação de tabelas e drag-and-drop.
* **`tools/`**: Servidor HTTP estático local (`serve.cjs`, porta padrão `8040`) com proteção contra path traversal e URLs malformadas.
* **`tests/`**: Suíte de testes automatizados da versão atual (`data.test.cjs`, `app-helpers.test.cjs` e `exporters.test.cjs`).
* **`experiments/`**: Arquivo histórico de versões anteriores (`experiment_1`, `experiment_2`, `experiment_3`), atualizado apenas em evoluções major/notórias deliberadas de versão.

---

## Como Executar

### Pré-requisitos
* **Node.js 22.14+** (execução do servidor estático e dos testes com módulos TypeScript do back-end).
* **Navegador moderno** (Chrome, Edge ou Firefox).
* **`SATIC-back`** em execução local (`http://localhost:3001`) ou na intranet.

### Opção 1: Execução Completa Local (Back-end PGlite + Front-end)
```powershell
# Terminal 1 — API + banco PGlite local (no repositório SATIC-back/ts)
cd ..\SATIC-back\ts
npm install
npm run local          # Sobe PGlite + migrations 001..007 + seed 2026.2 + grade inicial

# Terminal 2 — Interface Web (na raiz do SATIC-front)
cd ..\..\SATIC-front
node tools/serve.cjs   # Inicia o front-end em http://127.0.0.1:8040/
```

### Opção 2: Front-end Conectado a PostgreSQL / API Existente
Com o back-end rodando via Docker Compose ou PostgreSQL 16 local (`npm run migrate && npm run db:seed && npm start` no `SATIC-back/ts`), sirva a raiz do `SATIC-front`:
```powershell
node tools/serve.cjs
```
* Acesse **`http://127.0.0.1:8040/`**. Para apontar para outra URL/porta da API, use `?api=http://endereco:porta` (a configuração fica salva no `localStorage`).
* Caso a API ou o PostgreSQL estejam fora do ar, a interface exibe **"Servidor indisponível"** com botão **"Tentar de novo"** (não há dados fictícios de fallback).

---

## Verificação e Testes

```powershell
# Na raiz do SATIC-front
node --check js/icons.js; node --check js/helpers.js; node --check js/data.js; node --check js/exporters.js; node --check js/app.js; node --check tools/serve.cjs
node --experimental-strip-types --test tests/data.test.cjs tests/app-helpers.test.cjs tests/exporters.test.cjs
```
* A suíte executa **27 testes** (`17` em `data.test.cjs`, `5` em `app-helpers.test.cjs` e `5` em `exporters.test.cjs`) validando o código do front-end contra os módulos reais do servidor em `../SATIC-back/ts` (personalizável via variável de ambiente `SATIC_BACK_TS`).

---

## Resumo das Telas e Exportadores

| Módulo | Integração / Saída | Descrição |
|---|---|---|
| **Painel Geral** | `GET /api/alocacoes`, `/turmas`, `/salas` | Indicadores de cobertura da oferta, status de publicação do semestre e progresso por curso/período |
| **Grade Horária** | `POST /api/alocacoes/gerar`, `/confirmar-lote`, `/publicar` | Matriz `SEG–SAB` em aulas de 50 min (`M1–M6`, `T1–T6`, `N1–N4`), drag-and-drop de blocos, badges `CC`/`EC`/`IA`/`LAB`/`EXTERNA`, gaveta *Não alocadas*, botão *Zerar grade* e painel de edição |
| **Central de Conflitos** | `GET /api/alocacoes/conflitos`, `POST /api/alocacoes/sugestoes` | Diagnóstico isomórfico em tempo real (`RN-01` a `RN-04`, capacidade, laboratório, manutenção e turno) e aplicação de alternativas do motor |
| **Turmas & Disciplinas** | `GET/POST/PUT/DELETE /api/turmas`, `/disciplinas`, `PATCH /api/turmas/:id/motor` | Cadastro e edição multi-curso (`CC`/`EC`/`IA`) com períodos curriculares independentes por PPC, horário SIGAA, co-docência e ordenação por coluna |
| **Docentes** | `GET/POST/PUT /api/professores`, `PUT /api/professores/:siape/disponibilidade` | Gestão de regime (`DE`/`40h`/`20h`), carga máxima semanal e matriz interativa `Disponível` / `Preferencial` / `Indisponível` (`RN-02`) |
| **Espaços Físicos** | `GET/POST/PUT /api/salas`, `PATCH /api/salas/:id/status` | Catálogo do pool do IC (`Disponível` / `Manutenção`), capacidade, PCs, equipamentos e observações |
| **Exportação de Documentos** | `@media print`, OOXML/ZIP, CSV, iCalendar | **Grade Oficial (PDF)**, **Grade por Professor (PDF)**, **Planilha SIAP (XLSX — 3 abas)**, **Ocupação de Salas (CSV)** e **Agenda (ICS — Google Agenda)** |

---

## Regras de Integração, Versionamento e Segurança

* **Regras isomórficas do servidor:** o front-end carrega [`/shared/*.js`](https://github.com/Project-SATIC/SATIC-back/blob/dev/docs/api-contratos-frontend.md) em tempo de execução e utiliza [`SATIC-back/docs/modelo-aulas-e-motor-de-sugestoes.md`](https://github.com/Project-SATIC/SATIC-back/blob/dev/docs/modelo-aulas-e-motor-de-sugestoes.md) como referência única para formato de horários e restrições.
* **Ciclo Rascunho e Publicação (`RASCUNHO` → `DEFINITIVA`):** mudanças na grade ficam isoladas em rascunho local até **Confirmar tudo**; gerações pelo motor preservam `EXTERNA_FIXA` e o status `RASCUNHO` até o congelamento oficial pelo botão **Publicar grade**.
* **Política de versionamento (`experiments/`):** a versão corrente do sistema permanece sempre na raiz do repositório; novos diretórios `experiments/experiment_X` são criados apenas em mudanças major intencionais de versão.
* **Proteção contra injeções (XSS / Formula Injection):** saída HTML escapada via `escapar(...)`, proteção XML em OOXML, sanitização `^[=+@-]` em células `.csv` e `.xlsx`, e bloqueio de origens não confiáveis no parâmetro `?api=`.
* **Escopo de acesso:** interface prevista para execução local ou em intranet restrita do IC/UFAL, dependendo da configuração de `CORS_ORIGIN` e `NODE_ENV=production` no `SATIC-back`.
