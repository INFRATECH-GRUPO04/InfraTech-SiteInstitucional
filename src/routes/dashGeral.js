/*
 * Rotas da Dashboard Geral. A autenticação é aplicada em app.js; aqui basta a
 * permissão da Visão Geral e a empresa já presente na sessão.
 */
var express = require("express");
var router = express.Router();
var permitir = require("../seguranca/autorizacao").exigirPermissao;
var dashGeralController = require("../controllers/dashGeralController");
var dashComplementosController = require("../controllers/dashComplementosController");

router.get("/", permitir('geral'), dashGeralController.obter);
router.get("/incidentes", permitir('geral'), dashComplementosController.incidentes);

module.exports = router;
