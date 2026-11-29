/*
 * Este arquivo: Controla as consultas e ações da tela de funcionários, restringindo dados à empresa da sessão e validando alterações antes de chamar o model.
 */
var gerenciarFuncionarioModel = require("../models/gerenciarFuncionarioModel");

function buscarNomeEmpresa(req, res) {
  var id = req.usuario.empresa;

  gerenciarFuncionarioModel.buscarNomeEmpresa(id).then((resultado) => {
    res.status(200).json(resultado);
  }).catch((erro) => {
    console.log(erro);
    res.status(500).json(erro.sqlMessage);
  });
}

/* Lista os funcionários da empresa presente na sessão autenticada. O navegador
 * não escolhe livremente a empresa que será consultada.
 */
function buscarDadosUsuario(req, res) {
  var id = req.usuario.empresa;

  gerenciarFuncionarioModel.buscarDadosUsuario(id).then((resultado) => {
    res.status(200).json(resultado);
  }).catch((erro) => {
    console.log(erro);
    res.status(500).json(erro.sqlMessage);
  });
}

/* Busca um funcionário específico somente dentro da empresa do gestor conectado. */
function buscarDadosUsuarioEspecifico(req, res) {
  var id = req.params.id;

  gerenciarFuncionarioModel.buscarDadosUsuarioEspecifico(id, req.usuario.empresa).then((resultado) => {
    if (!resultado.length) return res.status(404).json({ erro: 'Funcionário não encontrado nesta empresa.' });
    res.status(200).json(resultado);
  }).catch((erro) => {
    console.log(erro);
    res.status(500).json(erro.sqlMessage);
  });
}

/* Confere se o alvo pode ser excluído e pede ao model que remova a conta e seus
 * vínculos dependentes, respeitando as proteções para contas de gestão.
 */
function deletarUsuario(req, res) {
  var id = req.params.id;
  
  gerenciarFuncionarioModel.deletarUsuario(id, req.usuario.empresa, req.usuario.id).then((resultado) => {
    if (!resultado.affectedRows) return res.status(403).json({ erro: 'Não é possível excluir este funcionário.' });
    res.status(200).json(resultado);
  }).catch((erro) => {
    console.log(erro);
    res.status(500).json(erro.sqlMessage);
  });
}
function desativarUsuario(req, res) {
  var idFuncionario = req.params.id;

  gerenciarFuncionarioModel.desativarUsuario(idFuncionario, req.usuario.empresa)
    .then((resultado) => res.status(200).json(resultado))
    .catch((erro) => {
      console.log(erro);
      res.status(500).json(erro.sqlMessage);
    });
}

function ativarUsuario(req, res) {
  var idFuncionario = req.params.id;

  gerenciarFuncionarioModel.ativarUsuario(idFuncionario, req.usuario.empresa)
    .then((resultado) => res.status(200).json(resultado))
    .catch((erro) => {
      console.log(erro);
      res.status(500).json(erro.sqlMessage);
    });
}

/* Valida a autorização solicitada e grava ou revoga a permissão individual para
 * o analista de dados poder editar limites na Investigação e Diagnóstico.
 */
function alterarPermissaoAlertas(req, res) {
  if (!['GESTOR', 'INFRATECH'].includes(req.usuario.cargo)) {
    return res.status(403).json({ erro: 'Somente gestão pode alterar esta permissão.' });
  }
  if (typeof req.body.podeEditarAlertas !== 'boolean') {
    return res.status(400).json({ erro: 'Informe se o funcionário pode editar limites de alerta.' });
  }
  gerenciarFuncionarioModel.alterarPermissaoAlertas(
    Number(req.params.id), req.usuario.empresa, req.body.podeEditarAlertas
  ).then((resultado) => {
    if (!resultado) return res.status(404).json({ erro: 'Analista de dados ativo não encontrado nesta empresa.' });
    res.status(200).json({ podeEditarAlertas: req.body.podeEditarAlertas });
  }).catch((erro) => {
    console.log(erro);
    res.status(500).json({ erro: 'Não foi possível salvar a permissão de edição.' });
  });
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
