# SATIC-front — Interface Web (IC / UFAL)

Front-end do **SATIC** (*Sistema de Alocação de Turmas do Instituto de Computação — UFAL*), desenvolvido em **HTML, CSS e JavaScript puro** seguindo o guia editorial definido em [`DESIGN_SYSTEM.md`](DESIGN_SYSTEM.md) e integrado via API REST ao **`SATIC-back`**.

As regras de negócio (parser de horários SIGAA, modelo de grade em aulas de 50 minutos e validador de restrições `RN-01` a `RN-04`) são **as mesmas do servidor**, importadas diretamente dos módulos `/shared/*.js` expostos pela API. As decisões técnicas estão documentadas em `SATIC-back/docs/modelo-aulas-e-motor-de-sugestoes.md` e os contratos REST em `SATIC-back/docs/api-contratos-frontend.md`.

---

## Estrutura do Repositório

```text
SATIC-front/
├── index.html                        # Aplicação principal (6 telas e drawers contextuais)
├── favicon.png                       # Ícone oficial do SATIC
├── DESIGN_SYSTEM.md                  # Guia de estilo editorial e tokens visuais
├── README.md                         # Documentação principal do front-end
├── css/
│   ├── tokens.css                    # Paleta institucional, badges CC/EC/IA e zebra-striping
│   ├── layout.css                    # Topbar, workspace flexível, drawers redimensionáveis e toasts
│   └── views.css                     # Grade semanal, tabelas ordenáveis, formulários e estilos @media print
├── js/
│   ├── icons.js                      # Ícones SVG inline sem dependências externas
│   ├── helpers.js                    # Utilitários puros (escape XSS, horários, filtros, gerador .ICS)
│   ├── data.js                       # Adaptador da API REST, validação isomórfica e rascunho em lote
│   ├── exporters.js                  # Exportadores puros (PDF Oficial, PDF Docente, CSV, XLSX SIAP)
│   └── app.js                        # Controlador central de estado, renderização e drag-and-drop
├── tools/
│   └── serve.cjs                     # Servidor HTTP estático local (porta 8040)
├── tests/
│   ├── data.test.cjs                 # 17 testes do adaptador de API contra regras reais do back-end
│   ├── app-helpers.test.cjs          # 5 testes de helpers puros, XSS e geração .ICS
│   └── exporters.test.cjs            # 5 testes dos exportadores PDF, CSV e XLSX (OOXML)
├── docs/
│   ├── roteiro-apresentacao-satic.md # Roteiro ao vivo (5 Atos) + consultas SQL de verificação no PG
│   └── satic-apresentacao.html       # Apresentação interativa autossuficiente (14 slides)
└── experiments/                      # Arquivo histórico de versões anteriores do front-end
    ├── experiment_1/
    ├── experiment_2/
    └── experiment_3/
```

> **Convenção de versionamento (`experiments/`):** a versão atual em desenvolvimento e produção reside sempre na raiz do repositório. O diretório `experiments/` guarda exclusivamente registros históricos de versões major anteriores, empacotados apenas quando há uma evolução estrutural deliberada de versão.

---

## Como Executar

### 1. Subir o Back-end (`SATIC-back`)
Com PostgreSQL local ou via PGlite embutido:
```powershell
cd ..\SATIC-back\ts
npm install
npm run local          # Alternativa rápida sem Docker (PostgreSQL PGlite + migrations + seed)
# Ou, usando PostgreSQL local / Docker:
# npm run migrate && npm run db:seed && npm start
```

### 2. Servir o Front-end (`SATIC-front`)
Na raiz do `SATIC-front`:
```powershell
node tools/serve.cjs
```
Acesse **`http://127.0.0.1:8040/`**. Para apontar para outra URL da API: `http://127.0.0.1:8040/?api=http://endereco:porta` (a preferência fica salva no `localStorage`).

Se a API ou o PostgreSQL estiverem indisponíveis, a interface exibe **"Servidor indisponível"** com opção **"Tentar de novo"**.

---

## Como Testar

Na raiz do `SATIC-front`:
```powershell
node --experimental-strip-types --test tests/data.test.cjs tests/app-helpers.test.cjs tests/exporters.test.cjs
```

Os testes executam `js/data.js`, `js/helpers.js` e `js/exporters.js` importando os módulos de regra **diretamente do repositório `SATIC-back`** (o padrão supõe `../SATIC-back/ts` ao lado do `SATIC-front`; para outro caminho, defina a variável de ambiente `SATIC_BACK_TS`). São **27 testes** (`17` em `data.test.cjs`, `5` em `app-helpers.test.cjs` e `5` em `exporters.test.cjs`):
- modelo de grade em aulas de `50 min` (`M1–M6`, `T1–T6`, `N1–N4`, `SEG–SAB`);
- adaptação das 88 turmas reais de `2026.2` sem conflitos e proteção de `EXTERNA_FIXA`;
- movimentação de blocos, bloqueios (`RN-01` a `RN-04`, capacidade, laboratório, turno, dia repetido) e cache por assinatura;
- rascunho local em lote, sugestão de salas (paridade `COLLATE "C"` com o servidor) e consolidação de conflitos com `DEFINITIVA`;
- validação de origem em `?api=`, tolerância a horários SIGAA inválidos e servidor estático `tools/serve.cjs`;
- escape XSS, geração `.ics` (RFC 5545) e exportadores puros (`PDF` oficial, `PDF` por professor, `CSV` de ocupação de salas e planilha `XLSX` SIAP em ZIP/OOXML).

---

## Funcionalidades Principais

- **Grade horária de 50 minutos (`SEG–SAB`):** card completo no início do bloco, faixas de continuação nos horários seguintes, zebra-striping, tags `LAB` e `EXTERNA`, clique no card para expandir/retrair e clique no nome da disciplina para abrir o painel lateral redimensionável (com reflow horizontal).
- **Cursos (`CC`, `EC`, `IA`) e 3 PPCs oficiais:** badges cromáticos (`CC` azul-índigo, `EC` verde-petróleo, `IA` roxo e conjuntos `[CC] [EC]`), filtros do `1º` ao `10º` período + `Eletiva`, e suporte a períodos curriculares distintos por curso nas turmas conjuntas (ex.: `2º CC / 1º EC`, `Eletiva CC / 3º EC`).
- **Rascunho transacional e Publicação Oficial:** alterações na grade acumulam em rascunho (`Confirmar tudo` via `POST /api/alocacoes/confirmar-lote` / `Descartar`), mantendo `RASCUNHO` editável até o congelamento oficial em `DEFINITIVA` pelo botão **Publicar grade**. Inclui botão **Zerar grade** (preservando `EXTERNA_FIXA`) e gaveta **Não alocadas** com filtros e ordenação.
- **Gestão completa conectada ao PostgreSQL:** CRUD de **Turmas** (multi-curso, período por curso, horário SIGAA, docentes e exclusão), **Professores** (cadastro, edição de regime/carga máxima e ciclo `disponivel` → `preferencial` → `indisponivel`) e **Espaços Físicos** (`Disponível` / `Manutenção`, capacidade, PCs, equipamentos e observação), além de ordenação clicável nas colunas de todas as tabelas.
- **Central de Conflitos e Motor de Sugestões:** diagnóstico em tempo real e alternativas validadas pelo servidor via **Resolver via motor** (troca direta de sala, novo horário respeitando turnos/preferências/janelas ou remanejamento em cadeia).
- **5 Exportadores nativos (sem dependências externas):**
  - **Grade oficial (PDF)** via `@media print` em A4 paisagem (`#satic-print-root`);
  - **Grade por professor (PDF)** com quadro resumo de carga docente e fichas individuais;
  - **Planilha SIAP (XLSX)** gerada em ZIP/OOXML puro com 3 abas (*Oferta SIAP*, *Ocupacao Salas*, *Carga Docente*);
  - **Ocupação de salas (CSV)** em UTF-8 BOM com delimitador `;` e proteção contra *formula injection*;
  - **Agenda (ICS)** pronta para importação no **Google Agenda** (`VTIMEZONE America/Maceio`).

---

## Materiais de Apoio e Segurança

- **Apresentação interativa:** [`docs/satic-apresentacao.html`](docs/satic-apresentacao.html) (14 slides em palco 16:9 responsivo).
- **Roteiro de demonstração e consultas SQL:** [`docs/roteiro-apresentacao-satic.md`](docs/roteiro-apresentacao-satic.md).
- **Escopo de acesso:** sistema projetado para uso local ou em intranet restrita do IC/UFAL; ao publicar na rede interna, configurar `CORS_ORIGIN`, `NODE_ENV=production` e restrição de acesso via proxy reverso no back-end.
