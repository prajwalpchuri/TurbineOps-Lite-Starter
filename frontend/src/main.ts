import { createApp } from "vue"
import App from "./App.vue"
import router from "./router"
import pinia from "./store"

import "vuetify/styles"
import { createVuetify } from "vuetify"
import * as components from "vuetify/components"
import * as directives from "vuetify/directives"
import { aliases, mdi } from "vuetify/iconsets/mdi"
import "@mdi/font/css/materialdesignicons.css"

import { Field, Form, defineRule, configure } from "vee-validate"
import { required, email } from "@vee-validate/rules"

defineRule("required", required)
defineRule("email", email)

configure({
  validateOnBlur       : true,
  validateOnChange     : true,
  validateOnInput      : false,
  validateOnModelUpdate: true
})

const vuetify = createVuetify({
  components,
  directives,
  icons: {
    defaultSet: "mdi",
    aliases,
    sets      : {
      mdi
    }
  }
})

const app = createApp(App)

app.component("vee-field", Field)
app.component("vee-form", Form)

app.use(router)
app.use(pinia)
app.use(vuetify)
app.mount("#app")
