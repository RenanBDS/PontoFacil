-- --------------------------------------------------------
-- Servidor:                     localhost
-- Versão do servidor:           10.4.32-MariaDB - mariadb.org binary distribution
-- OS do Servidor:               Win64
-- HeidiSQL Versão:              12.21.0.7344
-- --------------------------------------------------------

/*!40101 SET @OLD_CHARACTER_SET_CLIENT=@@CHARACTER_SET_CLIENT */;
/*!40101 SET NAMES utf8 */;
/*!50503 SET NAMES utf8mb4 */;
/*!40103 SET @OLD_TIME_ZONE=@@TIME_ZONE */;
/*!40103 SET TIME_ZONE='+00:00' */;
/*!40014 SET @OLD_FOREIGN_KEY_CHECKS=@@FOREIGN_KEY_CHECKS, FOREIGN_KEY_CHECKS=0 */;
/*!40101 SET @OLD_SQL_MODE=@@SQL_MODE, SQL_MODE='NO_AUTO_VALUE_ON_ZERO' */;
/*!40111 SET @OLD_SQL_NOTES=@@SQL_NOTES, SQL_NOTES=0 */;


-- Copiando estrutura do banco de dados para ponto_facil_db
CREATE DATABASE IF NOT EXISTS `ponto_facil_db` /*!40100 DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_general_ci */;
USE `ponto_facil_db`;

-- Copiando estrutura para tabela ponto_facil_db.audit_logs
CREATE TABLE IF NOT EXISTS `audit_logs` (
  `id` int(11) NOT NULL AUTO_INCREMENT,
  `actor_user_id` int(11) DEFAULT NULL,
  `actor_username` varchar(255) DEFAULT NULL,
  `action` varchar(100) NOT NULL,
  `entity_type` varchar(100) NOT NULL,
  `entity_id` varchar(100) DEFAULT NULL,
  `old_data` longtext CHARACTER SET utf8mb4 COLLATE utf8mb4_bin DEFAULT NULL CHECK (json_valid(`old_data`)),
  `new_data` longtext CHARACTER SET utf8mb4 COLLATE utf8mb4_bin DEFAULT NULL CHECK (json_valid(`new_data`)),
  `reason` text DEFAULT NULL,
  `created_at` datetime NOT NULL,
  `actor_type` enum('USER','EMPLOYEE','TERMINAL','SYSTEM') NOT NULL DEFAULT 'USER',
  `actor_employee_id` int(11) DEFAULT NULL,
  `actor_name` varchar(255) NOT NULL DEFAULT 'Sistema',
  PRIMARY KEY (`id`),
  KEY `idx_audit_logs_created_at` (`created_at`),
  KEY `idx_audit_logs_entity` (`entity_type`,`entity_id`),
  KEY `idx_audit_logs_actor` (`actor_user_id`),
  KEY `idx_audit_logs_actor_user` (`actor_user_id`),
  KEY `idx_audit_logs_actor_employee` (`actor_employee_id`),
  KEY `idx_audit_logs_action` (`action`)
) ENGINE=InnoDB AUTO_INCREMENT=55 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;

-- Copiando dados para a tabela ponto_facil_db.audit_logs: ~54 rows (aproximadamente)
INSERT INTO `audit_logs` (`id`, `actor_user_id`, `actor_username`, `action`, `entity_type`, `entity_id`, `old_data`, `new_data`, `reason`, `created_at`, `actor_type`, `actor_employee_id`, `actor_name`) VALUES
	(1, 1, 'admin', 'CREATE', 'Employee', '5', NULL, '{"id":5,"fullName":"Usuário Teste","department":"RH","managerId":null,"isActive":true,"profilePicture":"employee-1792372639158-640719220.jpg"}', NULL, '2026-10-19 01:17:19', 'USER', NULL, 'admin'),
	(2, 1, 'admin', 'UPDATE', 'Employee', '5', '{"id":5,"fullName":"Usuário de Teste","department":"Recursos Humanos","managerId":null,"isActive":true,"profilePicture":"employee-1792373023598-402968902.png"}', '{"id":5,"fullName":"Usuário de Teste","department":"Recursos Humanos","managerId":null,"isActive":true,"profilePicture":"employee-1792373023598-402968902.png"}', NULL, '2026-10-19 01:23:43', 'USER', NULL, 'admin'),
	(3, 1, 'admin', 'CREATE', 'Employee', '6', NULL, '{"id":6,"fullName":"Tião Gavião","department":"Treinamento","managerId":null,"isActive":true,"profilePicture":"employee-1792374665698-659494721.png"}', NULL, '2026-10-19 01:51:05', 'USER', NULL, 'admin'),
	(4, 1, 'admin', 'UPDATE', 'Employee', '6', '{"id":6,"fullName":"Tião Gavião","department":"Treinamento Interno","managerId":null,"isActive":true,"profilePicture":"employee-1792374665698-659494721.png"}', '{"id":6,"fullName":"Tião Gavião","department":"Treinamento Interno","managerId":null,"isActive":true,"profilePicture":"employee-1792374665698-659494721.png"}', NULL, '2026-10-26 01:37:37', 'USER', NULL, 'admin'),
	(5, 1, 'admin', 'UPDATE', 'Employee', '6', '{"id":6,"fullName":"Tião Gavião","department":"Treinamento Interno","managerId":null,"isActive":true,"profilePicture":"employee-1792374665698-659494721.png"}', '{"id":6,"fullName":"Tião Gavião","department":"Treinamento Corporativo","managerId":null,"isActive":true,"profilePicture":"employee-1792374665698-659494721.png"}', NULL, '2026-10-26 01:40:20', 'USER', NULL, 'admin'),
	(6, 1, 'admin', 'UPDATE', 'User', '1', '{"id":1,"username":"admin","fullName":"Administrador","role":"admin","isBlocked":false}', '{"id":1,"username":"admin","fullName":"Administrador Teste","role":"admin","isBlocked":false}', NULL, '2026-10-26 01:46:36', 'USER', NULL, 'admin'),
	(7, 1, 'admin', 'UPDATE', 'Employee', '4', '{"id":4,"fullName":"Carlos Santos","department":"Administrativo","managerId":null,"isActive":true,"profilePicture":"employee-1788839936373-563352478.jpg"}', '{"id":4,"fullName":"Carlos Santos","department":"Administrativo","managerId":null,"isActive":true,"profilePicture":"employee-1788839936373-563352478.jpg"}', NULL, '2026-10-27 04:20:48', 'USER', NULL, 'admin'),
	(8, 1, 'admin', 'CREATE', 'TimeRecord', '6', NULL, '{"id":6,"employeeId":6,"capturedAt":"2026-10-27T11:03:00.000Z","method":"manual","status":"confirmed","createdByUserId":1,"reason":"Teste de criação de batida manual."}', 'Teste de criação de batida manual.', '2026-10-27 04:41:22', 'USER', NULL, 'admin'),
	(9, 1, 'admin', 'CREATE', 'TimeRecord', '7', NULL, '{"id":7,"employeeId":6,"capturedAt":"2026-10-27T11:03:00.000Z","method":"manual","status":"confirmed","createdByUserId":1,"reason":"Teste de criação de batida manual."}', 'Teste de criação de batida manual.', '2026-10-27 04:43:28', 'USER', NULL, 'admin'),
	(10, 1, 'admin', 'LOGIN', 'Auth', '1', NULL, '{"id":1,"username":"admin","role":"master"}', NULL, '2026-11-23 23:16:43', 'USER', NULL, 'Administrador Teste'),
	(11, 1, 'admin', 'TIME_RECORD_MANUAL', 'TimeRecord', '8', NULL, '{"id":8,"employeeId":6,"capturedAt":"2026-11-23T23:18:00.000Z","method":"manual","status":"confirmed","createdByUserId":1,"reason":"Esqueceu de bater"}', 'Esqueceu de bater', '2026-11-23 23:18:39', 'USER', NULL, 'Administrador Teste'),
	(12, 1, 'admin', 'CREATE', 'User', '4', NULL, '{"id":4,"username":"heman","email":"heman@teste.com.br","fullName":"He-Man","role":"master","isBlocked":false,"permissions":["dashboard.read","employees.read","employees.create","employees.update","timeRecords.read","timeRecords.createManual","timeRecords.requestCorrection","validations.read","validations.approve","audit.read","users.read","users.create","users.update","users.block","users.permissions","settings.manage"]}', NULL, '2026-11-23 23:30:11', 'USER', NULL, 'Administrador Teste'),
	(13, 1, 'admin', 'CREATE', 'User', '5', NULL, '{"id":5,"username":"onepunchman","email":"onepunchman@teste.com.br","fullName":"One Punch Man","role":"manager","isBlocked":false,"permissions":["dashboard.read","employees.read","employees.update","timeRecords.read","timeRecords.requestCorrection","validations.read","validations.approve"]}', NULL, '2026-11-23 23:31:31', 'USER', NULL, 'Administrador Teste'),
	(14, 1, 'admin', 'LOGOUT', 'Auth', '1', NULL, '{"id":1,"username":"admin","role":"master"}', NULL, '2026-11-23 23:31:55', 'USER', NULL, 'Administrador Teste'),
	(15, 4, 'heman', 'LOGIN', 'Auth', '4', NULL, '{"id":4,"username":"heman","role":"master"}', NULL, '2026-11-23 23:32:06', 'USER', NULL, 'He-Man'),
	(16, 4, 'heman', 'LOGOUT', 'Auth', '4', NULL, '{"id":4,"username":"heman","role":"master"}', NULL, '2026-11-23 23:32:09', 'USER', NULL, 'He-Man'),
	(17, 5, 'onepunchman', 'LOGIN', 'Auth', '5', NULL, '{"id":5,"username":"onepunchman","role":"manager"}', NULL, '2026-11-23 23:32:17', 'USER', NULL, 'One Punch Man'),
	(18, 5, 'onepunchman', 'LOGOUT', 'Auth', '5', NULL, '{"id":5,"username":"onepunchman","role":"manager"}', NULL, '2026-11-23 23:33:06', 'USER', NULL, 'One Punch Man'),
	(19, 1, 'admin', 'LOGIN', 'Auth', '1', NULL, '{"id":1,"username":"admin","role":"master"}', NULL, '2026-11-23 23:33:35', 'USER', NULL, 'Administrador Teste'),
	(20, 1, 'admin', 'UPDATE', 'Employee', '4', '{"id":4,"fullName":"Carlos Santos","cpf":"45678912300","department":"Administrativo","position":null,"managerId":null,"isActive":true,"profilePicture":"employee-1788839936373-563352478.jpg","faceRegistered":false}', '{"id":4,"fullName":"Carlos Santos","cpf":"45678912300","department":"Administrativo","position":null,"managerId":5,"isActive":true,"profilePicture":"employee-1788839936373-563352478.jpg","faceRegistered":false}', NULL, '2026-11-23 23:35:14', 'USER', NULL, 'Administrador Teste'),
	(21, 1, 'admin', 'LOGOUT', 'Auth', '1', NULL, '{"id":1,"username":"admin","role":"master"}', NULL, '2026-11-23 23:35:18', 'USER', NULL, 'Administrador Teste'),
	(22, 5, 'onepunchman', 'LOGIN', 'Auth', '5', NULL, '{"id":5,"username":"onepunchman","role":"manager"}', NULL, '2026-11-23 23:35:30', 'USER', NULL, 'One Punch Man'),
	(23, 1, 'admin', 'LOGIN', 'Auth', '1', NULL, '{"id":1,"username":"admin","role":"master"}', NULL, '2026-11-23 23:35:51', 'USER', NULL, 'Administrador Teste'),
	(24, 1, 'admin', 'PERMISSIONS_CHANGE', 'User', '5', '{"id":5,"username":"onepunchman","email":"onepunchman@teste.com.br","fullName":"One Punch Man","role":"manager","isBlocked":false,"permissions":["dashboard.read","employees.read","employees.update","timeRecords.read","timeRecords.requestCorrection","validations.read","validations.approve"]}', '{"id":5,"username":"onepunchman","email":"onepunchman@teste.com.br","fullName":"One Punch Man","role":"manager","isBlocked":false,"permissions":["dashboard.read","employees.read","employees.update","timeRecords.read","timeRecords.requestCorrection","validations.read","validations.approve","timeRecords.createManual"]}', NULL, '2026-11-23 23:36:05', 'USER', NULL, 'Administrador Teste'),
	(25, 5, 'onepunchman', 'TIME_RECORD_MANUAL', 'TimeRecord', '9', NULL, '{"id":9,"employeeId":4,"capturedAt":"2026-11-23T23:36:00.000Z","method":"manual","status":"confirmed","createdByUserId":5,"reason":"Preguiça de bater"}', 'Preguiça de bater', '2026-11-23 23:36:34', 'USER', NULL, 'One Punch Man'),
	(26, 1, 'admin', 'PERMISSIONS_CHANGE', 'User', '5', '{"id":5,"username":"onepunchman","email":"onepunchman@teste.com.br","fullName":"One Punch Man","role":"manager","isBlocked":false,"permissions":["timeRecords.createManual"]}', '{"id":5,"username":"onepunchman","email":"onepunchman@teste.com.br","fullName":"One Punch Man","role":"manager","isBlocked":false,"permissions":["timeRecords.createManual"]}', NULL, '2026-11-24 00:00:31', 'USER', NULL, 'Administrador Teste'),
	(27, 1, 'admin', 'PERMISSIONS_CHANGE', 'User', '5', '{"id":5,"username":"onepunchman","email":"onepunchman@teste.com.br","fullName":"One Punch Man","role":"manager","isBlocked":false,"permissions":["timeRecords.createManual"]}', '{"id":5,"username":"onepunchman","email":"onepunchman@teste.com.br","fullName":"One Punch Man","role":"manager","isBlocked":false,"permissions":["timeRecords.createManual"]}', NULL, '2026-11-24 00:00:46', 'USER', NULL, 'Administrador Teste'),
	(28, 1, 'admin', 'PERMISSIONS_CHANGE', 'User', '5', '{"id":5,"username":"onepunchman","email":"onepunchman@teste.com.br","fullName":"One Punch Man","role":"manager","isBlocked":false,"permissions":["timeRecords.createManual"]}', '{"id":5,"username":"onepunchman","email":"onepunchman@teste.com.br","fullName":"One Punch Man","role":"manager","isBlocked":false,"permissions":["timeRecords.createManual"]}', NULL, '2026-11-24 00:01:14', 'USER', NULL, 'Administrador Teste'),
	(29, 1, 'admin', 'PERMISSIONS_CHANGE', 'User', '5', '{"id":5,"username":"onepunchman","email":"onepunchman@teste.com.br","fullName":"One Punch Man","role":"manager","isBlocked":false,"permissions":["timeRecords.createManual"]}', '{"id":5,"username":"onepunchman","email":"onepunchman@teste.com.br","fullName":"One Punch Man","role":"manager","isBlocked":false,"permissions":[]}', NULL, '2026-11-24 01:17:34', 'USER', NULL, 'Administrador Teste'),
	(30, 1, 'admin', 'PERMISSIONS_CHANGE', 'User', '5', '{"id":5,"username":"onepunchman","email":"onepunchman@teste.com.br","fullName":"One Punch Man","role":"manager","isBlocked":false,"permissions":[]}', '{"id":5,"username":"onepunchman","email":"onepunchman@teste.com.br","fullName":"One Punch Man","role":"manager","isBlocked":false,"permissions":[]}', NULL, '2026-11-24 01:17:41', 'USER', NULL, 'Administrador Teste'),
	(31, 1, 'admin', 'ROLE_CHANGE', 'User', '5', '{"id":5,"username":"onepunchman","email":"onepunchman@teste.com.br","fullName":"One Punch Man","role":"manager","isBlocked":false,"permissions":[]}', '{"id":5,"username":"onepunchman","email":"onepunchman@teste.com.br","fullName":"One Punch Man","role":"master","isBlocked":false,"permissions":["dashboard.read","employees.read","employees.create","employees.update","timeRecords.read","timeRecords.createManual","timeRecords.requestCorrection","validations.read","validations.approve","audit.read","users.read","users.create","users.update","users.block","users.permissions","settings.manage"]}', NULL, '2026-11-24 01:30:07', 'USER', NULL, 'Administrador Teste'),
	(32, 1, 'admin', 'ROLE_CHANGE', 'User', '5', '{"id":5,"username":"onepunchman","email":"onepunchman@teste.com.br","fullName":"One Punch Man","role":"master","isBlocked":false,"permissions":["dashboard.read","employees.read","employees.create","employees.update","timeRecords.read","timeRecords.createManual","timeRecords.requestCorrection","validations.read","validations.approve","audit.read","users.read","users.create","users.update","users.block","users.permissions","settings.manage"]}', '{"id":5,"username":"onepunchman","email":"onepunchman@teste.com.br","fullName":"One Punch Man","role":"manager","isBlocked":false,"permissions":["dashboard.read","employees.read","timeRecords.read","timeRecords.requestCorrection","validations.read","validations.approve"]}', NULL, '2026-11-24 01:30:12', 'USER', NULL, 'Administrador Teste'),
	(33, 1, 'admin', 'PERMISSIONS_CHANGE', 'User', '3', '{"id":3,"username":"gestor_teste","email":"gestor.teste@example.com","fullName":"Gestor Teste","role":"manager","isBlocked":false,"permissions":["employees.read"]}', '{"id":3,"username":"gestor_teste","email":"gestor.teste@example.com","fullName":"Gestor Teste","role":"manager","isBlocked":false,"permissions":["dashboard.read","employees.read","timeRecords.read","timeRecords.requestCorrection","validations.read","validations.approve","timeRecords.createManual"]}', NULL, '2026-11-24 01:30:23', 'USER', NULL, 'Administrador Teste'),
	(34, 1, 'admin', 'PERMISSIONS_CHANGE', 'User', '5', '{"id":5,"username":"onepunchman","email":"onepunchman@teste.com.br","fullName":"One Punch Man","role":"manager","isBlocked":false,"permissions":["dashboard.read","employees.read","timeRecords.read","timeRecords.requestCorrection","validations.approve","validations.read"]}', '{"id":5,"username":"onepunchman","email":"onepunchman@teste.com.br","fullName":"One Punch Man","role":"manager","isBlocked":false,"permissions":["dashboard.read","employees.read","timeRecords.read","timeRecords.requestCorrection","validations.approve","validations.read","timeRecords.createManual"]}', NULL, '2026-11-24 01:30:30', 'USER', NULL, 'Administrador Teste'),
	(35, 1, 'admin', 'LOGIN', 'Auth', '1', NULL, '{"id":1,"username":"admin","role":"master"}', NULL, '2026-11-24 01:35:22', 'USER', NULL, 'Administrador Teste'),
	(36, 1, 'admin', 'TERMINAL_ACTIVATE', 'Auth', '1', NULL, '{"id":1,"username":"admin","role":"master"}', 'Terminal de ponto ativado.', '2026-11-24 01:35:22', 'USER', NULL, 'Administrador Teste'),
	(37, NULL, NULL, 'TIME_RECORD_CPF', 'TimeRecord', '10', NULL, '{"id":10,"employeeId":4,"capturedAt":"2026-11-24T01:35:57.422Z","method":"cpf","status":"pending","createdByUserId":null,"reason":"Batida por CPF aguardando validação."}', 'Batida por CPF aguardando validação.', '2026-11-24 01:35:57', 'EMPLOYEE', 4, 'Carlos Santos'),
	(38, NULL, NULL, 'CREATE', 'Validation', '1', NULL, '{"id":1,"timeRecordId":10,"employeeId":4,"status":"pending","reason":"Batida registrada por CPF no terminal."}', 'Batida registrada por CPF no terminal.', '2026-11-24 01:35:57', 'EMPLOYEE', 4, 'Carlos Santos'),
	(39, 5, 'onepunchman', 'VALIDATION_APPROVE', 'Validation', '1', '{"id":1,"timeRecordId":10,"employeeId":4,"status":"pending","reason":"Batida registrada por CPF no terminal.","reviewedByUserId":null,"reviewedAt":null,"reviewNote":null}', '{"id":1,"timeRecordId":10,"employeeId":4,"status":"approved","reason":"Batida registrada por CPF no terminal.","reviewedByUserId":5,"reviewedAt":"2026-11-24T01:36:15.303Z","reviewNote":"Sem internet"}', 'Sem internet', '2026-11-24 01:36:15', 'USER', NULL, 'One Punch Man'),
	(40, 5, 'onepunchman', 'UPDATE', 'TimeRecord', '10', '{"id":10,"employeeId":4,"capturedAt":"2026-11-24T01:35:57.000Z","method":"cpf","status":"pending","createdByUserId":null,"reason":"Batida por CPF aguardando validação."}', '{"id":10,"employeeId":4,"capturedAt":"2026-11-24T01:35:57.000Z","method":"cpf","status":"confirmed","createdByUserId":null,"reason":"Batida por CPF aguardando validação."}', 'Resultado da validação: approved', '2026-11-24 01:36:15', 'USER', NULL, 'One Punch Man'),
	(41, NULL, NULL, 'TIME_RECORD_CPF', 'TimeRecord', '11', NULL, '{"id":11,"employeeId":4,"capturedAt":"2026-11-24T01:37:46.459Z","method":"cpf","status":"pending","createdByUserId":null,"reason":"Batida por CPF aguardando validação."}', 'Batida por CPF aguardando validação.', '2026-11-24 01:37:46', 'EMPLOYEE', 4, 'Carlos Santos'),
	(42, NULL, NULL, 'CREATE', 'Validation', '2', NULL, '{"id":2,"timeRecordId":11,"employeeId":4,"status":"pending","reason":"Batida registrada por CPF no terminal."}', 'Batida registrada por CPF no terminal.', '2026-11-24 01:37:46', 'EMPLOYEE', 4, 'Carlos Santos'),
	(43, 5, 'onepunchman', 'LOGOUT', 'Auth', '5', NULL, '{"id":5,"username":"onepunchman","role":"manager"}', NULL, '2026-11-24 01:37:59', 'USER', NULL, 'One Punch Man'),
	(44, 1, 'admin', 'LOGIN', 'Auth', '1', NULL, '{"id":1,"username":"admin","role":"master"}', NULL, '2026-11-24 01:38:01', 'USER', NULL, 'Administrador Teste'),
	(45, 1, 'admin', 'LOGIN', 'Auth', '1', NULL, '{"id":1,"username":"admin","role":"master"}', NULL, '2026-11-24 02:29:15', 'USER', NULL, 'Administrador Teste'),
	(46, 1, 'admin', 'TERMINAL_ACTIVATE', 'Auth', '1', NULL, '{"id":1,"username":"admin","role":"master"}', 'Terminal de ponto ativado.', '2026-11-24 02:29:15', 'USER', NULL, 'Administrador Teste'),
	(47, 1, 'admin', 'LOGOUT', 'Auth', '1', NULL, '{"id":1,"username":"admin","role":"master"}', NULL, '2026-11-24 03:06:15', 'USER', NULL, 'Administrador Teste'),
	(48, 4, 'heman', 'LOGIN', 'Auth', '4', NULL, '{"id":4,"username":"heman","role":"master"}', NULL, '2026-11-24 03:06:22', 'USER', NULL, 'He-Man'),
	(49, 4, 'heman', 'UPDATE', 'Employee', '2', '{"id":2,"fullName":"Maria Oliveira","cpf":"98765432100","department":"Recursos Humanos","position":null,"managerId":null,"isActive":true,"profilePicture":"default-employee.jpg","faceRegistered":false}', '{"id":2,"fullName":"Maria Oliveira","cpf":"98765432100","department":"Recursos Humanos","position":null,"managerId":3,"isActive":true,"profilePicture":"default-employee.jpg","faceRegistered":false}', NULL, '2026-11-24 03:07:14', 'USER', NULL, 'He-Man'),
	(50, 4, 'heman', 'UPDATE', 'Employee', '6', '{"id":6,"fullName":"Tião Gavião","cpf":"11111111111","department":"Treinamento Corporativo","position":null,"managerId":null,"isActive":true,"profilePicture":"employee-1792374665698-659494721.png","faceRegistered":false}', '{"id":6,"fullName":"Tião Gavião","cpf":"11111111111","department":"Tecnologia","position":null,"managerId":5,"isActive":true,"profilePicture":"employee-1795489659416-61507618.jpg","faceRegistered":false}', NULL, '2026-11-24 03:07:39', 'USER', NULL, 'He-Man'),
	(51, 4, 'heman', 'UPDATE', 'Employee', '5', '{"id":5,"fullName":"Usuário de Teste","cpf":"78965432103","department":"Recursos Humanos","position":null,"managerId":null,"isActive":true,"profilePicture":"employee-1792373023598-402968902.png","faceRegistered":false}', '{"id":5,"fullName":"Usuário de Teste","cpf":"78965432103","department":"Recursos Humanos","position":null,"managerId":null,"isActive":true,"profilePicture":"employee-1795489671597-384323448.jpg","faceRegistered":false}', NULL, '2026-11-24 03:07:51', 'USER', NULL, 'He-Man'),
	(52, 4, 'heman', 'UPDATE', 'User', '3', '{"id":3,"username":"gestor_teste","email":"gestor.teste@example.com","fullName":"Gestor Teste","role":"manager","isBlocked":false,"permissions":["dashboard.read","employees.read","timeRecords.createManual","timeRecords.read","timeRecords.requestCorrection","validations.approve","validations.read"]}', '{"id":3,"username":"optimusprime","email":"optimusprime@example.com","fullName":"Optimus Prime","role":"manager","isBlocked":false,"permissions":["dashboard.read","employees.read","timeRecords.createManual","timeRecords.read","timeRecords.requestCorrection","validations.approve","validations.read"]}', 'Dados da conta e senha atualizados pelo Master.', '2026-11-24 03:23:15', 'USER', NULL, 'He-Man'),
	(53, 4, 'heman', 'UPDATE', 'User', '2', '{"id":2,"username":"rh_consulta","email":"rh.consulta@example.com","fullName":"RH Consulta","role":"rh","isBlocked":false,"permissions":["employees.read"]}', '{"id":2,"username":"margesimpson","email":"margesimpson@example.com","fullName":"Marge Simpson","role":"rh","isBlocked":false,"permissions":["employees.read"]}', 'Dados da conta e senha atualizados pelo Master.', '2026-11-24 03:26:20', 'USER', NULL, 'He-Man'),
	(54, 4, 'heman', 'UPDATE', 'Employee', '5', '{"id":5,"fullName":"Usuário de Teste","cpf":"78965432103","department":"Recursos Humanos","position":null,"managerId":null,"isActive":true,"profilePicture":"employee-1795489671597-384323448.jpg","faceRegistered":false}', '{"id":5,"fullName":"Usuário de Teste","cpf":"78965432103","department":"Recursos Humanos","position":null,"managerId":3,"isActive":true,"profilePicture":"employee-1795489671597-384323448.jpg","faceRegistered":false}', NULL, '2026-11-24 03:29:28', 'USER', NULL, 'He-Man');

-- Copiando estrutura para tabela ponto_facil_db.employees
CREATE TABLE IF NOT EXISTS `employees` (
  `id` int(11) NOT NULL AUTO_INCREMENT,
  `full_name` varchar(150) NOT NULL,
  `cpf` varchar(11) NOT NULL,
  `profile_picture` varchar(255) NOT NULL DEFAULT 'default-employee.jpg',
  `department` varchar(100) DEFAULT NULL,
  `manager_id` int(11) DEFAULT NULL,
  `is_active` tinyint(1) NOT NULL DEFAULT 1,
  `created_at` datetime NOT NULL,
  `updated_at` datetime NOT NULL,
  `position` varchar(120) DEFAULT NULL,
  `face_descriptor` longtext CHARACTER SET utf8mb4 COLLATE utf8mb4_bin DEFAULT NULL CHECK (json_valid(`face_descriptor`)),
  PRIMARY KEY (`id`),
  UNIQUE KEY `cpf` (`cpf`),
  UNIQUE KEY `cpf_2` (`cpf`),
  UNIQUE KEY `idx_unique_employee_cpf` (`cpf`),
  UNIQUE KEY `cpf_3` (`cpf`),
  UNIQUE KEY `cpf_4` (`cpf`),
  KEY `idx_employees_manager` (`manager_id`),
  KEY `idx_employees_department` (`department`),
  KEY `idx_employees_active` (`is_active`),
  CONSTRAINT `employees_ibfk_1` FOREIGN KEY (`manager_id`) REFERENCES `users` (`id`) ON DELETE SET NULL ON UPDATE CASCADE
) ENGINE=InnoDB AUTO_INCREMENT=12 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;

-- Copiando dados para a tabela ponto_facil_db.employees: ~10 rows (aproximadamente)
INSERT INTO `employees` (`id`, `full_name`, `cpf`, `profile_picture`, `department`, `manager_id`, `is_active`, `created_at`, `updated_at`, `position`, `face_descriptor`) VALUES
	(1, 'João da Silva', '12345678901', 'default-employee.jpg', 'Desenvolvimento', 3, 1, '2026-09-08 02:20:37', '2026-09-08 02:37:12', NULL, NULL),
	(2, 'Maria Oliveira', '98765432100', 'default-employee.jpg', 'Recursos Humanos', 3, 1, '2026-09-08 02:36:45', '2026-11-24 03:07:14', NULL, NULL),
	(4, 'Carlos Santos', '45678912300', 'employee-1788839936373-563352478.jpg', 'Administrativo', 5, 1, '2026-09-08 03:32:20', '2026-11-23 23:35:14', NULL, NULL),
	(5, 'Usuário de Teste', '78965432103', 'employee-1795489671597-384323448.jpg', 'Recursos Humanos', 3, 1, '2026-10-19 01:17:19', '2026-11-24 03:29:28', NULL, NULL),
	(6, 'Tião Gavião', '11111111111', 'employee-1795489659416-61507618.jpg', 'Tecnologia', 5, 1, '2026-10-19 01:51:05', '2026-11-24 03:07:39', NULL, NULL),
	(7, 'Homer Simpson', '22222222222', 'default-employee.jpg', 'Administrativo', 5, 1, '2026-11-24 00:28:54', '2026-11-24 00:28:54', 'Assistente Administrativo', NULL),
	(8, 'Velma Dinkley', '33333333333', 'default-employee.jpg', 'Tecnologia', 5, 1, '2026-11-24 00:28:54', '2026-11-24 00:28:54', 'Analista de Sistemas', NULL),
	(9, 'Johnny Bravo', '44444444444', 'default-employee.jpg', 'Comercial', 5, 1, '2026-11-24 00:28:54', '2026-11-24 00:28:54', 'Executivo de Vendas', NULL),
	(10, 'Bob Esponja', '55555555555', 'default-employee.jpg', 'Financeiro', 3, 1, '2026-11-24 00:28:54', '2026-11-24 00:28:54', 'Assistente Financeiro', NULL),
	(11, 'Fred Flintstone', '66666666666', 'default-employee.jpg', 'Operações', 3, 1, '2026-11-24 00:28:54', '2026-11-24 00:28:54', 'Analista de Operações', NULL);

-- Copiando estrutura para tabela ponto_facil_db.time_records
CREATE TABLE IF NOT EXISTS `time_records` (
  `id` int(11) NOT NULL AUTO_INCREMENT,
  `employee_id` int(11) NOT NULL,
  `captured_at` datetime NOT NULL,
  `method` enum('facial','cpf','manual') NOT NULL,
  `status` enum('confirmed','pending','rejected') NOT NULL DEFAULT 'confirmed',
  `captured_picture` varchar(255) DEFAULT NULL,
  `created_by_user_id` int(11) DEFAULT NULL,
  `reason` text DEFAULT NULL,
  `created_at` datetime NOT NULL,
  `updated_at` datetime NOT NULL,
  PRIMARY KEY (`id`),
  KEY `idx_time_records_employee` (`employee_id`),
  KEY `idx_time_records_captured_at` (`captured_at`),
  KEY `idx_time_records_status` (`status`),
  KEY `idx_time_records_employee_date` (`employee_id`,`captured_at`),
  KEY `created_by_user_id` (`created_by_user_id`),
  CONSTRAINT `time_records_ibfk_7` FOREIGN KEY (`employee_id`) REFERENCES `employees` (`id`) ON DELETE NO ACTION ON UPDATE CASCADE,
  CONSTRAINT `time_records_ibfk_8` FOREIGN KEY (`created_by_user_id`) REFERENCES `users` (`id`) ON DELETE SET NULL ON UPDATE CASCADE
) ENGINE=InnoDB AUTO_INCREMENT=12 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;

-- Copiando dados para a tabela ponto_facil_db.time_records: ~6 rows (aproximadamente)
INSERT INTO `time_records` (`id`, `employee_id`, `captured_at`, `method`, `status`, `captured_picture`, `created_by_user_id`, `reason`, `created_at`, `updated_at`) VALUES
	(6, 6, '2026-10-27 11:03:00', 'manual', 'confirmed', NULL, 1, 'Teste de criação de batida manual.', '2026-10-27 04:41:22', '2026-10-27 04:41:22'),
	(7, 6, '2026-10-27 11:03:00', 'manual', 'confirmed', NULL, 1, 'Teste de criação de batida manual.', '2026-10-27 04:43:28', '2026-10-27 04:43:28'),
	(8, 6, '2026-11-23 23:18:00', 'manual', 'confirmed', NULL, 1, 'Esqueceu de bater', '2026-11-23 23:18:39', '2026-11-23 23:18:39'),
	(9, 4, '2026-11-23 23:36:00', 'manual', 'confirmed', NULL, 5, 'Preguiça de bater', '2026-11-23 23:36:34', '2026-11-23 23:36:34'),
	(10, 4, '2026-11-24 01:35:57', 'cpf', 'confirmed', NULL, NULL, 'Batida por CPF aguardando validação.', '2026-11-24 01:35:57', '2026-11-24 01:36:15'),
	(11, 4, '2026-11-24 01:37:46', 'cpf', 'pending', NULL, NULL, 'Batida por CPF aguardando validação.', '2026-11-24 01:37:46', '2026-11-24 01:37:46');

-- Copiando estrutura para tabela ponto_facil_db.user_permissions
CREATE TABLE IF NOT EXISTS `user_permissions` (
  `id` int(11) NOT NULL AUTO_INCREMENT,
  `user_id` int(11) NOT NULL,
  `permission` varchar(100) NOT NULL,
  `created_at` datetime NOT NULL,
  `updated_at` datetime NOT NULL,
  PRIMARY KEY (`id`),
  UNIQUE KEY `uq_user_permissions_user_permission` (`user_id`,`permission`),
  CONSTRAINT `user_permissions_ibfk_1` FOREIGN KEY (`user_id`) REFERENCES `users` (`id`) ON UPDATE CASCADE
) ENGINE=InnoDB AUTO_INCREMENT=27 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;

-- Copiando dados para a tabela ponto_facil_db.user_permissions: ~15 rows (aproximadamente)
INSERT INTO `user_permissions` (`id`, `user_id`, `permission`, `created_at`, `updated_at`) VALUES
	(1, 2, 'employees.read', '2026-10-19 00:17:46', '2026-10-19 00:17:46'),
	(13, 3, 'dashboard.read', '2026-11-24 01:30:23', '2026-11-24 01:30:23'),
	(14, 3, 'employees.read', '2026-11-24 01:30:23', '2026-11-24 01:30:23'),
	(15, 3, 'timeRecords.read', '2026-11-24 01:30:23', '2026-11-24 01:30:23'),
	(16, 3, 'timeRecords.requestCorrection', '2026-11-24 01:30:23', '2026-11-24 01:30:23'),
	(17, 3, 'validations.read', '2026-11-24 01:30:23', '2026-11-24 01:30:23'),
	(18, 3, 'validations.approve', '2026-11-24 01:30:23', '2026-11-24 01:30:23'),
	(19, 3, 'timeRecords.createManual', '2026-11-24 01:30:23', '2026-11-24 01:30:23'),
	(20, 5, 'dashboard.read', '2026-11-24 01:30:30', '2026-11-24 01:30:30'),
	(21, 5, 'employees.read', '2026-11-24 01:30:30', '2026-11-24 01:30:30'),
	(22, 5, 'timeRecords.read', '2026-11-24 01:30:30', '2026-11-24 01:30:30'),
	(23, 5, 'timeRecords.requestCorrection', '2026-11-24 01:30:30', '2026-11-24 01:30:30'),
	(24, 5, 'validations.approve', '2026-11-24 01:30:30', '2026-11-24 01:30:30'),
	(25, 5, 'validations.read', '2026-11-24 01:30:30', '2026-11-24 01:30:30'),
	(26, 5, 'timeRecords.createManual', '2026-11-24 01:30:30', '2026-11-24 01:30:30');

-- Copiando estrutura para tabela ponto_facil_db.users
CREATE TABLE IF NOT EXISTS `users` (
  `id` int(11) NOT NULL AUTO_INCREMENT,
  `username` varchar(255) NOT NULL,
  `email` varchar(255) NOT NULL,
  `password` varchar(255) NOT NULL,
  `full_name` varchar(255) DEFAULT NULL,
  `profile_picture` varchar(255) DEFAULT 'default-profile.png',
  `is_blocked` tinyint(1) NOT NULL DEFAULT 0,
  `created_at` datetime NOT NULL,
  `updated_at` datetime NOT NULL,
  `role` enum('master','admin','rh','manager') NOT NULL DEFAULT 'rh',
  PRIMARY KEY (`id`),
  UNIQUE KEY `idx_unique_username` (`username`),
  UNIQUE KEY `idx_unique_email` (`email`),
  KEY `idx_users_role` (`role`),
  KEY `idx_users_blocked` (`is_blocked`)
) ENGINE=InnoDB AUTO_INCREMENT=6 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;

-- Copiando dados para a tabela ponto_facil_db.users: ~5 rows (aproximadamente)
INSERT INTO `users` (`id`, `username`, `email`, `password`, `full_name`, `profile_picture`, `is_blocked`, `created_at`, `updated_at`, `role`) VALUES
	(1, 'admin', 'admin@pontofacil.com', '$2b$10$p1hRDNPfy8zF.reAe6AEueR2edr3n2nABvdS4n9CRd9uk.fQKDIDW', 'Administrador Teste', 'profile-1-1788842233221-152612707.png', 0, '2026-09-08 01:16:53', '2026-10-26 01:46:36', 'master'),
	(2, 'margesimpson', 'margesimpson@example.com', '$2b$10$e9/OuzS2biuKYCJJIjnd9ubZuqrBVjbT51ivX3l0dbawv.lPh0/im', 'Marge Simpson', 'default-profile.png', 0, '2026-10-19 00:17:46', '2026-11-24 03:26:20', 'rh'),
	(3, 'optimusprime', 'optimusprime@example.com', '$2b$10$ymtTYDMddISK7ywhwQzoVO0mrOivv8FGeOmu.3.TQvZmBt2Gb5Ijm', 'Optimus Prime', 'default-profile.png', 0, '2026-10-19 00:47:23', '2026-11-24 03:23:15', 'manager'),
	(4, 'heman', 'heman@teste.com.br', '$2b$10$v.EOgRchx/1kY81WxDYON.36CeJXXYzyNsAb4FpiMvu/OOygFPAyi', 'He-Man', 'default-profile.png', 0, '2026-11-23 23:30:11', '2026-11-23 23:30:11', 'master'),
	(5, 'onepunchman', 'onepunchman@teste.com.br', '$2b$10$FnpDbhP84ms6MOvxg9/1ROAqztTD0UI7ddHqEMZNHec2DoJbbgzCu', 'One Punch Man', 'default-profile.png', 0, '2026-11-23 23:31:31', '2026-11-24 01:30:12', 'manager');

-- Copiando estrutura para tabela ponto_facil_db.validations
CREATE TABLE IF NOT EXISTS `validations` (
  `id` int(11) NOT NULL AUTO_INCREMENT,
  `time_record_id` int(11) NOT NULL,
  `employee_id` int(11) NOT NULL,
  `status` enum('pending','approved','rejected') NOT NULL DEFAULT 'pending',
  `reason` text DEFAULT NULL,
  `reviewed_by_user_id` int(11) DEFAULT NULL,
  `reviewed_at` datetime DEFAULT NULL,
  `review_note` text DEFAULT NULL,
  `created_at` datetime NOT NULL,
  `updated_at` datetime NOT NULL,
  PRIMARY KEY (`id`),
  UNIQUE KEY `time_record_id` (`time_record_id`),
  UNIQUE KEY `uq_validation_time_record` (`time_record_id`),
  KEY `idx_validations_status` (`status`),
  KEY `idx_validations_employee` (`employee_id`),
  KEY `reviewed_by_user_id` (`reviewed_by_user_id`),
  CONSTRAINT `validations_ibfk_7` FOREIGN KEY (`time_record_id`) REFERENCES `time_records` (`id`) ON DELETE NO ACTION ON UPDATE CASCADE,
  CONSTRAINT `validations_ibfk_8` FOREIGN KEY (`employee_id`) REFERENCES `employees` (`id`) ON DELETE NO ACTION ON UPDATE CASCADE,
  CONSTRAINT `validations_ibfk_9` FOREIGN KEY (`reviewed_by_user_id`) REFERENCES `users` (`id`) ON DELETE SET NULL ON UPDATE CASCADE
) ENGINE=InnoDB AUTO_INCREMENT=3 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;

-- Copiando dados para a tabela ponto_facil_db.validations: ~2 rows (aproximadamente)
INSERT INTO `validations` (`id`, `time_record_id`, `employee_id`, `status`, `reason`, `reviewed_by_user_id`, `reviewed_at`, `review_note`, `created_at`, `updated_at`) VALUES
	(1, 10, 4, 'approved', 'Batida registrada por CPF no terminal.', 5, '2026-11-24 01:36:15', 'Sem internet', '2026-11-24 01:35:57', '2026-11-24 01:36:15'),
	(2, 11, 4, 'pending', 'Batida registrada por CPF no terminal.', NULL, NULL, NULL, '2026-11-24 01:37:46', '2026-11-24 01:37:46');

-- Copiando estrutura para trigger ponto_facil_db.trg_audit_logs_no_delete
SET @OLDTMP_SQL_MODE=@@SQL_MODE, SQL_MODE='IGNORE_SPACE,NO_ZERO_IN_DATE,NO_ZERO_DATE,NO_ENGINE_SUBSTITUTION';
DELIMITER //
CREATE TRIGGER trg_audit_logs_no_delete
    BEFORE DELETE ON audit_logs
    FOR EACH ROW
    SIGNAL SQLSTATE '45000'
      SET MESSAGE_TEXT =
        'Os registros de auditoria não podem ser excluídos.'//
DELIMITER ;
SET SQL_MODE=@OLDTMP_SQL_MODE;

-- Copiando estrutura para trigger ponto_facil_db.trg_audit_logs_no_update
SET @OLDTMP_SQL_MODE=@@SQL_MODE, SQL_MODE='IGNORE_SPACE,NO_ZERO_IN_DATE,NO_ZERO_DATE,NO_ENGINE_SUBSTITUTION';
DELIMITER //
CREATE TRIGGER trg_audit_logs_no_update
    BEFORE UPDATE ON audit_logs
    FOR EACH ROW
    SIGNAL SQLSTATE '45000'
      SET MESSAGE_TEXT =
        'Os registros de auditoria são imutáveis.'//
DELIMITER ;
SET SQL_MODE=@OLDTMP_SQL_MODE;

/*!40103 SET TIME_ZONE=IFNULL(@OLD_TIME_ZONE, 'system') */;
/*!40101 SET SQL_MODE=IFNULL(@OLD_SQL_MODE, '') */;
/*!40014 SET FOREIGN_KEY_CHECKS=IFNULL(@OLD_FOREIGN_KEY_CHECKS, 1) */;
/*!40101 SET CHARACTER_SET_CLIENT=@OLD_CHARACTER_SET_CLIENT */;
/*!40111 SET SQL_NOTES=IFNULL(@OLD_SQL_NOTES, 1) */;
