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
    if (!usuario || window.location.pathname.startsWith('/dashboard/')) return;
    var cabecalho = document.querySelector('.barra-topo, .barra-superior-painel, .content > header, .container_main > .header');
    if (!cabecalho) return;

    var rotulos = {
        '/paginas/pos-login/empresas/gerenciar_empresa.html': 'Gerenciar empresas',
        '/paginas/pos-login/empresas/cadastro_empresa.html': 'Cadastrar empresa',
        '/paginas/pos-login/servidores/cadastro_servidor.html': 'Cadastrar servidor',
        '/paginas/pos-login/servidores/modificar_servidor.html': 'Modificar servidor',
        '/paginas/pos-login/funcionarios/cadastro_token/cadastro_token.html': 'Gerar token',
        '/paginas/pos-login/funcionarios/gerenciar_funcionario/gerenciar_funcionario.html': 'Gerenciar funcionários',
        '/paginas/pos-login/dashboards/dashboard_noc.html': 'Central NOC'
    };
    var titulo = rotulos[window.location.pathname] || document.body.dataset.funcionalidade || document.title.split('|')[0].trim();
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

function criarCategoriaSidebar(classeSecao, iconeSrc, titulo) {
    var categoria = document.createElement("h3");
    categoria.className = "nav-categoria " + classeSecao;

    var icone = document.createElement("img");
    icone.src = iconeSrc;
    icone.alt = "";
    icone.className = "menu-icon-title";

    categoria.appendChild(icone);
    categoria.appendChild(document.createTextNode(titulo));
    return categoria;
}

function criarItemSidebar(item, caminhoAtual) {
    var link = document.createElement("a");
    link.href = item.href;
    link.className = "nav-item";

    var icone = document.createElement("img");
    icone.src = item.icone;
    icone.alt = "";
    icone.className = "menu-icon";

    link.appendChild(icone);
    link.appendChild(document.createTextNode(item.label));

    if (String(item.href || "").toLowerCase() === caminhoAtual) {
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
            icone: "/assets/imgs/dashboards.png"
        };
    });

    var secoes = [
        {
            classe: "secao-dashboards",
            icone: "/assets/imgs/dashboards.png",
            titulo: "Dashboards",
            itens: dashboards
        },
        {
            classe: "secao-servidores",
            icone: "/assets/imgs/servidores.png",
            titulo: "Servidores",
            itens: [
                { href: "/paginas/pos-login/servidores/cadastro_servidor.html", label: "Cadastrar servidor", icone: "/assets/imgs/modificar.png" },
                { href: "/paginas/pos-login/servidores/modificar_servidor.html", label: "Modificar servidor", icone: "/assets/imgs/modificar.png" },
                { href: "/paginas/pos-login/dashboards/servidores-de-teste.html", label: "Servidores de teste", icone: "/assets/imgs/servidores.png" }
            ]
        },
        {
            classe: "secao-funcionarios",
            icone: "/assets/imgs/funcionarios.png",
            titulo: "Funcionários",
            itens: [
                { href: "/paginas/pos-login/funcionarios/gerenciar_funcionario/gerenciar_funcionario.html", label: "Gerenciar acesso", icone: "/assets/imgs/funcionarios.png" },
                { href: "/paginas/pos-login/funcionarios/cadastro_token/cadastro_token.html", label: "Cadastrar token", icone: "/assets/imgs/token.png" }
            ]
        },
        {
            classe: "secao-empresas",
            icone: "/assets/imgs/servidores.png",
            titulo: "Empresas",
            itens: [
                { href: "/paginas/pos-login/empresas/gerenciar_empresa.html", label: "Gerenciar empresas", icone: "/assets/imgs/modificar.png" },
                { href: "/paginas/pos-login/empresas/cadastro_empresa.html", label: "Cadastrar empresa", icone: "/assets/imgs/modificar.png" }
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

    sidebar.querySelectorAll(".nav-categoria, a.nav-item").forEach(function (elemento) {
        elemento.remove();
    });

    var caminhoAtual = String(window.location.pathname || "").toLowerCase();
    var fragmento = document.createDocumentFragment();
    montarSecoesSidebar(tipoAcesso).forEach(function (secao) {
        fragmento.appendChild(criarCategoriaSidebar(secao.classe, secao.icone, secao.titulo));
        secao.itens.forEach(function (item) {
            fragmento.appendChild(criarItemSidebar(item, caminhoAtual));
        });
    });

    var logout = sidebar.querySelector(".btn-logout");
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

// Algumas telas pós-login não chamam validarSessao() no body. Ainda assim,
// quando já existe uma sessão, elas recebem a mesma navegação lateral.
document.addEventListener("DOMContentLoaded", function () {
    atualizarRelogio();
    window.setInterval(atualizarRelogio, 60000);
    var sidebar = document.querySelector("aside.header-left");
    if (!sidebar) return;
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
