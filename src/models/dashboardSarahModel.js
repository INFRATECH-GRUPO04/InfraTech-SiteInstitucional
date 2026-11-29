/*
 * Consultas auxiliares da dashboard de investigação e confiabilidade.
 * A empresa sempre vem da sessão, nunca de parâmetros da URL.
 */
var database = require("../database/config");

function buscarNomeEmpresa(id) {
  var instrucaoSql = `
    SELECT id_empresa, razao_social, nome_fantasia
    FROM empresa
    WHERE id_empresa = ?;`;
  return database.executar(instrucaoSql, [Number(id)]);
}

module.exports = {
  buscarNomeEmpresa
};
