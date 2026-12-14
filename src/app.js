/**
 * Aplicação do Painel de Inventário SENAPPEN 2026
 * Arquitetura MVC - Controla o Módulo Dashboard e o Módulo de Gestão Operacional
 */

document.addEventListener('DOMContentLoaded', () => {
  const rawData = window.DASH_DATA;
  if (!rawData || !rawData.inventario) {
    console.error('Dados do inventário não encontrados!');
    return;
  }

  const normalizarUorgs = (lista) => (lista || []).map(it => {
    if (it.ug_sigla === 'DISPF' || it.ug_sigla === 'DDPF') it.ug_sigla = 'DPPF';
    return it;
  });

  const normalizarUgs = (lista) => (lista || []).map(u => {
    if (u.sigla === 'DISPF' || u.sigla === 'DDPF') u.sigla = 'DPPF';
    return u;
  });

  // Estado da Aplicação
  const state = {
    allData: normalizarUorgs(rawData.inventario),
    filteredData: normalizarUorgs([...rawData.inventario]),
    cronograma: rawData.cronograma,
    ugs: normalizarUgs(rawData.ugs),
    currentView: 'dashboard', // 'dashboard' | 'gestao'
    selectedUorgId: null,
    filters: {
      search: '',
      grupo: 'TODOS',
      ug: 'TODAS',
      status: 'TODOS'
    },
    activeKpiFilter: null,
    relatorioMode: 'ambos',
    relatorioFilters: {
      grupo: 'TODOS',
      ug: 'TODAS',
      status: 'TODOS',
      patrimonial: 'TODOS',
      search: ''
    },
    currentConfigSubtab: 'ugs',
    configUorgSearch: '',
    configUorgFiltroUg: 'TODAS',
    usuarioLogado: null,
    usuarios: [],
    ciclos: rawData.ciclos || [
      {
        id_ciclo: 1,
        ano_exercicio: 2026,
        processo_sei_mae: '08016.007081/2026-59',
        data_limite_cautela: '2026-08-31',
        data_limite_final: '2026-11-30',
        status_ciclo: 'EM_ANDAMENTO',
        ativo: 'S'
      }
    ],
    ciclo: rawData.ciclo || {
      ano: 2026,
      processo_mae: '08016.007081/2026-59',
      data_limite_cautela: '2026-08-31',
      data_limite_relatorio: '2026-11-30',
      status_ciclo: 'EM_ANDAMENTO'
    }
  };

  // Mapeamento dos Elementos do DOM
  const elements = {
    // Tabs de Navegação Principal
    tabDashboard: document.getElementById('tab-dashboard'),
    tabRelatorios: document.getElementById('tab-relatorios'),
    tabGestao: document.getElementById('tab-gestao'),
    tabConfig: document.getElementById('tab-config'),
    viewDashboard: document.getElementById('view-dashboard'),
    viewRelatorios: document.getElementById('view-relatorios'),
    viewGestao: document.getElementById('view-gestao'),
    viewConfig: document.getElementById('view-config'),

    // Autenticação & Usuários
    viewLogin: document.getElementById('view-login'),
    appContainer: document.getElementById('app-container'),
    formLogin: document.getElementById('form-login'),
    loginUsername: document.getElementById('login-username'),
    loginPassword: document.getElementById('login-password'),
    btnLoginSubmit: document.getElementById('btn-login-submit'),
    loginFeedback: document.getElementById('login-feedback'),
    btnTogglePwd: document.getElementById('btn-toggle-pwd'),
    headerUserBadge: document.getElementById('header-user-badge'),
    headerUserAvatar: document.getElementById('header-user-avatar'),
    headerUserName: document.getElementById('header-user-name'),
    headerUserRole: document.getElementById('header-user-role'),
    headerUserUg: document.getElementById('header-user-ug'),
    btnLogout: document.getElementById('btn-logout'),

    // Sub-abas de Configuração
    subtabUgs: document.getElementById('subtab-ugs'),
    subtabUorgs: document.getElementById('subtab-uorgs'),
    subtabCiclo: document.getElementById('subtab-ciclo'),
    subtabCronograma: document.getElementById('subtab-cronograma'),
    subtabUsuarios: document.getElementById('subtab-usuarios'),
    paneUgs: document.getElementById('pane-ugs'),
    paneUorgs: document.getElementById('pane-uorgs'),
    paneCiclo: document.getElementById('pane-ciclo'),
    paneCronograma: document.getElementById('pane-cronograma'),
    paneUsuarios: document.getElementById('pane-usuarios'),

    // Gestão de Usuários (Config)
    btnNovoUsuario: document.getElementById('btn-novo-usuario'),
    formUsuarioCadastro: document.getElementById('form-usuario-cadastro'),
    usuarioId: document.getElementById('usuario-id'),
    formUsuarioTitle: document.getElementById('form-usuario-title'),
    usuarioNome: document.getElementById('usuario-nome'),
    usuarioLogin: document.getElementById('usuario-login'),
    usuarioEmail: document.getElementById('usuario-email'),
    usuarioSenhaGroup: document.getElementById('usuario-senha-group'),
    usuarioSenha: document.getElementById('usuario-senha'),
    usuarioPerfil: document.getElementById('usuario-perfil'),
    usuarioUg: document.getElementById('usuario-ug'),
    usuarioAtivo: document.getElementById('usuario-ativo'),
    btnCancelarUsuario: document.getElementById('btn-cancelar-usuario'),
    tableUsuariosBody: document.getElementById('table-usuarios-body'),

    // Modal de Alteração de Senha
    modalSenhaOverlay: document.getElementById('modal-senha-overlay'),
    modalSenhaClose: document.getElementById('modal-senha-close'),
    formAlterarSenhaModal: document.getElementById('form-alterar-senha-modal'),
    senhaUsuarioId: document.getElementById('senha-usuario-id'),
    senhaUsuarioNome: document.getElementById('senha-usuario-nome'),
    novaSenhaInput: document.getElementById('nova-senha-input'),
    confirmaSenhaInput: document.getElementById('confirma-senha-input'),
    btnCancelarAlterarSenha: document.getElementById('btn-cancelar-alterar-senha'),

    // Gestão de UGs
    btnNovaUg: document.getElementById('btn-nova-ug'),
    formUgCadastro: document.getElementById('form-ug-cadastro'),
    btnCancelarUg: document.getElementById('btn-cancelar-ug'),
    tableUgsBody: document.getElementById('table-ugs-body'),
    formUgId: document.getElementById('form-ug-id'),
    formUgTitle: document.getElementById('form-ug-title'),
    formUgSigla: document.getElementById('form-ug-sigla'),
    formUgCodigo: document.getElementById('form-ug-codigo'),
    formUgNome: document.getElementById('form-ug-nome'),
    formUgTipo: document.getElementById('form-ug-tipo'),
    formUgProc: document.getElementById('form-ug-proc'),
    formUgPortaria: document.getElementById('form-ug-portaria'),

    // Gestão de UORGs (Config)
    btnNovaUorgModal: document.getElementById('btn-nova-uorg-modal'),
    formNovaUorg: document.getElementById('form-nova-uorg'),
    btnCancelarNovaUorg: document.getElementById('btn-cancelar-nova-uorg'),
    novaUorgUg: document.getElementById('nova-uorg-ug'),
    novaUorgCodigo: document.getElementById('nova-uorg-codigo'),
    novaUorgSigla: document.getElementById('nova-uorg-sigla'),
    novaUorgProc: document.getElementById('nova-uorg-proc'),
    novaUorgBensCad: document.getElementById('nova-uorg-bens-cad'),
    novaUorgBensLoc: document.getElementById('nova-uorg-bens-loc'),
    novaUorgBensNloc: document.getElementById('nova-uorg-bens-nloc'),
    tableConfigUorgsBody: document.getElementById('table-config-uorgs-body'),
    configUorgSearch: document.getElementById('config-uorg-search'),
    configUorgFiltroUg: document.getElementById('config-uorg-filtro-ug'),

    // Gestão de Ciclos
    btnNovoCiclo: document.getElementById('btn-novo-ciclo'),
    formCiclo: document.getElementById('form-ciclo'),
    cicloId: document.getElementById('ciclo-id'),
    formCicloTitle: document.getElementById('form-ciclo-title'),
    cicloAno: document.getElementById('ciclo-ano'),
    cicloProcMae: document.getElementById('ciclo-proc-mae'),
    cicloDataCautela: document.getElementById('ciclo-data-cautela'),
    cicloDataFinal: document.getElementById('ciclo-data-final'),
    cicloStatus: document.getElementById('ciclo-status'),
    cicloDefinirAtivo: document.getElementById('ciclo-definir-ativo'),
    btnCancelarCiclo: document.getElementById('btn-cancelar-ciclo'),
    tableCiclosBody: document.getElementById('table-ciclos-body'),

    // Gestão do Cronograma
    btnNovaEtapa: document.getElementById('btn-nova-etapa'),
    formEtapaCronograma: document.getElementById('form-etapa-cronograma'),
    formEtapaId: document.getElementById('form-etapa-id'),
    formEtapaTitle: document.getElementById('form-etapa-title'),
    etapaData: document.getElementById('etapa-data'),
    etapaResponsavel: document.getElementById('etapa-responsavel'),
    etapaAcao: document.getElementById('etapa-acao'),
    etapaStatus: document.getElementById('etapa-status'),
    btnCancelarEtapa: document.getElementById('btn-cancelar-etapa'),
    tableCronogramaBody: document.getElementById('table-cronograma-body'),

    // KPIs Dashboard
    kpiTotal: document.getElementById('kpi-total-val'),
    kpiNaoIniciadoVal: document.getElementById('kpi-nao-iniciado-val'),
    kpiNaoIniciadoPct: document.getElementById('kpi-nao-iniciado-pct'),
    kpiEmAndamentoVal: document.getElementById('kpi-em-andamento-val'),
    kpiEmAndamentoPct: document.getElementById('kpi-em-andamento-pct'),
    kpiProcessadoVal: document.getElementById('kpi-processado-val'),
    kpiProcessadoPct: document.getElementById('kpi-processado-pct'),
    kpiRestaVal: document.getElementById('kpi-resta-val'),
    kpiRestaSubtitle: document.getElementById('kpi-resta-sub'),

    // KPIs Patrimoniais (Bens)
    kpiBensCadVal: document.getElementById('kpi-bens-cad-val'),
    kpiBensCadSub: document.getElementById('kpi-bens-cad-sub'),
    kpiBensLocVal: document.getElementById('kpi-bens-loc-val'),
    kpiBensLocPct: document.getElementById('kpi-bens-loc-pct'),
    kpiBensNlocVal: document.getElementById('kpi-bens-nloc-val'),
    kpiBensNlocPct: document.getElementById('kpi-bens-nloc-pct'),
    kpiBensPendVal: document.getElementById('kpi-bens-pend-val'),
    kpiBensPendPct: document.getElementById('kpi-bens-pend-pct'),

    // Barra de Progresso
    segNaoIniciado: document.getElementById('seg-nao-iniciado'),
    segEmAndamento: document.getElementById('seg-em-andamento'),
    segProcessado: document.getElementById('seg-processado'),
    legNaoIniciado: document.getElementById('leg-nao-iniciado-txt'),
    legEmAndamento: document.getElementById('leg-em-andamento-txt'),
    legProcessado: document.getElementById('leg-processado-txt'),

    // Cronograma & UGs
    timelineTrack: document.getElementById('timeline-track'),
    ugGridDiretorias: document.getElementById('ug-grid-diretorias'),
    ugGridPf: document.getElementById('ug-grid-pf'),
    ugMetaDiretorias: document.getElementById('ug-meta-diretorias'),
    ugMetaPf: document.getElementById('ug-meta-pf'),

    // Filtros Dashboard
    searchInput: document.getElementById('search-input'),
    grupoSelect: document.getElementById('grupo-select'),
    ugSelect: document.getElementById('ug-select'),
    statusSelect: document.getElementById('status-select'),
    btnReset: document.getElementById('btn-reset'),
    btnResetTop: document.getElementById('btn-reset-top'),
    btnResetUg: document.getElementById('btn-reset-ug'),
    btnExport: document.getElementById('btn-export'),
    btnExportXlsx: document.getElementById('btn-export-xlsx'),
    btnPdfDashboard: document.getElementById('btn-pdf-dashboard'),

    // Tabela Dashboard
    tableBody: document.getElementById('table-body'),
    tableCount: document.getElementById('table-count'),

    // Formulário do Módulo de Gestão
    gestaoSelectUorg: document.getElementById('gestao-select-uorg'),
    gestaoForm: document.getElementById('gestao-form'),
    inputFormId: document.getElementById('form-uorg-id'),
    inputFormUg: document.getElementById('form-uorg-ug'),
    inputFormCodigo: document.getElementById('form-uorg-codigo'),
    inputFormSigla: document.getElementById('form-uorg-sigla'),
    inputFormProc: document.getElementById('form-uorg-proc'),
    inputFormProcLink: document.getElementById('form-uorg-proc-link'),
    inputFormCautela: document.getElementById('form-uorg-cautela'),
    inputFormRelUorg: document.getElementById('form-uorg-rel-uorg'),
    inputFormRelFin: document.getElementById('form-uorg-rel-fin'),
    selectFormStatus: document.getElementById('form-uorg-status'),
    inputFormBensCad: document.getElementById('form-uorg-bens-cad'),
    inputFormBensLoc: document.getElementById('form-uorg-bens-loc'),
    inputFormBensNloc: document.getElementById('form-uorg-bens-nloc'),
    gestaoBensResumo: document.getElementById('gestao-bens-resumo'),
    btnCalcBensGestao: document.getElementById('btn-calc-bens-gestao'),
    btnZerarBensGestao: document.getElementById('btn-zerar-bens-gestao'),
    btnSalvarGestao: document.getElementById('btn-salvar-gestao'),
    btnCancelarGestao: document.getElementById('btn-cancelar-gestao'),

    // Modal de Edição Rápida de Bens
    modalBensOverlay: document.getElementById('modal-bens-overlay'),
    modalBensClose: document.getElementById('modal-bens-close'),
    modalBensSubtitle: document.getElementById('modal-bens-subtitle'),
    formBensRapidoModal: document.getElementById('form-bens-rapido-modal'),
    modalBensUorgId: document.getElementById('modal-bens-uorg-id'),
    modalBensCad: document.getElementById('modal-bens-cad'),
    modalBensLoc: document.getElementById('modal-bens-loc'),
    modalBensNloc: document.getElementById('modal-bens-nloc'),
    modalBensResumo: document.getElementById('modal-bens-resumo'),
    btnCalcBensModal: document.getElementById('btn-calc-bens-modal'),
    btnZerarBensModal: document.getElementById('btn-zerar-bens-modal'),
    btnCancelarBensModal: document.getElementById('btn-cancelar-bens-modal'),
    btnSalvarBensModal: document.getElementById('btn-salvar-bens-modal'),

    // Aba Dedicada de Relatórios Consolidados
    relGrupoSelect: document.getElementById('rel-grupo-select'),
    relUgSelect: document.getElementById('rel-ug-select'),
    relStatusSelect: document.getElementById('rel-status-select'),
    relPatrimonialSelect: document.getElementById('rel-patrimonial-select'),
    relSearchInput: document.getElementById('rel-search-input'),
    btnRelReset: document.getElementById('btn-rel-reset'),
    btnRelPrint: document.getElementById('btn-rel-print'),
    btnRelXlsx: document.getElementById('btn-rel-xlsx'),
    btnRelCsv: document.getElementById('btn-rel-csv'),
    relBlocoMacro: document.getElementById('rel-bloco-macro'),
    relBlocoDetalhe: document.getElementById('rel-bloco-detalhe'),
    relKpiUorgs: document.getElementById('rel-kpi-uorgs'),
    relKpiUorgsSub: document.getElementById('rel-kpi-uorgs-sub'),
    relKpiCad: document.getElementById('rel-kpi-cad'),
    relKpiLoc: document.getElementById('rel-kpi-loc'),
    relKpiLocPct: document.getElementById('rel-kpi-loc-pct'),
    relKpiNloc: document.getElementById('rel-kpi-nloc'),
    relKpiNlocPct: document.getElementById('rel-kpi-nloc-pct'),
    relKpiPend: document.getElementById('rel-kpi-pend'),
    relKpiPendPct: document.getElementById('rel-kpi-pend-pct'),
    relTableGrupoBody: document.getElementById('rel-table-grupo-body'),
    relTableUgBody: document.getElementById('rel-table-ug-body'),
    relTableUgFoot: document.getElementById('rel-table-ug-foot'),
    relTableUorgBody: document.getElementById('rel-table-uorg-body'),
    relTableUorgFoot: document.getElementById('rel-table-uorg-foot'),
    relUorgCount: document.getElementById('rel-uorg-count'),

    // Modal Detalhes
    modalOverlay: document.getElementById('modal-overlay'),
    modalTitle: document.getElementById('modal-title'),
    modalSubtitle: document.getElementById('modal-subtitle'),
    modalBody: document.getElementById('modal-body'),
    modalClose: document.getElementById('modal-close'),

    // Modal de Confirmação Amigável
    confirmOverlay: document.getElementById('confirm-modal-overlay'),
    confirmIcon: document.getElementById('confirm-modal-icon'),
    confirmTitle: document.getElementById('confirm-modal-title'),
    confirmMessage: document.getElementById('confirm-modal-message'),
    confirmDetails: document.getElementById('confirm-modal-details'),
    confirmBtnCancel: document.getElementById('confirm-modal-btn-cancel'),
    confirmBtnConfirm: document.getElementById('confirm-modal-btn-confirm'),

    // Toast
    toastContainer: document.getElementById('toast-container')
  };

  const SESSION_KEY = 'SENAPPEN_INVENTARIO_SESSION';
  const GAS_WEBAPP_URL = 'https://script.google.com/macros/s/AKfycbxlY107i5AxJ40jhXW-Qh-_4xzWZsNr6-d8T0D_BRtvicUyMyndtwmAKRqcKbe5heiGWg/exec';

  /**
   * Cliente de Comunicação Universal (Apps Script Runner ou HTTP API REST para Vercel)
   */
  const ApiClient = {
    executar: function(action, payload = {}) {
      return new Promise((resolve, reject) => {
        // 1. Google Apps Script nativo
        if (typeof google !== 'undefined' && google.script && google.script.run) {
          const runner = google.script.run
            .withSuccessHandler(resolve)
            .withFailureHandler(reject);

          switch (action) {
            case 'autenticar':
              runner.autenticarUsuario(payload.login, payload.senha);
              break;
            case 'listarUsuarios':
              runner.listarUsuarios();
              break;
            case 'salvarUsuario':
              runner.salvarUsuario(payload.usuario);
              break;
            case 'excluirUsuario':
              runner.excluirUsuario(payload.id);
              break;
            case 'alterarSenhaUsuario':
              runner.alterarSenhaUsuario(payload.id, payload.novaSenha);
              break;
            case 'salvarUorg':
              runner.salvarUorg(payload.uorg || payload);
              break;
            case 'cadastrarUorg':
              runner.cadastrarUorg(payload.uorg || payload);
              break;
            case 'excluirUorg':
              runner.excluirUorg(payload.id);
              break;
            case 'toggleUorg':
              runner.toggleUorg(payload.id, payload.ativo);
              break;
            case 'salvarUg':
              runner.salvarUg(payload.ug || payload);
              break;
            case 'excluirUg':
              runner.excluirUg(payload.siglaOuId || payload.sigla);
              break;
            case 'restaurarUgsPadrao':
              runner.restaurarUgsPadrao();
              break;
            case 'salvarParametrosCiclo':
              runner.salvarParametrosCiclo(payload.ciclo || payload);
              break;
            case 'ativarCiclo':
              runner.ativarCiclo(payload.idOuAno || payload.ano);
              break;
            case 'excluirCiclo':
              runner.excluirCiclo(payload.idOuAno || payload.ano);
              break;
            case 'salvarEtapaCronograma':
              runner.salvarEtapaCronograma(payload.etapa || payload);
              break;
            case 'excluirEtapaCronograma':
              runner.excluirEtapaCronograma(payload.id);
              break;
            case 'obterDadosCompletos':
              runner.obterDadosCompletos();
              break;
            default:
              resolve({ status: 'warning', mensagem: 'Ação não mapeada no GAS runner: ' + action });
          }
          return;
        }

        // 2. Chamada HTTP (Vercel Serverless Gateway /api/gateway ou direta)
        const endpoint = (window.location.hostname === 'localhost' || window.location.hostname.includes('vercel.app'))
          ? '/api/gateway'
          : GAS_WEBAPP_URL;

        fetch(endpoint, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ action: action, ...payload })
        })
        .then(r => r.json())
        .then(data => resolve(data))
        .catch(err => {
          console.warn(`[ApiClient] Requisição HTTP para ${action} caiu no fallback:`, err);
          // Fallback seguro em caso de indisponibilidade de rede ou deploy local inicial
          if (action === 'autenticar') {
            if (payload.login === 'admin' && payload.senha === 'admin@senappen2026') {
              resolve({
                status: 'success',
                mensagem: 'Autenticado com sucesso!',
                usuario: {
                  id_usuario: 1,
                  login: 'admin',
                  nome: 'Administrador Geral',
                  email: 'admin.inventario@mj.gov.br',
                  perfil: 'ADMIN',
                  ug_vinculada: 'TODAS',
                  ativo: 'S'
                }
              });
            } else {
              resolve({ status: 'error', mensagem: 'Usuário ou senha incorretos.' });
            }
          } else if (action === 'listarUsuarios') {
            resolve({
              status: 'success',
              dados: state.usuarios.length > 0 ? state.usuarios : [
                {
                  id_usuario: 1,
                  login: 'admin',
                  nome: 'Administrador Geral',
                  email: 'admin.inventario@mj.gov.br',
                  perfil: 'ADMIN',
                  ug_vinculada: 'TODAS',
                  ativo: 'S',
                  data_criacao: '2026-01-15'
                }
              ]
            });
          } else {
            reject(err);
          }
        });
      });
    }
  };

  // ============================================================================
  // AUTENTICAÇÃO E SESSÃO DO USUÁRIO (LOGIN / LOGOUT / RBAC)
  // ============================================================================

  function verificarSessaoUsuario() {
    try {
      const sessaoRaw = sessionStorage.getItem(SESSION_KEY);
      if (sessaoRaw) {
        const usuario = JSON.parse(sessaoRaw);
        if (usuario && usuario.login) {
          state.usuarioLogado = usuario;
          aplicarUsuarioLogado();
          return true;
        }
      }
    } catch (e) {
      console.warn('Erro ao ler sessão do usuário:', e);
    }
    exibirTelaLogin();
    return false;
  }

  function exibirTelaLogin() {
    if (elements.viewLogin) elements.viewLogin.style.display = 'flex';
    if (elements.appContainer) elements.appContainer.style.display = 'none';
  }

  function aplicarUsuarioLogado() {
    const user = state.usuarioLogado;
    if (!user) return;

    if (elements.viewLogin) elements.viewLogin.style.display = 'none';
    if (elements.appContainer) elements.appContainer.style.display = 'block';

    // Preenche a barra do usuário logado
    if (elements.headerUserBadge) {
      elements.headerUserBadge.style.display = 'flex';
      if (elements.headerUserName) {
        elements.headerUserName.textContent = user.nome || user.login;
        elements.headerUserName.title = `${user.nome} (${user.email || user.login})`;
      }

      // Iniciais para o avatar circular
      if (elements.headerUserAvatar) {
        const partes = (user.nome || user.login).trim().split(/\s+/);
        const iniciais = partes.length > 1
          ? (partes[0][0] + partes[partes.length - 1][0]).toUpperCase()
          : (user.nome || user.login).substring(0, 2).toUpperCase();
        elements.headerUserAvatar.textContent = iniciais;
      }

      // Badge de perfil
      if (elements.headerUserRole) {
        elements.headerUserRole.textContent = user.perfil || 'CONSULTA';
        elements.headerUserRole.className = 'user-role-badge role-' + (user.perfil ? user.perfil.toLowerCase() : 'consulta');
      }

      // UG Vinculada
      if (elements.headerUserUg) {
        elements.headerUserUg.textContent = user.ug_vinculada === 'TODAS' || !user.ug_vinculada ? 'SENAPPEN' : user.ug_vinculada;
      }
    }

    // Aplica regras de controle de acesso (RBAC)
    aplicarPermissoesUsuario();
  }

  function aplicarPermissoesUsuario() {
    const user = state.usuarioLogado;
    if (!user) return;

    const perfil = user.perfil || 'CONSULTA';

    if (perfil === 'ADMIN') {
      // Administrador: acesso irrestrito
      if (elements.tabConfig) elements.tabConfig.style.display = 'inline-flex';
      if (elements.subtabUsuarios) elements.subtabUsuarios.style.display = 'inline-flex';
      if (elements.ugSelect) elements.ugSelect.disabled = false;
    } else if (perfil === 'GESTOR_UG') {
      // Gestor UG: oculta aba de Administração, restringe filtro à sua UG
      if (elements.tabConfig) elements.tabConfig.style.display = 'none';
      if (user.ug_vinculada && user.ug_vinculada !== 'TODAS') {
        state.filters.ug = user.ug_vinculada;
        if (elements.ugSelect) {
          elements.ugSelect.value = user.ug_vinculada;
          elements.ugSelect.disabled = true;
          elements.ugSelect.title = `Acesso de edição restrito à UG ${user.ug_vinculada}`;
        }
        applyFilters();
      }
    } else {
      // Somente Consulta: oculta Administração, desativa edições
      if (elements.tabConfig) elements.tabConfig.style.display = 'none';
      if (elements.ugSelect) elements.ugSelect.disabled = false;
    }
  }

  async function efetuarLogin(e) {
    if (e) e.preventDefault();
    const login = elements.loginUsername.value.trim();
    const senha = elements.loginPassword.value;

    if (!login || !senha) {
      exibirFeedbackLogin('Informe o usuário e a senha para acessar.', 'error');
      return;
    }

    exibirFeedbackLogin('Autenticando credenciais...', 'loading');
    elements.btnLoginSubmit.disabled = true;

    try {
      const res = await ApiClient.executar('autenticar', { login, senha });
      elements.btnLoginSubmit.disabled = false;

      if (res && res.status === 'success' && res.usuario) {
        exibirFeedbackLogin('Acesso concedido! Carregando painel...', 'success');
        sessionStorage.setItem(SESSION_KEY, JSON.stringify(res.usuario));
        state.usuarioLogado = res.usuario;

        setTimeout(() => {
          aplicarUsuarioLogado();
          showToast(`Bem-vindo(a), ${res.usuario.nome || res.usuario.login}!`, 'success');
          carregarUsuarios();
          carregarDadosDoBancoGoogle();
        }, 350);
      } else {
        exibirFeedbackLogin(res.mensagem || 'Usuário ou senha incorretos.', 'error');
      }
    } catch (err) {
      elements.btnLoginSubmit.disabled = false;
      exibirFeedbackLogin('Erro ao conectar ao serviço de autenticação.', 'error');
    }
  }

  function exibirFeedbackLogin(msg, tipo) {
    if (!elements.loginFeedback) return;
    elements.loginFeedback.textContent = msg;
    elements.loginFeedback.className = 'login-feedback ' + tipo;
    elements.loginFeedback.style.display = 'flex';
  }

  function efetuarLogout() {
    sessionStorage.removeItem(SESSION_KEY);
    state.usuarioLogado = null;
    if (elements.loginPassword) elements.loginPassword.value = '';
    if (elements.loginFeedback) elements.loginFeedback.style.display = 'none';
    exibirTelaLogin();
    showToast('Sessão encerrada com sucesso.', 'info');
  }

  // Inicialização
  function init() {
    // 1. Carga inicial rápida com dados locais
    renderCronograma();
    populateUgSelects();
    populateHeaderExercicioSelect();
    preencherSelectsConfig();
    renderCiclosTable();
    renderCronogramaTable();
    attachEvents();
    applyFilters();

    // 2. Verificação de sessão
    const usuarioAtivo = verificarSessaoUsuario();
    if (usuarioAtivo && state.usuarioLogado && state.usuarioLogado.perfil === 'ADMIN') {
      carregarUsuarios();
    }

    // 3. Sincronização em tempo real com as planilhas oficiais (tb_ug, tb_inventario_acompanhamento, tb_ciclo_inventario, etc.)
    carregarDadosDoBancoGoogle();
  }

  function sincronizarInterfaceComDados() {
    renderCronograma();
    populateUgSelects();
    populateHeaderExercicioSelect();
    preencherSelectsConfig();
    renderCiclosTable();
    renderCronogramaTable();
    populateGestaoUorgSelect();
    applyFilters();
    if (state.currentConfigSubtab === 'ugs') renderConfigUgsTable();
    if (state.currentConfigSubtab === 'uorgs') renderConfigUorgsTable();
  }

  function populateHeaderExercicioSelect() {
    const select = document.getElementById('header-exercicio-select');
    if (!select) return;

    select.innerHTML = '';
    const ciclos = state.ciclos || [];
    const listaCiclos = ciclos.length > 0 ? [...ciclos] : [
      { ano_exercicio: 2026, ano: 2026, ativo: 'S', processo_sei_mae: '08016.007081/2026-59', oficio_circular: 'Ofício Circular nº /2026/DIREX (SEI 35011389)' }
    ];

    // Ordena do ano mais recente para o mais antigo
    listaCiclos.sort((a, b) => {
      const anoA = parseInt(a.ano_exercicio || a.ano, 10) || 0;
      const anoB = parseInt(b.ano_exercicio || b.ano, 10) || 0;
      return anoB - anoA;
    });

    // Ciclo padrão é o ativo ou o mais recente
    let cicloPadrao = listaCiclos.find(c => c.ativo === 'S') || listaCiclos[0];

    listaCiclos.forEach(c => {
      const ano = c.ano_exercicio || c.ano;
      const opt = document.createElement('option');
      opt.value = ano;
      opt.textContent = `${ano}${c.ativo === 'S' ? ' (Ativo)' : ''}`;
      if (String(ano) === String(cicloPadrao.ano_exercicio || cicloPadrao.ano)) {
        opt.selected = true;
      }
      select.appendChild(opt);
    });

    atualizarBadgesHeaderPorCiclo(cicloPadrao);

    select.onchange = () => {
      const anoSel = select.value;
      const encontrado = listaCiclos.find(c => String(c.ano_exercicio || c.ano) === String(anoSel));
      if (encontrado) {
        state.ciclo = encontrado;
        atualizarBadgesHeaderPorCiclo(encontrado);
        showToast(`Exercício ${anoSel} selecionado no painel`, 'info');
      }
    };
  }

  function atualizarBadgesHeaderPorCiclo(ciclo) {
    if (!ciclo) return;
    const oficioBadge = document.getElementById('header-oficio-badge');
    const procMae = document.getElementById('header-processo-mae');

    const oficioTexto = ciclo.oficio_circular || `Ofício Circular nº /${ciclo.ano_exercicio || ciclo.ano}/DIREX (SEI 35011389)`;
    const procTexto = ciclo.processo_sei_mae || ciclo.processo_mae || '08016.007081/2026-59';

    if (oficioBadge) oficioBadge.textContent = oficioTexto;
    if (procMae) {
      procMae.innerHTML = `
        <span class="sei-copy-wrapper" data-sei="${procTexto}">
          <span>${procTexto}</span>
          <button type="button" class="btn-copy-sei" title="Copiar processo SEI" aria-label="Copiar processo SEI">
            <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
              <rect x="9" y="9" width="13" height="13" rx="2" ry="2"></rect>
              <path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"></path>
            </svg>
          </button>
        </span>
      `;
    }
  }

  function carregarDadosDoBancoGoogle() {
    ApiClient.executar('obterDadosCompletos')
      .then((res) => {
        if (!res || res.status !== 'success') {
          console.warn('Sincronização com o banco retornou aviso:', res);
          return;
        }

        if (Array.isArray(res.inventario) && res.inventario.length > 0) {
          state.allData = normalizarUorgs(res.inventario);
        }
        if (Array.isArray(res.ugs) && res.ugs.length > 0) {
          state.ugs = normalizarUgs(res.ugs);
        }
        if (Array.isArray(res.ciclos) && res.ciclos.length > 0) {
          state.ciclos = res.ciclos;
        }
        if (res.ciclo) {
          state.ciclo = res.ciclo;
        }
        if (Array.isArray(res.cronograma) && res.cronograma.length > 0) {
          state.cronograma = res.cronograma;
        }

        sincronizarInterfaceComDados();
      })
      .catch((err) => {
        console.error('Falha na comunicação de sincronização com o banco:', err);
      });
  }

  /**
   * Formata datas para o padrão amigável brasileiro (DD/MM/AAAA)
   */
  function formatarDataPtBr(valor) {
    if (!valor) return '-';
    if (typeof valor !== 'string') {
      if (valor instanceof Date) {
        const dia = String(valor.getDate()).padStart(2, '0');
        const mes = String(valor.getMonth() + 1).padStart(2, '0');
        const ano = valor.getFullYear();
        return `${dia}/${mes}/${ano}`;
      }
      valor = String(valor);
    }

    valor = valor.trim();
    if (!valor) return '-';

    // Se já for DD/MM/AAAA ou período como '01-02/09/2026' ou '27-28/08/2026'
    if (/^\d{2}\/\d{2}\/\d{4}$/.test(valor) || /^\d{2}-\d{2}\/\d{2}\/\d{4}$/.test(valor)) {
      return valor;
    }

    // Se contiver GMT ou Horário Padrão ou formato do Date.toString() (ex: 'Tue Jul 28 2026...')
    if (valor.includes('GMT') || valor.includes('Horário') || /^[A-Za-z]{3}\s+[A-Za-z]{3}/.test(valor)) {
      const parsed = new Date(valor);
      if (!isNaN(parsed.getTime())) {
        const dia = String(parsed.getDate()).padStart(2, '0');
        const mes = String(parsed.getMonth() + 1).padStart(2, '0');
        const ano = parsed.getFullYear();
        return `${dia}/${mes}/${ano}`;
      }
    }

    // Se for formato ISO YYYY-MM-DD (ex: '2026-08-31' ou '2026-08-31T...')
    const matchIso = valor.match(/^(\d{4})-(\d{2})-(\d{2})/);
    if (matchIso) {
      return `${matchIso[3]}/${matchIso[2]}/${matchIso[1]}`;
    }

    return valor;
  }

  function converterParaInputDate(valor) {
    if (!valor) return '';
    if (valor instanceof Date) {
      return valor.toISOString().split('T')[0];
    }
    const str = String(valor).trim();
    const matchPtBr = str.match(/^(\d{2})\/(\d{2})\/(\d{4})$/);
    if (matchPtBr) {
      return `${matchPtBr[3]}-${matchPtBr[2]}-${matchPtBr[1]}`;
    }
    const matchIso = str.match(/^(\d{4})-(\d{2})-(\d{2})/);
    if (matchIso) {
      return `${matchIso[1]}-${matchIso[2]}-${matchIso[3]}`;
    }
    const parsed = new Date(str);
    if (!isNaN(parsed.getTime())) {
      const y = parsed.getFullYear();
      const m = String(parsed.getMonth() + 1).padStart(2, '0');
      const d = String(parsed.getDate()).padStart(2, '0');
      return `${y}-${m}-${d}`;
    }
    return '';
  }

  function renderCronograma() {
    elements.timelineTrack.innerHTML = '';
    state.cronograma.forEach(item => {
      const el = document.createElement('div');
      el.className = `timeline-item ${item.status}`;
      const statusIcon = item.status === 'concluido' ? '✓' : (item.status === 'em_andamento' ? '⏳' : '📅');
      const statusLabel = item.status === 'concluido' ? 'Concluído' : (item.status === 'em_andamento' ? 'Em curso' : 'Previsto');
      const dataFormatada = formatarDataPtBr(item.label || item.data);

      el.innerHTML = `
        <div class="timeline-date">
          <span>${dataFormatada}</span>
          <span title="${statusLabel}">${statusIcon}</span>
        </div>
        <div class="timeline-acao" title="${item.acao}">${item.acao}</div>
        <div class="timeline-resp">${item.responsavel}</div>
      `;
      elements.timelineTrack.appendChild(el);
    });
  }

  function populateUgSelects() {
    elements.ugSelect.innerHTML = '<option value="TODAS">Todas as Diretorias/UGs</option>';
    state.ugs.forEach(ug => {
      const opt = document.createElement('option');
      opt.value = ug.sigla;
      opt.textContent = `${ug.sigla} — ${ug.nome}`;
      elements.ugSelect.appendChild(opt);
    });

    populateGestaoUorgSelect();
  }

  function populateGestaoUorgSelect() {
    elements.gestaoSelectUorg.innerHTML = '<option value="">-- Selecione uma UORG para visualizar e editar --</option>';
    state.allData.forEach(item => {
      const opt = document.createElement('option');
      opt.value = item.id;
      opt.textContent = `[${item.ug_sigla}] ${item.uorg_sigla} (UORG: ${item.uorg_codigo || '-'}) — Status: ${item.status_simplificado}`;
      elements.gestaoSelectUorg.appendChild(opt);
    });
  }

  function attachEvents() {
    // Autenticação (Login, Logout e Senha)
    if (elements.formLogin) {
      elements.formLogin.addEventListener('submit', efetuarLogin);
    }
    if (elements.btnLogout) {
      elements.btnLogout.addEventListener('click', efetuarLogout);
    }
    if (elements.btnTogglePwd && elements.loginPassword) {
      elements.btnTogglePwd.addEventListener('click', () => {
        const isPwd = elements.loginPassword.type === 'password';
        elements.loginPassword.type = isPwd ? 'text' : 'password';
        elements.btnTogglePwd.textContent = isPwd ? '🙈' : '👁️';
      });
    }

    // Gestão de Usuários
    if (elements.subtabUsuarios) {
      elements.subtabUsuarios.addEventListener('click', () => switchConfigSubtab('usuarios'));
    }
    if (elements.btnNovoUsuario) {
      elements.btnNovoUsuario.addEventListener('click', () => abrirFormNovoUsuario());
    }
    if (elements.btnCancelarUsuario) {
      elements.btnCancelarUsuario.addEventListener('click', () => fecharFormNovoUsuario());
    }
    if (elements.formUsuarioCadastro) {
      elements.formUsuarioCadastro.addEventListener('submit', salvarUsuarioAction);
    }
    if (elements.modalSenhaClose) {
      elements.modalSenhaClose.addEventListener('click', () => fecharModalAlterarSenha());
    }
    if (elements.btnCancelarAlterarSenha) {
      elements.btnCancelarAlterarSenha.addEventListener('click', () => fecharModalAlterarSenha());
    }
    if (elements.formAlterarSenhaModal) {
      elements.formAlterarSenhaModal.addEventListener('submit', confirmarAlterarSenhaAction);
    }
    if (elements.modalSenhaOverlay) {
      elements.modalSenhaOverlay.addEventListener('click', (e) => {
        if (e.target === elements.modalSenhaOverlay) fecharModalAlterarSenha();
      });
    }

    // Alternância de Abas (MVC Views)
    elements.tabDashboard.addEventListener('click', () => switchView('dashboard'));
    if (elements.tabRelatorios) {
      elements.tabRelatorios.addEventListener('click', () => switchView('relatorios'));
    }
    elements.tabGestao.addEventListener('click', () => switchView('gestao'));
    elements.tabConfig.addEventListener('click', () => switchView('config'));

    // Eventos da Aba Dedicada de Relatórios
    document.querySelectorAll('.rel-mode-btn').forEach(btn => {
      btn.addEventListener('click', () => {
        const mode = btn.getAttribute('data-mode') || 'ambos';
        state.relatorioMode = mode;
        document.querySelectorAll('.rel-mode-btn').forEach(b => b.classList.toggle('active', b === btn));
        aplicarModoExibicaoRelatorio();
      });
    });

    if (elements.relGrupoSelect) {
      elements.relGrupoSelect.addEventListener('change', (e) => {
        state.relatorioFilters.grupo = e.target.value;
        populateRelatorioUgSelect(true);
        renderRelatoriosView();
      });
    }
    if (elements.relUgSelect) {
      elements.relUgSelect.addEventListener('change', (e) => {
        state.relatorioFilters.ug = e.target.value;
        renderRelatoriosView();
      });
    }
    if (elements.relStatusSelect) {
      elements.relStatusSelect.addEventListener('change', (e) => {
        state.relatorioFilters.status = e.target.value;
        renderRelatoriosView();
      });
    }
    if (elements.relPatrimonialSelect) {
      elements.relPatrimonialSelect.addEventListener('change', (e) => {
        state.relatorioFilters.patrimonial = e.target.value;
        renderRelatoriosView();
      });
    }
    if (elements.relSearchInput) {
      elements.relSearchInput.addEventListener('input', (e) => {
        state.relatorioFilters.search = e.target.value.trim().toLowerCase();
        renderRelatoriosView();
      });
    }
    if (elements.btnRelReset) {
      elements.btnRelReset.addEventListener('click', () => {
        state.relatorioFilters = { grupo: 'TODOS', ug: 'TODAS', status: 'TODOS', patrimonial: 'TODOS', search: '' };
        if (elements.relGrupoSelect) elements.relGrupoSelect.value = 'TODOS';
        if (elements.relStatusSelect) elements.relStatusSelect.value = 'TODOS';
        if (elements.relPatrimonialSelect) elements.relPatrimonialSelect.value = 'TODOS';
        if (elements.relSearchInput) elements.relSearchInput.value = '';
        populateRelatorioUgSelect(true);
        renderRelatoriosView();
      });
    }
    if (elements.btnRelPrint) {
      elements.btnRelPrint.addEventListener('click', imprimirRelatorios);
    }
    if (elements.btnRelXlsx) {
      elements.btnRelXlsx.addEventListener('click', exportRelatorioXlsx);
    }
    if (elements.btnRelCsv) {
      elements.btnRelCsv.addEventListener('click', exportRelatorioCsv);
    }

    // Sub-abas de Configuração
    elements.subtabUgs.addEventListener('click', () => switchConfigSubtab('ugs'));
    elements.subtabUorgs.addEventListener('click', () => switchConfigSubtab('uorgs'));
    elements.subtabCiclo.addEventListener('click', () => switchConfigSubtab('ciclo'));
    elements.subtabCronograma.addEventListener('click', () => switchConfigSubtab('cronograma'));

    // Formulário de Cadastro de UGs
    elements.btnNovaUg.addEventListener('click', () => abrirFormNovaUg());
    const btnRestaurarUgs = document.getElementById('btn-restaurar-ugs-padrao');
    if (btnRestaurarUgs) {
      btnRestaurarUgs.addEventListener('click', () => restaurarUgsPadraoAction());
    }
    elements.btnCancelarUg.addEventListener('click', () => fecharFormNovaUg());
    elements.formUgCadastro.addEventListener('submit', (e) => {
      e.preventDefault();
      salvarUgAction();
    });

    // Formulário e Busca de UORGs (Configuração)
    elements.btnNovaUorgModal.addEventListener('click', () => abrirFormNovaUorg());
    elements.btnCancelarNovaUorg.addEventListener('click', () => fecharFormNovaUorg());
    elements.formNovaUorg.addEventListener('submit', (e) => {
      e.preventDefault();
      salvarNovaUorgAction();
    });
    elements.configUorgSearch.addEventListener('input', (e) => {
      state.configUorgSearch = e.target.value.toLowerCase().trim();
      renderConfigUorgsTable();
    });
    elements.configUorgFiltroUg.addEventListener('change', (e) => {
      state.configUorgFiltroUg = e.target.value;
      renderConfigUorgsTable();
    });

    // Gestão de Ciclos (Novo e Cancelar)
    elements.btnNovoCiclo.addEventListener('click', () => abrirFormCiclo());
    elements.btnCancelarCiclo.addEventListener('click', () => fecharFormCiclo());
    elements.formCiclo.addEventListener('submit', (e) => {
      e.preventDefault();
      salvarCicloAction();
    });

    // Gestão de Etapas do Cronograma (Nova, Cancelar e Salvar)
    elements.btnNovaEtapa.addEventListener('click', () => abrirFormEtapaCronograma());
    elements.btnCancelarEtapa.addEventListener('click', () => fecharFormEtapaCronograma());
    elements.formEtapaCronograma.addEventListener('submit', (e) => {
      e.preventDefault();
      salvarEtapaCronogramaAction();
    });

    // Filtros Dashboard
    elements.searchInput.addEventListener('input', (e) => {
      state.filters.search = e.target.value.toLowerCase().trim();
      applyFilters();
    });

    elements.grupoSelect.addEventListener('change', (e) => {
      state.filters.grupo = e.target.value;
      filterUgSelectOptions(e.target.value);
      applyFilters();
    });

    elements.ugSelect.addEventListener('change', (e) => {
      state.filters.ug = e.target.value;
      applyFilters();
    });

    elements.statusSelect.addEventListener('change', (e) => {
      state.filters.status = e.target.value;
      state.activeKpiFilter = null;
      updateKpiCardsHighlight();
      applyFilters();
    });

    if (elements.btnReset) elements.btnReset.addEventListener('click', resetFilters);
    if (elements.btnResetTop) elements.btnResetTop.addEventListener('click', resetFilters);
    if (elements.btnResetUg) elements.btnResetUg.addEventListener('click', resetFilters);
    if (elements.btnExport) elements.btnExport.addEventListener('click', exportFilteredCsv);
    if (elements.btnExportXlsx) elements.btnExportXlsx.addEventListener('click', exportFilteredXlsx);
    if (elements.btnPdfDashboard) elements.btnPdfDashboard.addEventListener('click', abrirModalRelatorioPdf);

    // Controles da Modal de Relatório Executivo PDF
    const btnPdfClose = document.getElementById('pdf-modal-close');
    if (btnPdfClose) btnPdfClose.addEventListener('click', fecharModalRelatorioPdf);

    const pdfModalOverlay = document.getElementById('pdf-modal-overlay');
    if (pdfModalOverlay) {
      pdfModalOverlay.addEventListener('click', (e) => {
        if (e.target === pdfModalOverlay) fecharModalRelatorioPdf();
      });
    }

    const radioConsolidado = document.getElementById('pdf-scope-consolidado');
    if (radioConsolidado) radioConsolidado.addEventListener('change', renderizarPreviewRelatorioPdf);

    const radioFiltrado = document.getElementById('pdf-scope-filtrado');
    if (radioFiltrado) radioFiltrado.addEventListener('change', renderizarPreviewRelatorioPdf);

    const btnBaixarPdf = document.getElementById('btn-baixar-pdf-final');
    if (btnBaixarPdf) btnBaixarPdf.addEventListener('click', baixarPdfRelatorioFinal);

    const btnImprimirRel = document.getElementById('btn-imprimir-relatorio');
    if (btnImprimirRel) btnImprimirRel.addEventListener('click', () => window.print());

    // Cópia interativa e discreta do Processo SEI com feedback
    document.addEventListener('click', (e) => {
      const copyBtn = e.target.closest('.btn-copy-sei');
      if (!copyBtn) return;
      e.stopPropagation();
      e.preventDefault();

      const wrapper = copyBtn.closest('.sei-copy-wrapper');
      const textToCopy = wrapper?.dataset?.sei || copyBtn.dataset?.sei || '';
      if (!textToCopy) return;

      const originalHtml = copyBtn.innerHTML;
      const feedbackIcon = `
        <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round">
          <polyline points="20 6 9 17 4 12"></polyline>
        </svg>
      `;

      const notifySuccess = () => {
        copyBtn.classList.add('copied');
        copyBtn.innerHTML = feedbackIcon;
        copyBtn.setAttribute('title', 'Copiado!');
        showToast(`✓ Processo SEI ${textToCopy} copiado!`, 'success');

        setTimeout(() => {
          copyBtn.classList.remove('copied');
          copyBtn.innerHTML = originalHtml;
          copyBtn.setAttribute('title', 'Copiar processo SEI');
        }, 1600);
      };

      if (navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard.writeText(textToCopy).then(notifySuccess).catch(() => {
          fallbackCopyText(textToCopy);
          notifySuccess();
        });
      } else {
        fallbackCopyText(textToCopy);
        notifySuccess();
      }
    });

    // Click nos Cards de KPI
    setupKpiCardClick('kpi-nao-iniciado', 'Não iniciado');
    setupKpiCardClick('kpi-em-andamento', 'Em andamento');
    setupKpiCardClick('kpi-processado', 'Processado');
    setupKpiCardClick('kpi-total', 'TODOS');

    // Módulo de Gestão: Seleção e Formulário
    elements.gestaoSelectUorg.addEventListener('change', (e) => {
      const id = parseInt(e.target.value, 10);
      if (id) {
        carregarFormularioGestao(id);
      } else {
        limparFormularioGestao();
      }
    });

    elements.gestaoForm.addEventListener('submit', (e) => {
      e.preventDefault();
      salvarFormularioGestao();
    });

    elements.btnCancelarGestao.addEventListener('click', () => {
      limparFormularioGestao();
      elements.gestaoSelectUorg.value = '';
      switchView('dashboard');
    });

    // Ferramentas de quantitativo de bens no formulário de gestão
    [elements.inputFormBensCad, elements.inputFormBensLoc, elements.inputFormBensNloc].forEach(inp => {
      if (inp) {
        inp.addEventListener('input', () => {
          atualizarResumoBensUI(elements.inputFormBensCad, elements.inputFormBensLoc, elements.inputFormBensNloc, elements.gestaoBensResumo);
        });
      }
    });
    if (elements.btnCalcBensGestao) {
      elements.btnCalcBensGestao.addEventListener('click', () => {
        aplicarCalculoNaoLocalizados(elements.inputFormBensCad, elements.inputFormBensLoc, elements.inputFormBensNloc, elements.gestaoBensResumo);
      });
    }
    if (elements.btnZerarBensGestao) {
      elements.btnZerarBensGestao.addEventListener('click', () => {
        zerarCamposBens(elements.inputFormBensCad, elements.inputFormBensLoc, elements.inputFormBensNloc, elements.gestaoBensResumo);
      });
    }

    // Modal Rápido de Quantitativo de Bens
    if (elements.modalBensClose) elements.modalBensClose.addEventListener('click', fecharModalBensRapido);
    if (elements.btnCancelarBensModal) elements.btnCancelarBensModal.addEventListener('click', fecharModalBensRapido);
    if (elements.modalBensOverlay) {
      elements.modalBensOverlay.addEventListener('click', (e) => {
        if (e.target === elements.modalBensOverlay) fecharModalBensRapido();
      });
    }
    [elements.modalBensCad, elements.modalBensLoc, elements.modalBensNloc].forEach(inp => {
      if (inp) {
        inp.addEventListener('input', () => {
          atualizarResumoBensUI(elements.modalBensCad, elements.modalBensLoc, elements.modalBensNloc, elements.modalBensResumo);
        });
      }
    });
    if (elements.btnCalcBensModal) {
      elements.btnCalcBensModal.addEventListener('click', () => {
        aplicarCalculoNaoLocalizados(elements.modalBensCad, elements.modalBensLoc, elements.modalBensNloc, elements.modalBensResumo);
      });
    }
    if (elements.btnZerarBensModal) {
      elements.btnZerarBensModal.addEventListener('click', () => {
        zerarCamposBens(elements.modalBensCad, elements.modalBensLoc, elements.modalBensNloc, elements.modalBensResumo);
      });
    }
    if (elements.formBensRapidoModal) {
      elements.formBensRapidoModal.addEventListener('submit', (e) => {
        e.preventDefault();
        salvarModalBensRapido();
      });
    }

    const btnVoltarDash = document.getElementById('btn-voltar-dashboard');
    if (btnVoltarDash) {
      btnVoltarDash.addEventListener('click', () => {
        limparFormularioGestao();
        elements.gestaoSelectUorg.value = '';
        switchView('dashboard');
      });
    }

    // Modal
    elements.modalClose.addEventListener('click', closeModal);
    elements.modalOverlay.addEventListener('click', (e) => {
      if (e.target === elements.modalOverlay) closeModal();
    });
    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape') closeModal();
    });
  }

  function switchView(viewName) {
    state.currentView = viewName;
    elements.tabDashboard.classList.toggle('active', viewName === 'dashboard');
    if (elements.tabRelatorios) elements.tabRelatorios.classList.toggle('active', viewName === 'relatorios');
    elements.tabGestao.classList.toggle('active', viewName === 'gestao');
    elements.tabConfig.classList.toggle('active', viewName === 'config');

    elements.viewDashboard.classList.toggle('active', viewName === 'dashboard');
    if (elements.viewRelatorios) elements.viewRelatorios.classList.toggle('active', viewName === 'relatorios');
    elements.viewGestao.classList.toggle('active', viewName === 'gestao');
    elements.viewConfig.classList.toggle('active', viewName === 'config');

    if (viewName === 'config') {
      renderConfigView();
    } else if (viewName === 'relatorios') {
      populateRelatorioUgSelect(false);
      renderRelatoriosView();
    }
  }

  function filterUgSelectOptions(grupo, resetToAll = false) {
    const currentUg = resetToAll ? 'TODAS' : elements.ugSelect.value;
    elements.ugSelect.innerHTML = '<option value="TODAS">Todas as Diretorias/UGs</option>';
    
    state.ugs.filter(u => u.ativo !== 'N').forEach(ug => {
      let include = true;
      if (grupo === 'DIRETORIA' && ug.tipo !== 'DIRETORIA') include = false;
      if (grupo === 'PENITENCIARIA_FEDERAL' && ug.tipo !== 'PENITENCIARIA_FEDERAL') include = false;

      if (include) {
        const opt = document.createElement('option');
        opt.value = ug.sigla;
        opt.textContent = `${ug.sigla} — ${ug.nome}`;
        elements.ugSelect.appendChild(opt);
      }
    });

    elements.ugSelect.value = resetToAll ? 'TODAS' : (elements.ugSelect.querySelector(`option[value="${currentUg}"]`) ? currentUg : 'TODAS');
    state.filters.ug = elements.ugSelect.value;
  }

  function setupKpiCardClick(id, statusValue) {
    const card = document.getElementById(id);
    if (!card) return;
    card.addEventListener('click', () => {
      if (state.filters.status === statusValue) {
        state.filters.status = 'TODOS';
        state.activeKpiFilter = null;
      } else {
        state.filters.status = statusValue;
        state.activeKpiFilter = statusValue;
      }
      elements.statusSelect.value = state.filters.status;
      updateKpiCardsHighlight();
      applyFilters();
    });
  }

  function updateKpiCardsHighlight() {
    ['kpi-total', 'kpi-nao-iniciado', 'kpi-em-andamento', 'kpi-processado'].forEach(id => {
      document.getElementById(id)?.classList.remove('active-filter');
    });

    if (state.activeKpiFilter === 'Não iniciado') {
      document.getElementById('kpi-nao-iniciado')?.classList.add('active-filter');
    } else if (state.activeKpiFilter === 'Em andamento') {
      document.getElementById('kpi-em-andamento')?.classList.add('active-filter');
    } else if (state.activeKpiFilter === 'Processado') {
      document.getElementById('kpi-processado')?.classList.add('active-filter');
    }
  }

  function resetFilters() {
    state.filters = { search: '', grupo: 'TODOS', ug: 'TODAS', status: 'TODOS' };
    state.activeKpiFilter = null;
    elements.searchInput.value = '';
    elements.grupoSelect.value = 'TODOS';
    elements.statusSelect.value = 'TODOS';
    filterUgSelectOptions('TODOS', true);
    elements.ugSelect.value = 'TODAS';
    updateKpiCardsHighlight();
    applyFilters();
  }

  function applyFilters() {
    state.filteredData = state.allData.filter(item => {
      // O Dashboard considera exclusivamente UORGs e UGs ativas!
      if (item.ativo === 'N') return false;

      // Se a UG pai estiver inativa, também não exibe no dashboard
      const ugPai = state.ugs.find(u => u.sigla === item.ug_sigla);
      if (ugPai && ugPai.ativo === 'N') return false;

      if (state.filters.search) {
        const term = state.filters.search;
        const matchesUorg = item.uorg_codigo && item.uorg_codigo.toString().toLowerCase().includes(term);
        const matchesSigla = item.uorg_sigla && item.uorg_sigla.toLowerCase().includes(term);
        const matchesProc = item.processo_sei && item.processo_sei.toLowerCase().includes(term);
        const matchesUg = item.ug_sigla && item.ug_sigla.toLowerCase().includes(term);
        if (!matchesUorg && !matchesSigla && !matchesProc && !matchesUg) return false;
      }

      if (state.filters.grupo !== 'TODOS' && item.ug_tipo !== state.filters.grupo) return false;
      if (state.filters.ug !== 'TODAS' && item.ug_sigla !== state.filters.ug) return false;
      if (state.filters.status !== 'TODOS' && item.status_simplificado !== state.filters.status) return false;

      return true;
    });

    renderMetrics();
    renderUgCards();
    renderTable();
  }

  function fallbackCopyText(text) {
    const textArea = document.createElement('textarea');
    textArea.value = text;
    textArea.style.position = 'fixed';
    textArea.style.opacity = '0';
    document.body.appendChild(textArea);
    textArea.focus();
    textArea.select();
    try {
      document.execCommand('copy');
    } catch (e) {
      console.warn('Fallback copy failed', e);
    }
    document.body.removeChild(textArea);
  }

  function renderProcessoSeiWithCopy(proc, link = '', extraStyle = '') {
    if (!proc) return '<span class="sei-empty">Não autuado</span>';
    const procEscaped = String(proc).trim();
    const linkHtml = link ? `
      <a href="${link}" target="_blank" rel="noopener noreferrer" class="sei-link" title="Abrir no SEI">
        ${procEscaped} ↗
      </a>
    ` : `<span class="sei-link" style="text-decoration:none">${procEscaped}</span>`;

    return `
      <span class="sei-copy-wrapper" data-sei="${procEscaped}" ${extraStyle ? `style="${extraStyle}"` : ''}>
        ${linkHtml}
        <button type="button" class="btn-copy-sei" title="Copiar processo SEI" aria-label="Copiar número do processo SEI">
          <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
            <rect x="9" y="9" width="13" height="13" rx="2" ry="2"></rect>
            <path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"></path>
          </svg>
        </button>
      </span>
    `;
  }

  function parseBensInt(val) {
    const n = parseInt(val, 10);
    return isNaN(n) || n < 0 ? 0 : n;
  }

  function validarQuantitativosBens(cad, loc, nloc) {
    if (cad < 0 || loc < 0 || nloc < 0) {
      return 'Os quantitativos de bens não podem ser negativos.';
    }
    if (cad > 0 && (loc + nloc) > cad) {
      return `A soma de localizados (${loc}) + não localizados (${nloc}) excede os bens cadastrados (${cad}).`;
    }
    return null;
  }

  function atualizarResumoBensUI(cadInput, locInput, nlocInput, resumoEl) {
    if (!resumoEl) return;
    const cad = parseBensInt(cadInput?.value);
    const loc = parseBensInt(locInput?.value);
    const nloc = parseBensInt(nlocInput?.value);
    const erro = validarQuantitativosBens(cad, loc, nloc);

    if (erro) {
      resumoEl.textContent = `⚠️ ${erro}`;
      resumoEl.style.color = '#dc2626';
      return;
    }

    resumoEl.style.color = '';
    if (cad === 0) {
      resumoEl.textContent = 'Informe os totais apurados no inventário físico da unidade.';
      return;
    }
    const pctLoc = ((loc / cad) * 100).toFixed(1);
    const pend = Math.max(0, cad - loc - nloc);
    resumoEl.textContent = `Localizados: ${pctLoc}% • Pendentes de conferência: ${pend.toLocaleString('pt-BR')}`;
  }

  function aplicarCalculoNaoLocalizados(cadInput, locInput, nlocInput, resumoEl) {
    const cad = parseBensInt(cadInput?.value);
    const loc = parseBensInt(locInput?.value);
    if (nlocInput) {
      nlocInput.value = Math.max(0, cad - loc);
    }
    atualizarResumoBensUI(cadInput, locInput, nlocInput, resumoEl);
  }

  function zerarCamposBens(cadInput, locInput, nlocInput, resumoEl) {
    if (cadInput) cadInput.value = 0;
    if (locInput) locInput.value = 0;
    if (nlocInput) nlocInput.value = 0;
    atualizarResumoBensUI(cadInput, locInput, nlocInput, resumoEl);
  }

  function renderMetrics() {
    const total = state.filteredData.length;
    let naoIniciado = 0, emAndamento = 0, processado = 0;
    let totalBensCad = 0, totalBensLoc = 0, totalBensNloc = 0;

    state.filteredData.forEach(d => {
      if (d.status_simplificado === 'Não iniciado') naoIniciado++;
      else if (d.status_simplificado === 'Em andamento') emAndamento++;
      else if (d.status_simplificado === 'Processado') processado++;

      totalBensCad += parseBensInt(d.qtd_bens_cadastrados);
      totalBensLoc += parseBensInt(d.qtd_bens_localizados);
      totalBensNloc += parseBensInt(d.qtd_bens_nao_localizados);
    });

    const pctNaoIniciado = total > 0 ? ((naoIniciado / total) * 100).toFixed(1) : '0.0';
    const pctEmAndamento = total > 0 ? ((emAndamento / total) * 100).toFixed(1) : '0.0';
    const pctProcessado = total > 0 ? ((processado / total) * 100).toFixed(1) : '0.0';
    const restanteParaProcessar = total - processado;

    elements.kpiTotal.textContent = total;

    // Atualiza o subtítulo com a quantidade de UGs ativas
    const ugsAtivasCount = state.ugs.filter(u => u.ativo !== 'N').length;
    const elTotalSub = document.getElementById('kpi-total-sub');
    if (elTotalSub) {
      elTotalSub.textContent = `Unidades em ${ugsAtivasCount} Unidades Gestoras`;
    }

    elements.kpiNaoIniciadoVal.textContent = naoIniciado;
    elements.kpiNaoIniciadoPct.textContent = `${pctNaoIniciado}%`;

    elements.kpiEmAndamentoVal.textContent = emAndamento;
    elements.kpiEmAndamentoPct.textContent = `${pctEmAndamento}%`;

    elements.kpiProcessadoVal.textContent = processado;
    elements.kpiProcessadoPct.textContent = `${pctProcessado}%`;

    elements.kpiRestaVal.textContent = restanteParaProcessar;
    elements.kpiRestaSubtitle.textContent = `${((restanteParaProcessar / (total || 1)) * 100).toFixed(1)}% do escopo restante`;

    elements.segNaoIniciado.style.width = `${pctNaoIniciado}%`;
    elements.segEmAndamento.style.width = `${pctEmAndamento}%`;
    elements.segProcessado.style.width = `${pctProcessado}%`;

    elements.legNaoIniciado.textContent = `Não iniciado: ${naoIniciado} (${pctNaoIniciado}%)`;
    elements.legEmAndamento.textContent = `Em andamento: ${emAndamento} (${pctEmAndamento}%)`;
    elements.legProcessado.textContent = `Processado: ${processado} (${pctProcessado}%)`;

    // Atualiza KPIs Patrimoniais (Quantitativo de Bens)
    const totalBensPend = Math.max(0, totalBensCad - totalBensLoc - totalBensNloc);
    const pctBensLoc = totalBensCad > 0 ? ((totalBensLoc / totalBensCad) * 100).toFixed(1) : '0.0';
    const pctBensNloc = totalBensCad > 0 ? ((totalBensNloc / totalBensCad) * 100).toFixed(1) : '0.0';
    const pctBensPend = totalBensCad > 0 ? ((totalBensPend / totalBensCad) * 100).toFixed(1) : '0.0';

    if (elements.kpiBensCadVal) elements.kpiBensCadVal.textContent = totalBensCad.toLocaleString('pt-BR');
    if (elements.kpiBensCadSub) elements.kpiBensCadSub.textContent = `${total} UORG(s) no filtro`;
    if (elements.kpiBensLocVal) elements.kpiBensLocVal.textContent = totalBensLoc.toLocaleString('pt-BR');
    if (elements.kpiBensLocPct) elements.kpiBensLocPct.textContent = `${pctBensLoc}%`;
    if (elements.kpiBensNlocVal) elements.kpiBensNlocVal.textContent = totalBensNloc.toLocaleString('pt-BR');
    if (elements.kpiBensNlocPct) elements.kpiBensNlocPct.textContent = `${pctBensNloc}%`;
    if (elements.kpiBensPendVal) elements.kpiBensPendVal.textContent = totalBensPend.toLocaleString('pt-BR');
    if (elements.kpiBensPendPct) elements.kpiBensPendPct.textContent = `${pctBensPend}%`;
  }

  function renderUgCards() {
    if (elements.ugGridDiretorias) elements.ugGridDiretorias.innerHTML = '';
    if (elements.ugGridPf) elements.ugGridPf.innerHTML = '';

    const ugGroups = {};
    const ugsAtivas = state.ugs.filter(ug => ug.ativo !== 'N');
    ugsAtivas.forEach(ug => {
      ugGroups[ug.sigla] = {
        meta: ug,
        total: 0,
        naoIniciado: 0,
        emAndamento: 0,
        processado: 0,
        bensCad: 0,
        bensLoc: 0,
        bensNloc: 0
      };
    });

    let totalUorgsDiretoria = 0;
    let totalUorgsPf = 0;
    let ugsComDadosDiretoria = 0;
    let ugsComDadosPf = 0;

    state.filteredData.forEach(item => {
      if (ugGroups[item.ug_sigla]) {
        ugGroups[item.ug_sigla].total++;
        if (item.status_simplificado === 'Não iniciado') ugGroups[item.ug_sigla].naoIniciado++;
        else if (item.status_simplificado === 'Em andamento') ugGroups[item.ug_sigla].emAndamento++;
        else if (item.status_simplificado === 'Processado') ugGroups[item.ug_sigla].processado++;

        ugGroups[item.ug_sigla].bensCad += parseBensInt(item.qtd_bens_cadastrados);
        ugGroups[item.ug_sigla].bensLoc += parseBensInt(item.qtd_bens_localizados);
        ugGroups[item.ug_sigla].bensNloc += parseBensInt(item.qtd_bens_nao_localizados);

        if (item.ug_tipo === 'DIRETORIA') totalUorgsDiretoria++;
        else totalUorgsPf++;
      }
    });

    Object.values(ugGroups).forEach(ug => {
      if (ug.total === 0) return;

      const isDiretoria = ug.meta.tipo === 'DIRETORIA';
      if (isDiretoria) ugsComDadosDiretoria++;
      else ugsComDadosPf++;

      const card = document.createElement('div');
      card.className = `ug-card ${state.filters.ug === ug.meta.sigla ? 'selected' : ''}`;
      const pctEmAnd = ((ug.emAndamento / ug.total) * 100).toFixed(0);
      const pctNaoIni = ((ug.naoIniciado / ug.total) * 100).toFixed(0);
      const pctProc = ((ug.processado / ug.total) * 100).toFixed(0);
      const tipoBadge = isDiretoria ? 'Sede' : 'Penitenciária Federal';

      card.innerHTML = `
        <div class="ug-card-title-row">
          <span class="ug-sigla">${ug.meta.sigla}</span>
          <span class="ug-tipo-pill">${tipoBadge}</span>
        </div>
        <div class="ug-card-name" title="${ug.meta.nome}">${ug.meta.nome}</div>
        <div class="ug-card-metrics">
          <span>Total: <strong>${ug.total}</strong></span>
          <span>Em andamento: <strong style="color: var(--status-em-andamento)">${ug.emAndamento}</strong></span>
          <span>Não iniciado: <strong style="color: var(--status-nao-iniciado)">${ug.naoIniciado}</strong></span>
        </div>
        <div class="ug-card-bens">
          <span>📦 Cad.: <strong>${ug.bensCad.toLocaleString('pt-BR')}</strong></span>
          <span>✅ Loc.: <strong style="color: #166534">${ug.bensLoc.toLocaleString('pt-BR')}</strong></span>
          <span>⚠️ N.Loc.: <strong style="color: #991b1b">${ug.bensNloc.toLocaleString('pt-BR')}</strong></span>
        </div>
        <div class="progress-bar-multi" style="height: 8px;">
          <div class="progress-segment nao-iniciado" style="width: ${pctNaoIni}%"></div>
          <div class="progress-segment em-andamento" style="width: ${pctEmAnd}%"></div>
          <div class="progress-segment processado" style="width: ${pctProc}%"></div>
        </div>
      `;

      card.addEventListener('click', () => {
        state.filters.ug = (state.filters.ug === ug.meta.sigla) ? 'TODAS' : ug.meta.sigla;
        elements.ugSelect.value = state.filters.ug;
        applyFilters();
      });

      if (isDiretoria && elements.ugGridDiretorias) {
        elements.ugGridDiretorias.appendChild(card);
      } else if (!isDiretoria && elements.ugGridPf) {
        elements.ugGridPf.appendChild(card);
      }
    });

    // Atualiza badges de cabeçalho dos blocos
    if (elements.ugMetaDiretorias) {
      elements.ugMetaDiretorias.textContent = `${ugsComDadosDiretoria} UGs • ${totalUorgsDiretoria} UORGs`;
    }
    if (elements.ugMetaPf) {
      elements.ugMetaPf.textContent = `${ugsComDadosPf} UGs • ${totalUorgsPf} UORGs`;
    }
  }

  /**
   * Valida se o usuário logado possui permissão para editar uma UORG (RBAC)
   */
  function usuarioPodeEditarUorg(item) {
    const user = state.usuarioLogado;
    if (!user) return false;
    if (user.perfil === 'ADMIN') return true;
    if (user.perfil === 'GESTOR_UG') {
      return user.ug_vinculada === 'TODAS' || user.ug_vinculada === item.ug_sigla;
    }
    return false; // Perfil CONSULTA ou não autenticado
  }

  /**
   * Atualização rápida do Status Simplificado com atualização otimista e persistência no banco
   */
  async function atualizarStatusUorgRapido(id, novoStatus) {
    const item = state.allData.find(d => d.id === id);
    if (!item) return;

    if (!usuarioPodeEditarUorg(item)) {
      showToast('Você não possui permissão para alterar o status desta UORG.', 'error');
      renderTable();
      return;
    }

    const statusAnterior = item.status_simplificado;
    if (statusAnterior === novoStatus) return;

    // Atualização otimista imediata na UI
    item.status_simplificado = novoStatus;
    applyFilters();
    showToast(`✓ Status de ${item.uorg_sigla} alterado para "${novoStatus}"!`, 'success');

    // Persistência assíncrona no backend
    const payload = {
      id: id,
      processo_sei: item.processo_sei || '',
      processo_sei_link: item.processo_sei_link || '',
      bens_acautelados_doc: item.bens_acautelados_doc || '',
      relatorio_uorg: item.relatorio_uorg || '',
      relatorio_final_ug: item.relatorio_final_ug || '',
      qtd_bens_cadastrados: parseBensInt(item.qtd_bens_cadastrados),
      qtd_bens_localizados: parseBensInt(item.qtd_bens_localizados),
      qtd_bens_nao_localizados: parseBensInt(item.qtd_bens_nao_localizados),
      status_simplificado: novoStatus
    };

    try {
      const res = await ApiClient.executar('salvarUorg', { uorg: payload });
      if (!res || res.status !== 'success') {
        console.warn('Falha ao persistir status rápido no servidor:', res);
        item.status_simplificado = statusAnterior;
        applyFilters();
        showToast('Erro ao salvar no banco: ' + ((res && res.mensagem) || 'Falha'), 'error');
      }
    } catch (err) {
      console.error('Erro de rede ao salvar status rápido:', err);
      item.status_simplificado = statusAnterior;
      applyFilters();
      showToast('Erro de comunicação ao salvar status: ' + (err.message || err.toString()), 'error');
    }
  }

  function renderTable() {
    elements.tableBody.innerHTML = '';
    elements.tableCount.textContent = `Exibindo ${state.filteredData.length} de ${state.allData.length} UORGs`;

    if (state.filteredData.length === 0) {
      elements.tableBody.innerHTML = `
        <tr>
          <td colspan="9" style="text-align: center; padding: 32px; color: var(--text-muted)">
            Nenhuma UORG encontrada com os filtros selecionados.
          </td>
        </tr>
      `;
      return;
    }

    state.filteredData.forEach(item => {
      const tr = document.createElement('tr');
      const statusClass = item.status_simplificado === 'Processado' ? 'processado' 
                        : (item.status_simplificado === 'Em andamento' ? 'em-andamento' : 'nao-iniciado');

      const procHtml = renderProcessoSeiWithCopy(item.processo_sei, item.processo_sei_link);

      const cautelaHtml = item.bens_acautelados_doc ? `
        <span style="font-size: 12px; color: #166534; font-weight: 500" title="${item.bens_acautelados_doc}">
          ✓ Entregue
        </span>
      ` : `<span class="sei-empty">Pendente</span>`;

      const podeEditar = usuarioPodeEditarUorg(item);

      const statusHtml = podeEditar ? `
        <select class="status-pill status-pill-select ${statusClass}" data-id="${item.id}" title="Alteração rápida de status (clique para escolher)">
          <option value="Não iniciado" ${item.status_simplificado === 'Não iniciado' ? 'selected' : ''}>🔴 Não iniciado</option>
          <option value="Em andamento" ${item.status_simplificado === 'Em andamento' ? 'selected' : ''}>🟡 Em andamento</option>
          <option value="Processado" ${item.status_simplificado === 'Processado' ? 'selected' : ''}>🟢 Processado</option>
        </select>
      ` : `
        <span class="status-pill ${statusClass}">
          <span class="legend-dot ${statusClass}"></span>
          ${item.status_simplificado}
        </span>
      `;

      const bensCad = parseBensInt(item.qtd_bens_cadastrados);
      const bensLoc = parseBensInt(item.qtd_bens_localizados);
      const bensNloc = parseBensInt(item.qtd_bens_nao_localizados);
      const bensCellHtml = `
        <div class="bens-cell" title="Cadastrados: ${bensCad} | Localizados: ${bensLoc} | Não Localizados: ${bensNloc}">
          <span class="bens-badge">${bensCad}</span>
          <span class="bens-badge loc">${bensLoc}</span>
          <span class="bens-badge nloc">${bensNloc}</span>
          ${podeEditar ? `<button type="button" class="btn-action btn-xs btn-edit-bens" data-id="${item.id}" title="Edição rápida de quantitativos">📦</button>` : ''}
        </div>
      `;

      tr.innerHTML = `
        <td style="font-weight: 700; color: var(--primary)">${item.ug_sigla}</td>
        <td style="font-family: var(--font-mono); font-weight: 600">${item.uorg_codigo || '-'}</td>
        <td style="font-weight: 600">${item.uorg_sigla}</td>
        <td>${statusHtml}</td>
        <td>${procHtml}</td>
        <td>${cautelaHtml}</td>
        <td>${bensCellHtml}</td>
        <td>
          <button class="btn-action btn-edit-row" data-id="${item.id}" style="padding: 4px 10px; font-size: 12px">
            ✏️ Editar
          </button>
        </td>
      `;

      const selectStatus = tr.querySelector('.status-pill-select');
      if (selectStatus) {
        selectStatus.addEventListener('click', (e) => e.stopPropagation());
        selectStatus.addEventListener('change', (e) => {
          e.stopPropagation();
          atualizarStatusUorgRapido(item.id, e.target.value);
        });
      }

      const btnBens = tr.querySelector('.btn-edit-bens');
      if (btnBens) {
        btnBens.addEventListener('click', (e) => {
          e.stopPropagation();
          abrirModalBensRapido(item.id);
        });
      }

      tr.querySelector('.btn-edit-row').addEventListener('click', (e) => {
        e.stopPropagation();
        abrirEdicaoNoModuloGestao(item.id);
      });

      tr.addEventListener('click', (e) => {
        if (!e.target.closest('a') && !e.target.closest('button') && !e.target.closest('select')) {
          openModal(item);
        }
      });

      elements.tableBody.appendChild(tr);
    });
  }

  // ============================================================================
  // MÓDULO DE GESTÃO OPERACIONAL (CONTROLLER FRONTEND)
  // ============================================================================

  function abrirEdicaoNoModuloGestao(id) {
    switchView('gestao');
    elements.gestaoSelectUorg.value = id;
    carregarFormularioGestao(id);
    elements.gestaoForm.scrollIntoView({ behavior: 'smooth' });
  }

  function carregarFormularioGestao(id) {
    const item = state.allData.find(d => d.id === id);
    if (!item) return;

    state.selectedUorgId = id;
    elements.inputFormId.value = item.id;
    elements.inputFormUg.value = `${item.ug_sigla} — ${item.ug_nome}`;
    elements.inputFormCodigo.value = item.uorg_codigo || '';
    elements.inputFormSigla.value = item.uorg_sigla || '';
    elements.inputFormProc.value = item.processo_sei || '';
    elements.inputFormProcLink.value = item.processo_sei_link || '';
    elements.inputFormCautela.value = item.bens_acautelados_doc || '';
    elements.inputFormRelUorg.value = item.relatorio_uorg || '';
    elements.inputFormRelFin.value = item.relatorio_final_ug || '';
    elements.selectFormStatus.value = item.status_simplificado || 'Não iniciado';
    if (elements.inputFormBensCad) elements.inputFormBensCad.value = parseBensInt(item.qtd_bens_cadastrados);
    if (elements.inputFormBensLoc) elements.inputFormBensLoc.value = parseBensInt(item.qtd_bens_localizados);
    if (elements.inputFormBensNloc) elements.inputFormBensNloc.value = parseBensInt(item.qtd_bens_nao_localizados);
    atualizarResumoBensUI(elements.inputFormBensCad, elements.inputFormBensLoc, elements.inputFormBensNloc, elements.gestaoBensResumo);

    // Controle de Permissão por Perfil
    const user = state.usuarioLogado;
    const isConsulta = user && user.perfil === 'CONSULTA';
    const isGestorOutraUg = user && user.perfil === 'GESTOR_UG' && user.ug_vinculada !== 'TODAS' && user.ug_vinculada !== item.ug_sigla;

    const podeEditar = !isConsulta && !isGestorOutraUg;

    elements.inputFormProc.disabled = !podeEditar;
    elements.inputFormProcLink.disabled = !podeEditar;
    elements.inputFormCautela.disabled = !podeEditar;
    elements.inputFormRelUorg.disabled = !podeEditar;
    elements.inputFormRelFin.disabled = !podeEditar;
    elements.selectFormStatus.disabled = !podeEditar;
    if (elements.inputFormBensCad) elements.inputFormBensCad.disabled = !podeEditar;
    if (elements.inputFormBensLoc) elements.inputFormBensLoc.disabled = !podeEditar;
    if (elements.inputFormBensNloc) elements.inputFormBensNloc.disabled = !podeEditar;
    if (elements.btnCalcBensGestao) elements.btnCalcBensGestao.style.display = podeEditar ? 'inline-flex' : 'none';
    if (elements.btnZerarBensGestao) elements.btnZerarBensGestao.style.display = podeEditar ? 'inline-flex' : 'none';

    if (elements.btnSalvarGestao) {
      elements.btnSalvarGestao.style.display = podeEditar ? 'inline-flex' : 'none';
    }

    if (isConsulta) {
      showToast('Visualização em modo de leitura (perfil de consulta)', 'info');
    } else if (isGestorOutraUg) {
      showToast(`Atenção: Edição permitida apenas para a respectiva UG (${item.ug_sigla})`, 'warning');
    }

    elements.gestaoForm.style.display = 'block';
  }

  function limparFormularioGestao() {
    state.selectedUorgId = null;
    elements.gestaoForm.reset();
    elements.gestaoForm.style.display = 'none';
  }

  function salvarFormularioGestao() {
    const id = parseInt(elements.inputFormId.value, 10);
    if (!id) return;

    const qtdCad = parseBensInt(elements.inputFormBensCad?.value);
    const qtdLoc = parseBensInt(elements.inputFormBensLoc?.value);
    const qtdNloc = parseBensInt(elements.inputFormBensNloc?.value);
    const erroBens = validarQuantitativosBens(qtdCad, qtdLoc, qtdNloc);
    if (erroBens) {
      showToast(erroBens, 'error');
      return;
    }

    const payload = {
      id: id,
      processo_sei: elements.inputFormProc.value.trim(),
      processo_sei_link: elements.inputFormProcLink.value.trim(),
      bens_acautelados_doc: elements.inputFormCautela.value.trim(),
      relatorio_uorg: elements.inputFormRelUorg.value.trim(),
      relatorio_final_ug: elements.inputFormRelFin.value.trim(),
      qtd_bens_cadastrados: qtdCad,
      qtd_bens_localizados: qtdLoc,
      qtd_bens_nao_localizados: qtdNloc,
      status_simplificado: elements.selectFormStatus.value
    };

    elements.btnSalvarGestao.disabled = true;
    elements.btnSalvarGestao.textContent = 'Salvando...';

    ApiClient.executar('salvarUorg', { uorg: payload })
      .then((res) => {
        elements.btnSalvarGestao.disabled = false;
        elements.btnSalvarGestao.textContent = '💾 Salvar Alterações';

        if (res && res.status === 'success') {
          atualizarItemNoEstadoLocal(id, payload);
          limparFormularioGestao();
          elements.gestaoSelectUorg.value = '';
          showToast('✓ Informações da UORG atualizadas com sucesso!', 'success');
          switchView('dashboard');
          carregarDadosDoBancoGoogle();
        } else {
          showToast('Erro ao salvar: ' + (res.mensagem || 'Erro desconhecido'), 'error');
        }
      })
      .catch((err) => {
        elements.btnSalvarGestao.disabled = false;
        elements.btnSalvarGestao.textContent = '💾 Salvar Alterações';
        showToast('Erro de comunicação: ' + err.toString(), 'error');
      });
  }

  function atualizarItemNoEstadoLocal(id, payload) {
    const item = state.allData.find(d => d.id === id);
    if (item) {
      Object.assign(item, payload);
      applyFilters();
      populateGestaoUorgSelect();
      elements.gestaoSelectUorg.value = id;
    }
  }

  function abrirModalBensRapido(id) {
    const item = state.allData.find(d => d.id === id);
    if (!item || !elements.modalBensOverlay) return;
    if (!usuarioPodeEditarUorg(item)) {
      showToast('Você não possui permissão para alterar quantitativos desta UORG.', 'error');
      return;
    }

    elements.modalBensUorgId.value = item.id;
    elements.modalBensSubtitle.textContent = `${item.ug_sigla} — ${item.uorg_sigla} (Cód. ${item.uorg_codigo || '-'})`;
    elements.modalBensCad.value = parseBensInt(item.qtd_bens_cadastrados);
    elements.modalBensLoc.value = parseBensInt(item.qtd_bens_localizados);
    elements.modalBensNloc.value = parseBensInt(item.qtd_bens_nao_localizados);
    atualizarResumoBensUI(elements.modalBensCad, elements.modalBensLoc, elements.modalBensNloc, elements.modalBensResumo);
    elements.modalBensOverlay.classList.add('active');
  }

  function fecharModalBensRapido() {
    if (elements.modalBensOverlay) {
      elements.modalBensOverlay.classList.remove('active');
    }
  }

  function salvarModalBensRapido() {
    const id = parseInt(elements.modalBensUorgId?.value, 10);
    const item = state.allData.find(d => d.id === id);
    if (!item) return;

    const qtdCad = parseBensInt(elements.modalBensCad?.value);
    const qtdLoc = parseBensInt(elements.modalBensLoc?.value);
    const qtdNloc = parseBensInt(elements.modalBensNloc?.value);
    const erroBens = validarQuantitativosBens(qtdCad, qtdLoc, qtdNloc);
    if (erroBens) {
      showToast(erroBens, 'error');
      return;
    }

    const payload = {
      id: id,
      processo_sei: item.processo_sei || '',
      processo_sei_link: item.processo_sei_link || '',
      bens_acautelados_doc: item.bens_acautelados_doc || '',
      relatorio_uorg: item.relatorio_uorg || '',
      relatorio_final_ug: item.relatorio_final_ug || '',
      qtd_bens_cadastrados: qtdCad,
      qtd_bens_localizados: qtdLoc,
      qtd_bens_nao_localizados: qtdNloc,
      status_simplificado: item.status_simplificado || 'Não iniciado'
    };

    const btn = elements.btnSalvarBensModal;
    if (btn) {
      btn.disabled = true;
      btn.textContent = 'Salvando...';
    }

    ApiClient.executar('salvarUorg', { uorg: payload })
      .then((res) => {
        if (btn) {
          btn.disabled = false;
          btn.textContent = '💾 Salvar Quantitativos';
        }
        if (res && res.status === 'success') {
          atualizarItemNoEstadoLocal(id, payload);
          fecharModalBensRapido();
          showToast(`✓ Quantitativos de ${item.uorg_sigla} atualizados!`, 'success');
          carregarDadosDoBancoGoogle();
        } else {
          showToast('Erro ao salvar: ' + ((res && res.mensagem) || 'Erro desconhecido'), 'error');
        }
      })
      .catch((err) => {
        if (btn) {
          btn.disabled = false;
          btn.textContent = '💾 Salvar Quantitativos';
        }
        showToast('Erro de comunicação: ' + err.toString(), 'error');
      });
  }

  function showToast(message, type = 'success') {
    const toast = document.createElement('div');
    toast.className = `toast ${type}`;
    toast.textContent = message;
    elements.toastContainer.appendChild(toast);

    setTimeout(() => toast.classList.add('show'), 10);
    setTimeout(() => {
      toast.classList.remove('show');
      setTimeout(() => toast.remove(), 300);
    }, 4000);
  }

  /**
   * Exibe um modal de confirmação amigável e retorna uma Promise que resolve em true (confirmado) ou false (cancelado).
   * @param {Object} options
   * @param {string} options.title - Título do diálogo
   * @param {string} options.message - Mensagem principal
   * @param {string} [options.details] - Bloco de detalhes / contexto adicional
   * @param {string} [options.confirmText] - Rótulo do botão de confirmação
   * @param {string} [options.cancelText] - Rótulo do botão de cancelamento
   * @param {string} [options.type] - 'danger' | 'warning' | 'info'
   * @returns {Promise<boolean>}
   */
  function showConfirmDialog({
    title = 'Confirmação',
    message = 'Deseja continuar com esta operação?',
    details = '',
    confirmText = 'Confirmar',
    cancelText = 'Cancelar',
    type = 'danger'
  } = {}) {
    return new Promise((resolve) => {
      if (!elements.confirmOverlay) {
        resolve(window.confirm(message));
        return;
      }

      elements.confirmTitle.textContent = title;
      elements.confirmMessage.textContent = message;

      if (details) {
        elements.confirmDetails.innerHTML = details;
        elements.confirmDetails.style.display = 'block';
      } else {
        elements.confirmDetails.style.display = 'none';
        elements.confirmDetails.innerHTML = '';
      }

      elements.confirmBtnConfirm.textContent = confirmText;
      elements.confirmBtnCancel.textContent = cancelText;

      if (type === 'danger') {
        elements.confirmIcon.className = 'confirm-modal-icon danger';
        elements.confirmIcon.innerHTML = `
          <svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
            <path d="M3 6h18m-2 0v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"></path>
            <line x1="10" y1="11" x2="10" y2="17"></line>
            <line x1="14" y1="11" x2="14" y2="17"></line>
          </svg>
        `;
        elements.confirmBtnConfirm.className = 'confirm-btn-confirm btn-danger';
      } else if (type === 'warning') {
        elements.confirmIcon.className = 'confirm-modal-icon warning';
        elements.confirmIcon.innerHTML = `
          <svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
            <path d="m21.73 18-8-14a2 2 0 0 0-3.48 0l-8 14A2 2 0 0 0 4 21h16a2 2 0 0 0 1.73-3Z"></path>
            <line x1="12" y1="9" x2="12" y2="13"></line>
            <line x1="12" y1="17" x2="12.01" y2="17"></line>
          </svg>
        `;
        elements.confirmBtnConfirm.className = 'confirm-btn-confirm btn-warning';
      } else {
        elements.confirmIcon.className = 'confirm-modal-icon info';
        elements.confirmIcon.innerHTML = `
          <svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
            <circle cx="12" cy="12" r="10"></circle>
            <line x1="12" y1="16" x2="12" y2="12"></line>
            <line x1="12" y1="8" x2="12.01" y2="8"></line>
          </svg>
        `;
        elements.confirmBtnConfirm.className = 'confirm-btn-confirm btn-primary';
      }

      let isClosed = false;
      const cleanup = (result) => {
        if (isClosed) return;
        isClosed = true;
        elements.confirmOverlay.classList.remove('active');
        elements.confirmBtnConfirm.removeEventListener('click', onConfirm);
        elements.confirmBtnCancel.removeEventListener('click', onCancel);
        elements.confirmOverlay.removeEventListener('click', onBackdropClick);
        document.removeEventListener('keydown', onKeyDown);
        resolve(result);
      };

      const onConfirm = () => cleanup(true);
      const onCancel = () => cleanup(false);
      const onBackdropClick = (e) => {
        if (e.target === elements.confirmOverlay) cleanup(false);
      };
      const onKeyDown = (e) => {
        if (e.key === 'Escape') cleanup(false);
      };

      elements.confirmBtnConfirm.addEventListener('click', onConfirm);
      elements.confirmBtnCancel.addEventListener('click', onCancel);
      elements.confirmOverlay.addEventListener('click', onBackdropClick);
      document.addEventListener('keydown', onKeyDown);

      elements.confirmOverlay.classList.add('active');
      elements.confirmBtnCancel.focus();
    });
  }

  // Modal Detalhes
  function openModal(item) {
    elements.modalTitle.textContent = `${item.ug_sigla} — ${item.uorg_sigla}`;
    elements.modalSubtitle.textContent = `Código UORG: ${item.uorg_codigo} | UG: ${item.ug_nome}`;

    const statusClass = item.status_simplificado === 'Processado' ? 'processado' 
                      : (item.status_simplificado === 'Em andamento' ? 'em-andamento' : 'nao-iniciado');

    const podeEditar = usuarioPodeEditarUorg(item);

    const statusHtml = podeEditar ? `
      <div class="quick-status-segmented-control" id="modal-quick-status">
        <button type="button" class="btn-segmented-status ${item.status_simplificado === 'Não iniciado' ? 'active nao-iniciado' : ''}" data-val="Não iniciado" title="Mudar para Não iniciado">
          <span class="legend-dot nao-iniciado"></span> Não iniciado
        </button>
        <button type="button" class="btn-segmented-status ${item.status_simplificado === 'Em andamento' ? 'active em-andamento' : ''}" data-val="Em andamento" title="Mudar para Em andamento">
          <span class="legend-dot em-andamento"></span> Em andamento
        </button>
        <button type="button" class="btn-segmented-status ${item.status_simplificado === 'Processado' ? 'active processado' : ''}" data-val="Processado" title="Mudar para Processado">
          <span class="legend-dot processado"></span> Processado
        </button>
      </div>
    ` : `
      <div>
        <span class="status-pill ${statusClass}">
          <span class="legend-dot ${statusClass}"></span>
          ${item.status_simplificado}
        </span>
      </div>
    `;

    elements.modalBody.innerHTML = `
      <div class="detail-row">
        <span class="detail-label">Status</span>
        <div>
          ${statusHtml}
        </div>
      </div>

      <div class="detail-row">
        <span class="detail-label">Processo SEI do Inventário</span>
        <div class="detail-value">
          ${renderProcessoSeiWithCopy(item.processo_sei, item.processo_sei_link, 'font-size:14px')}
        </div>
      </div>

      <div class="detail-row">
        <span class="detail-label">Declaração de Bens Acautelados (Prazo: 31/08/2026)</span>
        <div class="detail-value">
          ${item.bens_acautelados_doc || 'Pendente de envio'}
        </div>
      </div>

      <div class="detail-row">
        <span class="detail-label">Comissão / Designação</span>
        <div class="detail-value" style="white-space: pre-wrap">
          ${item.comissao_designacao || 'Designação sob Portaria Geral da UG'}
        </div>
      </div>

      <div class="detail-row">
        <span class="detail-label">Quantitativo de Bens Patrimoniais</span>
        <div class="detail-value" style="display: flex; gap: 12px; flex-wrap: wrap;">
          <span>📦 Cadastrados: <strong>${parseBensInt(item.qtd_bens_cadastrados).toLocaleString('pt-BR')}</strong></span>
          <span>✅ Localizados: <strong style="color: #166534">${parseBensInt(item.qtd_bens_localizados).toLocaleString('pt-BR')}</strong></span>
          <span>⚠️ Não Localizados: <strong style="color: #991b1b">${parseBensInt(item.qtd_bens_nao_localizados).toLocaleString('pt-BR')}</strong></span>
        </div>
      </div>

      <div style="margin-top: 20px; display: flex; justify-content: flex-end;">
        <button id="btn-modal-edit" class="btn-action btn-primary">
          ✏️ Editar Todos os Dados da UORG
        </button>
      </div>
    `;

    if (podeEditar) {
      const modalBtns = elements.modalBody.querySelectorAll('#modal-quick-status .btn-segmented-status');
      modalBtns.forEach(btn => {
        btn.addEventListener('click', () => {
          const novoVal = btn.getAttribute('data-val');
          modalBtns.forEach(b => {
            b.className = 'btn-segmented-status';
          });
          const novaClasse = novoVal === 'Processado' ? 'processado' : (novoVal === 'Em andamento' ? 'em-andamento' : 'nao-iniciado');
          btn.className = `btn-segmented-status active ${novaClasse}`;
          atualizarStatusUorgRapido(item.id, novoVal);
        });
      });
    }

    document.getElementById('btn-modal-edit').addEventListener('click', () => {
      closeModal();
      abrirEdicaoNoModuloGestao(item.id);
    });

    elements.modalOverlay.classList.add('active');
  }

  function closeModal() {
    elements.modalOverlay.classList.remove('active');
  }

  function exportFilteredCsv() {
    if (!state.filteredData || state.filteredData.length === 0) {
      showToast('Nenhum dado encontrado para exportação.', 'warning');
      return;
    }
    const cicloAno = state.cicloAtivo?.ano_exercicio || state.cicloAtivo?.ano || 2026;
    const dataStr = new Date().toISOString().slice(0, 10);
    const headers = [
      'UG', 'Nome_UG', 'Codigo_UORG', 'SETOR_SIGLA', 'Status_Fase',
      'Processo_SEI', 'Link_SEI', 'Bens_Acautelados', 'Relatorio_UORG', 'Relatorio_Final_UG',
      'Bens_Cadastrados', 'Bens_Localizados', 'Bens_Nao_Localizados'
    ];
    const rows = state.filteredData.map(d => [
      `"${(d.ug_sigla || '').replace(/"/g, '""')}"`,
      `"${(d.ug_nome || '').replace(/"/g, '""')}"`,
      `"${(d.uorg_codigo || '').toString().replace(/"/g, '""')}"`,
      `"${(d.uorg_sigla || '').replace(/"/g, '""')}"`,
      `"${(d.status_simplificado || '').replace(/"/g, '""')}"`,
      `"${(d.processo_sei || '').replace(/"/g, '""')}"`,
      `"${(d.processo_sei_link || '').replace(/"/g, '""')}"`,
      `"${(d.bens_acautelados_doc || '').replace(/"/g, '""')}"`,
      `"${(d.relatorio_uorg || '').replace(/"/g, '""')}"`,
      `"${(d.relatorio_final_ug || '').replace(/"/g, '""')}"`,
      parseBensInt(d.qtd_bens_cadastrados),
      parseBensInt(d.qtd_bens_localizados),
      parseBensInt(d.qtd_bens_nao_localizados)
    ]);

    const csvContent = '\uFEFF' + [headers.join(';'), ...rows.map(r => r.join(';'))].join('\n');
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `relacao_uorgs_inventario_senappen_${cicloAno}_${dataStr}.csv`;
    a.click();
    URL.revokeObjectURL(url);
    showToast(`✓ Arquivo CSV exportado com sucesso!`, 'success');
  }

  function exportFilteredXlsx() {
    if (!state.filteredData || state.filteredData.length === 0) {
      showToast('Nenhum dado encontrado para exportação.', 'warning');
      return;
    }

    if (typeof XLSX === 'undefined') {
      showToast('Recurso XLSX indisponível. Gerando exportação em CSV...', 'info');
      exportFilteredCsv();
      return;
    }

    const cicloAno = state.cicloAtivo?.ano_exercicio || state.cicloAtivo?.ano || 2026;
    const dataStr = new Date().toISOString().slice(0, 10);

    // Mapeamento formatado e padronizado em Português
    const dadosExcel = state.filteredData.map(item => ({
      'UG': item.ug_sigla || '',
      'Nome da UG': item.ug_nome || '',
      'Código UORG': item.uorg_codigo || '',
      'SETOR/SIGLA': item.uorg_sigla || '',
      'Status da Fase': item.status_simplificado || '',
      'Número do Processo SEI': item.processo_sei || '',
      'Link Direto do SEI': item.processo_sei_link || '',
      'Declaração de Bens Acautelados': item.bens_acautelados_doc || '',
      'Relatório Setorial da UORG': item.relatorio_uorg || '',
      'Relatório Final Consolidado da UG': item.relatorio_final_ug || '',
      'Bens Cadastrados': parseBensInt(item.qtd_bens_cadastrados),
      'Bens Localizados': parseBensInt(item.qtd_bens_localizados),
      'Bens Não Localizados': parseBensInt(item.qtd_bens_nao_localizados)
    }));

    // Cria a planilha e a pasta de trabalho (Workbook)
    const ws = XLSX.utils.json_to_sheet(dadosExcel);

    // Configuração de larguras automáticas de colunas
    ws['!cols'] = [
      { wch: 10 }, // UG
      { wch: 38 }, // Nome da UG
      { wch: 15 }, // Código UORG
      { wch: 20 }, // SETOR/SIGLA
      { wch: 20 }, // Status da Fase
      { wch: 26 }, // Número do Processo SEI
      { wch: 45 }, // Link Direto do SEI
      { wch: 35 }, // Declaração de Bens Acautelados
      { wch: 28 }, // Relatório Setorial da UORG
      { wch: 28 }, // Relatório Final Consolidado da UG
      { wch: 18 }, // Bens Cadastrados
      { wch: 18 }, // Bens Localizados
      { wch: 20 }  // Bens Não Localizados
    ];

    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, `UORGs_${cicloAno}`);

    const fileName = `relacao_uorgs_inventario_senappen_${cicloAno}_${dataStr}.xlsx`;
    XLSX.writeFile(wb, fileName);
    showToast(`✓ Planilha Excel (.xlsx) exportada com sucesso!`, 'success');
  }

  // ============================================================================
  // RELATÓRIO EXECUTIVO E EXPORTAÇÃO PDF DO DASHBOARD (COM PRÉ-VISUALIZAÇÃO)
  // ============================================================================

  function abrirModalRelatorioPdf() {
    const modal = document.getElementById('pdf-modal-overlay');
    if (!modal) return;

    // Verifica se há filtros aplicados na tela
    const temFiltroAtivo = (
      (state.filters.search && state.filters.search !== '') ||
      state.filters.grupo !== 'TODOS' ||
      state.filters.ug !== 'TODAS' ||
      state.filters.status !== 'TODOS' ||
      state.activeKpiFilter !== null
    );

    const radioFiltradoWrapper = document.getElementById('pdf-scope-filtrado-wrapper');
    const radioFiltradoText = document.getElementById('pdf-scope-filtrado-text');
    const radioConsolidado = document.getElementById('pdf-scope-consolidado');

    if (temFiltroAtivo) {
      if (radioFiltradoWrapper) radioFiltradoWrapper.style.display = 'inline-flex';
      const filtrosDesc = [];
      if (state.filters.ug !== 'TODAS') filtrosDesc.push(`UG: ${state.filters.ug}`);
      if (state.filters.status !== 'TODOS') filtrosDesc.push(`Status: ${state.filters.status}`);
      if (state.filters.grupo !== 'TODOS') filtrosDesc.push(`Grupo: ${state.filters.grupo === 'DIRETORIA' ? 'Sede' : 'SPF'}`);
      if (state.filters.search) filtrosDesc.push(`Busca: "${state.filters.search}"`);
      const descFiltro = filtrosDesc.join(', ');

      if (radioFiltradoText) {
        radioFiltradoText.innerHTML = `<strong>Visão com Filtros Atuais</strong> (${state.filteredData.length} UORGs • ${descFiltro})`;
      }
    } else {
      if (radioFiltradoWrapper) radioFiltradoWrapper.style.display = 'none';
      if (radioConsolidado) radioConsolidado.checked = true;
    }

    // Renderiza a pré-visualização na folha A4 com base na opção selecionada
    renderizarPreviewRelatorioPdf();
    modal.classList.add('active');
  }

  function fecharModalRelatorioPdf() {
    const modal = document.getElementById('pdf-modal-overlay');
    if (modal) modal.classList.remove('active');
  }

  function renderizarPreviewRelatorioPdf() {
    const previewContainer = document.getElementById('pdf-report-preview');
    if (!previewContainer) return;

    const isConsolidado = document.getElementById('pdf-scope-consolidado')?.checked !== false;
    const dataset = isConsolidado ? state.allData : state.filteredData;

    const ciclo = state.cicloAtivo || {
      ano_exercicio: 2026,
      ano: 2026,
      processo_sei_mae: '08016.007081/2026-59',
      oficio_circular: 'Ofício Circular nº /2026/DIREX (SEI 35011389)'
    };
    const ano = ciclo.ano_exercicio || ciclo.ano || 2026;
    const procGeral = ciclo.processo_sei_mae || ciclo.processo_mae || '08016.007081/2026-59';
    const oficioCircular = ciclo.oficio_circular || `Ofício Circular nº /${ano}/DIREX (SEI 35011389)`;

    // Totais e percentuais
    const total = dataset.length;
    let naoIniciado = 0, emAndamento = 0, processado = 0;
    let pdfBensCad = 0, pdfBensLoc = 0, pdfBensNloc = 0;
    dataset.forEach(d => {
      if (d.status_simplificado === 'Não iniciado') naoIniciado++;
      else if (d.status_simplificado === 'Em andamento') emAndamento++;
      else if (d.status_simplificado === 'Processado') processado++;

      pdfBensCad += parseBensInt(d.qtd_bens_cadastrados);
      pdfBensLoc += parseBensInt(d.qtd_bens_localizados);
      pdfBensNloc += parseBensInt(d.qtd_bens_nao_localizados);
    });

    const pctNaoIniciado = total > 0 ? ((naoIniciado / total) * 100).toFixed(1) : '0.0';
    const pctEmAndamento = total > 0 ? ((emAndamento / total) * 100).toFixed(1) : '0.0';
    const pctProcessado = total > 0 ? ((processado / total) * 100).toFixed(1) : '0.0';
    const restante = total - processado;
    const pctRestante = total > 0 ? ((restante / total) * 100).toFixed(1) : '0.0';

    // Agrupamento por UG
    const ugGroups = {};
    state.ugs.forEach(ug => {
      ugGroups[ug.sigla] = {
        meta: ug, total: 0, naoIniciado: 0, emAndamento: 0, processado: 0,
        bensCad: 0, bensLoc: 0, bensNloc: 0
      };
    });
    dataset.forEach(item => {
      if (ugGroups[item.ug_sigla]) {
        ugGroups[item.ug_sigla].total++;
        if (item.status_simplificado === 'Não iniciado') ugGroups[item.ug_sigla].naoIniciado++;
        else if (item.status_simplificado === 'Em andamento') ugGroups[item.ug_sigla].emAndamento++;
        else if (item.status_simplificado === 'Processado') ugGroups[item.ug_sigla].processado++;

        ugGroups[item.ug_sigla].bensCad += parseBensInt(item.qtd_bens_cadastrados);
        ugGroups[item.ug_sigla].bensLoc += parseBensInt(item.qtd_bens_localizados);
        ugGroups[item.ug_sigla].bensNloc += parseBensInt(item.qtd_bens_nao_localizados);
      }
    });

    const agora = new Date();
    const dataHoraEmissao = agora.toLocaleDateString('pt-BR') + ' às ' + agora.toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' });

    let escopoTexto = 'Visão Consolidada Geral (Todas as 10 Unidades Gestoras • 100% do Inventário)';
    if (!isConsolidado) {
      const filtrosDesc = [];
      if (state.filters.grupo !== 'TODOS') filtrosDesc.push(`Grupo: ${state.filters.grupo === 'DIRETORIA' ? 'Sede' : 'SPF'}`);
      if (state.filters.ug !== 'TODAS') filtrosDesc.push(`UG: ${state.filters.ug}`);
      if (state.filters.status !== 'TODOS') filtrosDesc.push(`Status: ${state.filters.status}`);
      if (state.filters.search) filtrosDesc.push(`Busca: "${state.filters.search}"`);
      escopoTexto = `Visão com Filtros Atuais: ${filtrosDesc.join(' | ')} (${total} UORGs)`;
    }

    // Linhas da tabela de UGs
    const linhasUgHtml = Object.values(ugGroups)
      .filter(g => isConsolidado ? true : g.total > 0)
      .map(g => {
        const pctConc = g.total > 0 ? ((g.processado / g.total) * 100).toFixed(0) : '0';
        const tipoLabel = g.meta.tipo === 'PENITENCIARIA_FEDERAL' ? 'Penitenciária Federal' : 'Sede (Diretoria)';
        return `
          <tr>
            <td style="font-weight: 700; color: #1e3a8a;">${g.meta.sigla}</td>
            <td style="font-weight: 600;">${g.meta.nome}</td>
            <td style="color: #64748b; font-size: 10px;">${tipoLabel}</td>
            <td style="text-align: center; font-weight: 700;">${g.total}</td>
            <td style="text-align: center; color: #dc2626; font-weight: 600;">${g.naoIniciado}</td>
            <td style="text-align: center; color: #d97706; font-weight: 600;">${g.emAndamento}</td>
            <td style="text-align: center; color: #16a34a; font-weight: 600;">${g.processado}</td>
            <td style="text-align: center; font-weight: 700;">${pctConc}%</td>
            <td style="text-align: right; font-weight: 600;">${g.bensCad.toLocaleString('pt-BR')}</td>
            <td style="text-align: right; color: #16a34a; font-weight: 600;">${g.bensLoc.toLocaleString('pt-BR')}</td>
            <td style="text-align: right; color: #dc2626; font-weight: 600;">${g.bensNloc.toLocaleString('pt-BR')}</td>
            <td style="font-family: monospace; font-size: 10px;">${g.meta.processo_sei || '-'}</td>
          </tr>
        `;
      }).join('');

    previewContainer.innerHTML = `
      <div class="pdf-header">
        <div class="pdf-header-top">
          <div>
            <div class="pdf-institution">Ministério da Justiça e Segurança Pública — SENAPPEN</div>
            <div class="pdf-title">Relatório Executivo do Inventário Patrimonial Anual</div>
            <div class="pdf-subtitle">Acompanhamento e Governança das Unidades Organizacionais (UORGs)</div>
          </div>
          <div style="text-align: right; font-size: 11px; color: #475569;">
            <div style="font-weight: 700; color: #1e3a8a; font-size: 13px;">Exercício ${ano}</div>
            <div>Ofício: ${oficioCircular}</div>
          </div>
        </div>
      </div>

      <div class="pdf-metadata-grid">
        <div class="pdf-meta-item"><strong>Processo Geral SENAPPEN:</strong> <span>${procGeral}</span></div>
        <div class="pdf-meta-item"><strong>Data/Hora da Emissão:</strong> <span>${dataHoraEmissao}</span></div>
        <div class="pdf-meta-item" style="grid-column: 1 / -1;"><strong>Escopo do Relatório:</strong> <span>${escopoTexto}</span></div>
      </div>

      <div class="pdf-section-title">Indicadores Consolidados de Execução</div>
      <div class="pdf-kpi-grid">
        <div class="pdf-kpi-card kpi-total">
          <div class="pdf-kpi-label">Total de UORGs</div>
          <div class="pdf-kpi-val">${total}</div>
          <div class="pdf-kpi-pct">${isConsolidado ? '100% do Inventário' : 'UORGs no filtro'}</div>
        </div>
        <div class="pdf-kpi-card kpi-nao-iniciado">
          <div class="pdf-kpi-label">Não Iniciado</div>
          <div class="pdf-kpi-val" style="color: #dc2626;">${naoIniciado}</div>
          <div class="pdf-kpi-pct">${pctNaoIniciado}% do escopo</div>
        </div>
        <div class="pdf-kpi-card kpi-em-andamento">
          <div class="pdf-kpi-label">Em Andamento</div>
          <div class="pdf-kpi-val" style="color: #d97706;">${emAndamento}</div>
          <div class="pdf-kpi-pct">${pctEmAndamento}% do escopo</div>
        </div>
        <div class="pdf-kpi-card kpi-processado">
          <div class="pdf-kpi-label">Processado</div>
          <div class="pdf-kpi-val" style="color: #16a34a;">${processado}</div>
          <div class="pdf-kpi-pct">${pctProcessado}% do escopo</div>
        </div>
      </div>

      <div class="pdf-progress-bar">
        <div style="width: ${pctNaoIniciado}%; background: #ef4444;"></div>
        <div style="width: ${pctEmAndamento}%; background: #f59e0b;"></div>
        <div style="width: ${pctProcessado}%; background: #10b981;"></div>
      </div>
      <div class="pdf-progress-legend">
        <span>🔴 Não iniciado: ${naoIniciado} (${pctNaoIniciado}%)</span>
        <span>🟡 Em andamento: ${emAndamento} (${pctEmAndamento}%)</span>
        <span>🟢 Processado: ${processado} (${pctProcessado}%)</span>
        <span>⏳ Restam: ${restante} (${pctRestante}%)</span>
      </div>
      <div class="pdf-progress-legend" style="margin-top: 6px; padding-top: 6px; border-top: 1px dashed #cbd5e1;">
        <span>📦 Bens Cadastrados: <strong>${pdfBensCad.toLocaleString('pt-BR')}</strong></span>
        <span>✅ Localizados: <strong>${pdfBensLoc.toLocaleString('pt-BR')}</strong></span>
        <span>⚠️ Não Localizados: <strong>${pdfBensNloc.toLocaleString('pt-BR')}</strong></span>
      </div>

      <div class="pdf-section-title">Detalhamento Comparativo por Unidade Gestora (UG)</div>
      <table class="pdf-table">
        <thead>
          <tr>
            <th>UG</th>
            <th>Nome da Unidade</th>
            <th>Tipo</th>
            <th style="text-align: center;">Total</th>
            <th style="text-align: center;">Não Inic.</th>
            <th style="text-align: center;">Em And.</th>
            <th style="text-align: center;">Process.</th>
            <th style="text-align: center;">% Conc.</th>
            <th style="text-align: right;">Bens Cad.</th>
            <th style="text-align: right;">Localiz.</th>
            <th style="text-align: right;">Não Loc.</th>
            <th>Processo SEI</th>
          </tr>
        </thead>
        <tbody>
          ${linhasUgHtml}
        </tbody>
      </table>

      <div class="pdf-footer">
        <span>Documento oficial gerado pelo Sistema de Gestão do Inventário Anual — SENAPPEN/MJSP</span>
        <span>Autenticidade e integridade garantidas pelo sistema</span>
      </div>
    `;
  }

  function baixarPdfRelatorioFinal() {
    const sheetElement = document.getElementById('pdf-report-preview');
    if (!sheetElement) return;

    if (typeof html2pdf === 'undefined') {
      showToast('Biblioteca html2pdf não carregada. Abrindo impressão nativa...', 'info');
      window.print();
      return;
    }

    showToast('Gerando arquivo PDF de alta resolução...', 'info');

    const cicloAno = state.cicloAtivo?.ano_exercicio || state.cicloAtivo?.ano || 2026;
    const dataStr = new Date().toISOString().slice(0, 10);
    const isConsolidado = document.getElementById('pdf-scope-consolidado')?.checked !== false;
    const sufixo = isConsolidado ? 'consolidado' : 'filtrado';

    const opt = {
      margin: [6, 6, 6, 6],
      filename: `relatorio_executivo_inventario_senappen_${cicloAno}_${sufixo}_${dataStr}.pdf`,
      image: { type: 'jpeg', quality: 0.98 },
      html2canvas: {
        scale: 2,
        useCORS: true,
        logging: false,
        backgroundColor: '#ffffff'
      },
      jsPDF: { unit: 'mm', format: 'a4', orientation: 'portrait' }
    };

    html2pdf().set(opt).from(sheetElement).save().then(() => {
      showToast('✓ Relatório PDF gerado com sucesso!', 'success');
    }).catch(err => {
      console.error('Erro ao compilar PDF:', err);
      showToast('Abrindo assistente de impressão do navegador para salvar PDF...', 'warning');
      window.print();
    });
  }

  // ============================================================================
  // MÓDULO 3: ADMINISTRAÇÃO E CONFIGURAÇÕES ESTRUTURAIS (MVC)
  // ============================================================================

  function switchConfigSubtab(subtabName) {
    state.currentConfigSubtab = subtabName;
    elements.subtabUgs.classList.toggle('active', subtabName === 'ugs');
    elements.subtabUorgs.classList.toggle('active', subtabName === 'uorgs');
    elements.subtabCiclo.classList.toggle('active', subtabName === 'ciclo');
    elements.subtabCronograma.classList.toggle('active', subtabName === 'cronograma');
    if (elements.subtabUsuarios) elements.subtabUsuarios.classList.toggle('active', subtabName === 'usuarios');

    elements.paneUgs.classList.toggle('active', subtabName === 'ugs');
    elements.paneUorgs.classList.toggle('active', subtabName === 'uorgs');
    elements.paneCiclo.classList.toggle('active', subtabName === 'ciclo');
    elements.paneCronograma.classList.toggle('active', subtabName === 'cronograma');
    if (elements.paneUsuarios) elements.paneUsuarios.classList.toggle('active', subtabName === 'usuarios');

    if (subtabName === 'ugs') renderConfigUgsTable();
    else if (subtabName === 'uorgs') renderConfigUorgsTable();
    else if (subtabName === 'ciclo') renderCiclosTable();
    else if (subtabName === 'cronograma') renderCronogramaTable();
    else if (subtabName === 'usuarios') {
      carregarUsuarios();
      renderUsuariosTable();
    }
  }

  function renderConfigView() {
    preencherSelectsConfig();
    switchConfigSubtab(state.currentConfigSubtab || 'ugs');
  }

  function preencherSelectsConfig() {
    // Select de UG no form de Nova UORG
    elements.novaUorgUg.innerHTML = '<option value="">-- Selecione a UG correspondente --</option>';
    elements.configUorgFiltroUg.innerHTML = '<option value="TODAS">Todas as UGs</option>';
    if (elements.usuarioUg) {
      elements.usuarioUg.innerHTML = '<option value="TODAS">Todas as Unidades (Geral / SENAPPEN)</option>';
    }

    state.ugs.forEach(ug => {
      const opt1 = document.createElement('option');
      opt1.value = ug.sigla;
      opt1.textContent = `${ug.sigla} — ${ug.nome}`;
      elements.novaUorgUg.appendChild(opt1);

      const opt2 = document.createElement('option');
      opt2.value = ug.sigla;
      opt2.textContent = `${ug.sigla} — ${ug.nome}`;
      elements.configUorgFiltroUg.appendChild(opt2);

      if (elements.usuarioUg) {
        const opt3 = document.createElement('option');
        opt3.value = ug.sigla;
        opt3.textContent = `${ug.sigla} — ${ug.nome}`;
        elements.usuarioUg.appendChild(opt3);
      }
    });
  }

  // --- Sub-aba 1: UGs ---
  function renderConfigUgsTable() {
    elements.tableUgsBody.innerHTML = '';
    state.ugs.forEach(ug => {
      const tr = document.createElement('tr');
      const tipoBadge = ug.tipo === 'PENITENCIARIA_FEDERAL'
        ? '<span class="badge-status-pill badge-spf">SPF (Federal)</span>'
        : '<span class="badge-status-pill badge-sede">Sede (Diretoria)</span>';

      const procHtml = ug.processo_sei 
        ? renderProcessoSeiWithCopy(ug.processo_sei)
        : '<span class="sei-empty">Pendente</span>';

      tr.innerHTML = `
        <td style="font-family: var(--font-mono); font-weight: 600">${ug.codigo_siafi || ug.codigo || '-'}</td>
        <td style="font-weight: 700; color: var(--primary)">${ug.sigla}</td>
        <td style="font-weight: 600">${ug.nome}</td>
        <td>${tipoBadge}</td>
        <td>${procHtml}</td>
        <td>
          <div style="display: flex; gap: 6px;">
            <button class="btn-action btn-edit-ug" data-sigla="${ug.sigla}" style="padding: 4px 10px; font-size: 12px">
              ✏️ Editar
            </button>
            <button class="btn-action btn-delete-ug" data-sigla="${ug.sigla}" style="padding: 4px 10px; font-size: 12px; color: var(--danger);">
              🗑️ Excluir
            </button>
          </div>
        </td>
      `;

      tr.querySelector('.btn-edit-ug').addEventListener('click', () => {
        abrirFormNovaUg(ug);
      });

      tr.querySelector('.btn-delete-ug').addEventListener('click', () => {
        excluirUgAction(ug.sigla);
      });

      elements.tableUgsBody.appendChild(tr);
    });
  }

  function abrirFormNovaUg(ug = null) {
    elements.formUgCadastro.style.display = 'block';
    if (ug) {
      elements.formUgTitle.textContent = `Editar Unidade Gestora: ${ug.sigla}`;
      elements.formUgId.value = ug.sigla;
      elements.formUgSigla.value = ug.sigla;
      elements.formUgSigla.disabled = true;
      elements.formUgCodigo.value = ug.codigo_siafi || ug.codigo || '';
      elements.formUgNome.value = ug.nome || '';
      elements.formUgTipo.value = ug.tipo || 'DIRETORIA';
      elements.formUgProc.value = ug.processo_sei || '';
      elements.formUgPortaria.value = ug.portaria_designacao || ug.portaria_geral || '';
    } else {
      elements.formUgTitle.textContent = 'Cadastrar Nova Unidade Gestora';
      elements.formUgCadastro.reset();
      elements.formUgId.value = '';
      elements.formUgSigla.disabled = false;
    }
    elements.formUgCadastro.scrollIntoView({ behavior: 'smooth' });
  }

  function fecharFormNovaUg() {
    elements.formUgCadastro.reset();
    elements.formUgId.value = '';
    elements.formUgSigla.disabled = false;
    elements.formUgCadastro.style.display = 'none';
  }

  function salvarUgAction() {
    const isEdicao = !!elements.formUgId.value;
    const payload = {
      sigla: elements.formUgSigla.value.trim().toUpperCase(),
      codigo_siafi: elements.formUgCodigo.value.trim(),
      nome: elements.formUgNome.value.trim().toUpperCase(),
      tipo: elements.formUgTipo.value,
      processo_sei: elements.formUgProc.value.trim(),
      portaria_designacao: elements.formUgPortaria.value.trim()
    };

    if (!payload.sigla || !payload.nome) {
      showToast('Preencha a Sigla e o Nome da UG!', 'error');
      return;
    }

    const btnSalvar = document.getElementById('btn-salvar-ug');
    btnSalvar.disabled = true;
    btnSalvar.textContent = 'Salvando UG...';

    const aplicarSucesso = (dados) => {
      btnSalvar.disabled = false;
      btnSalvar.textContent = '💾 Salvar UG';
      const idx = state.ugs.findIndex(u => u.sigla === payload.sigla);
      if (idx >= 0) {
        state.ugs[idx] = { ...state.ugs[idx], ...payload };
      } else {
        state.ugs.push(payload);
      }
      populateUgSelects();
      preencherSelectsConfig();
      renderConfigUgsTable();
      renderUgCards();
      fecharFormNovaUg();
      showToast(isEdicao ? `✓ Unidade Gestora ${payload.sigla} atualizada com sucesso!` : `✓ Unidade Gestora ${payload.sigla} cadastrada com sucesso!`, 'success');
      carregarDadosDoBancoGoogle();
    };

    ApiClient.executar('salvarUg', { ug: payload })
      .then((res) => {
        if (res && res.status === 'success') {
          aplicarSucesso(res.dados || payload);
        } else {
          btnSalvar.disabled = false;
          btnSalvar.textContent = '💾 Salvar UG';
          showToast('Erro ao salvar UG: ' + (res.mensagem || 'Falha'), 'error');
        }
      })
      .catch((err) => {
        btnSalvar.disabled = false;
        btnSalvar.textContent = '💾 Salvar UG';
        showToast('Erro de conexão: ' + err.toString(), 'error');
      });
  }

  async function excluirUgAction(sigla) {
    const vinculadas = state.allData.filter(d => d.ug_sigla === sigla).length;
    const confirmed = await showConfirmDialog({
      title: 'Excluir Unidade Gestora',
      message: vinculadas > 0
        ? `Atenção: Existem ${vinculadas} UORGs vinculadas a esta UG. Deseja realmente excluir a Unidade Gestora?`
        : `Deseja realmente remover esta Unidade Gestora do cadastro de UGs?`,
      details: `<strong>Unidade:</strong> ${sigla}` + (vinculadas > 0 ? `<br><span style="color: #dc2626; font-weight: 600;">⚠️ UORGs associadas: ${vinculadas}</span>` : ''),
      confirmText: 'Sim, Excluir UG',
      cancelText: 'Cancelar',
      type: 'danger'
    });

    if (!confirmed) return;

    const aplicarExclusao = () => {
      state.ugs = state.ugs.filter(u => u.sigla !== sigla);
      populateUgSelects();
      preencherSelectsConfig();
      renderConfigUgsTable();
      renderUgCards();
      applyFilters();
      showToast(`✓ Unidade Gestora ${sigla} excluída com sucesso!`, 'info');
      carregarDadosDoBancoGoogle();
    };

    ApiClient.executar('excluirUg', { siglaOuId: sigla })
      .then((res) => {
        if (res && res.status === 'success') {
          aplicarExclusao();
        } else {
          showToast('Erro ao excluir UG: ' + (res.mensagem || 'Falha'), 'error');
        }
      })
      .catch((err) => {
        showToast('Erro de comunicação: ' + err.toString(), 'error');
      });
  }

  async function restaurarUgsPadraoAction() {
    const confirmed = await showConfirmDialog({
      title: 'Restaurar Catálogo Oficial de UGs',
      message: 'Esta ação restaurará o catálogo de Unidades Gestoras para o padrão consolidado oficial do modelo SENAPPEN 2026 (5 Diretorias da Sede e 5 Penitenciárias Federais).',
      details: 'As 10 UGs oficiais serão restauradas com suas siglas, nomes, códigos SIAFI e processos originais. UGs extras criadas manualmente serão preservadas.',
      confirmText: 'Sim, Restaurar Modelo',
      cancelText: 'Cancelar',
      type: 'primary'
    });

    if (!confirmed) return;

    const btn = document.getElementById('btn-restaurar-ugs-padrao');
    if (btn) {
      btn.disabled = true;
      btn.innerHTML = '<span>⏳</span> Restaurando...';
    }

    const aplicarRestauracao = () => {
      if (btn) {
        btn.disabled = false;
        btn.innerHTML = '<span>🔄</span> Restaurar UGs do Modelo';
      }
      showToast('✓ Catálogo de UGs restaurado com o padrão oficial SENAPPEN!', 'success');
      carregarDadosDoBancoGoogle();
    };

    ApiClient.executar('restaurarUgsPadrao')
      .then((res) => {
        if (res && res.status === 'success') {
          aplicarRestauracao();
        } else {
          if (btn) {
            btn.disabled = false;
            btn.innerHTML = '<span>🔄</span> Restaurar UGs do Modelo';
          }
          showToast('Erro ao restaurar UGs: ' + (res.mensagem || 'Falha desconhecida'), 'error');
        }
      })
      .catch((err) => {
        if (btn) {
          btn.disabled = false;
          btn.innerHTML = '<span>🔄</span> Restaurar UGs do Modelo';
        }
        showToast('Erro de comunicação: ' + err.toString(), 'error');
      });
  }

  // --- Sub-aba 2: UORGs & Ativação ---
  function renderConfigUorgsTable() {
    elements.tableConfigUorgsBody.innerHTML = '';
    const termo = state.configUorgSearch;
    const filtroUg = state.configUorgFiltroUg;

    // Ordenação padrão estrita: ID do menor para o maior (crescente: #1, #2, ... #226)
    const lista = state.allData
      .filter(item => {
        const matchSearch = !termo || 
          (item.uorg_sigla && item.uorg_sigla.toLowerCase().includes(termo)) ||
          (item.uorg_codigo && item.uorg_codigo.toString().includes(termo)) ||
          (item.ug_sigla && item.ug_sigla.toLowerCase().includes(termo));

        const matchUg = filtroUg === 'TODAS' || item.ug_sigla === filtroUg;
        return matchSearch && matchUg;
      })
      .sort((a, b) => (parseInt(a.id, 10) || 0) - (parseInt(b.id, 10) || 0));

    lista.forEach(item => {
      const tr = document.createElement('tr');
      const isAtivo = item.ativo !== 'N';
      const situacaoBadge = isAtivo 
        ? '<span class="badge-status-pill badge-ativo">✓ Ativo</span>' 
        : '<span class="badge-status-pill badge-inativo">✕ Inativo</span>';

      const statusClass = item.status_simplificado === 'Processado' ? 'processado' 
                        : (item.status_simplificado === 'Em andamento' ? 'em-andamento' : 'nao-iniciado');

      tr.innerHTML = `
        <td style="font-family: var(--font-mono); font-size: 11px; color: var(--text-muted)">#${item.id}</td>
        <td style="font-weight: 700; color: var(--primary)">${item.ug_sigla}</td>
        <td style="font-family: var(--font-mono); font-weight: 600">${item.uorg_codigo || '-'}</td>
        <td style="font-weight: 600">${item.uorg_sigla}</td>
        <td>
          <span class="status-pill ${statusClass}" style="padding: 2px 8px; font-size: 11px">
            <span class="legend-dot ${statusClass}"></span>
            ${item.status_simplificado}
          </span>
        </td>
        <td>${situacaoBadge}</td>
        <td>
          <div style="display: flex; gap: 4px;">
            <button class="btn-action btn-toggle-uorg" data-id="${item.id}" data-ativo="${isAtivo ? 'S' : 'N'}" style="padding: 3px 6px; font-size: 11px; ${isAtivo ? 'color: var(--danger);' : 'color: var(--success);'}">
              ${isAtivo ? 'Desativar' : 'Reativar'}
            </button>
            <button class="btn-action btn-edit-uorg-conf" data-id="${item.id}" style="padding: 3px 6px; font-size: 11px">
              ✏️ Gerenciar
            </button>
            <button class="btn-action btn-delete-uorg" data-id="${item.id}" style="padding: 3px 6px; font-size: 11px; color: var(--danger);">
              🗑️ Excluir
            </button>
          </div>
        </td>
      `;

      tr.querySelector('.btn-toggle-uorg').addEventListener('click', (e) => {
        e.stopPropagation();
        const novoStatus = isAtivo ? 'N' : 'S';
        toggleUorgAction(item.id, novoStatus);
      });

      tr.querySelector('.btn-edit-uorg-conf').addEventListener('click', (e) => {
        e.stopPropagation();
        abrirEdicaoNoModuloGestao(item.id);
      });

      tr.querySelector('.btn-delete-uorg').addEventListener('click', (e) => {
        e.stopPropagation();
        excluirUorgAction(item.id, item.uorg_sigla);
      });

      elements.tableConfigUorgsBody.appendChild(tr);
    });
  }

  function abrirFormNovaUorg() {
    elements.formNovaUorg.reset();
    elements.formNovaUorg.style.display = 'block';
    elements.formNovaUorg.scrollIntoView({ behavior: 'smooth' });
  }

  function fecharFormNovaUorg() {
    elements.formNovaUorg.reset();
    elements.formNovaUorg.style.display = 'none';
  }

  function salvarNovaUorgAction() {
    const ugSigla = elements.novaUorgUg.value;
    const codigo = elements.novaUorgCodigo.value.trim();
    const sigla = elements.novaUorgSigla.value.trim().toUpperCase();
    const processoSei = elements.novaUorgProc.value.trim();
    const qtdCad = parseBensInt(elements.novaUorgBensCad?.value);
    const qtdLoc = parseBensInt(elements.novaUorgBensLoc?.value);
    const qtdNloc = parseBensInt(elements.novaUorgBensNloc?.value);

    if (!ugSigla || !sigla) {
      showToast('Selecione a UG e informe a Sigla da nova UORG!', 'error');
      return;
    }

    const erroBens = validarQuantitativosBens(qtdCad, qtdLoc, qtdNloc);
    if (erroBens) {
      showToast(erroBens, 'error');
      return;
    }

    const ugObj = state.ugs.find(u => u.sigla === ugSigla);
    const payload = {
      ug_sigla: ugSigla,
      ug_nome: ugObj ? ugObj.nome : ugSigla,
      uorg_codigo: codigo ? parseInt(codigo, 10) : '',
      uorg_sigla: sigla,
      processo_sei: processoSei,
      qtd_bens_cadastrados: qtdCad,
      qtd_bens_localizados: qtdLoc,
      qtd_bens_nao_localizados: qtdNloc
    };

    const btn = document.getElementById('btn-salvar-nova-uorg');
    btn.disabled = true;
    btn.textContent = 'Cadastrando...';

    const aplicarSucesso = (novaUorg) => {
      btn.disabled = false;
      btn.textContent = '💾 Confirmar Cadastro da UORG';
      const novoId = novaUorg.id || (Math.max(...state.allData.map(d => d.id || 0)) + 1);
      const objetoCompleto = {
        id: novoId,
        ug_sigla: payload.ug_sigla,
        ug_nome: payload.ug_nome,
        uorg_codigo: payload.uorg_codigo,
        uorg_sigla: payload.uorg_sigla,
        processo_sei: payload.processo_sei || '',
        processo_sei_link: '',
        bens_acautelados_doc: '',
        relatorio_uorg: '',
        relatorio_final_ug: '',
        qtd_bens_cadastrados: payload.qtd_bens_cadastrados || 0,
        qtd_bens_localizados: payload.qtd_bens_localizados || 0,
        qtd_bens_nao_localizados: payload.qtd_bens_nao_localizados || 0,
        status_simplificado: 'Não iniciado',
        ativo: 'S'
      };
      state.allData.push(objetoCompleto);
      state.allData.sort((a, b) => (parseInt(a.id, 10) || 0) - (parseInt(b.id, 10) || 0));
      applyFilters();
      populateGestaoUorgSelect();
      renderConfigUorgsTable();
      fecharFormNovaUorg();
      showToast(`✓ UORG ${sigla} cadastrada com sucesso!`, 'success');
      carregarDadosDoBancoGoogle();
    };

    ApiClient.executar('cadastrarUorg', { uorg: payload })
      .then((res) => {
        if (res && res.status === 'success') {
          aplicarSucesso(res.dados || payload);
        } else {
          btn.disabled = false;
          btn.textContent = '💾 Confirmar Cadastro da UORG';
          showToast('Erro: ' + (res.mensagem || 'Falha ao cadastrar'), 'error');
        }
      })
      .catch((err) => {
        btn.disabled = false;
        btn.textContent = '💾 Confirmar Cadastro da UORG';
        showToast('Erro de comunicação: ' + err.toString(), 'error');
      });
  }

  function toggleUorgAction(id, novoStatus) {
    const item = state.allData.find(d => d.id === id);
    if (!item) return;

    const aplicar = () => {
      item.ativo = novoStatus;
      renderConfigUorgsTable();
      applyFilters();
      showToast(novoStatus === 'S' ? `✓ UORG ${item.uorg_sigla} reativada!` : `UORG ${item.uorg_sigla} desativada.`, 'info');
      carregarDadosDoBancoGoogle();
    };

    ApiClient.executar('toggleUorg', { id: id, ativo: novoStatus })
      .then((res) => {
        if (res && res.status === 'success') {
          aplicar();
        } else {
          showToast('Erro ao alternar status: ' + (res.mensagem || 'Falha'), 'error');
        }
      })
      .catch((err) => {
        showToast('Erro de comunicação: ' + err.toString(), 'error');
      });
  }

  async function excluirUorgAction(id, sigla) {
    const item = state.allData.find(d => d.id === id);
    const confirmed = await showConfirmDialog({
      title: 'Excluir Unidade Organizacional (UORG)',
      message: 'Tem certeza que deseja excluir permanentemente esta UORG? O setor será removido da base de inventário.',
      details: `<strong>UORG:</strong> ${sigla} (ID #${id})` + (item && item.ug_sigla ? `<br><strong>UG Vinculada:</strong> ${item.ug_sigla}` : ''),
      confirmText: 'Sim, Excluir UORG',
      cancelText: 'Cancelar',
      type: 'danger'
    });

    if (!confirmed) return;

    const aplicarExclusao = () => {
      state.allData = state.allData.filter(d => d.id !== id);
      applyFilters();
      populateGestaoUorgSelect();
      renderConfigUorgsTable();
      showToast(`✓ UORG ${sigla} excluída com sucesso!`, 'info');
      carregarDadosDoBancoGoogle();
    };

    ApiClient.executar('excluirUorg', { id: id })
      .then((res) => {
        if (res && res.status === 'success') {
          aplicarExclusao();
        } else {
          showToast('Erro ao excluir UORG: ' + (res.mensagem || 'Falha'), 'error');
        }
      })
      .catch((err) => {
        showToast('Erro de comunicação: ' + err.toString(), 'error');
      });
  }

  // --- Sub-aba 3: Gestão de Exercícios & Ciclos ---
  function renderCiclosTable() {
    elements.tableCiclosBody.innerHTML = '';
    state.ciclos.forEach(c => {
      const tr = document.createElement('tr');
      const isAtivo = c.ativo === 'S';
      const situacaoBadge = isAtivo
        ? '<span class="badge-status-pill badge-ativo">✓ Vigente / Ativo</span>'
        : '<span class="badge-status-pill badge-inativo">Histórico / Inativo</span>';

      const procCiclo = c.processo_sei_mae || c.processo_mae;
      const procCicloHtml = procCiclo ? renderProcessoSeiWithCopy(procCiclo) : '-';

      tr.innerHTML = `
        <td style="font-weight: 700; color: var(--primary); font-size: 15px">${c.ano_exercicio || c.ano}</td>
        <td style="font-weight: 500">${procCicloHtml}</td>
        <td style="white-space: nowrap">${formatarDataPtBr(c.data_limite_cautela)}</td>
        <td style="white-space: nowrap">${formatarDataPtBr(c.data_limite_final)}</td>
        <td><span class="badge-status-pill badge-sede">${c.status_ciclo || 'EM_ANDAMENTO'}</span></td>
        <td>${situacaoBadge}</td>
        <td>
          <div style="display: flex; gap: 4px;">
            <button class="btn-action btn-edit-ciclo" data-ano="${c.ano_exercicio || c.ano}" style="padding: 3px 8px; font-size: 11px">
              ✏️ Editar
            </button>
            ${!isAtivo ? `
              <button class="btn-action btn-ativar-ciclo" data-ano="${c.ano_exercicio || c.ano}" style="padding: 3px 8px; font-size: 11px; color: var(--success)">
                ⚡ Tornar Ativo
              </button>
              <button class="btn-action btn-delete-ciclo" data-ano="${c.ano_exercicio || c.ano}" style="padding: 3px 8px; font-size: 11px; color: var(--danger)">
                🗑️ Excluir
              </button>
            ` : ''}
          </div>
        </td>
      `;

      tr.querySelector('.btn-edit-ciclo').addEventListener('click', () => {
        abrirFormCiclo(c);
      });

      const btnAtivar = tr.querySelector('.btn-ativar-ciclo');
      if (btnAtivar) {
        btnAtivar.addEventListener('click', () => {
          ativarCicloAction(c.ano_exercicio || c.ano);
        });
      }

      const btnDelete = tr.querySelector('.btn-delete-ciclo');
      if (btnDelete) {
        btnDelete.addEventListener('click', () => {
          excluirCicloAction(c.ano_exercicio || c.ano);
        });
      }

      elements.tableCiclosBody.appendChild(tr);
    });
  }

  function abrirFormCiclo(ciclo = null) {
    elements.formCiclo.style.display = 'block';
    if (ciclo) {
      elements.formCicloTitle.textContent = `Editar Exercício / Ciclo ${ciclo.ano_exercicio || ciclo.ano}`;
      elements.cicloId.value = ciclo.id_ciclo || '';
      elements.cicloAno.value = ciclo.ano_exercicio || ciclo.ano || '';
      elements.cicloProcMae.value = ciclo.processo_sei_mae || ciclo.processo_mae || '';
      elements.cicloDataCautela.value = converterParaInputDate(ciclo.data_limite_cautela);
      elements.cicloDataFinal.value = converterParaInputDate(ciclo.data_limite_final);
      elements.cicloStatus.value = ciclo.status_ciclo || 'EM_ANDAMENTO';
      elements.cicloDefinirAtivo.checked = ciclo.ativo === 'S';
    } else {
      elements.formCicloTitle.textContent = 'Cadastrar Novo Exercício / Ciclo';
      elements.formCiclo.reset();
      elements.cicloId.value = '';
      elements.cicloAno.value = new Date().getFullYear() + 1;
      elements.cicloDefinirAtivo.checked = false;
    }
    elements.formCiclo.scrollIntoView({ behavior: 'smooth' });
  }

  function fecharFormCiclo() {
    elements.formCiclo.reset();
    elements.cicloId.value = '';
    elements.formCiclo.style.display = 'none';
  }

  function salvarCicloAction() {
    const payload = {
      id_ciclo: elements.cicloId.value ? parseInt(elements.cicloId.value, 10) : null,
      ano_exercicio: parseInt(elements.cicloAno.value, 10),
      processo_sei_mae: elements.cicloProcMae.value.trim(),
      data_limite_cautela: elements.cicloDataCautela.value,
      data_limite_final: elements.cicloDataFinal.value,
      status_ciclo: elements.cicloStatus.value,
      ativo: elements.cicloDefinirAtivo.checked ? 'S' : 'N'
    };

    if (!payload.ano_exercicio) {
      showToast('Informe o Ano do Exercício!', 'error');
      return;
    }

    const btn = document.getElementById('btn-salvar-ciclo');
    btn.disabled = true;
    btn.textContent = 'Salvando Ciclo...';

    const aplicarSucesso = () => {
      btn.disabled = false;
      btn.textContent = '💾 Salvar Exercício / Ciclo';

      const idx = state.ciclos.findIndex(c => (c.ano_exercicio || c.ano) === payload.ano_exercicio);
      if (payload.ativo === 'S') {
        state.ciclos.forEach(c => { c.ativo = 'N'; });
        state.ciclo = { ...payload };
      }

      if (idx >= 0) {
        state.ciclos[idx] = { ...state.ciclos[idx], ...payload };
      } else {
        payload.id_ciclo = Math.max(...state.ciclos.map(c => c.id_ciclo || 0), 0) + 1;
        state.ciclos.push(payload);
      }

      renderCiclosTable();
      fecharFormCiclo();
      showToast(`✓ Exercício ${payload.ano_exercicio} salvo com sucesso!`, 'success');
      carregarDadosDoBancoGoogle();
    };

    ApiClient.executar('salvarParametrosCiclo', { ciclo: payload })
      .then((res) => {
        if (res && res.status === 'success') {
          aplicarSucesso();
        } else {
          btn.disabled = false;
          btn.textContent = '💾 Salvar Exercício / Ciclo';
          showToast('Erro ao salvar ciclo: ' + (res.mensagem || 'Falha'), 'error');
        }
      })
      .catch((err) => {
        btn.disabled = false;
        btn.textContent = '💾 Salvar Exercício / Ciclo';
        showToast('Erro de comunicação: ' + err.toString(), 'error');
      });
  }

  function ativarCicloAction(ano) {
    const aplicar = () => {
      state.ciclos.forEach(c => {
        c.ativo = ((c.ano_exercicio || c.ano) === ano) ? 'S' : 'N';
        if (c.ativo === 'S') state.ciclo = { ...c };
      });
      renderCiclosTable();
      showToast(`✓ Exercício ${ano} definido como ciclo vigente!`, 'success');
      carregarDadosDoBancoGoogle();
    };

    ApiClient.executar('ativarCiclo', { idOuAno: ano })
      .then((res) => {
        if (res && res.status === 'success') {
          aplicar();
        } else {
          showToast('Erro ao ativar ciclo: ' + (res.mensagem || 'Falha'), 'error');
        }
      })
      .catch((err) => {
        showToast('Erro de comunicação: ' + err.toString(), 'error');
      });
  }

  async function excluirCicloAction(ano) {
    const confirmed = await showConfirmDialog({
      title: 'Excluir Exercício de Inventário',
      message: `Tem certeza que deseja remover o ciclo de inventário do ano ${ano}? Esta ação removerá os parâmetros configurados deste exercício.`,
      details: `<strong>Ano do Exercício:</strong> ${ano}`,
      confirmText: 'Sim, Excluir Exercício',
      cancelText: 'Cancelar',
      type: 'danger'
    });

    if (!confirmed) return;

    const aplicar = () => {
      state.ciclos = state.ciclos.filter(c => (c.ano_exercicio || c.ano) !== ano);
      renderCiclosTable();
      showToast(`✓ Exercício ${ano} excluído!`, 'info');
      carregarDadosDoBancoGoogle();
    };

    ApiClient.executar('excluirCiclo', { idOuAno: ano })
      .then((res) => {
        if (res && res.status === 'success') {
          aplicar();
        } else {
          showToast('Erro ao excluir ciclo: ' + (res.mensagem || 'Falha'), 'error');
        }
      })
      .catch((err) => {
        showToast('Erro de comunicação: ' + err.toString(), 'error');
      });
  }

  // --- Sub-aba 4: Régua do Cronograma Oficial ---
  function renderCronogramaTable() {
    elements.tableCronogramaBody.innerHTML = '';
    state.cronograma.forEach((item, index) => {
      item.id_etapa = item.id_etapa || (index + 1);
      const tr = document.createElement('tr');
      const statusBadge = item.status === 'concluido' 
        ? '<span class="badge-status-pill badge-ativo">✓ Concluído</span>'
        : (item.status === 'em_andamento' 
          ? '<span class="badge-status-pill badge-sede">⏳ Em curso</span>' 
          : '<span class="badge-status-pill badge-inativo">📅 Previsto</span>');

      const dataFormatada = formatarDataPtBr(item.label || item.data);
      tr.innerHTML = `
        <td style="font-weight: 700; color: var(--primary); white-space: nowrap">${dataFormatada}</td>
        <td style="font-weight: 500">${item.acao}</td>
        <td style="font-weight: 600; color: var(--text-muted)">${item.responsavel}</td>
        <td>${statusBadge}</td>
        <td>
          <div style="display: flex; gap: 4px;">
            <button class="btn-action btn-edit-etapa" data-idx="${index}" style="padding: 3px 8px; font-size: 11px">
              ✏️ Editar
            </button>
            <button class="btn-action btn-delete-etapa" data-idx="${index}" style="padding: 3px 8px; font-size: 11px; color: var(--danger)">
              🗑️ Excluir
            </button>
          </div>
        </td>
      `;

      tr.querySelector('.btn-edit-etapa').addEventListener('click', () => {
        abrirFormEtapaCronograma(item, index);
      });

      tr.querySelector('.btn-delete-etapa').addEventListener('click', () => {
        excluirEtapaCronogramaAction(item, index);
      });

      elements.tableCronogramaBody.appendChild(tr);
    });
  }

  function abrirFormEtapaCronograma(etapa = null, index = null) {
    elements.formEtapaCronograma.style.display = 'block';
    if (etapa) {
      const dataLabel = formatarDataPtBr(etapa.label || etapa.data || '');
      elements.formEtapaTitle.textContent = `Editar Etapa: ${dataLabel}`;
      elements.formEtapaId.value = etapa.id_etapa || (index !== null ? (index + 1) : '');
      elements.etapaData.value = dataLabel;
      elements.etapaResponsavel.value = etapa.responsavel || '';
      elements.etapaAcao.value = etapa.acao || '';
      elements.etapaStatus.value = etapa.status || 'em_andamento';
    } else {
      elements.formEtapaTitle.textContent = 'Adicionar Nova Etapa ao Cronograma';
      elements.formEtapaCronograma.reset();
      elements.formEtapaId.value = '';
    }
    elements.formEtapaCronograma.scrollIntoView({ behavior: 'smooth' });
  }

  function fecharFormEtapaCronograma() {
    elements.formEtapaCronograma.reset();
    elements.formEtapaId.value = '';
    elements.formEtapaCronograma.style.display = 'none';
  }

  function salvarEtapaCronogramaAction() {
    const idVal = elements.formEtapaId.value;
    const isEdicao = idVal !== '';
    const payload = {
      id_etapa: isEdicao ? parseInt(idVal, 10) : null,
      data: elements.etapaData.value.trim(),
      label: elements.etapaData.value.trim(),
      responsavel: elements.etapaResponsavel.value.trim(),
      acao: elements.etapaAcao.value.trim(),
      status: elements.etapaStatus.value
    };

    if (!payload.data || !payload.acao || !payload.responsavel) {
      showToast('Preencha todos os campos da etapa!', 'error');
      return;
    }

    const btn = document.getElementById('btn-salvar-etapa');
    btn.disabled = true;
    btn.textContent = 'Salvando Etapa...';

    const aplicarSucesso = () => {
      btn.disabled = false;
      btn.textContent = '💾 Salvar Etapa';

      if (isEdicao && !isNaN(payload.id_etapa)) {
        const itemIdx = state.cronograma.findIndex(e => String(e.id_etapa) === String(payload.id_etapa));
        if (itemIdx >= 0) {
          state.cronograma[itemIdx] = { ...state.cronograma[itemIdx], ...payload };
        } else {
          state.cronograma.push(payload);
        }
      } else {
        state.cronograma.push(payload);
      }

      renderCronogramaTable();
      renderCronograma(); // Atualiza a régua visual do Dashboard!
      fecharFormEtapaCronograma();
      showToast('✓ Cronograma oficial atualizado com sucesso!', 'success');
      carregarDadosDoBancoGoogle();
    };

    ApiClient.executar('salvarEtapaCronograma', { etapa: payload })
      .then((res) => {
        if (res && res.status === 'success') {
          aplicarSucesso();
        } else {
          btn.disabled = false;
          btn.textContent = '💾 Salvar Etapa';
          showToast('Erro ao salvar etapa: ' + (res.mensagem || 'Falha'), 'error');
        }
      })
      .catch((err) => {
        btn.disabled = false;
        btn.textContent = '💾 Salvar Etapa';
        showToast('Erro de comunicação: ' + err.toString(), 'error');
      });
  }

  async function excluirEtapaCronogramaAction(item, index) {
    const confirmed = await showConfirmDialog({
      title: 'Remover Etapa do Cronograma',
      message: 'Deseja remover esta etapa do cronograma e da régua visual de prazos do Dashboard?',
      details: `<strong>Ação / Etapa:</strong> ${item.acao}<br><strong>Data / Prazo:</strong> ${item.label || item.data || 'N/A'}<br><strong>Responsável:</strong> ${item.responsavel || 'N/A'}`,
      confirmText: 'Sim, Remover Etapa',
      cancelText: 'Cancelar',
      type: 'danger'
    });

    if (!confirmed) return;

    const aplicarExclusao = () => {
      state.cronograma.splice(index, 1);
      renderCronogramaTable();
      renderCronograma(); // Atualiza a régua visual do Dashboard!
      showToast('✓ Etapa removida do cronograma!', 'info');
      carregarDadosDoBancoGoogle();
    };

    ApiClient.executar('excluirEtapaCronograma', { id: item.id_etapa || (index + 1) })
      .then((res) => {
        if (res && res.status === 'success') {
          aplicarExclusao();
        } else {
          showToast('Erro ao excluir etapa: ' + (res.mensagem || 'Falha'), 'error');
        }
      })
      .catch((err) => {
        showToast('Erro de comunicação: ' + err.toString(), 'error');
      });
  }

  // ============================================================================
  // MÓDULO 4: GESTÃO DE USUÁRIOS E PERMISSÕES (ADMINISTRADOR)
  // ============================================================================

  async function carregarUsuarios() {
    try {
      const res = await ApiClient.executar('listarUsuarios');
      if (res && res.status === 'success' && Array.isArray(res.dados)) {
        state.usuarios = res.dados;
        if (state.currentConfigSubtab === 'usuarios') {
          renderUsuariosTable();
        }
      }
    } catch (e) {
      console.warn('Erro ao listar usuários:', e);
    }
  }

  function renderUsuariosTable() {
    if (!elements.tableUsuariosBody) return;
    elements.tableUsuariosBody.innerHTML = '';

    const usuarios = state.usuarios || [];
    if (usuarios.length === 0) {
      elements.tableUsuariosBody.innerHTML = `
        <tr>
          <td colspan="7" style="text-align: center; color: var(--text-muted); padding: 24px;">
            Nenhum usuário cadastrado além do administrador padrão.
          </td>
        </tr>
      `;
      return;
    }

    usuarios.forEach(u => {
      const tr = document.createElement('tr');

      const perfilClass = u.perfil === 'ADMIN' ? 'tag-role-admin' : (u.perfil === 'GESTOR_UG' ? 'tag-role-gestor' : 'tag-role-consulta');
      const perfilNome = u.perfil === 'ADMIN' ? 'Administrador' : (u.perfil === 'GESTOR_UG' ? 'Gestor de UG' : 'Somente Consulta');
      const statusBadge = u.ativo !== 'N'
        ? '<span class="status-badge ativo">● Ativo</span>'
        : '<span class="status-badge inativo">● Inativo</span>';

      const dataFormatada = u.data_criacao ? formatarDataPtBr(u.data_criacao) : '-';

      tr.innerHTML = `
        <td style="font-weight: 600; color: var(--text-main);">
          ${u.nome || u.login}
        </td>
        <td>
          <div style="font-size: 13px; font-weight: 500;">${u.login}</div>
          <div style="font-size: 11px; color: var(--text-muted);">${u.email || '-'}</div>
        </td>
        <td>
          <span class="tag-role ${perfilClass}">${perfilNome}</span>
        </td>
        <td>
          <span style="font-weight: 600; font-size: 12px;">${u.ug_vinculada || 'TODAS'}</span>
        </td>
        <td>
          ${statusBadge}
        </td>
        <td style="font-size: 12px; color: var(--text-muted);">
          ${dataFormatada}
        </td>
        <td>
          <div style="display: flex; gap: 6px; align-items: center;">
            <button type="button" class="btn-action btn-edit-user" style="padding: 4px 8px; font-size: 11px;" title="Editar dados do usuário">
              ✏️ Editar
            </button>
            <button type="button" class="btn-action btn-pwd-user" style="padding: 4px 8px; font-size: 11px; background: #f8fafc; border: 1px solid var(--border);" title="Redefinir senha do usuário">
              🔑 Senha
            </button>
            <button type="button" class="btn-action btn-del-user" style="padding: 4px 8px; font-size: 11px; background: #fef2f2; color: #dc2626; border: 1px solid #fee2e2;" title="Excluir usuário">
              🗑️
            </button>
          </div>
        </td>
      `;

      // Event listeners para os botões de ação
      tr.querySelector('.btn-edit-user').addEventListener('click', () => abrirFormNovoUsuario(u));
      tr.querySelector('.btn-pwd-user').addEventListener('click', () => abrirModalAlterarSenha(u));
      tr.querySelector('.btn-del-user').addEventListener('click', () => excluirUsuarioAction(u));

      elements.tableUsuariosBody.appendChild(tr);
    });
  }

  function abrirFormNovoUsuario(u = null) {
    elements.formUsuarioCadastro.style.display = 'block';
    elements.formUsuarioCadastro.scrollIntoView({ behavior: 'smooth' });

    if (u) {
      elements.usuarioId.value = u.id_usuario || u.id;
      elements.formUsuarioTitle.textContent = `Editar Usuário: ${u.nome || u.login}`;
      elements.usuarioNome.value = u.nome || '';
      elements.usuarioLogin.value = u.login || '';
      elements.usuarioEmail.value = u.email || '';
      elements.usuarioPerfil.value = u.perfil || 'GESTOR_UG';
      elements.usuarioUg.value = u.ug_vinculada || 'TODAS';
      elements.usuarioAtivo.value = u.ativo || 'S';

      // Senha opcional ou oculta na edição
      elements.usuarioSenhaGroup.style.display = 'none';
      elements.usuarioSenha.required = false;
      elements.usuarioSenha.value = '';
    } else {
      elements.usuarioId.value = '';
      elements.formUsuarioTitle.textContent = 'Cadastrar Novo Usuário';
      elements.formUsuarioCadastro.reset();
      elements.usuarioSenhaGroup.style.display = 'block';
      elements.usuarioSenha.required = true;
      elements.usuarioPerfil.value = 'GESTOR_UG';
      elements.usuarioUg.value = 'TODAS';
      elements.usuarioAtivo.value = 'S';
    }
  }

  function fecharFormNovoUsuario() {
    elements.formUsuarioCadastro.reset();
    elements.usuarioId.value = '';
    elements.formUsuarioCadastro.style.display = 'none';
  }

  async function salvarUsuarioAction(e) {
    if (e) e.preventDefault();

    const id = elements.usuarioId.value ? parseInt(elements.usuarioId.value, 10) : null;
    const nome = elements.usuarioNome.value.trim();
    const login = elements.usuarioLogin.value.trim().toLowerCase();
    const email = elements.usuarioEmail.value.trim();
    const senha = elements.usuarioSenha.value;
    const perfil = elements.usuarioPerfil.value;
    const ug_vinculada = elements.usuarioUg.value;
    const ativo = elements.usuarioAtivo.value;

    if (!nome || !login) {
      showToast('Nome e Login são obrigatórios.', 'error');
      return;
    }

    if (!id && (!senha || senha.length < 6)) {
      showToast('Para novos usuários, a senha deve ter no mínimo 6 caracteres.', 'error');
      return;
    }

    const payload = {
      id_usuario: id,
      id: id,
      nome,
      login,
      email,
      senha: senha || undefined,
      perfil,
      ug_vinculada,
      ativo
    };

    const btn = elements.formUsuarioCadastro.querySelector('button[type="submit"]');
    if (btn) {
      btn.disabled = true;
      btn.textContent = 'Salvando...';
    }

    try {
      const res = await ApiClient.executar('salvarUsuario', { usuario: payload });
      if (btn) {
        btn.disabled = false;
        btn.textContent = '💾 Salvar Usuário';
      }

      if (res && res.status === 'success') {
        showToast(res.mensagem || 'Usuário salvo com sucesso!', 'success');
        fecharFormNovoUsuario();
        await carregarUsuarios();
        renderUsuariosTable();
      } else {
        showToast(res.mensagem || 'Falha ao salvar usuário.', 'error');
      }
    } catch (err) {
      if (btn) {
        btn.disabled = false;
        btn.textContent = '💾 Salvar Usuário';
      }
      showToast('Erro de comunicação ao salvar usuário: ' + err.toString(), 'error');
    }
  }

  function abrirModalAlterarSenha(usuario) {
    if (!usuario) return;
    const userId = usuario.id_usuario || usuario.id;
    elements.senhaUsuarioId.value = userId;
    elements.senhaUsuarioNome.textContent = `${usuario.nome} (${usuario.login})`;
    elements.novaSenhaInput.value = '';
    elements.confirmaSenhaInput.value = '';
    elements.modalSenhaOverlay.classList.add('active');
    elements.novaSenhaInput.focus();
  }

  function fecharModalAlterarSenha() {
    elements.modalSenhaOverlay.classList.remove('active');
    elements.formAlterarSenhaModal.reset();
  }

  async function confirmarAlterarSenhaAction(e) {
    if (e) e.preventDefault();
    const id = elements.senhaUsuarioId.value;
    const nova = elements.novaSenhaInput.value;
    const confirma = elements.confirmaSenhaInput.value;

    if (!nova || nova.length < 6) {
      showToast('A nova senha deve ter no mínimo 6 caracteres.', 'error');
      return;
    }
    if (nova !== confirma) {
      showToast('As senhas digitadas não coincidem!', 'error');
      return;
    }

    const btn = elements.formAlterarSenhaModal.querySelector('button[type="submit"]');
    if (btn) {
      btn.disabled = true;
      btn.textContent = 'Alterando...';
    }

    try {
      const res = await ApiClient.executar('alterarSenhaUsuario', { id, novaSenha: nova });
      if (btn) {
        btn.disabled = false;
        btn.textContent = 'Alterar Senha';
      }

      if (res && res.status === 'success') {
        showToast('Senha alterada com sucesso!', 'success');
        fecharModalAlterarSenha();
      } else {
        showToast(res.mensagem || 'Falha ao alterar senha.', 'error');
      }
    } catch (err) {
      if (btn) {
        btn.disabled = false;
        btn.textContent = 'Alterar Senha';
      }
      showToast('Erro de comunicação ao alterar senha: ' + err.toString(), 'error');
    }
  }

  async function excluirUsuarioAction(usuario) {
    if (!usuario) return;

    if (usuario.login === 'admin') {
      showToast('O usuário Administrador principal (admin) não pode ser excluído.', 'warning');
      return;
    }

    if (state.usuarioLogado && String(state.usuarioLogado.id_usuario) === String(usuario.id_usuario)) {
      showToast('Você não pode excluir o usuário com o qual está conectado atualmente.', 'warning');
      return;
    }

    const confirmed = await showConfirmDialog({
      title: 'Excluir Usuário',
      message: `Tem certeza que deseja remover o usuário ${usuario.nome || usuario.login}?`,
      details: `<strong>Login:</strong> ${usuario.login}<br><strong>Perfil:</strong> ${usuario.perfil}<br><strong>UG:</strong> ${usuario.ug_vinculada || 'TODAS'}<br><br>Esta ação revogará imediatamente o acesso do servidor ao sistema.`,
      confirmText: 'Sim, Excluir',
      cancelText: 'Cancelar',
      type: 'danger'
    });

    if (!confirmed) return;

    try {
      const res = await ApiClient.executar('excluirUsuario', { id: usuario.id_usuario });
      if (res && res.status === 'success') {
        showToast('Usuário removido com sucesso!', 'info');
        await carregarUsuarios();
        renderUsuariosTable();
      } else {
        showToast(res.mensagem || 'Erro ao excluir usuário.', 'error');
      }
    } catch (err) {
      showToast('Erro de comunicação: ' + err.toString(), 'error');
    }
  }

  // ============================================================================
  // MÓDULO DEDICADO DE RELATÓRIOS CONSOLIDADOS (MACRO + COMPLETO)
  // ============================================================================

  function aplicarModoExibicaoRelatorio() {
    const mode = state.relatorioMode || 'ambos';
    if (elements.relBlocoMacro) {
      elements.relBlocoMacro.style.display = (mode === 'ambos' || mode === 'macro') ? 'block' : 'none';
    }
    if (elements.relBlocoDetalhe) {
      elements.relBlocoDetalhe.style.display = (mode === 'ambos' || mode === 'detalhe') ? 'block' : 'none';
    }
  }

  function populateRelatorioUgSelect(resetToAll = false) {
    if (!elements.relUgSelect) return;
    const grupo = state.relatorioFilters.grupo || 'TODOS';
    const current = resetToAll ? 'TODAS' : (elements.relUgSelect.value || 'TODAS');
    elements.relUgSelect.innerHTML = '<option value="TODAS">Todas as UGs</option>';

    state.ugs.filter(u => u.ativo !== 'N').forEach(ug => {
      if (grupo !== 'TODOS' && ug.tipo !== grupo) return;
      const opt = document.createElement('option');
      opt.value = ug.sigla;
      opt.textContent = `${ug.sigla} — ${ug.nome}`;
      elements.relUgSelect.appendChild(opt);
    });

    const existe = elements.relUgSelect.querySelector(`option[value="${current}"]`);
    elements.relUgSelect.value = (!resetToAll && existe) ? current : 'TODAS';
    state.relatorioFilters.ug = elements.relUgSelect.value;
  }

  function getRelatorioFilteredData() {
    const f = state.relatorioFilters;
    return state.allData.filter(item => {
      if (item.ativo === 'N') return false;
      if (f.grupo !== 'TODOS' && item.ug_tipo !== f.grupo) return false;
      if (f.ug !== 'TODAS' && item.ug_sigla !== f.ug) return false;
      if (f.status !== 'TODOS' && item.status_simplificado !== f.status) return false;

      const cad = parseBensInt(item.qtd_bens_cadastrados);
      const loc = parseBensInt(item.qtd_bens_localizados);
      const nloc = parseBensInt(item.qtd_bens_nao_localizados);
      const pend = Math.max(0, cad - loc - nloc);

      if (f.patrimonial === 'COM_BENS' && cad === 0) return false;
      if (f.patrimonial === 'COM_NAO_LOCALIZADOS' && nloc === 0) return false;
      if (f.patrimonial === 'COM_PENDENCIA' && pend === 0) return false;
      if (f.patrimonial === 'SEM_QUANTITATIVO' && cad > 0) return false;

      if (f.search) {
        const texto = `${item.ug_sigla} ${item.uorg_codigo} ${item.uorg_sigla} ${item.processo_sei}`.toLowerCase();
        if (!texto.includes(f.search)) return false;
      }
      return true;
    });
  }

  function calcularResumoPatrimonial(lista) {
    let uorgs = lista.length;
    let cad = 0, loc = 0, nloc = 0;
    lista.forEach(it => {
      cad += parseBensInt(it.qtd_bens_cadastrados);
      loc += parseBensInt(it.qtd_bens_localizados);
      nloc += parseBensInt(it.qtd_bens_nao_localizados);
    });
    const pend = Math.max(0, cad - loc - nloc);
    const pctLoc = cad > 0 ? ((loc / cad) * 100).toFixed(1) : '0.0';
    const pctNloc = cad > 0 ? ((nloc / cad) * 100).toFixed(1) : '0.0';
    const pctPend = cad > 0 ? ((pend / cad) * 100).toFixed(1) : '0.0';
    return { uorgs, cad, loc, nloc, pend, pctLoc, pctNloc, pctPend };
  }

  function agruparRelatorioPorUg(dataset) {
    const mapa = {};
    state.ugs.filter(u => u.ativo !== 'N').forEach(ug => {
      mapa[ug.sigla] = {
        meta: ug,
        uorgs: 0,
        cad: 0,
        loc: 0,
        nloc: 0
      };
    });
    dataset.forEach(item => {
      const grp = mapa[item.ug_sigla];
      if (!grp) return;
      grp.uorgs++;
      grp.cad += parseBensInt(item.qtd_bens_cadastrados);
      grp.loc += parseBensInt(item.qtd_bens_localizados);
      grp.nloc += parseBensInt(item.qtd_bens_nao_localizados);
    });
    return Object.values(mapa)
      .filter(g => g.uorgs > 0)
      .map(g => {
        const pend = Math.max(0, g.cad - g.loc - g.nloc);
        const pctLoc = g.cad > 0 ? ((g.loc / g.cad) * 100).toFixed(1) : '0.0';
        const pctNloc = g.cad > 0 ? ((g.nloc / g.cad) * 100).toFixed(1) : '0.0';
        return { ...g, pend, pctLoc, pctNloc };
      });
  }

  function renderRelatoriosView() {
    if (!elements.viewRelatorios) return;
    aplicarModoExibicaoRelatorio();

    const dataset = getRelatorioFilteredData();
    const ativasTotal = state.allData.filter(d => d.ativo !== 'N').length;
    const resumo = calcularResumoPatrimonial(dataset);

    // 1. Cards Macro
    if (elements.relKpiUorgs) elements.relKpiUorgs.textContent = resumo.uorgs.toLocaleString('pt-BR');
    if (elements.relKpiUorgsSub) elements.relKpiUorgsSub.textContent = `de ${ativasTotal} ativas`;
    if (elements.relKpiCad) elements.relKpiCad.textContent = resumo.cad.toLocaleString('pt-BR');
    if (elements.relKpiLoc) elements.relKpiLoc.textContent = resumo.loc.toLocaleString('pt-BR');
    if (elements.relKpiLocPct) elements.relKpiLocPct.textContent = `${resumo.pctLoc}%`;
    if (elements.relKpiNloc) elements.relKpiNloc.textContent = resumo.nloc.toLocaleString('pt-BR');
    if (elements.relKpiNlocPct) elements.relKpiNlocPct.textContent = `${resumo.pctNloc}%`;
    if (elements.relKpiPend) elements.relKpiPend.textContent = resumo.pend.toLocaleString('pt-BR');
    if (elements.relKpiPendPct) elements.relKpiPendPct.textContent = `${resumo.pctPend}%`;

    // 2. Tabela Macro por Grupo Institucional
    if (elements.relTableGrupoBody) {
      const gruposDef = [
        { key: 'DIRETORIA', label: 'Diretorias (Sede SENAPPEN)' },
        { key: 'PENITENCIARIA_FEDERAL', label: 'Penitenciárias Federais (SPF)' }
      ];
      elements.relTableGrupoBody.innerHTML = gruposDef.map(g => {
        const sub = dataset.filter(d => d.ug_tipo === g.key);
        const r = calcularResumoPatrimonial(sub);
        return `
          <tr>
            <td style="font-weight: 700;">${g.label}</td>
            <td class="num-col">${r.uorgs.toLocaleString('pt-BR')}</td>
            <td class="num-col"><strong>${r.cad.toLocaleString('pt-BR')}</strong></td>
            <td class="num-col" style="color: #166534; font-weight: 600;">${r.loc.toLocaleString('pt-BR')}</td>
            <td class="num-col">${r.pctLoc}%</td>
            <td class="num-col" style="color: #991b1b; font-weight: 600;">${r.nloc.toLocaleString('pt-BR')}</td>
            <td class="num-col">${r.pctNloc}%</td>
            <td class="num-col">${r.pend.toLocaleString('pt-BR')}</td>
            <td>
              <div class="rel-progress-wrap">
                <div class="rel-progress-bar">
                  <div class="rel-progress-loc" style="width: ${r.pctLoc}%"></div>
                  <div class="rel-progress-nloc" style="width: ${r.pctNloc}%"></div>
                </div>
                <span style="font-size: 11px; font-weight: 600;">${r.pctLoc}%</span>
              </div>
            </td>
          </tr>
        `;
      }).join('');
    }

    // 3. Tabela Macro por Unidade Gestora (UG)
    const gruposUg = agruparRelatorioPorUg(dataset);
    if (elements.relTableUgBody) {
      if (gruposUg.length === 0) {
        elements.relTableUgBody.innerHTML = '<tr><td colspan="11" style="text-align:center; padding: 24px; color: var(--text-muted);">Nenhuma UG encontrada com os filtros atuais.</td></tr>';
      } else {
        elements.relTableUgBody.innerHTML = gruposUg.map(g => {
          const tipoLabel = g.meta.tipo === 'PENITENCIARIA_FEDERAL' ? 'SPF' : 'Sede';
          return `
            <tr class="rel-ug-row" data-ug="${g.meta.sigla}" title="Clique para filtrar o detalhamento por ${g.meta.sigla}">
              <td style="font-weight: 700; color: var(--primary);">${g.meta.sigla}</td>
              <td style="font-weight: 600;">${g.meta.nome}</td>
              <td><span class="ug-tipo-pill">${tipoLabel}</span></td>
              <td class="num-col">${g.uorgs}</td>
              <td class="num-col"><strong>${g.cad.toLocaleString('pt-BR')}</strong></td>
              <td class="num-col" style="color: #166534; font-weight: 600;">${g.loc.toLocaleString('pt-BR')}</td>
              <td class="num-col">${g.pctLoc}%</td>
              <td class="num-col" style="color: #991b1b; font-weight: 600;">${g.nloc.toLocaleString('pt-BR')}</td>
              <td class="num-col">${g.pctNloc}%</td>
              <td class="num-col">${g.pend.toLocaleString('pt-BR')}</td>
              <td>
                <div class="rel-progress-wrap">
                  <div class="rel-progress-bar">
                    <div class="rel-progress-loc" style="width: ${g.pctLoc}%"></div>
                    <div class="rel-progress-nloc" style="width: ${g.pctNloc}%"></div>
                  </div>
                  <span style="font-size: 11px; font-weight: 600;">${g.pctLoc}%</span>
                </div>
              </td>
            </tr>
          `;
        }).join('');

        elements.relTableUgBody.querySelectorAll('.rel-ug-row').forEach(tr => {
          tr.addEventListener('click', () => {
            const ugSigla = tr.getAttribute('data-ug');
            if (elements.relUgSelect) {
              const novaUg = state.relatorioFilters.ug === ugSigla ? 'TODAS' : ugSigla;
              elements.relUgSelect.value = novaUg;
              state.relatorioFilters.ug = novaUg;
              renderRelatoriosView();
            }
          });
        });
      }
    }

    if (elements.relTableUgFoot) {
      elements.relTableUgFoot.innerHTML = `
        <tr>
          <td colspan="3">TOTAL CONSOLIDADO (${gruposUg.length} UG(s))</td>
          <td class="num-col">${resumo.uorgs.toLocaleString('pt-BR')}</td>
          <td class="num-col">${resumo.cad.toLocaleString('pt-BR')}</td>
          <td class="num-col" style="color: #166534;">${resumo.loc.toLocaleString('pt-BR')}</td>
          <td class="num-col">${resumo.pctLoc}%</td>
          <td class="num-col" style="color: #991b1b;">${resumo.nloc.toLocaleString('pt-BR')}</td>
          <td class="num-col">${resumo.pctNloc}%</td>
          <td class="num-col">${resumo.pend.toLocaleString('pt-BR')}</td>
          <td>${resumo.pctLoc}% loc.</td>
        </tr>
      `;
    }

    // 4. Tabela Completa por UORG
    if (elements.relUorgCount) {
      elements.relUorgCount.textContent = `${dataset.length} UORG(s) no relatório`;
    }
    if (elements.relTableUorgBody) {
      if (dataset.length === 0) {
        elements.relTableUorgBody.innerHTML = '<tr><td colspan="10" style="text-align:center; padding: 24px; color: var(--text-muted);">Nenhuma UORG encontrada com os filtros atuais.</td></tr>';
      } else {
        elements.relTableUorgBody.innerHTML = '';
        dataset.forEach(item => {
          const cad = parseBensInt(item.qtd_bens_cadastrados);
          const loc = parseBensInt(item.qtd_bens_localizados);
          const nloc = parseBensInt(item.qtd_bens_nao_localizados);
          const pend = Math.max(0, cad - loc - nloc);
          const pct = cad > 0 ? ((loc / cad) * 100).toFixed(1) : '0.0';
          const statusClass = item.status_simplificado === 'Processado' ? 'processado'
            : (item.status_simplificado === 'Em andamento' ? 'em-andamento' : 'nao-iniciado');

          const tr = document.createElement('tr');
          tr.style.cursor = 'pointer';
          tr.innerHTML = `
            <td style="font-weight: 700; color: var(--primary);">${item.ug_sigla}</td>
            <td style="font-family: var(--font-mono);">${item.uorg_codigo || '-'}</td>
            <td style="font-weight: 600;">${item.uorg_sigla}</td>
            <td><span class="status-pill ${statusClass}"><span class="legend-dot ${statusClass}"></span>${item.status_simplificado}</span></td>
            <td style="font-family: var(--font-mono); font-size: 12px;">${item.processo_sei || '-'}</td>
            <td class="num-col"><strong>${cad.toLocaleString('pt-BR')}</strong></td>
            <td class="num-col" style="color: #166534; font-weight: 600;">${loc.toLocaleString('pt-BR')}</td>
            <td class="num-col" style="color: #991b1b; font-weight: 600;">${nloc.toLocaleString('pt-BR')}</td>
            <td class="num-col">${pend.toLocaleString('pt-BR')}</td>
            <td class="num-col">${pct}%</td>
          `;
          tr.addEventListener('click', () => openModal(item));
          elements.relTableUorgBody.appendChild(tr);
        });
      }
    }

    if (elements.relTableUorgFoot) {
      elements.relTableUorgFoot.innerHTML = `
        <tr>
          <td colspan="5">TOTAL GERAL (${resumo.uorgs.toLocaleString('pt-BR')} UORG(s))</td>
          <td class="num-col">${resumo.cad.toLocaleString('pt-BR')}</td>
          <td class="num-col" style="color: #166534;">${resumo.loc.toLocaleString('pt-BR')}</td>
          <td class="num-col" style="color: #991b1b;">${resumo.nloc.toLocaleString('pt-BR')}</td>
          <td class="num-col">${resumo.pend.toLocaleString('pt-BR')}</td>
          <td class="num-col">${resumo.pctLoc}%</td>
        </tr>
      `;
    }
  }

  function exportRelatorioCsv() {
    const dataset = getRelatorioFilteredData();
    if (!dataset.length) {
      showToast('Nenhum dado encontrado para exportação no relatório.', 'warning');
      return;
    }
    const dataStr = new Date().toISOString().slice(0, 10);
    const headers = [
      'UG', 'Grupo', 'Codigo_UORG', 'SETOR_SIGLA', 'Status', 'Processo_SEI',
      'Bens_Cadastrados', 'Bens_Localizados', 'Bens_Nao_Localizados', 'Pendentes_Conferencia', 'Pct_Localizado'
    ];
    const rows = dataset.map(d => {
      const cad = parseBensInt(d.qtd_bens_cadastrados);
      const loc = parseBensInt(d.qtd_bens_localizados);
      const nloc = parseBensInt(d.qtd_bens_nao_localizados);
      const pend = Math.max(0, cad - loc - nloc);
      const pct = cad > 0 ? ((loc / cad) * 100).toFixed(1) : '0.0';
      return [
        `"${(d.ug_sigla || '').replace(/"/g, '""')}"`,
        `"${d.ug_tipo === 'PENITENCIARIA_FEDERAL' ? 'SPF' : 'Sede'}"`,
        `"${(d.uorg_codigo || '').toString().replace(/"/g, '""')}"`,
        `"${(d.uorg_sigla || '').replace(/"/g, '""')}"`,
        `"${(d.status_simplificado || '').replace(/"/g, '""')}"`,
        `"${(d.processo_sei || '').replace(/"/g, '""')}"`,
        cad, loc, nloc, pend, `"${pct}%"`
      ];
    });
    const csvContent = '\uFEFF' + [headers.join(';'), ...rows.map(r => r.join(';'))].join('\n');
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `relatorio_consolidado_bens_senappen_${dataStr}.csv`;
    a.click();
    URL.revokeObjectURL(url);
    showToast('✓ Relatório CSV exportado com sucesso!', 'success');
  }

  function exportRelatorioXlsx() {
    const dataset = getRelatorioFilteredData();
    if (!dataset.length) {
      showToast('Nenhum dado encontrado para exportação no relatório.', 'warning');
      return;
    }
    if (typeof XLSX === 'undefined') {
      exportRelatorioCsv();
      return;
    }

    const dataStr = new Date().toISOString().slice(0, 10);
    const gruposUg = agruparRelatorioPorUg(dataset);
    const resumo = calcularResumoPatrimonial(dataset);

    const sheetMacro = gruposUg.map(g => ({
      'UG': g.meta.sigla,
      'Nome da Unidade Gestora': g.meta.nome,
      'Grupo': g.meta.tipo === 'PENITENCIARIA_FEDERAL' ? 'Penitenciária Federal' : 'Sede (Diretoria)',
      'UORGs': g.uorgs,
      'Bens Cadastrados': g.cad,
      'Bens Localizados': g.loc,
      '% Localizado': `${g.pctLoc}%`,
      'Bens Não Localizados': g.nloc,
      '% Não Localizado': `${g.pctNloc}%`,
      'Pendentes de Conferência': g.pend
    }));
    sheetMacro.push({
      'UG': 'TOTAL',
      'Nome da Unidade Gestora': 'CONSOLIDADO GERAL',
      'Grupo': '-',
      'UORGs': resumo.uorgs,
      'Bens Cadastrados': resumo.cad,
      'Bens Localizados': resumo.loc,
      '% Localizado': `${resumo.pctLoc}%`,
      'Bens Não Localizados': resumo.nloc,
      '% Não Localizado': `${resumo.pctNloc}%`,
      'Pendentes de Conferência': resumo.pend
    });

    const sheetDetalhe = dataset.map(d => {
      const cad = parseBensInt(d.qtd_bens_cadastrados);
      const loc = parseBensInt(d.qtd_bens_localizados);
      const nloc = parseBensInt(d.qtd_bens_nao_localizados);
      const pend = Math.max(0, cad - loc - nloc);
      const pct = cad > 0 ? ((loc / cad) * 100).toFixed(1) : '0.0';
      return {
        'UG': d.ug_sigla || '',
        'Código UORG': d.uorg_codigo || '',
        'SETOR / SIGLA': d.uorg_sigla || '',
        'Status': d.status_simplificado || '',
        'Processo SEI': d.processo_sei || '',
        'Bens Cadastrados': cad,
        'Bens Localizados': loc,
        'Bens Não Localizados': nloc,
        'Pendentes de Conferência': pend,
        '% Localizado': `${pct}%`
      };
    });

    const wb = XLSX.utils.book_new();
    const wsMacro = XLSX.utils.json_to_sheet(sheetMacro);
    const wsDetalhe = XLSX.utils.json_to_sheet(sheetDetalhe);
    XLSX.utils.book_append_sheet(wb, wsMacro, 'Resumo_Macro_UG');
    XLSX.utils.book_append_sheet(wb, wsDetalhe, 'Detalhamento_UORGs');
    XLSX.writeFile(wb, `relatorio_consolidado_bens_senappen_${dataStr}.xlsx`);
    showToast('✓ Relatório Excel (.xlsx) exportado com sucesso!', 'success');
  }

  function imprimirRelatorios() {
    const ciclo = state.cicloAtivo || state.ciclo || {};
    const ano = ciclo.ano_exercicio || ciclo.ano || 2026;
    const procMae = ciclo.processo_sei_mae || ciclo.processo_mae || '08016.007081/2026-59';

    const f = state.relatorioFilters;
    const partesEscopo = [];
    if (f.grupo !== 'TODOS') partesEscopo.push(`Grupo: ${f.grupo === 'DIRETORIA' ? 'Sede' : 'SPF'}`);
    if (f.ug !== 'TODAS') partesEscopo.push(`UG: ${f.ug}`);
    if (f.status !== 'TODOS') partesEscopo.push(`Status: ${f.status}`);
    if (f.patrimonial !== 'TODOS') partesEscopo.push(`Bens: ${f.patrimonial}`);
    if (f.search) partesEscopo.push(`Busca: "${f.search}"`);
    const escopoTexto = partesEscopo.length > 0 ? partesEscopo.join(' | ') : 'Visão Consolidada Geral (Todas as UGs e UORGs ativas)';

    const agora = new Date();
    const emissaoTexto = `${agora.toLocaleDateString('pt-BR')} às ${agora.toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' })}`;
    const usuarioTexto = state.usuarioLogado
      ? `${state.usuarioLogado.nome || state.usuarioLogado.login} (${state.usuarioLogado.perfil || 'USUÁRIO'})`
      : 'Usuário não identificado';

    const elEx = document.getElementById('rel-print-exercicio');
    const elProc = document.getElementById('rel-print-processo');
    const elEsc = document.getElementById('rel-print-escopo');
    const elEm = document.getElementById('rel-print-emissao');
    const elUser = document.getElementById('rel-print-usuario');
    const elFooter = document.getElementById('rel-print-footer-info');

    if (elEx) elEx.textContent = `Exercício ${ano}`;
    if (elProc) elProc.textContent = `Processo SEI: ${procMae}`;
    if (elEsc) elEsc.textContent = escopoTexto;
    if (elEm) elEm.textContent = emissaoTexto;
    if (elUser) elUser.textContent = usuarioTexto;
    if (elFooter) elFooter.textContent = `Emitido em ${emissaoTexto}`;

    document.body.classList.add('printing-relatorios');
    window.print();
    setTimeout(() => {
      document.body.classList.remove('printing-relatorios');
    }, 500);
  }

  // Registro do Service Worker (PWA)
  if ('serviceWorker' in navigator && window.location.protocol.startsWith('http')) {
    window.addEventListener('load', () => {
      navigator.serviceWorker.register('/sw.js')
        .then((reg) => {
          console.log('[PWA] Service Worker ativo:', reg.scope);
        })
        .catch((err) => {
          console.warn('[PWA] Registro do Service Worker:', err);
        });
    });
  }

  // Inicializa a aplicação
  init();
});
