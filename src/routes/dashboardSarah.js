var express = require("express");
var router = express.Router();

var dashboardSarahController = require("../controllers/dashboardSarahController");
var dashComplementosController = require("../controllers/dashComplementosController");
var exigir = require("../seguranca/autorizacao").exigirPermissao;

router.get("/buscarNomeEmpresa/:id", function (req, res) {
  dashboardSarahController.buscarNomeEmpresa(req, res);
});

router.get("/servidores", exigir('sarah'), function (req, res) {
  dashboardSarahController.servidores(req, res);
});

router.get("/historico/:idServidor", exigir('sarah'), function (req, res) {
  dashboardSarahController.historico(req, res);
});

router.get("/resumo", exigir('sarah'), function (req, res) {
  dashboardSarahController.resumo(req, res);
});

router.get("/incidentes", exigir('sarah'), dashComplementosController.incidentesSarah);

module.exports = router;
