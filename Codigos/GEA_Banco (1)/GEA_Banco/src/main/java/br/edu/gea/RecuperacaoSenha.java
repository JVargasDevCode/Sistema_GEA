package br.edu.gea;
import jakarta.persistence.*; import java.time.LocalDateTime;
@Entity @Table(name="recuperacoes_senha")
public class RecuperacaoSenha {
 @Id @GeneratedValue(strategy=GenerationType.IDENTITY) private Long id;
 @Column(nullable=false,unique=true,length=64) private String tokenHash;
 @ManyToOne(optional=false,fetch=FetchType.LAZY) @JoinColumn(name="usuario_id") private Usuario usuario;
 @Column(nullable=false) private LocalDateTime expiraEm;
 @Column(nullable=false) private boolean utilizado=false;
 protected RecuperacaoSenha(){}
 public RecuperacaoSenha(String tokenHash,Usuario usuario,LocalDateTime expiraEm){this.tokenHash=tokenHash;this.usuario=usuario;this.expiraEm=expiraEm;}
 public Usuario getUsuario(){return usuario;} public boolean valido(LocalDateTime agora){return !utilizado && expiraEm.isAfter(agora);} public void consumir(){utilizado=true;}
}
