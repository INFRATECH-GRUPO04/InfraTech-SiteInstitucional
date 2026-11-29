/* Controla o formulário de servidor e componentes. A página reúne os dados do
 * host e de seus recursos antes de enviá-los às rotas correspondentes.
 */
let contador = 0;
let inputsLista = [];
let temporizadorFeedback = null;

function exibirFeedback(mensagem, tipo = "erro") {
    const banner = document.getElementById("banner_feedback");
    if (!banner) return;

    clearTimeout(temporizadorFeedback);
    banner.textContent = mensagem;
    banner.className = `banner-feedback ${tipo}`;
    banner.hidden = false;
    banner.scrollIntoView({ behavior: "smooth", block: "nearest" });

    temporizadorFeedback = setTimeout(() => {
        banner.hidden = true;
    }, 5000);
}

window.onload = function () {
    validarSessao();
    adicionarComponente("cpu");
    adicionarComponente("ram");
    adicionarComponente("disco");
    adicionarComponente("rede");
};

/* Acrescenta campos para um componente de hardware, com capacidade e limites
 * de alerta configuráveis no próprio formulário.
 */
function adicionarComponente(tipoInit = "cpu") {
    const divPai = document.getElementById("alinhar");
    const div = document.createElement("div");
    div.id = `a${contador}`;
    div.className = "caixa-alocacao";
    inputsLista.push(div.id);

    let isCpu = tipoInit === "cpu";
    let rotulo = "CPU";
    let unidadeCap = "Cores";
    let capPadrao = 8;
    let atencaoPadrao = 75;
    let criticoPadrao = 90;

    if (tipoInit === "ram") {
        rotulo = "Memória RAM";
        unidadeCap = "GB";
        capPadrao = 32;
        atencaoPadrao = 80;
        criticoPadrao = 95;
    } else if (tipoInit === "disco") {
        rotulo = "Disco SSD";
        unidadeCap = "GB";
        capPadrao = 1000;
        atencaoPadrao = 80;
        criticoPadrao = 95;
    } else if (tipoInit === "rede") {
        rotulo = "Rede";
        unidadeCap = "Mbps";
        capPadrao = 1000;
        atencaoPadrao = 75;
        criticoPadrao = 90;
    }

    div.innerHTML = `
        <div class="linha-alocacao">
            <div class="rotulo-alocacao">
                <span class="rotulo-componente-texto">${rotulo}</span>
                <input type="hidden" id="input${contador}" value="${tipoInit}">
            </div>
            <div class="entradas-alocacao" style="margin-left: auto;">
                <div class="grupo-entrada-alocacao">
                    <input type="number" class="controle-formulario" id="input-capacidade${contador}" value="${capPadrao}" min="1">
                    <span id="b${contador}">${unidadeCap}</span>
                </div>
            </div>
        </div>
        <div class="sub-linha-alocacao">
            <div class="grupo-limite-alerta" style="margin-left: 0;">
                <label>Atenção:</label>
                <div class="grupo-entrada-alocacao">
                    <input type="number" class="controle-formulario" id="input-atencao${contador}" value="${atencaoPadrao}" min="1" max="100" style="width: 70px;">
                    <span>%</span>
                </div>
                <label style="margin-left: 15px;">Crítico:</label>
                <div class="grupo-entrada-alocacao">
                    <input type="number" class="controle-formulario" id="input-critico${contador}" value="${criticoPadrao}" min="1" max="100" style="width: 70px;">
                    <span>%</span>
                </div>
            </div>
        </div>
    `;

    divPai.append(div);
    contador++;
}

function removerComponente(id) {
    document.getElementById(id).remove();
    inputsLista = inputsLista.filter(item => item !== id);
}

function trocarComplemento(selectElement, spanId) {
    let span = document.getElementById(spanId);
    if (selectElement.value == "cpu") {
        span.innerHTML = "Cores";
    } else if (selectElement.value == "rede") {
        span.innerHTML = "Mbps";
    } else if (selectElement.value == "ram" || selectElement.value == "disco") {
        span.innerHTML = "GB";
    }
}

/* Valida os dados e cria primeiro o servidor. Com o identificador devolvido,
 * cadastra em sequência os componentes associados a ele.
 */
function cadastrarServidorCompleto() {
    var nomeServidor = document.getElementById("nome_servidor_id").value.trim();
    var localizacaoServidor = document.getElementById("localizacao_servidor_id") ? document.getElementById("localizacao_servidor_id").value.trim() : "";

    if (nomeServidor.length == 0 || nomeServidor.length > 45) {
        exibirFeedback("O nome do servidor deve ter entre 1 e 45 caracteres!", "erro");
        return;
    }

    if (inputsLista.length == 0) {
        exibirFeedback("Adicione pelo menos um componente!", "erro");
        return;
    }

    // Validação individual dos componentes e limites de alerta
    for (let i = 0; i < inputsLista.length; i++) {
        let id = inputsLista[i];
        let indice = id.substring(1);
        let componente = document.getElementById(`input${indice}`).value;
        let capacidade = Number(document.getElementById(`input-capacidade${indice}`).value);
        let limiteAtencao = Number(document.getElementById(`input-atencao${indice}`).value);
        let limiteCritico = Number(document.getElementById(`input-critico${indice}`).value);

        let nomeComp = componente.toUpperCase();
        if (componente === "ram") nomeComp = "Memória RAM";
        if (componente === "disco") nomeComp = "Disco SSD";
        if (componente === "rede") nomeComp = "Rede";

        if (!capacidade || capacidade <= 0) {
            exibirFeedback(`A capacidade do componente ${nomeComp} deve ser maior que zero!`, "erro");
            return;
        }

        if (componente === "cpu" && !Number.isInteger(capacidade)) {
            exibirFeedback("A quantidade de núcleos da CPU deve ser um número inteiro!", "erro");
            return;
        }

        if (isNaN(limiteAtencao) || limiteAtencao < 1 || limiteAtencao > 100) {
            exibirFeedback(`O limite de atenção do componente ${nomeComp} deve estar entre 1% e 100%!`, "erro");
            return;
        }

        if (isNaN(limiteCritico) || limiteCritico < 1 || limiteCritico > 100) {
            exibirFeedback(`O limite crítico do componente ${nomeComp} deve estar entre 1% e 100%!`, "erro");
            return;
        }

        if (limiteAtencao >= limiteCritico) {
            exibirFeedback(`No componente ${nomeComp}, o limite de atenção (${limiteAtencao}%) deve ser menor que o limite crítico (${limiteCritico}%)!`, "erro");
            return;
        }
    }

    var idEmpresa = sessionStorage.ID_EMPRESA;
    if (!idEmpresa) {
        exibirFeedback("Sessão inválida ou empresa não identificada. Redirecionando para o login...", "erro");
        setTimeout(() => {
            window.location.href = "/paginas/autenticacao/login/login.html";
        }, 1200);
        return;
    }

    // 1. Cadastra o Servidor
    fetch("/servidor/cadastrar", {
        method: "POST",
        headers: {
            "Content-Type": "application/json"
        },
        body: JSON.stringify({
            nomeServer: nomeServidor,
            localizacaoServer: localizacaoServidor,
            idEmpresaServer: idEmpresa
        })
    })
        .then(async function (resposta) {
            if (!resposta.ok) {
                let msg = await resposta.text();
                throw new Error(msg || "Houve um erro ao cadastrar o servidor!");
            }
            return resposta.json();
        })
        .then(function (dados) {
            let idServidorCadastrado = dados.idServidor;
            console.log("Servidor cadastrado com sucesso! ID:", idServidorCadastrado);

            // 2. Cadastra os Componentes vinculados ao servidor
            let promises = inputsLista.map(id => {
                let indice = id.substring(1);
                let componente = document.getElementById(`input${indice}`).value;
                let capacidade = Number(document.getElementById(`input-capacidade${indice}`).value);
                let limiteAtencao = Number(document.getElementById(`input-atencao${indice}`).value);
                let limiteCritico = Number(document.getElementById(`input-critico${indice}`).value);
                let valorComponente = 0;

                if (componente == "cpu") valorComponente = 1;
                else if (componente == "ram") valorComponente = 2;
                else if (componente == "disco") valorComponente = 3;
                else if (componente == "rede") valorComponente = 4;

                return fetch("/servidor/cadastrar/componente", {
                    method: "POST",
                    headers: {
                        "Content-Type": "application/json",
                    },
                    body: JSON.stringify({
                        fkServidorServer: idServidorCadastrado,
                        fkComponenteServer: valorComponente,
                        capacidadeServer: capacidade,
                        limiteAtencaoServer: limiteAtencao,
                        limiteCriticoServer: limiteCritico
                    }),
                }).then(res => {
                    if (!res.ok) throw new Error("Erro no componente");
                });
            });

            Promise.all(promises).then(() => {
                exibirFeedback("Servidor e componentes cadastrados com sucesso!", "sucesso");
                document.getElementById("nome_servidor_id").value = "";
                if (document.getElementById("localizacao_servidor_id")) {
                    document.getElementById("localizacao_servidor_id").value = "";
                }
            }).catch(erro => {
                console.log("#ERRO Componentes:", erro);
                exibirFeedback("Servidor cadastrado, mas houve um erro ao salvar um ou mais componentes.", "erro");
            });

        })
        .catch(function (erro) {
            console.log("#ERRO:", erro);
            exibirFeedback(erro.message || "Erro ao cadastrar servidor.", "erro");
        });
}
