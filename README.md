<img src="./public/assets/icon/logo.png">
# Sistema Inteligente de Monitoramento de Infraestrutura de Servidores de Jogos Online

> **Projeto do 2º Semestre (2026.2)** — aplicação web de monitoramento de servidores físicos, alinhada a práticas de ITIL (Gestão de Incidentes, Problemas e Monitoramento de Serviços).

---

### **Integrantes:**

* Felipe Santos
* Guilherme Albuquerque
* Luiz Carlos Duarte
* Manuella Arantes
* Sarah Sato
* Vitor Amancio

---

## Sobre

O InfraTech coleta CPU, RAM, disco, rede e processos dos servidores físicos dos clientes, processa os lotes CSV no data lake e apresenta indicadores, histórico e alertas em dashboards por perfil.

---

## Dashboards e perfis

`public/js/permissoes.js` é a fonte única de acesso. O backend usa a mesma matriz para proteger as rotas e o front para montar a sidebar.

| Dashboard | Cargos com acesso |
| --- | --- |
| Visão Geral (`dash-geral`) | GESTOR |
| Planejamento Financeiro | GESTOR, GERENTE_FINANCEIRO |
| Versões | GESTOR, ENGENHEIRO_QA |
| Investigação e Diagnóstico | GESTOR, ANALISTA_DADOS |
| Central NOC | GESTOR, ANALISTA_NOC |
| Investigação e Confiabilidade | GESTOR, ANALISTA_DADOS |

`INFRATECH` cuida apenas do cadastro/gestão de empresas e não abre dashboards de clientes. O gestor enxerga os seis dashboards, cadastra servidores, gera tokens, gerencia funcionários e pode liberar a edição de limites para `ANALISTA_DADOS`.

---

## Funcionalidades principais

* Login por perfil e sessão com cookie HMAC de 12 horas.
* Cadastro e gestão de empresas, funcionários, tokens de convite e servidores com componentes e limites.
* Dashboards com dados da camada Gold (Chart.js), incluindo histórico e “sem dados” quando não há publicação.
* Alertas por e-mail/chat da equipe InfraTech via Slack e Jira, a partir dos CSVs da camada Silver.
* Site institucional responsivo com sidebar filtrada por cargo.

---

## Fundamentos aplicados

* ITIL v4: Monitoramento de Serviços, Gestão de Incidentes e Gestão de Problemas.
* NOC & SOC: operações de rede e segurança da informação.
* Observability & APM / ITOM: monitoramento e análise de desempenho de infraestrutura.

---

## Tecnologias

Node.js/Express, MySQL, HTML/CSS/JavaScript com Chart.js, AWS S3, Java (alertas) e Python (captura/ETL).

---

## Executando localmente

```bash
cp .env.example .env.dev
npm install
npm start      # ou npm run dev
```

`app.js` usa `.env.dev` por padrão. Não há testes, lint ou CI neste repositório: valide manualmente os fluxos e as permissões.

---

## Docker / EC2

O compose único está na raiz (`docker-compose.yml`) e faz build do site local (`build: .`). O MySQL é puxado direto; o serviço de alertas usa a imagem Java publicada. O arquivo de ambiente fica na raiz como `infratech.env`, fora do git.

### 1. Arquivo de ambiente

Crie `infratech.env` na raiz com o conteúdo de `.env.example`, ajustando senhas, bucket, Jira e credenciais AWS. Para o compose, troque `DB_HOST` por `mysql` e `APP_HOST` por `0.0.0.0`, e defina `MYSQL_DATABASE`, `MYSQL_USER`, `MYSQL_PASSWORD` e `MYSQL_ROOT_PASSWORD` (o `infratech-init.sql` cria o banco). Na EC2, use `/opt/infratech/infratech.env`, `chmod 600` e copie também o compose e os SQL:

```bash
ssh ubuntu@<ec2> 'mkdir -p /opt/infratech/src/database'
scp docker-compose.yml ubuntu@<ec2>:/opt/infratech/
scp src/database/infratech-init.sql src/database/migracao-dashboards.sql ubuntu@<ec2>:/opt/infratech/src/database/
scp infratech.env ubuntu@<ec2>:/opt/infratech/infratech.env
```

As variáveis AWS são opcionais: sem elas, os SDKs usam perfil local ou IAM Role. Se preenchidas, use o par completo (`AWS_ACCESS_KEY_ID` + `AWS_SECRET_ACCESS_KEY`, com `AWS_SESSION_TOKEN` quando aplicável) **ou** `AWS_PROFILE` com os arquivos compartilhados.

### 2. Subir

```bash
# local ou EC2, na raiz do repositório
docker compose up -d --build

# EC2, deployments seguintes (copie o código antes e reconstrua o site)
ssh ubuntu@<ec2> 'cd /opt/infratech && docker compose pull alertas && docker compose up -d --build'
```

Em volume novo, o entrypoint do MySQL aplica `infratech-init.sql` e `migracao-dashboards.sql` na ordem. Em volume já existente, a migração precisa ser executada uma vez:

```bash
docker compose exec -T mysql mysql -u root -p"${MYSQL_ROOT_PASSWORD}" infratech < src/database/migracao-dashboards.sql
```

`docker compose down -v` apaga o volume e só deve ser usado em dev para re-seedar.

---

## Camada Gold consumida pelo site

| JSON | Consumidor |
| --- | --- |
| `03-gold/empresa-{id}/dash-geral.json` | Visão Geral |
| `03-gold/empresa-{id}/dash-capacidade.json` | Planejamento Financeiro |
| `03-gold/empresa-{id}/dash-qa.json` | Versões |
| `03-gold/empresa-{id}/dash-investigacao.json` | Investigação e Diagnóstico |
| `03-gold/empresa-{id}/dash-noc.json` | Central NOC |
| `03-gold/metricas/empresa_id={id}/servidor_id={id}/data={data}/dash-metricas.json` | Investigação e Confiabilidade |
