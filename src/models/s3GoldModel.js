var fs = require("fs");
var path = require("path");
var sdk = require("@aws-sdk/client-s3");
var s3 = require("../database/s3Config");

function obterPrefixo() {
    return String(process.env.S3_GOLD_PREFIX || "03-gold/").replace(/^\/+|\/+$/g, "") + "/";
}

function usarLocal() {
    var bucket = String(process.env.S3_BUCKET || "").trim();
    return process.env.DASH_GOLD_LOCAL === "1" || !bucket || bucket === "nome_bucket";
}

function chaveIndice(idEmpresa) {
    return obterPrefixo() + "empresa-" + Number(idEmpresa) + "/dash-metricas.json";
}

function prefixoServidor(idEmpresa, idServidor) {
    return obterPrefixo() + "metricas/empresa_id=" + Number(idEmpresa) + "/servidor_id=" + Number(idServidor) + "/";
}

function chaveParticao(idEmpresa, idServidor, data) {
    return prefixoServidor(idEmpresa, idServidor) + "data=" + data + "/dash-metricas.json";
}

async function listar(prefix, delimiter) {
    if (usarLocal()) {
        var dir = path.join(process.cwd(), prefix);
        try {
            var nomes = await fs.promises.readdir(dir);
            return nomes.map(function (nome) { return prefix + nome; });
        } catch (erro) {
            if (erro.code === "ENOENT") return [];
            throw erro;
        }
    }
    var token;
    var chaves = [];
    do {
        var pagina = await s3.send(new sdk.ListObjectsV2Command({
            Bucket: process.env.S3_BUCKET,
            Prefix: prefix,
            Delimiter: delimiter,
            ContinuationToken: token
        }));
        (pagina.Contents || []).forEach(function (objeto) { chaves.push(objeto.Key); });
        (pagina.CommonPrefixes || []).forEach(function (pasta) { chaves.push(pasta.Prefix); });
        token = pagina.IsTruncated ? pagina.NextContinuationToken : null;
    } while (token);
    return chaves;
}

function dias(inicio, fim) {
    var atual = new Date(inicio + "T00:00:00Z");
    var ultimo = new Date(fim + "T00:00:00Z");
    var saida = [];
    while (atual <= ultimo) {
        saida.push(atual.toISOString().slice(0, 10));
        atual.setUTCDate(atual.getUTCDate() + 1);
    }
    return saida;
}

async function lerObjetoOpcional(chave) {
    if (usarLocal()) {
        var caminho = path.join(process.cwd(), chave);
        try {
            return JSON.parse(await fs.promises.readFile(caminho, "utf8"));
        } catch (erro) {
            if (erro.code === "ENOENT") return null;
            throw erro;
        }
    }
    try {
        var objeto = await s3.send(new sdk.GetObjectCommand({
            Bucket: process.env.S3_BUCKET,
            Key: chave
        }));
        return JSON.parse(await objeto.Body.transformToString());
    } catch (erro) {
        var status = erro.$metadata && erro.$metadata.httpStatusCode;
        if (erro.name === "NoSuchKey" || erro.name === "NotFound" || status === 404) {
            return null;
        }
        throw erro;
    }
}

function horarios(documento) {
    if (Array.isArray(documento.horarios)) return documento.horarios;
    if (Array.isArray(documento.capturas)) {
        return [{ lote: documento.lote || null, medias: documento.medias || null, capturas: documento.capturas }];
    }
    return [];
}

function capturas(documento, idServidor) {
    var lista = [];
    horarios(documento).forEach(function (h) {
        (h.capturas || []).forEach(function (c) {
            lista.push(Object.assign({}, c, { idServidor: Number(idServidor), lote: h.lote || null }));
        });
    });
    return lista;
}

function mediasDe(lista) {
    var saida = {};
    ['cpu', 'ram', 'disco', 'rede'].forEach(function (campo) {
        var v = lista.map(function (x) { return x[campo]; })
            .filter(function (x) { return x !== null && x !== undefined; })
            .map(Number);
        saida[campo] = v.length
            ? Math.round(v.reduce(function (a, b) { return a + b; }, 0) / v.length * 10) / 10
            : null;
    });
    return saida;
}

async function lerServidor(idEmpresa, idServidor, inicio, fim) {
    var datas = dias(inicio, fim);
    var chaves = datas.map(function (data) {
        return chaveParticao(idEmpresa, idServidor, data);
    });

    var lidos = await Promise.all(chaves.map(lerObjetoOpcional));
    var pares = [];
    for (var i = 0; i < lidos.length; i += 1) {
        if (lidos[i]) {
            pares.push({ data: datas[i], chave: chaves[i], doc: lidos[i] });
        }
    }
    if (!pares.length) return null;

    var listaDias = pares.map(function (item) {
        var doc = item.doc;
        return {
            data: doc.data || item.data,
            nomeServidor: doc.nome_servidor || null,
            geradoEm: doc.gerado_em || null,
            medias: doc.medias || null,
            horarios: horarios(doc)
        };
    });

    var todas = pares.reduce(function (acc, item) {
        return acc.concat(capturas(item.doc, idServidor));
    }, []).sort(function (a, b) {
        return String(a.dataHora).localeCompare(String(b.dataHora));
    });

    return {
        idServidor: Number(idServidor),
        nomeServidor: listaDias.length ? listaDias[listaDias.length - 1].nomeServidor : null,
        medias: mediasDe(todas),   // média do período inteiro
        dias: listaDias,           // cada dia com seus horários e médias
        capturas: todas            // lista plana, para o gráfico
    };
}

async function ultimaLeitura(idEmpresa, idServidor) {
    var chaveUltima = null;
    var indice = await lerObjetoOpcional(chaveIndice(idEmpresa));
    if (indice && Array.isArray(indice.servidores)) {
        var servidorIndice = indice.servidores.find(function (s) {
            return Number(s && s.id_servidor) === Number(idServidor);
        });
        if (servidorIndice && Array.isArray(servidorIndice.particoes) && servidorIndice.particoes.length) {
            chaveUltima = servidorIndice.particoes.slice().sort().pop();
        }
    }

    if (!chaveUltima) {
        var dataMaisRecente = (await listar(prefixoServidor(idEmpresa, idServidor), "/"))
            .map(function (pasta) {
                var parte = pasta.match(/data=(\d{4}-\d{2}-\d{2})(?:\/|$)/);
                return parte ? parte[1] : null;
            })
            .filter(Boolean)
            .sort()
            .pop();
        if (!dataMaisRecente) return null;
        chaveUltima = chaveParticao(idEmpresa, idServidor, dataMaisRecente);
    }

    var documento = await lerObjetoOpcional(chaveUltima);
    if (!documento) return null;
    var lista = capturas(documento, idServidor);
    var ultima = lista[lista.length - 1];
    if (!ultima) return null;
    var hs = horarios(documento);
    var ultimoHorario = hs[hs.length - 1] || {};
    return Object.assign({}, ultima, {
        nomeServidor: documento.nome_servidor || null,
        medias: ultimoHorario.medias || documento.medias || null,
        mediasDia: documento.medias || null,
        lote: ultimoHorario.lote || documento.lote || null
    });
}

module.exports = { lerServidor, ultimaLeitura };
