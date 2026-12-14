# Guia de Deploy e Operação — Inventário SENAPPEN 2026

Este guia reúne os procedimentos práticos para desenvolvimento local, sincronização com o Google Apps Script (`clasp`) e publicação do frontend PWA na Vercel.

---

## 1. Execução Local (Frontend)

Para testar a interface localmente:

```bash
npm start
```

O script definido em `package.json` inicia um servidor HTTP local via Python (`python3 -m http.server 3000`) na porta `3000`.

> **Nota:** Chamadas para `/api/gateway` dependem do runtime serverless da Vercel (ou `vercel dev`). Em `python3 -m http.server`, o frontend utiliza `src/data.js` como fallback caso a API não esteja disponível.

---

## 2. Fluxo de Alteração e Sincronização com o Google Apps Script

Sempre que houver alterações em `index.html`, `src/app.js` ou `src/styles.css`, **nunca edite diretamente** os arquivos gerados em `src/gas/index.html`, `src/gas/app.html` ou `src/gas/styles.html`.

### Passo 1 — Gerar os arquivos HTML do GAS
```bash
node scripts/sync-gas.js
```
Esse comando atualiza:
- `src/gas/styles.html`
- `src/gas/app.html`
- `src/gas/index.html`

### Passo 2 — Enviar para o projeto Google Apps Script (`clasp`)
```bash
npm run push
```
Equivale a `clasp push -f`.

### Passo 3 — Publicar nova versão do Web App GAS
```bash
npm run deploy
```
Para abrir rapidamente o editor ou o Web App pelo navegador:
- `npm run open:script`
- `npm run open:app`
- `npm run pull` (para baixar alterações feitas diretamente no editor online do GAS)

### Permissão Obrigatória na Implantação GAS
Para que `api/gateway.js` consiga consumir o Web App sem bloqueio de login Google:
1. No editor do Google Apps Script, acesse **Implantar > Gerenciar implantações**.
2. Edite a implantação ativa (ou crie uma nova como **App da Web**).
3. Confirme:
   - **Executar como:** Usuário que está implantando (`USER_DEPLOYING` em `src/gas/appsscript.json`)
   - **Quem pode acessar:** **Qualquer pessoa** (`ANYONE` em `src/gas/appsscript.json`)
4. Caso gere uma nova URL de implantação `/exec`, atualize `GAS_WEBAPP_URL` em `api/gateway.js` (ou na variável de ambiente correspondente quando parametrizado).

---

## 3. Carga Inicial na Planilha Google Sheets

Na planilha `db_inventario`, o menu customizado **`🏛️ Inventário 2026`** (criado por `onOpen()` em `src/gas/Code.js`) disponibiliza:
- **⚡ Estruturar Banco de Dados e Carga de Seeds** (`inicializarEstruturaBanco`): Cria/estrutura as abas oficiais e carrega os dados iniciais.
- **🔄 Recalcular Status e Prazos** (`recalcularStatusPlanilha`): Reprocessa status e prazos das UORGs.

Caso precise importar manualmente via CSV, utilize `data/seeds/consolidado_inventario_2026.csv` com separador ponto e vírgula (`;`).

---

## 4. Publicação na Vercel e Cache do PWA

1. Ao realizar alterações no frontend (`index.html`, `src/app.js`, `src/styles.css`) ou em `api/gateway.js`, faça o deploy na Vercel.
2. **Importante (PWA):** Antes de publicar atualizações visuais ou de lógica no frontend, incremente a constante `CACHE_NAME` em `sw.js` (atualmente `'senappen-inventario-v2.3'`) para garantir que o Service Worker invalide o cache antigo nos navegadores dos usuários.
