# AGENT.MD — Guia de Engenharia e Operação do Sistema de Inventário SENAPPEN

> **Status:** Documento de Referência Arquitetural e Operacional  
> **Versão:** 1.1.0  
> **Idioma Padrão:** Português Brasil (pt-BR)  
> **Fase Atual:** Sistema Operacional em Fase 1 (PWA + Vercel Gateway + GAS + Google Sheets)  
> **Fase Futura:** Melhorias Evolutivas e Migração para Oracle APEX  

---

## 1. Visão Geral e Propósito

Este repositório contém a inteligência, dados e código para o **Sistema de Gestão e Acompanhamento do Inventário Anual de Bens Patrimoniais da SENAPPEN (Secretaria Nacional de Políticas Penais)**.

O sistema foi concebido para transformar o acompanhamento descentralizado (anteriormente conduzido via planilhas estáticas com múltiplas abas) em uma solução automatizada, dinâmica e escalável:
1. **Fase 1 (Atual — Em Produção):** Solução implementada com **Frontend PWA** (`index.html`, `src/app.js`, `sw.js`), **Gateway Serverless na Vercel** (`api/gateway.js`) e **Backend Google Apps Script + Google Sheets** (`src/gas/`), oferecendo painel executivo, módulo de gestão operacional, cálculo de prazos/etapas e sincronização em tempo real.
2. **Fase 2 (Evolutiva):** Migração estruturada para o ecossistema corporativo **Oracle APEX** (Oracle Database), aproveitando o modelo de dados já normalizado desde a concepção.

---

## 2. Diretrizes Mandatórias do Projeto

- **Linguagem:** Todas as tarefas, planos de trabalho, comentários de código, documentações e mensagens de commit do Git devem ser estritamente em **Português Brasil (pt-BR)**.
- **Convenção de Commits:** Padrão Conventional Commits em português (ex.: `feat: adiciona seed consolidado de uorgs`, `docs: cria documentação arquitetural agent.md`, `fix: normaliza espacos em branco de codigos uorg`).
- **Dinamicidade:** Nenhum parâmetro de diretoria, status ou prazo deve ser fixado de forma rígida (*hardcoded*). A arquitetura deve permitir inclusão de novas UORGs, novos exercícios anuais e novas regras sem alteração de código central.
- **Isolamento de Camadas:** A lógica de validação e transformação deve estar separada da camada de apresentação (seja ela Google Sheets, Web App GAS ou Oracle APEX).

---

## 3. Diagnóstico e Varredura da Planilha Base (`Inventário_Senappen_2026.xlsx`)

### 3.1. Visão das Abas
O arquivo bruto em `docs/Inventário_Senappen_2026.xlsx` possui 12 abas:
- **10 Abas Operacionais de Unidades Gestoras (UGs):**
  - `DIREX`: Diretoria Executiva (UG 200326) — 41 UORGs
  - `DISPF_DDPF`: Diretoria de Política Penal Federal (UG 200323) — 6 UORGs
  - `DIRPP`: Diretoria de Políticas Penitenciárias (UG 200324) — 6 UORGs
  - `DIPEN`: Diretoria de Inteligência Penitenciária (UG 200327) — 8 UORGs
  - `DICAP`: Diretoria de Cidadania e Alternativas Penais (UG 200456) — 8 UORGs
  - `PFCG`: Penitenciária Federal em Campo Grande (UG 200600) — 22 UORGs
  - `PFCAT`: Penitenciária Federal em Catanduvas (UG 200601) — 9 UORGs
  - `PFPV`: Penitenciária Federal em Porto Velho (UG 200603) — 25 UORGs
  - `PFMOS`: Penitenciária Federal em Mossoró (UG 200602) — 36 UORGs
  - `PFBRA`: Penitenciária Federal em Brasília (UG 200604) — 63 UORGs
- **2 Abas de Apoio/Cadastrais:**
  - `Capacitação para o Invnetário`: Relação de 10 servidores das Penitenciárias Federais participantes do treinamento presencial na sede da SENAPPEN.
  - `Informação`: Mapeamento consolidado derivado da *Informação 53 (SEI nº 36833070)* com 221 UORGs e a designação nominal e matrículas SIAPE dos integrantes da comissão.

### 3.2. Métricas Consolidadas dos Dados Brutos
- **Total de UORGs Mapeadas:** 224 registros
- **Processos SEI Autuados:** 185 (82,6% de cobertura)
- **Processos com Hyperlinks Diretos ao SEI:** 113 (50,4%)
- **Declarações de Bens Acautelados Registradas:** 53 (23,7%)
- **Atos de Comissão/Designação Diretos:** 20 (8,9%) — os demais encontram-se na aba `Informação` ou vinculados à Portaria geral da UG.
- **Relatórios SGP / UORG / Final:** Fases subsequentes (apenas 1 registro preenchido como "SGP" em PFBRA), evidenciando que o ciclo está ativo na fase de coleta de cautelas e instrução de processos.

### 3.3. Inconsistências Detectadas e Tratadas na Sanitização
1. **Espaços Rígidos (`\xa0`):** Presentes em grande volume em códigos de UORG (ex.: `'35010\xa0'`), nomes de setores e despachos. Removidos na rotina de extração.
2. **Divergência de Layout:** A aba `PFCG` inicia seus dados a partir da linha 4 com linhas vazias antes, enquanto as demais iniciam o cabeçalho na linha 2.
3. **Hiperlinks Internos vs Externos:** Os links de processos apontam para o SEI MJ (`https://sei.mj.gov.br/...`). Devem ser preservados em campo próprio (`processo_sei_link`) para que a interface final forneça acesso em um clique.
4. **Typo Histórico:** O nome da aba de capacitação continha `"Invnetário"`, corrigido nas sementes estruturadas.

---

## 4. Arquitetura de Dados: Google Planilhas & Oracle APEX

Para assegurar uma migração suave e sem retrabalho para o Oracle APEX, a estrutura do Google Sheets deve refletir exatamente o **modelo relacional normalizado (3FN)** do banco de dados relacional.

### 4.1. Esquema Relacional e Tabelas Ativas no Google Sheets

A estrutura em produção no Google Sheets (`CONFIG.ABAS` em `src/gas/Config.js`) utiliza 7 abas normalizadas, mantendo compatibilidade conceitual com o modelo relacional para a migração Oracle APEX:

```mermaid
erDiagram
    TB_UG ||--o{ TB_INVENTARIO_ACOMPANHAMENTO : "agrupa"
    TB_UG ||--o{ TB_COMISSAO_MEMBRO : "designa"
    TB_UG ||--o{ TB_CAPACITACAO : "capacita"
    TB_UG ||--o{ TB_USUARIO : "vincula"
    TB_CICLO_INVENTARIO ||--o{ TB_INVENTARIO_ACOMPANHAMENTO : "contém"
    TB_CICLO_INVENTARIO ||--o{ TB_CRONOGRAMA : "define"

    TB_UG {
        number id_ug PK
        number codigo_ug UK
        string sigla_ug
        string nome_ug
        string tipo_ug
        string processo_sei_ug
        string portaria_geral
    }

    TB_CICLO_INVENTARIO {
        number id_ciclo PK
        number ano_exercicio UK
        string processo_sei_mae
        string oficio_circular
        date data_limite_cautela
        date data_limite_final
        string status_ciclo
    }

    TB_INVENTARIO_ACOMPANHAMENTO {
        number id_acompanhamento PK
        number id_ciclo FK
        number id_ug FK
        string codigo_uorg
        string sigla_uorg
        string nome_uorg
        string ativo
        number sequencia
        string processo_sei_numero
        string processo_sei_link
        string bens_acautelados_doc
        string bens_acautelados_link
        string relatorios_sgp
        string relatorio_uorg
        string relatorio_final_ug
        number qtd_bens_cadastrados
        number qtd_bens_localizados
        number qtd_bens_nao_localizados
        string status_fase
        string observacao
    }

    TB_COMISSAO_MEMBRO {
        number id_membro PK
        number id_ug FK
        string codigo_uorg
        string nome_servidor
        string matricula_siape
        string papel_funcao
        string ato_designacao
    }

    TB_CAPACITACAO {
        number id_capacitacao PK
        number id_ug FK
        string nome_unidade
        string nome_servidor
        string observacao_oficio
    }

    TB_CRONOGRAMA {
        number id_marco PK
        number id_ciclo FK
        string titulo_marco
        date data_prevista
        string responsavel
        string status_marco
    }

    TB_USUARIO {
        number id_usuario PK
        string login UK
        string nome
        string email
        string perfil
        string ug_vinculada
        string ativo
    }
```

> **Nota de Evolução (Oracle APEX):** No script `data/seeds/schema_oracle.sql`, o cadastro de UORGs é separado na tabela `TB_UORG` e consolidado na view `VW_DASHBOARD_INVENTARIO`. Na Fase 1 (Google Sheets), os atributos da UORG residem diretamente em `tb_inventario_acompanhamento` para simplificar leitura e escrita em planilha.

### 4.2. Mapeamento das Abas do Google Planilhas (`src/gas/Config.js`)

Na implementação em Google Sheets, a pasta de trabalho possui as seguintes abas oficiais:
1. `tb_ciclo_inventario`: Definição do exercício, processo mãe, ofício circular e marcos gerais.
2. `tb_ug`: Catálogo das 10 Unidades Gestoras.
3. `tb_inventario_acompanhamento`: Fato principal com cadastro das UORGs, processos SEI, cautelas, relatórios e status de cada unidade.
4. `tb_comissao_membro`: Integrantes das comissões com SIAPE e portarias.
5. `tb_capacitacao`: Servidores que fizeram a capacitação.
6. `tb_cronograma`: Etapas e marcos oficiais exibidos na linha do tempo do painel.
7. `tb_usuario`: Usuários autenticados do módulo de gestão operacional e respectivos perfis (`ADMIN` ou vinculado a uma UG).

---

## 5. Dinamicidade e Regras de Negócio do Sistema

### 5.1. Classificação Hierárquica e Filtros
O sistema deve permitir filtrar e agrupar dinamicamente em 3 níveis:
- **Nível 1 - Grupo Institucional:**
  - `DIRETORIAS` (Sede / SENAPPEN Central): DIREX, DPPF, DIRPP, DIPEN, DICAP.
  - `PENITENCIARIAS_FEDERAIS` (SPF / Unidades Descentralizadas): PFCG, PFCAT, PFPV, PFMOS, PFBRA.
- **Nível 2 - Unidade Gestora (UG):** Seleção de uma UG específica.
- **Nível 3 - Unidade Organizacional (UORG):** Seleção do setor específico.

### 5.2. Status Operacionais e Máquina de Estados
Atualmente, o sistema opera com os 3 status oficiais definidos em `CONFIG.STATUS_VALIDOS` (`src/gas/Config.js`):
1. `Não iniciado`: UORG sem processo SEI autuado ou sem início de instrução.
2. `Em andamento`: Processo SEI autuado, cautelas ou relatórios parciais em instrução.
3. `Processado`: Relatório Final da UG consolidado e etapa concluída.

> **Evolução Planejada (ver `ROADMAP.md`):** Refinar a transição automática em subestados granulares (`PENDENTE_INICIAL` $\rightarrow$ `PROCESSO_AUTUADO` $\rightarrow$ `CAUTELA_INFORMADA` $\rightarrow$ `EM_RELATORIO` $\rightarrow$ `CONCLUIDO`) mantendo compatibilidade com os 3 macrostatus do painel executivo.

### 5.3. Alertas de Prazos (SLA)
- **Alerta Cautela:** Se a data atual for posterior a `31/08/2026` e `bens_acautelados_doc` for nulo $\rightarrow$ `ATRASO_CAUTELA` (Crítico).
- **Alerta Final:** Se a data atual for posterior a `30/11/2026` e `relatorio_final_ug` for nulo $\rightarrow$ `ATRASO_FINAL` (Crítico).
- **Aviso Preventivo:** Faltando 15 dias para qualquer um dos marcos $\rightarrow$ `ALERTA_PRAZO_PROXIMO`.

---

## 6. Estrutura Real do Código (Frontend PWA, Gateway Vercel e GAS)

A aplicação utiliza **fonte única de frontend** (`index.html`, `src/app.js`, `src/styles.css`) que alimenta tanto a versão publicada como PWA na Vercel quanto a versão servida diretamente pelo Google Apps Script via `scripts/sync-gas.js`:

```
dash_inventario/
├── index.html                  # Shell HTML principal (PWA + SPA)
├── manifest.json               # Manifesto PWA
├── sw.js                       # Service Worker (cache offline)
├── api/
│   └── gateway.js              # Proxy serverless Vercel -> Web App GAS (CORS e fallback)
├── scripts/
│   └── sync-gas.js             # Sincroniza src/ -> src/gas/ com injeção SSR
└── src/
    ├── app.js                  # Lógica da interface SPA (Dashboard + Gestão + Admin)
    ├── data.js                 # Dados locais de fallback
    ├── styles.css              # Design system e temas
    └── gas/                    # Projeto Google Apps Script (gerenciado com clasp)
        ├── appsscript.json     # Configuração V8 e acesso Web App (ANYONE / USER_DEPLOYING)
        ├── Code.js             # Menus onOpen, doGet (SSR + API) e doPost (API REST)
        ├── Config.js           # Constantes, SPREADSHEET_ID, ABAS, PRAZOS, STATUS_VALIDOS
        ├── Controllers.js      # Controladores MVC (Dashboard, Inventário, Usuário, Config)
        ├── Models.js           # Camada de acesso ao Google Sheets e regras de negócio
        ├── index.html          # Gerado por sync-gas.js
        ├── app.html            # Gerado por sync-gas.js
        ├── styles.html         # Gerado por sync-gas.js
        └── data.html           # Dados auxiliares para execução no GAS
```

> **Regra de ouro de manutenção:** Nunca edite manualmente `src/gas/index.html`, `src/gas/app.html` ou `src/gas/styles.html`. Edite os arquivos em `index.html`, `src/app.js` e `src/styles.css` e execute `node scripts/sync-gas.js` antes do `npm run push`. Para detalhes completos, consulte [`docs/ARQUITETURA.md`](docs/ARQUITETURA.md).

---

## 7. Roteiro de Migração para Oracle APEX

A transição para Oracle APEX ocorrerá sem atrito devido aos seguintes fatores:
1. **DDL e DML Prontos:** O arquivo `data/seeds/schema_oracle.sql` já contém a estrutura completa de tabelas com chaves primárias `IDENTITY`, chaves estrangeiras, constraints e view analítica.
2. **Mapeamento de Telas no APEX:**
   - **Página 1 (Home/Dashboard):** Cards com contadores de status (Total UORGs, Processos Autuados, Cautelas Entregues, Concluídos) e gráficos de rosca por Diretoria.
   - **Página 2 (Faceted Search / Interactive Grid):** Visão baseada na `VW_DASHBOARD_INVENTARIO`, permitindo filtragem por Diretoria, Tipo de UG, Status de Fase e Alerta de Prazo.
   - **Página 3 (Formulário Modal de Atualização):** Edição rápida do processo SEI, número da declaração e anexo/link.
   - **Página 4 (Gestão de Comissões e Capacitação):** Relatórios interativos das tabelas `TB_COMISSAO_MEMBRO` e `TB_CAPACITACAO`.
3. **Automações APEX:** Uso de *Automations* do Oracle APEX para disparar e-mails automáticos aos presidentes de comissão quando os prazos se aproximarem.

---

## 8. Sementes Disponíveis no Repositório

Os seguintes arquivos de dados sanitizados estão prontos em `data/seeds/`:
- `ug_seed.json`: Metadados das 10 Unidades Gestoras.
- `inventario_uorg_seed.json`: 224 registros consolidados de UORGs com processos, links e status.
- `comissao_membros_seed.json`: Servidores integrantes com matrícula e comissão.
- `capacitacao_seed.json`: Servidores capacitados presencialmente.
- `consolidado_inventario_2026.csv`: Formato tabular separado por ponto-e-vírgula para importação imediata no Google Planilhas.
- `schema_oracle.sql`: Script DDL/DML completo para Oracle Database / Oracle APEX.

---

## 9. Estado Atual e Próximos Passos

### Já Concluído (Fase 1 em Operação)
- [x] Criação da estrutura de código Apps Script (`src/gas/`).
- [x] Automação de sincronização entre frontend raiz e GAS (`scripts/sync-gas.js` + `clasp`).
- [x] Construção do frontend PWA/SPA (`index.html`, `src/app.js`, `src/styles.css`, `sw.js`).
- [x] Gateway serverless na Vercel (`api/gateway.js`) integrando o PWA ao backend GAS.

### Próximos Ciclos (ver [`ROADMAP.md`](ROADMAP.md))
- [ ] Endurecimento de segurança (remoção de credencial hardcoded no gateway e uso de variáveis de ambiente).
- [ ] Refatoração modular dos controladores/serviços e implementação de testes automatizados.
- [ ] Automação de SLA, máquina de estados granular e atualização de versão do cache PWA.
- [ ] Preparação do pacote de exportação e homologação para carga no Oracle APEX.
