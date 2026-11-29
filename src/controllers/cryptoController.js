/*
 * Este arquivo: Gera convites de cadastro, valida as permissões e a quantidade solicitada e coordena a consulta e o consumo dos códigos.
 */
var crypto = require('crypto');
var cryptoModel = require("../models/cryptoModel");

/* Cria um código aleatório para convite. Ele é identificador de uso único e não
 * substitui a sessão do funcionário depois que a conta é criada.
 */
function gerarCodigoToken() {
    let token_prot;
    const hex_verificacao = /^(?=.*[0-9])(?=.*[A-F])[0-9A-F]+$/;

    do {
        token_prot = crypto.randomBytes(3).toString('hex').toUpperCase();
    } while (!hex_verificacao.test(token_prot));

    return token_prot;
}



/* Valida quantidade, perfil e empresa solicitados, gera os códigos e pede ao
 * model que grave os convites com seus limites de uso.
 */
function gerarCodigo(req, res) {
    var qtd_funcionario = Number(req.body.qtdServer);
    var perm_funcionario = req.body.permServer;
    var fkEmpresa = Number(req.body.idEmpresaVincularServer);
    var empresaSessao = Number(req.usuario && req.usuario.empresa);

    if (!Number.isInteger(empresaSessao) || empresaSessao <= 0) {
        return res.status(403).send("Sessão sem empresa válida.");
    }
    if (!Number.isInteger(fkEmpresa) || fkEmpresa !== empresaSessao) {
        return res.status(403).send("Convite permitido apenas para a empresa da sua conta.");
    }

    if (!qtd_funcionario || qtd_funcionario <= 0) {
        return res.status(400).send("Quantidade de funcionários inválida.");
    }

    if (!fkEmpresa || fkEmpresa <= 0) {
        return res.status(400).send("ID da empresa inválido.");
    }

    var perfisPermitidos = require("../../public/js/permissoes").cargosDeCliente;
    if (perm_funcionario === 'COMUM') {
        perm_funcionario = 'ANALISTA_DADOS';
    }
    if (!perfisPermitidos.includes(perm_funcionario)) {
        perm_funcionario = 'ANALISTA_DADOS';
    }

    var token_final = gerarCodigoToken();

    cryptoModel.gerarCodigo(token_final, perm_funcionario, qtd_funcionario, fkEmpresa)
        .then(
            function (resultado) {
                res.json({
                    mensagem: "Código gerado com sucesso!",
                    token: token_final
                });
            }
        ).catch(
            function (erro) {
                console.log(erro);
                res.status(500).json(erro.sqlMessage);
            }
        );
}

/* Registra o uso de um convite após o cadastro, para que ele não seja reutilizado
 * além da quantidade configurada pelo gestor.
 */
function atualizarCodigo(req, res) {
    var id = req.body.idConviteServer;

    cryptoModel.atualizarCodigo(id)
        .then(function (resultado) {

            if (resultado.affectedRows > 0) {

                res.status(200).json({
                    mensagem: "Convite utilizado com sucesso!"
                });

            } else {
                res.status(400).json({
                    mensagem: "Este convite não possui mais utilizações disponíveis."
                });
            }
        })
        .catch(function (erro) {

            console.log(erro);

            res.status(500).json({
                mensagem: "Erro ao atualizar o convite."
            });
        });
}

/* Busca o convite informado e devolve os dados necessários à validação do cadastro. */
function buscarCodigo(req, res) {
    let codigo = req.params.codigo;

    cryptoModel.buscarCodigo(codigo).then((resultado) => {
        if (resultado.length > 0) {
 
            res.status(200).json(resultado);
        } else {
            res.status(204).json([]);
        }
    }).catch(function (erro) {
        console.log(erro);
        console.log("Houve um erro ao buscar a melhor tentativa: ", erro.sqlMessage);
        res.status(500).json(erro.sqlMessage);
    });
}


module.exports = {
    gerarCodigo,
    atualizarCodigo,
    buscarCodigo
};
