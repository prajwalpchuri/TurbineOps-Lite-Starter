import Cookies from "js-cookie"
import { COOKIE_OPTIONS } from "./constants"

export const cookieStorage = {
  setItem(key: string, value: string) {
    Cookies.set(key, value, COOKIE_OPTIONS) ||  null
  },
  getItem(key: string): string | null {
    return Cookies.get(key) || null
  },
  removeItem(key: string) {
    Cookies.remove(key)
  }
}