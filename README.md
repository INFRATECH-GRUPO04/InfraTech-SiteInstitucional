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

O compose único está na raiz (`docker-compose.yml`) e usa imagens publicadas no Docker Hub para o site (`luizdsilva/infratech-site:1.1`) e para os alertas (`luizdsilva/infratech-alertas:1.0`); o MySQL é puxado direto. A aplicação é exposta na **porta 80 da EC2** e escuta 8080 dentro do container. O arquivo de ambiente fica na raiz como `infratech.env`, fora do git.

### 1. Arquivo de ambiente

Copie `infratech.env.example` para `infratech.env` e ajuste senhas, bucket, Slack, Jira e credenciais AWS. Esse único arquivo alimenta os três containers (`mysql`, `site` e `alertas`): inclui `DB_HOST=mysql`, `APP_HOST=0.0.0.0`, as variáveis `MYSQL_*`, os prefixos Gold/Silver e a configuração dos alertas. Na EC2, use `/opt/infratech/infratech.env` com `chmod 600`.

As variáveis AWS são opcionais: sem elas, os SDKs usam perfil local ou IAM Role. Se preenchidas, use o par completo (`AWS_ACCESS_KEY_ID` + `AWS_SECRET_ACCESS_KEY`, com `AWS_SESSION_TOKEN` quando aplicável) **ou** `AWS_PROFILE` com os arquivos compartilhados.

### 2. Publicar uma nova imagem do site

Na máquina de desenvolvimento, na raiz do repositório:

```bash
docker login
docker build -t luizdsilva/infratech-site:1.1 .
docker push luizdsilva/infratech-site:1.1
```

Crie o repositório `infratech-site` no Docker Hub antes, se ele ainda não existir. Use uma tag nova a cada versão — a anterior era `1.0`. Se quiser atualizar também o `latest`:

```bash
docker tag luizdsilva/infratech-site:1.1 luizdsilva/infratech-site:latest
docker push luizdsilva/infratech-site:latest
```

O `.dockerignore` mantém `node_modules`, `.git` e os arquivos de ambiente fora do contexto de build.

### 3. Copiar os arquivos para a EC2

Como o site vem do Docker Hub, a EC2 não precisa do código-fonte. Copie apenas compose, SQL e env:

```bash
ssh ubuntu@<ec2> 'mkdir -p /opt/infratech/src/database'
scp docker-compose.yml ubuntu@<ec2>:/opt/infratech/
scp src/database/infratech-init.sql ubuntu@<ec2>:/opt/infratech/src/database/
scp infratech.env ubuntu@<ec2>:/opt/infratech/infratech.env
```

Se a imagem for privada, faça `docker login` na EC2 também. Confira antes se a porta 80 está livre (`sudo ss -tlnp | grep ':80 '`); se houver nginx/apache, pare-o ou altere o mapeamento no compose.

### 4. Subir e re-seedar

```bash
cd /opt/infratech
docker compose pull
docker compose up -d
```

Há **um único script de banco**: `src/database/infratech-init.sql` (schema + seed). Ele só é executado quando o volume do MySQL está vazio. Para descartar os dados atuais e reaplicar o seed na EC2:

```bash
docker compose down -v
docker compose pull
docker compose up -d
```

O seed cria a empresa interna InfraTech (oculta) e uma única cliente de testes (GameCloud) com 12 servidores, um usuário por cargo, convites e premissas financeiras. Não existe script de migração: volumes antigos devem ser removidos com `down -v`.

Logins do seed (senhas fracas, somente para teste):

| Cargo | E-mail | Senha |
| --- | --- | --- |
| INFRATECH | `felipe@infratech.com` | `123456` |
| GESTOR | `alexandre@gamecloud.com` | `senha123` |
| ANALISTA_DADOS | `caio@gamecloud.com` | `123456` |
| ANALISTA_NOC | `bianca@gamecloud.com` | `123456` |
| ENGENHEIRO_QA | `lucas.qa@gamecloud.com` | `123456` |
| GERENTE_FINANCEIRO | `fernanda@gamecloud.com` | `123456` |

Convites disponíveis: `B4E19F` (ANALISTA_DADOS), `7C2AD0` (GERENTE_FINANCEIRO) e `F0913B` (ENGENHEIRO_QA).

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
