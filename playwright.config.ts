import {defineConfig} from '@playwright/test'
export default defineConfig({testDir:'e2e',use:{baseURL:process.env.TARGET||'http://127.0.0.1:4173/',trace:'retain-on-failure'},webServer:process.env.TARGET?undefined:{command:'npm run preview -- --host 127.0.0.1 --strictPort',url:'http://127.0.0.1:4173'}})
