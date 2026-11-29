/*
 * Controller das rotas complementares da Dashboard Geral. Mantém a mesma regra
 * de empresa da sessão do controller principal. Incidentes usam os servidores
 * visíveis da sessão para filtrar o Jira.
 */

var dashComplementosModel = require("../models/dashComplementosModel");
var dashGeralModel = require("../models/dashGeralModel");

var CARGOS_INTERNOS = ['INFRATECH'];

function empresaDaSessao(req, res) {
    var usuario = req.usuario || {};
    var cargo = String(usuario.cargo || '').toUpperCase();
    var idEmpresa = Number(usuario.empresa);

    if (CARGOS_INTERNOS.includes(cargo)) {
        res.status(403).json({ erro: 'A equipe interna não acessa dashboards de clientes.' });
        return null;
    }
    if (!Number.isInteger(idEmpresa) || idEmpresa <= 0) {
        res.status(403).json({ erro: 'Empresa da sessão inválida.' });
        return null;
    }
    return idEmpresa;
}

async function incidentes(req, res) {
    var idEmpresa = empresaDaSessao(req, res);
    if (idEmpresa == null) return;

    try {
        // A visibilidade é a mesma já usada pelo dashboard principal; nunca
        // aceitamos empresa/servidores vindos da URL ou do corpo da requisição.
        var servidores = await dashGeralModel.buscarServidoresPermitidos(req.usuario || {});
        var dados = await dashComplementosModel.incidentes({
            idEmpresa: idEmpresa,
            servidoresVisiveis: servidores
        });
        return res.status(200).json(dados);
    } catch (erro) {
        console.warn('[dash-geral] falha ao carregar servidores para incidentes; retornando stub vazio', erro && erro.name);
        return res.status(200).json(dashComplementosModel.incidentesVazios());
    }
}


/* Incidents da Central NOC: mesmo contrato da Visão Geral, porém liberado
 * somente para quem tem acesso à dashboard de NOC.
 */
async function incidentesNoc(req, res) {
    var idEmpresa = empresaDaSessao(req, res);
    if (idEmpresa == null) return;

    try {
        var servidores = await dashGeralModel.buscarServidoresPermitidos(req.usuario || {});
        var dados = await dashComplementosModel.incidentes({
            idEmpresa: idEmpresa,
            servidoresVisiveis: servidores
        });
        return res.status(200).json(dados);
    } catch (erro) {
        console.warn('[dashboard-noc] falha ao carregar incidentes do Jira', erro && erro.name);
        return res.status(200).json(dashComplementosModel.incidentesVazios());
    }
}

/* Histórico de incidentes consumido pela dashboard de confiabilidade. Usa a
 * mesma consulta do Jira da Visão Geral, mas devolve o contrato de histórico
 * que aquela tela espera — sem liberar a API exclusiva da Visão Geral.
 */
async function incidentesSarah(req, res) {
    var idEmpresa = empresaDaSessao(req, res);
    if (idEmpresa == null) return;

    try {
        var servidores = await dashGeralModel.buscarServidoresPermitidos(req.usuario || {});
        var dados = await dashComplementosModel.incidentes({
            idEmpresa: idEmpresa,
            servidoresVisiveis: servidores
        });
        var historico = (Array.isArray(dados.abertos) ? dados.abertos : []).map(function (item) {
            var criado = item.criado_em || new Date(Date.now() - Number(item.minutos || 0) * 60000).toISOString();
            return {
                id: item.id,
                servidor: item.servidor,
                recurso: item.recurso || '',
                valor: item.valor == null ? null : item.valor,
                prioridade: item.prioridade,
                estado: 'aberto',
                criado_em: criado,
                url_jira: item.url_jira
            };
        });
        return res.status(200).json({ historico: historico });
    } catch (erro) {
        console.warn('[dashboard-sarah] falha ao carregar incidentes do Jira', erro && erro.name);
        return res.status(200).json({ historico: [] });
    }
}

module.exports = { incidentes, incidentesNoc, incidentesSarah };
