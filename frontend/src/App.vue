<template lang="pug">
v-app
  v-main
    v-container.pa-6
      h1 TurbineOps Lite
      p Starter UI – list/create turbines via REST. Extend with Inspections, Findings, and Repair Plans.

      v-row.align-center.mb-4
        v-col(cols="12" sm="6" md="4")
          v-text-field(
            v-model="name"
            label="New turbine name"
            variant="outlined"
            density="comfortable"
            hide-details
          )
        v-col(cols="12" sm="3" md="2")
          v-btn(color="primary" @click="create" :disabled="!name") Create

      v-divider.mb-4

      v-list
        v-list-item(
          v-for="t in turbines"
          :key="t.id"
        )
          v-list-item-title {{ t.name }}
</template>

<script lang="ts" setup>
import { ref, onMounted } from 'vue'

type Turbine = { id: string; name: string }

const turbines = ref<Turbine[]>([])
const name = ref('')

const fetchTurbines = async () => {
  try {
    // @ts-ignore
    const apiBase = (import.meta as any).env ? (import.meta as any).env.VITE_API_BASE : '';
    const res = await fetch(`${apiBase}/api/turbines`);
    turbines.value = await res.json();
  } catch (err) {
    turbines.value = [];
  }
}

const create = async () => {
  if (!name.value) return
  try {
    // @ts-ignore
    const apiBase = (import.meta as any).env ? (import.meta as any).env.VITE_API_BASE : '';
    const res = await fetch(`${apiBase}/api/turbines`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ name: name.value })
    })
    const t = await res.json()
    turbines.value = [t, ...turbines.value]
    name.value = ''
  } catch (err) {
    console.error('Error creating turbine:', err)
  }
}

onMounted(fetchTurbines)
</script>

<style lang="sass">
h1
  font-weight: 600
  margin-bottom: 8px

p
  color: #666
  margin-bottom: 24px

.v-container
  max-width: 800px
</style>
