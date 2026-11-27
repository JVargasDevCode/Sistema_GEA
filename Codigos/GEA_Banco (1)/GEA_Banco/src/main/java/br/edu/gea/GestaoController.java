package br.edu.gea;

import jakarta.servlet.http.HttpSession;
import org.springframework.http.HttpStatus;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.server.ResponseStatusException;

import java.util.LinkedHashMap;
import java.util.List;
import java.util.Locale;
import java.util.Map;
import java.util.UUID;

@RestController
@RequestMapping("/api/gestao")
public class GestaoController {

 private final AuthController auth;
 private final InscricaoRepository inscricoes;
 private final EventoRepository eventos;
 private final ProgramacaoRepository programacao;
 private final CertificadoRepository certificados;

 public GestaoController(AuthController auth,
                         InscricaoRepository inscricoes,
                         EventoRepository eventos,
                         ProgramacaoRepository programacao,
                         CertificadoRepository certificados) {
  this.auth = auth;
  this.inscricoes = inscricoes;
  this.eventos = eventos;
  this.programacao = programacao;
  this.certificados = certificados;
 }

 @GetMapping("/inscricoes")
 @Transactional(readOnly = true)
 public List<Map<String, Object>> listarInscricoes(
         @RequestParam(required = false) Long eventoId, HttpSession session) {
  auth.exigirPerfil(session, "ADMIN", "ORGANIZADOR");

  List<Inscricao> lista = eventoId == null
          ? inscricoes.findAll()
          : inscricoes.findAll().stream()
          .filter(i -> i.getEvento().getId().equals(eventoId))
          .toList();

  return lista.stream().map(inscricao -> {
   Map<String, Object> resposta = new LinkedHashMap<>();
   resposta.put("id", inscricao.getId());
   resposta.put("eventoId", inscricao.getEvento().getId());
   resposta.put("evento", inscricao.getEvento().getNome());
   resposta.put("nome", inscricao.getUsuario().getNome());
   resposta.put("email", inscricao.getUsuario().getEmail());
   resposta.put("curso", inscricao.getCurso());
   resposta.put("turno", inscricao.getTurno());
   resposta.put("ativa", inscricao.isAtiva());
   resposta.put("presente", inscricao.isPresente());
   resposta.put("certificado", certificados.findByInscricaoId(inscricao.getId())
           .map(Certificado::getCodigo).orElse(null));
   return resposta;
  }).toList();
 }

 @PatchMapping("/inscricoes/{id}/presenca")
 @Transactional
 public Map<String, Object> presenca(@PathVariable Long id,
                                     @RequestBody Map<String, Boolean> body,
                                     HttpSession session) {
  auth.exigirPerfil(session, "ADMIN", "ORGANIZADOR");
  Inscricao inscricao = inscricoes.findById(id)
          .orElseThrow(() -> new ResponseStatusException(
                  HttpStatus.NOT_FOUND, "Inscrição não encontrada."));

  if (!inscricao.isAtiva()) {
   throw new ResponseStatusException(HttpStatus.CONFLICT,
           "Não é possível marcar presença em inscrição cancelada.");
  }

  inscricao.marcarPresenca(Boolean.TRUE.equals(body.get("presente")));
  return Map.of("mensagem", "Presença atualizada.",
          "presente", inscricao.isPresente());
 }

 @PostMapping("/inscricoes/{id}/certificado")
 @Transactional
 public Map<String, Object> emitirCertificado(@PathVariable Long id,
                                              HttpSession session) {
  auth.exigirPerfil(session, "ADMIN", "ORGANIZADOR");
  Inscricao inscricao = inscricoes.findById(id)
          .orElseThrow(() -> new ResponseStatusException(
                  HttpStatus.NOT_FOUND, "Inscrição não encontrada."));

  if (!inscricao.isAtiva() || !inscricao.isPresente()) {
   throw new ResponseStatusException(HttpStatus.CONFLICT,
           "O certificado só pode ser emitido após confirmar a presença do participante.");
  }

  Certificado certificado = certificados.findByInscricaoId(id)
          .orElseGet(() -> certificados.save(new Certificado(inscricao,
                  "GEA-" + UUID.randomUUID().toString()
                          .substring(0, 8).toUpperCase(Locale.ROOT))));

  return Map.of("mensagem", "Certificado registrado.",
          "codigo", certificado.getCodigo());
 }

 @GetMapping("/programacao/{eventoId}")
 @Transactional(readOnly = true)
 public List<Programacao> programacao(@PathVariable Long eventoId,
                                      HttpSession session) {
  auth.exigirPerfil(session, "ADMIN", "ORGANIZADOR");
  return programacao.findByEventoIdOrderByHorarioAsc(eventoId);
 }

 @PostMapping("/programacao")
 @Transactional
 public Programacao adicionarProgramacao(@RequestBody Map<String, String> body,
                                         HttpSession session) {
  auth.exigirPerfil(session, "ADMIN", "ORGANIZADOR");
  Long eventoId;
  try {
   eventoId = Long.valueOf(body.get("eventoId"));
  } catch (RuntimeException e) {
   throw new ResponseStatusException(HttpStatus.BAD_REQUEST,
           "Informe um evento válido.");
  }

  Evento evento = eventos.findById(eventoId)
          .orElseThrow(() -> new ResponseStatusException(
                  HttpStatus.NOT_FOUND, "Evento não encontrado."));
  String horario = body.getOrDefault("horario", "").trim();
  String atividade = body.getOrDefault("atividade", "").trim();
  if (horario.isBlank() || atividade.isBlank()) {
   throw new ResponseStatusException(HttpStatus.BAD_REQUEST,
           "Informe horário e atividade.");
  }

  return programacao.save(new Programacao(evento, horario, atividade,
          body.getOrDefault("responsavel", "").trim()));
 }

 @GetMapping("/resumo")
 @Transactional(readOnly = true)
 public Map<String, Object> resumo(HttpSession session) {
  auth.exigirPerfil(session, "ADMIN", "ORGANIZADOR");
  return Map.of("eventos", eventos.count(),
          "inscricoes", inscricoes.count(),
          "certificados", certificados.count());
 }
}
