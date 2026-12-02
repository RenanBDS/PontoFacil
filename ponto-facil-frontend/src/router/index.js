import { createRouter, createWebHistory } from "vue-router";
import { useAuthStore } from "../stores/auth";

const routes = [
  { path: "/", redirect: "/login" },

  {
    path: "/login",
    name: "login",
    component: () => import("../views/auth/LoginView.vue"),
    meta: { fullscreen: true },
  },

  {
    path: "/terminal",
    name: "terminal",
    component: () => import("../views/terminal/TerminalView.vue"),
    meta: {
      requiresAuth: true,
      blockedRoles: ["manager"],
      fullscreen: true,
    },
  },

  {
    path: "/dashboard",
    name: "dashboard",
    component: () => import("../views/dashboard/DashboardView.vue"),
    meta: {
      requiresAuth: true,
      requiredPermissions: ["dashboard.read"],
    },
  },

  {
    path: "/employees",
    name: "employees",
    component: () => import("../views/employees/EmployeesView.vue"),
    meta: {
      requiresAuth: true,
      requiredPermissions: ["employees.read"],
    },
  },

  {
    path: "/employees/new",
    name: "employee-create",
    component: () => import("../views/employees/EmployeeFormView.vue"),
    meta: {
      requiresAuth: true,
      requiredPermissions: ["employees.create"],
    },
  },

  {
    path: "/employees/:id/edit",
    name: "employee-edit",
    component: () => import("../views/employees/EmployeeFormView.vue"),
    meta: {
      requiresAuth: true,
      requiredPermissions: ["employees.update"],
    },
  },

  {
    path: "/time-records",
    name: "time-records",
    component: () => import("../views/records/TimeRecordsView.vue"),
    meta: {
      requiresAuth: true,
      requiredPermissions: ["timeRecords.read"],
    },
  },

  {
    path: "/time-records/manual",
    name: "time-record-manual",
    component: () => import("../views/records/ManualTimeRecordView.vue"),
    meta: {
      requiresAuth: true,
      requiredPermissions: ["timeRecords.createManual"],
    },
  },

  {
    path: "/validations",
    name: "validations",
    component: () =>
      import("../views/validations/PendingValidationsView.vue"),
    meta: {
      requiresAuth: true,
      requiredPermissions: ["validations.read"],
    },
  },

  {
    path: "/reports",
    name: "reports",
    component: () => import("../views/reports/ReportsView.vue"),
    meta: {
      requiresAuth: true,
      requiredPermissions: ["reports.read"],
    },
  },

  {
    path: "/audit",
    name: "audit",
    component: () => import("../views/AuditView.vue"),
    meta: {
      requiresAuth: true,
      requiredPermissions: ["audit.read"],
    },
  },

  {
    path: "/admin/users",
    name: "admin-users",
    component: () => import("../views/admin/AdminUsersView.vue"),
    meta: {
      requiresAuth: true,
      requiresMaster: true,
      requiredPermissions: ["users.read"],
    },
  },

  {
    path: "/my-profile",
    name: "my-profile",
    component: () => import("../views/profile/MyProfileView.vue"),
    meta: {
      requiresAuth: true,
    },
  },

  {
    path: "/access-denied",
    name: "access-denied",
    component: () => import("../views/ForbiddenView.vue"),
    meta: {
      requiresAuth: true,
    },
  },

  {
    path: "/:pathMatch(.*)*",
    name: "not-found",
    component: () => import("../views/NotFoundView.vue"),
  },
];

const router = createRouter({
  history: createWebHistory(),
  routes,
});

router.beforeEach(async (to) => {
  const authStore = useAuthStore();

  // Rota protegida sem usuário autenticado
  if (to.meta.requiresAuth && !authStore.isAuthenticated) {
    return {
      name: "login",
      query: { redirect: to.fullPath },
    };
  }

  // Usuário já autenticado não precisa voltar ao login
  if (to.name === "login" && authStore.isAuthenticated) {
    return { name: "dashboard" };
  }

  /*
   * Atualiza o usuário e as permissões com o backend.
   *
   * Importante:
   * - 401 verdadeiro encerra a sessão.
   * - falha de rede não deve causar:
   *   login -> dashboard -> login -> dashboard...
   *
   * Em caso de indisponibilidade do backend, usamos o usuário
   * que já está persistido localmente.
   */
  if (to.meta.requiresAuth && authStore.isAuthenticated) {
    try {
      await authStore.syncProfile();
    } catch (error) {
      if (error?.status === 401 || !authStore.isAuthenticated) {
        return {
          name: "login",
          query: { redirect: to.fullPath },
        };
      }
    }
  }

  /*
   * Bloqueio por perfil.
   *
   * Atualmente utilizado para impedir o Gestor de acessar
   * diretamente o Terminal de Ponto.
   *
   * Mesmo que ele digite:
   * http://localhost:5173/terminal
   *
   * será enviado para Acesso Negado.
   */
  const blockedRoles = to.meta.blockedRoles || [];

  if (blockedRoles.includes(authStore.user?.role)) {
    return { name: "access-denied" };
  }

  // Rotas exclusivas do Master
  if (to.meta.requiresMaster && !authStore.isMaster) {
    return { name: "access-denied" };
  }

  /*
   * Verificação das permissões necessárias da rota.
   *
   * Exemplo:
   * /employees exige employees.read
   * /reports exige reports.read
   */
  const requiredPermissions = to.meta.requiredPermissions || [];

  if (
    !requiredPermissions.every((permission) =>
      authStore.hasPermission(permission),
    )
  ) {
    return { name: "access-denied" };
  }
});

export default router;