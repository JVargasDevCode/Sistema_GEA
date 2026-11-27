package br.edu.gea;
import jakarta.persistence.*; import java.time.LocalDateTime;
@Entity @Table(name="certificados",uniqueConstraints=@UniqueConstraint(columnNames={"inscricao_id"}))
public class Certificado {
 @Id @GeneratedValue(strategy=GenerationType.IDENTITY) private Long id;
 @OneToOne(optional=false) @JoinColumn(name="inscricao_id") private Inscricao inscricao;
 @Column(nullable=false,unique=true,length=40) private String codigo;
 @Column(nullable=false) private LocalDateTime emitidoEm;
 protected Certificado(){}
 public Certificado(Inscricao inscricao,String codigo){this.inscricao=inscricao;this.codigo=codigo;this.emitidoEm=LocalDateTime.now();}
 public Long getId(){return id;} public Inscricao getInscricao(){return inscricao;} public String getCodigo(){return codigo;} public LocalDateTime getEmitidoEm(){return emitidoEm;}
}
