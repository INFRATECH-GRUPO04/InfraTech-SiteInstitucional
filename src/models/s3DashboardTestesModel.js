/*
 * Este arquivo: Conecta ao bucket S3 da AWS e recupera o arquivo dash-qa.json
 * gerado pela ETL na camada Gold para a empresa autenticada.
 */
var fs = require("fs");
var path = require("path");
var { GetObjectCommand } = require("@aws-sdk/client-s3");
var s3Client = require("../database/s3Config");

async function buscarDashboardGeral(idEmpresa) {
    var bucket = String(process.env.S3_BUCKET || "").trim();
    var prefixoGold = (process.env.S3_GOLD_PREFIX || "03-gold/").replace(/\/+$/, "") + "/";
    var chaveArquivo = `${prefixoGold}empresa-${Number(idEmpresa)}/dash-qa.json`;

    if (process.env.DASH_GOLD_LOCAL === "1" || !bucket || bucket === "nome_bucket") {
        var caminhoLocal = path.join(process.cwd(), chaveArquivo);
        try {
            return JSON.parse(await fs.promises.readFile(caminhoLocal, "utf-8"));
        } catch (erro) {
            if (erro && erro.code === "ENOENT") return null;
            throw erro;
        }
    }

    try {
        var comando = new GetObjectCommand({
            Bucket: bucket,
            Key: chaveArquivo
        });

        var resposta = await s3Client.send(comando);
        var conteudoTexto = await resposta.Body.transformToString("utf-8");

        return JSON.parse(conteudoTexto);
    } catch (erro) {
        if (erro.name === "NoSuchKey" || (erro.$metadata && erro.$metadata.httpStatusCode === 404)) {
            console.warn(`Arquivo ainda não encontrado no S3: ${chaveArquivo}`);
            return null;
        }
        throw erro;
    }
}

module.exports = {
    buscarDashboardGeral
};