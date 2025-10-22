import { createRouter, createWebHistory } from "vue-router"
import beforeEach from "./navigation-guards/before-each"
import afterEach from "./navigation-guards/after-each"

export const routes = [{
  path    : "/",
  redirect: "/login"
}]

const router = createRouter({
  history: createWebHistory(process.env.VITE_API_BASE),
  routes,
})

router.beforeEach(beforeEach)
router.afterEach(afterEach)

export default router
