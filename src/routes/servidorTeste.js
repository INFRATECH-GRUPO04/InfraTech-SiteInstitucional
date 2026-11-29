/*
 * Endereços de consulta e manutenção dos servidores de teste. Leitura é da
 * dashboard de Versões; escrita exige a permissão de gestão desses servidores.
 */
var express = require("express");
var router = express.Router();

var autorizacao = require("../seguranca/autorizacao");
var servidorTesteController = require("../controllers/servidorTesteController");

router.use(autorizacao.autenticar);

router.get("/dadosDashboard", autorizacao.exigirPermissao('versoes'), servidorTesteController.obterDadosDashboard);
router.get("/listarServidores", autorizacao.exigirPermissao('versoes'), servidorTesteController.listarServidores);
router.get("/listarServidoresTeste", autorizacao.exigirPermissao('versoes'), servidorTesteController.listarServidoresTeste);
router.put("/definirTeste/:id", autorizacao.exigirPermissao('servidoresTeste'), servidorTesteController.definirServidorTeste);
router.put("/removerTeste/:id", autorizacao.exigirPermissao('servidoresTeste'), servidorTesteController.removerServidorTeste);

module.exports = router;
