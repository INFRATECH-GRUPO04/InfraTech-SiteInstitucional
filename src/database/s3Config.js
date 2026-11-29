/*
 * Cliente S3 compartilhado. A cadeia padrão do SDK já resolve credenciais de
 * variáveis de ambiente, perfil compartilhado e IAM Role da EC2, sem exigir
 * nenhuma configuração extra na implantação.
 */
var clientS3 = require("@aws-sdk/client-s3");

var s3 = new clientS3.S3Client({
    region: process.env.AWS_REGION || process.env.AWS_DEFAULT_REGION || "us-east-1"
});

module.exports = s3;
