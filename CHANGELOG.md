# Changelog — Sistema de Inventário SENAPPEN 2026

Todas as mudanças relevantes deste projeto serão documentadas neste arquivo, seguindo o formato baseado em [Keep a Changelog](https://keepachangelog.com/pt-BR/1.1.0/).

---

## [Não lançado]

### Documentação
- Atualização de `README.md` e `agent.md` para refletir a arquitetura real em produção (PWA + Vercel Gateway + GAS + Google Sheets).
- Alinhamento do diagrama ER no `agent.md` com as 7 abas de `CONFIG.ABAS` (`tb_ciclo_inventario`, `tb_ug`, `tb_inventario_acompanhamento`, `tb_comissao_membro`, `tb_capacitacao`, `tb_cronograma`, `tb_usuario`).
- Criação de `docs/ARQUITETURA.md`, `docs/DEPLOY_E_OPERACAO.md`, `CHANGELOG.md` e `ROADMAP.md`.

---

## [1.0.0] — Fase 1 em Produção (Baseline Documentada)

### Adicionado
- **Extração e Normalização de Dados:** Seeds em `data/seeds/` (`ug_seed.json`, `inventario_uorg_seed.json`, `comissao_membros_seed.json`, `capacitacao_seed.json`, `consolidado_inventario_2026.csv` e `schema_oracle.sql`) a partir de `docs/Inventário_Senappen_2026.xlsx`.
- **Backend Google Apps Script (`src/gas/`):**
  - `Config.js` com parâmetros do exercício 2026, prazos oficiais, mapeamento das 7 abas e `STATUS_VALIDOS`.
  - `Code.js` com menu customizado na planilha (`onOpen`), Web App com SSR (`doGet`) e API REST (`doPost`).
  - `Controllers.js` e `Models.js` para gestão do dashboard, inventário, comissões, cronograma, configurações e usuários.
- **Frontend SPA e PWA:**
  - Interface web responsiva (`index.html`, `src/styles.css`, `src/app.js`, `src/data.js`).
  - Suporte a Progressive Web App (`manifest.json`, `sw.js` na versão de cache `senappen-inventario-v2.3` e ícones em `src/assets/`).
- **Gateway Serverless e Automação:**
  - Proxy CORS na Vercel em `api/gateway.js` e configuração `vercel.json`.
  - Script `scripts/sync-gas.js` para gerar `src/gas/{index,app,styles}.html` a partir da base única do frontend.
