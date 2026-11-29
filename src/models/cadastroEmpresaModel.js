/*
 * Este arquivo: Concentra as consultas SQL para localizar e cadastrar empresas, endereços e representantes.
 */
var database = require("../database/config");

function buscarPorId(id) {
  var instrucaoSql = `SELECT * FROM empresa WHERE id_empresa = ?`;
  return database.executar(instrucaoSql, [Number(id)]);
}

function listar() {
  var instrucaoSql = `SELECT id_empresa AS id, razao_social, cnpj FROM empresa WHERE id_empresa <> ?`;
  return database.executar(instrucaoSql, [1]);
}

function buscarPorCnpj(cnpj) {
  var instrucaoSql = `SELECT * FROM empresa WHERE cnpj = ?`;
  return database.executar(instrucaoSql, [cnpj]);
}

function cadastrarEndereco(cep, logradouro, bairro, numero, complemento, estado, cidade) {
  var instrucaoSql = `
    INSERT INTO endereco (cep, logradouro, bairro, numero, complemento, estado, cidade) 
    VALUES (?, ?, ?, ?, ?, ?, ?);
  `;
  return database.executar(instrucaoSql, [
    cep,
    logradouro,
    bairro,
    numero,
    complemento || "",
    estado,
    cidade
  ]);
}

function cadastrarEmpresa(razaoSocial, nomeFantasia, cnpj, segmento, emailEmpresa, telefoneEmpresa, fkEndereco) {
  var instrucaoSql = `
    INSERT INTO empresa (razao_social, nome_fantasia, cnpj, segmento_atuacao, email, telefone, status_sistema, dt_cadastro, fk_endereco) 
    VALUES (?, ?, ?, ?, ?, ?, 1, NOW(), ?);
  `;
  return database.executar(instrucaoSql, [
    razaoSocial,
    nomeFantasia || "",
    cnpj,
    segmento,
    emailEmpresa,
    telefoneEmpresa,
    Number(fkEndereco)
  ]);
}

function cadastrarRepresentante(fkEmpresa, nomeResponsavel, dtNascimentoResponsavel, emailResponsavel, senha, cpf) {
  var sql = `INSERT INTO funcionario (fk_empresa, tipo_acesso, nome, dt_nascimento, email, senha, cpf, status_sistema) VALUES (?, 'GESTOR', ?, ?, ?, ?, ?, 1)`;
  return database.executar(sql, [fkEmpresa, nomeResponsavel, dtNascimentoResponsavel, emailResponsavel, senha, cpf]);
}

module.exports = {
  buscarPorCnpj,
  buscarPorId,
  listar,
  cadastrarEndereco,
  cadastrarEmpresa,
  cadastrarRepresentante
};
