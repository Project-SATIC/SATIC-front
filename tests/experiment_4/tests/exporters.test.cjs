/**
 * Testes unitários dos exportadores (js/exporters.js) contra os módulos reais do servidor.
 */
const { test, before } = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const vm = require("node:vm");
const { pathToFileURL } = require("node:url");

const BACK_TS = process.env.SATIC_BACK_TS || path.resolve(__dirname, "../../../../SATIC-back/ts");
const temBack = fs.existsSync(path.join(BACK_TS, "src/shared/grade.ts"));
const opts = { skip: !temBack && "SATIC-back não encontrado ao lado (defina SATIC_BACK_TS)" };

let E;
let grade;
let horario;

before(async () => {
    const context = {
        window: {},
        globalThis: {},
        TextEncoder,
        Date,
    };
    context.globalThis = context.window;
    vm.runInNewContext(fs.readFileSync(path.join(__dirname, "../js/helpers.js"), "utf8"), context);
    vm.runInNewContext(fs.readFileSync(path.join(__dirname, "../js/exporters.js"), "utf8"), context);
    E = context.window.SATIC_EXPORTERS;
    if (temBack) {
        grade = await import(pathToFileURL(path.join(BACK_TS, "src/shared/grade.ts")).href);
        horario = await import(pathToFileURL(path.join(BACK_TS, "src/shared/horario-sigaa.ts")).href);
    }
});

/** Lê entradas de um arquivo ZIP (método STORE = 0) para validar estrutura OOXML. */
function lerEntradasZip(bytes) {
    const buf = Buffer.from(bytes);
    assert.equal(buf.readUInt32LE(0), 0x04034b50, "Assinatura Local File Header inválida");
    const eocdOffset = buf.lastIndexOf(Buffer.from([0x50, 0x4b, 0x05, 0x06]));
    assert.ok(eocdOffset >= 0, "EOCD não encontrado no ZIP");

    const totalEntradas = buf.readUInt16LE(eocdOffset + 10);
    const cdOffset = buf.readUInt32LE(eocdOffset + 16);
    const entradas = new Map();
    let ptr = cdOffset;

    for (let i = 0; i < totalEntradas; i++) {
        assert.equal(buf.readUInt32LE(ptr), 0x02014b50, "Assinatura Central Directory inválida");
        const method = buf.readUInt16LE(ptr + 10);
        const compSize = buf.readUInt32LE(ptr + 20);
        const nameLen = buf.readUInt16LE(ptr + 28);
        const extraLen = buf.readUInt16LE(ptr + 30);
        const commentLen = buf.readUInt16LE(ptr + 32);
        const localOffset = buf.readUInt32LE(ptr + 42);
        const name = buf.subarray(ptr + 46, ptr + 46 + nameLen).toString("utf8");

        assert.equal(method, 0, `Método deve ser STORE (0) para ${name}`);
        const localNameLen = buf.readUInt16LE(localOffset + 26);
        const localExtraLen = buf.readUInt16LE(localOffset + 28);
        const dataStart = localOffset + 30 + localNameLen + localExtraLen;
        entradas.set(name, buf.subarray(dataStart, dataStart + compSize).toString("utf8"));

        ptr += 46 + nameLen + extraLen + commentLen;
    }
    return entradas;
}

test("datasPadraoSemestre resolve .1, .2 e fallback", () => {
    assert.deepEqual({ ...E.datasPadraoSemestre("2026.1") }, { inicio: "2026-03-02", fim: "2026-07-04" });
    assert.deepEqual({ ...E.datasPadraoSemestre("2026.2") }, { inicio: "2026-08-03", fim: "2026-12-12" });
    const fb = E.datasPadraoSemestre("invalido", new Date("2027-05-10T12:00:00Z"));
    assert.deepEqual({ ...fb }, { inicio: "2027-08-03", fim: "2027-12-12" });
});

test("gerarHtmlGradeOficialPDF gera cabeçalho, turnos, oculta sábado vazio e escapa XSS", opts, () => {
    const dom = { grade, horario };
    const espacos = [{ id: "1", nome: "Sala 02 IC", bloco: "IC", tipo: "Sala", capacidade: 45 }];
    const turmas = [
        {
            id: "1",
            codigo: "COMP360",
            turma: "01",
            disciplina: "Programação <script>alert(1)</script>",
            curso: "CC",
            periodo: "1º",
            professores: ["Alan Silva"],
            alunos: 40,
            sala: "1",
            horario: "24M34",
            aulas: ["SEG-M3", "SEG-M4", "QUA-M3", "QUA-M4"],
        },
        {
            id: "2",
            codigo: "IA001",
            turma: "01",
            disciplina: "Introdução à IA",
            curso: "IA",
            periodo: "1º",
            professores: ["Bia Costa"],
            alunos: 35,
            sala: "1",
            horario: "35N12",
            aulas: ["TER-N1", "TER-N2", "QUI-N1", "QUI-N2"],
        },
        {
            id: "3",
            codigo: "ECOM010",
            turma: "01",
            disciplina: "Pendente",
            curso: "EC",
            periodo: "2º",
            professores: [],
            alunos: 20,
            sala: null,
            horario: "",
            aulas: [],
        },
    ];

    const html = E.gerarHtmlGradeOficialPDF({
        semestre: "2026.2",
        publicada: true,
        turmas,
        espacos,
        conflitos: [{ id: "c1" }],
        dominio: dom,
        dataEmissao: new Date("2026-11-30T15:00:00-03:00"),
    });

    assert.match(html, /UFAL · Instituto de Computação \(IC\) — SATIC/);
    assert.match(html, /Grade Horária Oficial · 2026\.2/);
    assert.match(html, /Grade Publicada/);
    assert.match(html, /Turno Manhã/);
    assert.match(html, /Turno Noite/);
    assert.doesNotMatch(html, /Turno Tarde/, "Turno sem turmas não deve ser renderizado");
    assert.doesNotMatch(html, /Sábado \(SAB\)/, "Sábado vazio deve ser omitido");
    assert.match(html, /Quadro Geral de Turmas Alocadas \(2\)/);
    assert.match(html, /Turmas sem alocação completa \(1\)/);
    assert.doesNotMatch(html, /<script>alert\(1\)<\/script>/);
    assert.match(html, /&lt;script&gt;alert\(1\)&lt;\/script&gt;/);

    // Quando há aula no sábado, coluna SAB aparece
    turmas[0].aulas.push("SAB-M1");
    const htmlSab = E.gerarHtmlGradeOficialPDF({
        semestre: "2026.2",
        publicada: false,
        turmas,
        espacos,
        dominio: dom,
    });
    assert.match(htmlSab, /Sábado \(SAB\)/);
    assert.match(htmlSab, /Rascunho Operacional/);
});

test("gerarHtmlGradeProfessoresPDF gera resumo docente, fichas individuais, indisponibilidades e escapa XSS", opts, () => {
    const dom = { grade, horario };
    const espacos = [{ id: "1", nome: "Lab 01", bloco: "IC" }];
    const professores = [
        {
            id: "Alan Silva",
            nome: "Alan Silva <b>X</b>",
            curto: "Alan Silva",
            siape: "IC-1001",
            regime: "DE",
            cargaMax: 12,
            disponibilidade: { "SEX:M1": "indisponivel", "SEG:M1": "preferencial" },
        },
        {
            id: "Sem Turma",
            nome: "Maria Sem Turma",
            curto: "Maria Turma",
            siape: "IC-1002",
            regime: "40h",
            cargaMax: 16,
            disponibilidade: {},
        },
    ];
    const turmas = [
        {
            id: "1",
            codigo: "COMP360",
            turma: "01",
            disciplina: "Algoritmos",
            curso: "CC",
            periodo: "1º",
            professores: ["Alan Silva"],
            alunos: 42,
            sala: "1",
            horario: "24M34",
            aulas: ["SEG-M3", "SEG-M4", "QUA-M3", "QUA-M4"],
        },
    ];

    const html = E.gerarHtmlGradeProfessoresPDF({
        semestre: "2026.2",
        publicada: false,
        turmas,
        professores,
        espacos,
        dominio: dom,
    });

    assert.match(html, /Grade Horária por Professor · 2026\.2/);
    assert.match(html, /Resumo Geral de Carga Docente \(2\)/);
    assert.match(html, /Alan Silva &lt;b&gt;X&lt;\/b&gt;/);
    assert.doesNotMatch(html, /<b>X<\/b>/);
    assert.match(html, /Indisponível/);
    assert.match(html, /Preferencial/);
    assert.equal((html.match(/class="print-prof-sheet/g) || []).length, 1, "Somente docentes com turmas ganham ficha individual");
});

test("gerarCSVOPcupacaoSalas gera BOM, delimitador ';', cálculo de ocupação e proteção contra fórmula", opts, () => {
    const dom = { grade, horario };
    const espacos = [
        { id: "1", nome: "=SALA01", bloco: "IC", tipo: "Sala", status: "Disponível", capacidade: 50, pcs: 0 },
        { id: "2", nome: "Lab 02", bloco: "IC", tipo: "Laboratório", status: "Manutenção", capacidade: 30, pcs: 30 },
    ];
    const turmas = [
        {
            id: "10",
            codigo: "COMP360",
            turma: "01",
            disciplina: "Prog 1",
            curso: "CC",
            alunos: 40,
            sala: "1",
            horario: "24M34",
            aulas: ["SEG-M3", "SEG-M4", "QUA-M3", "QUA-M4"],
        },
    ];

    const csv = E.gerarCSVOPcupacaoSalas({ semestre: "2026.2", turmas, espacos, dominio: dom });
    assert.equal(csv.charCodeAt(0), 0xfeff, "Deve iniciar com UTF-8 BOM");
    const linhas = csv.slice(1).split("\r\n");
    assert.equal(linhas.length, 3);
    assert.match(linhas[0], /^"Semestre";"Sala";"Bloco"/);
    // 4 aulas / 96 slots = 4.166% -> 4,2%
    assert.match(linhas[1], /"'=SALA01"/);
    assert.match(linhas[1], /"4";"96";"4,2";"40,0"/);
    assert.match(linhas[2], /"Lab 02".*"0";"96";"0,0";"0,0"/);
});

test("gerarXLSXPlanilhaSIAP gera ZIP/OOXML válido com 3 abas, estilos e proteção XML/fórmula", opts, () => {
    const dom = { grade, horario };
    const espacos = [{ id: "1", nome: "Sala 01", bloco: "IC", tipo: "Sala", status: "Disponível", capacidade: 50, pcs: 0 }];
    const professores = [{ id: "Alan Silva", nome: "Alan Silva", siape: "IC-001", regime: "DE", cargaMax: 12 }];
    const turmas = [
        {
            id: "1",
            codigo: "COMP360",
            turma: "01",
            disciplina: "=CMD|'/C calc' & <Teste>",
            curso: "CC",
            periodo: "1º",
            cargaHoraria: 72,
            aulasSemanais: 4,
            professores: ["Alan Silva"],
            alunos: 45,
            sala: "1",
            horario: "24M34",
            aulas: ["SEG-M3", "SEG-M4", "QUA-M3", "QUA-M4"],
            ambienteExigido: "Sala",
            status: "DEFINITIVA",
        },
    ];

    const xlsxBytes = E.gerarXLSXPlanilhaSIAP({ semestre: "2026.2", turmas, espacos, professores, dominio: dom });
    assert.ok(ArrayBuffer.isView(xlsxBytes) && xlsxBytes.byteLength > 0);
    const entradas = lerEntradasZip(xlsxBytes);

    const esperados = [
        "[Content_Types].xml",
        "_rels/.rels",
        "xl/workbook.xml",
        "xl/_rels/workbook.xml.rels",
        "xl/styles.xml",
        "xl/worksheets/sheet1.xml",
        "xl/worksheets/sheet2.xml",
        "xl/worksheets/sheet3.xml",
    ];
    for (const nome of esperados) {
        assert.ok(entradas.has(nome), `Entrada ausente no XLSX: ${nome}`);
    }

    const wb = entradas.get("xl/workbook.xml");
    assert.match(wb, /name="Oferta SIAP"/);
    assert.match(wb, /name="Ocupacao Salas"/);
    assert.match(wb, /name="Carga Docente"/);

    const sheet1 = entradas.get("xl/worksheets/sheet1.xml");
    assert.match(sheet1, /&apos;=CMD\|&apos;\/C calc&apos; &amp; &lt;Teste&gt;/);
    assert.match(sheet1, /COMP360/);
    assert.match(sheet1, /Definitiva/);

    const sheet2 = entradas.get("xl/worksheets/sheet2.xml");
    assert.match(sheet2, /Sala 01/);

    const sheet3 = entradas.get("xl/worksheets/sheet3.xml");
    assert.match(sheet3, /Alan Silva/);
    assert.match(sheet3, /IC-001/);
});
