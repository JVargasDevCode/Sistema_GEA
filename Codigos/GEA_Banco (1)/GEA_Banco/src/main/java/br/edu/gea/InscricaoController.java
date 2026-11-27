
package br.edu.gea;

import jakarta.servlet.http.HttpSession;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.server.ResponseStatusException;

import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api/inscricoes")
public class InscricaoController {

    private final InscricaoRepository inscricoes;
    private final EventoRepository eventos;
    private final CertificadoRepository certificados;
    private final AuthController auth;

    public InscricaoController(InscricaoRepository inscricoes,
                               EventoRepository eventos,
                               CertificadoRepository certificados,
                               AuthController auth) {
        this.inscricoes = inscricoes;
        this.eventos = eventos;
        this.certificados = certificados;
        this.auth = auth;
    }

    @PostMapping
    @Transactional
    @ResponseStatus(HttpStatus.CREATED)
    public Map<String, Object> inscrever(
            @Valid @RequestBody InscricaoRequest request,
            HttpSession session) {

        Usuario usuario = auth.atual(session);
        auth.exigirPerfil(session, "ACADEMICO");

        String nomeInformado = request.getNome().trim();
        String emailInformado = request.getEmail().trim();

        if (!usuario.getNome().trim().equalsIgnoreCase(nomeInformado)
                || !usuario.getEmail().trim().equalsIgnoreCase(emailInformado)) {
            throw new ResponseStatusException(
                    HttpStatus.FORBIDDEN,
                    "A inscrição deve ser feita com o mesmo nome e e-mail cadastrados na sua conta."
            );
        }

        Evento evento = eventos.findById(request.getEventoId())
                .filter(Evento::isAtivo)
                .orElseThrow(() -> new ResponseStatusException(
                        HttpStatus.NOT_FOUND,
                        "Evento não encontrado."
                ));

        Inscricao inscricao = inscricoes
                .findByUsuarioIdAndEventoId(usuario.getId(), evento.getId())
                .orElse(null);

        if (inscricao != null) {
            if (inscricao.isAtiva()) {
                throw new ResponseStatusException(
                        HttpStatus.CONFLICT,
                        "Você já possui inscrição ativa neste evento."
                );
            }

            inscricao.reativar(
                    request.getCurso().trim(),
                    request.getTurno().trim()
            );

        } else {
            inscricao = new Inscricao(
                    evento,
                    usuario,
                    request.getCurso().trim(),
                    request.getTurno().trim()
            );
        }

        return dto(inscricoes.save(inscricao));
    }

    @GetMapping
    @Transactional(readOnly = true)
    public List<Map<String, Object>> minhas(HttpSession session) {

        Usuario usuario = auth.atual(session);
        auth.exigirPerfil(session, "ACADEMICO");

        return inscricoes.buscarMinhasInscricoesAtivas(usuario.getId())
                .stream()
                .map(this::dto)
                .toList();
    }

    @PatchMapping("/{id}/cancelar")
    @Transactional
    public Map<String, String> cancelar(
            @PathVariable Long id,
            HttpSession session) {

        Usuario usuario = auth.atual(session);
        auth.exigirPerfil(session, "ACADEMICO");

        Inscricao inscricao = inscricoes.buscarPorIdComRelacionamentos(id)
                .orElseThrow(() -> new ResponseStatusException(
                        HttpStatus.NOT_FOUND,
                        "Inscrição não encontrada."
                ));

        if (!inscricao.getUsuario().getId().equals(usuario.getId())) {
            throw new ResponseStatusException(
                    HttpStatus.FORBIDDEN,
                    "Você não pode cancelar esta inscrição."
            );
        }

        if (!inscricao.isAtiva()) {
            throw new ResponseStatusException(
                    HttpStatus.CONFLICT,
                    "Esta inscrição já foi cancelada."
            );
        }

        inscricao.cancelar();
        inscricoes.save(inscricao);

        return Map.of("mensagem", "Inscrição cancelada.");
    }

    // Lista os certificados do acadêmico autenticado
    @GetMapping("/certificados")
    @Transactional(readOnly = true)
    public List<Map<String, Object>> meusCertificados(HttpSession session) {

        Usuario usuario = auth.atual(session);
        auth.exigirPerfil(session, "ACADEMICO");

        return certificados.buscarCertificadosDoUsuario(usuario.getId())
                .stream()
                .map(certificado -> {

                    Map<String, Object> resposta = new LinkedHashMap<>();

                    String evento = certificado.getInscricao()
                            .getEvento()
                            .getNome();

                    String nomeSeguro = evento
                            .replaceAll("[^a-zA-Z0-9À-ÿ -]", "")
                            .trim()
                            .replaceAll("\\s+", "_");

                    resposta.put("id", certificado.getId());
                    resposta.put("evento", evento);
                    resposta.put("codigo", certificado.getCodigo());
                    resposta.put("emitidoEm", certificado.getEmitidoEm());
                    resposta.put(
                            "nomeArquivo",
                            "Certificado." + nomeSeguro + ".pdf"
                    );

                    return resposta;
                })
                .toList();
    }

    private Map<String, Object> dto(Inscricao inscricao) {

        Map<String, Object> resposta = new LinkedHashMap<>();

        resposta.put("id", inscricao.getId());
        resposta.put("eventoId", inscricao.getEvento().getId());
        resposta.put("eventoNome", inscricao.getEvento().getNome());
        resposta.put("eventoData", inscricao.getEvento().getData());
        resposta.put("eventoLocal", inscricao.getEvento().getLocal());
        resposta.put("eventoCategoria", inscricao.getEvento().getCategoria());
        resposta.put("nome", inscricao.getUsuario().getNome());
        resposta.put("email", inscricao.getUsuario().getEmail());
        resposta.put("curso", inscricao.getCurso());
        resposta.put("turno", inscricao.getTurno());
        resposta.put("criadaEm", inscricao.getCriadaEm());
        resposta.put("ativa", inscricao.isAtiva());
        resposta.put("presente", inscricao.isPresente());

        return resposta;
    }
}
