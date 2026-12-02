# Ponto Fácil - implementação final

## Arquitetura e SOLID
- EmployeeRepository para consultas/persistência do funcionário.
- UserRepository para persistência de usuário/permissões.
- FileStorageService para operações de arquivos.
- PasswordService para bcrypt.
- Injeção de dependências nos factories `createEmployeeService` e `createUserService`.
- Validator compartilhado, paginação, parseId, escapeLike e constantes centralizados.
- Resíduos de domínio do CivicWatch removidos.

## Segurança e acesso
- Roles master, RH e gestor.
- Permissões efetivas por role + concessões adicionais.
- `isAuthenticated` consulta o banco em toda requisição autenticada.
- Bloqueio/alteração de role passa a valer para tokens antigos.
- Sessão do terminal separada e limitada.

## Funcionários
- Setores predefinidos.
- Cargo.
- Gestor responsável.
- Escopo de gestor aplicado no backend.
- Cadastro/re-cadastro facial sem expor o descritor em respostas comuns.

## Ponto e validação
- Batida manual.
- Batida facial confirmada.
- Batida por CPF pendente.
- Módulo de validação com aprovação/rejeição.
- Índices para consultas de ponto/status/data.

## Auditoria
- Logs de usuários, perfil, funcionário, biometria, pontos, validações, terminal, login/logout e administração.
- Atores USER, EMPLOYEE, TERMINAL/SYSTEM previstos.
- Dados sensíveis como senha/JWT/descritor facial não são gravados no log.
- Triggers impedem UPDATE/DELETE de audit_logs.

## Dashboard e frontend
- Dashboard calculado no backend.
- Polling automático com controle de aba oculta e proteção contra resposta velha.
- Toasts/interceptor Axios.
- Composables reutilizáveis.
- Administração master de usuários e acessos.
- Terminal fullscreen com câmera e CPF.
