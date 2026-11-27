
package br.edu.gea;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.util.List;
import java.util.Optional;

public interface CertificadoRepository
        extends JpaRepository<Certificado, Long> {

    Optional<Certificado> findByInscricaoId(Long inscricaoId);

    @Query("""
        SELECT c FROM Certificado c
        JOIN FETCH c.inscricao i
        JOIN FETCH i.evento
        WHERE i.usuario.id = :usuarioId
        ORDER BY c.emitidoEm DESC
        """)
    List<Certificado> buscarCertificadosDoUsuario(
            @Param("usuarioId") Long usuarioId
    );
}
