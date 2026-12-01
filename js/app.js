/**
 * SATIC — Sistema de Alocação de Turmas (IC / UFAL)
 * Arquivo: js/app.js
 * Objetivo: Controlador central de estado, renderização das 6 telas, drag-and-drop e drawers contextuais
 */

(function () {
    const { SLOTS_INSTITUCIONAIS, DIAS_SEMANA, criarDadosIniciais, inspecionarTurma, obterConflitosConsolidados, verificarViabilidadeSlot,
        ocupa, blocoDoDia, moverTurma, contarRascunho } = window.SATIC_DATA;
    const HELPERS = window.SATIC_HELPERS;
    const EXPORTERS = window.SATIC_EXPORTERS;
    const ICONS = window.SATIC_ICONS;

    const appState = {
        dados: criarDadosIniciais(),
        telaAtiva: "tela-matriz",

        matriz: {
            busca: "",
            turno: "todos",
            curso: "todos",
            periodo: "todos",
            espaco: "todos",
            professor: "todos",
            buscaNaoAlocadas: "",
            filtroNaoAlocadas: "todos",
            ordemNaoAlocadasCol: "codigo",
            ordemNaoAlocadasDir: "asc",
            filtrosAbertos: false,
            painelPendentesRecolhido: false,
            sabadoRecolhido: true,
            expandirTodas: false,
            turmasExpandidas: {},
            turmaSelecionadaId: null,
            modoEdicaoDrawer: false,
            turmaEmMovimentoId: null
        },

        conflitos: {
            filtro: "todos",
            conflitoSelecionadoId: null
        },

        espacos: {
            busca: "",
            tipo: "todos",
            status: "todos",
            ordemColuna: "espaco",
            ordemDirecao: "asc",
            espacoSelecionadoId: null,
            modoEdicao: false,
            criandoNovo: false
        },

        turmas: {
            busca: "",
            curso: "todos",
            periodo: "todos",
            status: "todos",
            ambiente: "todos",
            ordemColuna: "codigo",
            ordemDirecao: "asc",
            filtrosAbertos: false,
            turmaSelecionadaId: null,
            modoEdicao: false,
            criandoNovo: false
        },

        professores: {
            busca: "",
            status: "todos",
            ordemColuna: "nome",
            ordemDirecao: "asc",
            professorSelecionadoId: null,
            slotSelecionado: null,
            modoEdicao: false,
            criandoNovo: false
        }
    };

    let toastTimer = null;
    let assinaturaPublicada = null;
    let geracaoSeq = 0;
    let confirmandoRascunho = false;
    let consultandoMotor = false;
    let ultimoDragEndTs = 0;

    const PERIODO_PPC_PADRAO = {
        COMP359: { CC: "1º", EC: "1º", IA: "1º" },
        COMP360: { CC: "1º", EC: "2º", IA: "2º" },
        COMP361: { CC: "1º", EC: "6º", IA: "5º" },
        COMP362: { CC: "1º", EC: "1º", IA: "1º" },
        COMP363: { CC: "1º", EC: "1º", IA: "2º" },
        ECOM001: { CC: "1º", EC: "1º", IA: "1º" },
        ECOM002: { CC: "1º", EC: "1º", IA: "2º" },
        ECOM003: { CC: "1º", EC: "1º", IA: "1º" },
        ECOM004: { CC: "1º", EC: "1º", IA: "1º" },
        IART001: { IA: "1º", CC: "1º", EC: "1º" },
        IART002: { IA: "1º", CC: "1º", EC: "1º" },
        COMP364: { CC: "2º", EC: "2º", IA: "2º" },
        COMP365: { CC: "2º", EC: "7º", IA: "3º" },
        COMP366: { CC: "2º", EC: "4º", IA: "Eletiva" },
        COMP367: { CC: "2º", EC: "1º", IA: "3º" },
        ECOM005: { CC: "2º", EC: "1º", IA: "3º" },
        ECOM007: { CC: "1º", EC: "2º", IA: "2º" },
        ECOM008: { CC: "2º", EC: "2º", IA: "2º" },
        ECOM009: { CC: "2º", EC: "2º", IA: "3º" },
        ECOM010: { EC: "2º", CC: "Eletiva", IA: "Eletiva" },
        ECOM011: { CC: "3º", EC: "2º", IA: "3º" },
        COMP368: { CC: "3º", EC: "5º", IA: "Eletiva" },
        COMP369: { CC: "3º", EC: "5º", IA: "Eletiva" },
        COMP370: { CC: "3º", EC: "4º", IA: "2º" },
        COMP371: { CC: "3º", EC: "2º", IA: "3º" },
        ECOM014: { EC: "3º", CC: "Eletiva", IA: "Eletiva" },
        ECOM015: { EC: "3º", CC: "Eletiva", IA: "Eletiva" },
        ECOM016: { EC: "3º", CC: "Eletiva", IA: "Eletiva" },
        ECOM017: { CC: "Eletiva", EC: "3º", IA: "4º" },
        COMP404: { CC: "Eletiva", EC: "3º", IA: "4º" },
        ECOM057: { EC: "3º", CC: "Eletiva", IA: "Eletiva" },
        COMP372: { CC: "4º", EC: "4º", IA: "2º" },
        COMP373: { CC: "4º", EC: "4º", IA: "4º" },
        COMP374: { CC: "4º", EC: "5º", IA: "Eletiva" },
        COMP376: { CC: "4º", EC: "4º", IA: "5º" },
        ECOM018: { CC: "4º", EC: "4º", IA: "4º" },
        ECOM019: { CC: "4º", EC: "4º", IA: "5º" },
        ECOM020: { CC: "3º", EC: "4º", IA: "2º" },
        ECOM022: { EC: "4º", CC: "Eletiva", IA: "Eletiva" },
        ECOM023: { EC: "4º", CC: "Eletiva", IA: "Eletiva" },
        ECOM025: { CC: "2º", EC: "4º", IA: "Eletiva" },
        COMP378: { CC: "5º", EC: "6º", IA: "Eletiva" },
        COMP379: { CC: "5º", EC: "6º", IA: "Eletiva" },
        COMP380: { CC: "5º", EC: "7º", IA: "1º" },
        COMP381: { CC: "5º", EC: "8º", IA: "6º" },
        ECOM027: { CC: "4º", EC: "5º", IA: "Eletiva" },
        ECOM028: { EC: "5º", CC: "Eletiva", IA: "Eletiva" },
        ECOM029: { CC: "3º", EC: "5º", IA: "Eletiva" },
        ECOM030: { EC: "5º", CC: "Eletiva", IA: "Eletiva" },
        ECOM033: { CC: "3º", EC: "5º", IA: "Eletiva" },
        COMP382: { CC: "6º", EC: "6º", IA: "6º" },
        ECOM031: { EC: "6º", CC: "5º", IA: "Eletiva" },
        ECOM032: { EC: "6º", CC: "5º", IA: "Eletiva" },
        ECOM034: { EC: "6º", CC: "Eletiva", IA: "Eletiva" },
        ECOM035: { EC: "6º", CC: "Eletiva", IA: "Eletiva" },
        ECOM036: { CC: "Eletiva", EC: "6º", IA: "Eletiva" },
        ECOM048: { EC: "6º", CC: "1º", IA: "5º" },
        COMP386: { CC: "7º", EC: "2º", IA: "9º" },
        COMP387: { CC: "7º", EC: "8º", IA: "Eletiva" },
        ECOM041: { CC: "2º", EC: "7º", IA: "3º" },
        ECOM043: { EC: "7º", CC: "5º", IA: "1º" },
        ECOM063: { EC: "7º", CC: "Eletiva", IA: "Eletiva" },
        ECOM039: { CC: "5º", EC: "8º", IA: "6º" },
        ECOM042: { CC: "Eletiva", EC: "8º", IA: "Eletiva" },
        ECOM044: { CC: "Eletiva", EC: "8º", IA: "Eletiva" },
        ECIV018: { EC: "8º", CC: "Eletiva", IA: "Eletiva" },
        ECOM119: { EC: "8º", CC: "Eletiva", IA: "Eletiva" },
        COMP390: { CC: "Eletiva", EC: "Eletiva", IA: "4º" },
        COMP392: { CC: "Eletiva", EC: "8º", IA: "Eletiva" },
        COMP393: { CC: "Eletiva", EC: "Eletiva", IA: "6º" },
        COMP401: { CC: "Eletiva", EC: "Eletiva", IA: "3º" },
    };

    function cursosDe(t) {
        return String(t.curso || "").split(",").map((c) => c.trim().toUpperCase()).filter(Boolean);
    }

    function periodosPorCursoDe(cursoStr, periodoStr, codigoDisciplina = "") {
        const cursos = String(cursoStr || "").split(",").map((c) => c.trim().toUpperCase()).filter(Boolean);
        const cod = String(codigoDisciplina || "").trim().toUpperCase();
        const ppc = PERIODO_PPC_PADRAO[cod] || {};
        const texto = String(periodoStr || "").trim();
        const mapa = {};
        if (texto.includes("/") || /\b(CC|EC|IA)\b/i.test(texto)) {
            for (const parte of texto.split("/").map((p) => p.trim()).filter(Boolean)) {
                const m = parte.match(/^(.+?)\s+(CC|EC|IA)$/i);
                if (m) {
                    mapa[m[2].toUpperCase()] = m[1].trim();
                }
            }
        }
        const valorUnico = Object.keys(mapa).length === 0 && texto && texto !== "—" ? texto : null;
        for (const c of ["CC", "EC", "IA"]) {
            if (!mapa[c]) {
                if (cursos.includes(c) && valorUnico) {
                    mapa[c] = ppc[c] && cursos.length > 1 ? ppc[c] : valorUnico;
                } else {
                    mapa[c] = ppc[c] || valorUnico || "Eletiva";
                }
            }
        }
        return mapa;
    }

    function formatarPeriodoPorCurso(cursoStr, periodoStr, codigoDisciplina = "") {
        const cursos = String(cursoStr || "").split(",").map((c) => c.trim().toUpperCase()).filter(Boolean);
        if (cursos.length === 0) return periodoStr || "Eletiva";
        const mapa = periodosPorCursoDe(cursoStr, periodoStr, codigoDisciplina);
        return cursos.map((c) => `${mapa[c] || "Eletiva"} ${c}`).join(" / ");
    }

    function rotuloPeriodoCompacto(cursoStr, periodoStr, codigoDisciplina = "") {
        const cursos = String(cursoStr || "").split(",").map((c) => c.trim().toUpperCase()).filter(Boolean);
        if (cursos.length === 0) return periodoStr || "Eletiva";
        const mapa = periodosPorCursoDe(cursoStr, periodoStr, codigoDisciplina);
        const distintos = new Set(cursos.map((c) => mapa[c] || "Eletiva"));
        if (cursos.length > 1 && distintos.size > 1) {
            return cursos.map((c) => `${mapa[c] || "Eletiva"} ${c}`).join(" / ");
        }
        return mapa[cursos[0]] || "Eletiva";
    }

    function bateFiltroPeriodo(turma, cursoFiltro, periodoFiltro) {
        if (!periodoFiltro || periodoFiltro === "todos") return true;
        const mapa = periodosPorCursoDe(turma.curso, turma.periodo, turma.codigo);
        if (cursoFiltro && cursoFiltro !== "todos") {
            return mapa[cursoFiltro] === periodoFiltro;
        }
        const cursos = cursosDe(turma);
        return cursos.some((c) => mapa[c] === periodoFiltro);
    }

    function renderizarBadgesCurso(cursoStr, periodoStr, incluirPeriodo = false, codigoDisciplina = "") {
        const lista = String(cursoStr || "").split(",").map((c) => c.trim().toUpperCase()).filter(Boolean);
        const pills = lista.map((c) => {
            const cls = c === "CC" ? "is-cc" : c === "EC" ? "is-ec" : c === "IA" ? "is-ia" : "";
            return `<span class="course-badge ${cls}" title="Curso: ${escapar(c)}">${escapar(c)}</span>`;
        });
        if (incluirPeriodo && periodoStr && periodoStr !== "—") {
            const rotulo = rotuloPeriodoCompacto(cursoStr, periodoStr, codigoDisciplina);
            const titulo = formatarPeriodoPorCurso(cursoStr, periodoStr, codigoDisciplina);
            pills.push(`<span class="course-badge is-periodo" title="Período: ${escapar(titulo)}">${escapar(rotulo)}</span>`);
        }
        return `<span class="course-badges-group">${pills.join("")}</span>`;
    }

    function renderizarBadgesPeriodo(cursoStr, periodoStr, codigoDisciplina = "") {
        const rotulo = formatarPeriodoPorCurso(cursoStr, periodoStr, codigoDisciplina);
        return `<span class="course-badge is-periodo" title="Período curricular por curso: ${escapar(rotulo)}">${escapar(rotulo)}</span>`;
    }

    /** Docentes da turma: "Ranilson Paiva" ou "Willy Tiengo +3" (co-docência). */
    function rotuloDocentes(t) {
        const ids = t.professores && t.professores.length ? t.professores : (t.professor ? [t.professor] : []);
        if (ids.length === 0) return "Sem docente";
        return ids.length === 1 ? ids[0] : `${ids[0]} +${ids.length - 1}`;
    }

    function rotuloHorario(t) {
        return HELPERS.rotuloHorario(t, window.SATIC_DATA.dominio());
    }

    function escapar(valor) {
        return HELPERS.escapar(valor);
    }

    function nomeEspaco(id) {
        return appState.dados.espacos.find((e) => e.id === id)?.nome || id || 'Sem sala';
    }

    function compararTexto(a, b) {
        return String(a || "").localeCompare(String(b || ""), "pt-BR", { numeric: true, sensitivity: "base" });
    }

    function atualizarCabecalhosOrdenacao(tabela, colunaAtiva, direcaoAtiva) {
        document.querySelectorAll(`.th-sort-btn[data-sort-table="${tabela}"]`).forEach((btn) => {
            const col = btn.getAttribute("data-sort-col");
            const ativo = col === colunaAtiva;
            btn.classList.toggle("is-active", ativo);
            const icon = btn.querySelector(".th-sort-icon");
            if (icon) {
                icon.textContent = ativo ? (direcaoAtiva === "asc" ? "▲" : "▼") : "⇅";
            }
            const th = btn.closest("th");
            if (th) {
                th.setAttribute("aria-sort", ativo ? (direcaoAtiva === "asc" ? "ascending" : "descending") : "none");
            }
        });
    }

    function rotuloAlocacaoOrdenacao(t) {
        const diag = inspecionarTurma(appState.dados, t);
        if (!diag.alocada) return "Sem sala";
        return `${nomeEspaco(t.sala)} · ${rotuloHorario(t)}`;
    }

    function ordenarListaTurmas(lista, coluna, direcao) {
        const fator = direcao === "desc" ? -1 : 1;
        return [...lista].sort((a, b) => {
            let cmp = 0;
            switch (coluna) {
                case "codigo":
                    cmp = compararTexto(a.codigo, b.codigo);
                    break;
                case "disciplina":
                    cmp = compararTexto(a.disciplina, b.disciplina);
                    break;
                case "turma":
                    cmp = compararTexto(a.turma, b.turma);
                    break;
                case "curso":
                    cmp = compararTexto(
                        `${a.curso} ${formatarPeriodoPorCurso(a.curso, a.periodo, a.codigo)}`,
                        `${b.curso} ${formatarPeriodoPorCurso(b.curso, b.periodo, b.codigo)}`
                    );
                    break;
                case "professor":
                    cmp = compararTexto(rotuloDocentes(a), rotuloDocentes(b));
                    break;
                case "alunos":
                    cmp = (Number(a.alunos) || 0) - (Number(b.alunos) || 0);
                    break;
                case "ambiente":
                    cmp = compararTexto(a.ambienteExigido, b.ambienteExigido);
                    break;
                case "alocacao":
                    cmp = compararTexto(rotuloAlocacaoOrdenacao(a), rotuloAlocacaoOrdenacao(b));
                    break;
                default:
                    cmp = compararTexto(a.codigo, b.codigo);
            }
            if (cmp === 0) cmp = compararTexto(a.codigo, b.codigo) || compararTexto(a.turma, b.turma);
            return cmp * fator;
        });
    }

    function rotuloStatusProfessor(p) {
        const turmasProf = appState.dados.turmas.filter((t) => (t.professores || []).includes(p.id));
        const problemasDocentes = turmasProf.flatMap((t) =>
            inspecionarTurma(appState.dados, t).problemas.filter((pr) => pr.tipo === "docente")
        );
        if (problemasDocentes.some((pr) => pr.categoria === "Professor")) return "Choque docente";
        if (problemasDocentes.some((pr) => pr.categoria === "Disponibilidade")) return "Indisponível";
        return "Regular";
    }

    function pesoRegimeProfessor(regime) {
        const r = String(regime || "").toUpperCase();
        if (r === "DE") return 3;
        if (r === "40H") return 2;
        if (r === "20H") return 1;
        return 0;
    }

    function ordenarListaProfessores(lista, coluna, direcao) {
        const fator = direcao === "desc" ? -1 : 1;
        return [...lista].sort((a, b) => {
            let cmp = 0;
            switch (coluna) {
                case "nome":
                    cmp = compararTexto(a.nome, b.nome);
                    break;
                case "siape":
                    cmp = compararTexto(a.siape, b.siape);
                    break;
                case "regime":
                    cmp = (pesoRegimeProfessor(b.regime) - pesoRegimeProfessor(a.regime)) || compararTexto(a.regime, b.regime);
                    break;
                case "carga": {
                    const cargaA = window.SATIC_DATA.calcularCargaDocente(appState.dados, a.id);
                    const cargaB = window.SATIC_DATA.calcularCargaDocente(appState.dados, b.id);
                    cmp = cargaA - cargaB;
                    break;
                }
                case "turmas": {
                    const qtdA = appState.dados.turmas.filter((t) => (t.professores || []).includes(a.id)).length;
                    const qtdB = appState.dados.turmas.filter((t) => (t.professores || []).includes(b.id)).length;
                    cmp = qtdA - qtdB;
                    break;
                }
                case "status":
                    cmp = compararTexto(rotuloStatusProfessor(a), rotuloStatusProfessor(b));
                    break;
                default:
                    cmp = compararTexto(a.nome, b.nome);
            }
            if (cmp === 0) cmp = compararTexto(a.nome, b.nome);
            return cmp * fator;
        });
    }

    function ordenarListaEspacos(lista, coluna, direcao) {
        const fator = direcao === "desc" ? -1 : 1;
        return [...lista].sort((a, b) => {
            let cmp = 0;
            switch (coluna) {
                case "espaco":
                    cmp = compararTexto(a.nome, b.nome);
                    break;
                case "tipo":
                    cmp = compararTexto(a.tipo, b.tipo);
                    break;
                case "capacidade":
                    cmp = (Number(a.capacidade) || 0) - (Number(b.capacidade) || 0);
                    break;
                case "equipamentos": {
                    const pesoA = (Number(a.pcs) || 0) * 10 + (a.equipamentos?.length || 0);
                    const pesoB = (Number(b.pcs) || 0) * 10 + (b.equipamentos?.length || 0);
                    cmp = (pesoA - pesoB) || compararTexto((a.equipamentos || []).join(", "), (b.equipamentos || []).join(", "));
                    break;
                }
                case "status":
                    cmp = compararTexto(a.status, b.status);
                    break;
                default:
                    cmp = compararTexto(a.nome, b.nome);
            }
            if (cmp === 0) cmp = compararTexto(a.nome, b.nome);
            return cmp * fator;
        });
    }

    let focoAntesModal = null;
    function focarModal(modal) {
        if (!document.querySelector('.modal-backdrop.is-open') || !focoAntesModal) focoAntesModal = document.activeElement;
        document.querySelector('.app-shell').inert = true;
        modal.querySelector('input, button, select')?.focus();
    }
    function restaurarFocoModal() {
        const aberto = document.querySelector('.modal-backdrop.is-open');
        document.querySelector('.app-shell').inert = Boolean(aberto);
        if (!aberto) { focoAntesModal?.focus(); focoAntesModal = null; }
    }

    function assinaturaDados() {
        const { turmas, espacos, professores, semestre } = appState.dados;
        return `${semestre}#`
            + turmas.map((t) => `${t.id}|${t.sala}|${t.horario}|${t.disciplina}|${t.alunos}|${t.ambienteExigido}|${(t.professores || []).join(",")}`).join(";")
            + "#"
            + espacos.map((e) => `${e.id}|${e.nome}|${e.codigo}|${e.tipo}|${e.capacidade}|${e.pcs}|${e.status}|${(e.equipamentos || []).join(",")}`).join(";")
            + "#"
            + professores.map((p) => `${p.id}:${Object.entries(p.disponibilidade || {}).filter(([, v]) => v && v !== "disponivel").map(([k, v]) => `${k}=${v}`).sort().join(",")}`).join(";");
    }

    function atualizarOpcoesFiltro(id, itens, valor) {
        const select = document.getElementById(id);
        if (!select) return;
        const primeira = select.options[0].cloneNode(true);
        select.replaceChildren(primeira);
        itens.forEach((item) => select.add(new Option(item.nome, item.id)));
        select.value = valor;
    }

    function mostrarToast(mensagem) {
        const toast = document.getElementById("status-toast");
        const texto = document.getElementById("status-toast-text");
        if (!toast || !texto) return;

        texto.textContent = mensagem;
        toast.classList.add("is-visible");
        if (toastTimer) clearTimeout(toastTimer);
        toastTimer = setTimeout(() => {
            toast.classList.remove("is-visible");
        }, 3200);
    }

    function aplicarLargurasBarras(rootEl) {
        if (!rootEl) return;
        rootEl.querySelectorAll("[data-bar-width]").forEach((el) => {
            el.style.width = `${el.getAttribute("data-bar-width")}%`;
        });
    }

    function navegarPara(idTela, opcoes = {}) {
        if (!document.getElementById(idTela)?.classList.contains("view-screen")) return;
        if (idTela !== appState.telaAtiva) {
            appState.matriz.turmaEmMovimentoId = null;
            appState.matriz.diaSelecionado = null;
            appState.dados.movimento = null;
        }
        appState.matriz.filtrosAbertos = false;
        appState.turmas.filtrosAbertos = false;
        document.querySelectorAll(".dropdown-menu.is-open").forEach((m) => m.classList.remove("is-open"));
        if (opcoes.selecionarTurmaMatriz || opcoes.iniciarAlocacaoTurma) {
            Object.assign(appState.matriz, {
                busca: "",
                turno: "todos",
                curso: "todos",
                periodo: "todos",
                espaco: "todos",
                professor: "todos"
            });
        }
        appState.telaAtiva = idTela;

        document.querySelectorAll(".view-screen").forEach((el) => {
            el.classList.toggle("active", el.id === idTela);
        });

        document.querySelectorAll("[data-nav-target]").forEach((btn) => {
            const alvo = btn.getAttribute("data-nav-target");
            const isPub = btn.hasAttribute("data-nav-pub");
            if (isPub) {
                btn.classList.toggle("active", idTela === "tela-conflitos" && Boolean(opcoes.focoPublicacao));
            } else {
                btn.classList.toggle("active", alvo === idTela && !opcoes.focoPublicacao);
            }
        });

        if (opcoes.selecionarTurmaMatriz) {
            if (!appState.matriz.turmasExpandidas) appState.matriz.turmasExpandidas = {};
            appState.matriz.turmasExpandidas[opcoes.selecionarTurmaMatriz] = true;
            appState.matriz.turmaSelecionadaId = opcoes.selecionarTurmaMatriz;
            appState.matriz.diaSelecionado = null;
            appState.matriz.modoEdicaoDrawer = false;
            appState.dados.movimento = null;
        }

        if (opcoes.iniciarAlocacaoTurma) {
            appState.matriz.painelPendentesRecolhido = false;
            appState.matriz.turmaSelecionadaId = opcoes.iniciarAlocacaoTurma;
            appState.matriz.turmaEmMovimentoId = opcoes.iniciarAlocacaoTurma;
            appState.matriz.diaSelecionado = null;
            appState.matriz.modoEdicaoDrawer = false;
            appState.dados.movimento = { turmaId: opcoes.iniciarAlocacaoTurma, diaOrigem: null };
        }

        if (opcoes.selecionarConflito) {
            appState.conflitos.conflitoSelecionadoId = opcoes.selecionarConflito;
        }

        renderizarTudo();

        if (opcoes.focoPublicacao) {
            const pubEl = document.getElementById("secao-publicacao-proposta");
            if (pubEl) pubEl.scrollIntoView({ behavior: "smooth" });
        }
    }

    function atualizarBadgesNavegacao() {
        document.querySelectorAll('.app-topnav [data-nav-target]').forEach((btn) => {
            if (btn.classList.contains('active')) btn.setAttribute('aria-current', 'page');
            else btn.removeAttribute('aria-current');
        });
        const conflitos = obterConflitosConsolidados(appState.dados);
        const badgeConflitos = document.getElementById("nav-conflict-count");
        if (badgeConflitos) {
            badgeConflitos.textContent = conflitos.length;
            badgeConflitos.hidden = conflitos.length === 0;
        }
    }

    /* ==========================================================================
       1. VISÃO GERAL DO SEMESTRE (#tela-painel)
       ========================================================================== */
    function renderizarPainelGeral() {
        const container = document.getElementById("overview-content");
        if (!container) return;

        const todasTurmas = appState.dados.turmas;
        const alocadas = todasTurmas.filter((t) => Boolean(t.sala && t.slot));
        const pendentes = todasTurmas.filter((t) => !t.sala || !t.slot);
        const conflitos = obterConflitosConsolidados(appState.dados);
        const percentual = todasTurmas.length ? Math.round((alocadas.length / todasTurmas.length) * 100) : 0;

        const itensPrioritarios = [
            ...conflitos.map((c) => {
                const turma = todasTurmas.find((t) => t.id === c.turmaId);
                const diag = turma ? inspecionarTurma(appState.dados, turma) : { problemas: c.problemas };
                const info = turma ? obterRotuloConflito(turma, diag) : { curtoHtml: escapar(c.problemas[0].categoria), resumoTooltip: c.resumoPrincipal };
                return {
                    codigo: c.codigo,
                    disciplina: c.disciplina,
                    detalhe: `${rotuloRegraProblema(c.problemas[0].categoria)} · ${escapar(c.problemas[0].detalhe)}`,
                    badgeHtml: `<span class="event-conflict-badge" title="${escapar(info.resumoTooltip)}">${info.curtoHtml}</span>`,
                    acaoTexto: "Resolver",
                    acaoTipo: "resolver-conflito",
                    alvoId: c.id
                };
            }),
            ...pendentes.map((p) => ({
                codigo: p.codigo,
                disciplina: p.disciplina,
                detalhe: `${escapar(rotuloDocentes(p))} · ${p.alunos} alunos`,
                badgeHtml: `<span class="status-pill is-pending">Sem sala</span>`,
                acaoTexto: "Alocar",
                acaoTipo: "alocar-matriz",
                alvoId: p.id
            }))
        ];

        const linhasOcupacao = appState.dados.espacos.map((esp) => {
            const slotsUsados = new Set();
            alocadas.forEach((t) => {
                if (t.sala === esp.id) (t.aulas || []).forEach((a) => slotsUsados.add(a));
            });
            const totalSlots = SLOTS_INSTITUCIONAIS.length * DIAS_SEMANA.length;
            const taxa = totalSlots ? Math.min(100, Math.round((slotsUsados.size / totalSlots) * 100)) : 0;
            return {
                id: esp.id,
                nome: esp.nome,
                capacidade: esp.capacidade,
                taxa
            };
        });

        const periodos = ["CC", "EC", "IA"];
        const linhasPeriodo = periodos.map((per) => {
            const doPeriodo = todasTurmas.filter((t) => cursosDe(t).includes(per));
            const alocadasPer = doPeriodo.filter((t) => Boolean(t.sala && t.slot));
            const temConflito = doPeriodo.some((t) => inspecionarTurma(appState.dados, t).problemas.length > 0);
            return {
                periodo: per,
                total: doPeriodo.length,
                alocadas: alocadasPer.length,
                temConflito
            };
        });

        container.innerHTML = `
            <div class="overview-hero">
                <div>
                    <div class="overview-semester-tag">${appState.dados.semestre}</div>
                    <div class="overview-courses-sub">Ciência da Computação · Engenharia da Computação · Inteligência Artificial</div>
                </div>
                <div class="overview-completion">
                    <div class="overview-completion-label"><span class="mono-num">${percentual}%</span> alocado</div>
                    <div class="thin-progress" aria-hidden="true">
                        <div class="thin-progress-bar" data-bar-width="${percentual}"></div>
                    </div>
                </div>
            </div>

            <div class="overview-stats-strip">
                <button type="button" class="stat-inline-item" data-overview-jump="tela-turmas">
                    <strong>${todasTurmas.length}</strong> <span>turmas</span>
                </button>
                <button type="button" class="stat-inline-item" data-overview-jump="tela-matriz">
                    <strong>${alocadas.length}</strong> <span>alocadas</span>
                </button>
                <button type="button" class="stat-inline-item" data-overview-jump="tela-matriz">
                    <strong>${pendentes.length}</strong> <span>pendentes</span>
                </button>
                <button type="button" class="stat-inline-item ${conflitos.length > 0 ? "is-alert" : ""}" data-overview-jump="tela-conflitos">
                    <strong>${conflitos.length}</strong> <span>${conflitos.length === 1 ? "conflito" : "conflitos"}</span>
                </button>
            </div>

            <section class="overview-section" aria-labelledby="sec-pendencias-heading">
                <div class="section-header-row">
                    <h2 class="section-heading" id="sec-pendencias-heading">Pendências prioritárias</h2>
                    <button type="button" class="section-link" data-overview-jump="tela-conflitos">Ver todas</button>
                </div>

                ${
                    itensPrioritarios.length === 0
                        ? `<div class="empty-state-note">Todas as <span class="mono-num">${todasTurmas.length}</span> turmas estão alocadas sem conflitos pendentes. Proposta pronta para publicação.</div>`
                        : `<div class="compact-list">
                            ${itensPrioritarios
                                .map(
                                    (item) => `
                                <div class="compact-list-row">
                                    <span class="cell-mono">${item.codigo}</span>
                                    <span class="cell-primary">${escapar(item.disciplina)}</span>
                                    <span class="cell-muted">${item.detalhe}</span>
                                    <div>${item.badgeHtml}</div>
                                    <button type="button" class="row-action-btn" data-priority-action="${item.acaoTipo}" data-priority-id="${item.alvoId}">
                                        ${item.acaoTexto}
                                    </button>
                                </div>`
                                )
                                .join("")}
                        </div>`
                }
            </section>

            <div class="overview-two-cols">
                <section aria-labelledby="sec-ocupacao-heading">
                    <div class="section-header-row">
                        <h2 class="section-heading" id="sec-ocupacao-heading">Ocupação dos espaços</h2>
                        <button type="button" class="section-link" data-overview-jump="tela-espacos">Espaços</button>
                    </div>
                    <div>
                        ${linhasOcupacao
                            .map(
                                (esp) => `
                            <div class="compact-metric-row">
                                <div>
                                    <span class="cell-primary">${escapar(esp.nome)}</span>
                                    <span class="cell-muted"> · <span class="mono-num">${esp.capacidade}</span> lug.</span>
                                </div>
                                <div class="mini-bar-track" aria-hidden="true">
                                    <div class="mini-bar-fill ${esp.taxa >= 85 ? "is-critical" : esp.taxa >= 70 ? "is-high" : ""}" data-bar-width="${esp.taxa}"></div>
                                </div>
                                <span class="cell-mono tabular-nums text-right">${esp.taxa}%</span>
                            </div>`
                            )
                            .join("")}
                    </div>
                </section>

                <section aria-labelledby="sec-periodos-heading">
                    <div class="section-header-row">
                        <h2 class="section-heading" id="sec-periodos-heading">Progresso por curso</h2>
                        <button type="button" class="section-link" data-overview-jump="tela-matriz">Abrir grade</button>
                    </div>
                    <div>
                        ${linhasPeriodo
                            .map((p) => {
                                let statusHtml = `<span class="status-pill is-valid">Concluído</span>`;
                                if (p.temConflito) {
                                    statusHtml = `<span class="status-pill is-conflict">Conflito</span>`;
                                } else if (p.alocadas < p.total) {
                                    statusHtml = `<span class="status-pill is-pending"><span class="mono-num">${p.total - p.alocadas}</span> pendente</span>`;
                                }
                                return `
                                <div class="compact-metric-row">
                                    <span class="cell-primary">${p.periodo}</span>
                                    <span class="cell-mono tabular-nums">${p.alocadas} / ${p.total} turmas</span>
                                    <div class="text-right">${statusHtml}</div>
                                </div>`;
                            })
                            .join("")}
                    </div>
                </section>
            </div>
        `;

        aplicarLargurasBarras(container);
    }

    /* ==========================================================================
       2. GRADE HORÁRIA (#tela-matriz)
       ========================================================================== */
    function nomeCompletoProfessor(profId) {
        return appState.dados.professores.find((p) => p.id === profId)?.nome || profId || "";
    }

    function contarFiltrosMatrizAtivos() {
        const { curso, periodo, espaco, professor } = appState.matriz;
        return [curso, periodo, espaco, professor].filter((v) => v !== "todos").length;
    }

    function obterRotuloConflito(turma, diag) {
        return HELPERS.obterRotuloConflito(turma, diag, appState.dados.espacos);
    }

    function formatarMotivoBloqueio(viabilidade, turma) {
        const motivo = viabilidade.motivo || "";
        if (motivo.endsWith(" indisponível")) {
            return `Indisponível: ${motivo.replace(/ indisponível$/, "")}`;
        }
        if (motivo.startsWith("Choque docente (")) {
            return `Choque: ${motivo.slice("Choque docente (".length, -1)}`;
        }
        if (motivo === "Sem sala compatível livre") {
            if (turma.ambienteExigido === "Laboratório") return "Sem lab livre";
            if (turma.ambienteExigido === "Auditório") return "Sem auditório livre";
            return "Sem sala livre";
        }
        return motivo;
    }

    function rotuloRegraProblema(categoria) {
        return HELPERS.rotuloRegraProblema(categoria);
    }

    function renderizarChipsFiltrosMatriz() {
        const chipsEl = document.getElementById("matrix-active-chips");
        const filtrosBtn = document.getElementById("matrix-filters-btn");
        const filtrosCount = document.getElementById("matrix-filters-count");
        const popoverEl = document.getElementById("matrix-filters-popover");

        const { curso, periodo, espaco, professor, filtrosAbertos } = appState.matriz;
        const ativos = contarFiltrosMatrizAtivos();

        if (filtrosBtn) {
            filtrosBtn.classList.toggle("has-active", ativos > 0);
            filtrosBtn.setAttribute("aria-expanded", String(Boolean(filtrosAbertos)));
        }
        if (filtrosCount) {
            filtrosCount.textContent = ativos;
            filtrosCount.hidden = ativos === 0;
        }
        if (popoverEl) {
            popoverEl.classList.toggle("is-open", Boolean(filtrosAbertos));
        }

        if (!chipsEl) return;
        const itens = [];
        if (curso !== "todos") itens.push({ chave: "curso", rotulo: "Curso", valor: curso });
        if (periodo !== "todos") itens.push({ chave: "periodo", rotulo: "Período", valor: periodo });
        if (espaco !== "todos") itens.push({ chave: "espaco", rotulo: "Espaço", valor: nomeEspaco(espaco) });
        if (professor !== "todos") itens.push({ chave: "professor", rotulo: "Docente", valor: professor });

        if (itens.length === 0) {
            chipsEl.hidden = true;
            chipsEl.innerHTML = "";
            return;
        }

        chipsEl.hidden = false;
        chipsEl.innerHTML = `
            ${itens
                .map(
                    (it) => `
                <button type="button" class="filter-chip" data-remove-filter="${it.chave}" aria-label="Remover filtro ${it.rotulo}">
                    <span class="filter-chip-label">${it.rotulo}:</span>
                    <span>${escapar(it.valor)}</span>
                    <span class="filter-chip-close" aria-hidden="true">×</span>
                </button>`
                )
                .join("")}
            <button type="button" class="chips-clear-btn" data-clear-matrix-filters="true">Limpar filtros</button>
        `;
    }

    function renderizarMatriz() {
        const searchEl = document.getElementById("matrix-search");
        if (searchEl && searchEl.value !== appState.matriz.busca) {
            searchEl.value = appState.matriz.busca;
        }
        document.getElementById("matrix-filter-curso").value = appState.matriz.curso;
        document.getElementById("matrix-filter-periodo").value = appState.matriz.periodo;
        atualizarOpcoesFiltro("matrix-filter-espaco", appState.dados.espacos, appState.matriz.espaco);
        atualizarOpcoesFiltro("matrix-filter-professor", appState.dados.professores, appState.matriz.professor);

        document.querySelectorAll(".shift-seg-btn[data-shift]").forEach((btn) => {
            const ativo = btn.getAttribute("data-shift") === appState.matriz.turno;
            btn.classList.toggle("is-active", ativo);
            btn.setAttribute("aria-pressed", String(ativo));
        });

        renderizarChipsFiltrosMatriz();

        const panelEl = document.getElementById("matrix-unallocated-panel");
        const expandBtn = document.getElementById("matrix-expand-unallocated");
        const expandCountEl = document.getElementById("matrix-expand-count");
        const filaContainer = document.getElementById("matrix-unallocated-list");
        const countNaoAlocadas = document.getElementById("matrix-unallocated-count");
        const tbodyGrade = document.getElementById("matrix-schedule-tbody");
        const scheduleGridEl = document.getElementById("matrix-schedule-grid");
        const summaryEl = document.getElementById("matrix-summary-count");
        const movingInlineEl = document.getElementById("matrix-moving-inline");
        const movingTextEl = document.getElementById("matrix-moving-text");

        if (!filaContainer || !tbodyGrade) return;

        const termoBusca = appState.matriz.busca.trim().toLowerCase();
        const passaBusca = (t) => {
            if (!termoBusca) return true;
            const docentes = (t.professores && t.professores.length ? t.professores : [t.professor])
                .flatMap((id) => [id, nomeCompletoProfessor(id)]);
            const campos = [
                t.codigo,
                t.disciplina,
                ...docentes,
                t.sala || "",
                t.sala ? nomeEspaco(t.sala) : "",
                t.curso,
                t.periodo
            ];
            return campos.some((c) => String(c).toLowerCase().includes(termoBusca));
        };

        const passaFiltrosMatriz = (t) =>
            passaBusca(t) &&
            (appState.matriz.curso === "todos" || cursosDe(t).includes(appState.matriz.curso)) &&
            bateFiltroPeriodo(t, appState.matriz.curso, appState.matriz.periodo) &&
            (appState.matriz.espaco === "todos" || t.sala === appState.matriz.espaco) &&
            (appState.matriz.professor === "todos" || (t.professores || []).includes(appState.matriz.professor));

        const todasNaoAlocadas = appState.dados.turmas.filter((t) => !t.sala || !t.slot);
        const termoFila = (appState.matriz.buscaNaoAlocadas || "").trim().toLowerCase();
        const filtroFila = appState.matriz.filtroNaoAlocadas || "todos";

        document.querySelectorAll(".unalloc-pill-btn[data-unalloc-filter]").forEach((btn) => {
            const ativo = btn.getAttribute("data-unalloc-filter") === filtroFila;
            btn.classList.toggle("is-active", ativo);
            btn.setAttribute("aria-pressed", String(ativo));
        });
        const selUnallocCol = document.getElementById("unallocated-sort-col");
        if (selUnallocCol) selUnallocCol.value = appState.matriz.ordemNaoAlocadasCol || "codigo";
        const btnUnallocDir = document.getElementById("unallocated-sort-dir");
        if (btnUnallocDir) {
            const ehNumerico = appState.matriz.ordemNaoAlocadasCol === "alunos";
            const asc = appState.matriz.ordemNaoAlocadasDir !== "desc";
            btnUnallocDir.textContent = ehNumerico ? (asc ? "Menor ▲" : "Maior ▼") : (asc ? "A→Z ▲" : "Z→A ▼");
        }

        const naoAlocadasFiltradas = todasNaoAlocadas.filter((t) => {
            const passaMatriz =
                passaBusca(t) &&
                (appState.matriz.curso === "todos" || cursosDe(t).includes(appState.matriz.curso)) &&
                bateFiltroPeriodo(t, appState.matriz.curso, appState.matriz.periodo) &&
                (appState.matriz.professor === "todos" || (t.professores || []).includes(appState.matriz.professor));
            if (!passaMatriz) return false;

            if (filtroFila === "Lab" && t.ambienteExigido !== "Laboratório") return false;
            if ((filtroFila === "CC" || filtroFila === "EC" || filtroFila === "IA") && !cursosDe(t).includes(filtroFila)) {
                return false;
            }
            if (termoFila) {
                const docentes = (t.professores && t.professores.length ? t.professores : [t.professor])
                    .flatMap((id) => [id, nomeCompletoProfessor(id)]);
                const campos = [t.codigo, t.disciplina, ...docentes, t.curso, t.periodo, t.ambienteExigido];
                if (!campos.some((c) => String(c).toLowerCase().includes(termoFila))) return false;
            }
            return true;
        });
        const naoAlocadas = ordenarListaTurmas(
            naoAlocadasFiltradas,
            appState.matriz.ordemNaoAlocadasCol || "codigo",
            appState.matriz.ordemNaoAlocadasDir || "asc"
        );

        const semPendencias = todasNaoAlocadas.length === 0;
        const painelOculto = semPendencias || appState.matriz.painelPendentesRecolhido;

        if (panelEl) panelEl.hidden = painelOculto;
        if (expandBtn) expandBtn.hidden = semPendencias || !appState.matriz.painelPendentesRecolhido;
        if (expandCountEl) expandCountEl.textContent = todasNaoAlocadas.length;
        if (countNaoAlocadas) countNaoAlocadas.textContent = naoAlocadas.length;

        if (naoAlocadas.length === 0) {
            filaContainer.innerHTML = `<div class="empty-pane-note">Nenhuma pendência neste filtro.</div>`;
        } else {
            filaContainer.innerHTML = naoAlocadas
                .map((t) => {
                    const isMovingThis = appState.matriz.turmaEmMovimentoId === t.id;
                    const isSelected = isMovingThis || appState.matriz.turmaSelecionadaId === t.id;
                    const reqTexto =
                        t.ambienteExigido === "Laboratório"
                            ? " · exige lab"
                            : t.ambienteExigido === "Auditório"
                            ? " · auditório"
                            : "";
                    const tagAmbiente =
                        t.ambienteExigido === "Laboratório"
                            ? `<span class="unallocated-tag">LAB</span>`
                            : t.ambienteExigido === "Auditório"
                            ? `<span class="unallocated-tag">AUD</span>`
                            : "";

                    return `
                    <div
                        role="button"
                        tabindex="0"
                        class="unallocated-item ${isSelected ? "is-selected" : ""}"
                        draggable="true"
                        data-unallocated-id="${t.id}"
                        aria-pressed="${String(isMovingThis)}"
                    >
                        <div class="unallocated-code">
                            <span class="unallocated-code-left">
                                <span>${escapar(t.codigo)}</span>
                                ${tagAmbiente}
                            </span>
                            ${renderizarBadgesCurso(t.curso, t.periodo, true, t.codigo)}
                        </div>
                        <div class="unallocated-name">${escapar(t.disciplina)}</div>
                        <div class="unallocated-meta"><span class="mono-num">${t.alunos}</span> alunos${reqTexto} · ${escapar(rotuloDocentes(t))}</div>
                        ${
                            isMovingThis
                                ? `<div class="unallocated-selected-bar">
                                    <span>Selecione um horário livre</span>
                                    <button type="button" class="unallocated-cancel-btn" data-cancel-move="true">Cancelar</button>
                                </div>`
                                : ""
                        }
                    </div>`;
                })
                .join("");
        }

        const turmaMovimento = appState.matriz.turmaEmMovimentoId
            ? appState.dados.turmas.find((t) => t.id === appState.matriz.turmaEmMovimentoId)
            : null;

        const totalAlocadas = appState.dados.turmas.filter((t) => Boolean(t.sala && t.slot)).length;
        if (summaryEl) {
            summaryEl.innerHTML = `<span class="mono-num">${totalAlocadas}/${appState.dados.turmas.length}</span> alocadas`;
        }
        const mostrarInlineMoving = Boolean(turmaMovimento && (turmaMovimento.sala || painelOculto));
        if (movingInlineEl && movingTextEl) {
            movingInlineEl.hidden = !mostrarInlineMoving;
            if (summaryEl) summaryEl.hidden = mostrarInlineMoving;
            if (mostrarInlineMoving) {
                movingTextEl.innerHTML = `Movendo <span class="mono-num">${turmaMovimento.codigo}</span>`;
            }
        }

        if (scheduleGridEl) {
            scheduleGridEl.classList.toggle("is-moving-mode", Boolean(turmaMovimento));
            scheduleGridEl.classList.toggle("is-sab-collapsed", Boolean(appState.matriz.sabadoRecolhido && !turmaMovimento));
        }
        const sabIconEl = document.getElementById("sab-toggle-icon");
        if (sabIconEl) {
            sabIconEl.textContent = appState.matriz.sabadoRecolhido && !turmaMovimento ? "▸" : "◂";
        }
        const btnExpandAll = document.getElementById("matrix-toggle-expand-all");
        if (btnExpandAll) {
            btnExpandAll.querySelector("span").textContent = appState.matriz.expandirTodas ? "Retrair turmas" : "Expandir turmas";
        }

        const slotsVisiveis = SLOTS_INSTITUCIONAIS.filter(
            (s) => appState.matriz.turno === "todos" || s.turno === appState.matriz.turno
        );

        if (slotsVisiveis.length === 0) {
            tbodyGrade.innerHTML = `
                <tr class="schedule-empty-row">
                    <td colspan="7" class="schedule-empty-cell">
                        <div>Nenhum horário neste turno na oferta <span class="mono-num">${appState.dados.semestre}</span>.</div>
                        <button type="button" class="btn btn-secondary" data-shift="todos">Ver todos os turnos</button>
                    </td>
                </tr>`;
            renderizarDrawerMatriz();
            return;
        }

        tbodyGrade.innerHTML = slotsVisiveis.map((slot) => {
            const celulasDias = DIAS_SEMANA.map((dia) => {
                const turmasCelula = appState.dados.turmas.filter(
                    (t) => t.sala && ocupa(t, dia.id, slot.id) && passaFiltrosMatriz(t)
                );

                if (dia.id === "SAB" && appState.matriz.sabadoRecolhido && !turmaMovimento) {
                    const qtdSab = turmasCelula.length;
                    return `
                    <td
                        data-cell-dia="SAB"
                        data-cell-slot="${slot.id}"
                        data-toggle-sabado="true"
                        title="${qtdSab ? `${qtdSab} aula(s) no sábado · Clique para expandir Sábado` : "Clique para expandir coluna de Sábado"}"
                    >
                        <div class="sab-collapsed-pill ${qtdSab ? "has-classes" : ""}">${qtdSab ? qtdSab : "·"}</div>
                    </td>`;
                }

                let classeDrop = "";
                let hintHtml = "";
                let tituloCelula = "";
                let turmasParaExibir = turmasCelula;

                if (turmaMovimento) {
                    const viabilidade = verificarViabilidadeSlot(appState.dados, turmaMovimento, dia.id, slot.id);
                    if (viabilidade.valido) {
                        classeDrop = "is-drop-valid";
                        const nomeSala = nomeEspaco(viabilidade.salaSugerida);
                        hintHtml = `<div class="slot-alloc-action">Alocar em ${escapar(nomeSala)}</div>`;
                        tituloCelula = `Alocar em ${nomeSala}`;
                    } else {
                        classeDrop = "is-drop-invalid";
                        const motivoCurto = formatarMotivoBloqueio(viabilidade, turmaMovimento);
                        hintHtml = `<div class="slot-blocked-reason">${escapar(motivoCurto)}</div>`;
                        tituloCelula = motivoCurto;
                        turmasParaExibir = turmasCelula.filter((t) => t.id === turmaMovimento.id);
                    }
                }

                const blocosHtml = turmasParaExibir
                    .map((t) => {
                        const diag = inspecionarTurma(appState.dados, t);
                        const temConflito = diag.problemas.length > 0;
                        const isSelected = appState.matriz.turmaSelecionadaId === t.id;
                        const isExpanded = Boolean(appState.matriz.turmasExpandidas?.[t.id]);
                        const isMovingCard = Boolean(turmaMovimento && turmaMovimento.id === t.id);
                        const conflitoInfo = temConflito ? obterRotuloConflito(t, diag) : null;
                        const inicioBloco = blocoDoDia(t, dia.id)[0] === `${dia.id}-${slot.id}`;
                        const noRascunho = Boolean(appState.dados.rascunho && appState.dados.rascunho[t.id]);

                        const exigeLabCard = t.ambienteExigido === "Laboratório";
                        const ehExternaFixa = t.status === "EXTERNA_FIXA";

                        return `
                        <button
                            type="button"
                            class="event-block ${temConflito ? "has-conflict" : ""} ${isSelected ? "is-selected" : ""} ${isExpanded ? "is-expanded" : ""} ${isMovingCard ? "is-moving" : ""} ${inicioBloco ? "" : "is-continuation"} ${noRascunho ? "is-draft" : ""}"
                            draggable="true"
                            data-event-turma="${t.id}"
                            data-event-dia="${dia.id}"
                            aria-expanded="${String(isExpanded)}"
                            title="${escapar(`${t.codigo} · ${t.disciplina} · ${nomeEspaco(t.sala)} (${isExpanded ? "clique no nome para abrir detalhes ou fora para retrair" : "clique para expandir"})`)}"
                        >
                            <div class="event-top-row ${exigeLabCard ? "has-center-tag" : ""}">
                                <span class="event-code">${escapar(t.codigo)}</span>
                                ${exigeLabCard ? `<span class="event-tag-lab">LAB</span>` : ""}
                                <span class="course-badges-group">
                                    ${ehExternaFixa ? `<span class="course-badge is-externa" title="Reserva externa fixa de outro instituto">EXTERNA</span>` : ""}
                                    ${renderizarBadgesCurso(t.curso, t.periodo, false)}
                                    ${
                                        temConflito
                                            ? `<span class="event-conflict-badge" title="${escapar(conflitoInfo.resumoTooltip)}">${conflitoInfo.curtoHtml}</span>`
                                            : ""
                                    }
                                </span>
                            </div>
                            <div class="event-title" data-open-card-drawer="true" title="Clique no nome para abrir os detalhes à direita">${escapar(t.disciplina)}</div>
                            <div class="event-sub">${escapar(nomeEspaco(t.sala))} · ${escapar(rotuloDocentes(t))}</div>
                        </button>`;
                    })
                    .join("");

                return `
                <td
                    class="${classeDrop}"
                    tabindex="${classeDrop === 'is-drop-valid' ? '0' : '-1'}"
                    data-cell-dia="${dia.id}"
                    data-cell-slot="${slot.id}"
                    ${tituloCelula ? `title="${escapar(tituloCelula)}"` : ""}
                >
                    <div class="schedule-cell-inner">
                        ${blocosHtml}
                        ${hintHtml}
                    </div>
                </td>`;
            }).join("");

            const partesHora = String(slot.horario || "").split(/[–-]/).map((s) => s.trim()).filter(Boolean);
            const horarioDuasLinhas = partesHora.length === 2
                ? `<span>${escapar(partesHora[0])}</span><span>${escapar(partesHora[1])}</span>`
                : `<span>${escapar(slot.horario)}</span>`;

            return `
            <tr>
                <th scope="row" class="slot-header-cell">
                    <span class="slot-id">${slot.id}</span>
                    <span class="slot-hours">${horarioDuasLinhas}</span>
                </th>
                ${celulasDias}
            </tr>`;
        }).join("");

        renderizarDrawerMatriz();
    }

    function renderizarDrawerMatriz() {
        const drawer = document.getElementById("drawer-matriz");
        const body = document.getElementById("drawer-matriz-body");
        const titleEl = document.getElementById("drawer-matriz-title");
        const subEl = document.getElementById("drawer-matriz-subtitle");
        const footerEl = document.getElementById("drawer-matriz-footer");

        if (!drawer || !body) return;

        const turma = appState.dados.turmas.find((t) => t.id === appState.matriz.turmaSelecionadaId);
        if (!turma) {
            drawer.classList.remove("is-open");
            return;
        }

        drawer.classList.toggle("is-open", !appState.matriz.turmaEmMovimentoId);
        titleEl.textContent = turma.disciplina;
        subEl.textContent = `${turma.codigo} · Turma ${turma.turma}`;

        const diag = inspecionarTurma(appState.dados, turma);

        if (appState.matriz.modoEdicaoDrawer) {
            const salaAtualId = turma.sala || appState.dados.espacos[0]?.id || "";
            const espacoAtual = appState.dados.espacos.find((e) => String(e.id) === String(salaAtualId)) || appState.dados.espacos[0];
            const rotuloEspacoOpcao = (e) => `${e.nome} (${e.capacidade} lug. · ${e.tipo})`;
            const rotuloAtual = espacoAtual ? rotuloEspacoOpcao(espacoAtual) : "Selecione um espaço";
            const opcoesSalaHtml = appState.dados.espacos
                .map((e) => {
                    const selecionado = String(e.id) === String(salaAtualId);
                    const texto = rotuloEspacoOpcao(e);
                    return `
                        <button
                            type="button"
                            role="option"
                            class="alloc-sala-option ${selecionado ? "is-selected" : ""}"
                            data-select-alloc-sala="${escapar(e.id)}"
                            data-select-alloc-label="${escapar(texto)}"
                            aria-selected="${String(selecionado)}"
                        >
                            <span class="alloc-sala-option-name">${escapar(e.nome)}</span>
                            <span class="alloc-sala-option-meta">${e.capacidade} lug. · ${escapar(e.tipo)}</span>
                        </button>`;
                })
                .join("");

            body.innerHTML = `
                <form id="form-editar-alocacao-matriz" class="form-stack">
                    <div class="form-group">
                        <label class="form-label" for="edit-alloc-horario">Horário (notação SIGAA)</label>
                        <input id="edit-alloc-horario" class="control-input mono-num" value="${escapar(turma.horario || "")}" placeholder="ex.: 35M34 ou 2T56 6T12" autocomplete="off">
                        <span class="cell-muted">Dias 2–7 = SEG–SAB · M/T/N = turno · 1–6 = aulas de 50 min. A turma tem ${turma.aulasSemanais || "?"} aula(s) por semana.</span>
                    </div>

                    <div class="form-group alloc-sala-group">
                        <label class="form-label" for="edit-alloc-sala-trigger">Espaço físico</label>
                        <input type="hidden" id="edit-alloc-sala" value="${escapar(salaAtualId)}">
                        <div class="alloc-sala-picker" id="edit-alloc-sala-picker">
                            <button
                                type="button"
                                id="edit-alloc-sala-trigger"
                                class="control-select alloc-sala-trigger"
                                data-toggle-alloc-sala="true"
                                aria-haspopup="listbox"
                                aria-expanded="false"
                                aria-controls="edit-alloc-sala-listbox"
                            >
                                <span id="edit-alloc-sala-label" class="alloc-sala-trigger-text">${escapar(rotuloAtual)}</span>
                                <span class="alloc-sala-trigger-caret" aria-hidden="true">▾</span>
                            </button>
                            <div
                                id="edit-alloc-sala-listbox"
                                class="alloc-sala-listbox"
                                role="listbox"
                                aria-label="Lista de espaços físicos"
                                hidden
                            >
                                ${opcoesSalaHtml}
                            </div>
                        </div>
                    </div>

                    <div class="divider-line"></div>

                    <div class="detail-section">
                        <span class="detail-section-title">Requisitos</span>
                        <div class="cell-muted"><span class="mono-num">${turma.alunos}</span> alunos · Exige ${turma.ambienteExigido} · ${escapar((turma.professores || []).join(", ") || "sem docente")}</div>
                    </div>
                </form>
            `;

            footerEl.innerHTML = `
                <button type="button" class="btn btn-ghost" data-matrix-drawer-action="cancel-edit">Cancelar</button>
                <div class="flex-row-gap-sm">
                    ${turma.sala && turma.status !== "EXTERNA_FIXA" ? `<button type="button" class="btn btn-danger" data-matrix-drawer-action="unassign">Desalocar</button>` : ""}
                    <button type="button" class="btn btn-primary" data-matrix-drawer-action="save-edit">Salvar</button>
                </div>
            `;
            return;
        }

        let secaoRestricoesHtml = "";
        if (!diag.alocada) {
            secaoRestricoesHtml = `
                <div class="detail-section">
                    <span class="detail-section-title">Situação</span>
                    <span class="pending-pill">Pendente de alocação</span>
                    <p class="cell-muted">
                        Selecione a turma no painel Não alocadas e clique em um horário livre da grade.
                    </p>
                </div>`;
        } else if (diag.problemas.length > 0) {
            secaoRestricoesHtml = `
                <div class="detail-section">
                    <span class="detail-section-title text-danger">
                        ${diag.problemas.length} ${diag.problemas.length === 1 ? "conflito encontrado" : "conflitos encontrados"}
                    </span>
                    <div class="flex-col-gap-sm">
                        ${diag.problemas
                            .map(
                                (p) => `
                            <div class="problem-callout">
                                <div class="problem-callout-title">${rotuloRegraProblema(p.categoria)}</div>
                                <div class="problem-callout-desc">${escapar(p.detalhe)}</div>
                            </div>`
                            )
                            .join("")}
                    </div>
                </div>`;
        } else {
            secaoRestricoesHtml = `
                <div class="detail-section">
                    <span class="detail-section-title">Restrições</span>
                    <ul class="check-list">
                        ${diag.checks
                            .map(
                                (c) => `
                            <li class="check-list-item">
                                <span class="check-icon-wrap">${ICONS.check}</span>
                                <span>${c.rotulo}</span>
                            </li>`
                            )
                            .join("")}
                    </ul>
                </div>`;
        }

        body.innerHTML = `
            <div class="detail-section">
                <div class="detail-grid">
                    <span class="detail-label">Curso</span>
                    <span class="detail-value">${renderizarBadgesCurso(turma.curso, null, false, turma.codigo)}</span>

                    <span class="detail-label">Período</span>
                    <span class="detail-value">${renderizarBadgesPeriodo(turma.curso, turma.periodo, turma.codigo)}</span>

                    <span class="detail-label">Professor</span>
                    <span class="detail-value">${escapar((turma.professores || []).join(", ") || "Sem docente")}</span>

                    <span class="detail-label">Sala</span>
                    <span class="detail-value">${turma.sala ? escapar(nomeEspaco(turma.sala)) : "Não atribuída"}</span>

                    <span class="detail-label">Horário</span>
                    <span class="detail-value">${turma.slot ? `<span class="mono-num">${rotuloHorario(turma)}</span>` : "Sem horário"}</span>

                    <span class="detail-label">Estudantes</span>
                    <span class="detail-value"><span class="mono-num">${turma.alunos}</span> alunos</span>

                    <span class="detail-label">Ambiente</span>
                    <span class="detail-value">${turma.ambienteExigido}</span>
                    ${
                        turma.status === "EXTERNA_FIXA"
                            ? `<span class="detail-label">Origem</span>
                               <span class="detail-value externa-origin-wrap">
                                   <span class="course-badge is-externa" tabindex="0">EXTERNA_FIXA</span>
                                   <span class="externa-origin-hint">Reserva fixa de outro instituto</span>
                               </span>`
                            : ""
                    }
                </div>
            </div>

            <div class="divider-line"></div>

            ${secaoRestricoesHtml}
        `;

        footerEl.innerHTML = `
            <button type="button" class="btn btn-secondary" data-matrix-drawer-action="move-on-grid">
                ${appState.matriz.turmaEmMovimentoId === turma.id ? "Cancelar movimento" : "Mover na grade"}
            </button>
            <div class="flex-row-gap-sm">
                ${
                    diag.problemas.length > 0
                        ? `<button type="button" class="btn btn-primary" data-matrix-drawer-action="open-conflict">Resolver</button>`
                        : ""
                }
                <button type="button" class="btn ${diag.problemas.length > 0 ? "btn-secondary" : "btn-primary"}" data-matrix-drawer-action="edit">
                    Editar alocação
                </button>
            </div>
        `;
    }

    /* ==========================================================================
       3. CENTRAL DE CONFLITOS & PUBLICAÇÃO (#tela-conflitos)
       ========================================================================== */
    function renderizarConflitosEPublicacao() {
        const listContainer = document.getElementById("triage-list-items");
        const detailContainer = document.getElementById("triage-detail-content");
        const countHeader = document.getElementById("conflitos-header-count");

        if (!listContainer || !detailContainer) return;

        document.querySelectorAll(".shift-seg-btn[data-conflict-filter]").forEach((btn) => {
            const ativo = btn.getAttribute("data-conflict-filter") === appState.conflitos.filtro;
            btn.classList.toggle("is-active", ativo);
            btn.setAttribute("aria-pressed", String(ativo));
        });

        const todosConflitos = obterConflitosConsolidados(appState.dados);
        if (countHeader) {
            countHeader.innerHTML = `<span class="mono-num">${todosConflitos.length}</span> ${todosConflitos.length === 1 ? "conflito ativo" : "conflitos ativos"}`;
        }

        const filtro = appState.conflitos.filtro;
        const filtrados = todosConflitos.filter((c) => {
            if (filtro === "todos") return true;
            return c.tipos.includes(filtro);
        });

        if (filtrados.length > 0 && !filtrados.some((c) => c.id === appState.conflitos.conflitoSelecionadoId)) {
            appState.conflitos.conflitoSelecionadoId = filtrados[0].id;
        } else if (filtrados.length === 0) {
            appState.conflitos.conflitoSelecionadoId = null;
        }

        if (filtrados.length === 0) {
            listContainer.innerHTML = `<div class="empty-pane-note">Nenhum conflito encontrado para este filtro.</div>`;
        } else {
            listContainer.innerHTML = filtrados
                .map((c) => {
                    const isSelected = c.id === appState.conflitos.conflitoSelecionadoId;
                    const turma = appState.dados.turmas.find((t) => t.id === c.turmaId);
                    const diag = turma ? inspecionarTurma(appState.dados, turma) : { problemas: c.problemas };
                    const info = turma ? obterRotuloConflito(turma, diag) : { curtoHtml: escapar(c.problemas[0].categoria), resumoTooltip: c.resumoPrincipal };
                    const horarioMeta = turma && turma.slot ? `${escapar(nomeEspaco(turma.sala))} · ${rotuloHorario(turma)}` : c.resumoPrincipal;
                    return `
                    <button type="button" class="triage-row ${isSelected ? "is-selected" : ""}" data-select-conflict="${c.id}">
                        <div class="triage-row-top">
                            <span class="cell-mono">${c.codigo}</span>
                            <span class="event-conflict-badge" title="${escapar(info.resumoTooltip)}">${info.curtoHtml}</span>
                        </div>
                        <div class="triage-row-title">${escapar(c.disciplina)}</div>
                        <div class="triage-row-desc">${horarioMeta}</div>
                    </button>`;
                })
                .join("");
        }

        const selecionado = filtrados.find((c) => c.id === appState.conflitos.conflitoSelecionadoId);
        const todasTurmas = appState.dados.turmas;
        const alocadasCount = todasTurmas.filter((t) => Boolean(t.sala && t.slot)).length;
        const prontaParaPublicar = todosConflitos.length === 0 && alocadasCount === todasTurmas.length;

        let detalheConflitoHtml = "";
        if (selecionado) {
            const afetadasUnicas = [];
            const mapAfetadas = new Set();
            selecionado.problemas.forEach((p) => {
                p.afetadas.forEach((af) => {
                    if (!mapAfetadas.has(af.id)) {
                        mapAfetadas.add(af.id);
                        afetadasUnicas.push(af);
                    }
                });
            });

            detalheConflitoHtml = `
                <div class="conflict-detail-box">
                    <div>
                        <div class="cell-mono">${selecionado.codigo}</div>
                        <h2 class="view-title">${selecionado.codigo} · ${escapar(selecionado.disciplina)}</h2>
                    </div>

                    <div class="detail-section">
                        <span class="detail-section-title">Regras violadas</span>
                        <div class="flex-col-gap-sm">
                            ${selecionado.problemas
                                .map(
                                    (p) => `
                                <div class="problem-callout">
                                    <div class="problem-callout-title">${rotuloRegraProblema(p.categoria)}</div>
                                    <div class="problem-callout-desc">${escapar(p.detalhe)}</div>
                                </div>`
                                )
                                .join("")}
                        </div>
                    </div>

                    <div class="detail-section">
                        <span class="detail-section-title">Turmas afetadas</span>
                        <div class="flex-col-gap-xs">
                            ${afetadasUnicas
                                .map(
                                    (af) => `
                                <div>
                                    <span class="cell-mono">${af.codigo}</span> ·
                                    <span class="cell-primary">${escapar(af.disciplina)}</span>
                                    <span class="cell-muted">(<span class="mono-num">${rotuloHorario(af)}</span> · ${escapar(nomeEspaco(af.sala))})</span>
                                </div>`
                                )
                                .join("")}
                        </div>
                    </div>

                    <div class="detail-section">
                        <div class="flex-row-between">
                            <span class="detail-section-title">Alternativas do motor</span>
                            <button type="button" class="btn btn-secondary" data-motor-resolver="true">${selecionado.semSugestoes ? "Resolver via motor" : "Recalcular"}</button>
                        </div>
                        ${selecionado.alternativas.length === 0 ? `<p class="cell-muted">${selecionado.semSugestoes ? "Peça sugestões ao motor do servidor (horário + sala). Nada é gravado: a alternativa escolhida vai para o rascunho." : "O motor não encontrou alternativa para esta turma dentro do limite de busca. Ajuste à mão na grade."}</p>` : ""}
                        <div class="alternatives-list">
                            ${selecionado.alternativas
                                .map(
                                    (alt, idx) => `
                                <div class="alternative-row">
                                    <div class="flex-row-gap-sm">
                                        <span class="alt-num">${idx + 1}</span>
                                        <div>
                                            <div class="cell-primary">${escapar(alt.descricao)}</div>
                                            <div class="cell-muted">${escapar(alt.impacto)}</div>
                                        </div>
                                    </div>
                                    <button
                                        type="button"
                                        class="btn ${idx === 0 ? "btn-primary" : "btn-secondary"}"
                                        data-apply-alternative="${selecionado.id}"
                                        data-alt-index="${idx}"
                                    >
                                        Aplicar alternativa <span class="mono-num">${idx + 1}</span>
                                    </button>
                                </div>`
                                )
                                .join("")}
                        </div>
                    </div>
                </div>
            `;
        } else {
            detalheConflitoHtml = `
                <div class="conflict-detail-box">
                    <span class="status-pill is-valid">${todosConflitos.length ? 'Nenhum conflito para este filtro' : 'Sem conflitos ativos'}</span>
                    <p class="cell-muted">
                        ${todosConflitos.length ? 'Consulte as outras categorias para resolver as pendências.' : 'As alocações definidas passaram pela validação de docentes, espaços e capacidade.'}
                    </p>
                </div>
            `;
        }

        const pillEstadoHtml = appState.dados.publicada
            ? `<span class="status-pill is-valid">Publicada na sessão</span>`
            : prontaParaPublicar
            ? `<span class="status-pill is-valid">Pronta para publicação</span>`
            : `<span class="status-pill is-pending">Aguardando resolução de pendências</span>`;

        detailContainer.innerHTML = `
            ${detalheConflitoHtml}

            <div class="publication-bar" id="secao-publicacao-proposta">
                <div class="flex-col-gap-xs">
                    <div class="detail-section-title">Proposta <span class="mono-num">${appState.dados.semestre}</span></div>
                    <div>${pillEstadoHtml}</div>
                    <div class="cell-muted">
                        <span class="mono-num">${alocadasCount}/${todasTurmas.length}</span> turmas alocadas · <span class="mono-num">${todosConflitos.length}</span> ${todosConflitos.length === 1 ? 'conflito ativo' : 'conflitos ativos'}
                    </div>
                </div>
                <div class="flex-row-gap-sm">
                    <button
                        type="button"
                        class="btn ${prontaParaPublicar ? "btn-primary" : "btn-secondary"}"
                        data-action-publish="true" ${!prontaParaPublicar || appState.dados.publicada ? 'disabled' : ''}
                    >
                        ${appState.dados.publicada ? "Grade publicada" : "Publicar grade"}
                    </button>
                </div>
            </div>
        `;
    }

    /* ==========================================================================
       4. ESPAÇOS FÍSICOS (#tela-espacos)
       ========================================================================== */
    function renderizarEspacos() {
        const tbody = document.getElementById("espacos-tbody");
        if (!tbody) return;

        document.querySelectorAll(".shift-seg-btn[data-espacos-tipo]").forEach((btn) => {
            const ativo = btn.getAttribute("data-espacos-tipo") === appState.espacos.tipo;
            btn.classList.toggle("is-active", ativo);
            btn.setAttribute("aria-pressed", String(ativo));
        });

        document.querySelectorAll(".shift-seg-btn[data-espacos-status]").forEach((btn) => {
            const ativo = btn.getAttribute("data-espacos-status") === appState.espacos.status;
            btn.classList.toggle("is-active", ativo);
            btn.setAttribute("aria-pressed", String(ativo));
        });

        const { busca, tipo, status, ordemColuna, ordemDirecao, espacoSelecionadoId } = appState.espacos;
        const termo = busca.trim().toLowerCase();

        atualizarCabecalhosOrdenacao("espacos", ordemColuna || "espaco", ordemDirecao || "asc");

        const filtrados = ordenarListaEspacos(
            appState.dados.espacos.filter((e) => {
                const bateBusca = !termo || e.nome.toLowerCase().includes(termo) || e.codigo.toLowerCase().includes(termo) || e.equipamentos.join(" ").toLowerCase().includes(termo);
                const bateTipo = tipo === "todos" || e.tipo === tipo;
                const bateStatus = status === "todos" || e.status === status;
                return bateBusca && bateTipo && bateStatus;
            }),
            ordemColuna || "espaco",
            ordemDirecao || "asc"
        );

        tbody.innerHTML = filtrados
            .map((e) => {
                const isSelected = e.id === espacoSelecionadoId;
                const pillClass = e.status === "Disponível" ? "is-valid" : e.status === "Manutenção" ? "is-pending" : "is-conflict";
                return `
                <tr tabindex="0" aria-selected="${isSelected}" class="is-interactive ${isSelected ? "is-selected" : ""}" data-row-espaco="${escapar(e.id)}">
                    <td>
                        <div class="cell-primary">${escapar(e.nome)}</div>
                        <div class="cell-mono">${escapar(e.codigo)}</div>
                    </td>
                    <td>${escapar(e.tipo)}</td>
                    <td><span class="mono-num">${e.capacidade}</span> lug.</td>
                    <td class="cell-muted">${escapar(e.equipamentos.join(", "))}</td>
                    <td>
                        <span class="status-pill ${pillClass}">${escapar(e.status)}</span>
                    </td>
                </tr>`;
            })
            .join("");

        if (!filtrados.length) tbody.innerHTML = '<tr><td colspan="5" class="empty-pane-note">Nenhum espaço encontrado.</td></tr>';
        if (!filtrados.some((e) => e.id === appState.espacos.espacoSelecionadoId)) appState.espacos.espacoSelecionadoId = null;
        renderizarDrawerEspaco();
    }

    function renderizarDrawerEspaco() {
        const drawer = document.getElementById("drawer-espacos");
        const titleEl = document.getElementById("drawer-espacos-title");
        const subEl = document.getElementById("drawer-espacos-subtitle");
        const body = document.getElementById("drawer-espacos-body");
        const footer = document.getElementById("drawer-espacos-footer");

        if (!drawer || !body) return;

        if (appState.espacos.criandoNovo) {
            drawer.classList.add("is-open");
            titleEl.textContent = "Novo espaço físico";
            subEl.textContent = "Cadastro de sala ou laboratório do IC";
            body.innerHTML = montarFormularioEspaco({
                nome: "",
                codigo: "IC-",
                tipo: "Sala",
                capacidade: 40,
                pcs: 0,
                equipamentos: ["Projetor", "Ar-condicionado"],
                status: "Disponível",
                observacao: ""
            });
            footer.innerHTML = `
                <button type="button" class="btn btn-ghost" data-espaco-drawer="cancel">Cancelar</button>
                <button type="button" class="btn btn-primary" data-espaco-drawer="save">Criar espaço</button>
            `;
            return;
        }

        const esp = appState.dados.espacos.find((e) => e.id === appState.espacos.espacoSelecionadoId);
        if (!esp) {
            drawer.classList.remove("is-open");
            return;
        }

        drawer.classList.add("is-open");
        titleEl.textContent = esp.nome;
        subEl.textContent = `${esp.codigo} · ${esp.tipo}`;

        if (appState.espacos.modoEdicao) {
            body.innerHTML = montarFormularioEspaco(esp);
            footer.innerHTML = `
                <button type="button" class="btn btn-ghost" data-espaco-drawer="cancel">Cancelar</button>
                <button type="button" class="btn btn-primary" data-espaco-drawer="save">Salvar alterações</button>
            `;
            return;
        }

        const turmasNaSala = appState.dados.turmas.filter((t) => t.sala === esp.id);
        const pillClass = esp.status === "Disponível" ? "is-valid" : esp.status === "Manutenção" ? "is-pending" : "is-conflict";

        body.innerHTML = `
            <div class="detail-section">
                <span class="detail-section-title">Identificação</span>
                <div class="detail-grid">
                    <span class="detail-label">Nome</span>
                    <span class="detail-value">${escapar(esp.nome)}</span>
                    <span class="detail-label">Código</span>
                    <span class="detail-value cell-mono">${escapar(esp.codigo)}</span>
                    <span class="detail-label">Tipo</span>
                    <span class="detail-value">${escapar(esp.tipo)}</span>
                </div>
            </div>

            <div class="detail-section">
                <span class="detail-section-title">Capacidade</span>
                <div class="detail-grid">
                    <span class="detail-label">Estudantes</span>
                    <span class="detail-value"><span class="mono-num">${esp.capacidade}</span> lugares</span>
                    <span class="detail-label">Computadores</span>
                    <span class="detail-value"><span class="mono-num">${esp.pcs}</span> PCs</span>
                </div>
            </div>

            <div class="detail-section">
                <span class="detail-section-title">Equipamentos</span>
                <div class="cell-muted">${esp.equipamentos.map(escapar).join(" · ") || "Nenhum recurso listado"}</div>
            </div>

            <div class="detail-section">
                <span class="detail-section-title">Status operacional</span>
                <div><span class="status-pill ${pillClass}">${escapar(esp.status)}</span></div>
                <div class="cell-muted">${escapar(esp.observacao)}</div>
            </div>

            <div class="detail-section">
                <span class="detail-section-title">Turmas alocadas (<span class="mono-num">${turmasNaSala.length}</span>)</span>
                ${
                    turmasNaSala.length === 0
                        ? `<div class="cell-muted">Nenhuma turma posicionada neste espaço.</div>`
                        : `<div class="flex-col-gap-xs">
                            ${turmasNaSala
                                .map(
                                    (t) =>
                                        `<div><span class="cell-mono">${escapar(t.codigo)}</span> · ${escapar(t.disciplina)} <span class="cell-muted">(<span class="mono-num">${rotuloHorario(t)}</span>)</span></div>`
                                )
                                .join("")}
                        </div>`
                }
            </div>
        `;

        footer.innerHTML = `
            <button type="button" class="btn btn-secondary" data-espaco-drawer="view-grid">Ver na grade</button>
            <button type="button" class="btn btn-primary" data-espaco-drawer="edit">Editar espaço</button>
        `;
    }

    function montarFormularioEspaco(esp) {
        return `
            <form id="form-espaco" class="form-stack">
                <div class="form-group">
                    <label class="form-label" for="inp-esp-nome">Nome do espaço</label>
                    <input type="text" id="inp-esp-nome" class="control-input" value="${escapar(esp.nome)}" required>
                </div>
                <div class="form-group">
                    <label class="form-label" for="inp-esp-codigo">Código</label>
                    <input type="text" id="inp-esp-codigo" class="control-input" value="${escapar(esp.codigo)}" required>
                </div>
                <div class="form-group">
                    <label class="form-label" for="inp-esp-tipo">Tipo</label>
                    <select id="inp-esp-tipo" class="control-select">
                        <option value="Laboratório" ${esp.tipo === "Laboratório" ? "selected" : ""}>Laboratório</option>
                        <option value="Sala" ${esp.tipo === "Sala" ? "selected" : ""}>Sala</option>
                        <option value="Auditório" ${esp.tipo === "Auditório" ? "selected" : ""}>Auditório</option>
                    </select>
                </div>
                <div class="form-group">
                    <label class="form-label" for="inp-esp-cap">Capacidade máxima</label>
                    <input type="number" id="inp-esp-cap" class="control-input" value="${esp.capacidade}" min="1" max="300">
                </div>
                <div class="form-group">
                    <label class="form-label" for="inp-esp-pcs">Quantidade de PCs</label>
                    <input type="number" id="inp-esp-pcs" class="control-input" value="${esp.pcs}" min="0" max="200">
                </div>
                <div class="form-group">
                    <label class="form-label" for="inp-esp-equip">Equipamentos (separados por vírgula)</label>
                    <input type="text" id="inp-esp-equip" class="control-input" value="${escapar(esp.equipamentos.join(", "))}">
                </div>
                <div class="form-group">
                    <label class="form-label" for="inp-esp-status">Status operacional</label>
                    <select id="inp-esp-status" class="control-select">
                        <option value="Disponível" ${esp.status === "Disponível" ? "selected" : ""}>Disponível</option>
                        <option value="Manutenção" ${esp.status === "Manutenção" ? "selected" : ""}>Manutenção</option>
                    </select>
                </div>
                <div class="form-group">
                    <label class="form-label" for="inp-esp-obs">Observação</label>
                    <input type="text" id="inp-esp-obs" class="control-input" value="${escapar(esp.observacao || "")}" placeholder="Ex.: Pool de salas do IC">
                </div>
            </form>
        `;
    }

    /* ==========================================================================
       5. TURMAS & DISCIPLINAS (#tela-turmas)
       ========================================================================== */
    function renderizarChipsFiltrosTurmas() {
        const chipsEl = document.getElementById("turmas-active-chips");
        const filtrosBtn = document.getElementById("turmas-filters-btn");
        const filtrosCount = document.getElementById("turmas-filters-count");
        const popoverEl = document.getElementById("turmas-filters-popover");

        const { curso, periodo, ambiente, filtrosAbertos } = appState.turmas;
        const ativos = [curso, periodo, ambiente].filter((v) => v !== "todos").length;

        if (filtrosBtn) {
            filtrosBtn.classList.toggle("has-active", ativos > 0);
            filtrosBtn.setAttribute("aria-expanded", String(Boolean(filtrosAbertos)));
        }
        if (filtrosCount) {
            filtrosCount.textContent = ativos;
            filtrosCount.hidden = ativos === 0;
        }
        if (popoverEl) {
            popoverEl.classList.toggle("is-open", Boolean(filtrosAbertos));
        }

        if (!chipsEl) return;
        const itens = [];
        if (curso !== "todos") itens.push({ chave: "curso", rotulo: "Curso", valor: curso });
        if (periodo !== "todos") itens.push({ chave: "periodo", rotulo: "Período", valor: periodo });
        if (ambiente !== "todos") itens.push({ chave: "ambiente", rotulo: "Ambiente", valor: ambiente });

        if (itens.length === 0) {
            chipsEl.hidden = true;
            chipsEl.innerHTML = "";
            return;
        }

        chipsEl.hidden = false;
        chipsEl.innerHTML = `
            ${itens
                .map(
                    (it) => `
                <button type="button" class="filter-chip" data-remove-turmas-filter="${it.chave}" aria-label="Remover filtro ${it.rotulo}">
                    <span class="filter-chip-label">${it.rotulo}:</span>
                    <span>${escapar(it.valor)}</span>
                    <span class="filter-chip-close" aria-hidden="true">×</span>
                </button>`
                )
                .join("")}
            <button type="button" class="chips-clear-btn" data-clear-turmas-filters="true">Limpar filtros</button>
        `;
    }

    function renderizarTurmas() {
        const tbody = document.getElementById("turmas-tbody");
        const countEl = document.getElementById("turmas-total-count");
        if (!tbody) return;

        document.querySelectorAll(".shift-seg-btn[data-turmas-status]").forEach((btn) => {
            const ativo = btn.getAttribute("data-turmas-status") === appState.turmas.status;
            btn.classList.toggle("is-active", ativo);
            btn.setAttribute("aria-pressed", String(ativo));
        });

        const { busca, curso, periodo, status, ambiente, ordemColuna, ordemDirecao, turmaSelecionadaId } = appState.turmas;
        const selCurso = document.getElementById("turmas-filter-curso");
        const selPeriodo = document.getElementById("turmas-filter-periodo");
        const selAmb = document.getElementById("turmas-filter-ambiente");
        if (selCurso) selCurso.value = curso;
        if (selPeriodo) selPeriodo.value = periodo;
        if (selAmb) selAmb.value = ambiente;

        renderizarChipsFiltrosTurmas();
        atualizarCabecalhosOrdenacao("turmas", ordemColuna || "codigo", ordemDirecao || "asc");

        const termo = busca.trim().toLowerCase();

        const filtradas = ordenarListaTurmas(
            appState.dados.turmas.filter((t) => {
                const diag = inspecionarTurma(appState.dados, t);
                const estadoTurma = !diag.alocada ? "pendente" : diag.problemas.length > 0 ? "conflito" : "alocada";
                const docentes = (t.professores && t.professores.length ? t.professores : [t.professor])
                    .flatMap((id) => [id, nomeCompletoProfessor(id)]);

                const bateBusca =
                    !termo ||
                    t.codigo.toLowerCase().includes(termo) ||
                    t.disciplina.toLowerCase().includes(termo) ||
                    docentes.some((d) => String(d).toLowerCase().includes(termo));
                const bateCurso = curso === "todos" || cursosDe(t).includes(curso);
                const batePeriodo = bateFiltroPeriodo(t, curso, periodo);
                const bateStatus = status === "todos" || estadoTurma === status;
                const bateAmb = ambiente === "todos" || t.ambienteExigido === ambiente;

                return bateBusca && bateCurso && batePeriodo && bateStatus && bateAmb;
            }),
            ordemColuna || "codigo",
            ordemDirecao || "asc"
        );

        if (countEl) countEl.textContent = filtradas.length;

        tbody.innerHTML = filtradas
            .map((t) => {
                const diag = inspecionarTurma(appState.dados, t);
                const isSelected = t.id === turmaSelecionadaId;

                let statusHtml = `${escapar(nomeEspaco(t.sala))} · <span class="mono-num">${rotuloHorario(t)}</span>`;
                if (!diag.alocada) {
                    statusHtml = `<span class="status-pill is-pending">Sem sala</span>`;
                } else if (diag.problemas.length > 0) {
                    const info = obterRotuloConflito(t, diag);
                    statusHtml = `<span class="event-conflict-badge" title="${escapar(info.resumoTooltip)}">${info.curtoHtml}</span> <span class="cell-muted">${escapar(nomeEspaco(t.sala))}</span>`;
                }

                const ambienteHtml = `<span class="cell-muted">${escapar(t.ambienteExigido)}</span>`;

                return `
                <tr tabindex="0" aria-selected="${isSelected}" class="is-interactive ${isSelected ? "is-selected" : ""}" data-row-turma="${escapar(t.id)}">
                    <td class="cell-mono">${escapar(t.codigo)}</td>
                    <td class="cell-primary">${escapar(t.disciplina)}</td>
                    <td class="mono-num">${escapar(t.turma)}</td>
                    <td>${renderizarBadgesCurso(t.curso, t.periodo, true, t.codigo)}${t.status === "EXTERNA_FIXA" ? ` <span class="course-badge is-externa" title="Reserva externa fixa de outro instituto">EXTERNA</span>` : ""}</td>
                    <td>${escapar(rotuloDocentes(t))}</td>
                    <td class="mono-num">${t.alunos}</td>
                    <td>${ambienteHtml}</td>
                    <td>${statusHtml}</td>
                </tr>`;
            })
            .join("");

        if (!filtradas.length) tbody.innerHTML = '<tr><td colspan="8" class="empty-pane-note">Nenhuma turma encontrada.</td></tr>';
        if (!filtradas.some((t) => t.id === appState.turmas.turmaSelecionadaId)) appState.turmas.turmaSelecionadaId = null;
        renderizarDrawerTurma();
    }

    function montarFormularioTurma(turma, ehNova = false) {
        const cursosAtuais = new Set(cursosDe(turma));
        if (cursosAtuais.size === 0) cursosAtuais.add("CC");
        const periodosOpcoes = ["1º", "2º", "3º", "4º", "5º", "6º", "7º", "8º", "9º", "10º", "Eletiva"];
        const periodosMapa = periodosPorCursoDe(turma.curso, turma.periodo, turma.codigo);
        const cursosConfig = [
            { id: "CC", cls: "is-cc" },
            { id: "EC", cls: "is-ec" },
            { id: "IA", cls: "is-ia" },
        ];
        const linhasCursosHtml = cursosConfig
            .map(({ id, cls }) => {
                const marcado = cursosAtuais.has(id);
                const perCurso = periodosMapa[id] || "Eletiva";
                const opcoesHtml = periodosOpcoes
                    .map(
                        (per) =>
                            `<option value="${per}" ${perCurso === per ? "selected" : ""}>${
                                per === "Eletiva" ? `Eletiva (${id})` : `${per} Período · Obrigatória (${id})`
                            }</option>`
                    )
                    .join("");
                return `
                    <div class="course-periodo-row">
                        <label class="radio-option">
                            <input type="checkbox" name="inp-turma-cursos" value="${id}" ${marcado ? "checked" : ""}>
                            <span class="course-badge ${cls}">${id}</span>
                        </label>
                        <select id="inp-turma-periodo-${id}" class="control-select" data-periodo-curso="${id}" aria-label="Período curricular para ${id}" ${marcado ? "" : "disabled"}>
                            ${opcoesHtml}
                        </select>
                    </div>`;
            })
            .join("");

        const profOptions = [
            `<option value="">— Selecione um docente —</option>`,
            ...appState.dados.professores.map(
                (p) => `<option value="${escapar(p.id)}" ${turma.professor === p.id ? "selected" : ""}>${escapar(p.nome)}</option>`
            ),
        ].join("");

        return `
            <form id="form-turma" class="form-stack">
                ${
                    ehNova
                        ? `
                    <div class="form-group">
                        <label class="form-label" for="inp-turma-codigo">Código da disciplina</label>
                        <input type="text" id="inp-turma-codigo" class="control-input mono-num" value="${escapar(turma.codigo || "")}" placeholder="Ex.: COMP399 ou ECOM041" required>
                    </div>
                    <div class="form-group">
                        <label class="form-label" for="inp-turma-codturma">Turma</label>
                        <input type="text" id="inp-turma-codturma" class="control-input mono-num" value="${escapar(turma.turma || "01")}" placeholder="Ex.: 01" required>
                    </div>`
                        : ""
                }
                <div class="form-group">
                    <label class="form-label" for="inp-turma-disc">Disciplina</label>
                    <input type="text" id="inp-turma-disc" class="control-input" value="${escapar(turma.disciplina || "")}" placeholder="Ex.: Sistemas Distribuídos" required>
                </div>
                <div class="form-group">
                    <span class="form-label">Curso(s) e período curricular / obrigatoriedade por curso</span>
                    <div class="course-periodo-list">
                        ${linhasCursosHtml}
                    </div>
                </div>
                <div class="form-group">
                    <label class="form-label" for="inp-turma-prof">Professor responsável</label>
                    <select id="inp-turma-prof" class="control-select">${profOptions}</select>
                </div>
                <div class="form-group">
                    <label class="form-label" for="inp-turma-alunos">Quantidade de estudantes</label>
                    <input type="number" id="inp-turma-alunos" class="control-input" value="${turma.alunos || 40}" min="1" max="200">
                </div>
                <div class="form-group">
                    <label class="form-label" for="inp-turma-horario">Horário SIGAA${ehNova ? " (opcional)" : ""}</label>
                    <input type="text" id="inp-turma-horario" class="control-input mono-num" value="${escapar(turma.horario || "")}" placeholder="Ex.: 35M34 ou 24T12">
                </div>
                <div class="form-group">
                    <label class="form-label" for="inp-turma-amb">Ambiente exigido</label>
                    <select id="inp-turma-amb" class="control-select">
                        <option value="Laboratório" ${turma.ambienteExigido === "Laboratório" ? "selected" : ""}>Laboratório</option>
                        <option value="Sala" ${turma.ambienteExigido !== "Laboratório" && turma.ambienteExigido !== "Auditório" ? "selected" : ""}>Sala</option>
                        <option value="Auditório" ${turma.ambienteExigido === "Auditório" ? "selected" : ""}>Auditório</option>
                    </select>
                </div>
                <div class="form-group">
                    <label class="radio-option">
                        <input type="checkbox" id="inp-turma-formato" ${turma.permitirMudarFormato ? "checked" : ""}>
                        <span>Permitir que o motor mude o formato dos blocos (ex.: 2+2 → 4 num dia)</span>
                    </label>
                </div>
            </form>
        `;
    }

    function renderizarDrawerTurma() {
        const drawer = document.getElementById("drawer-turmas");
        const titleEl = document.getElementById("drawer-turmas-title");
        const subEl = document.getElementById("drawer-turmas-subtitle");
        const body = document.getElementById("drawer-turmas-body");
        const footer = document.getElementById("drawer-turmas-footer");

        if (!drawer || !body) return;

        if (appState.turmas.criandoNovo) {
            drawer.classList.add("is-open");
            titleEl.textContent = "Nova turma";
            subEl.textContent = `Oferta ${appState.dados.semestre || "2026.2"}`;
            body.innerHTML = montarFormularioTurma({
                codigo: "",
                disciplina: "",
                turma: "01",
                curso: "CC",
                periodo: "1º",
                professor: appState.dados.professores[0]?.id || "",
                alunos: 40,
                ambienteExigido: "Sala",
                horario: "",
                permitirMudarFormato: false,
            }, true);
            footer.innerHTML = `
                <button type="button" class="btn btn-ghost" data-turma-drawer="cancel">Cancelar</button>
                <button type="button" class="btn btn-primary" data-turma-drawer="save">Criar turma</button>
            `;
            return;
        }

        const turma = appState.dados.turmas.find((t) => t.id === appState.turmas.turmaSelecionadaId);
        if (!turma) {
            drawer.classList.remove("is-open");
            return;
        }

        drawer.classList.add("is-open");
        titleEl.textContent = turma.disciplina;
        subEl.textContent = `${turma.codigo} · Turma ${turma.turma}`;

        if (appState.turmas.modoEdicao) {
            body.innerHTML = montarFormularioTurma(turma, false);
            footer.innerHTML = `
                <button type="button" class="btn btn-ghost" data-turma-drawer="cancel">Cancelar</button>
                <button type="button" class="btn btn-primary" data-turma-drawer="save">Salvar</button>
            `;
            return;
        }

        const diag = inspecionarTurma(appState.dados, turma);

        body.innerHTML = `
            <div class="detail-section">
                <span class="detail-section-title">Oferta</span>
                <div class="detail-grid">
                    <span class="detail-label">Código</span>
                    <span class="detail-value cell-mono">${escapar(turma.codigo)}</span>
                    <span class="detail-label">Curso</span>
                    <span class="detail-value">${renderizarBadgesCurso(turma.curso, null, false, turma.codigo)}</span>
                    <span class="detail-label">Período</span>
                    <span class="detail-value">${renderizarBadgesPeriodo(turma.curso, turma.periodo, turma.codigo)}</span>
                    <span class="detail-label">Professor</span>
                    <span class="detail-value">${escapar((turma.professores || []).join(", ") || "Sem docente")}</span>
                    <span class="detail-label">Estudantes</span>
                    <span class="detail-value"><span class="mono-num">${turma.alunos}</span> matriculados</span>
                    <span class="detail-label">Ambiente</span>
                    <span class="detail-value">${escapar(turma.ambienteExigido)}</span>
                </div>
            </div>

            <div class="detail-section">
                <span class="detail-section-title">Alocação na grade</span>
                <div class="detail-grid">
                    <span class="detail-label">Sala</span>
                    <span class="detail-value">${turma.sala ? escapar(nomeEspaco(turma.sala)) : "Sem sala"}</span>
                    <span class="detail-label">Horário</span>
                    <span class="detail-value">${turma.slot ? `<span class="mono-num">${rotuloHorario(turma)}</span>` : "Pendente"}</span>
                </div>
            </div>

            <div class="detail-section">
                <span class="detail-section-title">Validação</span>
                ${
                    !diag.alocada
                        ? `<span class="status-pill is-pending">Aguardando alocação na grade</span>`
                        : diag.problemas.length > 0
                        ? diag.problemas
                              .map(
                                  (p) => `
                            <div class="problem-callout">
                                <div class="problem-callout-title">${rotuloRegraProblema(p.categoria)}</div>
                                <div class="problem-callout-desc">${escapar(p.detalhe)}</div>
                            </div>`
                              )
                              .join("")
                        : `<span class="status-pill is-valid">Todas as restrições atendidas</span>`
                }
            </div>
        `;

        footer.innerHTML = `
            <button type="button" class="btn btn-secondary" data-turma-drawer="open-in-matrix">
                ${diag.alocada ? "Inspecionar na grade" : "Alocar na grade"}
            </button>
            <div class="flex-row-gap-sm">
                ${turma.status !== "EXTERNA_FIXA" ? `<button type="button" class="btn btn-danger" data-turma-drawer="delete">Excluir</button>` : ""}
                <button type="button" class="btn btn-primary" data-turma-drawer="edit">Editar turma</button>
            </div>
        `;
    }

    /* ==========================================================================
       6. PROFESSORES & DISPONIBILIDADE (#tela-professores)
       ========================================================================== */
    function renderizarProfessores() {
        const tbody = document.getElementById("professores-tbody");
        const countEl = document.getElementById("professores-total-count");
        if (!tbody) return;

        document.querySelectorAll(".shift-seg-btn[data-prof-status]").forEach((btn) => {
            const ativo = btn.getAttribute("data-prof-status") === appState.professores.status;
            btn.classList.toggle("is-active", ativo);
            btn.setAttribute("aria-pressed", String(ativo));
        });

        const { busca, status, ordemColuna, ordemDirecao, professorSelecionadoId } = appState.professores;
        const termo = busca.trim().toLowerCase();

        atualizarCabecalhosOrdenacao("professores", ordemColuna || "nome", ordemDirecao || "asc");

        const linhas = ordenarListaProfessores(
            appState.dados.professores.filter((p) => {
                const turmasProf = appState.dados.turmas.filter((t) => (t.professores || []).includes(p.id));
                const temConflito = turmasProf.some((t) => inspecionarTurma(appState.dados, t).problemas.some((pr) => pr.tipo === "docente"));
                const estado = temConflito ? "conflito" : "regular";

                const bateBusca = HELPERS.filtrarProfessorPorTermo(p, termo);
                const bateStatus = status === "todos" || estado === status;
                return bateBusca && bateStatus;
            }),
            ordemColuna || "nome",
            ordemDirecao || "asc"
        );

        if (countEl) {
            countEl.innerHTML = `<span class="mono-num">${linhas.length}</span> ${linhas.length === 1 ? "docente" : "docentes"}`;
        }

        tbody.innerHTML = linhas
            .map((p) => {
                const turmasProf = appState.dados.turmas.filter((t) => (t.professores || []).includes(p.id));
                const carga = window.SATIC_DATA.calcularCargaDocente(appState.dados, p.id);
                const problemasDocentes = turmasProf.flatMap((t) =>
                    inspecionarTurma(appState.dados, t).problemas.filter((pr) => pr.tipo === "docente")
                );
                const temChoque = problemasDocentes.some((pr) => pr.categoria === "Professor");
                const temIndisp = problemasDocentes.some((pr) => pr.categoria === "Disponibilidade");
                const isSelected = p.id === professorSelecionadoId;

                const statusBadge = temChoque
                    ? `<span class="status-pill is-conflict">Choque docente</span>`
                    : temIndisp
                    ? `<span class="status-pill is-conflict">Indisponível</span>`
                    : `<span class="status-pill is-valid">Regular</span>`;

                return `
                <tr tabindex="0" aria-selected="${isSelected}" class="is-interactive ${isSelected ? "is-selected" : ""}" data-row-professor="${escapar(p.id)}">
                    <td class="cell-primary">${escapar(p.nome)}</td>
                    <td class="cell-mono">${escapar(p.siape)}</td>
                    <td class="cell-muted">${escapar(p.regime)}</td>
                    <td class="mono-num">${carga} aulas/sem</td>
                    <td class="mono-num">${turmasProf.length}</td>
                    <td>${statusBadge}</td>
                </tr>`;
            })
            .join("");

        if (!linhas.length) tbody.innerHTML = '<tr><td colspan="6" class="empty-pane-note">Nenhum professor encontrado.</td></tr>';
        if (!linhas.some((p) => p.id === appState.professores.professorSelecionadoId)) appState.professores.professorSelecionadoId = null;

        renderizarDrawerProfessor();
    }

    function detalheDisponibilidade(prof, turmas) {
        const chave = appState.professores.slotSelecionado;
        if (!chave) return '';
        const [dia, slot] = chave.split(':');
        const aulas = turmas.filter((t) => t.sala && ocupa(t, dia, slot));
        if (!aulas.length) return '';
        return `<div class="detail-section availability-detail">
            <span class="detail-section-title">${escapar(dia)} · ${escapar(slot)}</span>
            ${aulas.map((t) => `<div>${escapar(t.disciplina)} · <span class="cell-mono">${escapar(t.codigo)}</span></div>`).join('')}
            <div class="flex-row-between"><span class="cell-muted">Disponibilidade: ${escapar(prof.disponibilidade[chave] || 'disponivel')}</span>
            <button type="button" class="btn btn-secondary" data-toggle-prof-avail="${escapar(prof.id)}" data-avail-key="${escapar(chave)}">Alternar</button></div>
            </div>`;
    }

    function renderizarDrawerProfessor() {
        const drawer = document.getElementById("drawer-professores");
        const titleEl = document.getElementById("drawer-professores-title");
        const subEl = document.getElementById("drawer-professores-subtitle");
        const body = document.getElementById("drawer-professores-body");
        const footer = document.getElementById("drawer-professores-footer");

        if (!drawer || !body) return;

        const prof = appState.dados.professores.find((p) => p.id === appState.professores.professorSelecionadoId);

        if (appState.professores.criandoNovo || (appState.professores.modoEdicao && prof)) {
            const editando = !appState.professores.criandoNovo && Boolean(prof);
            const regimeAtual = editando ? (prof.regime || "DE") : "DE";
            const cargaMaxAtual = editando ? (prof.cargaMax ?? 16) : 16;
            drawer.classList.add("is-open");
            titleEl.textContent = editando ? "Editar docente" : "Novo docente";
            subEl.innerHTML = editando
                ? `SIAPE <span class="mono-num">${escapar(prof.siape)}</span>`
                : "Cadastro no banco de dados";
            body.innerHTML = `
                <form id="form-professor" class="form-stack">
                    <div class="form-group">
                        <label class="form-label" for="inp-prof-nome">Nome completo</label>
                        <input type="text" id="inp-prof-nome" class="control-input" value="${editando ? escapar(prof.nome) : ""}" placeholder="Ex.: Maria Cristina Tenório" required>
                    </div>
                    <div class="form-group">
                        <label class="form-label" for="inp-prof-siape">Matrícula SIAPE</label>
                        <input type="text" id="inp-prof-siape" class="control-input mono-num" value="${editando ? escapar(prof.siape) : ""}" placeholder="Ex.: 2026101" ${editando ? "readonly" : ""} required>
                    </div>
                    <div class="form-group">
                        <label class="form-label" for="inp-prof-regime">Regime de trabalho</label>
                        <select id="inp-prof-regime" class="control-select">
                            <option value="DE" ${regimeAtual === "DE" ? "selected" : ""}>Dedicação Exclusiva (DE)</option>
                            <option value="40h" ${regimeAtual === "40h" ? "selected" : ""}>40h Semanais</option>
                            <option value="20h" ${regimeAtual === "20h" ? "selected" : ""}>20h Semanais</option>
                        </select>
                    </div>
                    <div class="form-group">
                        <label class="form-label" for="inp-prof-carga">Carga máxima semanal (aulas de 50 min)</label>
                        <input type="number" id="inp-prof-carga" class="control-input" value="${cargaMaxAtual}" min="1" max="40">
                    </div>
                </form>
            `;
            if (footer) {
                footer.innerHTML = `
                    <button type="button" class="btn btn-ghost" data-prof-drawer="cancel">Cancelar</button>
                    <button type="button" class="btn btn-primary" data-prof-drawer="save">${editando ? "Salvar alterações" : "Criar docente"}</button>
                `;
            }
            return;
        }

        if (footer) footer.innerHTML = "";
        if (!prof) {
            drawer.classList.remove("is-open");
            return;
        }

        drawer.classList.add("is-open");
        const turmasProf = appState.dados.turmas.filter((t) => (t.professores || []).includes(prof.id));
        const carga = window.SATIC_DATA.calcularCargaDocente(appState.dados, prof.id);

        titleEl.textContent = prof.nome;
        subEl.innerHTML = `SIAPE <span class="mono-num">${escapar(prof.siape)}</span> · ${escapar(prof.regime)} · <span class="mono-num">${carga} aulas/sem</span>`;

        const linhasMatrizHtml = SLOTS_INSTITUCIONAIS.map((slot) => {
            const cols = DIAS_SEMANA.map((dia) => {
                const chave = `${dia.id}:${slot.id}`;
                const estadoDisp = prof.disponibilidade[chave] || "disponivel";

                const aulasSlot = turmasProf.filter((t) => t.sala && ocupa(t, dia.id, slot.id));
                let rotulo = "Disp.";
                let classeEstado = "";

                if (aulasSlot.length > 1) {
                    rotulo = "Ocup.";
                    classeEstado = "is-occupied has-conflict";
                } else if (aulasSlot.length === 1) {
                    rotulo = "Ocup.";
                    classeEstado = estadoDisp === "indisponivel" ? "is-occupied has-conflict" : "is-occupied";
                } else if (estadoDisp === "preferencial") {
                    rotulo = "Pref.";
                    classeEstado = "is-preferred";
                } else if (estadoDisp === "indisponivel") {
                    rotulo = "Indisp.";
                    classeEstado = "is-unavailable";
                }

                return `
                <td>
                    <button
                        type="button"
                        class="avail-cell-btn ${classeEstado}" data-inspect-prof-avail="${aulasSlot.length ? escapar(chave) : ''}"
                        data-toggle-prof-avail="${escapar(prof.id)}"
                        data-avail-key="${escapar(chave)}"
                        title="${escapar(aulasSlot.length ? aulasSlot.map((a) => `${a.disciplina} · ${a.codigo}`).join('; ') : 'Alternar disponibilidade')} · ${escapar(dia.nome)} ${escapar(slot.id)}" aria-label="${escapar(dia.nome)} ${escapar(slot.id)}: ${rotulo}"
                    >
                        ${rotulo}
                    </button>
                </td>`;
            }).join("");

            return `
            <tr>
                <th scope="row" class="avail-slot-col">${slot.id}</th>
                ${cols}
            </tr>`;
        }).join("");

        body.innerHTML = `
            <div class="detail-section">
                <div class="flex-row-between">
                    <span class="detail-section-title">Disponibilidade semanal</span>
                    <span class="cell-muted">Clique para alternar</span>
                </div>
                ${detalheDisponibilidade(prof, turmasProf)}
                <table class="availability-grid" aria-label="Disponibilidade semanal">
                    <thead>
                        <tr>
                            <th scope="col">Slot</th>
                            <th scope="col">SEG</th>
                            <th scope="col">TER</th>
                            <th scope="col">QUA</th>
                            <th scope="col">QUI</th>
                            <th scope="col">SEX</th>
                            <th scope="col">SAB</th>
                        </tr>
                    </thead>
                    <tbody>
                        ${linhasMatrizHtml}
                    </tbody>
                </table>
                <div class="avail-legend-row">
                    <span><strong>Pref.</strong> Preferencial</span>
                    <span><strong>Disp.</strong> Disponível</span>
                    <span><strong>Indisp.</strong> Indisponível</span>
                </div>
            </div>

            <div class="detail-section">
                <span class="detail-section-title">Turmas atribuídas (<span class="mono-num">${turmasProf.length}</span>)</span>
                <div class="flex-col-gap-xs">
                    ${turmasProf
                        .map(
                            (t) => `
                        <div class="assigned-class-pill">
                            <span><strong class="cell-mono">${escapar(t.codigo)}</strong> · ${escapar(t.disciplina)}</span>
                            <span class="cell-muted">${t.slot ? `<span class="mono-num">${rotuloHorario(t)}</span>` : "Sem horário"}</span>
                        </div>`
                        )
                        .join("")}
                </div>
            </div>
        `;

        if (footer) {
            footer.innerHTML = `
                <button type="button" class="btn btn-primary" data-prof-drawer="edit">Editar docente</button>
            `;
        }
    }

    /* ==========================================================================
       7. MODAL DE GERAÇÃO AUTOMÁTICA DA GRADE (Seção 14)
       ========================================================================== */
    let resultadoGerador = null;
    let prioridadeGerador = "janelas";

    function abrirModalGerarGrade() {
        geracaoSeq++;
        resultadoGerador = null;
        document.getElementById("modal-gerar-grade").classList.add("is-open");
        renderizarEtapaGerador("config");
        focarModal(document.getElementById("modal-gerar-grade"));
    }

    function fecharModalGerarGrade() {
        geracaoSeq++;
        document.getElementById("modal-gerar-grade").classList.remove("is-open");
        resultadoGerador = null;
        restaurarFocoModal();
    }

    function renderizarEtapaGerador(etapa) {
        const body = document.getElementById("modal-gerar-body");
        const footer = document.getElementById("modal-gerar-footer");
        const title = document.getElementById("modal-gerar-title");
        const total = appState.dados.turmas.length;
        if (etapa === "config") {
            title.textContent = "Gerar proposta de grade";
            body.innerHTML = `
                <div class="gen-stats-grid">
                    <div class="gen-stat-cell"><strong class="mono-num">${total}</strong><span>turmas</span></div>
                    <div class="gen-stat-cell"><strong class="mono-num">${appState.dados.professores.length}</strong><span>professores</span></div>
                    <div class="gen-stat-cell"><strong class="mono-num">${appState.dados.espacos.length}</strong><span>espaços</span></div>
                    <div class="gen-stat-cell"><strong class="mono-num">${obterConflitosConsolidados(appState.dados).length}</strong><span>conflitos</span></div>
                </div>
                <div class="detail-section">
                    <p class="cell-muted">Consolida a grade: o servidor verifica os conflitos e o motor sugere horário e sala para resolvê-los (prefere trocar sala a mudar horário). Nada é gravado: o plano vai para o rascunho até você clicar em Confirmar tudo.</p>
                    <span class="detail-section-title">Prioridade <span class="cell-muted">(ainda não usada pelo motor do servidor)</span></span>
                    <div class="radio-stack">
                        <label class="radio-option"><input type="radio" name="opt-prio" value="valida" ${prioridadeGerador === 'valida' ? 'checked' : ''}><span>Encontrar uma solução válida</span></label>
                        <label class="radio-option"><input type="radio" name="opt-prio" value="janelas" ${prioridadeGerador === 'janelas' ? 'checked' : ''}><span>Agrupar horários docentes</span></label>
                        <label class="radio-option"><input type="radio" name="opt-prio" value="docentes" ${prioridadeGerador === 'docentes' ? 'checked' : ''}><span>Priorizar preferências docentes</span></label>
                    </div>
                </div>`;
            footer.innerHTML = `<button type="button" class="btn btn-ghost" data-gen-action="close">Cancelar</button><button type="button" class="btn btn-primary" data-gen-action="start">Gerar grade</button>`;
        } else if (etapa === "running") {
            const seq = ++geracaoSeq;
            prioridadeGerador = document.querySelector('input[name="opt-prio"]:checked')?.value || prioridadeGerador;
            body.innerHTML = `<p class="cell-muted">Consultando o motor do servidor…</p>`;
            footer.innerHTML = "";
            window.SATIC_DATA.gerarPropostaGrade(appState.dados).then((r) => {
                if (seq !== geracaoSeq || !document.getElementById("modal-gerar-grade")?.classList.contains("is-open")) return;
                resultadoGerador = r;
                renderizarEtapaGerador("done");
            }).catch((err) => {
                if (seq !== geracaoSeq || !document.getElementById("modal-gerar-grade")?.classList.contains("is-open")) return;
                body.innerHTML = `<p class="text-danger">${escapar(err.message)}</p>`;
                footer.innerHTML = `<button type="button" class="btn btn-ghost" data-gen-action="close">Fechar</button>`;
            });
        } else if (etapa === "done" && resultadoGerador) {
            const r = resultadoGerador;
            const n = r.plano ? r.plano.mudancas.length : 0;
            title.textContent = r.conflitos.length === 0 && r.pendentes.length === 0 ? "Grade consolidada" : n > 0 ? "Plano do motor" : "Conflitos sem solução automática";
            body.innerHTML = `<div class="detail-grid">
                <span class="detail-label">Conflitos</span><span class="detail-value mono-num">${r.conflitos.length}</span>
                <span class="detail-label">Pendentes</span><span class="detail-value mono-num">${r.pendentes.length}</span>
                <span class="detail-label">Mudanças sugeridas</span><span class="detail-value mono-num">${n}</span>
                <span class="detail-label">Sem solução</span><span class="detail-value mono-num">${r.naoResolvidos.length}</span>
                <span class="detail-label">Busca</span><span class="detail-value"><span class="mono-num">${r.nosVisitados}</span> nós · <span class="mono-num">${r.tempoMs}</span> ms</span>
                </div>
                ${n ? `<ul class="check-list">${r.plano.mudancas.map((m) => `<li class="check-list-item"><span class="cell-mono">${escapar(m.turma)}</span> ${escapar(m.de.horario)}${m.de.sala ? " · " + escapar(m.de.sala) : ""} → ${escapar(m.para.horario)} · ${escapar(m.para.sala)}</li>`).join("")}</ul>` : ""}
                ${r.naoResolvidos.length ? `<p class="cell-muted">${r.naoResolvidos.map((x) => escapar(x.turma + ": " + x.motivo)).join("<br>")}</p>` : ""}
                ${r.conflitos.length === 0 && r.pendentes.length === 0 ? `<p class="cell-muted">Sem conflitos nem pendências. Exporte a grade em ICS, PDF ou CSV pela Central de Conflitos.</p>` : ""}`;
            footer.innerHTML = `<button type="button" class="btn btn-secondary" data-gen-action="close">Fechar</button>${n ? `<button type="button" class="btn btn-primary" data-gen-action="apply">Colocar no rascunho</button>` : ""}`;
        }
    }

    function aplicarGradeOtimizada() {
        if (!resultadoGerador) return;
        if (resultadoGerador.plano) window.SATIC_DATA.aplicarMudancas(appState.dados, resultadoGerador.plano.mudancas, { status: "RASCUNHO" });
        appState.dados.sugestoes = null;
        appState.matriz.turmaEmMovimentoId = null;
        appState.matriz.turmaSelecionadaId = null;
        fecharModalGerarGrade();
        navegarPara("tela-matriz");
        mostrarToast("Plano do motor no rascunho. Revise e clique em Confirmar tudo para gravar.");
    }
    function abrirCommandMenu() {
        const modal = document.getElementById("modal-command");
        const input = document.getElementById("cmd-search-input");
        if (!modal) return;
        modal.classList.add("is-open");
        focarModal(modal);
        renderizarListaComandos("");
        if (input) {
            input.value = "";
            setTimeout(() => input.focus(), 20);
        }
    }

    function fecharCommandMenu() {
        const modal = document.getElementById("modal-command");
        if (modal) modal.classList.remove("is-open");
        restaurarFocoModal();
    }

    function renderizarListaComandos(termo) {
        const list = document.getElementById("cmd-results-list");
        if (!list) return;

        const q = termo.trim().toLowerCase();
        const comandos = [
            { id: "nav:tela-matriz", titulo: "Ir para Grade Horária", tituloHtml: "Ir para Grade Horária", meta: "Tela" },
            { id: "nav:tela-painel", titulo: "Ir para Visão Geral do Semestre", tituloHtml: "Ir para Visão Geral do Semestre", meta: "Tela" },
            { id: "nav:tela-conflitos", titulo: "Abrir Central de Conflitos e Publicação", tituloHtml: "Abrir Central de Conflitos e Publicação", meta: "Tela" },
            { id: "action:gerar-grade", titulo: "Gerar grade automaticamente", tituloHtml: "Gerar grade automaticamente", meta: "Automação" },
            { id: "action:zerar-grade", titulo: "Zerar grade (desalocar todas as turmas)", tituloHtml: "Zerar grade (desalocar todas as turmas)", meta: "Grade" },
            { id: "action:reload-server", titulo: "Recarregar dados do servidor", tituloHtml: "Recarregar dados do servidor", meta: "Sistema" },
            ...appState.dados.turmas.map((t) => ({
                id: `turma:${t.id}`,
                titulo: `${t.codigo} · ${t.disciplina} (${t.professor})`,
                tituloHtml: `<span class="mono-num">${escapar(t.codigo)}</span> · ${escapar(t.disciplina)} (${escapar(rotuloDocentes(t))})`,
                meta: t.sala ? `${nomeEspaco(t.sala)} · ${rotuloHorario(t)}` : "Não alocada"
            }))
        ];

        const filtrados = comandos.filter(
            (c) => !q || c.titulo.toLowerCase().includes(q) || c.meta.toLowerCase().includes(q)
        );

        list.innerHTML = filtrados
            .slice(0, 10)
            .map(
                (c) => `
            <button type="button" class="cmd-item" data-cmd-exec="${escapar(c.id)}">
                <span class="cmd-item-left">
                    <span>${c.tituloHtml}</span>
                </span>
                <span class="cmd-shortcut">${escapar(c.meta)}</span>
            </button>`
            )
            .join("");
    }

    /* ==========================================================================
       RENDERIZAÇÃO UNIFICADA E EVENTOS
       ========================================================================== */
    function renderizarTudo() {
        atualizarBarraRascunho();
        if (appState.dados.publicada && assinaturaPublicada !== assinaturaDados()) appState.dados.publicada = false;
        atualizarBadgesNavegacao();
        switch (appState.telaAtiva) {
            case "tela-painel":
                renderizarPainelGeral();
                break;
            case "tela-matriz":
                renderizarMatriz();
                break;
            case "tela-conflitos":
                renderizarConflitosEPublicacao();
                break;
            case "tela-espacos":
                renderizarEspacos();
                break;
            case "tela-turmas":
                renderizarTurmas();
                break;
            case "tela-professores":
                renderizarProfessores();
                break;
        }
    }

    function cancelarMovimentoMatriz() {
        const idMov = appState.matriz.turmaEmMovimentoId;
        const turma = idMov ? appState.dados.turmas.find((t) => t.id === idMov) : null;
        appState.matriz.turmaEmMovimentoId = null;
        appState.dados.movimento = null;
        if (turma && (!turma.sala || !turma.slot)) {
            appState.matriz.turmaSelecionadaId = null;
        }
    }

    function atualizarDestinosMovimento() {
        const turma = appState.dados.turmas.find((t) => t.id === appState.matriz.turmaEmMovimentoId);
        if (!turma) return;
        document.getElementById('drawer-matriz')?.classList.remove('is-open');
        const scheduleGridEl = document.getElementById('matrix-schedule-grid');
        if (scheduleGridEl) scheduleGridEl.classList.add('is-moving-mode');

        document.querySelectorAll('[data-unallocated-id]').forEach((el) => {
            el.classList.toggle('is-selected', el.getAttribute('data-unallocated-id') === turma.id);
        });
        document.querySelectorAll('[data-event-turma]').forEach((el) => {
            el.classList.toggle('is-moving', el.getAttribute('data-event-turma') === turma.id);
        });

        const summaryEl = document.getElementById('matrix-summary-count');
        const movingInlineEl = document.getElementById('matrix-moving-inline');
        const movingTextEl = document.getElementById('matrix-moving-text');
        const panelEl = document.getElementById('matrix-unallocated-panel');
        const mostrarInlineMoving = Boolean(turma.sala || panelEl?.hidden);
        if (movingInlineEl && movingTextEl) {
            movingInlineEl.hidden = !mostrarInlineMoving;
            if (summaryEl) summaryEl.hidden = mostrarInlineMoving;
            if (mostrarInlineMoving) {
                movingTextEl.innerHTML = `Movendo <span class="mono-num">${escapar(turma.codigo)}</span>`;
            }
        }

        document.querySelectorAll('[data-cell-dia]').forEach((cell) => {
            const v = verificarViabilidadeSlot(appState.dados, turma, cell.dataset.cellDia, cell.dataset.cellSlot);
            cell.classList.toggle('is-drop-valid', v.valido);
            cell.classList.toggle('is-drop-invalid', !v.valido);
            cell.classList.remove('is-drag-over');
            cell.tabIndex = v.valido ? 0 : -1;

            const inner = cell.querySelector('.schedule-cell-inner');
            if (!inner) return;
            inner.querySelectorAll('.slot-alloc-action, .slot-blocked-reason').forEach((n) => n.remove());

            const hint = document.createElement('div');
            if (v.valido) {
                const nomeSala = nomeEspaco(v.salaSugerida);
                hint.className = 'slot-alloc-action';
                hint.textContent = `Alocar em ${nomeSala}`;
                cell.title = `Alocar em ${nomeSala}`;
            } else {
                const motivoCurto = formatarMotivoBloqueio(v, turma);
                hint.className = 'slot-blocked-reason';
                hint.textContent = motivoCurto;
                cell.title = motivoCurto;
            }
            inner.appendChild(hint);
        });
    }

    function baixarArquivo(conteudo, tipoMime, nomeArquivo) {
        const blob = conteudo instanceof Blob ? conteudo : new Blob([conteudo], { type: tipoMime });
        const url = URL.createObjectURL(blob);
        const link = document.createElement("a");
        link.href = url;
        link.download = nomeArquivo;
        link.click();
        setTimeout(() => URL.revokeObjectURL(url), 1000);
    }

    function exportarCSV() {
        const csv = EXPORTERS.gerarCSVOPcupacaoSalas({
            semestre: appState.dados.semestre,
            turmas: appState.dados.turmas,
            espacos: appState.dados.espacos,
            dominio: window.SATIC_DATA.dominio(),
        });
        baixarArquivo(csv, "text/csv;charset=utf-8", `satic-ocupacao-salas-${appState.dados.semestre}.csv`);
        mostrarToast("Ocupação de salas exportada em CSV.");
    }

    function exportarXLSX() {
        const bytes = EXPORTERS.gerarXLSXPlanilhaSIAP({
            semestre: appState.dados.semestre,
            turmas: appState.dados.turmas,
            espacos: appState.dados.espacos,
            professores: appState.dados.professores,
            dominio: window.SATIC_DATA.dominio(),
        });
        baixarArquivo(
            bytes,
            "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
            `satic-siap-${appState.dados.semestre}.xlsx`
        );
        mostrarToast("Planilha SIAP (XLSX) exportada com sucesso.");
    }

    function fecharDropdownEspacoDrawer() {
        const picker = document.getElementById("edit-alloc-sala-picker");
        const trigger = document.getElementById("edit-alloc-sala-trigger");
        const listbox = document.getElementById("edit-alloc-sala-listbox");
        if (picker) picker.classList.remove("is-open");
        if (trigger) trigger.setAttribute("aria-expanded", "false");
        if (listbox) listbox.hidden = true;
    }

    function zerarGrade() {
        const alocadasMoveis = appState.dados.turmas.filter((t) => Boolean(t.sala && t.slot) && t.status !== "EXTERNA_FIXA");
        if (alocadasMoveis.length === 0) {
            mostrarToast("A grade já está sem turmas do IC alocadas.");
            return;
        }
        const ok = window.confirm(
            `Zerar a grade atual?\n\nTodas as ${alocadasMoveis.length} turmas alocadas voltarão para a fila "Não alocadas" (no rascunho). Depois você poderá editar turmas, clicar em "Gerar grade" para recalcular do zero ou "Descartar" para desfazer.`
        );
        if (!ok) return;

        for (const t of alocadasMoveis) {
            moverTurma(appState.dados, t, { sala: null });
        }
        appState.dados.sugestoes = null;
        appState.matriz.painelPendentesRecolhido = false;
        appState.matriz.turmaEmMovimentoId = null;
        appState.matriz.turmaSelecionadaId = null;
        appState.matriz.modoEdicaoDrawer = false;
        appState.dados.movimento = null;
        navegarPara("tela-matriz");
        mostrarToast(`Grade zerada no rascunho (${alocadasMoveis.length} turmas movidas para Não alocadas).`);
    }

    function configurarEventos() {
        document.addEventListener("click", (e) => {
            if (!e.target.closest(".dropdown-wrapper")) {
                document.querySelectorAll(".dropdown-menu.is-open").forEach((m) => m.classList.remove("is-open"));
            }

            if (!e.target.closest("#edit-alloc-sala-picker")) {
                fecharDropdownEspacoDrawer();
            }

            const toggleAllocSalaBtn = e.target.closest("[data-toggle-alloc-sala]");
            if (toggleAllocSalaBtn) {
                const picker = document.getElementById("edit-alloc-sala-picker");
                const listbox = document.getElementById("edit-alloc-sala-listbox");
                const footerEl = document.getElementById("drawer-matriz-footer");
                if (picker && listbox) {
                    const abrindo = listbox.hidden;
                    if (abrindo) {
                        const triggerRect = toggleAllocSalaBtn.getBoundingClientRect();
                        const limiteInferior = footerEl ? footerEl.getBoundingClientRect().top : window.innerHeight - 24;
                        const maxH = Math.max(120, Math.floor(limiteInferior - triggerRect.bottom - 10));
                        listbox.style.maxHeight = `${maxH}px`;
                        listbox.hidden = false;
                        picker.classList.add("is-open");
                        toggleAllocSalaBtn.setAttribute("aria-expanded", "true");
                        const selOpt = listbox.querySelector(".alloc-sala-option.is-selected");
                        if (selOpt && typeof selOpt.scrollIntoView === "function") {
                            selOpt.scrollIntoView({ block: "nearest" });
                        }
                    } else {
                        fecharDropdownEspacoDrawer();
                    }
                }
                return;
            }

            const selectAllocSalaOpt = e.target.closest("[data-select-alloc-sala]");
            if (selectAllocSalaOpt) {
                const salaId = selectAllocSalaOpt.getAttribute("data-select-alloc-sala");
                const rotulo = selectAllocSalaOpt.getAttribute("data-select-alloc-label");
                const hiddenInput = document.getElementById("edit-alloc-sala");
                const labelEl = document.getElementById("edit-alloc-sala-label");
                const listbox = document.getElementById("edit-alloc-sala-listbox");
                if (hiddenInput) hiddenInput.value = salaId;
                if (labelEl) labelEl.textContent = rotulo;
                if (listbox) {
                    listbox.querySelectorAll(".alloc-sala-option").forEach((opt) => {
                        const ativo = opt.getAttribute("data-select-alloc-sala") === salaId;
                        opt.classList.toggle("is-selected", ativo);
                        opt.setAttribute("aria-selected", String(ativo));
                    });
                }
                fecharDropdownEspacoDrawer();
                return;
            }

            if (e.target.closest("[data-clear-grid]")) {
                document.querySelectorAll(".dropdown-menu.is-open").forEach((m) => m.classList.remove("is-open"));
                zerarGrade();
                return;
            }

            const sortBtn = e.target.closest("[data-sort-table]");
            if (sortBtn) {
                const tabela = sortBtn.getAttribute("data-sort-table");
                const col = sortBtn.getAttribute("data-sort-col");
                const dirPadrao = sortBtn.getAttribute("data-sort-default") || "asc";
                const estadoAlvo =
                    tabela === "turmas"
                        ? appState.turmas
                        : tabela === "professores"
                        ? appState.professores
                        : tabela === "espacos"
                        ? appState.espacos
                        : null;
                if (estadoAlvo && col) {
                    if (estadoAlvo.ordemColuna === col) {
                        estadoAlvo.ordemDirecao = estadoAlvo.ordemDirecao === "asc" ? "desc" : "asc";
                    } else {
                        estadoAlvo.ordemColuna = col;
                        estadoAlvo.ordemDirecao = dirPadrao;
                    }
                    if (tabela === "turmas") renderizarTurmas();
                    else if (tabela === "professores") renderizarProfessores();
                    else if (tabela === "espacos") renderizarEspacos();
                }
                return;
            }

            const unallocFilterBtn = e.target.closest("[data-unalloc-filter]");
            if (unallocFilterBtn) {
                appState.matriz.filtroNaoAlocadas = unallocFilterBtn.getAttribute("data-unalloc-filter") || "todos";
                renderizarMatriz();
                return;
            }

            if (e.target.closest("[data-unalloc-sort-dir]")) {
                appState.matriz.ordemNaoAlocadasDir = appState.matriz.ordemNaoAlocadasDir === "desc" ? "asc" : "desc";
                renderizarMatriz();
                return;
            }

            if (appState.matriz.filtrosAbertos && !e.target.closest("#tela-matriz .filters-popover-wrap")) {
                appState.matriz.filtrosAbertos = false;
                renderizarChipsFiltrosMatriz();
            }

            if (appState.turmas.filtrosAbertos && !e.target.closest("[data-turmas-popover-wrap]")) {
                appState.turmas.filtrosAbertos = false;
                renderizarChipsFiltrosTurmas();
            }

            const navBtn = e.target.closest("[data-nav-target]");
            if (navBtn) {
                const target = navBtn.getAttribute("data-nav-target");
                const focoPub = navBtn.hasAttribute("data-nav-pub");
                navegarPara(target, { focoPublicacao: focoPub });
                return;
            }

            const jumpBtn = e.target.closest("[data-overview-jump]");
            if (jumpBtn) {
                navegarPara(jumpBtn.getAttribute("data-overview-jump"));
                return;
            }

            const prioBtn = e.target.closest("[data-priority-action]");
            if (prioBtn) {
                const tipo = prioBtn.getAttribute("data-priority-action");
                const id = prioBtn.getAttribute("data-priority-id");
                if (tipo === "resolver-conflito") {
                    navegarPara("tela-conflitos", { selecionarConflito: id });
                } else if (tipo === "alocar-matriz") {
                    navegarPara("tela-matriz", { iniciarAlocacaoTurma: id });
                }
                return;
            }

            if (e.target.closest("[data-toggle-filters]")) {
                appState.matriz.filtrosAbertos = !appState.matriz.filtrosAbertos;
                renderizarChipsFiltrosMatriz();
                return;
            }

            if (e.target.closest("[data-close-filters]")) {
                appState.matriz.filtrosAbertos = false;
                renderizarChipsFiltrosMatriz();
                return;
            }

            if (e.target.closest("[data-clear-matrix-filters]")) {
                Object.assign(appState.matriz, {
                    curso: "todos",
                    periodo: "todos",
                    espaco: "todos",
                    professor: "todos"
                });
                renderizarMatriz();
                return;
            }

            const removeFilterBtn = e.target.closest("[data-remove-filter]");
            if (removeFilterBtn) {
                const chave = removeFilterBtn.getAttribute("data-remove-filter");
                if (chave in appState.matriz) {
                    appState.matriz[chave] = "todos";
                    renderizarMatriz();
                }
                return;
            }

            const shiftBtn = e.target.closest("[data-shift]");
            if (shiftBtn) {
                appState.matriz.turno = shiftBtn.getAttribute("data-shift");
                renderizarMatriz();
                return;
            }

            if (e.target.closest("[data-toggle-sabado]")) {
                appState.matriz.sabadoRecolhido = !appState.matriz.sabadoRecolhido;
                renderizarMatriz();
                return;
            }

            if (e.target.closest("[data-toggle-expand-all]")) {
                appState.matriz.expandirTodas = !appState.matriz.expandirTodas;
                appState.matriz.turmasExpandidas = {};
                if (appState.matriz.expandirTodas) {
                    appState.dados.turmas.forEach((t) => {
                        appState.matriz.turmasExpandidas[t.id] = true;
                    });
                }
                renderizarMatriz();
                return;
            }

            if (e.target.closest("[data-toggle-unallocated]")) {
                appState.matriz.painelPendentesRecolhido = !appState.matriz.painelPendentesRecolhido;
                renderizarMatriz();
                return;
            }

            if (e.target.closest("[data-cancel-move]")) {
                cancelarMovimentoMatriz();
                renderizarMatriz();
                return;
            }

            const unallocBtn = e.target.closest("[data-unallocated-id]");
            if (unallocBtn) {
                const id = unallocBtn.getAttribute("data-unallocated-id");
                const estavaEmMovimento = appState.matriz.turmaEmMovimentoId === id;
                appState.matriz.modoEdicaoDrawer = false;
                if (estavaEmMovimento) {
                    appState.matriz.turmaEmMovimentoId = null;
                    appState.matriz.turmaSelecionadaId = null;
                    appState.matriz.diaSelecionado = null;
                    appState.dados.movimento = null;
                } else {
                    appState.matriz.turmaEmMovimentoId = id;
                    appState.matriz.turmaSelecionadaId = null;
                    appState.matriz.diaSelecionado = null;
                    appState.dados.movimento = { turmaId: id, diaOrigem: null };
                }
                renderizarMatriz();
                return;
            }

            const validCell = e.target.closest("td.is-drop-valid");
            if (validCell && appState.matriz.turmaEmMovimentoId) {
                const dia = validCell.getAttribute("data-cell-dia");
                const slot = validCell.getAttribute("data-cell-slot");
                alocarTurmaEmSlot(appState.matriz.turmaEmMovimentoId, dia, slot);
                return;
            }

            const eventBlock = e.target.closest("[data-event-turma]");
            if (eventBlock) {
                if (Date.now() - ultimoDragEndTs < 150) return;
                const id = eventBlock.getAttribute("data-event-turma");
                const clicouNoNome = Boolean(e.target.closest("[data-open-card-drawer]"));
                appState.matriz.turmaEmMovimentoId = null;
                appState.matriz.modoEdicaoDrawer = false;
                appState.dados.movimento = null;
                if (!appState.matriz.turmasExpandidas) appState.matriz.turmasExpandidas = {};

                const estaExpandida = Boolean(appState.matriz.turmasExpandidas[id]);
                if (!estaExpandida) {
                    appState.matriz.turmasExpandidas[id] = true;
                } else if (clicouNoNome) {
                    appState.matriz.turmaSelecionadaId = id;
                    appState.matriz.diaSelecionado = eventBlock.getAttribute("data-event-dia");
                } else {
                    delete appState.matriz.turmasExpandidas[id];
                    appState.matriz.expandirTodas = false;
                    if (appState.matriz.turmaSelecionadaId === id) {
                        appState.matriz.turmaSelecionadaId = null;
                        appState.matriz.diaSelecionado = null;
                    }
                }
                renderizarMatriz();
                return;
            }

            const matrixDrawerBtn = e.target.closest("[data-matrix-drawer-action]");
            if (matrixDrawerBtn) {
                const action = matrixDrawerBtn.getAttribute("data-matrix-drawer-action");
                const turma = appState.dados.turmas.find((t) => t.id === appState.matriz.turmaSelecionadaId);
                if (action === "close") {
                    appState.matriz.turmaSelecionadaId = null;
                    appState.matriz.turmaEmMovimentoId = null;
                    appState.matriz.diaSelecionado = null;
                    appState.dados.movimento = null;
                    renderizarMatriz();
                } else if (action === "edit") {
                    appState.matriz.modoEdicaoDrawer = true;
                    renderizarDrawerMatriz();
                } else if (action === "cancel-edit") {
                    appState.matriz.modoEdicaoDrawer = false;
                    renderizarDrawerMatriz();
                } else if (action === "save-edit" && turma) {
                    const horarioVal = document.getElementById("edit-alloc-horario").value.trim().toUpperCase().replace(/\s+/g, " ");
                    const salaVal = document.getElementById("edit-alloc-sala").value;
                    if (!horarioVal) {
                        mostrarToast("Informe um horário SIGAA válido ou use o botão Desalocar.");
                        return;
                    }
                    try {
                        window.SATIC_DATA.dominio().horario.obterConjuntoSlots(horarioVal);
                    } catch (err) {
                        mostrarToast(`Horário inválido: ${err.message}`);
                        return;
                    }
                    moverTurma(appState.dados, turma, { sala: salaVal, horario: horarioVal });
                    appState.matriz.modoEdicaoDrawer = false;
                    appState.matriz.turmaEmMovimentoId = null;
                    appState.dados.movimento = null;
                    renderizarTudo();
                    mostrarToast(`${turma.codigo}: ${rotuloHorario(turma)} · ${nomeEspaco(salaVal)} (no rascunho).`);
                } else if (action === "unassign" && turma) {
                    if (turma.status === "EXTERNA_FIXA") {
                        mostrarToast("Reservas externas fixas não podem ser desalocadas.");
                        return;
                    }
                    const horarioInput = document.getElementById("edit-alloc-horario");
                    const horarioVal = horarioInput ? horarioInput.value.trim().toUpperCase().replace(/\s+/g, " ") : "";
                    if (horarioVal && horarioVal !== turma.horario) {
                        try {
                            window.SATIC_DATA.dominio().horario.obterConjuntoSlots(horarioVal);
                        } catch (err) {
                            mostrarToast(`Horário inválido: ${err.message}`);
                            return;
                        }
                        moverTurma(appState.dados, turma, { sala: null, horario: horarioVal });
                    } else {
                        moverTurma(appState.dados, turma, { sala: null });
                    }
                    appState.matriz.modoEdicaoDrawer = false;
                    appState.matriz.turmaEmMovimentoId = null;
                    appState.dados.movimento = null;
                    renderizarTudo();
                    mostrarToast(`${turma.codigo} movida para a fila de não alocadas.`);
                } else if (action === "move-on-grid" && turma) {
                    const ativando = appState.matriz.turmaEmMovimentoId !== turma.id;
                    appState.matriz.turmaEmMovimentoId = ativando ? turma.id : null;
                    if (!ativando) {
                        appState.dados.movimento = null;
                    } else {
                        const diaValido = turma.sala && turma.dias.includes(appState.matriz.diaSelecionado)
                            ? appState.matriz.diaSelecionado
                            : (turma.sala ? (turma.dias[0] || null) : null);
                        appState.dados.movimento = { turmaId: turma.id, diaOrigem: diaValido };
                    }
                    renderizarMatriz();
                } else if (action === "open-conflict" && turma) {
                    const conf = obterConflitosConsolidados(appState.dados).find(
                        (c) => c.turmaId === turma.id || (c.afetadasIds || []).includes(turma.id)
                    );
                    navegarPara("tela-conflitos", { selecionarConflito: conf ? conf.id : `conf-${turma.id}` });
                }
                return;
            }

            const filterConflictBtn = e.target.closest("[data-conflict-filter]");
            if (filterConflictBtn) {
                appState.conflitos.filtro = filterConflictBtn.getAttribute("data-conflict-filter");
                renderizarConflitosEPublicacao();
                return;
            }

            if (e.target.closest("[data-toggle-turmas-filters]")) {
                appState.turmas.filtrosAbertos = !appState.turmas.filtrosAbertos;
                renderizarChipsFiltrosTurmas();
                return;
            }

            if (e.target.closest("[data-close-turmas-filters]")) {
                appState.turmas.filtrosAbertos = false;
                renderizarChipsFiltrosTurmas();
                return;
            }

            if (e.target.closest("[data-clear-turmas-filters]")) {
                Object.assign(appState.turmas, {
                    curso: "todos",
                    periodo: "todos",
                    ambiente: "todos"
                });
                renderizarTurmas();
                return;
            }

            const removeTurmaFilterBtn = e.target.closest("[data-remove-turmas-filter]");
            if (removeTurmaFilterBtn) {
                const chave = removeTurmaFilterBtn.getAttribute("data-remove-turmas-filter");
                if (chave in appState.turmas) {
                    appState.turmas[chave] = "todos";
                    renderizarTurmas();
                }
                return;
            }

            const turmasStatusBtn = e.target.closest("[data-turmas-status]");
            if (turmasStatusBtn) {
                appState.turmas.status = turmasStatusBtn.getAttribute("data-turmas-status");
                renderizarTurmas();
                return;
            }

            const profStatusBtn = e.target.closest("[data-prof-status]");
            if (profStatusBtn) {
                appState.professores.status = profStatusBtn.getAttribute("data-prof-status");
                renderizarProfessores();
                return;
            }

            const espTipoBtn = e.target.closest("[data-espacos-tipo]");
            if (espTipoBtn) {
                appState.espacos.tipo = espTipoBtn.getAttribute("data-espacos-tipo");
                renderizarEspacos();
                return;
            }

            const espStatusBtn = e.target.closest("[data-espacos-status]");
            if (espStatusBtn) {
                appState.espacos.status = espStatusBtn.getAttribute("data-espacos-status");
                renderizarEspacos();
                return;
            }

            const selectConflictBtn = e.target.closest("[data-select-conflict]");
            if (selectConflictBtn) {
                appState.conflitos.conflitoSelecionadoId = selectConflictBtn.getAttribute("data-select-conflict");
                renderizarConflitosEPublicacao();
                return;
            }

            const applyAltBtn = e.target.closest("[data-apply-alternative]");
            if (applyAltBtn) {
                const confId = applyAltBtn.getAttribute("data-apply-alternative");
                const altIdx = parseInt(applyAltBtn.getAttribute("data-alt-index"), 10);
                const conflitos = obterConflitosConsolidados(appState.dados);
                const conf = conflitos.find((c) => c.id === confId);
                if (conf && conf.alternativas[altIdx]) {
                    conf.alternativas[altIdx].aplicar(appState.dados);
                    appState.dados.sugestoes = null; // as demais sugestões podem ter ficado velhas
                    renderizarTudo();
                    mostrarToast(`No rascunho: ${conf.alternativas[altIdx].descricao}. Clique em Confirmar tudo para gravar.`);
                }
                return;
            }

            const pubBtn = e.target.closest("[data-action-publish]");
            if (pubBtn) {
                const conflitos = obterConflitosConsolidados(appState.dados);
                const pendentes = appState.dados.turmas.some((t) => !inspecionarTurma(appState.dados, t).alocada);
                if (contarRascunho(appState.dados) > 0) {
                    mostrarToast("Confirme ou descarte as alterações do rascunho antes de publicar.");
                } else if (conflitos.length > 0 || pendentes) {
                    mostrarToast(`Resolva os ${conflitos.length} conflitos críticos antes de publicar a grade.`);
                } else {
                    (async () => {
                        try {
                            await SATIC_DATA.publicarGrade(appState.dados);
                            assinaturaPublicada = assinaturaDados();
                            renderizarTudo();
                            mostrarToast("Grade oficial publicada e congelada no banco de dados.");
                        } catch (err) {
                            mostrarToast(`Erro ao publicar grade: ${err.message || "falha na API"}`);
                        }
                    })();
                }
                return;
            }

            const rowEspaco = e.target.closest("[data-row-espaco]");
            if (rowEspaco) {
                appState.espacos.espacoSelecionadoId = rowEspaco.getAttribute("data-row-espaco");
                appState.espacos.modoEdicao = false;
                appState.espacos.criandoNovo = false;
                renderizarEspacos();
                return;
            }

            const espDrawerBtn = e.target.closest("[data-espaco-drawer]");
            if (espDrawerBtn) {
                const act = espDrawerBtn.getAttribute("data-espaco-drawer");
                if (act === "close") {
                    appState.espacos.espacoSelecionadoId = null;
                    appState.espacos.modoEdicao = false;
                    appState.espacos.criandoNovo = false;
                    renderizarEspacos();
                } else if (act === "new") {
                    appState.espacos.espacoSelecionadoId = null;
                    appState.espacos.criandoNovo = true;
                    appState.espacos.modoEdicao = true;
                    renderizarEspacos();
                } else if (act === "edit") {
                    appState.espacos.modoEdicao = true;
                    renderizarDrawerEspaco();
                } else if (act === "cancel") {
                    appState.espacos.modoEdicao = false;
                    appState.espacos.criandoNovo = false;
                    renderizarEspacos();
                } else if (act === "save") {
                    salvarFormularioEspaco();
                } else if (act === "view-grid") {
                    appState.matriz.espaco = appState.espacos.espacoSelecionadoId;
                    const sel = document.getElementById("matrix-filter-espaco");
                    if (sel) sel.value = appState.matriz.espaco;
                    navegarPara("tela-matriz");
                }
                return;
            }

            const rowTurma = e.target.closest("[data-row-turma]");
            if (rowTurma) {
                appState.turmas.turmaSelecionadaId = rowTurma.getAttribute("data-row-turma");
                appState.turmas.modoEdicao = false;
                appState.turmas.criandoNovo = false;
                renderizarTurmas();
                return;
            }

            const turmaDrawerBtn = e.target.closest("[data-turma-drawer]");
            if (turmaDrawerBtn) {
                const act = turmaDrawerBtn.getAttribute("data-turma-drawer");
                const turma = appState.dados.turmas.find((t) => t.id === appState.turmas.turmaSelecionadaId);
                if (act === "close") {
                    appState.turmas.turmaSelecionadaId = null;
                    appState.turmas.modoEdicao = false;
                    appState.turmas.criandoNovo = false;
                    renderizarTurmas();
                } else if (act === "new") {
                    appState.turmas.turmaSelecionadaId = null;
                    appState.turmas.criandoNovo = true;
                    appState.turmas.modoEdicao = true;
                    renderizarTurmas();
                } else if (act === "edit") {
                    appState.turmas.modoEdicao = true;
                    appState.turmas.criandoNovo = false;
                    renderizarDrawerTurma();
                } else if (act === "cancel") {
                    appState.turmas.modoEdicao = false;
                    appState.turmas.criandoNovo = false;
                    renderizarTurmas();
                } else if (act === "delete" && turma) {
                    if (!window.confirm(`Excluir a turma ${turma.codigo}-${turma.turma} (${turma.disciplina}) do banco de dados?`)) return;
                    (async () => {
                        try {
                            await SATIC_DATA.removerTurma(appState.dados, turma);
                            appState.turmas.turmaSelecionadaId = null;
                            appState.turmas.modoEdicao = false;
                            renderizarTudo();
                            mostrarToast(`Turma ${turma.codigo}-${turma.turma} excluída do banco.`);
                        } catch (err) {
                            mostrarToast(`Erro ao excluir turma: ${err.message || "falha na API"}`);
                        }
                    })();
                } else if (act === "save") {
                    const disciplina = document.getElementById("inp-turma-disc")?.value.trim();
                    const alunos = Number(document.getElementById("inp-turma-alunos")?.value);
                    const cursosMarcados = [...document.querySelectorAll('input[name="inp-turma-cursos"]:checked')].map((el) => el.value);
                    const cursoStr = cursosMarcados.join(", ");
                    const periodoStr = cursosMarcados
                        .map((c) => {
                            const per = document.getElementById(`inp-turma-periodo-${c}`)?.value || "Eletiva";
                            return `${per} ${c}`;
                        })
                        .join(" / ");
                    const novoProf = document.getElementById("inp-turma-prof")?.value || "";
                    const novoAmbiente = document.getElementById("inp-turma-amb")?.value || "Sala";
                    const exigeLab = novoAmbiente === "Laboratório";
                    const permitirMudarFormato = Boolean(document.getElementById("inp-turma-formato")?.checked);

                    if (!disciplina || !Number.isInteger(alunos) || alunos <= 0) {
                        mostrarToast("Informe uma disciplina e uma quantidade positiva de estudantes.");
                        return;
                    }
                    if (!cursoStr) {
                        mostrarToast("Selecione ao menos um curso atendido (CC, EC ou IA).");
                        return;
                    }

                    if (appState.turmas.criandoNovo) {
                        const codigo = document.getElementById("inp-turma-codigo")?.value.trim().toUpperCase();
                        const codigoTurma = document.getElementById("inp-turma-codturma")?.value.trim() || "01";
                        const horario = document.getElementById("inp-turma-horario")?.value.trim() || "";
                        if (!codigo) {
                            mostrarToast("Informe o código da disciplina (ex.: COMP399).");
                            return;
                        }
                        (async () => {
                            try {
                                const criada = await SATIC_DATA.criarTurma(appState.dados, {
                                    codigo,
                                    disciplina,
                                    codigoTurma,
                                    curso: cursoStr,
                                    periodo: periodoStr,
                                    professoresIds: novoProf ? [novoProf] : [],
                                    alunos,
                                    exigeLaboratorio: exigeLab,
                                    horario,
                                    permitirMudarFormato,
                                });
                                appState.turmas.criandoNovo = false;
                                appState.turmas.modoEdicao = false;
                                appState.turmas.turmaSelecionadaId = criada.id;
                                renderizarTudo();
                                mostrarToast(`Turma ${criada.codigo}-${criada.turma} criada no banco de dados.`);
                            } catch (err) {
                                mostrarToast(`Erro ao criar turma: ${err.message || "falha na API"}`);
                            }
                        })();
                        return;
                    }

                    if (!turma) return;
                    const novoHorario = (document.getElementById("inp-turma-horario")?.value || "").trim().toUpperCase().replace(/\s+/g, " ");
                    if (novoHorario) {
                        try {
                            window.SATIC_DATA.dominio().horario.obterConjuntoSlots(novoHorario);
                        } catch (err) {
                            mostrarToast(`Horário SIGAA inválido: ${err.message}`);
                            return;
                        }
                    }
                    const profAntigo = turma.professor;
                    const novosProfs = novoProf
                        ? [novoProf, ...(turma.professores || []).filter((id) => id !== novoProf && id !== profAntigo)]
                        : [];

                    (async () => {
                        try {
                            if (turma.apiId != null) {
                                await SATIC_DATA.atualizarTurma(appState.dados, turma, {
                                    disciplina,
                                    professoresIds: novosProfs,
                                    alunos,
                                    exigeLaboratorio: exigeLab,
                                    curso: cursoStr,
                                    periodo: periodoStr,
                                    ...(novoHorario ? { horario: novoHorario } : {}),
                                });
                                if (Boolean(turma.permitirMudarFormato) !== permitirMudarFormato) {
                                    await SATIC_DATA.salvarConfigMotorTurma(appState.dados, turma.apiId, permitirMudarFormato);
                                }
                            } else {
                                turma.permitirMudarFormato = permitirMudarFormato;
                            }
                            turma.disciplina = disciplina;
                            turma.curso = cursoStr;
                            turma.periodo = periodoStr;
                            turma.professor = novoProf;
                            turma.professores = novosProfs;
                            turma.alunos = alunos;
                            turma.vagas = Math.max(turma.vagas || 0, alunos);
                            turma.ambienteExigido = novoAmbiente;
                            turma.exigeLaboratorio = exigeLab;
                            if (novoHorario && novoHorario !== turma.horario) {
                                turma.horarioPreGrade = novoHorario;
                                moverTurma(appState.dados, turma, { horario: novoHorario });
                            }
                            turma._editadaLocal = turma.apiId == null;
                            // Mantém coerência de nome/laboratório nas demais turmas da mesma disciplina
                            for (const outra of appState.dados.turmas) {
                                if (outra !== turma && outra.codigo === turma.codigo) {
                                    outra.disciplina = disciplina;
                                    outra.ambienteExigido = novoAmbiente;
                                    outra.exigeLaboratorio = exigeLab;
                                }
                            }
                            appState.turmas.modoEdicao = false;
                            renderizarTudo();
                            mostrarToast(`Dados de ${turma.codigo} salvos no banco.`);
                        } catch (err) {
                            mostrarToast(`Erro ao salvar ${turma.codigo}: ${err.message || "falha na API"}`);
                        }
                    })();
                } else if (act === "open-in-matrix" && turma) {
                    if (turma.sala && turma.slot) {
                        navegarPara("tela-matriz", { selecionarTurmaMatriz: turma.id });
                    } else {
                        navegarPara("tela-matriz", { iniciarAlocacaoTurma: turma.id });
                    }
                }
                return;
            }

            const profDrawerBtn = e.target.closest("[data-prof-drawer]");
            if (profDrawerBtn) {
                const act = profDrawerBtn.getAttribute("data-prof-drawer");
                if (act === "new") {
                    appState.professores.professorSelecionadoId = null;
                    appState.professores.slotSelecionado = null;
                    appState.professores.modoEdicao = false;
                    appState.professores.criandoNovo = true;
                    renderizarProfessores();
                } else if (act === "edit") {
                    appState.professores.modoEdicao = true;
                    appState.professores.criandoNovo = false;
                    renderizarDrawerProfessor();
                } else if (act === "cancel") {
                    appState.professores.criandoNovo = false;
                    appState.professores.modoEdicao = false;
                    renderizarProfessores();
                } else if (act === "save") {
                    const nome = document.getElementById("inp-prof-nome")?.value.trim();
                    const siape = document.getElementById("inp-prof-siape")?.value.trim();
                    const regime = document.getElementById("inp-prof-regime")?.value || "DE";
                    const cargaMax = Number(document.getElementById("inp-prof-carga")?.value || 16);
                    if (!nome || !siape) {
                        mostrarToast("Informe o nome completo e a matrícula SIAPE do docente.");
                        return;
                    }
                    if (appState.professores.modoEdicao && !appState.professores.criandoNovo) {
                        const prof = appState.dados.professores.find((p) => p.id === appState.professores.professorSelecionadoId);
                        if (!prof) return;
                        (async () => {
                            try {
                                const atualizado = await SATIC_DATA.atualizarProfessor(prof.siape, {
                                    nome,
                                    regime,
                                    cargaMax,
                                });
                                prof.nome = atualizado?.nomeFormatado || nome;
                                prof.regime = atualizado?.regime || regime;
                                prof.cargaMax = atualizado?.cargaMax ?? cargaMax;
                                appState.professores.modoEdicao = false;
                                renderizarTudo();
                                mostrarToast(`Dados de ${prof.nome} salvos no banco de dados.`);
                            } catch (err) {
                                mostrarToast(`Erro ao atualizar docente: ${err.message || "falha na API"}`);
                            }
                        })();
                    } else {
                        (async () => {
                            try {
                                const novo = await SATIC_DATA.criarProfessor(appState.dados, {
                                    siape,
                                    nome,
                                    regime,
                                    cargaMax,
                                });
                                appState.professores.criandoNovo = false;
                                appState.professores.modoEdicao = false;
                                appState.professores.professorSelecionadoId = novo.id;
                                renderizarTudo();
                                mostrarToast(`Docente ${novo.nome} cadastrado no banco de dados.`);
                            } catch (err) {
                                mostrarToast(`Erro ao cadastrar docente: ${err.message || "falha na API"}`);
                            }
                        })();
                    }
                }
                return;
            }

            const rowProf = e.target.closest("[data-row-professor]");
            if (rowProf) {
                appState.professores.professorSelecionadoId = rowProf.getAttribute("data-row-professor");
                appState.professores.slotSelecionado = null;
                appState.professores.modoEdicao = false;
                appState.professores.criandoNovo = false;
                renderizarProfessores();
                return;
            }

            const inspecionarDisp = e.target.closest('[data-inspect-prof-avail]');
            if (inspecionarDisp?.dataset.inspectProfAvail) {
                appState.professores.slotSelecionado = inspecionarDisp.dataset.inspectProfAvail;
                renderizarDrawerProfessor();
                return;
            }
            const toggleAvailBtn = e.target.closest("[data-toggle-prof-avail]");
            if (toggleAvailBtn) {
                const profId = toggleAvailBtn.getAttribute("data-toggle-prof-avail");
                const key = toggleAvailBtn.getAttribute("data-avail-key");
                const prof = appState.dados.professores.find((p) => p.id === profId);
                if (prof) {
                    const atual = prof.disponibilidade[key] || "disponivel";
                    const proximo = atual === "disponivel" ? "preferencial" : atual === "preferencial" ? "indisponivel" : "disponivel";
                    prof.disponibilidade[key] = proximo;
                    renderizarTudo();

                    if (prof.siape) {
                        (async () => {
                            try {
                                await SATIC_DATA.salvarDisponibilidadeDocente(prof.siape, key, proximo);
                                mostrarToast(`Horário ${key.replace(":", " ")} salvo como ${proximo}.`);
                            } catch (err) {
                                prof.disponibilidade[key] = atual;
                                renderizarTudo();
                                mostrarToast(`Erro ao salvar disponibilidade: ${err.message || "falha na API"}`);
                            }
                        })();
                    } else {
                        mostrarToast(`Horário ${key.replace(":", " ")} alterado para ${proximo}.`);
                    }
                }
                return;
            }

            const closeProfDrawer = e.target.closest("[data-prof-drawer-close]");
            if (closeProfDrawer) {
                appState.professores.professorSelecionadoId = null;
                appState.professores.modoEdicao = false;
                appState.professores.criandoNovo = false;
                renderizarProfessores();
                return;
            }

            if (e.target.closest("[data-open-generator]")) {
                abrirModalGerarGrade();
                return;
            }

            const genBtn = e.target.closest("[data-gen-action]");
            if (genBtn) {
                const act = genBtn.getAttribute("data-gen-action");
                if (act === "close") fecharModalGerarGrade();
                else if (act === "start") renderizarEtapaGerador("running");
                else if (act === "apply") aplicarGradeOtimizada();
                else if (act === "config") renderizarEtapaGerador("config");
                return;
            }

            if (e.target.closest("[data-open-cmd]")) {
                document.querySelectorAll(".dropdown-menu.is-open").forEach((m) => m.classList.remove("is-open"));
                abrirCommandMenu();
                return;
            }

            const cmdExec = e.target.closest("[data-cmd-exec]");
            if (cmdExec) {
                const cmd = cmdExec.getAttribute("data-cmd-exec");
                fecharCommandMenu();
                if (cmd.startsWith("nav:")) {
                    navegarPara(cmd.replace("nav:", ""));
                } else if (cmd === "action:gerar-grade") {
                    abrirModalGerarGrade();
                } else if (cmd === "action:zerar-grade") {
                    zerarGrade();
                } else if (cmd === "action:reload-server") {
                    recarregarDoServidor();
                } else if (cmd.startsWith("turma:")) {
                    const tId = cmd.replace("turma:", "");
                    navegarPara("tela-matriz", { selecionarTurmaMatriz: tId });
                }
                return;
            }

            const dropTrigger = e.target.closest("[data-dropdown-toggle]");
            if (dropTrigger) {
                const menuId = dropTrigger.getAttribute("data-dropdown-toggle");
                const menu = document.getElementById(menuId);
                if (menu) menu.classList.toggle("is-open");
                return;
            }

            const exportItem = e.target.closest("[data-export-type]");
            if (exportItem) {
                const tipoExp = exportItem.getAttribute("data-export-type") || "";
                document.querySelectorAll(".dropdown-menu.is-open").forEach((m) => m.classList.remove("is-open"));
                if (tipoExp === "Grade oficial (PDF)") imprimirGradeOficial();
                else if (tipoExp === "Grade por professor (PDF)") imprimirGradePorProfessor();
                else if (tipoExp === "Planilha SIAP (XLSX)") exportarXLSX();
                else if (tipoExp === "Ocupação de salas (CSV)") exportarCSV();
                else if (tipoExp === "Agenda (ICS)") exportarICS();
                else mostrarToast(`Exportação ${tipoExp} não reconhecida.`);
                return;
            }

            if (e.target.closest("[data-cmd-close]")) {
                fecharCommandMenu();
                return;
            }

            if (e.target.classList.contains("modal-backdrop")) {
                fecharCommandMenu();
                fecharModalGerarGrade();
                return;
            }

            if (e.target.closest("[data-reload-server]")) {
                document.querySelectorAll(".dropdown-menu.is-open").forEach((m) => m.classList.remove("is-open"));
                recarregarDoServidor();
            }
        });

        document.addEventListener("dragstart", (e) => {
            const unalloc = e.target.closest("[data-unallocated-id]");
            const block = e.target.closest("[data-event-turma]");
            if (unalloc) {
                const id = unalloc.getAttribute("data-unallocated-id");
                appState.dados.movimento = { turmaId: id, diaOrigem: null };
                appState.matriz.turmaEmMovimentoId = id;
                appState.matriz.turmaSelecionadaId = null;
                appState.matriz.diaSelecionado = null;
                appState.matriz.modoEdicaoDrawer = false;
                e.dataTransfer.setData("text/plain", id);
                atualizarDestinosMovimento();
            } else if (block) {
                const id = block.getAttribute("data-event-turma");
                appState.dados.movimento = { turmaId: id, diaOrigem: block.getAttribute("data-event-dia") || null };
                appState.matriz.turmaEmMovimentoId = id;
                appState.matriz.turmaSelecionadaId = null;
                appState.matriz.diaSelecionado = null;
                appState.matriz.modoEdicaoDrawer = false;
                e.dataTransfer.setData("text/plain", id);
                atualizarDestinosMovimento();
            }
        });

        document.addEventListener("dragover", (e) => {
            const cell = e.target.closest("td[data-cell-dia]");
            if (cell && cell.classList.contains("is-drop-valid")) {
                e.preventDefault();
                cell.classList.add("is-drag-over");
            }
        });

        document.addEventListener("dragleave", (e) => {
            const cell = e.target.closest("td.is-drag-over");
            if (cell && (!e.relatedTarget || !cell.contains(e.relatedTarget))) {
                cell.classList.remove("is-drag-over");
            }
        });

        document.addEventListener("dragend", () => {
            ultimoDragEndTs = Date.now();
            document.querySelectorAll("td.is-drag-over").forEach((c) => c.classList.remove("is-drag-over"));
            if (appState.matriz.turmaEmMovimentoId) {
                cancelarMovimentoMatriz();
                renderizarMatriz();
            }
        });

        document.addEventListener("drop", (e) => {
            const cell = e.target.closest("td[data-cell-dia]");
            if (!cell) return;
            e.preventDefault();
            document.querySelectorAll("td.is-drag-over").forEach((c) => c.classList.remove("is-drag-over"));
            const turmaId = e.dataTransfer.getData("text/plain") || appState.matriz.turmaEmMovimentoId;
            const dia = cell.getAttribute("data-cell-dia");
            const slot = cell.getAttribute("data-cell-slot");
            if (turmaId && dia && slot) {
                alocarTurmaEmSlot(turmaId, dia, slot);
            }
        });

        document.addEventListener("input", (e) => {
            if (e.target.id === "matrix-search") {
                appState.matriz.busca = e.target.value;
                renderizarMatriz();
            } else if (e.target.id === "unallocated-search") {
                appState.matriz.buscaNaoAlocadas = e.target.value;
                renderizarMatriz();
            } else if (e.target.id === "espacos-search") {
                appState.espacos.busca = e.target.value;
                renderizarEspacos();
            } else if (e.target.id === "turmas-search") {
                appState.turmas.busca = e.target.value;
                renderizarTurmas();
            } else if (e.target.id === "professores-search") {
                appState.professores.busca = e.target.value;
                renderizarProfessores();
            } else if (e.target.id === "cmd-search-input") {
                renderizarListaComandos(e.target.value);
            }
        });

        document.addEventListener("change", (e) => {
            if (e.target.id === "matrix-filter-curso") {
                appState.matriz.curso = e.target.value;
                renderizarMatriz();
            } else if (e.target.id === "unallocated-sort-col") {
                const novaCol = e.target.value;
                appState.matriz.ordemNaoAlocadasCol = novaCol;
                appState.matriz.ordemNaoAlocadasDir = novaCol === "alunos" ? "desc" : "asc";
                renderizarMatriz();
            } else if (e.target.id === "matrix-filter-periodo") {
                appState.matriz.periodo = e.target.value;
                renderizarMatriz();
            } else if (e.target.id === "matrix-filter-espaco") {
                appState.matriz.espaco = e.target.value;
                renderizarMatriz();
            } else if (e.target.id === "matrix-filter-professor") {
                appState.matriz.professor = e.target.value;
                renderizarMatriz();
            } else if (e.target.id === "turmas-filter-curso") {
                appState.turmas.curso = e.target.value;
                renderizarTurmas();
            } else if (e.target.id === "turmas-filter-periodo") {
                appState.turmas.periodo = e.target.value;
                renderizarTurmas();
            } else if (e.target.id === "turmas-filter-ambiente") {
                appState.turmas.ambiente = e.target.value;
                renderizarTurmas();
            } else if (e.target.name === "inp-turma-cursos") {
                const selectPer = document.getElementById(`inp-turma-periodo-${e.target.value}`);
                if (selectPer) selectPer.disabled = !e.target.checked;
            }
        });

        let estadoResize = null;
        document.addEventListener("pointerdown", (e) => {
            const handle = e.target.closest("[data-drawer-resizer]");
            if (!handle || e.button !== 0) return;
            e.preventDefault();
            const modo = handle.getAttribute("data-drawer-resizer");
            const container = modo === "triage" ? handle.closest(".triage-split") : handle.closest(".context-drawer");
            if (!container) return;
            estadoResize = { handle, modo, container };
            handle.classList.add("is-dragging");
            document.body.classList.add("is-resizing-drawer");
            if (typeof handle.setPointerCapture === "function") {
                try {
                    handle.setPointerCapture(e.pointerId);
                } catch (_) { /* ignore */ }
            }
        });

        document.addEventListener("pointermove", (e) => {
            if (!estadoResize) return;
            const { modo, container } = estadoResize;
            if (modo === "triage") {
                const rect = container.getBoundingClientRect();
                const minEsq = 260;
                const maxEsq = Math.max(minEsq, Math.floor(rect.width - 320));
                const novaEsq = Math.max(minEsq, Math.min(maxEsq, Math.round(e.clientX - rect.left - 8)));
                document.documentElement.style.setProperty("--triage-left-width", `${novaEsq}px`);
            } else {
                const rect = container.getBoundingClientRect();
                const minLargura = 280;
                const maxLargura = Math.max(minLargura, Math.min(760, Math.floor(window.innerWidth * 0.62)));
                const novaLargura = Math.max(minLargura, Math.min(maxLargura, Math.round(rect.right - e.clientX)));
                document.documentElement.style.setProperty("--drawer-width", `${novaLargura}px`);
            }
        });

        const encerrarResizeDrawer = () => {
            if (!estadoResize) return;
            estadoResize.handle.classList.remove("is-dragging");
            document.body.classList.remove("is-resizing-drawer");
            estadoResize = null;
        };
        document.addEventListener("pointerup", encerrarResizeDrawer);
        document.addEventListener("pointercancel", encerrarResizeDrawer);

        document.addEventListener("dblclick", (e) => {
            const handle = e.target.closest("[data-drawer-resizer]");
            if (!handle) return;
            const modo = handle.getAttribute("data-drawer-resizer");
            if (modo === "triage") {
                document.documentElement.style.removeProperty("--triage-left-width");
            } else {
                document.documentElement.style.removeProperty("--drawer-width");
            }
        });

        document.addEventListener("keydown", (e) => {
            if (e.key === "Escape") {
                const listbox = document.getElementById("edit-alloc-sala-listbox");
                if (listbox && !listbox.hidden) {
                    e.preventDefault();
                    fecharDropdownEspacoDrawer();
                    document.getElementById("edit-alloc-sala-trigger")?.focus();
                    return;
                }
            }
            const modalAberto = document.querySelector('.modal-backdrop.is-open');
            if (e.key === 'Tab' && modalAberto) {
                const campos = [...modalAberto.querySelectorAll('button:not(:disabled), input, select, [tabindex="0"]')].filter((el) => el.getClientRects().length);
                const primeiro = campos[0], ultimo = campos[campos.length - 1];
                if (e.shiftKey && document.activeElement === primeiro) { e.preventDefault(); ultimo?.focus(); }
                else if (!e.shiftKey && document.activeElement === ultimo) { e.preventDefault(); primeiro?.focus(); }
            }
            if ((e.key === 'Enter' || e.key === ' ') && e.target.matches('[data-row-professor], [data-row-turma], [data-row-espaco], td.is-drop-valid, [data-unallocated-id]')) {
                e.preventDefault();
                e.target.click();
                return;
            }
            if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
                e.preventDefault();
                abrirCommandMenu();
            } else if (e.key === "Escape") {
                fecharCommandMenu();
                fecharModalGerarGrade();
                document.querySelectorAll(".dropdown-menu.is-open").forEach((m) => m.classList.remove("is-open"));
                if (modalAberto) return;
                if (appState.matriz.filtrosAbertos) {
                    appState.matriz.filtrosAbertos = false;
                    renderizarChipsFiltrosMatriz();
                    return;
                }
                if (appState.turmas.filtrosAbertos) {
                    appState.turmas.filtrosAbertos = false;
                    renderizarChipsFiltrosTurmas();
                    return;
                }
                if (appState.matriz.turmaEmMovimentoId) {
                    cancelarMovimentoMatriz();
                    renderizarMatriz();
                } else {
                    appState.matriz.turmaSelecionadaId = null;
                    appState.turmas.turmaSelecionadaId = null;
                    appState.turmas.criandoNovo = false;
                    appState.turmas.modoEdicao = false;
                    appState.espacos.espacoSelecionadoId = null;
                    appState.espacos.criandoNovo = false;
                    appState.professores.professorSelecionadoId = null;
                    appState.professores.criandoNovo = false;
                    renderizarTudo();
                }
            }
        });
    }

    function alocarTurmaEmSlot(turmaId, dia, slotId) {
        const turma = appState.dados.turmas.find((t) => t.id === turmaId);
        if (!turma) return;

        const viabilidade = verificarViabilidadeSlot(appState.dados, turma, dia, slotId);
        if (!viabilidade.valido) {
            mostrarToast(`Slot indisponível: ${viabilidade.motivo}`);
            appState.matriz.turmaEmMovimentoId = null;
            appState.matriz.turmaSelecionadaId = null;
            appState.matriz.diaSelecionado = null;
            appState.matriz.modoEdicaoDrawer = false;
            appState.dados.movimento = null;
            renderizarMatriz();
            return;
        }

        moverTurma(appState.dados, turma, { sala: viabilidade.salaSugerida, horario: viabilidade.novoHorario });
        appState.dados.movimento = null;

        appState.matriz.turmaEmMovimentoId = null;
        appState.matriz.turmaSelecionadaId = null;
        appState.matriz.diaSelecionado = null;
        appState.matriz.modoEdicaoDrawer = false;
        renderizarTudo();
        mostrarToast(`${turma.codigo}: ${rotuloHorario(turma)} · ${nomeEspaco(viabilidade.salaSugerida)}${viabilidade.origemSala === "sugerida" ? " (sala sugerida)" : ""} — no rascunho.`);
    }

    async function salvarFormularioEspaco() {
        const nome = document.getElementById("inp-esp-nome").value.trim();
        const codigo = document.getElementById("inp-esp-codigo").value.trim();
        const tipo = document.getElementById("inp-esp-tipo").value;
        const capacidade = Number(document.getElementById("inp-esp-cap").value);
        const pcs = Number(document.getElementById("inp-esp-pcs").value);
        const equipamentos = document
            .getElementById("inp-esp-equip")
            .value.split(",")
            .map((s) => s.trim())
            .filter(Boolean);
        const status = document.getElementById("inp-esp-status").value;
        const observacaoEl = document.getElementById("inp-esp-obs");
        const observacao = observacaoEl ? observacaoEl.value.trim() : undefined;

        if (!nome || !Number.isInteger(capacidade) || capacidade <= 0 || !Number.isInteger(pcs) || pcs < 0) {
            mostrarToast('Informe nome, capacidade positiva e uma quantidade válida de PCs.');
            return;
        }
        if (appState.dados.espacos.some((e) => e.id !== appState.espacos.espacoSelecionadoId && e.nome.toLowerCase() === nome.toLowerCase())) {
            mostrarToast('Já existe um espaço com esse nome.');
            return;
        }

        try {
            if (appState.espacos.criandoNovo) {
                const salvo = await SATIC_DATA.criarEspaco({
                    nome,
                    capacidade,
                    tipo,
                    bloco: codigo || "IC",
                    alocavelIc: true,
                    status,
                    pcs,
                    equipamentos,
                    observacao,
                });
                const novo = {
                    ...salvo,
                    pavimento: salvo.bloco,
                };
                appState.dados.espacos.push(novo);
                appState.espacos.espacoSelecionadoId = novo.id;
                mostrarToast(`Espaço ${nome} salvo no banco de dados.`);
            } else {
                const esp = appState.dados.espacos.find((e) => e.id === appState.espacos.espacoSelecionadoId);
                if (esp) {
                    if (esp.apiId != null) {
                        const atualizado = await SATIC_DATA.atualizarEspaco(esp.apiId, {
                            nome,
                            capacidade,
                            tipo,
                            bloco: codigo || esp.bloco || "IC",
                            alocavelIc: esp.alocavelIc,
                            status,
                            pcs,
                            equipamentos,
                            observacao,
                        });
                        Object.assign(esp, atualizado);
                    } else {
                        esp.nome = nome;
                        esp.codigo = codigo;
                        esp.bloco = codigo || esp.bloco;
                        esp.tipo = tipo;
                        esp.capacidade = capacidade;
                        esp.pcs = pcs;
                        esp.equipamentos = equipamentos;
                        esp.status = status;
                        if (observacao !== undefined) esp.observacao = observacao;
                    }
                    mostrarToast(`Espaço ${nome} atualizado no banco.`);
                }
            }

            appState.espacos.modoEdicao = false;
            appState.espacos.criandoNovo = false;
            renderizarTudo();
        } catch (err) {
            mostrarToast(`Erro ao salvar espaço: ${err.message || "falha na API"}`);
        }
    }

    /* ==========================================================================
       Servidor: carga inicial, rascunho e aviso de indisponibilidade
       ========================================================================== */
    function mostrarStatusApi(estado, mensagem) {
        const box = document.getElementById("api-status");
        if (!box) return;
        box.hidden = estado === "ok";
        const titulo = document.getElementById("api-status-title");
        const msg = document.getElementById("api-status-msg");
        const retry = box.querySelector("[data-api-retry]");
        if (estado === "carregando") {
            titulo.textContent = "Conectando ao servidor…";
            msg.textContent = "Carregando turmas, salas, docentes e regras do SATIC.";
            retry.hidden = true;
        } else if (estado === "erro") {
            titulo.textContent = "Servidor indisponível";
            msg.textContent = `${mensagem} Verifique se a API está no ar (no SATIC-back/ts: npm run local) e tente de novo.`;
            retry.hidden = false;
        }
    }

    async function carregarDoServidor() {
        mostrarStatusApi("carregando");
        try {
            const novo = await window.SATIC_DATA.carregar(appState.dados.semestre || "2026.2");
            appState.dados = novo;
            if (novo.publicada) assinaturaPublicada = assinaturaDados();
            appState.matriz.turmaEmMovimentoId = null;
            mostrarStatusApi("ok");
            renderizarTudo();
            const apiEl = document.getElementById("cfg-api-url");
            if (apiEl) apiEl.textContent = window.SATIC_DATA.baseApi();
            return true;
        } catch (err) {
            mostrarStatusApi("erro", err.message || String(err));
            return false;
        }
    }

    /** @param {boolean} perguntar pede confirmação se houver rascunho (o botão "Descartar" já é a confirmação) */
    async function recarregarDoServidor(perguntar = true) {
        if (confirmandoRascunho) {
            mostrarToast("Aguarde a confirmação em andamento terminar.");
            return;
        }
        document.querySelectorAll(".dropdown-menu.is-open").forEach((m) => m.classList.remove("is-open"));
        if (perguntar && contarRascunho(appState.dados) > 0 && !window.confirm("Descartar as alterações não salvas e recarregar do servidor?")) return;
        try {
            appState.dados = await window.SATIC_DATA.descartarRascunho(appState.dados);
            appState.matriz.turmaEmMovimentoId = null;
            appState.dados.movimento = null;
            renderizarTudo();
            mostrarToast("Dados recarregados do servidor.");
        } catch (err) {
            tratarErroApi(err);
        }
    }

    function tratarErroApi(err) {
        if (err && err.indisponivel) mostrarStatusApi("erro", err.message);
        else mostrarToast(`Erro do servidor: ${err && err.message ? err.message : err}`);
    }

    function atualizarBarraRascunho() {
        const barra = document.getElementById("draft-bar");
        if (!barra) return;
        const n = contarRascunho(appState.dados);
        const recusas = Object.keys(appState.dados.recusas || {}).length;
        barra.hidden = n === 0;
        const contador = document.getElementById("draft-count");
        if (contador) {
            contador.innerHTML = `<span class="mono-num">${n}</span> ${n === 1 ? "alteração não salva" : "alterações não salvas"}${recusas ? ` · <span class="text-danger"><span class="mono-num">${recusas}</span> recusada(s)</span>` : ""}`;
        }
    }

    async function confirmarTudo() {
        if (confirmandoRascunho) return;
        const n = contarRascunho(appState.dados);
        if (n === 0) return;
        confirmandoRascunho = true;
        const enviadoPorId = Object.fromEntries(
            Object.entries(appState.dados.rascunho).map(([k, v]) => [k, JSON.stringify(v)])
        );
        const botoesDraft = [...document.querySelectorAll("[data-draft-action]")];
        botoesDraft.forEach((b) => { b.disabled = true; });
        try {
            const r = await window.SATIC_DATA.confirmarRascunho(appState.dados);
            // Preserva edições locais feitas enquanto a requisição estava em voo
            for (const [tid, mov] of Object.entries(appState.dados.rascunho)) {
                if (JSON.stringify(mov) === enviadoPorId[tid]) continue;
                const tNovo = r.estado.turmas.find((x) => x.id === tid);
                if (!tNovo) continue;
                if (mov.acao === "remover") moverTurma(r.estado, tNovo, { sala: null });
                else moverTurma(r.estado, tNovo, { sala: mov.salaLocalId || (mov.salaId != null ? String(mov.salaId) : tNovo.sala), horario: mov.horario });
            }
            appState.dados = r.estado;
            appState.matriz.turmaEmMovimentoId = null;
            appState.dados.movimento = null;
            renderizarTudo();
            if (r.recusados === 0) mostrarToast(`${r.aceitos} alteração(ões) gravada(s) no servidor.`);
            else {
                const motivos = r.resultados.filter((x) => !x.sucesso).flatMap((x) => (x.violacoes || []).map((v) => v.regra));
                mostrarToast(`${r.aceitos} gravada(s), ${r.recusados} recusada(s) pelo servidor (${[...new Set(motivos)].join(", ")}). As recusadas continuam no rascunho.`);
            }
        } catch (err) {
            tratarErroApi(err);
        } finally {
            confirmandoRascunho = false;
            botoesDraft.forEach((b) => { b.disabled = false; });
        }
    }

    async function resolverViaMotor() {
        if (consultandoMotor) return;
        consultandoMotor = true;
        mostrarToast("Consultando o motor do servidor…");
        try {
            const r = await window.SATIC_DATA.buscarSugestoes(appState.dados);
            renderizarTudo();
            const n = r.plano ? r.plano.mudancas.length : 0;
            mostrarToast(n ? `Motor: ${Object.keys(r.alternativasPorTurma).length} turma(s) com alternativas · plano com ${n} mudança(s).` : "O motor não encontrou alternativas dentro do limite de busca.");
        } catch (err) {
            tratarErroApi(err);
        } finally {
            consultandoMotor = false;
        }
    }

    /* ==========================================================================
       Exportações: ICS (Google Agenda) e PDF (impressão do navegador)
       ========================================================================== */
    function lerDatasSemestre() {
        try {
            return { inicio: localStorage.getItem("satic.semestre.inicio") || "", fim: localStorage.getItem("satic.semestre.fim") || "" };
        } catch (_) {
            return { inicio: "", fim: "" };
        }
    }

    function exportarICS() {
        const salvas = lerDatasSemestre();
        const datasValidas = Boolean(salvas.inicio && salvas.fim && salvas.fim >= salvas.inicio);
        const padrao = EXPORTERS.datasPadraoSemestre(appState.dados.semestre);
        const inicio = datasValidas ? salvas.inicio : padrao.inicio;
        const fim = datasValidas ? salvas.fim : padrao.fim;

        const { conteudo, eventos } = HELPERS.gerarConteudoICS({
            semestre: appState.dados.semestre,
            inicio,
            fim,
            turmas: appState.dados.turmas,
            espacos: appState.dados.espacos,
            dominio: window.SATIC_DATA.dominio(),
        });
        baixarArquivo(conteudo, "text/calendar;charset=utf-8", `satic-${appState.dados.semestre}.ics`);
        const sufixoPadrao = datasValidas ? "" : ` (usando período padrão ${inicio} a ${fim}; ajuste em Configurações se desejar)`;
        mostrarToast(`Agenda exportada (${eventos} eventos semanais)${sufixoPadrao}.`);
    }

    function imprimirDocumentoHtml(html, tituloDocumento) {
        const printRoot = document.getElementById("satic-print-root");
        if (!printRoot) return;
        const tituloOriginal = document.title;
        printRoot.innerHTML = html;
        if (tituloDocumento) document.title = tituloDocumento;

        const limpar = () => {
            document.title = tituloOriginal;
            printRoot.innerHTML = "";
            window.removeEventListener("afterprint", limpar);
        };
        window.addEventListener("afterprint", limpar);
        setTimeout(() => window.print(), 60);
    }

    /** PDF pela impressão do navegador ("Salvar como PDF"): Grade oficial por turno + quadro geral. */
    function imprimirGradeOficial() {
        const html = EXPORTERS.gerarHtmlGradeOficialPDF({
            semestre: appState.dados.semestre,
            publicada: appState.dados.publicada,
            turmas: appState.dados.turmas,
            espacos: appState.dados.espacos,
            conflitos: obterConflitosConsolidados(appState.dados),
            dominio: window.SATIC_DATA.dominio(),
        });
        imprimirDocumentoHtml(html, `SATIC - Grade Oficial ${appState.dados.semestre}`);
    }

    /** PDF pela impressão do navegador ("Salvar como PDF"): Resumo de carga + grade por professor. */
    function imprimirGradePorProfessor() {
        const html = EXPORTERS.gerarHtmlGradeProfessoresPDF({
            semestre: appState.dados.semestre,
            publicada: appState.dados.publicada,
            turmas: appState.dados.turmas,
            professores: appState.dados.professores,
            espacos: appState.dados.espacos,
            dominio: window.SATIC_DATA.dominio(),
        });
        imprimirDocumentoHtml(html, `SATIC - Grade por Professor ${appState.dados.semestre}`);
    }

    function configurarEventosIntegracao() {
        document.addEventListener("click", (e) => {
            const draftBtn = e.target.closest("[data-draft-action]");
            if (draftBtn) {
                if (draftBtn.getAttribute("data-draft-action") === "confirm") confirmarTudo();
                else recarregarDoServidor(false);
                return;
            }
            if (e.target.closest("[data-api-retry]")) {
                carregarDoServidor();
                return;
            }
            if (e.target.closest("[data-motor-resolver]")) {
                resolverViaMotor();
            }
        });

        const { inicio, fim } = lerDatasSemestre();
        const datasPadrao = EXPORTERS.datasPadraoSemestre(appState.dados.semestre);
        const inpInicio = document.getElementById("cfg-inicio-semestre");
        const inpFim = document.getElementById("cfg-fim-semestre");
        if (inpInicio) {
            inpInicio.placeholder = datasPadrao.inicio;
            inpInicio.value = inicio || datasPadrao.inicio;
        }
        if (inpFim) {
            inpFim.placeholder = datasPadrao.fim;
            inpFim.value = fim || datasPadrao.fim;
        }
        document.addEventListener("change", (e) => {
            const chave = e.target.id === "cfg-inicio-semestre" ? "satic.semestre.inicio" : e.target.id === "cfg-fim-semestre" ? "satic.semestre.fim" : null;
            if (!chave) return;
            try { localStorage.setItem(chave, e.target.value); } catch (_) { /* sem armazenamento: só nesta página */ }
        });

        window.addEventListener("beforeunload", (e) => {
            if (contarRascunho(appState.dados) > 0) {
                e.preventDefault();
                e.returnValue = "";
            }
        });
    }

    document.addEventListener("DOMContentLoaded", () => {
        configurarEventos();
        configurarEventosIntegracao();
        renderizarTudo();
        carregarDoServidor();
    });
})();
