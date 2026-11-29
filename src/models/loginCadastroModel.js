/*
 * Este arquivo: Concentra as consultas de autenticação e cadastro: localizar convites, verificar credenciais e gravar funcionários.
 */
var database = require("../database/config")

/* Procura um convite ativo e retorna os dados que a tela usa para orientar
 * o cadastro antes do envio do formulário.
 */
function verificar(codigo) {
    console.log("ACESSEI O USUARIO MODEL \n \n\t\t >> Se aqui der erro de 'Error: connect ECONNREFUSED',\n \t\t >> verifique suas credenciais de acesso ao banco\n \t\t >> e se o servidor de seu BD está rodando corretamente. \n\n function verificar(): ", codigo);
    var instrucaoSql = `
        SELECT codigo, fk_empresa AS idEmpresa, fk_empresa AS fkEmpresa FROM convite WHERE codigo = ?;
    `;
    console.log("Executando a instrução SQL: \n" + instrucaoSql);
    return database.executar(instrucaoSql, [codigo]);
}

/* Localiza a conta pelo e-mail e senha recebidos pelo controller e inclui os
 * dados da empresa e da autorização individual necessários para criar a sessão.
 */
function autenticar(email, senha) {
    var instrucaoSql = `
        SELECT id_funcionario AS idFuncionario, fk_empresa AS idEmpresa, fk_empresa AS fkEmpresa, nome, dt_nascimento AS dataNascimento, dt_nascimento AS dtNascimento, email, senha, cpf, tipo_acesso AS tipoAcesso, status_sistema AS statusSistema, pode_editar_alertas AS podeEditarAlertas, dt_cadastro AS dtCadastro
        FROM funcionario
        WHERE email = ? AND senha = ? AND status_sistema = 1;
    `;
    return database.executar(instrucaoSql, [email, senha]);
}

/* Busca, na empresa da sessão, os dados atuais do funcionário e a liberação
 * individual que controla a edição dos limites.
 */
function buscarPermissaoAlertas(idFuncionario, idEmpresa) {
    return database.executar(`
        SELECT
            IF(f.status_sistema = 1, f.pode_editar_alertas, 0) AS podeEditarAlertas,
            e.razao_social AS razaoSocial,
            e.nome_fantasia AS nomeFantasia
        FROM funcionario f
        INNER JOIN empresa e ON e.id_empresa = f.fk_empresa
        WHERE f.id_funcionario = ? AND f.fk_empresa = ?;
    `, [Number(idFuncionario), Number(idEmpresa)]);
}

/* Insere a conta com a empresa e o cargo concedidos pelo convite já validado. */
function cadastrar(fkEmpresa, nome, dtNascimento, email, senha, cpf, tipoAcesso) {
    var tiposValidos = require('../../public/js/permissoes').cargosDeCliente;
    var tipoFinal = tiposValidos.includes(String(tipoAcesso || '').toUpperCase())
        ? String(tipoAcesso).toUpperCase()
        : 'ANALISTA_DADOS';
    var instrucaoSql = `
        INSERT INTO funcionario (fk_empresa, tipo_acesso, nome, dt_nascimento, email, senha, cpf)
        VALUES (?, ?, ?, ?, ?, ?, ?);
    `;
    return database.executar(instrucaoSql, [fkEmpresa, tipoFinal, nome, dtNascimento, email, senha, cpf]);
}

function EmailsIguais(email) {
    var instrucao = `SELECT email FROM funcionario WHERE email = ?;`;
    return database.executar(instrucao, [email]);
}

function CodigoEmpresa(codigo) {
    var instrucao = `
        SELECT id_convite, fk_empresa AS idEmpresa, fk_empresa, tipo_acesso, quantidade_uso, quantidade_usada
        FROM convite
        WHERE codigo = ? AND quantidade_usada < quantidade_uso;
    `;
    return database.executar(instrucao, [codigo]);
}

/* Confirma no banco que o convite existe e ainda tem utilizações disponíveis. */
function buscarConviteAtivoPorId(idConvite) {
    return database.executar(`SELECT id_convite, fk_empresa AS idEmpresa, fk_empresa, tipo_acesso FROM convite WHERE id_convite = ? AND quantidade_usada < quantidade_uso;`, [Number(idConvite)]);
}



module.exports = {
    verificar,
    autenticar,
    buscarPermissaoAlertas,
    cadastrar,
    EmailsIguais,
    CodigoEmpresa,
    buscarConviteAtivoPorId
};
