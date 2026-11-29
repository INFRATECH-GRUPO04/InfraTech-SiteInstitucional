/*
 * Este arquivo: Concentra as consultas de empresas usadas pela administração, incluindo endereço, gestor, vínculos, edição e status.
 */
var database = require("../database/config");

// Empresa interna (InfraTech Games Ltda)
var ID_EMPRESA_INTERNA = 1;

// Campos de empresa + endereço, já com os nomes que o front usa
var CAMPOS_EMPRESA = `
    e.id_empresa AS idEmpresa,
    e.razao_social AS razaoSocial,
    e.nome_fantasia AS nomeFantasia,
    e.cnpj,
    e.segmento_atuacao AS segmentoAtuacao,
    e.email,
    e.telefone,
    e.status_sistema AS status,
    e.status_sistema AS statusSistema,
    e.dt_cadastro AS dtCadastro,
    e.fk_endereco AS fkEndereco,
    en.cep,
    en.logradouro,
    en.numero,
    en.complemento,
    en.bairro,
    en.cidade,
    en.estado`;

function listar() {
    console.log("ACESSEI O GERENCIAR EMPRESA MODEL \n function listar()");

    var instrucaoSql = `
        SELECT ${CAMPOS_EMPRESA}
        FROM empresa e
        LEFT JOIN endereco en ON en.id_endereco = e.fk_endereco
        WHERE e.id_empresa <> ?
        ORDER BY e.nome_fantasia;
    `;
    console.log("Executando a instrução SQL: \n" + instrucaoSql);
    return database.executar(instrucaoSql, [ID_EMPRESA_INTERNA]);
}

function buscarPorId(idEmpresa) {
    console.log("ACESSEI O GERENCIAR EMPRESA MODEL \n function buscarPorId():", idEmpresa);

    var instrucaoSql = `
        SELECT ${CAMPOS_EMPRESA}
        FROM empresa e
        LEFT JOIN endereco en ON en.id_endereco = e.fk_endereco
        WHERE e.id_empresa = ?;
    `;
    console.log("Executando a instrução SQL: \n" + instrucaoSql);
    return database.executar(instrucaoSql, [Number(idEmpresa)]);
}

function buscarGestor(idEmpresa) {
    console.log("ACESSEI O GERENCIAR EMPRESA MODEL \n function buscarGestor():", idEmpresa);

    var instrucaoSql = `
        SELECT id_funcionario AS idFuncionario, nome, email, senha, cpf, status_sistema AS status, status_sistema AS statusSistema, dt_cadastro AS dtCadastro
        FROM funcionario
        WHERE fk_empresa = ? AND tipo_acesso = 'GESTOR'
        LIMIT 1;
    `;
    console.log("Executando a instrução SQL: \n" + instrucaoSql);
    return database.executar(instrucaoSql, [Number(idEmpresa)]);
}

function contarVinculos(idEmpresa) {
    console.log("ACESSEI O GERENCIAR EMPRESA MODEL \n function contarVinculos():", idEmpresa);

    var id = Number(idEmpresa);
    var instrucaoSql = `
        SELECT
            (SELECT COUNT(*) FROM servidor WHERE fk_empresa = ? AND status_sistema = 1) AS qtdServidores,
            (SELECT COUNT(*) FROM funcionario WHERE fk_empresa = ? AND tipo_acesso <> 'INFRATECH' AND status_sistema = 1) AS qtdFuncionarios;
    `;
    console.log("Executando a instrução SQL: \n" + instrucaoSql);
    return database.executar(instrucaoSql, [id, id]);
}

function verificarCnpj(cnpj, idEmpresa) {
    var instrucaoSql = `
        SELECT id_empresa FROM empresa WHERE cnpj = ? AND id_empresa <> ?;
    `;
    console.log("Executando a instrução SQL: \n" + instrucaoSql);
    return database.executar(instrucaoSql, [cnpj, Number(idEmpresa)]);
}

function verificarEmail(email, idEmpresa) {
    var instrucaoSql = `
        SELECT id_empresa FROM empresa WHERE email = ? AND id_empresa <> ?;
    `;
    console.log("Executando a instrução SQL: \n" + instrucaoSql);
    return database.executar(instrucaoSql, [email, Number(idEmpresa)]);
}

function inserirEndereco(d) {
    console.log("ACESSEI O GERENCIAR EMPRESA MODEL \n function inserirEndereco()");

    var instrucaoSql = `
        INSERT INTO endereco (cep, logradouro, bairro, numero, complemento, estado, cidade)
        VALUES (?, ?, ?, ?, ?, ?, ?);
    `;
    console.log("Executando a instrução SQL: \n" + instrucaoSql);
    return database.executar(instrucaoSql, [
        d.cep,
        d.logradouro,
        d.bairro,
        d.numero,
        d.complemento || null,
        d.estado,
        d.cidade
    ]);
}

function atualizarEndereco(idEndereco, d) {
    console.log("ACESSEI O GERENCIAR EMPRESA MODEL \n function atualizarEndereco():", idEndereco);

    var instrucaoSql = `
        UPDATE endereco SET
            cep = ?,
            logradouro = ?,
            bairro = ?,
            numero = ?,
            complemento = ?,
            estado = ?,
            cidade = ?
        WHERE id_endereco = ?;
    `;
    console.log("Executando a instrução SQL: \n" + instrucaoSql);
    return database.executar(instrucaoSql, [
        d.cep,
        d.logradouro,
        d.bairro,
        d.numero,
        d.complemento || null,
        d.estado,
        d.cidade,
        Number(idEndereco)
    ]);
}

function atualizarEmpresa(idEmpresa, d, fkEndereco) {
    console.log("ACESSEI O GERENCIAR EMPRESA MODEL \n function atualizarEmpresa():", idEmpresa);

    var instrucaoSql = `
        UPDATE empresa SET
            razao_social = ?,
            nome_fantasia = ?,
            cnpj = ?,
            segmento_atuacao = ?,
            email = ?,
            telefone = ?,
            fk_endereco = ?
        WHERE id_empresa = ? AND id_empresa <> ?;
    `;
    console.log("Executando a instrução SQL: \n" + instrucaoSql);
    return database.executar(instrucaoSql, [
        d.razaoSocial,
        d.nomeFantasia,
        d.cnpj,
        d.segmentoAtuacao,
        d.email,
        d.telefone,
        Number(fkEndereco),
        Number(idEmpresa),
        ID_EMPRESA_INTERNA
    ]);
}

// Desativar NÃO apaga nada: só muda o status no banco de dados. Funcionários, servidores e métricas continuam no banco.
function alterarStatus(idEmpresa, status) {
    console.log("ACESSEI O GERENCIAR EMPRESA MODEL \n function alterarStatus():", idEmpresa, status);

    var instrucaoSql = `
        UPDATE empresa SET status_sistema = ?
        WHERE id_empresa = ? AND id_empresa <> ?;
    `;
    console.log("Executando a instrução SQL: \n" + instrucaoSql);
    return database.executar(instrucaoSql, [Number(status), Number(idEmpresa), ID_EMPRESA_INTERNA]);
}

module.exports = {
    ID_EMPRESA_INTERNA,
    listar,
    buscarPorId,
    buscarGestor,
    contarVinculos,
    verificarCnpj,
    verificarEmail,
    inserirEndereco,
    atualizarEndereco,
    atualizarEmpresa,
    alterarStatus
};
