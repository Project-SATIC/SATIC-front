# SATIC — interface ligada à API

Front-end em HTML, CSS e JavaScript puro. Desde 19/11/2026 os dados vêm da **API do SATIC-back** (branch `ts-back-dev`), e as regras de alocação são **as mesmas do servidor**: o parser SIGAA, o modelo de grade e o validador são carregados da própria API (`/shared/*.js`).

As decisões estão em `SATIC-back/docs/modelo-aulas-e-motor-de-sugestoes.md`, e o contrato da API em `SATIC-back/docs/api-contratos-frontend.md`.

## Executar

Em um terminal, suba o back-end com o banco local (sem Docker):

```powershell
cd SATIC-back\ts
npm install
npm run local
```

Na primeira vez (banco vazio), `npm run local` já aplica as migrations, executa o seed e gera as alocações iniciais automaticamente via motor (o botão **"Gerar grade"** também consolida via motor de sugestões).

Em outro terminal, sirva o front:

```powershell
cd SATIC-front\tests\experiment_4
node tools/serve.cjs
```

Abra http://127.0.0.1:8040/. Para usar outra API: http://127.0.0.1:8040/?api=http://endereço:porta (fica lembrado no navegador).

Se a API ou o banco estiverem fora do ar, a tela mostra **"Servidor indisponível"** com **"Tentar de novo"**. Não existe modo de demonstração.

## Testar

```powershell
node --experimental-strip-types --test tests/data.test.cjs tests/app-helpers.test.cjs tests/exporters.test.cjs
```

Os testes carregam `js/data.js`, `js/helpers.js` e `js/exporters.js` como o navegador faria e usam os módulos de regra **direto do repositório SATIC-back** (o Node 22.18+ roda `.ts`). Por padrão o caminho é `../../../../SATIC-back/ts`, com os dois repositórios lado a lado; para outro lugar, use `SATIC_BACK_TS`. Os dados são a oferta real 2026.2 alocada pelo motor. São **27 testes** (`17` em `data.test.cjs`, `5` em `app-helpers.test.cjs` e `5` em `exporters.test.cjs`):
- grade em aulas de 50 min;
- adaptação das 88 turmas sem conflito;
- mover um bloco e bloqueios (dia repetido, turno, espaço, dia de origem inválido);
- RN-01 provocada, invalidação de cache em edição e consolidação de conflitos com `DEFINITIVA`;
- rascunho, sala mantida/sugerida (e paridade de ordenação com o back-end), espaços locais e proteção de `EXTERNA_FIXA`;
- validação de origem em `?api=` (local e intranet IC), tolerância a horário ilegível e servidor estático `serve.cjs`;
- carga docente, helpers de UI (escapes XSS, busca por SIAPE `IC-`, categoria `Turno`) e geração de `.ics` (RFC 5545);
- exportadores puros sem dependências externas (`PDF` oficial, `PDF` por professor, `CSV` de ocupação de salas e planilha `XLSX` SIAP em ZIP/OOXML puro).

## Como a grade funciona agora

- **Aulas de 50 min.** A grade tem uma linha por aula (M1–M6, T1–T6, N1–N4) e colunas de SEG a SAB. O card completo aparece na primeira aula de cada bloco, e as aulas seguintes mostram uma faixa de continuação. O turno "Noite" mostra as turmas de IA.
- **Horário em blocos.** "TER/QUI M3–M4", "SEX M3–M6" e "SEG T5–T6 · SEX T1–T2" são montados a partir do código SIGAA (`35M34`, `6M3456`, `2T56 6T12`).
- **Mover.**
  - Selecione o card do dia que quer mover, clique em "Mover na grade" (ou arraste) e clique no destino.
  - O bloco daquele dia vai inteiro, com o mesmo número de aulas.
  - Destinos inválidos mostram o motivo: "Já tem aula nesse dia", "Não cabe", "Choque docente", "Turno fora do curso", "Sem sala livre".
  - A sala atual é mantida se continuar livre. Se não, o sistema sugere a melhor sala livre, com o mesmo critério do motor.
- **Rascunho.**
  - Toda mudança vai para o rascunho, mostrado no aviso flutuante "N alterações não salvas" com **Confirmar tudo** e **Descartar**.
  - O servidor valida o estado final do lote, então trocas entre turmas funcionam.
  - As mudanças recusadas continuam no rascunho, marcadas como recusadas. Sair da página com alterações pendentes pede confirmação.
- **Editar.** O painel da turma aceita o horário na notação SIGAA e a sala.
- **Conflitos.**
  - A lista é calculada com o validador do servidor.
  - **Resolver via motor** pede sugestões de horário e sala ao servidor, já levando em conta o rascunho. Cada alternativa mostra o custo (trocas de sala e mudanças de horário).
  - "Aplicar alternativa" coloca a sugestão no rascunho.
- **Gerar grade** consolida: o servidor verifica os conflitos, o motor propõe um plano, e "Colocar no rascunho" aplica o plano para revisão.
- **Exportar:**
  - **Grade oficial (PDF)** pela impressão do navegador (`#satic-print-root` com layout institucional A4 paisagem, KPIs, matrizes por turno e quadro geral);
  - **Grade por professor (PDF)** com resumo geral de carga docente e fichas individuais por docente (incluindo indisponibilidades/preferências);
  - **Planilha SIAP (XLSX)** gerada em ZIP/OOXML puro no navegador com 3 abas (*Oferta SIAP*, *Ocupacao Salas* e *Carga Docente*);
  - **Ocupação de salas (CSV)** com delimitador `;`, UTF-8 BOM, taxa de ocupação semanal e sanitização contra formula injection;
  - **Agenda (ICS)** com eventos semanais (`VTIMEZONE` `America/Maceio`, `UNTIL` em UTC) até o fim das aulas (com datas padrão automáticas do semestre, ajustáveis em Configurações).
- **Cursos e Períodos Curriculares:** CC e EC (manhã e tarde, `1º` ao `10º` período + `Eletiva`) e IA (noite). Turmas conjuntas (`CC, EC`) suportam períodos distintos por curso conforme os 3 PPCs oficiais do IC/UFAL (ex.: `2º CC / 1º EC` ou `Eletiva CC / 3º EC`) e aparecem nos respectivos filtros de curso e período.

## Persistência no PostgreSQL via API REST

Todas as operações de gestão do SATIC são persistidas no PostgreSQL pelo `SATIC-back` (com registro automático em `auditoria_log`):
- status (`Disponível` / `Manutenção`), criação e edição de espaços físicos (capacidade, PCs, equipamentos, observação);
- cadastro e edição de docentes (nome, regime `DE`/`40h`/`20h`, carga máxima semanal) e matriz de disponibilidade (`disponivel`, `preferencial`, `indisponivel`);
- criação, edição (incluindo horário SIGAA, cursos ofertados, período por curso e vínculo de docentes) e exclusão de turmas;
- geração automática da grade (com prioridades `janelas`, `preferencias` e `compactacao` no motor), confirmação em lote do rascunho, desalocação/zeramento da grade e publicação oficial do semestre.
- Apenas preferências locais de exportação (como as datas de início e fim do semestre usadas no `.ics`) ficam salvas no `localStorage` do navegador.

## Módulos e funcionalidades pendentes

Além do exposto acima, o único ponto estrutural ainda pendente para publicação externa (consolidado também em `SATIC-back/docs/modelo-aulas-e-motor-de-sugestoes.md` seção 7) é:
- **Autenticação/controle de acesso**: o sistema é previsto para uso local ou em servidor restrito da intranet do IC/UFAL (não público na internet); ao publicar na rede do IC, configurar `CORS_ORIGIN`, `NODE_ENV=production` e restrição de rede/proxy conforme necessidade.

## Verificado no navegador (19/11/2026)

Com a API local (`npm run local`) e a base real 2026.2:
- Carga das 88 turmas, todas alocadas e sem conflitos. A grade em aulas de 50 min aparece com sábado e noite, e a co-docência como "Alan Silva +3".
- Mover o bloco de terça da ECOM017 para quarta M1. A sexta ficou bloqueada ("Já tem aula nesse dia"), a sala foi sugerida (Sala 03 IC), e "Confirmar tudo" gravou a mudança como `DEFINITIVA`.
- Choque de sala criado pelo formulário: o servidor recusou (409) e a mudança ficou no rascunho. "Resolver via motor" sugeriu 3 trocas de sala, e a primeira mais "Confirmar tudo" gravou a troca das duas turmas, com zero conflitos no servidor.
- As telas Turmas, Professores e Espaços com os dados reais, e o aviso "Servidor indisponível" com a API desligada.

## Limitações conhecidas

- O arrasto move o bloco de um dia por vez. A seleção em área de várias aulas, combinada com a equipe, ainda não foi feita.
- O Painel Geral e as telas de professores e espaços foram adaptadas, mas não refeitas para o novo modelo, e algumas contagens (ocupação por espaço) ainda usam o total de 96 aulas semanais por sala.
- A aba de testes do Edge citada na versão anterior e os artefatos em `artifacts/` são da versão com dados de demonstração.
