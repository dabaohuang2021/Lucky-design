<script setup lang="ts">
import { ElDropdown, ElDropdownItem, ElDropdownMenu } from 'element-plus'
import { ChevronDown, ChevronRight } from '@lucide/vue'
import LuckyButton from './LuckyButton.vue'

defineProps<{ compact: boolean }>()
</script>

<template>
  <ElDropdown trigger="click" placement="bottom-end" popper-class="lucky-theme lucky-account-popper">
    <LuckyButton text class="lucky-product-navigation__account-trigger" aria-label="打开账号菜单">
      <span class="lucky-product-navigation__avatar">迅德</span><span v-show="!compact" class="lucky-product-navigation__account-name">迅德国际货代</span><ChevronDown :size="16" />
    </LuckyButton>
    <template #dropdown>
      <ElDropdownMenu class="lucky-account-menu">
        <li class="lucky-account-menu__profile" role="presentation">
          <span class="lucky-account-menu__avatar">迅德</span>
          <span class="lucky-account-menu__profile-copy"><strong>迅德国际货代</strong><small>演示账号 · 未接入账户服务</small></span>
        </li>
        <ElDropdownItem command="account-settings" class="lucky-account-menu__settings">
          <span>账号设置</span><span class="lucky-account-menu__complete">完善资料<ChevronRight :size="16" :stroke-width="1.75" /></span>
        </ElDropdownItem>
        <ElDropdownItem command="members">企业成员</ElDropdownItem>
        <ElDropdownItem command="switch-company">切换企业</ElDropdownItem>
        <li class="lucky-account-menu__divider" role="separator" />
        <ElDropdownItem command="logout">退出登录</ElDropdownItem>
      </ElDropdownMenu>
    </template>
  </ElDropdown>
</template>
