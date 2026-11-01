import { defineConfig } from 'vitest/config';
import react from '@vitejs/plugin-react';
export default defineConfig({base:'./',plugins:[react()],test:{include:['src/**/*.test.ts','src/**/*.test.tsx'],environment:'node'},build:{rollupOptions:{output:{manualChunks(id){if(id.includes('node_modules')){if(id.includes('/three/')||id.includes('\\three\\'))return 'three';if(id.includes('@react-three')||id.includes('three-stdlib')||id.includes('maath'))return 'three-helpers';if(id.includes('/react-dom/')||id.includes('/react/')||id.includes('/scheduler/'))return 'react'}}}}}});
