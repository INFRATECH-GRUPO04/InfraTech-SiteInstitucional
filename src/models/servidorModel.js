/*
 * Este arquivo: Concentra as consultas de servidores, componentes e limites de alerta, incluindo verificações de pertencimento à empresa.
 */
var database = require("../database/config")

/* Grava um servidor associado à empresa recebida do controller. */
function cadastrar(nome, localizacao, idEmpresa) {
    console.log("ACESSEI O SERVIDOR MODEL \n \n\t\t >> Se aqui der erro de 'Error: connect ECONNREFUSED',\n \t\t >> verifique suas credenciais de acesso ao banco\n \t\t >> e se o servidor de seu BD está rodando corretamente. \n\n function cadastrar():", nome, localizacao);
    
    var instrucaoSql = `
        INSERT INTO servidor (nome, localizacao, fk_empresa, status_sistema) VALUES (?, ?, ?, 1);
    `;
    console.log("Executando a instrução SQL: \n" + instrucaoSql);
    return database.executar(instrucaoSql, [nome, localizacao || null, Number(idEmpresa)]);
}

/* Cria o componente e, em seguida, sua métrica inicial com limites de atenção
 * e criticidade definidos no formulário de cadastro.
 */
function cadastrarComponente(fkServidor, tipoComponente, capacidade, limiteAtencao, limiteCritico) {
    console.log("ACESSEI O SERVIDOR MODEL \n \n\t\t >> Se aqui der erro de 'Error: connect ECONNREFUSED',\n \t\t >> verifique suas credenciais de acesso ao banco\n \t\t >> e se o servidor de seu BD está rodando corretamente. \n\n function cadastrarComponente():", fkServidor, tipoComponente, capacidade);

    var unidadeCapacidade = tipoComponente === 'cpu' ? 'Cores' : (tipoComponente === 'rede' ? 'Mbps' : 'GB');
    var inst1 = `INSERT INTO componente (tipo, capacidade_total, unidade_capacidade, fk_servidor, status_monitoramento) VALUES ('${tipoComponente}', ${capacidade}, '${unidadeCapacidade}', ${fkServidor}, 1);`;
    console.log("Executando a instrução SQL: \n" + inst1);

    return database.executar(inst1).then(function (resultadoComponente) {
        var idComponente = resultadoComponente.insertId;
        var inst2 = `INSERT INTO metrica (fk_componente, nome, unidade, limite_atencao, limite_critico, status_monitoramento) VALUES (${idComponente}, 'uso_percentual', '%', ${limiteAtencao}, ${limiteCritico}, 1);`;
        console.log("Executando a instrução SQL: \n" + inst2);
        return database.executar(inst2);
    });
}

function listar(idEmpresa) {
    var instrucaoSql = `SELECT id_servidor, nome, localizacao, status_sistema, status_sistema AS statusSistema FROM servidor WHERE fk_empresa = ?;`;
    console.log("Executando a instrução SQL: \n" + instrucaoSql);
    return database.executar(instrucaoSql, [Number(idEmpresa)]);
}

function listarPorFuncionario(idEmpresa, idFuncionario) {
    var instrucaoSql = `
        SELECT s.id_servidor, s.nome, s.localizacao, s.status_sistema, s.status_sistema AS statusSistema 
        FROM servidor s
        WHERE s.fk_empresa = ?
          AND (
            NOT EXISTS (SELECT 1 FROM servidor_funcionario sf0 WHERE sf0.fk_funcionario = ?)
            OR EXISTS (SELECT 1 FROM servidor_funcionario sf WHERE sf.fk_funcionario = ? AND sf.fk_servidor = s.id_servidor)
          )
        ORDER BY s.nome;
    `;
    console.log("Executando a instrução SQL: \n" + instrucaoSql);
    return database.executar(instrucaoSql, [Number(idEmpresa), Number(idFuncionario), Number(idFuncionario)]);
}

function listarComponentesPorServidor(idServidor) {
    var instrucaoSql = `
        SELECT 
            c.id_componente,
            c.tipo,
            c.capacidade_total,
            c.unidade_capacidade,
            m.id_metrica,
            m.nome AS nome_metrica,
            m.limite_atencao,
            m.limite_critico 
        FROM componente c
        LEFT JOIN metrica m ON m.fk_componente = c.id_componente AND (m.nome = 'uso_percentual' OR (c.tipo = 'rede' AND m.nome = 'perda_pacotes'))
        WHERE c.fk_servidor = ${idServidor};
    `;
    console.log("Executando a instrução SQL: \n" + instrucaoSql);
    return database.executar(instrucaoSql);
}

function servidorPertenceEmpresa(idServidor, idEmpresa) {
    return database.executar('SELECT id_servidor FROM servidor WHERE id_servidor = ? AND fk_empresa = ?', [Number(idServidor), Number(idEmpresa)]);
}

/* Altera o nome e a localização com os dois identificadores no filtro para garantir que a
 * atualização nunca atravesse o limite da empresa autenticada.
 */
function atualizarPorEmpresa(idServidor, idEmpresa, nome, localizacao) {
    return database.executar(
        'UPDATE servidor SET nome = ?, localizacao = ? WHERE id_servidor = ? AND fk_empresa = ?',
        [nome, localizacao || null, Number(idServidor), Number(idEmpresa)]
    );
}

/* Atualiza a capacidade do componente e os limites da métrica associada. Cada
 * instrução confirma a empresa por meio do vínculo componente-servidor.
 */
function atualizarComponenteEmpresa(idComponente, idEmpresa, capacidade, idMetrica, limiteAtencao, limiteCritico) {
    return componentePertenceEmpresa(idComponente, idEmpresa).then(function (componentes) {
        if (!componentes.length) return null;
        return database.executar(
            `SELECT m.id_metrica FROM metrica m
             JOIN componente c ON c.id_componente = m.fk_componente
             JOIN servidor s ON s.id_servidor = c.fk_servidor
             WHERE m.id_metrica = ? AND c.id_componente = ? AND s.fk_empresa = ?`,
            [Number(idMetrica), Number(idComponente), Number(idEmpresa)]
        ).then(function (metricas) {
            if (!metricas.length) return null;
            return database.executar(
                `UPDATE componente c JOIN servidor s ON s.id_servidor = c.fk_servidor
                 SET c.capacidade_total = ?
                 WHERE c.id_componente = ? AND s.fk_empresa = ?`,
                [Number(capacidade), Number(idComponente), Number(idEmpresa)]
            ).then(function () {
                return database.executar(
                    `UPDATE metrica m JOIN componente c ON c.id_componente = m.fk_componente
                     JOIN servidor s ON s.id_servidor = c.fk_servidor
                     SET m.limite_atencao = ?, m.limite_critico = ?
                     WHERE c.id_componente = ? AND m.id_metrica = ? AND s.fk_empresa = ?`,
                    [Number(limiteAtencao), Number(limiteCritico), Number(idComponente), Number(idMetrica), Number(idEmpresa)]
                ).then(function () {
                    return true;
                });
            });
        });
    });
}

/* Remove dependências na ordem exigida pelas chaves estrangeiras. Antes de
 * qualquer remoção, confirma que o servidor pertence à empresa solicitante.
 */
function excluirPorEmpresa(idServidor, idEmpresa) {
    var servidor = Number(idServidor);
    var empresa = Number(idEmpresa);
    return servidorPertenceEmpresa(servidor, empresa).then(function (servidores) {
        if (!servidores.length) return null;
        return database.executar(
            `DELETE m FROM metrica m
             JOIN componente c ON c.id_componente = m.fk_componente
             JOIN servidor s ON s.id_servidor = c.fk_servidor
             WHERE s.id_servidor = ? AND s.fk_empresa = ?`, [servidor, empresa]
        ).then(function () {
            return database.executar(
                `DELETE c FROM componente c JOIN servidor s ON s.id_servidor = c.fk_servidor
                 WHERE s.id_servidor = ? AND s.fk_empresa = ?`, [servidor, empresa]
            );
        }).then(function () {
            return database.executar(
                `DELETE sf FROM servidor_funcionario sf JOIN servidor s ON s.id_servidor = sf.fk_servidor
                 WHERE s.id_servidor = ? AND s.fk_empresa = ?`, [servidor, empresa]
            );
        }).then(function () {
            return database.executar('DELETE FROM servidor WHERE id_servidor = ? AND fk_empresa = ?', [servidor, empresa]);
        });
    });
}

function atualizarChavePorEmpresa(idServidor, codigo, idEmpresa) {
    return database.executar('UPDATE servidor SET chave_hash = SHA2(?, 256) WHERE id_servidor = ? AND fk_empresa = ?', [codigo, Number(idServidor), Number(idEmpresa)]);
}

function componentePertenceEmpresa(idComponente, idEmpresa) {
    return database.executar('SELECT c.id_componente FROM componente c JOIN servidor s ON s.id_servidor = c.fk_servidor WHERE c.id_componente = ? AND s.fk_empresa = ?', [Number(idComponente), Number(idEmpresa)]);
}

/* Retorna os limites padrão derivados das métricas da empresa. O schema final
 * não tem tabela própria para limites globais: a faixa de cada recurso é o menor
 * limite cadastrado entre as métricas uso_percentual dos servidores ativos.
 */
function listarLimitesGlobais(idEmpresa) {
    var sql = `
        SELECT c.tipo AS tipo,
               MIN(m.limite_atencao) AS limite_atencao,
               MIN(m.limite_critico) AS limite_critico
        FROM metrica m
        JOIN componente c ON c.id_componente = m.fk_componente
        JOIN servidor s ON s.id_servidor = c.fk_servidor
        WHERE s.fk_empresa = ? AND m.nome = 'uso_percentual'
        GROUP BY c.tipo;
    `;
    return database.executar(sql, [Number(idEmpresa)]);
}

/* Aplica a faixa global a todas as métricas uso_percentual da empresa. Cada
 * recurso é atualizado em uma instrução parametrizada; servidores sem métrica
 * cadastrada continuam usando o fallback de cada dashboard.
 */
function salvarLimitesGlobais(idEmpresa, limites) {
    var empresa = Number(idEmpresa);
    var recursos = ['cpu', 'ram', 'disco', 'rede'];
    var sql = `
        UPDATE metrica m
        JOIN componente c ON c.id_componente = m.fk_componente
        JOIN servidor s ON s.id_servidor = c.fk_servidor
        SET m.limite_atencao = ?, m.limite_critico = ?
        WHERE s.fk_empresa = ? AND c.tipo = ? AND m.nome = 'uso_percentual';
    `;
    return recursos.reduce(function (promessa, tipo) {
        return promessa.then(function () {
            var faixa = limites[tipo] || {};
            return database.executar(sql, [Number(faixa.atencao), Number(faixa.critico), empresa, tipo]);
        });
    }, Promise.resolve());
}

/* Atualiza uma métrica individual somente quando o componente pertence a um
 * servidor da empresa autorizada.
 */
function atualizarLimitesComponenteEmpresa(idComponente, idEmpresa, idMetrica, limiteAtencao, limiteCritico) {
    return database.executar(
        `UPDATE metrica m JOIN componente c ON c.id_componente = m.fk_componente JOIN servidor s ON s.id_servidor = c.fk_servidor SET m.limite_atencao = ?, m.limite_critico = ? WHERE c.id_componente = ? AND m.id_metrica = ? AND s.fk_empresa = ?`,
        [Number(limiteAtencao), Number(limiteCritico), Number(idComponente), Number(idMetrica), Number(idEmpresa)]
    );
}

function buscarPorNomeEEmpresa(nome, idEmpresa) {
    var instrucaoSql = `SELECT id_servidor FROM servidor WHERE nome = '${nome}' AND fk_empresa = ${idEmpresa};`;
    console.log("Executando a instrução SQL: \n" + instrucaoSql);
    return database.executar(instrucaoSql);
}

    function atualizarChave(idServidor, codigo) {
        var instrucaoSql = `
            UPDATE servidor SET chave_hash = SHA2('${codigo}', 256) WHERE id_servidor = ${idServidor};
        `;
        console.log("Executando a instrução SQL: \n" + instrucaoSql);
        return database.executar(instrucaoSql);
    }

module.exports = {
    cadastrar,
    cadastrarComponente,
    buscarPorNomeEEmpresa,
    listar,
    listarPorFuncionario,
    listarComponentesPorServidor,
    servidorPertenceEmpresa,
    atualizarPorEmpresa,
    atualizarComponenteEmpresa,
    excluirPorEmpresa,
    atualizarChavePorEmpresa,
    componentePertenceEmpresa,
    listarLimitesGlobais,
    salvarLimitesGlobais,
    atualizarLimitesComponenteEmpresa,
    atualizarChave
};
