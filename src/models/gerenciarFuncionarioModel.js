/*
 * Este arquivo: Concentra as consultas de funcionários. As operações administrativas recebem a empresa da sessão para limitar o escopo dos dados.
 */
var database = require("../database/config");

function buscarNomeEmpresa(id) {
  var instrucaoSql = `
    SELECT
        id_empresa,
        razao_social,
        nome_fantasia
    FROM empresa
    WHERE id_empresa = ?;`;
  return database.executar(instrucaoSql, [Number(id)]);
}

/* Lista as contas da empresa informada pelo controller, incluindo dados básicos
 * e status necessários à tela de gerenciamento.
 */
function buscarDadosUsuario(id) {
  var instrucaoSql = `
    SELECT
        f.id_funcionario,
        f.nome,
        f.tipo_acesso,
        f.status_sistema,
        f.status_sistema AS statusSistema,
        f.pode_editar_alertas AS podeEditarAlertas
    FROM funcionario f
    WHERE f.fk_empresa = ? ORDER BY f.nome;`;
  return database.executar(instrucaoSql, [Number(id)]);
}

/* Consulta um único funcionário e exige também o ID da empresa, evitando que
 * a tela leia dados de outra organização.
 */
function buscarDadosUsuarioEspecifico(id, idEmpresa) {
  var instrucaoSql = `
    SELECT
        f.id_funcionario,
        f.tipo_acesso,
        f.nome,
        DATE_FORMAT(f.dt_nascimento, '%d/%m/%Y') AS dataNascimento,
        f.email,
        f.cpf,
        f.status_sistema,
        f.status_sistema AS statusSistema,
        f.pode_editar_alertas AS podeEditarAlertas
    FROM funcionario f
    WHERE f.id_funcionario = ? AND f.fk_empresa = ?;`;
  return database.executar(instrucaoSql, [Number(id), Number(idEmpresa)]);
}

/* Persiste a autorização de editar métricas apenas se o funcionário for ativo,
 * analista de dados e pertencer à empresa solicitante.
 */
function alterarPermissaoAlertas(idFuncionario, idEmpresa, habilitada) {
  return database.executar(
    `SELECT id_funcionario FROM funcionario
      WHERE id_funcionario = ? AND fk_empresa = ?
        AND tipo_acesso = 'ANALISTA_DADOS' AND status_sistema = 1;`,
    [Number(idFuncionario), Number(idEmpresa)]
  ).then(function (funcionarios) {
    if (!funcionarios.length) return null;
    return database.executar(
      `UPDATE funcionario SET pode_editar_alertas = ?
        WHERE id_funcionario = ? AND fk_empresa = ? AND tipo_acesso = 'ANALISTA_DADOS';`,
      [habilitada ? 1 : 0, Number(idFuncionario), Number(idEmpresa)]
    );
  });
}

/* Desativa logicamente a conta elegível dentro da empresa, preservando gestores e a administração. */
function deletarUsuario(id, idEmpresa, idGestor) {
  var desativarConta = `UPDATE funcionario SET status_sistema = 0
    WHERE id_funcionario = ? AND fk_empresa = ? AND id_funcionario <> ?
      AND tipo_acesso NOT IN ('GESTOR', 'INFRATECH') AND status_sistema = 1;`;
  return database.executar(desativarConta, [Number(id), Number(idEmpresa), Number(idGestor)]);
}

function desativarUsuario(id, idEmpresa) {
  var instrucaoSql = `
    UPDATE funcionario set status_sistema = 0
    WHERE id_funcionario = ? AND fk_empresa = ?;`;
  return database.executar(instrucaoSql, [Number(id), Number(idEmpresa)]);
}

/* Reativa uma conta pertencente à empresa do gestor. */
function ativarUsuario(id, idEmpresa) {
  var instrucaoSql = `
    UPDATE funcionario set status_sistema = 1
    WHERE id_funcionario = ? AND fk_empresa = ?;`;
  return database.executar(instrucaoSql, [Number(id), Number(idEmpresa)]);
}

module.exports = {
  buscarNomeEmpresa,
    buscarDadosUsuario,
    buscarDadosUsuarioEspecifico,
    deletarUsuario,
    desativarUsuario,
    ativarUsuario,
    alterarPermissaoAlertas
  };

