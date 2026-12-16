import {StrictMode} from 'react'
import {createRoot} from 'react-dom/client'
import {RouterProvider} from 'react-router-dom'
import './index.css'
import {router} from './router.tsx'
import {AuthProvider} from '@/contexts/AuthContext.tsx'
import {BrandingProvider} from '@/contexts/BrandingContext.tsx'
import {ProjectsProvider} from '@/contexts/ProjectsContext.tsx'
import {ThemeProvider} from '@/components/theme-provider.tsx'
import {DialogProvider} from '@/contexts/DialogContext.tsx'
import {MotionProvider} from '@/components/motion.tsx'
import {restorePrimaryColor} from '@/lib/primary-color.ts'

restorePrimaryColor()

createRoot(document.getElementById('root')!).render(
    <StrictMode>
        <ThemeProvider defaultTheme="dark" storageKey="ui-theme">
            <MotionProvider>
                <BrandingProvider>
                    <AuthProvider>
                        <ProjectsProvider>
                            <DialogProvider>
                                <RouterProvider router={router}/>
                            </DialogProvider>
                        </ProjectsProvider>
                    </AuthProvider>
                </BrandingProvider>
            </MotionProvider>
        </ThemeProvider>
    </StrictMode>,
)
