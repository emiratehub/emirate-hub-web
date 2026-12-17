import { cmsConfig } from './src/cms/config'
import { readCmsEnv } from './src/cms/env'

// REQ-070 (ADR-0029 Q40): the build reads the content, so it needs the real settings too.
export default cmsConfig(readCmsEnv(process.env))
