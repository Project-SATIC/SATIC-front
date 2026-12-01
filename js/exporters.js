/**
 * SATIC — Exportadores puros (PDF oficial, PDF por professor, CSV de ocupação, XLSX SIAP)
 * Arquivo: js/exporters.js
 * Objetivo: gerar documentos limpos e estruturados sem dependências externas, testável em Node.
 */
(function (root) {
    const HELPERS = root.SATIC_HELPERS || {};
    const escapar = HELPERS.escapar || ((v) => String(v ?? "").replace(/[&<>"']/g, (c) => ({
        "&": "&amp;", "<": "&lt;", ">": "&gt;", "\"": "&quot;", "'": "&#39;"
    })[c]));

    const TURNOS_ORDEM = [
        { letra: "M", nome: "Manhã" },
        { letra: "T", nome: "Tarde" },
        { letra: "N", nome: "Noite" }
    ];

    const DIAS_BASE = [
        { id: "SEG", rotulo: "Segunda (SEG)" },
        { id: "TER", rotulo: "Terça (TER)" },
        { id: "QUA", rotulo: "Quarta (QUA)" },
        { id: "QUI", rotulo: "Quinta (QUI)" },
        { id: "SEX", rotulo: "Sexta (SEX)" }
    ];
    const DIA_SAB = { id: "SAB", rotulo: "Sábado (SAB)" };

    function datasPadraoSemestre(semestre, referencia = new Date()) {
        const match = String(semestre || "").trim().match(/^(\d{4})\.([12])$/);
        const ano = match ? match[1] : String(referencia.getFullYear());
        const periodo = match ? match[2] : "2";
        if (periodo === "1") {
            return { inicio: `${ano}-03-02`, fim: `${ano}-07-04` };
        }
        return { inicio: `${ano}-08-03`, fim: `${ano}-12-12` };
    }

    function formatarDataHoraEmissao(data) {
        const d = data instanceof Date && !Number.isNaN(data.getTime()) ? data : new Date();
        const pad = (n) => String(n).padStart(2, "0");
        return `${pad(d.getDate())}/${pad(d.getMonth() + 1)}/${d.getFullYear()} às ${pad(d.getHours())}:${pad(d.getMinutes())}`;
    }

    function classeCursoPDF(curso) {
        const c = String(curso || "").toUpperCase();
        const partes = c.split(/[,/]+/).map((p) => p.trim()).filter(Boolean);
        if (partes.length > 1) return "print-course-mix";
        if (partes[0] === "CC") return "print-course-cc";
        if (partes[0] === "EC") return "print-course-ec";
        if (partes[0] === "IA") return "print-course-ia";
        return "print-course-mix";
    }

    function obterAulasTurma(turma, dominio) {
        if (Array.isArray(turma.aulas) && turma.aulas.length > 0) return turma.aulas;
        if (!turma.horario || !dominio?.horario?.expandirParaSlotsAtomicos) return [];
        try {
            return dominio.horario.expandirParaSlotsAtomicos(turma.horario);
        } catch (_) {
            return [];
        }
    }

    function formatarRotuloHorario(turma, dominio) {
        if (HELPERS.rotuloHorario) return HELPERS.rotuloHorario(turma, dominio);
        return turma.horario || "Sem horário";
    }

    function formatarDocentesTurma(turma, mapaProfPorId) {
        const lista = Array.isArray(turma.professores) && turma.professores.length > 0
            ? turma.professores
            : (turma.professor ? [turma.professor] : []);
        if (lista.length === 0) return "A definir";
        return lista.map((id) => mapaProfPorId?.get(id)?.curto || id).join(", ");
    }

    function formatarDocentesCompletos(turma, mapaProfPorId) {
        const lista = Array.isArray(turma.professores) && turma.professores.length > 0
            ? turma.professores
            : (turma.professor ? [turma.professor] : []);
        if (lista.length === 0) return "";
        return lista.map((id) => mapaProfPorId?.get(id)?.nome || id).join(", ");
    }

    function formatarSiapesTurma(turma, mapaProfPorId) {
        const lista = Array.isArray(turma.professores) && turma.professores.length > 0
            ? turma.professores
            : (turma.professor ? [turma.professor] : []);
        return lista.map((id) => mapaProfPorId?.get(id)?.siape || "").filter(Boolean).join(", ");
    }

    function cursoPeriodoTexto(turma) {
        const curso = turma.curso || "—";
        const periodo = turma.periodo || "";
        if (!periodo) return curso;
        if (periodo.includes("CC") || periodo.includes("EC") || periodo.includes("IA")) return periodo;
        return `${curso} · ${periodo}`;
    }

    function compararTurmas(a, b) {
        const cA = String(a.curso || "");
        const cB = String(b.curso || "");
        if (cA !== cB) return cA.localeCompare(cB, "pt-BR");
        const pA = String(a.periodo || "ZZZ");
        const pB = String(b.periodo || "ZZZ");
        if (pA !== pB) return pA.localeCompare(pB, "pt-BR", { numeric: true });
        const cod = String(a.codigo || "").localeCompare(String(b.codigo || ""), "pt-BR");
        if (cod !== 0) return cod;
        return String(a.turma || "").localeCompare(String(b.turma || ""), "pt-BR");
    }

    function construirTabelaTurnoPDF({ turnoInfo, relogioTurno, turmasTurno, espacosPorId, disponibilidadeProf = null, dominio }) {
        const slotsSet = new Map();
        let temSabado = false;

        for (const t of turmasTurno) {
            const aulas = obterAulasTurma(t, dominio);
            for (const slot of aulas) {
                const [dia, aulaId] = slot.split("-");
                if (!aulaId || !aulaId.startsWith(turnoInfo.letra)) continue;
                if (dia === "SAB") temSabado = true;
                const chave = `${dia}-${aulaId}`;
                if (!slotsSet.has(chave)) slotsSet.set(chave, []);
                slotsSet.get(chave).push(t);
            }
        }

        if (disponibilidadeProf) {
            for (const aula of relogioTurno) {
                if (disponibilidadeProf[`SAB:${aula.id}`] === "indisponivel") {
                    temSabado = true;
                    break;
                }
            }
        }

        const dias = temSabado ? [...DIAS_BASE, DIA_SAB] : DIAS_BASE;

        const cabecalhos = dias.map((d) => `<th>${escapar(d.rotulo)}</th>`).join("");
        const linhas = relogioTurno.map((aula) => {
            const celulas = dias.map((d) => {
                const chave = `${d.id}-${aula.id}`;
                const lista = (slotsSet.get(chave) || []).slice().sort(compararTurmas);
                const ehIndisponivel = disponibilidadeProf && disponibilidadeProf[`${d.id}:${aula.id}`] === "indisponivel";
                const ehPreferencial = disponibilidadeProf && disponibilidadeProf[`${d.id}:${aula.id}`] === "preferencial";

                if (lista.length === 0) {
                    if (ehIndisponivel) {
                        return `<td class="print-grid-cell print-unavail-cell"><span class="print-unavail-tag">Indisponível</span></td>`;
                    }
                    if (ehPreferencial) {
                        return `<td class="print-grid-cell print-pref-cell"><span class="print-pref-tag">Preferencial</span></td>`;
                    }
                    return `<td class="print-grid-cell print-empty-cell"></td>`;
                }

                const chips = lista.map((t) => {
                    const salaNome = espacosPorId.get(t.sala)?.nome || "Sem sala";
                    const profTexto = formatarDocentesTurma(t);
                    const clsCurso = classeCursoPDF(t.curso);
                    return `
                        <div class="print-class-chip ${clsCurso}">
                            <div class="print-chip-top">
                                <span class="print-chip-code">${escapar(t.codigo)}-${escapar(t.turma)}</span>
                                <span class="print-chip-course">${escapar(cursoPeriodoTexto(t))}</span>
                            </div>
                            <div class="print-chip-title">${escapar(t.disciplina)}</div>
                            <div class="print-chip-meta">${escapar(salaNome)} · ${escapar(profTexto)}</div>
                        </div>`;
                }).join("");

                return `<td class="print-grid-cell">${chips}</td>`;
            }).join("");

            return `
                <tr>
                    <th class="print-time-col" scope="row">
                        <span class="print-slot-id">${escapar(aula.id)}</span>
                        <span class="print-slot-hours">${escapar(aula.inicio)}–${escapar(aula.fim)}</span>
                    </th>
                    ${celulas}
                </tr>`;
        }).join("");

        return `
            <div class="print-shift-block">
                <div class="print-shift-title-row">
                    <h2 class="print-section-title">Turno ${escapar(turnoInfo.nome)}</h2>
                    <span class="print-shift-meta">${escapar(relogioTurno[0]?.inicio || "")} – ${escapar(relogioTurno[relogioTurno.length - 1]?.fim || "")}</span>
                </div>
                <table class="print-grid-table ${temSabado ? "has-sab" : ""}">
                    <thead>
                        <tr>
                            <th class="print-time-col">Horário</th>
                            ${cabecalhos}
                        </tr>
                    </thead>
                    <tbody>
                        ${linhas}
                    </tbody>
                </table>
            </div>`;
    }

    function gerarCabecalhoInstitucional({ titulo, subtitulo, semestre, publicada, dataEmissao }) {
        const statusTexto = publicada ? "Grade Publicada" : "Rascunho Operacional";
        const statusCls = publicada ? "is-published" : "is-draft";
        return `
            <header class="print-header">
                <div class="print-header-brand">
                    <div class="print-inst-line">UFAL · Instituto de Computação (IC) — SATIC</div>
                    <h1 class="print-doc-title">${escapar(titulo)}</h1>
                    <div class="print-doc-sub">${escapar(subtitulo)}</div>
                </div>
                <div class="print-header-meta">
                    <span class="print-status-pill ${statusCls}">${escapar(statusTexto)}</span>
                    <div class="print-meta-line">Semestre letivo: <strong>${escapar(semestre)}</strong></div>
                    <div class="print-meta-line">Emitido em: ${escapar(formatarDataHoraEmissao(dataEmissao))}</div>
                </div>
            </header>`;
    }

    function gerarHtmlGradeOficialPDF({ semestre, publicada = false, turmas = [], espacos = [], conflitos = [], dominio, dataEmissao = new Date() }) {
        const espacosPorId = new Map(espacos.map((e) => [e.id, e]));
        const alocadas = turmas.filter((t) => Boolean(t.sala) && obterAulasTurma(t, dominio).length > 0);
        const naoAlocadas = turmas.filter((t) => !t.sala || obterAulasTurma(t, dominio).length === 0).sort(compararTurmas);
        const salasEmUso = new Set(alocadas.map((t) => t.sala)).size;
        const relogio = dominio?.grade?.RELOGIO_AULAS || [];

        const kpisHtml = `
            <section class="print-kpi-bar" aria-label="Resumo da grade">
                <div class="print-kpi-item"><span class="print-kpi-label">Turmas ofertadas</span><strong class="print-kpi-value">${turmas.length}</strong></div>
                <div class="print-kpi-item"><span class="print-kpi-label">Turmas alocadas</span><strong class="print-kpi-value">${alocadas.length}</strong></div>
                <div class="print-kpi-item"><span class="print-kpi-label">Pendentes</span><strong class="print-kpi-value">${naoAlocadas.length}</strong></div>
                <div class="print-kpi-item"><span class="print-kpi-label">Conflitos ativos</span><strong class="print-kpi-value">${conflitos.length}</strong></div>
                <div class="print-kpi-item"><span class="print-kpi-label">Espaços em uso</span><strong class="print-kpi-value">${salasEmUso} / ${espacos.length}</strong></div>
            </section>
            <div class="print-legend">
                <span class="print-legend-label">Cursos:</span>
                <span class="print-legend-item"><i class="print-legend-swatch print-course-cc"></i>CC (Ciência da Computação)</span>
                <span class="print-legend-item"><i class="print-legend-swatch print-course-ec"></i>EC (Engenharia de Computação)</span>
                <span class="print-legend-item"><i class="print-legend-swatch print-course-ia"></i>IA (Inteligência Artificial)</span>
                <span class="print-legend-item"><i class="print-legend-swatch print-course-mix"></i>Conjunta / Outros</span>
            </div>`;

        const secoesTurno = [];
        for (const turnoInfo of TURNOS_ORDEM) {
            const relogioTurno = relogio.filter((a) => a.turno === turnoInfo.letra);
            const turmasTurno = alocadas.filter((t) =>
                obterAulasTurma(t, dominio).some((slot) => slot.includes(`-${turnoInfo.letra}`))
            );
            if (turmasTurno.length === 0 || relogioTurno.length === 0) continue;

            const quebra = secoesTurno.length > 0 ? " print-page-break" : "";
            secoesTurno.push(`
                <section class="print-shift-section${quebra}">
                    ${construirTabelaTurnoPDF({
                        turnoInfo,
                        relogioTurno,
                        turmasTurno,
                        espacosPorId,
                        dominio
                    })}
                </section>`);
        }

        const linhasResumo = alocadas.slice().sort(compararTurmas).map((t) => {
            const salaNome = espacosPorId.get(t.sala)?.nome || "—";
            return `
                <tr>
                    <td class="mono-num">${escapar(t.codigo)}</td>
                    <td class="mono-num">${escapar(t.turma)}</td>
                    <td>${escapar(t.disciplina)}</td>
                    <td>${escapar(cursoPeriodoTexto(t))}</td>
                    <td>${escapar(formatarDocentesTurma(t))}</td>
                    <td>${escapar(formatarRotuloHorario(t, dominio))}</td>
                    <td class="mono-num">${escapar(t.horario || "—")}</td>
                    <td>${escapar(salaNome)}</td>
                    <td class="mono-num print-num-col">${escapar(t.alunos ?? 0)}</td>
                </tr>`;
        }).join("");

        const tabelaPendentes = naoAlocadas.length > 0 ? `
            <div class="print-unalloc-box">
                <h3 class="print-subsection-title">Turmas sem alocação completa (${naoAlocadas.length})</h3>
                <table class="print-summary-table">
                    <thead>
                        <tr>
                            <th>Código</th>
                            <th>Turma</th>
                            <th>Disciplina</th>
                            <th>Curso / Período</th>
                            <th>Docentes</th>
                            <th>Horário</th>
                            <th>Espaço</th>
                            <th class="print-num-col">Alunos</th>
                        </tr>
                    </thead>
                    <tbody>
                        ${naoAlocadas.map((t) => `
                            <tr>
                                <td class="mono-num">${escapar(t.codigo)}</td>
                                <td class="mono-num">${escapar(t.turma)}</td>
                                <td>${escapar(t.disciplina)}</td>
                                <td>${escapar(cursoPeriodoTexto(t))}</td>
                                <td>${escapar(formatarDocentesTurma(t))}</td>
                                <td>${escapar(formatarRotuloHorario(t, dominio))}</td>
                                <td>${escapar(espacosPorId.get(t.sala)?.nome || "Não alocada")}</td>
                                <td class="mono-num print-num-col">${escapar(t.alunos ?? 0)}</td>
                            </tr>`).join("")}
                    </tbody>
                </table>
            </div>` : "";

        const quadroGeralHtml = `
            <section class="print-summary-section print-page-break">
                <div class="print-shift-title-row">
                    <h2 class="print-section-title">Quadro Geral de Turmas Alocadas (${alocadas.length})</h2>
                    <span class="print-shift-meta">Ordenado por Curso · Período · Código</span>
                </div>
                <table class="print-summary-table">
                    <thead>
                        <tr>
                            <th>Código</th>
                            <th>Turma</th>
                            <th>Disciplina</th>
                            <th>Curso / Período</th>
                            <th>Docentes</th>
                            <th>Horário</th>
                            <th>SIGAA</th>
                            <th>Espaço</th>
                            <th class="print-num-col">Alunos</th>
                        </tr>
                    </thead>
                    <tbody>
                        ${linhasResumo || `<tr><td colspan="9" class="print-empty-row">Nenhuma turma alocada neste semestre.</td></tr>`}
                    </tbody>
                </table>
                ${tabelaPendentes}
            </section>`;

        return `
            <div class="print-document">
                ${gerarCabecalhoInstitucional({
                    titulo: `Grade Horária Oficial · ${semestre}`,
                    subtitulo: "Matriz semanal por turno e quadro consolidado de oferta",
                    semestre,
                    publicada,
                    dataEmissao
                })}
                ${kpisHtml}
                ${secoesTurno.length > 0 ? secoesTurno.join("") : `<p class="print-empty-row">Nenhuma turma alocada na grade semanal.</p>`}
                ${quadroGeralHtml}
            </div>`;
    }

    function gerarHtmlGradeProfessoresPDF({ semestre, publicada = false, turmas = [], professores = [], espacos = [], dominio, dataEmissao = new Date() }) {
        const espacosPorId = new Map(espacos.map((e) => [e.id, e]));
        const relogio = dominio?.grade?.RELOGIO_AULAS || [];

        const turmasPorProf = new Map();
        for (const p of professores) turmasPorProf.set(p.id, []);
        for (const t of turmas) {
            const lista = Array.isArray(t.professores) && t.professores.length > 0
                ? t.professores
                : (t.professor ? [t.professor] : []);
            for (const profId of lista) {
                if (!turmasPorProf.has(profId)) turmasPorProf.set(profId, []);
                turmasPorProf.get(profId).push(t);
            }
        }

        const profsOrdenados = professores.slice().sort((a, b) =>
            String(a.nome || a.id).localeCompare(String(b.nome || b.id), "pt-BR")
        );

        const resumoRows = profsOrdenados.map((p) => {
            const suas = turmasPorProf.get(p.id) || [];
            const alocadasProf = suas.filter((t) => Boolean(t.sala) || obterAulasTurma(t, dominio).length > 0);
            const totalAulas = alocadasProf.reduce((acc, t) => acc + (obterAulasTurma(t, dominio).length || Number(t.aulasSemanais || 0)), 0);
            return `
                <tr>
                    <td>${escapar(p.nome || p.id)}</td>
                    <td class="mono-num">${escapar(p.siape || "—")}</td>
                    <td>${escapar(p.regime || "—")}</td>
                    <td class="mono-num print-num-col">${suas.length}</td>
                    <td class="mono-num print-num-col">${totalAulas}</td>
                    <td class="mono-num print-num-col">${p.cargaMax != null ? escapar(p.cargaMax) : "—"}</td>
                </tr>`;
        }).join("");

        const fichasProfs = profsOrdenados.map((p) => {
            const suas = (turmasPorProf.get(p.id) || []).slice().sort(compararTurmas);
            if (suas.length === 0) return "";

            const aulasTotais = suas.reduce((acc, t) => acc + (obterAulasTurma(t, dominio).length || Number(t.aulasSemanais || 0)), 0);
            const disp = p.disponibilidade || {};

            const tabelasTurnos = [];
            for (const turnoInfo of TURNOS_ORDEM) {
                const relogioTurno = relogio.filter((a) => a.turno === turnoInfo.letra);
                if (relogioTurno.length === 0) continue;
                const temAulaNoTurno = suas.some((t) =>
                    obterAulasTurma(t, dominio).some((slot) => slot.includes(`-${turnoInfo.letra}`))
                );
                const temIndispNoTurno = relogioTurno.some((a) =>
                    ["SEG", "TER", "QUA", "QUI", "SEX", "SAB"].some((d) => disp[`${d}:${a.id}`] === "indisponivel")
                );
                if (!temAulaNoTurno && !temIndispNoTurno) continue;
                tabelasTurnos.push(construirTabelaTurnoPDF({
                    turnoInfo,
                    relogioTurno,
                    turmasTurno: suas,
                    espacosPorId,
                    disponibilidadeProf: disp,
                    dominio
                }));
            }

            const linhasTurmas = suas.map((t) => `
                <tr>
                    <td class="mono-num">${escapar(t.codigo)}</td>
                    <td class="mono-num">${escapar(t.turma)}</td>
                    <td>${escapar(t.disciplina)}</td>
                    <td>${escapar(cursoPeriodoTexto(t))}</td>
                    <td>${escapar(formatarRotuloHorario(t, dominio))}</td>
                    <td class="mono-num">${escapar(t.horario || "—")}</td>
                    <td>${escapar(espacosPorId.get(t.sala)?.nome || "Não alocada")}</td>
                    <td class="mono-num print-num-col">${escapar(t.alunos ?? 0)}</td>
                </tr>`).join("");

            return `
                <section class="print-prof-sheet print-page-break">
                    <div class="print-prof-header">
                        <div>
                            <div class="print-inst-line">UFAL · IC · Grade Individual Docente · ${escapar(semestre)}</div>
                            <h2 class="print-prof-name">${escapar(p.nome || p.id)}</h2>
                        </div>
                        <div class="print-prof-stats">
                            <span>SIAPE: <strong class="mono-num">${escapar(p.siape || "—")}</strong></span>
                            <span>Regime: <strong>${escapar(p.regime || "—")}</strong></span>
                            <span>Turmas: <strong class="mono-num">${suas.length}</strong></span>
                            <span>Carga alocada: <strong class="mono-num">${aulasTotais}${p.cargaMax != null ? ` / ${p.cargaMax}` : ""} aulas/sem</strong></span>
                        </div>
                    </div>
                    <table class="print-summary-table">
                        <thead>
                            <tr>
                                <th>Código</th>
                                <th>Turma</th>
                                <th>Disciplina</th>
                                <th>Curso / Período</th>
                                <th>Horário</th>
                                <th>SIGAA</th>
                                <th>Espaço</th>
                                <th class="print-num-col">Alunos</th>
                            </tr>
                        </thead>
                        <tbody>
                            ${linhasTurmas}
                        </tbody>
                    </table>
                    ${tabelasTurnos.join("")}
                </section>`;
        }).filter(Boolean).join("");

        return `
            <div class="print-document">
                ${gerarCabecalhoInstitucional({
                    titulo: `Grade Horária por Professor · ${semestre}`,
                    subtitulo: "Resumo geral de carga docente e quadros individuais de horários",
                    semestre,
                    publicada,
                    dataEmissao
                })}
                <section class="print-summary-section">
                    <div class="print-shift-title-row">
                        <h2 class="print-section-title">Resumo Geral de Carga Docente (${profsOrdenados.length})</h2>
                        <span class="print-shift-meta">Aulas semanais de 50 minutos</span>
                    </div>
                    <table class="print-summary-table">
                        <thead>
                            <tr>
                                <th>Docente</th>
                                <th>SIAPE</th>
                                <th>Regime</th>
                                <th class="print-num-col">Turmas</th>
                                <th class="print-num-col">Aulas/Sem</th>
                                <th class="print-num-col">Carga Máx</th>
                            </tr>
                        </thead>
                        <tbody>
                            ${resumoRows || `<tr><td colspan="6" class="print-empty-row">Nenhum docente cadastrado.</td></tr>`}
                        </tbody>
                    </table>
                </section>
                ${fichasProfs}
            </div>`;
    }

    function calcularDadosOcupacaoSalas({ turmas = [], espacos = [], dominio }) {
        const slotsTotais = (dominio?.grade?.RELOGIO_AULAS?.length || 16) * 6;
        const salasOrdenadas = espacos.slice().sort((a, b) => {
            const bl = String(a.bloco || "").localeCompare(String(b.bloco || ""), "pt-BR");
            if (bl !== 0) return bl;
            return String(a.nome || "").localeCompare(String(b.nome || ""), "pt-BR");
        });

        return salasOrdenadas.map((sala) => {
            const turmasSala = turmas.filter((t) => t.sala === sala.id);
            const slotsOcupados = new Set();
            let somaAulas = 0;
            let somaAlunos = 0;

            for (const t of turmasSala) {
                const aulas = obterAulasTurma(t, dominio);
                somaAulas += aulas.length;
                somaAlunos += Number(t.alunos || 0);
                for (const s of aulas) slotsOcupados.add(s);
            }

            const aulasOcupadas = slotsOcupados.size > 0 ? slotsOcupados.size : somaAulas;
            const taxaOcupacao = slotsTotais > 0 ? Number(((aulasOcupadas / slotsTotais) * 100).toFixed(1)) : 0;
            const mediaAlunos = turmasSala.length > 0 ? Number((somaAlunos / turmasSala.length).toFixed(1)) : 0;
            const resumoTurmas = turmasSala
                .slice()
                .sort(compararTurmas)
                .map((t) => `${t.codigo}-${t.turma} (${formatarRotuloHorario(t, dominio)})`)
                .join(" | ");

            return {
                sala,
                turmasAlocadas: turmasSala.length,
                aulasOcupadas,
                slotsTotais,
                taxaOcupacao,
                mediaAlunos,
                resumoTurmas
            };
        });
    }

    function escaparCelulaCSV(valor) {
        let texto = String(valor ?? "");
        if (/^[=+@-]/.test(texto)) texto = "'" + texto;
        return `"${texto.replace(/"/g, '""')}"`;
    }

    function gerarCSVOPcupacaoSalas({ semestre, turmas = [], espacos = [], dominio }) {
        const cabecalho = [
            "Semestre",
            "Sala",
            "Bloco",
            "Tipo",
            "Status",
            "Capacidade",
            "PCs",
            "Turmas Alocadas",
            "Aulas Ocupadas/Sem",
            "Slots Totais/Sem",
            "Taxa Ocupacao (%)",
            "Media Alunos/Turma",
            "Turmas e Horarios"
        ];
        const dados = calcularDadosOcupacaoSalas({ turmas, espacos, dominio });
        const linhas = [cabecalho];
        for (const item of dados) {
            const s = item.sala;
            linhas.push([
                semestre || "",
                s.nome || "",
                s.bloco || "",
                s.tipo || "",
                s.status || "Disponível",
                s.capacidade ?? 0,
                s.pcs ?? 0,
                item.turmasAlocadas,
                item.aulasOcupadas,
                item.slotsTotais,
                item.taxaOcupacao.toFixed(1).replace(".", ","),
                item.mediaAlunos.toFixed(1).replace(".", ","),
                item.resumoTurmas
            ]);
        }
        return "\ufeff" + linhas.map((l) => l.map(escaparCelulaCSV).join(";")).join("\r\n");
    }

    /* ==========================================================================
       Gerador ZIP + XLSX (OOXML puro, sem dependências externas)
       ========================================================================== */
    const TABELA_CRC32 = (() => {
        const tabela = new Uint32Array(256);
        for (let i = 0; i < 256; i++) {
            let c = i;
            for (let j = 0; j < 8; j++) {
                c = (c & 1) ? (0xedb88320 ^ (c >>> 1)) : (c >>> 1);
            }
            tabela[i] = c >>> 0;
        }
        return tabela;
    })();

    function calcularCRC32(bytes) {
        let crc = 0xffffffff;
        for (let i = 0; i < bytes.length; i++) {
            crc = TABELA_CRC32[(crc ^ bytes[i]) & 0xff] ^ (crc >>> 8);
        }
        return (crc ^ 0xffffffff) >>> 0;
    }

    const TEXT_ENCODER = new TextEncoder();

    function criarArquivoZip(arquivos) {
        const agora = new Date();
        const dosTime = ((agora.getHours() & 0x1f) << 11) | ((agora.getMinutes() & 0x3f) << 5) | ((agora.getSeconds() >> 1) & 0x1f);
        const dosDate = (((Math.max(1980, agora.getFullYear()) - 1980) & 0x7f) << 9) | (((agora.getMonth() + 1) & 0x0f) << 5) | (agora.getDate() & 0x1f);

        const localParts = [];
        const centralParts = [];
        let offset = 0;

        for (const arq of arquivos) {
            const nomeBytes = TEXT_ENCODER.encode(arq.name);
            const dados = arq.data instanceof Uint8Array ? arq.data : TEXT_ENCODER.encode(String(arq.data));
            const crc = calcularCRC32(dados);

            const local = new Uint8Array(30 + nomeBytes.length);
            const lv = new DataView(local.buffer);
            lv.setUint32(0, 0x04034b50, true);
            lv.setUint16(4, 20, true);
            lv.setUint16(6, 0x0800, true); // UTF-8
            lv.setUint16(8, 0, true); // STORE
            lv.setUint16(10, dosTime, true);
            lv.setUint16(12, dosDate, true);
            lv.setUint32(14, crc, true);
            lv.setUint32(18, dados.length, true);
            lv.setUint32(22, dados.length, true);
            lv.setUint16(26, nomeBytes.length, true);
            lv.setUint16(28, 0, true);
            local.set(nomeBytes, 30);

            localParts.push(local, dados);

            const central = new Uint8Array(46 + nomeBytes.length);
            const cv = new DataView(central.buffer);
            cv.setUint32(0, 0x02014b50, true);
            cv.setUint16(4, 20, true);
            cv.setUint16(6, 20, true);
            cv.setUint16(8, 0x0800, true);
            cv.setUint16(10, 0, true);
            cv.setUint16(12, dosTime, true);
            cv.setUint16(14, dosDate, true);
            cv.setUint32(16, crc, true);
            cv.setUint32(20, dados.length, true);
            cv.setUint32(24, dados.length, true);
            cv.setUint16(28, nomeBytes.length, true);
            cv.setUint16(30, 0, true);
            cv.setUint16(32, 0, true);
            cv.setUint16(34, 0, true);
            cv.setUint16(36, 0, true);
            cv.setUint32(38, 0, true);
            cv.setUint32(42, offset, true);
            central.set(nomeBytes, 46);

            centralParts.push(central);
            offset += local.length + dados.length;
        }

        const cdOffset = offset;
        let cdSize = 0;
        for (const c of centralParts) cdSize += c.length;

        const eocd = new Uint8Array(22);
        const ev = new DataView(eocd.buffer);
        ev.setUint32(0, 0x06054b50, true);
        ev.setUint16(4, 0, true);
        ev.setUint16(6, 0, true);
        ev.setUint16(8, arquivos.length, true);
        ev.setUint16(10, arquivos.length, true);
        ev.setUint32(12, cdSize, true);
        ev.setUint32(16, cdOffset, true);
        ev.setUint16(20, 0, true);

        const total = offset + cdSize + eocd.length;
        const saida = new Uint8Array(total);
        let pos = 0;
        for (const p of localParts) { saida.set(p, pos); pos += p.length; }
        for (const c of centralParts) { saida.set(c, pos); pos += c.length; }
        saida.set(eocd, pos);
        return saida;
    }

    function escaparXml(valor) {
        return String(valor ?? "")
            .replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F]/g, "")
            .replace(/&/g, "&amp;")
            .replace(/</g, "&lt;")
            .replace(/>/g, "&gt;")
            .replace(/"/g, "&quot;")
            .replace(/'/g, "&apos;");
    }

    function sanitizarTextoPlanilha(valor) {
        const s = String(valor ?? "");
        return /^[=+@-]/.test(s) ? "'" + s : s;
    }

    function colunaLetra(idxZero) {
        let n = idxZero + 1;
        let out = "";
        while (n > 0) {
            const rem = (n - 1) % 26;
            out = String.fromCharCode(65 + rem) + out;
            n = Math.floor((n - 1) / 26);
        }
        return out;
    }

    function gerarXmlPlanilha({ colunas, linhas }) {
        const numCols = colunas.length;
        const ultimaCol = colunaLetra(Math.max(0, numCols - 1));
        const totalLinhas = 1 + linhas.length;

        const colsXml = colunas.map((c, idx) =>
            `<col min="${idx + 1}" max="${idx + 1}" width="${c.width || 16}" customWidth="1"/>`
        ).join("");

        const headerCells = colunas.map((c, idx) => {
            const ref = `${colunaLetra(idx)}1`;
            return `<c r="${ref}" s="1" t="inlineStr"><is><t xml:space="preserve">${escaparXml(c.title)}</t></is></c>`;
        }).join("");
        const rowsXml = [`<row r="1" ht="22" customHeight="1">${headerCells}</row>`];

        linhas.forEach((linha, rIdx) => {
            const rowNum = rIdx + 2;
            const zebra = rIdx % 2 === 1;
            const cells = colunas.map((c, cIdx) => {
                const ref = `${colunaLetra(cIdx)}${rowNum}`;
                const val = linha[cIdx];
                if (typeof val === "number" && Number.isFinite(val)) {
                    const ehDecimal = c.format === "decimal";
                    const styleId = ehDecimal ? (zebra ? 7 : 6) : (zebra ? 5 : 4);
                    return `<c r="${ref}" s="${styleId}" t="n"><v>${val}</v></c>`;
                }
                const styleId = zebra ? 3 : 2;
                const texto = sanitizarTextoPlanilha(val);
                return `<c r="${ref}" s="${styleId}" t="inlineStr"><is><t xml:space="preserve">${escaparXml(texto)}</t></is></c>`;
            }).join("");
            rowsXml.push(`<row r="${rowNum}" ht="19" customHeight="1">${cells}</row>`);
        });

        return `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<worksheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main">
  <dimension ref="A1:${ultimaCol}${totalLinhas}"/>
  <sheetViews>
    <sheetView workbookViewId="0">
      <pane ySplit="1" topLeftCell="A2" activePane="bottomLeft" state="frozen"/>
    </sheetView>
  </sheetViews>
  <sheetFormatPr defaultRowHeight="19"/>
  <cols>${colsXml}</cols>
  <sheetData>${rowsXml.join("")}</sheetData>
  <autoFilter ref="A1:${ultimaCol}${totalLinhas}"/>
</worksheet>`;
    }

    function gerarXLSXPlanilhaSIAP({ semestre, turmas = [], espacos = [], professores = [], dominio }) {
        const espacosPorId = new Map(espacos.map((e) => [e.id, e]));
        const profPorId = new Map(professores.map((p) => [p.id, p]));

        // Aba 1: Oferta SIAP
        const colunasSiap = [
            { title: "Código", width: 13 },
            { title: "Turma", width: 9 },
            { title: "Disciplina", width: 38 },
            { title: "Curso", width: 12 },
            { title: "Período", width: 20 },
            { title: "CH", width: 8 },
            { title: "Aulas/Sem", width: 11 },
            { title: "Docentes", width: 32 },
            { title: "SIAPE", width: 18 },
            { title: "Alunos", width: 10 },
            { title: "Horário SIGAA", width: 16 },
            { title: "Horário Legível", width: 28 },
            { title: "Espaço", width: 22 },
            { title: "Bloco", width: 12 },
            { title: "Ambiente", width: 14 },
            { title: "Situação", width: 14 }
        ];

        const linhasSiap = turmas.slice().sort(compararTurmas).map((t) => {
            const esp = espacosPorId.get(t.sala);
            const aulasCount = obterAulasTurma(t, dominio).length || Number(t.aulasSemanais || 0);
            const situacao = t.status === "DEFINITIVA" ? "Definitiva" : (t.status === "EXTERNA_FIXA" ? "Externa fixa" : (t.sala ? "Rascunho" : "Não alocada"));
            return [
                t.codigo || "",
                t.turma || "",
                t.disciplina || "",
                t.curso || "",
                t.periodo || "",
                Number(t.cargaHoraria || 0),
                aulasCount,
                formatarDocentesCompletos(t, profPorId) || "A definir",
                formatarSiapesTurma(t, profPorId),
                Number(t.alunos ?? 0),
                t.horario || "",
                formatarRotuloHorario(t, dominio),
                esp?.nome || "",
                esp?.bloco || "",
                t.ambienteExigido || "",
                situacao
            ];
        });

        // Aba 2: Ocupação de Salas
        const colunasSalas = [
            { title: "Sala", width: 24 },
            { title: "Bloco", width: 14 },
            { title: "Tipo", width: 16 },
            { title: "Status", width: 14 },
            { title: "Capacidade", width: 12 },
            { title: "PCs", width: 9 },
            { title: "Turmas Alocadas", width: 16 },
            { title: "Aulas Ocupadas", width: 16 },
            { title: "Taxa Ocupacao (%)", width: 18, format: "decimal" }
        ];
        const dadosSalas = calcularDadosOcupacaoSalas({ turmas, espacos, dominio });
        const linhasSalas = dadosSalas.map((d) => [
            d.sala.nome || "",
            d.sala.bloco || "",
            d.sala.tipo || "",
            d.sala.status || "Disponível",
            Number(d.sala.capacidade ?? 0),
            Number(d.sala.pcs ?? 0),
            d.turmasAlocadas,
            d.aulasOcupadas,
            d.taxaOcupacao
        ]);

        // Aba 3: Carga Docente
        const colunasProfs = [
            { title: "Docente", width: 34 },
            { title: "SIAPE", width: 14 },
            { title: "Regime", width: 10 },
            { title: "Carga Max", width: 11 },
            { title: "Turmas", width: 10 },
            { title: "Aulas/Sem", width: 12 },
            { title: "Disciplinas", width: 48 }
        ];
        const turmasPorProf = new Map();
        for (const p of professores) turmasPorProf.set(p.id, []);
        for (const t of turmas) {
            const lista = Array.isArray(t.professores) && t.professores.length > 0
                ? t.professores
                : (t.professor ? [t.professor] : []);
            for (const id of lista) {
                if (!turmasPorProf.has(id)) turmasPorProf.set(id, []);
                turmasPorProf.get(id).push(t);
            }
        }
        const linhasProfs = professores
            .slice()
            .sort((a, b) => String(a.nome || a.id).localeCompare(String(b.nome || b.id), "pt-BR"))
            .map((p) => {
                const suas = (turmasPorProf.get(p.id) || []).slice().sort(compararTurmas);
                const aulasSem = suas.reduce((acc, t) => acc + (obterAulasTurma(t, dominio).length || Number(t.aulasSemanais || 0)), 0);
                const discTexto = suas.map((t) => `${t.codigo}-${t.turma} (${t.disciplina})`).join("; ");
                return [
                    p.nome || p.id,
                    p.siape || "",
                    p.regime || "",
                    p.cargaMax != null ? Number(p.cargaMax) : "",
                    suas.length,
                    aulasSem,
                    discTexto
                ];
            });

        const sheet1 = gerarXmlPlanilha({ colunas: colunasSiap, linhas: linhasSiap });
        const sheet2 = gerarXmlPlanilha({ colunas: colunasSalas, linhas: linhasSalas });
        const sheet3 = gerarXmlPlanilha({ colunas: colunasProfs, linhas: linhasProfs });

        const contentTypes = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types">
  <Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/>
  <Default Extension="xml" ContentType="application/xml"/>
  <Override PartName="/xl/workbook.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml"/>
  <Override PartName="/xl/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.styles+xml"/>
  <Override PartName="/xl/worksheets/sheet1.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/>
  <Override PartName="/xl/worksheets/sheet2.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/>
  <Override PartName="/xl/worksheets/sheet3.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/>
</Types>`;

        const rels = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">
  <Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="xl/workbook.xml"/>
</Relationships>`;

        const workbook = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<workbook xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships">
  <sheets>
    <sheet name="Oferta SIAP" sheetId="1" r:id="rId1"/>
    <sheet name="Ocupacao Salas" sheetId="2" r:id="rId2"/>
    <sheet name="Carga Docente" sheetId="3" r:id="rId3"/>
  </sheets>
</workbook>`;

        const workbookRels = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">
  <Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/worksheet" Target="worksheets/sheet1.xml"/>
  <Relationship Id="rId2" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/worksheet" Target="worksheets/sheet2.xml"/>
  <Relationship Id="rId3" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/worksheet" Target="worksheets/sheet3.xml"/>
  <Relationship Id="rId4" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/styles" Target="styles.xml"/>
</Relationships>`;

        const styles = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<styleSheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main">
  <fonts count="2">
    <font><sz val="10"/><color rgb="FF0F172A"/><name val="Calibri"/></font>
    <font><b/><sz val="10"/><color rgb="FFFFFFFF"/><name val="Calibri"/></font>
  </fonts>
  <fills count="4">
    <fill><patternFill patternType="none"/></fill>
    <fill><patternFill patternType="gray125"/></fill>
    <fill><patternFill patternType="solid"><fgColor rgb="FF1E3A5F"/></patternFill></fill>
    <fill><patternFill patternType="solid"><fgColor rgb="FFF8FAFC"/></patternFill></fill>
  </fills>
  <borders count="2">
    <border><left/><right/><top/><bottom/><diagonal/></border>
    <border>
      <left style="thin"><color rgb="FFCBD5E1"/></left>
      <right style="thin"><color rgb="FFCBD5E1"/></right>
      <top style="thin"><color rgb="FFCBD5E1"/></top>
      <bottom style="thin"><color rgb="FFCBD5E1"/></bottom>
      <diagonal/>
    </border>
  </borders>
  <cellStyleXfs count="1">
    <xf numFmtId="0" fontId="0" fillId="0" borderId="0"/>
  </cellStyleXfs>
  <cellXfs count="8">
    <xf numFmtId="0" fontId="0" fillId="0" borderId="0" xfId="0"/>
    <xf numFmtId="0" fontId="1" fillId="2" borderId="1" xfId="0" applyFont="1" applyFill="1" applyBorder="1" applyAlignment="1"><alignment vertical="center" wrapText="1"/></xf>
    <xf numFmtId="0" fontId="0" fillId="0" borderId="1" xfId="0" applyBorder="1" applyAlignment="1"><alignment vertical="center"/></xf>
    <xf numFmtId="0" fontId="0" fillId="3" borderId="1" xfId="0" applyFill="1" applyBorder="1" applyAlignment="1"><alignment vertical="center"/></xf>
    <xf numFmtId="1" fontId="0" fillId="0" borderId="1" xfId="0" applyNumberFormat="1" applyBorder="1" applyAlignment="1"><alignment vertical="center"/></xf>
    <xf numFmtId="1" fontId="0" fillId="3" borderId="1" xfId="0" applyNumberFormat="1" applyFill="1" applyBorder="1" applyAlignment="1"><alignment vertical="center"/></xf>
    <xf numFmtId="2" fontId="0" fillId="0" borderId="1" xfId="0" applyNumberFormat="1" applyBorder="1" applyAlignment="1"><alignment vertical="center"/></xf>
    <xf numFmtId="2" fontId="0" fillId="3" borderId="1" xfId="0" applyNumberFormat="1" applyFill="1" applyBorder="1" applyAlignment="1"><alignment vertical="center"/></xf>
  </cellXfs>
  <cellStyles count="1">
    <cellStyle name="Normal" xfId="0" builtinId="0"/>
  </cellStyles>
</styleSheet>`;

        return criarArquivoZip([
            { name: "[Content_Types].xml", data: contentTypes },
            { name: "_rels/.rels", data: rels },
            { name: "xl/workbook.xml", data: workbook },
            { name: "xl/_rels/workbook.xml.rels", data: workbookRels },
            { name: "xl/styles.xml", data: styles },
            { name: "xl/worksheets/sheet1.xml", data: sheet1 },
            { name: "xl/worksheets/sheet2.xml", data: sheet2 },
            { name: "xl/worksheets/sheet3.xml", data: sheet3 }
        ]);
    }

    root.SATIC_EXPORTERS = {
        datasPadraoSemestre,
        gerarHtmlGradeOficialPDF,
        gerarHtmlGradeProfessoresPDF,
        gerarCSVOPcupacaoSalas,
        gerarCSVOcupacaoSalas: gerarCSVOPcupacaoSalas,
        gerarXLSXPlanilhaSIAP
    };
})(typeof window !== "undefined" ? window : globalThis);
