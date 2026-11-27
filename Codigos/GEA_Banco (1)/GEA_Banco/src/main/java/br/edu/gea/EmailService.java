package br.edu.gea;
import org.springframework.beans.factory.ObjectProvider; import org.springframework.beans.factory.annotation.Value; import org.springframework.mail.SimpleMailMessage; import org.springframework.mail.javamail.JavaMailSender; import org.springframework.stereotype.Service;
@Service public class EmailService {
 private final ObjectProvider<JavaMailSender> sender; private final String remetente;
 public EmailService(ObjectProvider<JavaMailSender> sender,@Value("${MAIL_FROM:}") String remetente){this.sender=sender;this.remetente=remetente;}
 public void enviarRecuperacao(String destino,String token){JavaMailSender mail=sender.getIfAvailable();if(mail==null)throw new IllegalStateException("O serviço de e-mail não está configurado.");SimpleMailMessage msg=new SimpleMailMessage();if(remetente!=null&&!remetente.isBlank())msg.setFrom(remetente);msg.setTo(destino);msg.setSubject("Recuperação de senha - GEA");msg.setText("Foi solicitada a redefinição da senha da sua conta GEA.\n\nCódigo de recuperação: "+token+"\n\nO código expira em 15 minutos e só pode ser utilizado uma vez. Se você não solicitou esta alteração, ignore esta mensagem.");mail.send(msg);}
}
