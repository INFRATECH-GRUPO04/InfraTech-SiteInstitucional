-- =====================================================
-- MIGRAÇÃO: consolidação dos 6 dashboards
-- FINALIDADE: adaptar um banco já existente ao schema de infratech-init.sql.
-- Execute este arquivo uma única vez antes de subir a versão consolidada.
-- Em volume novo, o Docker aplica init.sql e esta migração em sequência.
-- =====================================================

USE infratech;

-- 1) Remapeia os cargos extintos antes de alterar o ENUM.
UPDATE funcionario SET tipo_acesso = 'INFRATECH' WHERE tipo_acesso = 'ADMIN';
UPDATE funcionario SET tipo_acesso = 'ANALISTA_DADOS' WHERE tipo_acesso = 'FUNCIONARIO';
UPDATE convite SET tipo_acesso = 'ANALISTA_DADOS' WHERE tipo_acesso = 'FUNCIONARIO';

UPDATE funcionario SET tipo_acesso = 'ANALISTA_DADOS' WHERE email = 'rafael@techplay.com';
UPDATE funcionario SET tipo_acesso = 'ANALISTA_NOC' WHERE email = 'debora@techplay.com';
UPDATE funcionario SET tipo_acesso = 'GERENTE_FINANCEIRO' WHERE email = 'fernanda@techplay.com';
UPDATE funcionario SET tipo_acesso = 'ENGENHEIRO_QA' WHERE email = 'igor@arenanordeste.com.br';
UPDATE funcionario SET tipo_acesso = 'ANALISTA_DADOS' WHERE email = 'juliana@arenanordeste.com.br';
UPDATE funcionario SET tipo_acesso = 'ANALISTA_NOC' WHERE email = 'kaique@arenanordeste.com.br';

UPDATE convite SET tipo_acesso = 'GERENTE_FINANCEIRO' WHERE codigo = '7C2AD0';
UPDATE convite SET tipo_acesso = 'ENGENHEIRO_QA' WHERE codigo = 'F0913B';

-- 2) ENUM e defaults com os seis cargos finais.
ALTER TABLE funcionario
    MODIFY tipo_acesso ENUM('INFRATECH', 'GESTOR', 'ANALISTA_DADOS', 'ANALISTA_NOC', 'ENGENHEIRO_QA', 'GERENTE_FINANCEIRO')
    NOT NULL DEFAULT 'ANALISTA_DADOS';

ALTER TABLE convite
    MODIFY tipo_acesso VARCHAR(20) NOT NULL DEFAULT 'ANALISTA_DADOS';

-- 3) Estruturas descartadas. Todos os funcionários enxergam a frota inteira
-- e os limites globais são derivados de metrica no back-end.
DROP TABLE IF EXISTS servidor_funcionario;
DROP TABLE IF EXISTS limite_alerta_global;
DROP TABLE IF EXISTS parametro_monitoramento;
