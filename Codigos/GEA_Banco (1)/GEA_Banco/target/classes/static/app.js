const telas = [

  "telaInicial",

  "telaCadastro",

  "telaCadastroSucesso",

  "telaLogin",

  "telaRecuperarSenha",

  "telaOrganizador",

  "telaAdministrador",

  "telaEventos",

  "telaComites",

  "telaAtleticas",

  "telaEditais",

  "telaIngressos",

  "telaContato",

  "telaMinhasInscricoes",

  "telaCertificados",

  "telaDetalhe",

  "telaInscricao",

  "telaSucesso"

];



let eventos = [];

let eventoSelecionado = null;

let usuarioAtual = null;

let eventoEditandoId = null;



function mostrarTela(id) {

  telas.forEach(tela => {

    const el = document.getElementById(tela);

    if (el) el.classList.toggle("hidden", tela !== id);

  });



  window.scrollTo({ top: 0, behavior: "smooth" });

}



function atualizarCabecalho() {

  const logado = Boolean(usuarioAtual);

  const perfil = usuarioAtual?.perfil || "";

  const areaRestrita = perfil === "ORGANIZADOR" || perfil === "ADMIN";



  document.getElementById("btnEntrar").classList.toggle("hidden", logado);

  document.getElementById("accountMenu").classList.toggle("hidden", !logado);

  document.querySelector(".topbar nav").classList.toggle("hidden", areaRestrita);

  document.getElementById("navInscricoes").classList.toggle("hidden", !logado || perfil !== "ACADEMICO");

  document.getElementById("navCertificados").classList.toggle("hidden", !logado || perfil !== "ACADEMICO");



  const greeting = document.getElementById("usuarioLogado");

  greeting.classList.toggle("hidden", !logado);

  greeting.classList.toggle("role-greeting", areaRestrita);

  greeting.textContent = !logado ? "" : perfil === "ORGANIZADOR" ? "📋 Olá, organizador" : perfil === "ADMIN" ? "🔐 Olá, administrador" : `Olá, ${usuarioAtual.nome}`;



  const voltarPainel = document.getElementById("btnVoltarPainelOrganizador");

  if (voltarPainel) voltarPainel.classList.toggle("hidden", perfil !== "ORGANIZADOR");

  const botaoInscricao = document.getElementById("btnInscrever");

  if (botaoInscricao) botaoInscricao.classList.toggle("hidden", areaRestrita);



  document.getElementById("btnAccountMenu").textContent = logado

      ? (usuarioAtual.nome || "B").trim().charAt(0).toLocaleUpperCase("pt-BR")

      : "B";



  fecharMenuConta();

}



async function apiFetch(url, options = {}) {

  const response = await fetch(url, {

    credentials: "same-origin",

    ...options,

    headers: { ...(options.headers || {}) }

  });



  const data = await response.json().catch(() => ({}));



  if (!response.ok) {

    const error = new Error(data.mensagem || "Não foi possível concluir a solicitação.");

    error.status = response.status;

    throw error;

  }



  return data;

}



async function verificarSessao() {

  try {

    usuarioAtual = await apiFetch("/api/auth/me");

    atualizarCabecalho();

    direcionarPorPerfil();

  } catch {

    usuarioAtual = null;

    atualizarCabecalho();

    mostrarTela("telaInicial");

  }

}



async function cadastrarUsuario(event) {

  event.preventDefault();



  const erro = document.getElementById("erroCadastro");

  erro.textContent = "";



  const nome = document.getElementById("cadNome").value.trim();

  const email = document.getElementById("cadEmail").value.trim();

  const senha = document.getElementById("cadSenha").value;

  const confirmarSenha = document.getElementById("cadConfirmarSenha").value;



  if (!nome || !email || !senha || !confirmarSenha) {

    erro.textContent = "Preencha todos os campos.";

    return;

  }



  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {

    erro.textContent = "Informe um e-mail válido.";

    return;

  }



  if (senha.length < 6) {

    erro.textContent = "A senha deve ter pelo menos 6 caracteres.";

    return;

  }



  if (senha !== confirmarSenha) {

    erro.textContent = "A senha e a confirmação não são iguais.";

    return;

  }



  const botao = document.querySelector('#formCadastro button[type="submit"]');

  botao.disabled = true;

  botao.textContent = "Cadastrando...";



  try {

    await apiFetch("/api/auth/register", {

      method: "POST",

      headers: { "Content-Type": "application/json" },

      body: JSON.stringify({ nome, email, senha, confirmarSenha })

    });



    document.getElementById("formCadastro").reset();

    mostrarTela("telaCadastroSucesso");

  } catch (e) {

    erro.textContent = e.message;



    if (e.status === 400 || e.status === 409) {

      setTimeout(() => {

        if (!document.getElementById("telaCadastro").classList.contains("hidden")) {

          document.getElementById("formCadastro").reset();

          mostrarTela("telaInicial");

        }

      }, 2200);

    }

  } finally {

    botao.disabled = false;

    botao.textContent = "Cadastrar";

  }

}



async function entrarUsuario(event) {

  event.preventDefault();



  const erro = document.getElementById("erroLogin");

  erro.textContent = "";



  const email = document.getElementById("loginEmail").value.trim();

  const senha = document.getElementById("loginSenha").value;



  if (!email || !senha) {

    erro.textContent = "Informe seu e-mail e sua senha.";

    return;

  }



  const botao = document.querySelector('#formLogin button[type="submit"]');

  botao.disabled = true;

  botao.textContent = "Entrando...";



  try {

    const dados = await apiFetch("/api/auth/login", {

      method: "POST",

      headers: { "Content-Type": "application/json" },

      body: JSON.stringify({ email, senha, perfil: document.getElementById("loginPerfil").value })

    });



    usuarioAtual = { nome: dados.nome, email: dados.email || email, perfil: dados.perfil };

    atualizarCabecalho();

    document.getElementById("formLogin").reset();

    direcionarPorPerfil();

  } catch (e) {

    erro.textContent = e.message;

  } finally {

    botao.disabled = false;

    botao.textContent = "Entrar";

  }

}



function abrirLoginPerfil(perfil) {

  document.getElementById("loginPerfil").value = perfil;

  const nomes = { ACADEMICO: "Acadêmico", ORGANIZADOR: "Organizador", ADMIN: "Administrador" };

  document.getElementById("tituloLogin").textContent = `Entrar como ${nomes[perfil]}`;

  document.getElementById("subtituloLogin").textContent = `Acesse sua conta de ${nomes[perfil].toLowerCase()} com e-mail e senha.`;

  document.getElementById("linkCadastroContainer").classList.toggle("hidden", perfil !== "ACADEMICO");



// A recuperação de senha é exclusiva da conta acadêmica.

  const linkRecuperacao = document.getElementById("linkEsqueciSenha");

  if (linkRecuperacao?.parentElement) {

    linkRecuperacao.parentElement.classList.toggle("hidden", perfil !== "ACADEMICO");

  }

  mostrarTela("telaLogin");

}



function limparFormularioEventoGestao() {

  const formulario = document.getElementById("formEventoGestao");

  if (!formulario) return;

  formulario.reset();

  eventoEditandoId = null;

  const botao = formulario.querySelector('button[type="submit"]');

  if (botao) botao.textContent = "Salvar evento";

  const erro = document.getElementById("erroEventoGestao");

  if (erro) erro.textContent = "";

}



function limparFormulariosAoTrocarPerfil() {

  ["telaOrganizador", "telaAdministrador", "telaEventos", "telaMinhasInscricoes", "telaInscricao"].forEach(id => {

    const tela = document.getElementById(id);

    if (tela) tela.querySelectorAll("form").forEach(form => form.reset());

  });

  limparFormularioEventoGestao();

  const erroProgramacao = document.getElementById("erroProgramacao");

  if (erroProgramacao) erroProgramacao.textContent = "";

  const listaProgramacao = document.getElementById("listaProgramacao");

  if (listaProgramacao) listaProgramacao.innerHTML = "";

}



function direcionarPorPerfil() {

  limparFormulariosAoTrocarPerfil();

  const perfil = usuarioAtual?.perfil || "ACADEMICO";

  if (perfil === "ADMIN") { mostrarTela("telaAdministrador"); carregarPainelAdmin(); }

  else if (perfil === "ORGANIZADOR") { mostrarTela("telaOrganizador"); carregarPainelGestao(); }

  else { mostrarTela("telaEventos"); carregarEventos(); }

}



async function solicitarRecuperacao(event) {

  event.preventDefault();

  const erro = document.getElementById("erroRecuperacao"); const sucesso = document.getElementById("sucessoRecuperacao");

  erro.textContent = ""; sucesso.textContent = "";

  try { const r = await apiFetch("/api/auth/esqueci-senha", { method: "POST", headers: {"Content-Type":"application/json"}, body: JSON.stringify({email:document.getElementById("recuperarEmail").value.trim()}) }); sucesso.textContent = r.mensagem; }

  catch(e) { erro.textContent = e.message; }

}

async function redefinirSenha(event) {

  event.preventDefault(); const erro=document.getElementById("erroRedefinir"); erro.textContent="";

  try { const r=await apiFetch("/api/auth/redefinir-senha",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({token:document.getElementById("codigoRecuperacao").value.trim(),senha:document.getElementById("novaSenha").value})}); alert(r.mensagem); document.getElementById("formRedefinirSenha").reset(); mostrarTela("telaLogin"); }

  catch(e){erro.textContent=e.message;}

}



async function carregarPainelGestao() {

  try {

    const [lista, inscritos] = await Promise.all([apiFetch("/api/eventos"), apiFetch("/api/gestao/inscricoes")]);

    eventos = lista;

    const select=document.getElementById("programacaoEvento"); select.innerHTML=lista.map(e=>`<option value="${e.id}">${escapeHtml(e.nome)}</option>`).join("");

    const eventosBox=document.getElementById("listaEventosGestao");

    eventosBox.innerHTML=lista.map(e=>`<div class="managed-event"><div><strong>${escapeHtml(e.nome)}</strong><small>${escapeHtml(e.data)} · ${escapeHtml(e.local)}</small></div><div class="registration-actions"><button class="btn btn-light btn-small" data-editar-evento="${e.id}">Editar</button><button class="btn btn-cancel btn-small" data-excluir-evento="${e.id}">Excluir</button></div></div>`).join("");

    eventosBox.querySelectorAll("[data-editar-evento]").forEach(b=>b.addEventListener("click",()=>prepararEdicaoEvento(Number(b.dataset.editarEvento))));

    eventosBox.querySelectorAll("[data-excluir-evento]").forEach(b=>b.addEventListener("click",async()=>{if(!confirm("Deseja excluir este evento da lista de eventos ativos?"))return;try{await apiFetch(`/api/eventos/${b.dataset.excluirEvento}`,{method:"DELETE"});carregarPainelGestao();}catch(e){alert(e.message);}}));

    const box=document.getElementById("listaParticipantes");

    const inscritosAtivos=inscritos.filter(i=>i.ativa);

    if(!inscritosAtivos.length){box.innerHTML='<p class="muted">Ainda não há inscrições ativas.</p>';return;}

    box.innerHTML=`<table class="management-table"><thead><tr><th>Participante</th><th>Evento</th><th>Curso</th><th>Presença</th><th>Certificado</th></tr></thead><tbody>${inscritosAtivos.map(i=>`<tr data-inscricao-row="${i.id}"><td>${escapeHtml(i.nome)}<small>${escapeHtml(i.email)}</small></td><td>${escapeHtml(i.evento)}</td><td>${escapeHtml(i.curso)}</td><td><label class="presence-control"><input type="checkbox" data-presenca="${i.id}" ${i.presente?'checked':''} ${!i.ativa?'disabled':''}> Presente</label></td><td>${i.certificado?`<span class="status-pill status-active">${escapeHtml(i.certificado)}</span>`:`<button class="btn btn-light btn-small" data-certificado="${i.id}" ${!i.presente?'disabled':''}>Emitir</button>`}</td></tr>`).join("")}</tbody></table>`;

    box.querySelectorAll("[data-presenca]").forEach(el=>el.addEventListener("change",async()=>{try{await apiFetch(`/api/gestao/inscricoes/${el.dataset.presenca}/presenca`,{method:"PATCH",headers:{"Content-Type":"application/json"},body:JSON.stringify({presente:el.checked})});carregarPainelGestao();}catch(e){alert(e.message);el.checked=!el.checked;}}));

    box.querySelectorAll("[data-certificado]").forEach(el=>el.addEventListener("click",async()=>{try{const r=await apiFetch(`/api/gestao/inscricoes/${el.dataset.certificado}/certificado`,{method:"POST"});alert(`Certificado registrado: ${r.codigo}`);carregarPainelGestao();}catch(e){alert(e.message);}}));

    carregarProgramacao();

  } catch(e) { document.getElementById("listaParticipantes").textContent=e.message; }

}

function escapeHtml(v){return String(v??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));}



// Sincroniza a lista do organizador para que cancelamentos feitos por acadêmicos

// desapareçam sem exigir que o organizador atualize a página manualmente.

async function sincronizarInscricoesAtivas() {

  const tela = document.getElementById("telaOrganizador");

  if (usuarioAtual?.perfil !== "ORGANIZADOR" || !tela || tela.classList.contains("hidden")) return;

  try {

    const ativas = await apiFetch("/api/gestao/inscricoes");

    const idsAtivos = new Set(ativas.map(i => Number(i.id)));

    const caixa = document.getElementById("listaParticipantes");

    caixa.querySelectorAll("[data-inscricao-row]").forEach(linha => {

      if (!idsAtivos.has(Number(linha.dataset.inscricaoRow))) linha.remove();

    });

    if (!caixa.querySelector("tbody tr")) {

      caixa.innerHTML = '<p class="muted">Ainda não há inscrições ativas.</p>';

    }

  } catch (erro) {

    // A sincronização periódica não deve interromper o uso do painel.

  }

}



setInterval(sincronizarInscricoesAtivas, 5000);

function prepararEdicaoEvento(id){const e=eventos.find(x=>x.id===id);if(!e)return;eventoEditandoId=id;document.getElementById("gestaoEventoNome").value=e.nome;document.getElementById("gestaoEventoData").value=e.data;document.getElementById("gestaoEventoLocal").value=e.local;document.getElementById("gestaoEventoCategoria").value=e.categoria;document.getElementById("gestaoEventoDescricao").value=e.descricao;document.querySelector('#formEventoGestao button[type="submit"]').textContent="Salvar alterações";document.getElementById("formEventoGestao").scrollIntoView({behavior:"smooth"});}

async function salvarEventoGestao(event){

  event.preventDefault();

  const erro=document.getElementById("erroEventoGestao");

  erro.textContent="";

  const idEmEdicao=eventoEditandoId;

  const formulario=document.getElementById("formEventoGestao");

  const botao=formulario.querySelector('button[type="submit"]');

  try{

    const payload={

      nome:document.getElementById("gestaoEventoNome").value.trim(),

      data:document.getElementById("gestaoEventoData").value.trim(),

      local:document.getElementById("gestaoEventoLocal").value.trim(),

      categoria:document.getElementById("gestaoEventoCategoria").value,

      descricao:document.getElementById("gestaoEventoDescricao").value.trim()

    };

    if(botao) botao.disabled=true;

    await apiFetch(idEmEdicao?`/api/eventos/${idEmEdicao}`:"/api/eventos",{

      method:idEmEdicao?"PUT":"POST",

      headers:{"Content-Type":"application/json"},

      body:JSON.stringify(payload)

    });

    eventoEditandoId=null;

    formulario.reset();

    if(botao){botao.textContent="Salvar evento";botao.disabled=false;}

    await carregarPainelGestao();

    alert(idEmEdicao?"Alterações do evento salvas com sucesso!":"Evento cadastrado com sucesso!");

  }catch(e){

    if(botao) botao.disabled=false;

    erro.textContent=e.message;

  }

}

async function salvarProgramacao(event){event.preventDefault();const erro=document.getElementById("erroProgramacao");erro.textContent="";try{await apiFetch("/api/gestao/programacao",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({eventoId:document.getElementById("programacaoEvento").value,horario:document.getElementById("programacaoHorario").value,atividade:document.getElementById("programacaoAtividade").value,responsavel:document.getElementById("programacaoResponsavel").value})});event.target.reset();carregarProgramacao();}catch(e){erro.textContent=e.message;}}

async function carregarProgramacao(){const id=document.getElementById("programacaoEvento").value;if(!id)return;try{const itens=await apiFetch(`/api/gestao/programacao/${id}`);document.getElementById("listaProgramacao").innerHTML=itens.map(i=>`<p class="schedule-item"><strong>${escapeHtml(i.horario)}</strong> — ${escapeHtml(i.atividade)} <small>${escapeHtml(i.responsavel||"")}</small></p>`).join("")||'<p class="muted">Nenhuma atividade cadastrada.</p>';}catch(e){document.getElementById("listaProgramacao").textContent=e.message;}}

async function carregarPainelAdmin(){

  const caixa=document.getElementById("listaUsuariosAdmin");

  const caixaAcademicos=document.getElementById("listaAcademicosAdmin");

  const total=document.getElementById("totalAcademicosAdmin");



  // Cada área é carregada separadamente para que uma falha não esconda a outra.

  if(caixa) caixa.innerHTML='<p class="muted">Carregando organizadores...</p>';

  if(caixaAcademicos) caixaAcademicos.innerHTML='<p class="muted">Carregando acadêmicos...</p>';



  const carregarOrganizadores=async()=>{

    if(!caixa) return;

    try{

      const usuarios=await apiFetch("/api/auth/admin/usuarios");

      const organizadores=(Array.isArray(usuarios)?usuarios:[]).filter(u=>u.perfil==="ORGANIZADOR");

      caixa.innerHTML=`<table class="management-table admin-users-table"><thead><tr><th>Nome</th><th>E-mail</th><th>Status</th><th>Ação</th></tr></thead><tbody>${organizadores.map(u=>`<tr><td>${escapeHtml(u.nome)}</td><td>${escapeHtml(u.email)}</td><td><span class="status-pill ${u.ativo?'status-active':'status-inactive'}">${u.ativo?'Ativo':'Acesso bloqueado'}</span></td><td>${u.ativo?`<button type="button" class="btn btn-cancel btn-small" data-excluir-organizador="${u.id}">Excluir acesso</button>`:'<span class="muted">Sem acesso</span>'}</td></tr>`).join("")||'<tr><td colspan="4" class="admin-empty-state">Nenhum organizador cadastrado.</td></tr>'}</tbody></table>`;

    }catch(e){ caixa.textContent=e.message||"Não foi possível carregar os organizadores."; }

  };



  const carregarAcademicos=async()=>{

    try{

      const resumo=await apiFetch("/api/auth/admin/academicos");

      if(total) total.textContent=Number(resumo?.total||0).toLocaleString("pt-BR");

      if(!caixaAcademicos) return;

      const academicos=Array.isArray(resumo?.academicos)?resumo.academicos:[];

      caixaAcademicos.innerHTML=`<table class="management-table admin-academic-table"><thead><tr><th>Nome do acadêmico</th><th>Curso</th></tr></thead><tbody>${academicos.map(a=>`<tr><td>${escapeHtml(a.nome||"Nome não informado")}</td><td>${escapeHtml(a.curso||"Ainda não informado")}</td></tr>`).join("")||'<tr><td colspan="2" class="admin-empty-state">Nenhum acadêmico cadastrado.</td></tr>'}</tbody></table>`;

    }catch(e){

      if(total) total.textContent="—";

      if(caixaAcademicos) caixaAcademicos.textContent=e.message||"Não foi possível carregar os acadêmicos.";

    }

  };



  await Promise.all([carregarOrganizadores(),carregarAcademicos()]);

}



// Mantém a relação do painel administrativo atualizada enquanto o administrador estiver conectado.

setInterval(()=>{

  if(usuarioAtual?.perfil==="ADMIN" && !document.getElementById("telaAdministrador")?.classList.contains("hidden")) carregarPainelAdmin();

},10000);



async function promoverOrganizador(event){

  event.preventDefault();

  const formulario=event.currentTarget;

  const erro=document.getElementById("erroAdmin");

  const ok=document.getElementById("resultadoAdmin");

  const botao=formulario.querySelector('button[type="submit"]');

  erro.textContent="";ok.textContent="";

  const nome=document.getElementById("nomeOrganizador").value.trim();

  const email=document.getElementById("emailOrganizador").value.trim().toLowerCase();

  const senha=document.getElementById("senhaOrganizador").value;

  if(!nome){erro.textContent="Informe o nome completo do organizador.";return;}

  if(!email){erro.textContent="Informe o e-mail do organizador.";return;}

  if(!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)){erro.textContent="Informe um e-mail válido.";return;}

  if(senha.length<8||senha.length>72){erro.textContent="A senha deve ter entre 8 e 72 caracteres.";return;}

  if(botao){botao.disabled=true;botao.textContent="Criando acesso...";}

  try{

    const r=await apiFetch("/api/auth/admin/organizadores",{

      method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({nome:nome,email:email,senha:senha})

    });

    ok.textContent=r.mensagem||"Acesso criado com sucesso.";

    formulario.reset();

    await carregarPainelAdmin();

  }catch(e){erro.textContent=e.message;}

  finally{if(botao){botao.disabled=false;botao.textContent="Criar acesso";}}

}



async function excluirOrganizador(id){

  if(!confirm("Deseja excluir o acesso deste organizador? Ele não poderá mais entrar com o e-mail e a senha atuais."))return;

  const erro=document.getElementById("erroAdmin");

  const ok=document.getElementById("resultadoAdmin");

  erro.textContent="";ok.textContent="";

  try{

    const r=await apiFetch(`/api/auth/admin/organizadores/${id}`,{method:"DELETE"});

    ok.textContent=r.mensagem||"Acesso excluído e bloqueado.";

    await carregarPainelAdmin();

  }catch(e){erro.textContent=e.message;}

}



function alternarMenuConta() {

  const dropdown = document.getElementById("accountDropdown");

  const botao = document.getElementById("btnAccountMenu");



  const abrir = dropdown.classList.contains("hidden");



  dropdown.classList.toggle("hidden", !abrir);

  botao.setAttribute("aria-expanded", String(abrir));

}



function fecharMenuConta() {

  const dropdown = document.getElementById("accountDropdown");

  const botao = document.getElementById("btnAccountMenu");



  if (dropdown) dropdown.classList.add("hidden");

  if (botao) botao.setAttribute("aria-expanded", "false");

}



function abrirInformacoesConta() {

  if (!usuarioAtual) return;



  document.getElementById("contaNome").textContent = usuarioAtual.nome || "—";

  document.getElementById("contaEmail").textContent = usuarioAtual.email || "—";



  fecharMenuConta();

  document.getElementById("modalConta").classList.remove("hidden");

}



function fecharInformacoesConta() {

  document.getElementById("modalConta").classList.add("hidden");

}



async function sairUsuario() {

  try {

    await apiFetch("/api/auth/logout", { method: "POST" });

  } catch {}



  usuarioAtual = null;

  eventos = [];

  limparFormulariosAoTrocarPerfil();



  fecharInformacoesConta();

  atualizarCabecalho();

  mostrarTela("telaInicial");

}



async function carregarEventos() {

  const lista = document.getElementById("listaEventos");

  lista.innerHTML = '<p class="muted">Carregando eventos...</p>';



  try {

    eventos = await apiFetch("/api/eventos");

    renderizarEventos();

  } catch (erro) {

    lista.innerHTML = "";



    document.getElementById("mensagemEventos").textContent =

        erro.status === 401

            ? "Entre na sua conta para consultar os eventos."

            : "Não foi possível carregar os eventos. Confira se o servidor está em execução.";



    if (erro.status === 401) mostrarTela("telaLogin");

  }

}



function normalizarCategoria(categoria) {

  const valor = (categoria || "")

      .normalize("NFD")

      .replace(/[\u0300-\u036f]/g, "")

      .toLowerCase();



  if (valor.includes("tecnologia")) return "tecnologia";

  if (valor.includes("social")) return "social";



  return "academico";

}



function criarImagemEvento(categoria, classeExtra = "") {

  const categoriaNormalizada = normalizarCategoria(categoria);



  const moldura = document.createElement("div");

  moldura.className = `event-placeholder event-placeholder-${categoriaNormalizada} ${classeExtra}`.trim();



  const imagem = document.createElement("img");

  imagem.src = `/images/evento-${categoriaNormalizada}.svg`;

  imagem.alt = `Ilustração de evento ${categoria || "acadêmico"}`;

  imagem.loading = "lazy";



  imagem.onerror = () => {

    imagem.remove();

    moldura.classList.add("image-fallback");



    moldura.textContent =

        categoriaNormalizada === "tecnologia"

            ? "💻"

            : categoriaNormalizada === "social"

                ? "🎭"

                : "🎓";

  };



  moldura.append(imagem);

  return moldura;

}



function renderizarEventos() {

  const termo = document.getElementById("buscaEvento").value

      .trim()

      .toLocaleLowerCase("pt-BR");



  const categoria = document.getElementById("filtroCategoria").value;



  const filtrados = eventos.filter(evento =>

      evento.nome.toLocaleLowerCase("pt-BR").includes(termo) &&

      (!categoria || evento.categoria === categoria)

  );



  const lista = document.getElementById("listaEventos");

  lista.innerHTML = "";



  document.getElementById("mensagemEventos").textContent = "";



  if (!filtrados.length) {

    lista.innerHTML = '<p class="muted">Nenhum evento encontrado com esses filtros.</p>';

    return;

  }



  filtrados.forEach(evento => {

    const card = document.createElement("article");

    card.className = "event-card";



    const placeholder = criarImagemEvento(evento.categoria);



    const info = document.createElement("div");

    info.className = "event-info";



    const nome = document.createElement("h2");

    nome.textContent = evento.nome;



    const data = document.createElement("p");

    data.textContent = "▦  " + evento.data;



    const local = document.createElement("p");

    local.textContent = "⌖  " + evento.local;



    info.append(nome, data, local);



    const botao = document.createElement("button");

    botao.className = "btn btn-dark";

    botao.textContent = "Ver detalhes";

    botao.addEventListener("click", () => abrirDetalhes(evento.id));



    card.append(placeholder, info, botao);

    lista.append(card);

  });

}



async function abrirDetalhes(id) {

  try {

    eventoSelecionado = await apiFetch(`/api/eventos/${id}`);



    document.getElementById("detalheCategoria").textContent =

        eventoSelecionado.categoria.toUpperCase();



    document.getElementById("detalheNome").textContent = eventoSelecionado.nome;

    document.getElementById("detalheDescricao").textContent = eventoSelecionado.descricao;

    document.getElementById("detalheData").textContent = eventoSelecionado.data;

    document.getElementById("detalheLocal").textContent = eventoSelecionado.local;



    mostrarTela("telaDetalhe");

  } catch (erro) {

    alert(erro.message);



    if (erro.status === 401) mostrarTela("telaLogin");

  }

}



function abrirInscricao() {

  if (!eventoSelecionado) return;



  document.getElementById("eventoId").value = eventoSelecionado.id;

  document.getElementById("nomeEventoInscricao").textContent = eventoSelecionado.nome;

  document.getElementById("erroInscricao").textContent = "";



  document.getElementById("formInscricao").reset();



// Nome e e-mail pertencem à conta autenticada e não podem ser alterados na inscrição.

  document.getElementById("nome").value = usuarioAtual?.nome || "";

  document.getElementById("email").value = usuarioAtual?.email || "";



  document.getElementById("nome").readOnly = true;

  document.getElementById("email").readOnly = true;



  mostrarTela("telaInscricao");

}



async function enviarInscricao(event) {

  event.preventDefault();



  const erro = document.getElementById("erroInscricao");

  erro.textContent = "";



  const payload = {

    eventoId: Number(document.getElementById("eventoId").value),

    nome: document.getElementById("nome").value.trim(),

    email: document.getElementById("email").value.trim(),

    curso: document.getElementById("curso").value,

    turno: document.getElementById("turno").value,

    aceitouTermos: document.getElementById("aceitouTermos").checked

  };



  if (!payload.nome || !payload.email || !payload.curso || !payload.turno) {

    erro.textContent = "Preencha todos os campos antes de confirmar.";

    return;

  }



  if (

      !usuarioAtual ||

      payload.nome.trim().toLocaleLowerCase("pt-BR") !== usuarioAtual.nome.trim().toLocaleLowerCase("pt-BR") ||

      payload.email.trim().toLocaleLowerCase("pt-BR") !== usuarioAtual.email.trim().toLocaleLowerCase("pt-BR")

  ) {

    erro.textContent =

        "A inscrição deve usar o mesmo nome e e-mail cadastrados na sua conta. Não é permitido inscrever outra pessoa usando seu login.";

    return;

  }



  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(payload.email)) {

    erro.textContent = "Informe um endereço de e-mail válido.";

    return;

  }



  if (!payload.aceitouTermos) {

    erro.textContent = "Você precisa aceitar os termos e condições.";

    return;

  }



  const botao = document.querySelector('#formInscricao button[type="submit"]');

  botao.disabled = true;

  botao.textContent = "Enviando...";



  try {

    const dados = await apiFetch("/api/inscricoes", {

      method: "POST",

      headers: { "Content-Type": "application/json" },

      body: JSON.stringify(payload)

    });



    document.getElementById("mensagemSucesso").textContent =

        `Sua inscrição em "${dados.eventoNome}" foi confirmada para ${dados.email}.`;



    mostrarTela("telaSucesso");

  } catch (e) {

    erro.textContent = e.message;



    if (e.status === 401) mostrarTela("telaLogin");

  } finally {

    botao.disabled = false;

    botao.textContent = "Confirmar inscrição";

  }

}



async function carregarMinhasInscricoes() {

  const lista = document.getElementById("listaMinhasInscricoes");

  const mensagem = document.getElementById("mensagemMinhasInscricoes");



  lista.innerHTML = '<p class="muted">Carregando suas inscrições...</p>';

  mensagem.textContent = "";



  try {

    const inscricoes = await apiFetch("/api/inscricoes");

    renderizarMinhasInscricoes(inscricoes);

  } catch (erro) {

    lista.innerHTML = "";



    mensagem.textContent = erro.status === 401

        ? "Entre na sua conta para consultar suas inscrições."

        : erro.message;



    if (erro.status === 401) mostrarTela("telaLogin");

  }

}



function renderizarMinhasInscricoes(inscricoes) {

  const lista = document.getElementById("listaMinhasInscricoes");

  const mensagem = document.getElementById("mensagemMinhasInscricoes");



  lista.innerHTML = "";

  mensagem.textContent = "";



  inscricoes = inscricoes.filter(inscricao => inscricao.ativa);



  if (!inscricoes.length) {

    lista.innerHTML = `

<article class="empty-state">

  <h2>Você ainda não tem inscrições</h2>

  <p>Explore os eventos disponíveis e faça sua primeira inscrição.</p>

  <button class="btn btn-dark" id="btnExplorarEventos">Explorar eventos</button>

</article>

`;



    document.getElementById("btnExplorarEventos").addEventListener("click", () => {

      mostrarTela("telaEventos");

      carregarEventos();

    });



    return;

  }



  inscricoes.forEach(inscricao => {

    const card = document.createElement("article");

    card.className = "registration-card";



    const imagem = criarImagemEvento(

        inscricao.eventoCategoria || "Acadêmico",

        "registration-image"

    );



    const content = document.createElement("div");

    content.className = "registration-info";



    const title = document.createElement("h2");

    title.textContent = inscricao.eventoNome;



    const meta = document.createElement("p");

    meta.textContent = `Curso: ${inscricao.curso} · Turno: ${inscricao.turno}`;



    const date = document.createElement("p");

    date.textContent = inscricao.eventoData

        ? `Data: ${inscricao.eventoData}`

        : `Inscrição realizada em: ${formatarData(inscricao.criadaEm)}`;



    const status = document.createElement("span");

    status.className = "status-pill status-active";

    status.textContent = "Inscrição ativa";



    content.append(title, meta, date, status);



    const actions = document.createElement("div");

    actions.className = "registration-actions";



    const details = document.createElement("button");

    details.className = "btn btn-light";

    details.textContent = "Ver evento";

    details.addEventListener("click", () => abrirDetalhes(inscricao.eventoId));



    actions.append(details);



    if (inscricao.ativa) {

      const cancel = document.createElement("button");

      cancel.className = "btn btn-cancel";

      cancel.textContent = "Cancelar inscrição";

      cancel.addEventListener("click", () => cancelarInscricao(inscricao.id, cancel));



      actions.append(cancel);

    }



    card.append(imagem, content, actions);

    lista.append(card);

  });

}



function formatarData(valor) {

  if (!valor) return "—";



  const data = new Date(valor);



  return Number.isNaN(data.getTime())

      ? valor

      : data.toLocaleString("pt-BR");

}



async function cancelarInscricao(id, botao) {

  if (!confirm("Tem certeza de que deseja cancelar esta inscrição?")) return;



  botao.disabled = true;



  try {

    await apiFetch(`/api/inscricoes/${id}/cancelar`, {

      method: "PATCH"

    });



    await carregarMinhasInscricoes();

  } catch (erro) {

    alert(erro.message);

    botao.disabled = false;



    if (erro.status === 401) mostrarTela("telaLogin");

  }

}



async function abrirMeusCertificados() {

  if (!usuarioAtual || usuarioAtual.perfil !== "ACADEMICO") {

    abrirLoginPerfil("ACADEMICO");

    return;

  }

  mostrarTela("telaCertificados");

  await carregarMeusCertificados();

}



async function carregarMeusCertificados() {

  const lista = document.getElementById("listaMeusCertificados");

  const mensagem = document.getElementById("mensagemMeusCertificados");

  lista.innerHTML = '<p class="muted">Carregando seus certificados...</p>';

  mensagem.textContent = "";

  try {

    const certificados = await apiFetch("/api/inscricoes/certificados");

    lista.innerHTML = "";

    if (!certificados.length) {

      lista.innerHTML = '<article class="empty-state"><h2>Nenhum certificado disponível</h2><p>Quando sua presença for confirmada e o organizador emitir o certificado, ele aparecerá aqui.</p></article>';

      return;

    }

    certificados.forEach(certificado => {

      const card = document.createElement("article");

      card.className = "registration-card";

      const info = document.createElement("div");

      info.className = "registration-info";

      const titulo = document.createElement("h2");

      titulo.textContent = certificado.evento;

      const codigo = document.createElement("p");

      codigo.textContent = `Código: ${certificado.codigo}`;

      const data = document.createElement("p");

      data.textContent = `Emitido em: ${formatarData(certificado.emitidoEm)}`;

      const status = document.createElement("span");

      status.className = "status-pill status-active";

      status.textContent = "Certificado emitido";

      info.append(titulo, codigo, data, status);

      const baixar = document.createElement("button");

      baixar.className = "btn btn-blue";

      baixar.type = "button";

      baixar.textContent = "Baixar certificado em PDF";

      baixar.addEventListener("click", () => { window.location.href = `/api/inscricoes/certificados/${certificado.id}/pdf`; });

      card.append(info, baixar);

      lista.append(card);

    });

  } catch (erro) {

    lista.innerHTML = "";

    mensagem.textContent = erro.message;

    if (erro.status === 401) abrirLoginPerfil("ACADEMICO");

  }

}





/* Formulário de contato: validação e simulação */

function enviarMensagemContato(event) {

  event.preventDefault();



  const erro = document.getElementById("erroContato");

  const sucesso = document.getElementById("sucessoContato");



  erro.textContent = "";

  sucesso.textContent = "";



  const nome = document.getElementById("contatoNome").value.trim();

  const email = document.getElementById("contatoEmail").value.trim();

  const assunto = document.getElementById("contatoAssunto").value;

  const mensagem = document.getElementById("contatoMensagem").value.trim();



  if (!nome || !email || !assunto || !mensagem) {

    erro.textContent = "Preencha todos os campos antes de enviar.";

    return;

  }



  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {

    erro.textContent = "Informe um endereço de e-mail válido.";

    return;

  }



  document.getElementById("formContato").reset();



  sucesso.textContent =

      "Mensagem validada! Esta é uma simulação acadêmica: nenhum e-mail foi enviado.";

}



/* Eventos dos botões e navegação */

document.getElementById("btnLoginAcademico").addEventListener("click", () => abrirLoginPerfil("ACADEMICO"));

document.getElementById("btnLoginOrganizador").addEventListener("click", () => abrirLoginPerfil("ORGANIZADOR"));

document.getElementById("btnLoginAdmin").addEventListener("click", () => abrirLoginPerfil("ADMIN"));

document.getElementById("btnIrCadastro").addEventListener("click", () => mostrarTela("telaCadastro"));

document.getElementById("btnEntrar").addEventListener("click", () => abrirLoginPerfil("ACADEMICO"));



document.getElementById("btnSair").addEventListener("click", sairUsuario);

document.getElementById("btnAccountMenu").addEventListener("click", alternarMenuConta);

document.getElementById("btnInformacoesConta").addEventListener("click", abrirInformacoesConta);



document.getElementById("fecharModalConta").addEventListener("click", fecharInformacoesConta);

document.getElementById("btnFecharConta").addEventListener("click", fecharInformacoesConta);



document.getElementById("modalConta").addEventListener("click", e => {

  if (e.target.id === "modalConta") fecharInformacoesConta();

});



document.addEventListener("click", e => {

  const menu = document.getElementById("accountMenu");



  if (menu && !menu.contains(e.target)) {

    fecharMenuConta();

  }

});



document.addEventListener("keydown", e => {

  if (e.key === "Escape") {

    fecharMenuConta();

    fecharInformacoesConta();

  }

});



document.getElementById("voltarInicialCadastro").addEventListener("click", () => mostrarTela("telaInicial"));

document.getElementById("voltarInicialLogin").addEventListener("click", () => mostrarTela("telaInicial"));



document.getElementById("linkLoginCadastro").addEventListener("click", e => {

  e.preventDefault();

  mostrarTela("telaLogin");

});



document.getElementById("linkCadastroLogin").addEventListener("click", e => {

  e.preventDefault();

  mostrarTela("telaCadastro");

});



document.getElementById("btnSucessoLogin").addEventListener("click", () => mostrarTela("telaLogin"));



document.getElementById("buscaEvento").addEventListener("input", renderizarEventos);

document.getElementById("filtroCategoria").addEventListener("change", renderizarEventos);



document.getElementById("btnInscrever").addEventListener("click", abrirInscricao);

document.getElementById("formCadastro").addEventListener("submit", cadastrarUsuario);

document.getElementById("formLogin").addEventListener("submit", entrarUsuario);

document.getElementById("linkEsqueciSenha").addEventListener("click", e => {

  e.preventDefault();

  if (document.getElementById("loginPerfil").value !== "ACADEMICO") return;

  mostrarTela("telaRecuperarSenha");

});

document.getElementById("voltarLoginRecuperacao").addEventListener("click",()=>mostrarTela("telaLogin"));

document.getElementById("formSolicitarRecuperacao").addEventListener("submit",solicitarRecuperacao);

document.getElementById("formRedefinirSenha").addEventListener("submit",redefinirSenha);

document.getElementById("formEventoGestao").addEventListener("submit",salvarEventoGestao);

document.getElementById("formProgramacao").addEventListener("submit",salvarProgramacao);

document.getElementById("programacaoEvento").addEventListener("change",carregarProgramacao);

document.getElementById("btnAtualizarGestao").addEventListener("click",carregarPainelGestao);

document.getElementById("btnConsultarEventosOrganizador").addEventListener("click", () => {

  if (usuarioAtual?.perfil !== "ORGANIZADOR") return;

  mostrarTela("telaEventos");

  carregarEventos();

});

document.getElementById("formPromoverOrganizador").addEventListener("submit",promoverOrganizador);

document.getElementById("listaUsuariosAdmin").addEventListener("click",e=>{const botao=e.target.closest("[data-excluir-organizador]");if(botao)excluirOrganizador(botao.dataset.excluirOrganizador);});

document.getElementById("formInscricao").addEventListener("submit", enviarInscricao);



document.getElementById("voltarEventos").addEventListener("click", () => {

  mostrarTela("telaEventos");

  carregarEventos();

});



const btnVoltarPainelOrganizador = document.getElementById("btnVoltarPainelOrganizador");

if (btnVoltarPainelOrganizador) {

  btnVoltarPainelOrganizador.addEventListener("click", () => {

    if (usuarioAtual?.perfil !== "ORGANIZADOR") return;

    mostrarTela("telaOrganizador");

    carregarPainelGestao();

  });

}

document.getElementById("voltarDetalhe").addEventListener("click", () => mostrarTela("telaDetalhe"));



document.getElementById("logoInicio").addEventListener("click", e => {

  e.preventDefault();

  mostrarTela(usuarioAtual ? "telaEventos" : "telaInicial");

});



document.getElementById("navEventos").addEventListener("click", e => {

  e.preventDefault();



  if (usuarioAtual) {

    mostrarTela("telaEventos");

    carregarEventos();

  } else {

    mostrarTela("telaLogin");

  }

});



document.getElementById("navComites").addEventListener("click", e => {

  e.preventDefault();

  mostrarTela("telaComites");

});



document.getElementById("navAtleticas").addEventListener("click", e => {

  e.preventDefault();

  mostrarTela("telaAtleticas");

});



document.getElementById("navEditais").addEventListener("click", e => {

  e.preventDefault();

  mostrarTela("telaEditais");

});



document.getElementById("navIngressos").addEventListener("click", e => {

  e.preventDefault();

  mostrarTela("telaIngressos");

});



document.getElementById("navContato").addEventListener("click", e => {

  e.preventDefault();

  mostrarTela("telaContato");

});



document.getElementById("btnIngressosEventos").addEventListener("click", () => {

  if (usuarioAtual) {

    mostrarTela("telaEventos");

    carregarEventos();

  } else {

    mostrarTela("telaLogin");

  }

});



document.getElementById("formContato").addEventListener("submit", enviarMensagemContato);



document.getElementById("btnConhecerEventos").addEventListener("click", () => {

  mostrarTela("telaEventos");

  carregarEventos();

});



async function abrirMinhasInscricoes() {

  if (!usuarioAtual) {

    mostrarTela("telaLogin");

    return;

  }



  mostrarTela("telaMinhasInscricoes");

  await carregarMinhasInscricoes();

}



document.getElementById("navInscricoes").addEventListener("click", e => {

  e.preventDefault();

  abrirMinhasInscricoes();

});



document.getElementById("navCertificados").addEventListener("click", e => {

  e.preventDefault();

  abrirMeusCertificados();

});





document.getElementById("voltarLista").addEventListener("click", () => {

  mostrarTela("telaEventos");

  carregarEventos();

});



verificarSessao();