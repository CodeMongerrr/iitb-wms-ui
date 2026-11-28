/** Public links and hosts, in one place so the landing page, footer and llms.txt agree. */
export const LINKS = {
  portfolio: 'https://joshionchain.com',
  github: 'https://github.com/CodeMongerrr',
  uiRepo: 'https://github.com/CodeMongerrr/iitb-wms-ui',
  apiRepo: 'https://github.com/CodeMongerrr/iitb-wms-api',
  design: 'https://github.com/CodeMongerrr/iitb-wms-ui/blob/main/DESIGN.md',
  aiUsage: 'https://github.com/CodeMongerrr/iitb-wms-ui/blob/main/AI_USAGE.md',
}

const LANDING_HOST = 'iitb-wms.pages.dev'
const APP_ORIGIN = 'https://app.iitb-wms.pages.dev'

/** The console lives on the app. subdomain when hosted; locally everything shares one origin. */
export const isAppHost = () => window.location.hostname.startsWith('app.')
export const consoleUrl = (path: string) => (window.location.hostname === LANDING_HOST ? APP_ORIGIN + path : path)
