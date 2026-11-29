/*
 * Fonte única das regras de acesso do site. Este módulo é usado no navegador
 * (menus e proteção de páginas) e no backend (middleware das rotas da API).
 * Alterar este arquivo muda os dois lados — não duplique listas de cargos.
 */
(function (root, factory) {
    if (typeof module === 'object' && module.exports) module.exports = factory();
    else root.InfraTechPermissoes = factory();
})(typeof window !== 'undefined' ? window : globalThis, function () {
    var LOGIN = '/paginas/autenticacao/login/login.html';
    var EMPRESAS = '/paginas/pos-login/empresas/gerenciar_empresa.html';

    /* Os seis dashboards sobreviventes. A ordem define o destino inicial de
     * cada cargo: o primeiro liberado na lista é a página de chegada. */
    var dashboards = [
        { id: 'geral', href: '/dashboard/dash-geral.html', label: 'Visão Geral' },
        { id: 'planejamento', href: '/dashboard/planejamento_financeiro.html', label: 'Planejamento Financeiro' },
        { id: 'versoes', href: '/dashboard/dashboard_versoes.html', label: 'Versões' },
        { id: 'investigacao', href: '/dashboard/especifica-servidor/investigacao-servidor.html', label: 'Investigação e Diagnóstico' },
        { id: 'noc', href: '/paginas/pos-login/dashboards/dashboard_noc.html', label: 'Central NOC' },
        { id: 'sarah', href: '/dashboard/analista/dashboard_sarah.html', label: 'Investigação e Confiabilidade' }
    ];

    var cargos = [
        'INFRATECH', 'GESTOR', 'ANALISTA_DADOS', 'ANALISTA_NOC',
        'ENGENHEIRO_QA', 'GERENTE_FINANCEIRO'
    ];

    /* Cargos que podem receber convite e usar dashboards de cliente. A equipe
     * interna é criada no banco; ela não consome dashboard de cliente. */
    var cargosDeCliente = cargos.filter(function (cargo) { return cargo !== 'INFRATECH'; });

    /* Cada cargo recebe explicitamente suas dashboards e suas funções. Não
     * existe fallback por "cargo desconhecido": ele não ganha acesso algum. */
    var regras = {
        INFRATECH: {
            dashboards: [],
            administrar: false,
            gerenciarEmpresas: true,
            modificarServidores: false,
            servidoresTeste: false,
            editarLimites: false,
            consultarServidores: false
        },
        GESTOR: {
            dashboards: ['geral', 'planejamento', 'versoes', 'investigacao', 'noc', 'sarah'],
            administrar: true,
            gerenciarEmpresas: false,
            modificarServidores: true,
            servidoresTeste: true,
            editarLimites: true,
            consultarServidores: true
        },
        ANALISTA_DADOS: {
            dashboards: ['investigacao', 'sarah'],
            administrar: false,
            gerenciarEmpresas: false,
            modificarServidores: false,
            servidoresTeste: false,
            editarLimites: false,
            consultarServidores: true
        },
        ANALISTA_NOC: {
            dashboards: ['noc'],
            administrar: false,
            gerenciarEmpresas: false,
            modificarServidores: false,
            servidoresTeste: false,
            editarLimites: false,
            consultarServidores: true
        },
        ENGENHEIRO_QA: {
            dashboards: ['versoes'],
            administrar: false,
            gerenciarEmpresas: false,
            modificarServidores: false,
            servidoresTeste: true,
            editarLimites: false,
            consultarServidores: true
        },
        GERENTE_FINANCEIRO: {
            dashboards: ['planejamento'],
            administrar: false,
            gerenciarEmpresas: false,
            modificarServidores: false,
            servidoresTeste: false,
            editarLimites: false,
            consultarServidores: true
        }
    };

    function normalizar(cargo) { return String(cargo || '').trim().toUpperCase(); }

    /* Devolve as permissões do cargo. O terceiro argumento respeita a liberação
     * individual que o gestor pode conceder ao analista de dados. */
    function obter(cargo, podeEditarAlertas) {
        var tipo = normalizar(cargo);
        var regra = regras[tipo];
        if (!regra) return null;

        var permissoes = {
            dashboards: regra.dashboards.slice(),
            administrar: regra.administrar,
            gerenciarEmpresas: regra.gerenciarEmpresas,
            modificarServidores: regra.modificarServidores,
            servidoresTeste: regra.servidoresTeste,
            editarLimites: regra.editarLimites || (tipo === 'ANALISTA_DADOS' && podeEditarAlertas === true),
            consultarServidores: regra.consultarServidores
        };
        dashboards.forEach(function (item) { permissoes[item.id] = permissoes.dashboards.indexOf(item.id) !== -1; });
        return permissoes;
    }

    /* INFRATECH não consome dashboard de cliente: sua casa é Gerenciar Empresas.
     * Os demais caem na primeira dashboard liberada para o cargo. */
    function destino(cargo) {
        if (normalizar(cargo) === 'INFRATECH') return EMPRESAS;
        var perfil = obter(cargo);
        var primeiro = perfil && perfil.dashboards[0];
        var dashboard = dashboards.find(function (item) { return item.id === primeiro; });
        return dashboard ? dashboard.href : LOGIN;
    }

    /* Qualquer página das áreas protegidas passa pelo bloqueio. As rotas que
     * este módulo não conhece serão negadas por podeAcessar(). */
    function protegida(caminho) {
        var rota = String(caminho || '').toLowerCase().split('?')[0];
        return rota.startsWith('/dashboard/') || rota.startsWith('/paginas/pos-login/') ||
            rota === '/planejamento_financeiro.html' || rota === '/html/planejamento_financeiro.html';
    }

    /* Decisão final de acesso a uma página. Aqui não há fallback permissivo:
     * caminho desconhecido dentro de área protegida é negado. */
    function podeAcessar(cargo, caminho) {
        var perfil = obter(cargo);
        if (!perfil) return false;

        var rota = String(caminho || '').toLowerCase().split('?')[0];
        if (rota === '/assets/manuais/manual_instalacao_pdf.pdf') return true;
        var alvo = dashboards.find(function (item) { return item.href.toLowerCase() === rota; });
        if (alvo) return perfil.dashboards.indexOf(alvo.id) !== -1;

        if (rota.indexOf('/paginas/pos-login/empresas/') === 0) return perfil.gerenciarEmpresas;
        if (rota === '/paginas/pos-login/servidores/modificar_servidor.html') return perfil.modificarServidores;
        if (rota === '/paginas/pos-login/servidores/cadastro_servidor.html') return perfil.modificarServidores;
        if (rota === '/paginas/pos-login/dashboards/servidores-de-teste.html') return perfil.servidoresTeste;
        if (rota.indexOf('/paginas/pos-login/funcionarios/') === 0) return perfil.administrar;

        if (!protegida(rota)) return false;
        return false;
    }

    return {
        dashboards: dashboards,
        cargos: cargos,
        cargosDeCliente: cargosDeCliente,
        normalizar: normalizar,
        obter: obter,
        destino: destino,
        protegida: protegida,
        podeAcessar: podeAcessar,
        LOGIN: LOGIN,
        EMPRESAS: EMPRESAS
    };
});
