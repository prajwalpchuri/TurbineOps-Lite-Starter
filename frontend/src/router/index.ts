import { createRouter, createWebHistory } from "vue-router"
import beforeEach from "./navigation-guards/before-each"
import afterEach from "./navigation-guards/after-each"

export const routes = [{
  path    : "/",
  redirect: "/login"
}, {
  path     : "/",
  component: () => import(/* webpackChunkName: "blank" */ "../layouts/blank/index.vue"),
  children : [{
    path     : "/login",
    name     : "login",
    component: () => import(/* webpackChunkName: "login" */ "../pages/login/index.vue"),
    meta     : {
    }
  }]
}, {
  path     : "/",
  component: () => import(/* webpackChunkName: "blank" */ "../layouts/default/index.vue"),
  children : [{
    path     : "/dashboard",
    name     : "dashboard",
    component: () => import(/* webpackChunkName: "dashboard" */ "../pages/dashboard/index.vue"),
    meta     : {
    }
  }, {
    path     : "/turbines",
    name     : "turbines",
    component: () => import(/* webpackChunkName: "turbines" */ "../pages/turbines/index.vue"),
    meta     : {
    }
  }, {
    path     : "/findings",
    name     : "findings",
    component: () => import(/* webpackChunkName: "findings" */ "../pages/findings/index.vue"),
    meta     : {
    }
  }, {
    path     : "/inspections",
    name     : "inspections",
    component: () => import(/* webpackChunkName: "inspections" */ "../pages/inspections/index.vue"),
    meta     : {
    }
  }, {
    path     : "/repair-plans",
    name     : "repair-plans",
    component: () => import(/* webpackChunkName: "repair-plans" */ "../pages/repair-plans/index.vue"),
    meta     : {
    }
  }, {
    path     : "/logs",
    name     : "logs",
    component: () => import(/* webpackChunkName: "logs" */ "../pages/logs/index.vue"),
    meta     : {
    }
  }]
}]

const router = createRouter({
  history: createWebHistory(process.env.VITE_API_BASE),
  routes
})

router.beforeEach(beforeEach)
router.afterEach(afterEach)

export default router
