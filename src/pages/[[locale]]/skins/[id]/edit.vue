<template lang="pug">
q-page#skinForm
  q-no-ssr
    //- Header
    q-parallax.header-parallax(:height="200")
      //- Header image background
      template(#media)
        img(src="/assets/header-skin.png")
      //- Header content
      template(#content)
        .column.items-center
          .text-h4.text-center {{ $t('skinFormPage.titleEdit') }}
    SkinForm(:skin="skin")
</template>

<script setup lang="ts">
import type { RouteLocationNormalizedLoadedTyped } from 'vue-router'
import type { RouteNamedMap } from 'vue-router/auto-routes'
import { useQuery, useQueryCache } from '@pinia/colada'
import validator from 'validator'
import { computed } from 'vue'
import { useI18n } from 'vue-i18n'
import { useRoute } from 'vue-router'
import SkinForm from '@/components/SkinForm.vue'
import { useSeoMeta } from '@/composables/useSeoMeta'
import { EMPTY_SKIN, skinQuery } from '@/queries/skin'
import { useNotFoundStore } from '@/stores/notFound'
import { useUserStore } from '@/stores/user'

const user = useUserStore()
const { t } = useI18n()
const route = useRoute('skin-form-edit')
// preFetch has already filled this entry in, so nothing is fetched twice
const { data } = useQuery(() => skinQuery(route.params.id))
const skin = computed(() => data.value ?? EMPTY_SKIN)

const title = computed(() =>
  user.isLogin
    ? t('skinFormPage.meta.title', { text: t('skinFormPage.titleEdit') })
    : t('skinFormPage.meta.title', { text: t('skinFormPage.meta.login') }),
)

const description = computed(() =>
  user.isLogin
    ? t('skinFormPage.meta.description', { text: t('skinFormPage.titleEdit') })
    : t('skinFormPage.meta.description', { text: t('skinFormPage.meta.login') }),
)

useSeoMeta({
  title,
  description,
  noindex: true,
})

defineOptions({
  async preFetch({ currentRoute, redirect, store }) {
    // The i18n guard already found this URL has an unknown locale: leave it
    // to the 404 page rather than redirecting it somewhere that exists
    if (useNotFoundStore(store).path === currentRoute.fullPath) return

    const route = currentRoute as RouteLocationNormalizedLoadedTyped<
      RouteNamedMap,
      'skin-form-edit'
    >

    const user = useUserStore(store)

    // New skin form, no need to prefetch data
    if (!route.params.id) return

    // Check if ID is valid, redirect to 404 if not
    if (route.params.id && !validator.isMongoId(route.params.id)) {
      redirect({ name: 'index' })
      return
    }

    // Note:
    // ssrContext is only available on server side
    // We need to check if it's available before using it
    // router change --> client side --> ssrContext is undefined
    // direct access or refresh page --> server side --> ssrContext is available
    const userId = user._id

    // Warms the same cache entry the component reads. refresh() reuses
    // still-fresh data, so navigating back here does not refetch.
    const queryCache = useQueryCache(store)
    const entry = queryCache.ensure(skinQuery(route.params.id))
    const state = await queryCache.refresh(entry).catch(() => null)

    // Check if skin exists and user is the submitter
    if (!state?.data || state.data.submitter._id !== userId) {
      redirect({ name: 'index' })
      return
    }
  },
})
</script>

<route lang="yaml">
name: skin-form-edit
meta:
  login: true
</route>
