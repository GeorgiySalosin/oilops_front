<script setup lang="ts">
import { useRegistryStore } from '@/stores/registry'
import PopupMenu from './PopupMenu.vue'
const store = useRegistryStore()
const roles = ['Оператор', 'Администратор']
</script>

<template>
  <header>
    <div class="row logo">
      <svg viewBox="0 0 32 34" fill="none" stroke-linejoin="round" stroke-width="2.6">
        <path d="M16 2 30 10 16 18 2 10Z" stroke="#67c7ff" />
        <path d="M2 10V24L16 32V18M16 32 30 24V10" stroke="#fff" /></svg
      >SmartBox
    </div>
    <PopupMenu
      id="profile"
      title="Сменить роль в макете"
      :items="roles"
      :active="+store.admin"
      @select="store.setAdmin(Boolean($event))"
    >
      <span class="avatar">{{ store.admin ? 'ЕК' : 'АС' }}</span>
      <span
        >{{ store.admin ? 'Елена Крылова' : 'Андрей Соколов'
        }}<small>{{ roles[+store.admin] }}</small></span
      >
    </PopupMenu>
  </header>
</template>
