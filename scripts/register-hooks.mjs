import { register } from 'node:module'
import { pathToFileURL } from 'node:url'

register('./raw-hooks.mjs', pathToFileURL(import.meta.filename))
