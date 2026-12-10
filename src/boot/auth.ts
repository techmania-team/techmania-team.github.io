import { defineBoot } from '#q-app'
import { isUnknownLocale, localeOptions } from '@/i18n'
import { useUserStore } from '@/stores/user'

export default defineBoot(({ router, store, ssrContext, urlPath, redirect }) => {
  const user = useUserStore(store)

  if (import.meta.env.QUASAR_SERVER && ssrContext) {
    const sessionUser = ssrContext.req.session.passport?.user

    if (sessionUser) {
      user._id = sessionUser._id
      user.name = sessionUser.name
      user.avatar = sessionUser.avatar
    } else {
      user.clearData()
    }

    // The guard below only swaps what gets rendered, which would answer a
    // form page with the home page and a 200. Redirect for real instead.
    const to = router.resolve(urlPath)
    const { locale } = to.params as { locale?: string }
    // An unknown locale gets the 404 page instead, see src/boot/i18n.ts
    if (to.meta.login && !user.isLogin && !isUnknownLocale(locale ?? '')) {
      redirect(locale && localeOptions.includes(locale) ? `/${locale}` : '/')
      return
    }
  }

  router.beforeEach((to) => {
    const { locale } = to.params as { locale?: string }
    if (to.meta.login && !user.isLogin && !isUnknownLocale(locale ?? '')) {
      return '/'
    }
  })
})
