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

function chaveInvestigacaoParticao(idEmpresa, idServidor, dataUtc) {
    return obterPrefixo() + "empresa-" + Number(idEmpresa) + "/dash-investigacao-historico/servidor_id=" + Number(idServidor) + "/data=" + dataUtc + ".json";
}

function diaSeguinte(dataIso) {
    var d = new Date(dataIso + "T00:00:00Z");
    d.setUTCDate(d.getUTCDate() + 1);
    return d.toISOString().slice(0, 10);
}

var FORMATADOR_BRT = new Intl.DateTimeFormat("en-GB", {
    timeZone: "America/Sao_Paulo",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
    hourCycle: "h23"
});

function timestampParaDataHoraBRT(iso) {
    if (!iso) return null;
    var data = new Date(iso);
    if (Number.isNaN(data.getTime())) return null;
    var p = {};
    FORMATADOR_BRT.formatToParts(data).forEach(function (parte) {
        if (parte.type !== "literal") p[parte.type] = parte.value;
    });
    var hora = p.hour === "24" ? "00" : p.hour;
    return p.year + "-" + p.month + "-" + p.day + " " + hora + ":" + p.minute + ":" + p.second;
}

function numeroFinito(valor) {
    if (valor === null || valor === undefined || valor === "") return null;
    var n = Number(valor);
    return Number.isFinite(n) ? n : null;
}

async function lerRedeDetalhada(idEmpresa, idServidor, inicio, fim) {
    var datasUtc = dias(inicio, diaSeguinte(fim));
    var chaves = datasUtc.map(function (dataUtc) {
        return chaveInvestigacaoParticao(idEmpresa, idServidor, dataUtc);
    });
    var docs = await Promise.all(chaves.map(function (chave) {
        return lerObjetoOpcional(chave).catch(function () { return null; });
    }));
    var porSegundo = new Map();
    var porMinuto = new Map();

    docs.forEach(function (doc) {
        if (!doc || !Array.isArray(doc.capturas)) return;
        doc.capturas.forEach(function (c) {
            if (!c || typeof c !== "object" || Array.isArray(c)) return;
            var brt = timestampParaDataHoraBRT(c.timestamp);
            if (!brt) return;
            var down = numeroFinito(c.download_mbps);
            var up = numeroFinito(c.upload_mbps);
            var totalRede = numeroFinito(c.rede_mbps);
            if (totalRede === null && down !== null && up !== null) {
                totalRede = Math.round((down + up) * 100) / 100;
            }
            var dadosRede = {
                download_mbps: down,
                upload_mbps: up,
                rede_mbps: totalRede
            };
            if (dadosRede.download_mbps === null && dadosRede.upload_mbps === null && dadosRede.rede_mbps === null) return;
            porSegundo.set(brt, dadosRede);
            var minuto = brt.slice(0, 16);
            if (!porMinuto.has(minuto)) porMinuto.set(minuto, dadosRede);
        });
    });

    return { porSegundo: porSegundo, porMinuto: porMinuto };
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
    ['cpu', 'ram', 'disco', 'rede', 'rede_mbps', 'download_mbps', 'upload_mbps'].forEach(function (campo) {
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

    var [lidos, mapaRede] = await Promise.all([
        Promise.all(chaves.map(lerObjetoOpcional)),
        lerRedeDetalhada(idEmpresa, idServidor, inicio, fim)
    ]);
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
    }, []).map(function (c) {
        var key = String(c.dataHora || "");
        var rede = mapaRede.porSegundo.get(key) || mapaRede.porMinuto.get(key.slice(0, 16)) || null;
        if (!rede) return c;
        return Object.assign({}, c, {
            download_mbps: rede.download_mbps,
            upload_mbps: rede.upload_mbps,
            rede_mbps: rede.rede_mbps
        });
    }).sort(function (a, b) {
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
