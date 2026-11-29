-- =====================================================
-- CRIACAO E SELECAO DO BANCO DE DADOS
-- =====================================================
CREATE DATABASE IF NOT EXISTS infratech;

USE infratech;

-- =====================================================
-- TABELA: endereco
-- FINALIDADE: Armazena os enderecos das empresas.
-- =====================================================
CREATE TABLE endereco (
    id_endereco INT PRIMARY KEY AUTO_INCREMENT,
    cep CHAR(8) NOT NULL,
    logradouro VARCHAR(100) NOT NULL,
    bairro VARCHAR(100) NOT NULL,
    numero VARCHAR(20) NOT NULL,
    complemento VARCHAR(100),
    estado CHAR(2) NOT NULL,
    cidade VARCHAR(100) NOT NULL
);

-- =====================================================
-- TABELA: empresa
-- FINALIDADE: Armazena os dados cadastrais das empresas.
-- RELACIONAMENTO: fk_endereco referencia a tabela endereco.
-- =====================================================

CREATE TABLE empresa (
    id_empresa INT PRIMARY KEY AUTO_INCREMENT,
    razao_social VARCHAR(100) NOT NULL,
    nome_fantasia VARCHAR(100) NOT NULL,
    cnpj CHAR(14) NOT NULL,
    segmento_atuacao VARCHAR(80) NOT NULL,
    email VARCHAR(200) UNIQUE NOT NULL,
    telefone VARCHAR(20) NOT NULL,
    status_sistema TINYINT NOT NULL,
    dt_cadastro DATETIME DEFAULT CURRENT_TIMESTAMP,
    fk_endereco INT,

    FOREIGN KEY (fk_endereco)
        REFERENCES endereco(id_endereco)
);


-- =====================================================
-- TABELA: funcionario
-- FINALIDADE: Armazena os funcionarios e seus dados
-- de acesso ao sistema.
-- RELACIONAMENTO: Cada funcionario pertence a uma empresa.
-- =====================================================
CREATE TABLE funcionario (
    id_funcionario INT PRIMARY KEY AUTO_INCREMENT,
    fk_empresa INT NOT NULL,
    tipo_acesso ENUM('INFRATECH', 'GESTOR', 'ANALISTA_DADOS', 'ANALISTA_NOC', 'ENGENHEIRO_QA', 'GERENTE_FINANCEIRO')
        NOT NULL DEFAULT 'ANALISTA_DADOS',
    nome VARCHAR(45) NULL,
    dt_nascimento DATETIME NULL,
    email VARCHAR(45) NOT NULL,
    senha VARCHAR(45) NOT NULL,
    cpf CHAR(11) NULL,
    status_sistema TINYINT NOT NULL DEFAULT 1,
    pode_editar_alertas TINYINT(1) NOT NULL DEFAULT 0,
    dt_cadastro DATETIME DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT fk_funcionario_empresa
        FOREIGN KEY (fk_empresa)
        REFERENCES empresa(id_empresa)
);

-- =====================================================
-- TABELA: servidor
-- FINALIDADE: Registra os servidores monitorados.
-- RELACIONAMENTO: Cada servidor pertence a uma empresa.
-- =====================================================
CREATE TABLE servidor (
    id_servidor INT PRIMARY KEY AUTO_INCREMENT,
    fk_empresa INT NOT NULL,
    nome VARCHAR(45) NULL,
    localizacao VARCHAR(45) NULL,
    status_sistema TINYINT NOT NULL DEFAULT 1,
    dt_cadastro DATETIME DEFAULT CURRENT_TIMESTAMP,
    -- VERIFICAÇÕES PARA O SCRIPT DE CAPTURA:
    chave_hash CHAR(64) NULL UNIQUE,
    dt_ultimo_envio DATETIME NULL,
    servidor_teste TINYINT NOT NULL DEFAULT 0,
    custo_mensal DECIMAL(10,2) NOT NULL DEFAULT 0,

    CONSTRAINT cfk_empresa
        FOREIGN KEY (fk_empresa)
        REFERENCES empresa(id_empresa)
);

-- =====================================================
-- TABELA: convite
-- FINALIDADE: Armazena codigos de convite utilizados
-- para permitir o cadastro de usuarios.
-- RELACIONAMENTO: Cada convite pertence a uma empresa.
-- =====================================================
CREATE TABLE convite (
    id_convite INT PRIMARY KEY AUTO_INCREMENT,
    codigo VARCHAR(100) NOT NULL,
    tipo_acesso VARCHAR(20) NOT NULL DEFAULT 'ANALISTA_DADOS',
    quantidade_uso INT NOT NULL,
    quantidade_usada INT NOT NULL DEFAULT 0,
    dt_criacao DATETIME DEFAULT NOW(),
    fk_empresa INT NOT NULL,

    CONSTRAINT fk_convite_empresa
        FOREIGN KEY (fk_empresa)
        REFERENCES empresa(id_empresa)
);

-- =====================================================
-- TABELA: componente
-- FINALIDADE: Registra os componentes de hardware
-- dos servidores, como CPU, RAM, disco e rede.
-- RELACIONAMENTO: Cada componente pertence a um servidor.
-- =====================================================
CREATE TABLE componente (
    id_componente INT PRIMARY KEY AUTO_INCREMENT,
    tipo VARCHAR(45) NOT NULL,
    capacidade_total DECIMAL(14,2),
    unidade_capacidade VARCHAR(45),
    status_monitoramento TINYINT NOT NULL DEFAULT 1,
    dt_cadastro DATETIME DEFAULT CURRENT_TIMESTAMP,
    fk_servidor INT NOT NULL,

    FOREIGN KEY (fk_servidor)
        REFERENCES servidor(id_servidor)
);

-- =====================================================
-- TABELA: metrica
-- FINALIDADE: Define quais metricas serao monitoradas
-- em cada componente e seus limites de alerta.
-- OBSERVACAO: Armazena a configuracao da metrica,
-- nao o historico dos valores coletados.
-- RELACIONAMENTO: Cada metrica pertence a um componente.
-- =====================================================
CREATE TABLE metrica (
    id_metrica INT PRIMARY KEY AUTO_INCREMENT,
    fk_componente INT NOT NULL,
    nome VARCHAR(60) NOT NULL,
    unidade VARCHAR(20) NOT NULL,
    limite_atencao DECIMAL(14,2),
    limite_critico DECIMAL(14,2),
    status_monitoramento TINYINT NOT NULL DEFAULT 1,

    FOREIGN KEY (fk_componente)
        REFERENCES componente(id_componente)
);

-- =====================================================
-- TABELA: planejamento_financeiro
-- FINALIDADE: Guarda as premissas financeiras e de capacidade de cada empresa.
-- RELACIONAMENTO: Cada empresa possui no maximo um planejamento.
-- =====================================================

CREATE TABLE planejamento_financeiro (
    id_planejamento INT PRIMARY KEY AUTO_INCREMENT,
    fk_empresa INT NOT NULL,
    fk_gestor INT NULL,
    plano VARCHAR(60) NOT NULL,
    jogadores INT NOT NULL DEFAULT 0,
    ticket_medio DECIMAL(10,2) NOT NULL DEFAULT 0,
    orcamento_mensal DECIMAL(12,2) NOT NULL DEFAULT 0,
    meta_uso DECIMAL(5,2) NOT NULL DEFAULT 75,
    limite_subutilizado DECIMAL(5,2) NOT NULL DEFAULT 40,
    crescimento_mensal INT NOT NULL DEFAULT 0,
    meses_provisionamento INT NOT NULL DEFAULT 0,
    capacidade_por_servidor INT NOT NULL DEFAULT 0,
    capacidade_novo_servidor INT NOT NULL DEFAULT 0,
    custo_novo_servidor DECIMAL(10,2) NOT NULL DEFAULT 0,
    custo_implantacao DECIMAL(10,2) NOT NULL DEFAULT 0,
    economia_infra_propria DECIMAL(12,2) NOT NULL DEFAULT 0,
    dt_atualizacao DATETIME DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    UNIQUE KEY uq_planejamento_empresa (fk_empresa),

    CONSTRAINT fk_planejamento_empresa
        FOREIGN KEY (fk_empresa)
        REFERENCES empresa(id_empresa),

    CONSTRAINT fk_planejamento_gestor
        FOREIGN KEY (fk_gestor)
        REFERENCES funcionario(id_funcionario)
        ON DELETE SET NULL
);

-- =====================================================
-- TABELA: custo_infra_historico
-- FINALIDADE: Guarda o custo mensal da infraestrutura por empresa para o
-- historico do planejamento financeiro.
-- RELACIONAMENTO: Cada registro pertence a uma empresa.
-- =====================================================

CREATE TABLE custo_infra_historico (
    id_custo INT PRIMARY KEY AUTO_INCREMENT,
    fk_empresa INT NOT NULL,
    mes_referencia DATE NOT NULL,
    valor DECIMAL(12,2) NOT NULL,
    UNIQUE KEY uq_custo_empresa_mes (fk_empresa, mes_referencia),

    CONSTRAINT fk_custo_infra_empresa
        FOREIGN KEY (fk_empresa)
        REFERENCES empresa(id_empresa)
);

-- =====================================================
-- DADOS INICIAIS
-- Unico script de banco: cria o schema e semeia uma empresa interna
-- (InfraTech) e uma unica cliente de testes (GameCloud) com 12 servidores.
-- Para reaplicar em producao, remova o volume do MySQL antes de subir.
-- =====================================================

INSERT INTO endereco (
    id_endereco, cep, logradouro, bairro, numero, complemento, estado, cidade
) VALUES
(1, '01310100', 'Avenida Paulista', 'Bela Vista', '1578', 'Sala 12', 'SP', 'São Paulo'),
(2, '02002000', 'Avenida Paulista', 'Bela Vista', '1500', 'Sala 42', 'SP', 'São Paulo');

-- =====================================================
-- EMPRESAS: 1 = interna (oculta); 2 = cliente de testes.
-- =====================================================
INSERT INTO empresa (
    id_empresa, razao_social, nome_fantasia, cnpj, segmento_atuacao,
    email, telefone, status_sistema, fk_endereco
) VALUES
(1, 'InfraTech Games Ltda', 'InfraTech Games', '12345678000195', 'Desenvolvimento de Jogos',
    'contato@infratech.com', '11999990001', 1, 1),
(2, 'GameCloud Servicos S.A.', 'GameCloud', '23456789000195', 'Hospedagem e Cloud',
    'contato@gamecloud.com', '11999990002', 1, 2);

-- =====================================================
-- USUARIOS: um por cargo, todos ativos, para cobrir os seis destinos.
-- Senhas fracas sao intencionais: este e um seed de testes.
-- =====================================================
INSERT INTO funcionario (
    id_funcionario, fk_empresa, tipo_acesso, nome, dt_nascimento,
    email, senha, cpf, status_sistema, pode_editar_alertas
) VALUES
(1, 1, 'INFRATECH', 'Felipe Santos', '2007-04-12', 'felipe@infratech.com', 'senha123', '12345678901', 1, 0),
(2, 2, 'GESTOR', 'Alberto Costa', '1997-06-03', 'alberto@gamecloud.com', 'senha123', '28643895271', 1, 0),
(3, 2, 'ANALISTA_DADOS', 'Claudia Britto', '1998-05-12', 'claudia@gamecloud.com', 'senha123', '22233344495', 1, 0),
(4, 2, 'ANALISTA_NOC', 'Julio Almeida', '1999-02-10', 'julio@gamecloud.com', 'senha123', '11122233396', 1, 0),
(5, 2, 'ENGENHEIRO_QA', 'Lucas Motta', '1992-01-20', 'lucas@gamecloud.com', 'senha123', '90100000005', 1, 0),
(6, 2, 'GERENTE_FINANCEIRO', 'Renata Abreu', '1994-07-08', 'renata@gamecloud.com', 'senha123', '55566677738', 1, 0);

-- =====================================================
-- SERVIDORES: 12 ativos da GameCloud. Os tres ultimos tambem sao
-- servidores de teste (usados pela dashboard de Versoes/QA).
-- chave_hash fica nula: o agente gera a chave sob demanda.
-- =====================================================
INSERT INTO servidor (
    id_servidor, fk_empresa, nome, localizacao, status_sistema,
    servidor_teste, custo_mensal
) VALUES
(1, 2, 'SRV-GAMECLOUD-01', 'São Paulo', 1, 0, 3200.00),
(2, 2, 'SRV-GAMECLOUD-02', 'São Paulo', 1, 0, 3200.00),
(3, 2, 'SRV-GAMECLOUD-03', 'São Paulo', 1, 0, 3200.00),
(4, 2, 'SRV-GAMECLOUD-04', 'São Paulo', 1, 0, 3200.00),
(5, 2, 'SRV-GAMECLOUD-05', 'Rio de Janeiro', 1, 0, 3200.00),
(6, 2, 'SRV-GAMECLOUD-06', 'Rio de Janeiro', 1, 0, 3200.00),
(7, 2, 'SRV-GAMECLOUD-07', 'Rio de Janeiro', 1, 0, 3200.00),
(8, 2, 'SRV-GAMECLOUD-08', 'Rio de Janeiro', 1, 0, 3200.00),
(9, 2, 'SRV-GAMECLOUD-09', 'Belo Horizonte', 1, 0, 3200.00),
(10, 2, 'SRV-GAMECLOUD-10', 'Belo Horizonte', 1, 1, 3200.00),
(11, 2, 'SRV-GAMECLOUD-11', 'Belo Horizonte', 1, 1, 3200.00),
(12, 2, 'SRV-GAMECLOUD-12', 'Belo Horizonte', 1, 1, 3200.00);

-- =====================================================
-- CONVITES: todos da GameCloud e com usos disponiveis para teste.
-- =====================================================
INSERT INTO convite (
    codigo, tipo_acesso, quantidade_uso, quantidade_usada, fk_empresa
) VALUES
('B4E19F', 'ANALISTA_DADOS', 10, 4, 2),
('7C2AD0', 'GERENTE_FINANCEIRO', 5, 0, 2),
('F0913B', 'ENGENHEIRO_QA', 3, 0, 2);

-- =====================================================
-- COMPONENTES: quatro por servidor (48 no total).
-- INSERT ... SELECT evita repetir 12 linhas para cada tipo e
-- garante que todos os servidores recebam a mesma configuracao.
-- =====================================================
INSERT INTO componente (tipo, capacidade_total, unidade_capacidade, status_monitoramento, fk_servidor)
SELECT 'cpu', 100.00, '%', 1, s.id_servidor
FROM servidor s WHERE s.fk_empresa = 2 ORDER BY s.id_servidor;

INSERT INTO componente (tipo, capacidade_total, unidade_capacidade, status_monitoramento, fk_servidor)
SELECT 'ram', 128.00, 'GB', 1, s.id_servidor
FROM servidor s WHERE s.fk_empresa = 2 ORDER BY s.id_servidor;

INSERT INTO componente (tipo, capacidade_total, unidade_capacidade, status_monitoramento, fk_servidor)
SELECT 'disco', 2000.00, 'GB', 1, s.id_servidor
FROM servidor s WHERE s.fk_empresa = 2 ORDER BY s.id_servidor;

INSERT INTO componente (tipo, capacidade_total, unidade_capacidade, status_monitoramento, fk_servidor)
SELECT 'rede', 10000.00, 'Mbps', 1, s.id_servidor
FROM servidor s WHERE s.fk_empresa = 2 ORDER BY s.id_servidor;

-- =====================================================
-- METRICAS: uso_percentual em cpu/ram/disco/rede, mais perda e
-- latencia na rede. A metrica de uso da rede vem primeiro porque
-- o Java de alertas escolhe a primeira com limite preenchido.
-- =====================================================
INSERT INTO metrica (fk_componente, nome, unidade, limite_atencao, limite_critico)
SELECT c.id_componente, 'uso_percentual', '%', 75.00, 90.00
FROM componente c JOIN servidor s ON s.id_servidor = c.fk_servidor
WHERE s.fk_empresa = 2 AND c.tipo = 'cpu' ORDER BY c.id_componente;

INSERT INTO metrica (fk_componente, nome, unidade, limite_atencao, limite_critico)
SELECT c.id_componente, 'uso_percentual', '%', 75.00, 90.00
FROM componente c JOIN servidor s ON s.id_servidor = c.fk_servidor
WHERE s.fk_empresa = 2 AND c.tipo = 'ram' ORDER BY c.id_componente;

INSERT INTO metrica (fk_componente, nome, unidade, limite_atencao, limite_critico)
SELECT c.id_componente, 'uso_percentual', '%', 80.00, 90.00
FROM componente c JOIN servidor s ON s.id_servidor = c.fk_servidor
WHERE s.fk_empresa = 2 AND c.tipo = 'disco' ORDER BY c.id_componente;

INSERT INTO metrica (fk_componente, nome, unidade, limite_atencao, limite_critico)
SELECT c.id_componente, 'uso_percentual', '%', 75.00, 90.00
FROM componente c JOIN servidor s ON s.id_servidor = c.fk_servidor
WHERE s.fk_empresa = 2 AND c.tipo = 'rede' ORDER BY c.id_componente;

INSERT INTO metrica (fk_componente, nome, unidade, limite_atencao, limite_critico)
SELECT c.id_componente, 'perda_pacotes', '%', 1.00, 5.00
FROM componente c JOIN servidor s ON s.id_servidor = c.fk_servidor
WHERE s.fk_empresa = 2 AND c.tipo = 'rede' ORDER BY c.id_componente;

INSERT INTO metrica (fk_componente, nome, unidade, limite_atencao, limite_critico)
SELECT c.id_componente, 'latencia', 'ms', 50.00, 100.00
FROM componente c JOIN servidor s ON s.id_servidor = c.fk_servidor
WHERE s.fk_empresa = 2 AND c.tipo = 'rede' ORDER BY c.id_componente;

INSERT INTO metrica (fk_componente, nome, unidade, limite_atencao, limite_critico)
SELECT c.id_componente, 'bytes_enviados_seg', 'B/s', NULL, NULL
FROM componente c JOIN servidor s ON s.id_servidor = c.fk_servidor
WHERE s.fk_empresa = 2 AND c.tipo = 'rede' ORDER BY c.id_componente;

INSERT INTO metrica (fk_componente, nome, unidade, limite_atencao, limite_critico)
SELECT c.id_componente, 'bytes_recebidos_seg', 'B/s', NULL, NULL
FROM componente c JOIN servidor s ON s.id_servidor = c.fk_servidor
WHERE s.fk_empresa = 2 AND c.tipo = 'rede' ORDER BY c.id_componente;

-- =====================================================
-- PLANEJAMENTO FINANCEIRO e HISTORICO DE CUSTOS da GameCloud.
-- =====================================================
INSERT INTO planejamento_financeiro (
    fk_empresa, fk_gestor, plano, jogadores, ticket_medio, orcamento_mensal,
    meta_uso, limite_subutilizado, crescimento_mensal, meses_provisionamento,
    capacidade_por_servidor, capacidade_novo_servidor, custo_novo_servidor,
    custo_implantacao, economia_infra_propria
) VALUES (
    2, 2, 'Profissional', 10000, 3.20, 20000.00,
    75.00, 40.00, 375, 2,
    2000, 1250, 3200.00,
    2000.00, 8400.00
);

INSERT INTO custo_infra_historico (fk_empresa, mes_referencia, valor) VALUES
(2, '2026-06-01', 12800.00),
(2, '2026-07-01', 12800.00),
(2, '2026-08-01', 16000.00),
(2, '2026-09-01', 16000.00),
(2, '2026-10-01', 19200.00),
(2, '2026-11-01', 19200.00);
