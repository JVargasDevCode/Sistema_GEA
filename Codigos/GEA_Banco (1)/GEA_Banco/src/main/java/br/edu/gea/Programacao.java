package br.edu.gea;
import jakarta.persistence.*;
@Entity @Table(name="programacao_evento")
public class Programacao {
 @Id @GeneratedValue(strategy=GenerationType.IDENTITY) private Long id;
 @ManyToOne(optional=false) @JoinColumn(name="evento_id") private Evento evento;
 @Column(nullable=false,length=100) private String horario;
 @Column(nullable=false,length=160) private String atividade;
 @Column(length=120) private String responsavel;
 protected Programacao(){}
 public Programacao(Evento evento,String horario,String atividade,String responsavel){this.evento=evento;this.horario=horario;this.atividade=atividade;this.responsavel=responsavel;}
 public Long getId(){return id;} public Evento getEvento(){return evento;} public String getHorario(){return horario;} public String getAtividade(){return atividade;} public String getResponsavel(){return responsavel;}
}
