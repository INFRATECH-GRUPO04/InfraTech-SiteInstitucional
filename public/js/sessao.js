/*
 * Compartilha entre as telas pós-login o carregamento da sessão, o cabeçalho,
 * a sidebar e os redirecionamentos por cargo. A identidade vem do endpoint do
 * backend; o armazenamento do navegador é usado para preencher a interface.
 */
// ----------- Sessao -----------
/* Confere a sessão atual e, se ela existir, preenche os dados visíveis do usuário,
 * aplica os menus permitidos e impede a permanência em páginas sem autorização.
 */
function validarSessao() {
    return carregarSessaoConfiavel().then(function (usuario) {
        if (!usuario) return window.location.replace("/paginas/autenticacao/login/login.html");
        padronizarCabecalhoPosLogin(usuario);
        var nome = usuario.nome;
        var bUsuario = document.getElementById("b_usuario");
        var nomeUsuario = document.getElementById("nome_usuario");
        var cargoUsuario = document.getElementById("cargo_usuario");
        if (bUsuario) bUsuario.textContent = nome;
        if (nomeUsuario) nomeUsuario.textContent = nome;
        if (cargoUsuario) cargoUsuario.textContent = rotuloCargo(usuario.tipoAcesso);
        configurarMenusPorPerfil(usuario.tipoAcesso);
        protegerRotaPorPerfil(usuario.tipoAcesso);
        inicializarMenuLateralResponsivo();
    });
}

function rotuloCargo(cargo) {
    return ({
        INFRATECH: "ADMINISTRADOR INFRATECH",
        GESTOR: "GESTOR",
        ANALISTA_DADOS: "ANALISTA DE DADOS",
        ANALISTA_NOC: "ANALISTA NOC",
        ENGENHEIRO_QA: "ENGENHEIRO DE QA",
        GERENTE_FINANCEIRO: "GERENTE FINANCEIRO"
    })[String(cargo || "").toUpperCase()] || "";
}

/* Consulta o backend, que valida o cookie e devolve os dados atuais do usuário.
 * Em seguida atualiza o sessionStorage para uso visual e remove qualquer senha antiga.
 */
function carregarSessaoConfiavel() {
    return fetch("/login_cadastro/sessao", { credentials: "same-origin", cache: "no-store" })
        .then(function (resposta) { return resposta.ok ? resposta.json() : null; })
        .then(function (usuario) {
            if (!usuario) return null;
            sessionStorage.EMAIL_USUARIO = usuario.email;
            sessionStorage.NOME_USUARIO = usuario.nome;
            sessionStorage.ID_USUARIO = usuario.idFuncionario;
            sessionStorage.ID_EMPRESA = usuario.idEmpresa;
            sessionStorage.NOME_EMPRESA = usuario.nomeEmpresa || '';
            sessionStorage.TIPO_ACESSO = usuario.tipoAcesso;
            sessionStorage.PODE_EDITAR_ALERTAS = String(usuario.podeEditarAlertas === true);
            sessionStorage.PERMISSOES = JSON.stringify(usuario.permissoes || {});
            sessionStorage.removeItem("SENHA_USUARIO");
            padronizarCabecalhoPosLogin(usuario);
            return usuario;
        }).catch(function () { return null; });
}

/* Reaproveita a barra de topo de cada página para mostrar empresa, funcionalidade
 * atual e funcionário conectado, sem depender do texto fixo no HTML de cada tela.
 */
function padronizarCabecalhoPosLogin(usuario) {
    if (!usuario) return;
    var cabecalho = document.querySelector('.cabecalho-padrao, .barra-topo, .barra-superior-painel, .content > header, .container_main > .header');
    if (!cabecalho) return;

    var rotulos = {
        '/dashboard/dash-geral.html': 'Visão Geral',
        '/dashboard/planejamento_financeiro.html': 'Planejamento Financeiro',
        '/dashboard/dashboard_versoes.html': 'Versões',
        '/dashboard/especifica-servidor/investigacao-servidor.html': 'Investigação e Diagnóstico',
        '/paginas/pos-login/dashboards/dashboard_noc.html': 'Central NOC',
        '/dashboard/analista/dashboard_sarah.html': 'Investigação e Confiabilidade',
        '/paginas/pos-login/empresas/gerenciar_empresa.html': 'Gerenciar empresas',
        '/paginas/pos-login/empresas/cadastro_empresa.html': 'Cadastrar empresa',
        '/paginas/pos-login/servidores/cadastro_servidor.html': 'Cadastrar servidor',
        '/paginas/pos-login/servidores/modificar_servidor.html': 'Modificar servidor',
        '/paginas/pos-login/dashboards/servidores-de-teste.html': 'Servidores de teste',
        '/paginas/pos-login/funcionarios/cadastro_token/cadastro_token.html': 'Cadastrar token',
        '/paginas/pos-login/funcionarios/gerenciar_funcionario/gerenciar_funcionario.html': 'Gerenciar acesso'
    };
    var caminho = String(window.location.pathname || '').toLowerCase();
    var titulo = rotulos[caminho] || document.body.dataset.funcionalidade || document.title.split('|')[0].trim();
    var empresa = usuario.nomeEmpresa || sessionStorage.NOME_EMPRESA || 'Empresa';
    cabecalho.className = 'cabecalho-padrao';
    cabecalho.setAttribute('aria-label', 'Contexto da página');
    cabecalho.innerHTML = '';

    var contexto = document.createElement('div');
    contexto.className = 'cabecalho-padrao__contexto';
    var nomeEmpresa = document.createElement('span');
    nomeEmpresa.className = 'cabecalho-padrao__empresa';
    nomeEmpresa.textContent = empresa;
    var separador = document.createElement('span');
    separador.className = 'cabecalho-padrao__separador';
    separador.textContent = '/';
    var funcionalidade = document.createElement('span');
    funcionalidade.className = 'cabecalho-padrao__funcao';
    funcionalidade.textContent = titulo;
    contexto.append(nomeEmpresa, separador, funcionalidade);

    var sessao = document.createElement('div');
    sessao.className = 'cabecalho-padrao__usuario';
    var ponto = document.createElement('span');
    ponto.className = 'cabecalho-padrao__ponto';
    ponto.setAttribute('aria-hidden', 'true');
    var nome = document.createElement('span');
    nome.id = 'nome_usuario';
    nome.textContent = usuario.nome || 'Usuário';
    sessao.append(ponto, nome);
    cabecalho.append(contexto, sessao);
}

function obterDestinoInicial(tipoAcesso) {
    return InfraTechPermissoes.destino(tipoAcesso);
}

/* Redireciona o usuário caso tente abrir diretamente uma dashboard que seu cargo
 * não pode acessar, mesmo que ele não tenha usado os links da sidebar.
 */
function protegerRotaPorPerfil(tipoAcesso) {
    if (InfraTechPermissoes.protegida(window.location.pathname) && !InfraTechPermissoes.podeAcessar(tipoAcesso, window.location.pathname)) {
        window.location.replace(obterDestinoInicial(tipoAcesso));
    }
}

var ICONES_SIDEBAR = {
    "layout-grid": '<rect x="3" y="3" width="7" height="7" rx="1"/><rect x="14" y="3" width="7" height="7" rx="1"/><rect x="14" y="14" width="7" height="7" rx="1"/><rect x="3" y="14" width="7" height="7" rx="1"/>',
    "layout-dashboard": '<rect x="3" y="3" width="7" height="9" rx="1"/><rect x="14" y="3" width="7" height="5" rx="1"/><rect x="14" y="12" width="7" height="9" rx="1"/><rect x="3" y="16" width="7" height="5" rx="1"/>',
    "trending-up": '<polyline points="22 7 13.5 15.5 8.5 10.5 2 17"/><polyline points="16 7 22 7 22 13"/>',
    "git-compare": '<circle cx="18" cy="18" r="3"/><circle cx="6" cy="6" r="3"/><path d="M13 6h3a2 2 0 0 1 2 2v7"/><path d="M11 18H8a2 2 0 0 1-2-2V9"/>',
    "search": '<circle cx="11" cy="11" r="8"/><path d="m21 21-4.3-4.3"/>',
    "activity": '<path d="M22 12h-2.48a2 2 0 0 0-1.93 1.46l-2.35 8.36a.25.25 0 0 1-.48 0L9.24 2.18a.25.25 0 0 0-.48 0l-2.35 8.36A2 2 0 0 1 4.49 12H2"/>',
    "shield-check": '<path d="M20 13c0 5-3.5 7.5-7.66 8.95a1 1 0 0 1-.67-.01C7.5 20.5 4 18 4 13V6a1 1 0 0 1 1-1c2 0 4.5-1.2 6.24-2.72a1.17 1.17 0 0 1 1.52 0C14.51 3.81 17 5 19 5a1 1 0 0 1 1 1z"/><path d="m9 12 2 2 4-4"/>',
    "server": '<rect x="2" y="2" width="20" height="8" rx="2" ry="2"/><rect x="2" y="14" width="20" height="8" rx="2" ry="2"/><line x1="6" y1="6" x2="6.01" y2="6"/><line x1="6" y1="18" x2="6.01" y2="18"/>',
    "plus-circle": '<circle cx="12" cy="12" r="10"/><path d="M8 12h8"/><path d="M12 8v8"/>',
    "sliders-horizontal": '<line x1="21" y1="4" x2="14" y2="4"/><line x1="10" y1="4" x2="3" y2="4"/><line x1="21" y1="12" x2="12" y2="12"/><line x1="8" y1="12" x2="3" y2="12"/><line x1="21" y1="20" x2="16" y2="20"/><line x1="12" y1="20" x2="3" y2="20"/><line x1="14" y1="2" x2="14" y2="6"/><line x1="8" y1="10" x2="8" y2="14"/><line x1="16" y1="18" x2="16" y2="22"/>',
    "flask-conical": '<path d="M10 2v7.527a2 2 0 0 1-.211.896L4.72 20.55a1 1 0 0 0 .9 1.45h12.76a1 1 0 0 0 .9-1.45l-5.069-10.127A2 2 0 0 1 14 9.527V2"/><path d="M8.5 2h7"/><path d="M7 16h10"/>',
    "users": '<path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M22 21v-2a4 4 0 0 0-3-3.87"/><path d="M16 3.13a4 4 0 0 1 0 7.75"/>',
    "user-cog": '<circle cx="18" cy="15" r="3"/><circle cx="9" cy="7" r="4"/><path d="M10 15H6a4 4 0 0 0-4 4v2"/><path d="m21.7 16.4-.9-.3"/><path d="m15.2 13.9-.9-.3"/><path d="m16.6 18.7.3-.9"/><path d="m19.1 12.2.3-.9"/><path d="m19.6 18.7-.4-1"/><path d="m16.8 12.3-.4-1"/><path d="m14.3 16.6 1-.4"/><path d="m20.7 13.8 1-.4"/>',
    "key-round": '<path d="M2.586 17.414A2 2 0 0 0 2 18.828V21a1 1 0 0 0 1 1h3a1 1 0 0 0 1-1v-1a1 1 0 0 1 1-1h1a1 1 0 0 0 1-1v-1a1 1 0 0 1 1-1h.172a2 2 0 0 0 1.414-.586l.814-.814a6.5 6.5 0 1 0-4-4z"/><circle cx="16.5" cy="7.5" r=".5" fill="currentColor"/>',
    "building-2": '<path d="M6 22V4a2 2 0 0 1 2-2h8a2 2 0 0 1 2 2v18Z"/><path d="M6 12H4a2 2 0 0 0-2 2v6a2 2 0 0 0 2 2h2"/><path d="M18 9h2a2 2 0 0 1 2 2v9a2 2 0 0 1-2 2h-2"/><path d="M10 6h4"/><path d="M10 10h4"/><path d="M10 14h4"/><path d="M10 18h4"/>',
    "building": '<rect width="16" height="20" x="4" y="2" rx="2" ry="2"/><path d="M9 22v-4h6v4"/><path d="M8 6h.01"/><path d="M16 6h.01"/><path d="M12 6h.01"/><path d="M12 10h.01"/><path d="M12 14h.01"/><path d="M16 10h.01"/><path d="M16 14h.01"/><path d="M8 10h.01"/><path d="M8 14h.01"/>',
    "plus-square": '<rect width="18" height="18" x="3" y="3" rx="2"/><path d="M8 12h8"/><path d="M12 8v8"/>',
    "book-open": '<path d="M2 3h6a4 4 0 0 1 4 4v14a3 3 0 0 0-3-3H2z"/><path d="M22 3h-6a4 4 0 0 0-4 4v14a3 3 0 0 1 3-3h7z"/>',
    "file-down": '<path d="M15 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V7Z"/><path d="M14 2v4a2 2 0 0 0 2 2h4"/><path d="M12 18v-6"/><path d="m9 15 3 3 3-3"/>',
    "log-out": '<path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4"/><polyline points="16 17 21 12 16 7"/><line x1="21" y1="12" x2="9" y2="12"/>'
};

var ICONES_DASHBOARD = {
    geral: "layout-dashboard",
    planejamento: "trending-up",
    versoes: "git-compare",
    investigacao: "search",
    noc: "activity",
    sarah: "shield-check"
};

function criarIconeSidebar(nomeIcone, classe) {
    var svg = document.createElementNS("http://www.w3.org/2000/svg", "svg");
    svg.setAttribute("viewBox", "0 0 24 24");
    svg.setAttribute("fill", "none");
    svg.setAttribute("stroke", "currentColor");
    svg.setAttribute("stroke-width", "1.9");
    svg.setAttribute("stroke-linecap", "round");
    svg.setAttribute("stroke-linejoin", "round");
    svg.setAttribute("aria-hidden", "true");
    svg.setAttribute("class", classe);
    svg.innerHTML = ICONES_SIDEBAR[nomeIcone] || ICONES_SIDEBAR["layout-grid"];
    return svg;
}

function criarCategoriaSidebar(classeSecao, nomeIcone, titulo) {
    var categoria = document.createElement("h3");
    categoria.className = "nav-categoria " + classeSecao;

    categoria.appendChild(criarIconeSidebar(nomeIcone, "menu-icon-title"));
    categoria.appendChild(document.createTextNode(titulo));
    return categoria;
}

function criarItemSidebar(item, caminhoAtual) {
    var link = document.createElement("a");
    link.href = item.href;
    link.className = "nav-item";

    if (item.download) {
        link.setAttribute("download", typeof item.download === "string" ? item.download : "");
    }

    link.appendChild(criarIconeSidebar(item.icone, "menu-icon"));
    link.appendChild(document.createTextNode(item.label));

    if (!item.download && String(item.href || "").toLowerCase() === caminhoAtual) {
        link.classList.add("ativo");
        link.setAttribute("aria-current", "page");
    }
    return link;
}

function montarSecoesSidebar(tipoAcesso) {
    var dashboards = InfraTechPermissoes.dashboards.map(function (dashboard) {
        return {
            href: dashboard.href,
            label: dashboard.label,
            icone: ICONES_DASHBOARD[dashboard.id] || "layout-dashboard"
        };
    });

    var secoes = [
        {
            classe: "secao-dashboards",
            icone: "layout-grid",
            titulo: "Dashboards",
            itens: dashboards
        },
        {
            classe: "secao-servidores",
            icone: "server",
            titulo: "Servidores",
            itens: [
                { href: "/paginas/pos-login/servidores/cadastro_servidor.html", label: "Cadastrar servidor", icone: "plus-circle" },
                { href: "/paginas/pos-login/servidores/modificar_servidor.html", label: "Modificar servidor", icone: "sliders-horizontal" },
                { href: "/paginas/pos-login/dashboards/servidores-de-teste.html", label: "Servidores de teste", icone: "flask-conical" }
            ]
        },
        {
            classe: "secao-funcionarios",
            icone: "users",
            titulo: "Funcionários",
            itens: [
                { href: "/paginas/pos-login/funcionarios/gerenciar_funcionario/gerenciar_funcionario.html", label: "Gerenciar acesso", icone: "user-cog" },
                { href: "/paginas/pos-login/funcionarios/cadastro_token/cadastro_token.html", label: "Cadastrar token", icone: "key-round" }
            ]
        },
        {
            classe: "secao-empresas",
            icone: "building-2",
            titulo: "Empresas",
            itens: [
                { href: "/paginas/pos-login/empresas/gerenciar_empresa.html", label: "Gerenciar empresas", icone: "building" },
                { href: "/paginas/pos-login/empresas/cadastro_empresa.html", label: "Cadastrar empresa", icone: "plus-square" }
            ]
        },
        {
            classe: "secao-instrucoes",
            icone: "book-open",
            titulo: "Instruções",
            itens: [
                {
                    href: "/assets/manuais/Manual_instalacao_pdf.pdf",
                    label: "Manual de instalação",
                    icone: "file-down",
                    download: "Manual_instalacao_pdf.pdf"
                }
            ]
        }
    ];

    return secoes.map(function (secao) {
        return {
            classe: secao.classe,
            icone: secao.icone,
            titulo: secao.titulo,
            itens: secao.itens.filter(function (item) {
                return InfraTechPermissoes.podeAcessar(tipoAcesso, item.href);
            })
        };
    }).filter(function (secao) {
        return secao.itens.length > 0;
    });
}

/* Monta os itens permitidos da sidebar em ordem fixa e sem duplicação. */
function configurarMenusPorPerfil(tipoAcesso) {
    var sidebar = document.querySelector("aside.header-left");
    if (!sidebar) return;

    var cargoNormalizado = String(tipoAcesso || "").toUpperCase();
    var caminhoAtual = String(window.location.pathname || "").toLowerCase();
    if (sidebar.dataset.perfilMontado === cargoNormalizado && sidebar.dataset.caminhoMontado === caminhoAtual) {
        return;
    }
    sidebar.dataset.perfilMontado = cargoNormalizado;
    sidebar.dataset.caminhoMontado = caminhoAtual;

    sidebar.querySelectorAll(".nav-categoria, a.nav-item").forEach(function (elemento) {
        elemento.remove();
    });

    var fragmento = document.createDocumentFragment();
    montarSecoesSidebar(tipoAcesso).forEach(function (secao) {
        fragmento.appendChild(criarCategoriaSidebar(secao.classe, secao.icone, secao.titulo));
        secao.itens.forEach(function (item) {
            fragmento.appendChild(criarItemSidebar(item, caminhoAtual));
        });
    });

    var logout = sidebar.querySelector(".btn-logout");
    if (logout) {
        var iconeLogout = logout.querySelector(".logout-icon");
        if (iconeLogout && iconeLogout.tagName.toLowerCase() === "img") {
            iconeLogout.replaceWith(criarIconeSidebar("log-out", "logout-icon"));
        }
    }
    sidebar.insertBefore(fragmento, logout || null);

    var logo = sidebar.querySelector(".logo a");
    if (logo) logo.href = obterDestinoInicial(tipoAcesso);
    window.dispatchEvent(new CustomEvent('infratech:sessao-validada', { detail: { tipoAcesso: tipoAcesso } }));
}

/* Adiciona os controles necessários para abrir e fechar a sidebar em telas
 * estreitas. Mantém o estado acessível para leitores de tela, permite fechar
 * com Escape, ao tocar fora, ao escolher um link ou ao voltar para desktop.
 */
function inicializarMenuLateralResponsivo() {
    var sidebar = document.querySelector("aside.header-left");
    if (!sidebar) return;

    /* A validação de sessão pode inicializar o menu em mais de um fluxo. */
    if (document.getElementById("btn_hamburguer_global")) return;

    var btnHamburguer = document.createElement("button");
    btnHamburguer.id = "btn_hamburguer_global";
    btnHamburguer.className = "btn-hamburguer-global";
    btnHamburguer.type = "button";
    btnHamburguer.setAttribute("aria-label", "Abrir menu de navegação");
    sidebar.id = sidebar.id || "navegacao-principal";
    btnHamburguer.setAttribute("aria-controls", sidebar.id);
    btnHamburguer.setAttribute("aria-expanded", "false");
    btnHamburguer.innerHTML = "&#9776;";

    var overlay = document.createElement("div");
    overlay.id = "overlay_sidebar_global";
    overlay.className = "overlay-sidebar-global";

    document.body.prepend(overlay);
    document.body.prepend(btnHamburguer);

    function alternar() {
        var abrir = !sidebar.classList.contains("aberta");
        sidebar.classList.toggle("aberta", abrir);
        overlay.classList.toggle("visivel", abrir);
        document.body.classList.toggle("menu-lateral-aberto", abrir);
        btnHamburguer.setAttribute("aria-expanded", String(abrir));
        btnHamburguer.setAttribute("aria-label", abrir ? "Fechar menu de navegação" : "Abrir menu de navegação");
        btnHamburguer.innerHTML = abrir ? "&times;" : "&#9776;";
        if (abrir) {
            var primeiroLink = sidebar.querySelector("a.nav-item:not([hidden])");
            if (primeiroLink) primeiroLink.focus();
        }
    }

    function fechar() {
        sidebar.classList.remove("aberta");
        overlay.classList.remove("visivel");
        document.body.classList.remove("menu-lateral-aberto");
        btnHamburguer.setAttribute("aria-expanded", "false");
        btnHamburguer.setAttribute("aria-label", "Abrir menu de navegação");
        btnHamburguer.innerHTML = "&#9776;";
    }

    btnHamburguer.addEventListener("click", alternar);
    overlay.addEventListener("click", fechar);
    document.addEventListener("keydown", function (evento) {
        if (evento.key === "Escape" && sidebar.classList.contains("aberta")) {
            fechar();
            btnHamburguer.focus();
        }
    });
    window.addEventListener("resize", function () {
        if (window.matchMedia("(min-width: 992px)").matches) fechar();
    });

    sidebar.addEventListener("click", function (evento) {
        if (evento.target && evento.target.closest(".nav-item, .btn-logout")) {
            fechar();
        }
    });
}

/* Pede ao backend para apagar o cookie e só então envia o navegador ao login. */
function limparSessao() {
    fetch("/login_cadastro/sair", { method: "POST", credentials: "same-origin" }).finally(function () {
        sessionStorage.clear();
        window.location.href = "/paginas/autenticacao/login/login.html";
    });
}

// Atualiza o relógio das dashboards que exibem a hora da leitura.
function atualizarRelogio() {
    var relogio = document.getElementById("relogio");
    if (!relogio) return;
    relogio.textContent = new Intl.DateTimeFormat("pt-BR", {
        day: "2-digit", month: "2-digit", year: "numeric",
        hour: "2-digit", minute: "2-digit"
    }).format(new Date());
}

var _fmtDadosGerados = new Intl.DateTimeFormat("pt-BR", {
    timeZone: "America/Sao_Paulo",
    day: "2-digit", month: "2-digit", year: "numeric",
    hour: "2-digit", minute: "2-digit", hour12: false
});

function formatarDataGeradoEm(valor) {
    if (!valor) return "—";
    var data = new Date(valor);
    if (Number.isNaN(data.getTime())) return "—";
    var partes = {};
    _fmtDadosGerados.formatToParts(data).forEach(function (parte) {
        if (parte.type !== "literal") partes[parte.type] = parte.value;
    });
    var hora = partes.hour === "24" ? "00" : partes.hour;
    return partes.day + "/" + partes.month + "/" + partes.year + " " + hora + ":" + partes.minute;
}

function atualizarDadosGeradosEm(valor, idElemento) {
    var no = document.getElementById(idElemento || "dados-gerados");
    if (!no) return;
    no.textContent = "Dados gerados em " + formatarDataGeradoEm(valor);
    var data = valor ? new Date(valor) : null;
    if (data && !Number.isNaN(data.getTime())) {
        no.dateTime = data.toISOString();
    } else {
        no.removeAttribute("datetime");
    }
}

// Algumas telas pós-login não chamam validarSessao() no body. Ainda assim,
// quando já existe uma sessão, elas recebem a mesma navegação lateral.
document.addEventListener("DOMContentLoaded", function () {
    atualizarRelogio();
    window.setInterval(atualizarRelogio, 60000);
    var sidebar = document.querySelector("aside.header-left");
    if (!sidebar) return;
    if (sessionStorage.TIPO_ACESSO) {
        configurarMenusPorPerfil(sessionStorage.TIPO_ACESSO);
        inicializarMenuLateralResponsivo();
    }
    carregarSessaoConfiavel().then(function (usuario) {
        if (!usuario) return window.location.replace("/paginas/autenticacao/login/login.html");
        padronizarCabecalhoPosLogin(usuario);
        var cargo = document.getElementById("cargo_usuario");
        if (cargo) cargo.textContent = rotuloCargo(usuario.tipoAcesso);
        var nome = document.getElementById("nome_usuario");
        if (nome) nome.textContent = usuario.nome;
        configurarMenusPorPerfil(usuario.tipoAcesso);
        protegerRotaPorPerfil(usuario.tipoAcesso);
        inicializarMenuLateralResponsivo();
    });
});

function aguardar() {
    var divAguardar = document.getElementById("div_aguardar");
    if (divAguardar) {
        divAguardar.style.display = "flex";
    }
}

function finalizarAguardar(texto) {
    var divAguardar = document.getElementById("div_aguardar");
    if (divAguardar) {
        divAguardar.style.display = "none";
    }

    var divErrosLogin = document.getElementById("div_erros_login");
    if (divErrosLogin && texto) {
        divErrosLogin.style.display = "flex";
        divErrosLogin.innerHTML = texto;
    }
}
