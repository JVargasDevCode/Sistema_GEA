package br.edu.gea;
import jakarta.servlet.http.HttpSession; import jakarta.servlet.http.HttpServletRequest; import jakarta.validation.Valid;
import org.springframework.http.*; import org.springframework.transaction.annotation.Transactional; import org.springframework.web.bind.annotation.*; import org.springframework.web.server.ResponseStatusException;
import org.springframework.security.crypto.bcrypt.BCryptPasswordEncoder; import java.util.*; import java.time.LocalDateTime; import java.security.*; import java.nio.charset.StandardCharsets;
@RestController @RequestMapping("/api/auth")
public class AuthController {
 private final UsuarioRepository usuarios; private final RecuperacaoSenhaRepository recuperacoes; private final EmailService emailService; private final InscricaoRepository inscricoes; private final BCryptPasswordEncoder encoder=new BCryptPasswordEncoder();
 public AuthController(UsuarioRepository usuarios,RecuperacaoSenhaRepository recuperacoes,EmailService emailService,InscricaoRepository inscricoes){this.usuarios=usuarios;this.recuperacoes=recuperacoes;this.emailService=emailService;this.inscricoes=inscricoes;}
 @PostMapping("/register") public ResponseEntity<?> cadastrar(@Valid @RequestBody CadastroRequest r){
  if(!r.getSenha().equals(r.getConfirmarSenha())) throw new ResponseStatusException(HttpStatus.BAD_REQUEST,"A senha e a confirmação não são iguais.");
  String email=r.getEmail().trim().toLowerCase(); if(usuarios.existsByEmailIgnoreCase(email)) throw new ResponseStatusException(HttpStatus.CONFLICT,"Já existe uma conta com esse e-mail.");
  usuarios.save(new Usuario(r.getNome().trim(),email,encoder.encode(r.getSenha()),"ACADEMICO")); return ResponseEntity.status(HttpStatus.CREATED).body(Map.of("mensagem","Cadastro realizado com sucesso."));
 }
 @PostMapping("/login") public Map<String,Object> login(@Valid @RequestBody LoginRequest r,HttpSession s,HttpServletRequest request){
  Usuario u=usuarios.findByEmailIgnoreCase(r.getEmail().trim()).orElseThrow(()->new ResponseStatusException(HttpStatus.UNAUTHORIZED,"E-mail ou senha incorretos."));
  if(!u.isAtivo()) throw new ResponseStatusException(HttpStatus.UNAUTHORIZED,"Esta conta de organizador foi desativada. Procure o administrador.");
  if(!encoder.matches(r.getSenha(),u.getSenhaHash())) throw new ResponseStatusException(HttpStatus.UNAUTHORIZED,"E-mail ou senha incorretos.");
  String perfilSolicitado=r.getPerfil()==null?"ACADEMICO":r.getPerfil().toUpperCase(Locale.ROOT);
  if(!u.getPerfil().equals(perfilSolicitado)) throw new ResponseStatusException(HttpStatus.FORBIDDEN,"Esta conta não possui o perfil selecionado.");
  request.changeSessionId(); s.setAttribute("usuarioId",u.getId()); s.setAttribute("usuarioEmail",u.getEmail()); s.setAttribute("usuarioNome",u.getNome()); s.setAttribute("usuarioPerfil",u.getPerfil());
  return Map.of("mensagem","Login realizado com sucesso.","id",u.getId(),"nome",u.getNome(),"email",u.getEmail(),"perfil",u.getPerfil());
 }
 @PostMapping("/esqueci-senha") public Map<String,String> solicitarRecuperacao(@RequestBody Map<String,String> body){
  String email=Optional.ofNullable(body.get("email")).orElse("").trim();
  // Resposta genérica evita revelar se um endereço possui cadastro.
  usuarios.findByEmailIgnoreCase(email).ifPresent(u->{try{byte[] bytes=new byte[32];new SecureRandom().nextBytes(bytes);String token=Base64.getUrlEncoder().withoutPadding().encodeToString(bytes);recuperacoes.save(new RecuperacaoSenha(hash(token),u,LocalDateTime.now().plusMinutes(15)));emailService.enviarRecuperacao(u.getEmail(),token);}catch(Exception ignored){}});
  return Map.of("mensagem","Se o e-mail estiver cadastrado, você receberá as instruções de recuperação.");
 }
 @PostMapping("/redefinir-senha") public Map<String,String> redefinirSenha(@RequestBody Map<String,String> body){
  String token=Optional.ofNullable(body.get("token")).orElse("");String senha=Optional.ofNullable(body.get("senha")).orElse("");
  if(senha.length()<8||senha.length()>72) throw new ResponseStatusException(HttpStatus.BAD_REQUEST,"A nova senha deve ter entre 8 e 72 caracteres.");
  RecuperacaoSenha r=recuperacoes.findByTokenHash(hash(token)).filter(x->x.valido(LocalDateTime.now())).orElseThrow(()->new ResponseStatusException(HttpStatus.BAD_REQUEST,"Código inválido ou expirado. Solicite uma nova recuperação."));
  r.getUsuario().alterarSenha(encoder.encode(senha));usuarios.save(r.getUsuario());r.consumir();recuperacoes.save(r);return Map.of("mensagem","Senha alterada com sucesso. Faça login com a nova senha.");
 }
 @GetMapping("/me") public Map<String,Object> me(HttpSession s){Usuario u=atual(s);return Map.of("id",u.getId(),"nome",u.getNome(),"email",u.getEmail(),"perfil",u.getPerfil());}
 @PutMapping("/me") public Map<String,Object> atualizar(@RequestBody Map<String,String> body,HttpSession s){Usuario u=atual(s);String nome=body.getOrDefault("nome","").trim();if(nome.isBlank()||nome.length()>100)throw new ResponseStatusException(HttpStatus.BAD_REQUEST,"Informe um nome com até 100 caracteres.");u.atualizarPerfil(nome);usuarios.save(u);s.setAttribute("usuarioNome",nome);return Map.of("mensagem","Perfil atualizado.","nome",nome,"email",u.getEmail());}
 @PostMapping("/logout") public Map<String,String> logout(HttpSession s){s.invalidate();return Map.of("mensagem","Você saiu da sua conta.");}
 @GetMapping("/admin/usuarios") public List<Map<String,Object>> listarUsuarios(HttpSession s){exigirPerfil(s,"ADMIN");return usuarios.findAll().stream().map(u->{Map<String,Object> m=new LinkedHashMap<>();m.put("id",u.getId());m.put("nome",u.getNome());m.put("email",u.getEmail());m.put("perfil",u.getPerfil());m.put("ativo",u.isAtivo());return m;}).toList();}
 @GetMapping("/admin/academicos") @Transactional(readOnly=true) public Map<String,Object> listarAcademicos(HttpSession s){
  exigirPerfil(s,"ADMIN");
  Map<Long,String> cursosPorUsuario=new LinkedHashMap<>();
  inscricoes.findAll().stream().filter(Inscricao::isAtiva)
          .sorted(Comparator.comparing(Inscricao::getCriadaEm,Comparator.nullsLast(Comparator.reverseOrder())))
          .forEach(i->cursosPorUsuario.putIfAbsent(i.getUsuario().getId(),i.getCurso()));
  List<Map<String,Object>> academicos=usuarios.findAll().stream()
          .filter(u->"ACADEMICO".equals(u.getPerfil()))
          .sorted(Comparator.comparing(Usuario::getNome,String.CASE_INSENSITIVE_ORDER))
          .map(u->{Map<String,Object> item=new LinkedHashMap<>();item.put("id",u.getId());item.put("nome",u.getNome());item.put("curso",cursosPorUsuario.getOrDefault(u.getId(),"Ainda não informado"));return item;})
          .toList();
  return Map.of("total",academicos.size(),"academicos",academicos);
 }
 @PostMapping("/admin/organizadores") public Map<String,String> criarOrganizador(@RequestBody Map<String,String> body,HttpSession s){exigirPerfil(s,"ADMIN");String nome=Optional.ofNullable(body.get("nome")).orElse("").trim();String email=Optional.ofNullable(body.get("email")).orElse("").trim().toLowerCase();String senha=Optional.ofNullable(body.get("senha")).orElse("");if(nome.isBlank()||nome.length()>100)throw new ResponseStatusException(HttpStatus.BAD_REQUEST,"Informe o nome do organizador.");if(!email.matches("^[^\\s@]+@[^\\s@]+\\.[^\\s@]+$"))throw new ResponseStatusException(HttpStatus.BAD_REQUEST,"Informe um e-mail válido.");if(senha.length()<8||senha.length()>72)throw new ResponseStatusException(HttpStatus.BAD_REQUEST,"A senha deve ter entre 8 e 72 caracteres.");if(usuarios.existsByEmailIgnoreCase(email))throw new ResponseStatusException(HttpStatus.CONFLICT,"Já existe uma conta com esse e-mail.");usuarios.save(new Usuario(nome,email,encoder.encode(senha),"ORGANIZADOR"));return Map.of("mensagem","Acesso do organizador criado com sucesso.","email",email);}
 @DeleteMapping("/admin/organizadores/{id}") public Map<String,String> excluirOrganizador(@PathVariable Long id,HttpSession s){exigirPerfil(s,"ADMIN");Usuario u=usuarios.findById(id).orElseThrow(()->new ResponseStatusException(HttpStatus.NOT_FOUND,"Organizador não encontrado."));if(!"ORGANIZADOR".equals(u.getPerfil()))throw new ResponseStatusException(HttpStatus.BAD_REQUEST,"Somente contas de organizador podem ser excluídas por esta opção.");u.desativar();usuarios.save(u);return Map.of("mensagem","Acesso do organizador excluído e bloqueado com sucesso.");}
 @PostMapping("/admin/administradores") public Map<String,String> promoverAdministrador(@RequestBody Map<String,String> body,HttpSession s){exigirPerfil(s,"ADMIN");String email=Optional.ofNullable(body.get("email")).orElse("").trim().toLowerCase();Usuario u=usuarios.findByEmailIgnoreCase(email).orElseThrow(()->new ResponseStatusException(HttpStatus.NOT_FOUND,"Conta não encontrada."));u.alterarPerfil("ADMIN");usuarios.save(u);return Map.of("mensagem","Permissão administrativa atualizada.");}
 void exigirPerfil(HttpSession s,String... perfis){Usuario u=atual(s);if(Arrays.stream(perfis).noneMatch(p->p.equals(u.getPerfil())))throw new ResponseStatusException(HttpStatus.FORBIDDEN,"Você não tem permissão para esta operação.");}
 Usuario atual(HttpSession s){Object id=s.getAttribute("usuarioId");if(id==null)throw new ResponseStatusException(HttpStatus.UNAUTHORIZED,"Faça login para continuar.");Usuario u=usuarios.findById((Long)id).orElseThrow(()->new ResponseStatusException(HttpStatus.UNAUTHORIZED,"Usuário não encontrado."));if(!u.isAtivo()){s.invalidate();throw new ResponseStatusException(HttpStatus.UNAUTHORIZED,"Esta conta foi desativada. Faça contato com o administrador.");}return u;}
 private String hash(String token){try{return HexFormat.of().formatHex(MessageDigest.getInstance("SHA-256").digest(token.getBytes(StandardCharsets.UTF_8)));}catch(NoSuchAlgorithmException e){throw new IllegalStateException(e);}}
}
