# Roadmap de Melhorias — Sistema de Inventário SENAPPEN 2026

Este documento organiza o backlog planejado de evoluções técnicas, de segurança e de negócio para os próximos ciclos do sistema.

---

## Ciclo 1 — Segurança e Parametrização (Prioridade Alta)

- [ ] **Remover credencial mestre hardcoded no gateway:** Eliminar o fallback com login/senha fixos em `api/gateway.js` e centralizar a autenticação no backend (`tb_usuario`) ou em provedor seguro.
- [ ] **Variáveis de ambiente na Vercel:** Mover `GAS_WEBAPP_URL` em `api/gateway.js` para `process.env.GAS_WEBAPP_URL`.
- [ ] **Revisão de exposição de IDs:** Avaliar a remoção/mascaramento de IDs internos de planilha e projeto GAS da documentação pública (`README.md`) caso o repositório seja aberto.

---

## Ciclo 2 — Engenharia, Qualidade e Automação

- [ ] **Scripts de build no `package.json`:** Adicionar `"sync:gas": "node scripts/sync-gas.js"` e fluxo integrado de publicação (`sync:gas` + `clasp push -f`).
- [ ] **Modularização do backend GAS:** Desmembrar `src/gas/Controllers.js` e `src/gas/Models.js` por domínio (`Dashboard`, `Inventario`, `Usuario`, `Comissao`, `Config`) e extrair camada dedicada de regras de negócio/SLA.
- [ ] **Testes automatizados:** Criar suíte de testes unitários para validação de status, cálculo de SLA, sanitização de dados e contrato de `api/gateway.js`.
- [ ] **Versionamento de cache PWA:** Padronizar ou automatizar a atualização de `CACHE_NAME` em `sw.js` no processo de release.

---

## Ciclo 3 — Regras de Negócio e Experiência do Usuário

- [ ] **Máquina de estados granular:** Evoluir os status atuais (`Não iniciado`, `Em andamento`, `Processado`) para rastreamento detalhado de etapas (`PENDENTE_INICIAL`, `PROCESSO_AUTUADO`, `CAUTELA_INFORMADA`, `EM_RELATORIO`, `CONCLUIDO`) mantendo compatibilidade com os indicadores executivos.
- [ ] **Alertas automáticos de SLA:** Sinalização visual e notificações preventivas (15 dias antes) e críticas após `31/08/2026` (cautelas) e `30/11/2026` (relatório final).
- [ ] **Trilha de auditoria detalhada:** Registrar histórico de alterações por campo, usuário e timestamp.

---

## Fase 2 — Migração Corporativa para Oracle APEX

- [ ] Validar e homologar `data/seeds/schema_oracle.sql` no ambiente Oracle Database / APEX.
- [ ] Implementar rotina de exportação/carga dos dados consolidados da Fase 1 para as tabelas Oracle (`TB_UG`, `TB_CICLO_INVENTARIO`, `TB_UORG`, `TB_INVENTARIO_ACOMPANHAMENTO`, `TB_COMISSAO_MEMBRO`, `TB_CAPACITACAO`).
- [ ] Construir páginas equivalentes no Oracle APEX (Dashboard, Interactive Grid / Faceted Search sobre `VW_DASHBOARD_INVENTARIO`, Modal de Edição e Gestão de Comissões).
- [ ] Configurar *Automations* no APEX para alertas de prazo por e-mail aos presidentes de comissão.
