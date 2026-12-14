# Arquitetura Técnica — Sistema de Inventário SENAPPEN 2026

Este documento descreve a arquitetura atual em produção (**Fase 1**) e a integração entre o frontend PWA, o gateway serverless na Vercel, o backend Google Apps Script (GAS) e o banco em Google Sheets.

---

## 1. Visão Geral da Topologia

O sistema opera com uma **base única de frontend** que pode ser servida por dois caminhos complementares:

1. **Acesso Público / PWA (Vercel):**
   - Navegador carrega `index.html`, `src/styles.css`, `src/app.js` e `src/data.js` (fallback local), com suporte offline via `sw.js` e `manifest.json`.
   - Chamadas de leitura e escrita são enviadas para `/api/gateway` (`api/gateway.js`), que atua como proxy CORS para o Web App do Google Apps Script.
2. **Acesso Interno / Planilha (Google Apps Script):**
   - O usuário abre o Web App diretamente no GAS ou pelos menus customizados da planilha (`onOpen()` em `src/gas/Code.js`).
   - O `doGet(e)` renderiza `src/gas/index.html` com **injeção SSR** (`dadosIniciais`) diretamente no HTML e comunicações via `google.script.run`.

```mermaid
flowchart LR
    U[Usuário / Gestor] --> PWA[Frontend PWA - Vercel]
    U --> GASUI[Web App / Modais - GAS]

    PWA -->|GET / POST JSON| GW[api/gateway.js - Vercel Serverless]
    GW -->|HTTPS + Redirect| GASAPI[src/gas/Code.js - doGet / doPost]
    GASUI -->|google.script.run / SSR| GASAPI

    GASAPI --> CTRL[src/gas/Controllers.js]
    CTRL --> MOD[src/gas/Models.js]
    MOD --> GS[(Google Sheets - db_inventario)]
```

---

## 2. Camadas da Aplicação

### 2.1. Frontend SPA / PWA (`index.html`, `src/`, `sw.js`, `manifest.json`)
- **`index.html`**: Estrutura principal da interface responsiva.
- **`src/styles.css`**: Folha de estilos unificada (design system, temas e layout).
- **`src/app.js`**: Lógica de navegação, filtros hierárquicos, gráficos/indicadores do painel executivo, formulários de gestão operacional e administração.
- **`src/data.js`**: Estrutura inicial e fallback local (`window.DASH_DATA`) caso o backend esteja indisponível.
- **`sw.js` & `manifest.json`**: Service Worker (`CACHE_NAME = 'senappen-inventario-v2.3'`) e manifesto PWA para instalação e cache de assets estáticos.

### 2.2. Pipeline de Sincronização (`scripts/sync-gas.js`)
Para evitar duplicação de código entre a Vercel e o Google Apps Script, `scripts/sync-gas.js` lê os arquivos da raiz e de `src/` e gera automaticamente os equivalentes em `src/gas/`:
- `src/styles.css` $\rightarrow$ `src/gas/styles.html` (encapsulado em `<style>`)
- `src/app.js` $\rightarrow$ `src/gas/app.html` (encapsulado em `<script>`)
- `index.html` $\rightarrow$ `src/gas/index.html` (substituindo `<link>` e `<script>` por `<?!= include(...) ?>` e injetando o bloco SSR `<?!= dadosIniciais ?>` em `window.DASH_DATA`)

### 2.3. Gateway Serverless (`api/gateway.js` e `vercel.json`)
- `vercel.json` habilita `"cleanUrls": true`.
- `api/gateway.js` recebe requisições `GET`, `POST` e `OPTIONS` (preflight CORS), encaminha para a URL do Web App GAS (`GAS_WEBAPP_URL`) seguindo redirecionamentos (`redirect: 'follow'`) e retorna JSON padronizado ao frontend.
- Quando o GAS retorna HTML de bloqueio de acesso (ex.: página de login Google), o gateway retorna HTTP `403` com instrução para ajustar a implantação do GAS para *"Qualquer pessoa" (Anyone)*.

### 2.4. Backend Google Apps Script (`src/gas/`)
- **`Config.js`**: Define `EXERCICIO`, `PROCESSO_MAE`, `OFICIO_CIRCULAR`, `SPREADSHEET_ID`, `ABAS`, `PRAZOS` e `STATUS_VALIDOS`.
- **`Code.js`**:
  - `onOpen()`: Cria o menu `🏛️ Inventário 2026` na planilha Google Sheets.
  - `doGet(e)`: Suporta modo API REST (`?api=true&action=...`) ou renderização HTML com SSR (`dadosIniciais`).
  - `doPost(e)`: Roteia ações REST (`autenticar`, `listarUsuarios`, `salvarUsuario`, `excluirUsuario`, `alterarSenhaUsuario`, entre outras).
- **`Controllers.js`**: Orquestra as chamadas (`DashboardController`, `UsuarioController`, `AdminConfigController`, etc.).
- **`Models.js`**: Encapsula o acesso ao Google Sheets (`Database.getSpreadsheet()`, sanitização de datas/valores) e manipulação das 7 tabelas.
- **`appsscript.json`**: Configura fuso horário `America/Sao_Paulo`, runtime `V8`, logs `STACKDRIVER` e Web App (`access: "ANYONE"`, `executeAs: "USER_DEPLOYING"`).

---

## 3. Persistência no Google Sheets (`db_inventario`)

As 7 abas configuradas em `CONFIG.ABAS` (`src/gas/Config.js`) são:
1. `tb_ciclo_inventario` — Parâmetros do exercício e prazos oficiais.
2. `tb_ug` — Catálogo das 10 Unidades Gestoras.
3. `tb_inventario_acompanhamento` — Cadastro e acompanhamento das UORGs.
4. `tb_comissao_membro` — Integrantes designados e matrículas SIAPE.
5. `tb_capacitacao` — Servidores capacitados.
6. `tb_cronograma` — Marcos do cronograma oficial.
7. `tb_usuario` — Usuários, perfis e vinculação por UG.
