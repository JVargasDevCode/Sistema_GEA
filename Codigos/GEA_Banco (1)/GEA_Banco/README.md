# GEA — Gestão de Eventos Acadêmicos

Projeto acadêmico de gestão de eventos com **Java 17, Spring Boot 3.5.6, Spring Data JPA, MySQL 8 e interface HTML/CSS/JavaScript**. O visual original foi preservado e as novas áreas reutilizam a paleta, cartões, botões e tipografia existentes.

## Funcionalidades

### Acadêmico
- Cadastro público de contas acadêmicas (senha protegida com BCrypt).
- Login por perfil, consulta de eventos, inscrição e cancelamento.
- Consulta das próprias inscrições.
- Recuperação de senha por código enviado ao e-mail, com validade de 15 minutos e uso único.

### Organizador
- Acesso concedido exclusivamente por um administrador.
- Cadastro, edição e desativação de eventos.
- Cadastro e consulta da programação de cada evento.
- Consulta de participantes inscritos e controle de presença.
- Registro de certificado somente após confirmação de presença; cada certificado recebe um código único.

### Administrador
- Conta administrativa inicial configurada por variáveis de ambiente (não existe cadastro público de administrador).
- Pode conceder perfil de organizador a uma conta previamente cadastrada.
- Ações administrativas e de gestão protegidas no backend, não apenas pela interface.

## Tecnologias
- Java 17+
- Spring Boot 3.5.6
- Spring Data JPA / Hibernate
- MySQL 8.4
- HTML, CSS e JavaScript

## Como executar

### 1. Configure as variáveis de ambiente

Copie `.env.example` para `.env` na raiz do projeto e substitua os valores (não compartilhe esse arquivo nem envie senhas ao GitHub):

```env
DB_PASSWORD=uma_senha_forte_para_o_mysql
GEA_ADMIN_EMAIL=admin@seudominio.com
GEA_ADMIN_PASSWORD=uma_senha_administrativa_com_12_ou_mais_caracteres
GEA_ADMIN_NAME=Administrador GEA

MAIL_HOST=smtp.seudominio.com
MAIL_PORT=587
MAIL_USER=conta-de-envio@seudominio.com
MAIL_FROM=conta-de-envio@seudominio.com
MAIL_PASSWORD=senha_de_aplicativo_do_email
```

Para testes locais, a configuração SMTP pode ficar sem preencher, mas a recuperação por e-mail só funcionará depois de configurar um servidor SMTP válido. A tela sempre usa uma resposta genérica para não revelar se um e-mail está cadastrado.

### 2. Inicie o MySQL

Com Docker Desktop aberto, execute na pasta do `docker-compose.yml`:

```bash
docker compose up -d
```

O contêiner `gea-mysql` cria o banco `gea_db` na porta `3306`. Sem arquivo `.env`, a senha local padrão é `gea_local_2026`.

### 3. Execute a aplicação

Abra a pasta `GEA_Banco` no IntelliJ IDEA, aguarde o Maven carregar as dependências e execute `GeaApplication.java`, ou rode:

```bash
mvn spring-boot:run
```

Acesse http://localhost:8080 e atualize o navegador com `Ctrl + F5` se estiver com a versão anterior em cache.

O Hibernate cria/atualiza as tabelas automaticamente (`spring.jpa.hibernate.ddl-auto=update`). Os eventos demonstrativos são adicionados sem duplicar os já existentes.

## Primeiro acesso administrativo

A primeira conta administrativa é criada no início da aplicação usando `GEA_ADMIN_EMAIL` e `GEA_ADMIN_PASSWORD`. A senha precisa ter pelo menos 12 caracteres. O administrador entra pela opção **Sou administrador**.

Para cadastrar um organizador:
1. A pessoa cria uma conta normal pela opção acadêmico.
2. O administrador acessa o painel administrativo.
3. Informa o e-mail da conta e concede o perfil de organizador.
4. A pessoa entra pela opção **Sou organizador**.

Não existe opção pública de autoelevação para administrador ou organizador.

## Recuperação de senha

1. Na tela de login, selecione **Esqueci minha senha**.
2. Informe o e-mail cadastrado.
3. O sistema envia um código aleatório por SMTP, válido por 15 minutos e de uso único.
4. Informe o código e a nova senha (mínimo de 8 caracteres).

O banco armazena somente o hash SHA-256 do código de recuperação. A nova senha é armazenada com BCrypt.

## Principais endpoints

| Método | Endpoint | Descrição |
|---|---|---|
| POST | `/api/auth/register` | Cadastro acadêmico |
| POST | `/api/auth/login` | Login com validação do perfil selecionado |
| GET | `/api/auth/me` | Consultar sessão/perfil |
| POST | `/api/auth/esqueci-senha` | Solicitar código de recuperação |
| POST | `/api/auth/redefinir-senha` | Redefinir senha com código válido |
| POST | `/api/auth/admin/organizadores` | Administrador concede perfil de organizador |
| GET/POST/PUT/DELETE | `/api/eventos` | Consultar e gerenciar eventos |
| GET | `/api/gestao/inscricoes` | Listar participantes (admin/organizador) |
| PATCH | `/api/gestao/inscricoes/{id}/presenca` | Marcar presença |
| POST | `/api/gestao/inscricoes/{id}/certificado` | Registrar certificado após presença |
| GET/POST | `/api/gestao/programacao` | Consultar/adicionar programação |
| POST | `/api/inscricoes` | Inscrever acadêmico |
| GET | `/api/inscricoes` | Consultar próprias inscrições |

As permissões são verificadas no backend em cada operação restrita. A sessão usa cookie HttpOnly e troca o identificador no login.

## Banco de dados e migração

A aplicação agora utiliza MySQL e cria as tabelas nesse banco. **A troca do driver não copia automaticamente registros que estejam no antigo PostgreSQL.** Se o banco PostgreSQL anterior contiver dados que precisam ser preservados, exporte/import esses dados para MySQL com ferramenta de migração apropriada antes de descartar o banco antigo. Não apague o volume PostgreSQL antigo até confirmar a migração.

## Observações importantes

- `ddl-auto=update` é prático para o trabalho acadêmico; em produção, recomenda-se versionar alterações com Flyway/Liquibase.
- Configure SMTP antes de demonstrar recuperação de senha real.
- Use senhas próprias e fortes nas variáveis de ambiente; não reutilize senhas pessoais.
- Os certificados desta entrega são registros com código único no banco; a geração de PDF assinado digitalmente não faz parte desta versão.
- O sistema é uma entrega acadêmica e ainda requer revisão adicional de CSRF, limitação de tentativas e política de segurança antes de uso público em produção.
