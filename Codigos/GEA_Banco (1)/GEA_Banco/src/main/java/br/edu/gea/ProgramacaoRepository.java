package br.edu.gea;
import org.springframework.data.jpa.repository.JpaRepository; import java.util.List;
public interface ProgramacaoRepository extends JpaRepository<Programacao,Long>{List<Programacao> findByEventoIdOrderByHorarioAsc(Long eventoId);}
